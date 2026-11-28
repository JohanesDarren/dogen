import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { and, desc, eq } from 'drizzle-orm'
import { db, schema } from '../db.js'
import { body, idParam, notFound, todayWIB } from '../util.js'
import { nextNumber } from '../numbering.js'
import { getSettings } from './settings.js'
import { loadOrder, paymentStatus } from './orders.js'
import type { DocSnapshot, DocType, DocumentFull, Settings } from '../../shared/types.js'

const { documents, orders } = schema

type Target = { type: DocType; orderId: number; shipmentId?: number | null; paymentId?: number | null }

/** Kop, penandatangan & TTD always follow current Settings; transaction data stays snapshotted. */
function companyOf(settings: Settings): DocSnapshot['company'] {
  const { numberFormats: _n, defaultSigPosition: _d, ...company } = settings
  return company
}

async function buildSnapshot(t: Target, settings: Settings): Promise<DocSnapshot> {
  const order = await loadOrder(t.orderId)
  // Images are overlaid live from Settings on every read (loadDocument); storing copies would bloat each row.
  const company = { ...companyOf(settings), logoUrl: null, signatureUrl: null }
  const invoice = order.documents.find((d) => d.type === 'invoice')

  const snap: DocSnapshot = {
    company,
    customer: order.customer,
    order: { number: order.number, date: order.date, notes: order.notes },
    items: order.items,
    total: order.total,
    paid: order.paid,
    remaining: order.total - order.paid,
    paymentStatus: order.paymentStatus,
    invoiceNumber: invoice?.number,
  }

  if (t.type === 'delivery_note') {
    const s = order.shipments.find((x) => x.id === t.shipmentId)
    if (!s) throw new HTTPException(400, { message: 'Jadwal kirim tidak ditemukan untuk pesanan ini' })
    const { id: _i, orderId: _o, ...shipment } = s
    snap.shipment = { ...shipment, address: shipment.address || order.customer.address }
  }

  if (t.type === 'receipt') {
    const idx = order.payments.findIndex((x) => x.id === t.paymentId)
    if (idx < 0) throw new HTTPException(400, { message: 'Pembayaran tidak ditemukan untuk pesanan ini' })
    const { id: _i, orderId: _o, ...p } = order.payments[idx]
    const paidToDate = order.payments.slice(0, idx + 1).reduce((sum, x) => sum + x.amount, 0)
    snap.payment = { ...p, installment: idx + 1, paidToDate, remainingAfter: order.total - paidToDate }
    snap.paymentStatus = paymentStatus(order.total, paidToDate)
  }

  return snap
}

/** One document per order (list/invoice), per shipment (surat jalan) or per payment (kwitansi). */
function uniqueWhere(t: Target) {
  if (t.type === 'delivery_note') return and(eq(documents.type, t.type), eq(documents.shipmentId, t.shipmentId!))
  if (t.type === 'receipt') return and(eq(documents.type, t.type), eq(documents.paymentId, t.paymentId!))
  return and(eq(documents.type, t.type), eq(documents.orderId, t.orderId))
}

async function loadDocument(id: number): Promise<DocumentFull> {
  const [d] = await db.select().from(documents).where(eq(documents.id, id))
  if (!d) notFound('Dokumen')
  const { createdAt: _c, updatedAt: _u, ...doc } = d
  return { ...doc, snapshot: { ...doc.snapshot, company: companyOf(await getSettings()) } }
}

const generateBody = z.object({
  type: z.enum(['order_list', 'invoice', 'delivery_note', 'receipt']),
  orderId: z.number().int(),
  shipmentId: z.number().int().nullish(),
  paymentId: z.number().int().nullish(),
}).refine((b) => b.type !== 'delivery_note' || b.shipmentId, 'Surat jalan butuh jadwal kirim')
  .refine((b) => b.type !== 'receipt' || b.paymentId, 'Kwitansi butuh data pembayaran')

export const documentRoutes = new Hono()
  .get('/', async (c) => {
    const type = c.req.query('type')
    const rows = await db.select({
      id: documents.id, type: documents.type, number: documents.number, orderId: documents.orderId,
      shipmentId: documents.shipmentId, paymentId: documents.paymentId, issuedDate: documents.issuedDate,
      orderNumber: orders.number, customer: orders.customer,
    }).from(documents)
      .innerJoin(orders, eq(orders.id, documents.orderId))
      .where(type ? eq(documents.type, type as DocType) : undefined)
      .orderBy(desc(documents.issuedDate), desc(documents.id))
      .limit(500)
    return c.json(rows)
  })
  .get('/:id', async (c) => c.json(await loadDocument(idParam(c))))

  /** Generate, or refresh the data of the existing document (number + issue date kept). */
  .post('/', async (c) => {
    const t = await body(c, generateBody)
    const settings = await getSettings()
    const snapshot = await buildSnapshot(t, settings)

    const [existing] = await db.select({ id: documents.id }).from(documents).where(uniqueWhere(t))
    if (existing) {
      await db.update(documents).set({ snapshot, updatedAt: new Date() }).where(eq(documents.id, existing.id))
      return c.json(await loadDocument(existing.id))
    }

    const issuedDate = todayWIB()
    const id = await db.transaction(async (tx) => {
      const number = await nextNumber(tx, t.type, settings.numberFormats[t.type], issuedDate)
      const [row] = await tx.insert(documents).values({
        type: t.type, number, orderId: t.orderId, shipmentId: t.shipmentId ?? null, paymentId: t.paymentId ?? null,
        issuedDate, snapshot, sigPosition: settings.defaultSigPosition,
      }).returning({ id: documents.id })
      return row.id
    })
    return c.json(await loadDocument(id), 201)
  })

  .post('/:id/refresh', async (c) => {
    const doc = await loadDocument(idParam(c))
    const snapshot = await buildSnapshot(doc, await getSettings())
    await db.update(documents).set({ snapshot, updatedAt: new Date() }).where(eq(documents.id, doc.id))
    return c.json(await loadDocument(doc.id))
  })

  .patch('/:id', async (c) => {
    const data = await body(c, z.object({
      sigPosition: z.object({ x: z.number().min(-200).max(200), y: z.number().min(-200).max(200) }),
    }))
    const [row] = await db.update(documents).set({ ...data, updatedAt: new Date() }).where(eq(documents.id, idParam(c))).returning({ id: documents.id })
    return row ? c.json(await loadDocument(row.id)) : notFound('Dokumen')
  })

  .delete('/:id', async (c) => {
    const [row] = await db.delete(documents).where(eq(documents.id, idParam(c))).returning({ id: documents.id })
    return row ? c.json({ ok: true }) : notFound('Dokumen')
  })
