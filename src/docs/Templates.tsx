import type { ReactNode } from 'react'
import type { DocumentFull, DocSnapshot, SigPosition } from '../../shared/types'
import { DOC_LABEL, PAYMENT_STATUS_LABEL } from '../../shared/types'
import { angka, rupiah, tanggal, terbilang } from '../lib/format'
import { SignatureBlock } from './SignatureBlock'
import { Guilloche } from './Guilloche'

export type DocProps = {
  doc: DocumentFull
  sigPosition: SigPosition | null
  editSig: boolean
  onSigMove: (p: SigPosition) => void
}

/* ---------- shared layout pieces ---------- */

function Letterhead({ s }: { s: DocSnapshot }) {
  const c = s.company
  return (
    <header className="flex items-center gap-5 border-b-[3px] border-double border-slate-800 pb-3">
      {c.logoUrl && <img src={c.logoUrl} alt="" className="max-h-[22mm] max-w-[38mm] object-contain" />}
      <div className="flex-1">
        <div className="text-[17pt] leading-tight font-bold tracking-wide text-slate-900 uppercase">{c.companyName || 'Nama Perusahaan'}</div>
        {c.address && <div className="whitespace-pre-line text-[9.5pt] text-slate-700">{c.address}</div>}
        <div className="text-[9.5pt] text-slate-700">{[c.phone && `Telp. ${c.phone}`, c.email].filter(Boolean).join(' · ')}</div>
      </div>
    </header>
  )
}

function Title({ children, number }: { children: ReactNode; number: string }) {
  return (
    <div className="my-5 text-center">
      <div className="text-[15pt] font-bold tracking-[0.2em] text-slate-900 uppercase">{children}</div>
      <div className="text-[10pt] text-slate-700">No. {number}</div>
    </div>
  )
}

