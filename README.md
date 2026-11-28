# DOGEN — Document Generator

Single-admin app for generating **List Pemesanan, Invoice, Surat Jalan, and Kwitansi** from
data entered once (products, customers, orders, shipping schedule, payments).
Deployed at https://dogen.vercel.app.

## Stack
React 19 + Vite + TypeScript + Tailwind 4 · Hono API as one Vercel Function (`api/index.ts`)
· PostgreSQL (Neon in production) via Drizzle ORM · Vercel Blob for logo/signature images.

## Local development
```bash
npm install
cp .env.example .env        # fill DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_HASH
npm run hash-password -- "your-password"   # paste result into ADMIN_PASSWORD_HASH
npm run db:migrate
npm run dev                 # web http://localhost:5173, API http://localhost:3001/api
```

A throwaway local Postgres works fine, e.g. with PostgreSQL installed:
```bash
initdb -D .pgdata -U postgres -A trust -E UTF8
postgres -D .pgdata -p 5435
psql -h localhost -p 5435 -U postgres -c "create database dogen"
```

## Schema changes
Edit `db/schema.ts`, then `npm run db:generate` and commit the new file in `drizzle/`.
Vercel runs `drizzle-kit migrate` before each build (`vercel-build` script).

## Deploy (Vercel)
Project env vars: `DATABASE_URL` (Neon pooled URL), `JWT_SECRET`, `ADMIN_EMAIL`,
`ADMIN_PASSWORD_HASH`, `BLOB_READ_WRITE_TOKEN`.
