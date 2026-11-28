import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ChevronRight, FileText, MapPin, Pencil, Phone, Plus, Truck, Wallet } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { DeleteButton, ErrorText, Field, Loading, PaymentBadge } from '../components/ui'
import { api } from '../lib/api'
import { angka, rupiah, tanggal, todayISO } from '../lib/format'
import { useApiMutation, useGenerateDocument, useOrder } from '../lib/queries'
import { DOC_LABEL, SHIPMENT_STATUS_LABEL, type DocSummary, type DocType, type OrderDetail, type ShipmentStatus } from '../../shared/types'

export function OrderDetailPage() {
  const id = Number(useParams().id)
  const order = useOrder(id)
  const nav = useNavigate()
  const del = useApiMutation(() => api(`/orders/${id}`, { method: 'DELETE' }))

  if (order.isPending) return <Loading />
  if (order.error) return <Page><ErrorText error={order.error} /></Page>
  const o = order.data

  return (
    <Page>
      <Link to="/pesanan" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" />Semua pesanan
      </Link>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Pesanan <span className="font-mono text-lg text-brand-700 sm:text-xl">{o.number}</span></span>}
        subtitle={`${tanggal(o.date)} · ${o.customer.name}`}
        actions={
          <>
            <DeleteButton label="Hapus pesanan" onConfirm={() => del.mutate(undefined, { onSuccess: () => nav('/pesanan') })} />
            <Link to={`/pesanan/${id}/edit`} className="btn-outline"><Pencil className="size-4" />Edit</Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <Section title={`Produk (${o.items.length})`} right={<PaymentBadge status={o.paymentStatus} />}>
            <ul className="divide-y divide-slate-100">
              {o.items.map((it, i) => (
                <li key={it.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                  <span className="mt-0.5 w-5 shrink-0 text-xs text-slate-400">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{it.name}</div>
                    <div className="text-xs text-slate-500 tabular-nums">{angka(it.qty)} {it.unit} × {rupiah(it.price)}</div>
                  </div>
                  <div className="text-sm font-semibold tabular-nums">{rupiah(it.subtotal)}</div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3.5 sm:px-5">
              <span className="text-sm font-semibold">Total</span>
              <span className="text-lg font-bold tabular-nums">{rupiah(o.total)}</span>
            </div>
          </Section>

          <Payments order={o} />
          <Shipments order={o} />
        </div>

        <aside className="space-y-5">
          <Section title="Dokumen">
            <div className="space-y-2 p-4 sm:p-5">
              <DocButton order={o} type="order_list" />
              <DocButton order={o} type="invoice" />
              <p className="pt-1 text-xs text-slate-500">Surat Jalan dibuat per jadwal kirim, Kwitansi per pembayaran.</p>
            </div>
          </Section>
          <Section title="Customer">
            <div className="space-y-2 p-4 text-sm sm:p-5">
              <div className="font-semibold">{o.customer.name}</div>
              {o.customer.address && <div className="flex gap-2 text-slate-600"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" /><span className="whitespace-pre-line">{o.customer.address}</span></div>}
              {o.customer.phone && <a href={`tel:${o.customer.phone}`} className="flex gap-2 text-slate-600 hover:text-brand-600"><Phone className="mt-0.5 size-4 shrink-0 text-slate-400" />{o.customer.phone}</a>}
              {o.notes && <div className="mt-3 border-t border-slate-100 pt-3 text-slate-600">{o.notes}</div>}
            </div>
          </Section>
        </aside>
      </div>
    </Page>
  )
}

function Section({ title, right, children }: { title: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  )
}

function findDoc(o: OrderDetail, type: DocType, extra?: Partial<DocSummary>) {
  return o.documents.find((d) => d.type === type && (!extra?.shipmentId || d.shipmentId === extra.shipmentId) && (!extra?.paymentId || d.paymentId === extra.paymentId))
}

function DocButton({ order, type, shipmentId, paymentId, compact }: { order: OrderDetail; type: DocType; shipmentId?: number; paymentId?: number; compact?: boolean }) {
  const gen = useGenerateDocument()
  const nav = useNavigate()
  const doc = findDoc(order, type, { shipmentId, paymentId })
  const chip = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition'

  if (doc) {
    return compact ? (
      <Link to={`/dokumen/${doc.id}`} className={`${chip} bg-brand-50 text-brand-700 hover:bg-brand-100`}><FileText className="size-4" />{DOC_LABEL[type]}</Link>
    ) : (
      <Link to={`/dokumen/${doc.id}`} className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-3 text-sm transition hover:border-brand-200 hover:bg-brand-50/40">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-600"><FileText className="size-4" /></span>
        <span className="flex-1">
          <span className="block font-semibold">{DOC_LABEL[type]}</span>
          <span className="block font-mono text-xs text-brand-700">{doc.number}</span>
        </span>
        <ChevronRight className="size-4 text-slate-300" />
      </Link>
    )
  }
  const make = () => gen.mutate({ type, orderId: order.id, shipmentId, paymentId }, { onSuccess: (d) => nav(`/dokumen/${d.id}`) })
  return compact ? (
    <button type="button" disabled={gen.isPending} onClick={make} className={`${chip} text-brand-600 hover:bg-brand-50`}><Plus className="size-4" />{DOC_LABEL[type]}</button>
  ) : (
    <button type="button" disabled={gen.isPending} onClick={make} className="btn-primary w-full justify-between">
      <span>Buat {DOC_LABEL[type]}</span><Plus className="size-4" />
    </button>
  )
}

function Payments({ order: o }: { order: OrderDetail }) {
  const [form, setForm] = useState({ date: todayISO(), amount: 0, method: 'transfer', note: '' })
  const remaining = o.total - o.paid
  const add = useApiMutation((b: typeof form) => api(`/orders/${o.id}/payments`, { method: 'POST', json: b }))
  const del = useApiMutation((pid: number) => api(`/orders/${o.id}/payments/${pid}`, { method: 'DELETE' }))
  const pct = o.total > 0 ? Math.min(100, Math.round((o.paid / o.total) * 100)) : 0

  function submit(e: FormEvent) {
    e.preventDefault()
    add.mutate(form, { onSuccess: () => setForm({ ...form, amount: 0, note: '' }) })
  }

  return (
    <Section title="Pembayaran" right={<span className="text-xs font-semibold text-slate-500 tabular-nums">{pct}%</span>}>
      <div className="px-4 pt-3.5 sm:px-5">
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>Dibayar <b className="text-slate-800 tabular-nums">{rupiah(o.paid)}</b></span>
          <span>Sisa <b className="text-slate-800 tabular-nums">{rupiah(remaining)}</b></span>
        </div>
      </div>
      {o.payments.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {o.payments.map((p, i) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><Wallet className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold tabular-nums">{rupiah(p.amount)}</div>
                <div className="truncate text-xs text-slate-500 capitalize">#{i + 1} · {tanggal(p.date)} · {p.method}{p.note && ` · ${p.note}`}</div>
              </div>
              <div className="flex items-center gap-1">
                <DocButton order={o} type="receipt" paymentId={p.id} compact />
                <DeleteButton icon onConfirm={() => del.mutate(p.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 ? (
        <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5 xl:grid-cols-[150px_1fr_130px_1fr]">
          <Field label="Tanggal"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></Field>
          <Field label="Jumlah (Rp)">
            <input type="number" inputMode="numeric" className="input" min={1} max={remaining} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required />
          </Field>
          <Field label="Metode">
            <select className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="transfer">Transfer</option><option value="tunai">Tunai</option><option value="giro">Giro</option>
            </select>
          </Field>
          <Field label="Keterangan"><input className="input" placeholder="DP / cicilan" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="col-span-full flex flex-wrap items-center gap-2">
            <ErrorText error={add.error} />
            <button type="button" className="btn-outline ml-auto" onClick={() => setForm({ ...form, amount: remaining })}>Lunasi</button>
            <button className="btn-primary" disabled={add.isPending}><Plus className="size-4" />Catat pembayaran</button>
          </div>
        </form>
      ) : (
        <p className="mt-3 border-t border-slate-100 px-4 py-3 text-sm font-medium text-emerald-700 sm:px-5">Pesanan sudah lunas.</p>
      )}
    </Section>
  )
}

function Shipments({ order: o }: { order: OrderDetail }) {
  const blank = { date: todayISO(), driver: '', vehicleNo: '', address: o.customer.address, notes: '' }
  const [form, setForm] = useState<typeof blank | null>(null)
  const add = useApiMutation((b: typeof blank) => api('/shipments', { method: 'POST', json: { ...b, orderId: o.id } }))
  const setStatus = useApiMutation(({ s, status }: { s: OrderDetail['shipments'][number]; status: ShipmentStatus }) =>
    api(`/shipments/${s.id}`, { method: 'PUT', json: { ...s, status } }))
  const del = useApiMutation((sid: number) => api(`/shipments/${sid}`, { method: 'DELETE' }))

  function submit(e: FormEvent) {
    e.preventDefault()
    add.mutate(form!, { onSuccess: () => setForm(null) })
  }

  return (
    <Section title="Jadwal Kirim" right={!form && (
      <button className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-brand-600 hover:bg-brand-50" onClick={() => setForm(blank)}>
        <Plus className="size-4" />Jadwal
      </button>
    )}>
      {o.shipments.length === 0 && !form && <p className="px-4 py-4 text-sm text-slate-500 sm:px-5">Belum ada jadwal kirim.</p>}
      {o.shipments.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {o.shipments.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600"><Truck className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{tanggal(s.date)}</div>
                <div className="truncate text-xs text-slate-500">{[s.driver, s.vehicleNo].filter(Boolean).join(' · ') || 'Sopir belum diisi'}</div>
              </div>
              <div className="flex items-center gap-1">
                <select aria-label="Status kirim" className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm" value={s.status}
                  onChange={(e) => setStatus.mutate({ s, status: e.target.value as ShipmentStatus })}>
                  {Object.entries(SHIPMENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <DocButton order={o} type="delivery_note" shipmentId={s.id} compact />
                <DeleteButton icon onConfirm={() => del.mutate(s.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {form && (
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:grid-cols-3 sm:px-5">
          <Field label="Tanggal kirim" className="col-span-2 sm:col-span-1"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></Field>
          <Field label="Sopir"><input className="input" value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} /></Field>
          <Field label="No. kendaraan"><input className="input" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })} /></Field>
          <Field label="Alamat kirim" className="col-span-2 sm:col-span-3">
            <textarea className="input" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="Catatan" className="col-span-2 sm:col-span-3"><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="col-span-full flex flex-wrap items-center gap-2">
            <ErrorText error={add.error} />
            <button type="button" className="btn-ghost ml-auto" onClick={() => setForm(null)}>Batal</button>
            <button className="btn-primary" disabled={add.isPending}>Simpan jadwal</button>
          </div>
        </form>
      )}
    </Section>
  )
}
