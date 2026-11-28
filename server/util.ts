import { HTTPException } from 'hono/http-exception'
import type { Context } from 'hono'
import type { z } from 'zod'

export async function body<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  const raw = await c.req.json().catch(() => null)
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new HTTPException(400, { message: `Data tidak valid: ${issue.path.join('.') || 'body'} — ${issue.message}` })
  }
  return parsed.data
}

export function idParam(c: Context, name = 'id'): number {
  const id = Number(c.req.param(name))
  if (!Number.isInteger(id) || id <= 0) throw new HTTPException(400, { message: 'ID tidak valid' })
  return id
}

export function notFound(what: string): never {
  throw new HTTPException(404, { message: `${what} tidak ditemukan` })
}

/** Today's date (YYYY-MM-DD) in Indonesia (WIB). */
export function todayWIB(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
}
