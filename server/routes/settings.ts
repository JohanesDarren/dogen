import { Hono } from 'hono'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db.js'
import { body } from '../util.js'
import type { Settings } from '../../shared/types.js'

const { settings } = schema

export async function getSettings(): Promise<Settings> {
  let [row] = await db.select().from(settings).where(eq(settings.id, 1))
  if (!row) [row] = await db.insert(settings).values({ id: 1 }).onConflictDoNothing().returning()
  if (!row) [row] = await db.select().from(settings).where(eq(settings.id, 1))
  const { id: _id, updatedAt: _u, ...rest } = row
  return rest
}

// Images are stored as compressed data URLs (resized in the browser).
const image = z.string().max(2_000_000).refine((s) => s.startsWith('data:image/') || s.startsWith('https://'), 'harus gambar').nullable()

const settingsBody = z.object({
  companyName: z.string().max(200),
  address: z.string().max(1000),
  city: z.string().max(100),
  phone: z.string().max(100),
  email: z.string().max(200),
  logoUrl: image,
  bankAccounts: z.array(z.object({ bank: z.string().max(100), number: z.string().max(100), holder: z.string().max(200) })).max(10),
  signerName: z.string().max(200),
  signerTitle: z.string().max(200),
  signatureUrl: image,
  defaultSigPosition: z.object({ x: z.number(), y: z.number() }),
  numberFormats: z.object({
    order: z.string().min(1).max(64),
    order_list: z.string().min(1).max(64),
    invoice: z.string().min(1).max(64),
    delivery_note: z.string().min(1).max(64),
    receipt: z.string().min(1).max(64),
  }),
  footerNote: z.string().max(1000),
}).partial()

export const settingsRoutes = new Hono()
  .get('/', async (c) => c.json(await getSettings()))
  .put('/', async (c) => {
    const data = await body(c, settingsBody)
    await getSettings() // ensure row exists
    await db.update(settings).set({ ...data, updatedAt: new Date() }).where(eq(settings.id, 1))
    return c.json(await getSettings())
  })
