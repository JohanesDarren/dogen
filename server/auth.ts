import { Hono, type Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const COOKIE = 'dogen_session'
/** Idle timeout: the session dies 24h after the last authenticated request. */
const MAX_AGE = 60 * 60 * 24
/** Re-issue the cookie at most this often, so active use keeps sliding the 24h window. */
const RENEW_AFTER = 60 * 5

function secret() {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be set (>= 32 chars)')
  return s
}

async function issue(c: Context, sub: string) {
  const now = Math.floor(Date.now() / 1000)
  const token = await sign({ sub, iat: now, exp: now + MAX_AGE }, secret())
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: !!process.env.VERCEL,
    sameSite: 'Lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export const requireAuth = createMiddleware<{ Variables: { admin: string } }>(async (c, next) => {
  const token = getCookie(c, COOKIE)
  if (!token) return c.json({ error: 'Unauthorized' }, 401)
  let payload
  try {
    payload = await verify(token, secret(), 'HS256')
  } catch {
    deleteCookie(c, COOKIE, { path: '/' })
    return c.json({ error: 'Sesi berakhir, silakan masuk lagi' }, 401)
  }
  const sub = String(payload.sub)
  // Only the configured admin may hold a session (a changed ADMIN_EMAIL invalidates old cookies).
  if (sub !== process.env.ADMIN_EMAIL?.toLowerCase()) return c.json({ error: 'Unauthorized' }, 401)
  c.set('admin', sub)
  if (Date.now() / 1000 - Number(payload.iat ?? 0) > RENEW_AFTER) await issue(c, sub)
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

    await issue(c, adminEmail)
    return c.json({ email: adminEmail })
  })
  .post('/logout', (c) => {
    deleteCookie(c, COOKIE, { path: '/' })
    return c.json({ ok: true })
  })
  .get('/me', requireAuth, (c) => c.json({ email: c.get('admin') }))
