const rp = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 })

export const rupiah = (n: number) => `Rp ${rp.format(n)}`
export const angka = (n: number) => num.format(n)

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

/** '2026-11-28' → '28 November 2026' (no timezone shifting). */
export function tanggal(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

export function todayISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
}

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']

function spell(n: number): string {
  if (n < 12) return SATUAN[n]
  if (n < 20) return `${spell(n - 10)} belas`
  if (n < 100) return `${spell(Math.floor(n / 10))} puluh ${spell(n % 10)}`
  if (n < 200) return `seratus ${spell(n - 100)}`
  if (n < 1000) return `${spell(Math.floor(n / 100))} ratus ${spell(n % 100)}`
  if (n < 2000) return `seribu ${spell(n - 1000)}`
  if (n < 1e6) return `${spell(Math.floor(n / 1000))} ribu ${spell(n % 1000)}`
  if (n < 1e9) return `${spell(Math.floor(n / 1e6))} juta ${spell(n % 1e6)}`
  if (n < 1e12) return `${spell(Math.floor(n / 1e9))} miliar ${spell(n % 1e9)}`
  return `${spell(Math.floor(n / 1e12))} triliun ${spell(n % 1e12)}`
}

/** 1250000 → 'Satu Juta Dua Ratus Lima Puluh Ribu Rupiah' */
export function terbilang(n: number): string {
  const v = Math.round(Math.abs(n))
  const words = v === 0 ? 'nol' : spell(v)
  const text = words.replace(/\s+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase())
  return `${text} Rupiah`
}
