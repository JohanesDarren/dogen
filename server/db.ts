import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from '../db/schema.js'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')

// Serverless: keep the pool tiny; Neon's pooled endpoint handles fan-out.
const pool = new pg.Pool({
  connectionString: url,
  max: process.env.VERCEL ? 1 : 5,
  ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined,
})

export const db = drizzle(pool, { schema })
export { schema }
