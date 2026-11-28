import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm'
import { db, schema } from '../db.js'
import { body, idParam, notFound, todayWIB } from '../util.js'
import { nextNumber } from '../numbering.js'
import { getSettings } from './settings.js'
import type { OrderDetail, OrderSummary, PaymentStatus } from '../../shared/types.js'

const { orders, orderItems, payments, shipments, documents, customers } = schema

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'format tanggal YYYY-MM-DD')

export function paymentStatus(total: number, paid: number): PaymentStatus {
  if (paid <= 0) return 'unpaid'
  return paid >= total ? 'paid' : 'partial'
}

const totalSql = sql<number>`coalesce((select sum(oi.subtotal) from order_items oi where oi.order_id = "orders"."id"), 0)`.mapWith(Number)
const paidSql = sql<number>`coalesce((select sum(p.amount) from payments p where p.order_id = "orders"."id"), 0)`.mapWith(Number)

export async function loadOrder(id: number): Promise<OrderDetail> {
  const [o] = await db.select({
    id: orders.id, number: orders.number, date: orders.date, customerId: orders.customerId,
    customer: orders.customer, notes: orders.notes, total: totalSql, paid: paidSql,
  }).from(orders).where(eq(orders.id, id))
  if (!o) notFound('Pesanan')

  const [items, pays, ships, docs] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.position), asc(orderItems.id)),
    db.select().from(payments).where(eq(payments.orderId, id)).orderBy(asc(payments.date), asc(payments.id)),
    db.select().from(shipments).where(eq(shipments.orderId, id)).orderBy(asc(shipments.date), asc(shipments.id)),
    db.select({
      id: documents.id, type: documents.type, number: documents.number, orderId: documents.orderId,
      shipmentId: documents.shipmentId, paymentId: documents.paymentId, issuedDate: documents.issuedDate,
    }).from(documents).where(eq(documents.orderId, id)).orderBy(asc(documents.id)),
  ])

  return {
    ...o,
    paymentStatus: paymentStatus(o.total, o.paid),
    items: items.map(({ orderId: _o, position: _p, ...it }) => it),
    payments: pays.map(({ createdAt: _c, ...p }) => p),
    shipments: ships.map(({ createdAt: _c, updatedAt: _u, ...s }) => ({ ...s, status: s.status as OrderDetail['shipments'][number]['status'] })),
    documents: docs,
  }
}

const itemBody = z.object({
  productId: z.number().int().nullable(),
  sku: z.string().max(64).default(''),
  name: z.string().trim().min(1, 'nama produk wajib diisi').max(300),
  unit: z.string().trim().min(1).max(32),
  qty: z.number().positive('qty harus > 0'),
  price: z.number().int().min(0),
})

const orderBody = z.object({
  date: dateStr,
  customerId: z.number().int().nullable(),
  customer: z.object({
    name: z.string().trim().min(1, 'nama customer wajib diisi').max(200),
    address: z.string().max(1000).default(''),
    phone: z.string().max(100).default(''),
    email: z.string().max(200).default(''),
  }),
  saveCustomer: z.boolean().default(false),
  notes: z.string().max(2000).default(''),
  items: z.array(itemBody).min(1, 'minimal 1 produk').max(500),
})

type OrderInput = z.infer<typeof orderBody>
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function resolveCustomerId(tx: Tx, data: OrderInput): Promise<number | null> {
  if (data.customerId || !data.saveCustomer) return data.customerId
  const [row] = await tx.insert(customers).values(data.customer).returning({ id: customers.id })
  return row.id
}

function itemRows(orderId: number, items: OrderInput['items']) {
  return items.map((it, i) => ({
    ...it,
    orderId,
    position: i,
    subtotal: Math.round(it.qty * it.price),
  }))
}