function InfoTable({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <table className="text-[10pt]">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="align-top">
            <td className="pr-2 whitespace-nowrap text-slate-600">{k}</td>
            <td className="pr-2">:</td>
            <td className="whitespace-pre-line">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function placeDate(s: DocSnapshot, date: string) {
  return `${s.company.city ? `${s.company.city}, ` : ''}${tanggal(date)}`
}

function OurSignature({ s, heading, p }: { s: DocSnapshot; heading: string; p: DocProps }) {
  return (
    <SignatureBlock
      heading={heading}
      name={s.company.signerName}
      title={s.company.signerTitle}
      signatureUrl={s.company.signatureUrl}
      position={p.sigPosition}
      editable={p.editSig}
      onMove={p.onSigMove}
    />
  )
}

function Footer({ s }: { s: DocSnapshot }) {
  if (!s.company.footerNote) return null
  return <div className="doc-keep mt-8 border-t border-slate-300 pt-2 text-center text-[8.5pt] whitespace-pre-line text-slate-500">{s.company.footerNote}</div>
}

type Col = { head: string; cell: (it: DocSnapshot['items'][number], i: number) => ReactNode; className?: string }

function ItemsTable({ s, cols, foot }: { s: DocSnapshot; cols: Col[]; foot?: ReactNode }) {
  return (
    <table className="doc-table w-full border-collapse text-[10pt]">
      <thead>
        <tr className="bg-slate-100">
          {cols.map((c) => <th key={c.head} className={`border border-slate-400 px-2 py-1.5 font-semibold ${c.className ?? ''}`}>{c.head}</th>)}
        </tr>
      </thead>
      <tbody>
        {s.items.map((it, i) => (
          <tr key={i}>
            {cols.map((c) => <td key={c.head} className={`border border-slate-400 px-2 py-1 ${c.className ?? ''}`}>{c.cell(it, i)}</td>)}
          </tr>
        ))}
      </tbody>
      {foot}
    </table>
  )
}

const colNo: Col = { head: 'No', cell: (_, i) => i + 1, className: 'w-[9mm] text-center' }
const colName: Col = { head: 'Nama Barang', cell: (it) => <>{it.name}{it.sku && <span className="text-slate-500"> ({it.sku})</span>}</>, className: 'text-left' }
const colQty: Col = { head: 'Qty', cell: (it) => angka(it.qty), className: 'w-[16mm] text-right tabular-nums' }
const colUnit: Col = { head: 'Satuan', cell: (it) => it.unit, className: 'w-[20mm] text-center' }
const colPrice: Col = { head: 'Harga Satuan', cell: (it) => rupiah(it.price), className: 'w-[30mm] text-right tabular-nums' }
const colSubtotal: Col = { head: 'Jumlah', cell: (it) => rupiah(it.subtotal), className: 'w-[32mm] text-right tabular-nums' }

function TotalRows({ rows, span, children }: { rows: [string, number, boolean?][]; span: number; children?: ReactNode }) {
  return (
    <tfoot className="doc-keep">
      {rows.map(([label, value, strong]) => (
        <tr key={label} className={strong ? 'font-bold' : ''}>
          <td colSpan={span} className="border border-slate-400 px-2 py-1 text-right">{label}</td>
          <td className="border border-slate-400 px-2 py-1 text-right tabular-nums">{rupiah(value)}</td>
        </tr>
      ))}
      {children}
    </tfoot>
  )
}

/* ---------- templates ---------- */

export function OrderListDoc(p: DocProps) {
  const s = p.doc.snapshot
  return (
    <>
      <Letterhead s={s} />
      <Title number={p.doc.number}>{DOC_LABEL.order_list}</Title>
      <div className="mb-4 flex justify-between gap-8">
        <InfoTable rows={[['Pemesan', <b>{s.customer.name}</b>], ['Alamat', s.customer.address || '-'], ['Telepon', s.customer.phone || '-']]} />
        <InfoTable rows={[['No. Pesanan', s.order.number], ['Tgl. Pesanan', tanggal(s.order.date)], ['Tgl. Dokumen', tanggal(p.doc.issuedDate)]]} />
      </div>
      <ItemsTable s={s} cols={[colNo, colName, colQty, colUnit, colPrice, colSubtotal]} foot={<TotalRows span={5} rows={[['TOTAL', s.total, true]]} />} />
      {s.order.notes && <p className="doc-keep mt-3 text-[10pt]"><b>Catatan:</b> {s.order.notes}</p>}
      <div className="doc-keep mt-8 grid grid-cols-2 gap-10">
        <SignatureBlock heading={'\nPemesan,'} name={s.customer.name} />
        <OurSignature s={s} p={p} heading={`${placeDate(s, p.doc.issuedDate)}\nHormat kami,`} />
      </div>
      <Footer s={s} />
    </>
  )
}

export function InvoiceDoc(p: DocProps) {
  const s = p.doc.snapshot
  const totals: [string, number, boolean?][] = [['TOTAL', s.total, true]]
  if (s.paid > 0) totals.push(['Sudah dibayar', s.paid], ['SISA TAGIHAN', s.remaining, true])
  return (
    <>
      <Letterhead s={s} />
      <Title number={p.doc.number}>Invoice</Title>
      <div className="mb-4 flex justify-between gap-8">
        <div>
          <div className="text-[10pt] text-slate-600">Kepada Yth.</div>
          <div className="text-[11pt] font-bold">{s.customer.name}</div>
          {s.customer.address && <div className="max-w-[90mm] text-[10pt] whitespace-pre-line">{s.customer.address}</div>}
          {s.customer.phone && <div className="text-[10pt]">Telp. {s.customer.phone}</div>}
        </div>
        <InfoTable rows={[
          ['Tanggal', tanggal(p.doc.issuedDate)],
          ['No. Pesanan', s.order.number],
          ['Status', <b>{PAYMENT_STATUS_LABEL[s.paymentStatus].toUpperCase()}</b>],
        ]} />
      </div>
      <ItemsTable s={s} cols={[colNo, colName, colQty, colUnit, colPrice, colSubtotal]} foot={<TotalRows span={5} rows={totals} />} />
      <div className="doc-keep mt-2 text-[10pt] italic">Terbilang: <b>{terbilang(s.paid > 0 ? s.remaining : s.total)}</b></div>
      <div className="doc-keep mt-6 grid grid-cols-[1fr_70mm] gap-10">
        <div className="text-[10pt]">
          {s.company.bankAccounts.length > 0 && (
            <>
              <div className="font-semibold">Pembayaran dapat ditransfer ke:</div>
              {s.company.bankAccounts.map((b, i) => (
                <div key={i}>{b.bank} <b>{b.number}</b> a.n. {b.holder}</div>
              ))}
            </>
          )}
          {s.order.notes && <div className="mt-3"><b>Catatan:</b> {s.order.notes}</div>}
        </div>
        <OurSignature s={s} p={p} heading={`${placeDate(s, p.doc.issuedDate)}\nHormat kami,`} />
      </div>
      <Footer s={s} />
    </>
  )
}

export function DeliveryNoteDoc(p: DocProps) {
  const s = p.doc.snapshot
  const sh = s.shipment!
  return (
    <>
      <Letterhead s={s} />
      <Title number={p.doc.number}>Surat Jalan</Title>
      <div className="mb-4 flex justify-between gap-8">
        <InfoTable rows={[['Kepada', <b>{s.customer.name}</b>], ['Alamat kirim', sh.address || '-'], ['Telepon', s.customer.phone || '-']]} />
        <InfoTable rows={[
          ['Tgl. Kirim', tanggal(sh.date)],
          ['No. Pesanan', s.order.number],
          ['Sopir', sh.driver || '-'],
          ['No. Kendaraan', sh.vehicleNo || '-'],
        ]} />
      </div>
      <p className="mb-2 text-[10pt]">Bersama ini kami kirimkan barang-barang sebagai berikut:</p>
      <ItemsTable s={s} cols={[colNo, colName, colQty, colUnit, { head: 'Keterangan', cell: () => '', className: 'w-[40mm]' }]} />
      {sh.notes && <p className="doc-keep mt-3 text-[10pt]"><b>Catatan:</b> {sh.notes}</p>}
      <p className="doc-keep mt-3 text-[9.5pt] text-slate-600">Barang telah diterima dalam keadaan baik dan jumlah yang sesuai.</p>
      <div className="doc-keep mt-6 grid grid-cols-3 gap-6">
        <SignatureBlock heading={'\nPenerima,'} name="" />
        <SignatureBlock heading={'\nSopir,'} name={sh.driver} />
        <OurSignature s={s} p={p} heading={`${placeDate(s, p.doc.issuedDate)}\nHormat kami,`} />
      </div>
      <Footer s={s} />
    </>
  )
}

function paymentPurpose(s: DocSnapshot): string {
  const pay = s.payment!
  const kind =
    pay.installment === 1 && pay.remainingAfter <= 0 ? 'Pembayaran lunas'
    : pay.remainingAfter <= 0 ? 'Pelunasan'
    : pay.installment === 1 ? 'Uang muka (DP)'
    : `Cicilan ke-${pay.installment}`
  const ref = s.invoiceNumber ? `Invoice ${s.invoiceNumber}` : `Pesanan ${s.order.number}`
  return `${kind} ${ref}${pay.note ? ` — ${pay.note}` : ''}`
}

const MATERAI_MIN = 5_000_000 // UU 10/2020: kwitansi > Rp5 juta wajib meterai
const FRINGE = { backgroundImage: 'repeating-linear-gradient(90deg, #6fa8cc 0 0.5mm, #bfe0f1 0.5mm 1.2mm)' }
const BAND = {
  backgroundColor: '#3d4756',
  backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.18) 0 0.4mm, transparent 0.4mm 1.4mm)',
}

