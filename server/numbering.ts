import { sql } from 'drizzle-orm'
import type { NumberKey } from '../shared/types.js'
import { numberSequences } from '../db/schema.js'
import type { db as Db } from './db.js'

type Tx = Parameters<Parameters<typeof Db.transaction>[0]>[0] | typeof Db

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

/**
 * Format tokens: {YYYY} {YY} {MM} {ROMAN} (month in roman numerals) {DD} {SEQ} / {SEQ:3} (zero padded).
 * The sequence resets every month (per key).
 */
export function formatNumber(format: string, date: string, seq: number): string {
  const [yyyy, mm, dd] = date.split('-')
  return format
    .replaceAll('{YYYY}', yyyy)
    .replaceAll('{YY}', yyyy.slice(2))
    .replaceAll('{MM}', mm)
    .replaceAll('{ROMAN}', ROMAN[Number(mm) - 1])
    .replaceAll('{DD}', dd)
    .replace(/\{SEQ(?::(\d+))?\}/g, (_, pad) => String(seq).padStart(Number(pad ?? 1), '0'))
}

/** Atomically reserves the next sequence for key+month and returns the formatted number. */
export async function nextNumber(tx: Tx, key: NumberKey, format: string, date: string): Promise<string> {
  const period = date.slice(0, 7).replace('-', '')
  const [row] = await tx
    .insert(numberSequences)
    .values({ key, period, lastSeq: 1 })
    .onConflictDoUpdate({
      target: [numberSequences.key, numberSequences.period],
      set: { lastSeq: sql`${numberSequences.lastSeq} + 1` },
    })
    .returning({ seq: numberSequences.lastSeq })
  return formatNumber(format, date, row.seq)
}