export const orderRoutes = new Hono()
  .get('/', async (c) => {
    const from = c.req.query('from')
    const to = c.req.query('to')
    const rows = await db.select({
      id: orders.id, number: orders.number, date: orders.date, customer: orders.customer, total: totalSql, paid: paidSql,
    }).from(orders)
      .where(and(from ? gte(orders.date, from) : undefined, to ? lte(orders.date, to) : undefined))
      .orderBy(desc(orders.date), desc(orders.id))
    const list: OrderSummary[] = rows.map((r) => ({ ...r, paymentStatus: paymentStatus(r.total, r.paid) }))
    return c.json(list)
  })
  .get('/:id', async (c) => c.json(await loadOrder(idParam(c))))
  .post('/', async (c) => {
    const data = await body(c, orderBody)
    const settings = await getSettings()
    const id = await db.transaction(async (tx) => {
      const customerId = await resolveCustomerId(tx, data)
      const number = await nextNumber(tx, 'order', settings.numberFormats.order, data.date)
      const [o] = await tx.insert(orders).values({
        number, date: data.date, customerId, customer: data.customer, notes: data.notes,
      }).returning({ id: orders.id })
      await tx.insert(orderItems).values(itemRows(o.id, data.items))
      return o.id
    })
    return c.json(await loadOrder(id), 201)
  })
  .put('/:id', async (c) => {
    const id = idParam(c)
    const data = await body(c, orderBody)
    await db.transaction(async (tx) => {
      const customerId = await resolveCustomerId(tx, data)
      const [o] = await tx.update(orders).set({
        date: data.date, customerId, customer: data.customer, notes: data.notes, updatedAt: new Date(),
      }).where(eq(orders.id, id)).returning({ id: orders.id })
      if (!o) notFound('Pesanan')
      await tx.delete(orderItems).where(eq(orderItems.orderId, id))
      await tx.insert(orderItems).values(itemRows(id, data.items))
    })
    return c.json(await loadOrder(id))
  })
  .delete('/:id', async (c) => {
    const [row] = await db.delete(orders).where(eq(orders.id, idParam(c))).returning({ id: orders.id })
    return row ? c.json({ ok: true }) : notFound('Pesanan')
  })

  // ---- payments (cicilan) ----
  .post('/:id/payments', async (c) => {
    const id = idParam(c)
    const data = await body(c, z.object({
      date: dateStr.optional(),
      amount: z.number().int().positive('jumlah harus > 0'),
      method: z.string().max(32).default('transfer'),
      note: z.string().max(500).default(''),
    }))
    const order = await loadOrder(id)
    const remaining = order.total - order.paid
    if (data.amount > remaining) {
      throw new HTTPException(400, { message: `Jumlah melebihi sisa tagihan (sisa Rp ${remaining.toLocaleString('id-ID')})` })
    }
    await db.insert(payments).values({ ...data, date: data.date ?? todayWIB(), orderId: id })
    return c.json(await loadOrder(id), 201)
  })
  .delete('/:id/payments/:pid', async (c) => {
    const id = idParam(c)
    await db.delete(payments).where(and(eq(payments.id, idParam(c, 'pid')), eq(payments.orderId, id)))
    return c.json(await loadOrder(id))
  })

const shipmentBody = z.object({
  orderId: z.number().int(),
  date: dateStr,
  driver: z.string().max(200).default(''),
  vehicleNo: z.string().max(32).default(''),
  address: z.string().max(1000).default(''),
  status: z.enum(['scheduled', 'shipped', 'delivered']).default('scheduled'),
  notes: z.string().max(1000).default(''),
})

export const shipmentRoutes = new Hono()
  .get('/', async (c) => {
    const from = c.req.query('from')
    const to = c.req.query('to')
    const rows = await db.select({
      shipment: shipments,
      orderNumber: orders.number,
      customer: orders.customer,
      documentId: documents.id,
      documentNumber: documents.number,
    }).from(shipments)
      .innerJoin(orders, eq(orders.id, shipments.orderId))
      .leftJoin(documents, and(eq(documents.shipmentId, shipments.id), eq(documents.type, 'delivery_note')))
      .where(and(from ? gte(shipments.date, from) : undefined, to ? lte(shipments.date, to) : undefined))
      .orderBy(asc(shipments.date), asc(shipments.id))
    return c.json(rows.map(({ shipment: { createdAt: _c, updatedAt: _u, ...s }, ...r }) => ({ ...s, ...r })))
  })
  .post('/', async (c) => {
    const data = await body(c, shipmentBody)
    const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.id, data.orderId))
    if (!o) notFound('Pesanan')
    const [row] = await db.insert(shipments).values(data).returning()
    return c.json(row, 201)
  })
  .put('/:id', async (c) => {
    const data = await body(c, shipmentBody)
    const [row] = await db.update(shipments).set({ ...data, updatedAt: new Date() }).where(eq(shipments.id, idParam(c))).returning()
    return row ? c.json(row) : notFound('Jadwal kirim')
  })
  .delete('/:id', async (c) => {
    const [row] = await db.delete(shipments).where(eq(shipments.id, idParam(c))).returning({ id: shipments.id })
    return row ? c.json({ ok: true }) : notFound('Jadwal kirim')
  })
