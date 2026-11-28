import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { sql } from 'drizzle-orm'
import { authRoutes, requireAuth } from './auth.js'
import { db } from './db.js'

export const app = new Hono().basePath('/api')

app.get('/health', async (c) => {
  await db.execute(sql`select 1`)
  return c.json({ ok: true })
})

app.route('/auth', authRoutes)

// Routes above are public (Hono matches in registration order); everything below needs the admin session.
app.use('/*', requireAuth)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status)
  console.error(err)
  return c.json({ error: 'Terjadi kesalahan di server' }, 500)
})
