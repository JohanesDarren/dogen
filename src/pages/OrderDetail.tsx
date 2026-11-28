import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { DeleteButton, ErrorText, Field, PaymentBadge } from '../components/ui'
import { api } from '../lib/api'
import { angka, rupiah, tanggal, todayISO } from '../lib/format'
import { useApiMutation, useGenerateDocument, useOrder } from '../lib/queries'
import { DOC_LABEL, SHIPMENT_STATUS_LABEL, type DocSummary, type DocType, type OrderDetail, type ShipmentStatus } from '../../shared/types'

export function OrderDetailPage() {
  const id = Number(useParams().id)
  const order = useOrder(id)
  const nav = useNavigate()
  const del = useApiMutation(() => api(`/orders/${id}`, { method: 'DELETE' }))

  if (order.isPending) return <div className="p-8 text-sm text-slate-500">Memuat…</div>
  if (order.error) return <div className="p-8"><ErrorText error={order.error} /></div>
  const o = order.data

  return (
    <div className="mx-auto max-w-6xl p-8">
      <Link to="/pesanan" className="text-sm text-slate-500 hover:text-slate-700">← Semua pesanan</Link>
      <PageHeader
        title={`Pesanan ${o.number}`}
        subtitle={`${tanggal(o.date)} · ${o.customer.name}`}
        actions={
          <>
            <DeleteButton label="Hapus pesanan" onConfirm={() => del.mutate(undefined, { onSuccess: () => nav('/pesanan') })} />
            <Link to={`/pesanan/${id}/edit`} className="btn-ghost border border-slate-300">Edit</Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-semibold">Produk ({o.items.length})</h2>
              <PaymentBadge status={o.paymentStatus} />
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {o.items.map((it, i) => (
                  <tr key={it.id}>
                    <td className="w-10 px-6 py-2.5 text-slate-400">{i + 1}</td>
                    <td className="py-2.5">{it.name}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{angka(it.qty)} {it.unit} × {rupiah(it.price)}</td>
                    <td className="px-6 py-2.5 text-right tabular-nums">{rupiah(it.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-slate-200 font-semibold">
                <tr><td colSpan={3} className="px-6 py-3 text-right">Total</td><td className="px-6 py-3 text-right tabular-nums">{rupiah(o.total)}</td></tr>
              </tfoot>
            </table>
          </section>

          <Payments order={o} />
          <Shipments order={o} />
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Dokumen</h2>
            <div className="space-y-2">
              <DocButton order={o} type="order_list" />
              <DocButton order={o} type="invoice" />
            </div>
            <p className="mt-3 text-xs text-slate-500">Surat Jalan dibuat per jadwal kirim, Kwitansi per pembayaran (lihat di kiri).</p>
          </section>
          <section className="card space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-semibold">Customer</h2>
            <div className="font-medium">{o.customer.name}</div>
            {o.customer.address && <div className="whitespace-pre-line text-slate-600">{o.customer.address}</div>}
            {o.customer.phone && <div className="text-slate-600">{o.customer.phone}</div>}
            {o.notes && <div className="mt-3 border-t border-slate-100 pt-3 text-slate-600">{o.notes}</div>}
          </section>
        </aside>
      </div>
    </div>
  )
}

function findDoc(o: OrderDetail, type: DocType, extra?: Partial<DocSummary>) {
  return o.documents.find((d) => d.type === type && (!extra?.shipmentId || d.shipmentId === extra.shipmentId) && (!extra?.paymentId || d.paymentId === extra.paymentId))
}

function DocButton({ order, type, shipmentId, paymentId, compact }: { order: OrderDetail; type: DocType; shipmentId?: number; paymentId?: number; compact?: boolean }) {
  const gen = useGenerateDocument()
  const nav = useNavigate()
  const doc = findDoc(order, type, { shipmentId, paymentId })

  if (doc) {
    return (
      <Link to={`/dokumen/${doc.id}`} className={compact ? 'text-sm font-medium text-brand-700 hover:underline' : 'flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5 text-sm hover:border-brand-600'}>
        {compact ? DOC_LABEL[type] : <><span className="font-medium">{DOC_LABEL[type]}</span><span className="font-mono text-xs text-brand-700">{doc.number} →</span></>}
      </Link>
    )
  }
  return (
    <button
      type="button"
      disabled={gen.isPending}
      onClick={() => gen.mutate({ type, orderId: order.id, shipmentId, paymentId }, { onSuccess: (d) => nav(`/dokumen/${d.id}`) })}
      className={compact ? 'text-sm font-medium text-brand-700 hover:underline' : 'btn-primary w-full justify-between'}
    >
      {compact ? `+ ${DOC_LABEL[type]}` : <><span>Buat {DOC_LABEL[type]}</span><span>+</span></>}
    </button>
  )
}

function Payments({ order: o }: { order: OrderDetail }) {
  const [form, setForm] = useState({ date: todayISO(), amount: 0, method: 'transfer', note: '' })
  const remaining = o.total - o.paid
  const add = useApiMutation((b: typeof form) => api(`/orders/${o.id}/payments`, { method: 'POST', json: b }))
  const del = useApiMutation((pid: number) => api(`/orders/${o.id}/payments/${pid}`, { method: 'DELETE' }))

  function submit(e: FormEvent) {
    e.preventDefault()
    add.mutate(form, { onSuccess: () => setForm({ ...form, amount: 0, note: '' }) })
  }

  return (
    <section className="card">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2 className="font-semibold">Pembayaran</h2>
        <div className="text-sm text-slate-600">Dibayar <b className="tabular-nums">{rupiah(o.paid)}</b> · Sisa <b className="tabular-nums">{rupiah(remaining)}</b></div>
      </div>
      {o.payments.length > 0 && (
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {o.payments.map((p, i) => (
              <tr key={p.id}>
                <td className="px-6 py-2.5 text-slate-500">#{i + 1}</td>
                <td className="py-2.5">{tanggal(p.date)}</td>
                <td className="px-3 py-2.5 capitalize text-slate-600">{p.method}{p.note && ` · ${p.note}`}</td>
                <td className="px-3 py-2.5 text-right font-medium tabular-nums">{rupiah(p.amount)}</td>
                <td className="space-x-4 px-6 py-2.5 text-right whitespace-nowrap">
                  <DocButton order={o} type="receipt" paymentId={p.id} compact />
                  <DeleteButton onConfirm={() => del.mutate(p.id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {remaining > 0 ? (
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:grid-cols-[140px_1fr_120px_1fr_auto] sm:items-end">
          <Field label="Tanggal"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></Field>
          <Field label="Jumlah (Rp)">
            <input type="number" className="input" min={1} max={remaining} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required />
          </Field>
          <Field label="Metode">
            <select className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="transfer">Transfer</option><option value="tunai">Tunai</option><option value="giro">Giro</option>
            </select>
          </Field>
          <Field label="Keterangan"><input className="input" placeholder="DP / cicilan / pelunasan" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost border border-slate-300" onClick={() => setForm({ ...form, amount: remaining })}>Lunasi</button>
            <button className="btn-primary" disabled={add.isPending}>Catat</button>
          </div>
          <div className="col-span-full"><ErrorText error={add.error} /></div>
        </form>
      ) : (
        <p className="border-t border-slate-100 px-6 py-3 text-sm text-emerald-700">Pesanan sudah lunas.</p>
      )}
    </section>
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
    <section className="card">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2 className="font-semibold">Jadwal Kirim</h2>
        {!form && <button className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setForm(blank)}>+ Jadwal kirim</button>}
      </div>
      {o.shipments.length === 0 && !form && <p className="px-6 py-4 text-sm text-slate-500">Belum ada jadwal kirim.</p>}
      {o.shipments.length > 0 && (
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {o.shipments.map((s) => (
              <tr key={s.id}>
                <td className="px-6 py-2.5 whitespace-nowrap">{tanggal(s.date)}</td>
                <td className="py-2.5 text-slate-600">{[s.driver, s.vehicleNo].filter(Boolean).join(' · ') || '—'}</td>
                <td className="px-3 py-2.5">
                  <select className="rounded border border-slate-200 bg-white px-1.5 py-1 text-xs" value={s.status} onChange={(e) => setStatus.mutate({ s, status: e.target.value as ShipmentStatus })}>
                    {Object.entries(SHIPMENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="space-x-4 px-6 py-2.5 text-right whitespace-nowrap">
                  <DocButton order={o} type="delivery_note" shipmentId={s.id} compact />
                  <DeleteButton onConfirm={() => del.mutate(s.id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {form && (
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:grid-cols-3">
          <Field label="Tanggal kirim"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></Field>
          <Field label="Sopir"><input className="input" value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} /></Field>
          <Field label="No. kendaraan"><input className="input" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })} /></Field>
          <Field label="Alamat kirim" className="col-span-2 sm:col-span-3">
            <textarea className="input" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="Catatan" className="col-span-2 sm:col-span-3"><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="col-span-full flex items-center justify-between">
            <ErrorText error={add.error} />
            <div className="ml-auto flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Batal</button>
              <button className="btn-primary" disabled={add.isPending}>Simpan jadwal</button>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}