/** Dark slanted band like the printed "Uang sejumlah" / "Rp." fields. */
function SlantBand({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`-skew-x-[30deg] px-5 py-1.5 ${className}`} style={BAND}>
      <div className="skew-x-[30deg] font-bold text-white italic">{children}</div>
    </div>
  )
}

function ReceiptLine({ label, children }: { label?: string; children: ReactNode }) {
  if (!label) return <div className="flex min-h-[7mm] items-end border-b border-slate-700 pb-0.5"><span>{children}</span></div>
  return (
    <div className="grid grid-cols-[42mm_1fr] items-end gap-2">
      <span className="font-serif text-[12pt]">{label}</span>
      <div className="min-h-[7mm] border-b border-slate-700 pb-0.5"><span>{children}</span></div>
    </div>
  )
}

export function ReceiptDoc(p: DocProps) {
  const s = p.doc.snapshot
  const pay = s.payment!
  const c = s.company
  const lunas = pay.remainingAfter <= 0
  return (
    <>
      {/* kwitansi prints on A4 landscape: long & short like a kwitansi book page */}
      <style>{'@page { size: A4 landscape; }'}</style>
      <div className="doc-keep flex text-[11pt]">
        <div className="w-[36mm] shrink-0 p-[1.2mm]" style={FRINGE}>
          <div className="relative h-full overflow-hidden">
            <Guilloche variant="stub" />
            <div className="absolute inset-[2mm] grid place-items-center rounded-sm border-[3px] border-double border-[#4a3b30]">
              <span className="rotate-180 font-serif text-[9.5pt] tracking-wider text-slate-700 [writing-mode:vertical-rl]">No. {p.doc.number}</span>
            </div>
          </div>
        </div>
        <div className="w-[3mm] shrink-0 border-r border-dashed border-slate-400" />
        <div className="ml-[3mm] flex-1 p-[1.2mm]" style={FRINGE}>
          <div className="relative overflow-hidden">
            <Guilloche />
            <div className="relative space-y-1.5 px-[8mm] pt-[4mm] pb-[5mm]">
              <div className="flex items-start justify-between gap-6">
                <div className="flex items-end gap-2">
                  <span className="font-serif text-[12pt]">No.</span>
                  <span className="min-w-[55mm] border-b border-slate-700 pb-0.5 font-semibold">{p.doc.number}</span>
                </div>
                <div className="flex items-center gap-2 text-right">
                  <div>
                    <div className="text-[10.5pt] leading-tight font-bold uppercase">{c.companyName || 'Nama Perusahaan'}</div>
                    <div className="text-[8pt] leading-tight text-slate-700">{[c.address?.replace(/\n/g, ', '), c.phone && `Telp. ${c.phone}`].filter(Boolean).join(' · ')}</div>
                  </div>
                  {c.logoUrl && <img src={c.logoUrl} alt="" className="max-h-[11mm] max-w-[20mm] object-contain" />}
                </div>
              </div>
              <ReceiptLine label="Telah terima dari"><b>{s.customer.name}</b></ReceiptLine>
              <div className="grid grid-cols-[42mm_1fr] items-center gap-2 pt-1">
                <span className="font-serif text-[12pt]">Uang sejumlah</span>
                <SlantBand className="ml-3">{terbilang(pay.amount)}</SlantBand>
              </div>
              <ReceiptLine label="Untuk pembayaran">{paymentPurpose(s)}</ReceiptLine>

              <div className="grid grid-cols-[1fr_64mm] items-end gap-6">
                <div className="space-y-1.5">
                  <ReceiptLine>
                    <span className="capitalize">{pay.method}</span> · {tanggal(pay.date)} · Status: <b>{PAYMENT_STATUS_LABEL[s.paymentStatus]}</b>
                  </ReceiptLine>
                  <ReceiptLine>
                    Total {rupiah(s.total)} · Dibayar {rupiah(pay.paidToDate)}{!lunas && <> · Sisa {rupiah(pay.remainingAfter)}</>}
                  </ReceiptLine>
                  <div className="flex items-center gap-3 pt-5">
                    <span className="font-serif text-[13pt]">Rp.</span>
                    <SlantBand className="min-w-[70mm] text-[16pt] not-italic tabular-nums">{rupiah(pay.amount).replace(/^Rp\s?/, '')},-</SlantBand>
                  </div>
                </div>
                <div className="relative">
                  {pay.amount > MATERAI_MIN && (
                    <div className="absolute top-[11mm] left-0 grid h-[18mm] w-[22mm] place-items-center border border-dashed border-slate-500 bg-white/60 text-center text-[7pt] leading-tight text-slate-500">
                      METERAI<br />10.000
                    </div>
                  )}
                  <OurSignature s={s} p={p} heading={`${placeDate(s, p.doc.issuedDate)}\nYang menerima,`} />
                </div>
              </div>
            </div>
            {lunas && (
              <div className="pointer-events-none absolute right-[80mm] bottom-[11mm] rotate-[-12deg] rounded border-[3px] border-double border-red-600/80 px-4 py-1 text-[20pt] font-black tracking-[0.3em] text-red-600/80">
                LUNAS
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export const TEMPLATES = {
  order_list: OrderListDoc,
  invoice: InvoiceDoc,
  delivery_note: DeliveryNoteDoc,
  receipt: ReceiptDoc,
} as const
