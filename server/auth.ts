import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const COOKIE = 'dogen_session'
const MAX_AGE = 60 * 60 * 24 * 7 // 7 days

function secret() {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be set (>= 32 chars)')
  return s
}

export const requireAuth = createMiddleware<{ Variables: { admin: string } }>(async (c, next) => {
  const token = getCookie(c, COOKIE)
  if (!token) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const payload = await verify(token, secret(), 'HS256')
    c.set('admin', String(payload.sub))
  } catch {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  await next()
})

const loginBody = z.object({ email: z.string().email(), password: z.string().min(1) })

export const authRoutes = new Hono()
  .post('/login', async (c) => {
    const parsed = loginBody.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return c.json({ error: 'Email dan password wajib diisi' }, 400)

    const { email, password } = parsed.data
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase()
    const hash = process.env.ADMIN_PASSWORD_HASH
    if (!adminEmail || !hash) return c.json({ error: 'Admin belum dikonfigurasi di server' }, 500)

    const ok = email.toLowerCase() === adminEmail && (await bcrypt.compare(password, hash))
    if (!ok) return c.json({ error: 'Email atau password salah' }, 401)

    const token = await sign({ sub: adminEmail, exp: Math.floor(Date.now() / 1000) + MAX_AGE }, secret())
    setCookie(c, COOKIE, token, {
      httpOnly: true,
      secure: !!process.env.VERCEL,
      sameSite: 'Lax',
      path: '/',
      maxAge: MAX_AGE,
    })
    return c.json({ email: adminEmail })
  })
  .post('/logout', (c) => {
    deleteCookie(c, COOKIE, { path: '/' })
    return c.json({ ok: true })
  })
  .get('/me', requireAuth, (c) => c.json({ email: c.get('admin') }))
