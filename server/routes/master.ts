import { Hono } from 'hono'
import { z } from 'zod'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '../db.js'
import { body, idParam, notFound } from '../util.js'

const { customers, products } = schema

const customerBody = z.object({
  name: z.string().trim().min(1, 'nama wajib diisi').max(200),
  address: z.string().max(1000).default(''),
  phone: z.string().max(100).default(''),
  email: z.string().max(200).default(''),
  notes: z.string().max(1000).default(''),
})

export const customerRoutes = new Hono()
  .get('/', async (c) => c.json(await db.select().from(customers).orderBy(asc(customers.name))))
  .post('/', async (c) => {
    const data = await body(c, customerBody)
    const [row] = await db.insert(customers).values(data).returning()
    return c.json(row, 201)
  })
  .put('/:id', async (c) => {
    const data = await body(c, customerBody)
    const [row] = await db.update(customers).set({ ...data, updatedAt: new Date() }).where(eq(customers.id, idParam(c))).returning()
    return row ? c.json(row) : notFound('Customer')
  })
  .delete('/:id', async (c) => {
    // Orders keep their customer snapshot; FK is set null.
    const [row] = await db.delete(customers).where(eq(customers.id, idParam(c))).returning({ id: customers.id })
    return row ? c.json({ ok: true }) : notFound('Customer')
  })

const productBody = z.object({
  sku: z.string().max(64).default(''),
  name: z.string().trim().min(1, 'nama wajib diisi').max(300),
  unit: z.string().trim().min(1).max(32).default('pcs'),
  defaultPrice: z.number().int().min(0),
  description: z.string().max(2000).default(''),
  active: z.boolean().default(true),
})

export const productRoutes = new Hono()
  .get('/', async (c) => c.json(await db.select().from(products).orderBy(asc(products.name))))
  .post('/', async (c) => {
    const data = await body(c, productBody)
    const [row] = await db.insert(products).values(data).returning()
    return c.json(row, 201)
  })
  .put('/:id', async (c) => {
    const data = await body(c, productBody)
    const [row] = await db.update(products).set({ ...data, updatedAt: new Date() }).where(eq(products.id, idParam(c))).returning()
    return row ? c.json(row) : notFound('Produk')
  })
  .delete('/:id', async (c) => {
    const [row] = await db.delete(products).where(eq(products.id, idParam(c))).returning({ id: products.id })
    return row ? c.json({ ok: true }) : notFound('Produk')
  })
