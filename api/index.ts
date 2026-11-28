// Single Vercel Function: vercel.json rewrites every /api/* request here; Hono routes it.
import { app } from '../server/app.js'

const handler = (req: Request) => app.fetch(req)

export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler
