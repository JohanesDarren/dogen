import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { ErrorText, Field } from '../components/ui'
import { api } from '../lib/api'
import { rupiah, todayISO } from '../lib/format'
import { useApiMutation, useCustomers, useOrder, useProducts } from '../lib/queries'
import type { CustomerSnapshot, OrderDetail, OrderItem } from '../../shared/types'

type Item = Omit<OrderItem, 'subtotal' | 'id'> & { key: number }
let keySeq = 0

export function OrderFormPage() {
  const { id } = useParams()
  const orderId = id ? Number(id) : 0
  const existing = useOrder(orderId)
  const products = useProducts()
  const customers = useCustomers()
  const nav = useNavigate()

  const [date, setDate] = useState(todayISO())
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [customer, setCustomer] = useState<CustomerSnapshot>({ name: '', address: '', phone: '', email: '' })
  const [saveCustomer, setSaveCustomer] = useState(true)
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const o = existing.data
    if (!o || loaded) return
    setDate(o.date)
    setCustomerId(o.customerId)
    setCustomer(o.customer)
    setNotes(o.notes)
    setItems(o.items.map(({ subtotal: _s, id: _i, ...it }) => ({ ...it, key: ++keySeq })))
    setLoaded(true)
  }, [existing.data, loaded])

  const save = useApiMutation((body: unknown) =>
    orderId ? api<OrderDetail>(`/orders/${orderId}`, { method: 'PUT', json: body }) : api<OrderDetail>('/orders', { method: 'POST', json: body }))

  const total = useMemo(() => items.reduce((s, it) => s + Math.round(it.qty * it.price), 0), [items])
  const activeProducts = (products.data ?? []).filter((p) => p.active)

  function pickCustomer(value: string) {
    if (value === '') {
      setCustomerId(null)
      setCustomer({ name: '', address: '', phone: '', email: '' })
      return
    }
    const c = customers.data?.find((x) => x.id === Number(value))
    if (!c) return
    setCustomerId(c.id)
    setCustomer({ name: c.name, address: c.address, phone: c.phone, email: c.email })
  }

  function addProduct(value: string) {
    const p = products.data?.find((x) => x.id === Number(value))
    if (!p) return
    setItems([...items, { key: ++keySeq, productId: p.id, sku: p.sku, name: p.name, unit: p.unit, qty: 1, price: p.defaultPrice }])
  }

  const updateItem = (key: number, patch: Partial<Item>) => setItems(items.map((it) => (it.key === key ? { ...it, ...patch } : it)))
  const move = (i: number, dir: -1 | 1) => {
    const next = [...items]
    const j = i + dir
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    setItems(next)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(
      {
        date, customerId, customer, notes,
        saveCustomer: customerId === null && saveCustomer,
        items: items.map(({ key: _k, ...it }) => it),
      },
      { onSuccess: (o) => nav(`/pesanan/${o.id}`) },
    )
  }

  if (orderId && !loaded) return <div className="p-8 text-sm text-slate-500">Memuat…</div>

  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl p-8">
      <PageHeader
        title={orderId ? `Edit Pesanan ${existing.data?.number ?? ''}` : 'Pesanan Baru'}
        subtitle="Pilih customer & produk, isi jumlahnya. Dokumen dibuat dari halaman detail pesanan."
        actions={
          <>
            <Link to={orderId ? `/pesanan/${orderId}` : '/pesanan'} className="btn-ghost">Batal</Link>
            <button className="btn-primary" disabled={save.isPending || items.length === 0}>{save.isPending ? 'Menyimpan…' : 'Simpan Pesanan'}</button>
          </>
        }
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Customer</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Pilih dari data customer" className="col-span-2">
              <select className="input" value={customerId ?? ''} onChange={(e) => pickCustomer(e.target.value)}>
                <option value="">— Customer baru / ketik manual —</option>
                {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Nama">
              <input className="input" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} required />
            </Field>
            <Field label="Telepon">
              <input className="input" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
            </Field>
            <Field label="Alamat" className="col-span-2">
              <textarea className="input" rows={2} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
            </Field>
            {customerId === null && (
              <label className="col-span-2 flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={saveCustomer} onChange={(e) => setSaveCustomer(e.target.checked)} />
                Simpan sebagai customer baru
              </label>
            )}
          </div>
        </section>
        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Pesanan</h2>
          <Field label="Tanggal pesanan">
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Catatan">
            <textarea className="input" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </section>
      </div>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <h2 className="font-semibold">Produk dipesan</h2>
          <select className="input max-w-sm" value="" onChange={(e) => addProduct(e.target.value)}>
            <option value="">+ Tambah produk dari katalog…</option>
            {activeProducts.map((p) => <option key={p.id} value={p.id}>{p.sku ? `${p.sku} — ` : ''}{p.name} ({rupiah(p.defaultPrice)}/{p.unit})</option>)}
          </select>
        </div>
        {items.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            Belum ada produk. Pilih dari katalog di atas{activeProducts.length === 0 && <> — katalog masih kosong, <Link to="/produk" className="text-brand-700 underline">tambah produk</Link></>}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-3">#</th><th className="px-2 py-3">Produk</th><th className="w-28 px-2 py-3">Qty</th>
                  <th className="w-28 px-2 py-3">Satuan</th><th className="w-40 px-2 py-3">Harga</th><th className="w-36 px-2 py-3 text-right">Subtotal</th><th className="w-24" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, i) => (
                  <tr key={it.key}>
                    <td className="px-4 py-2 text-slate-400">{i + 1}</td>
                    <td className="px-2 py-2"><input className="input" value={it.name} onChange={(e) => updateItem(it.key, { name: e.target.value })} required /></td>
                    <td className="px-2 py-2"><input className="input" type="number" min={0} step="any" value={it.qty} onChange={(e) => updateItem(it.key, { qty: Number(e.target.value) })} required /></td>
                    <td className="px-2 py-2"><input className="input" value={it.unit} onChange={(e) => updateItem(it.key, { unit: e.target.value })} required /></td>
                    <td className="px-2 py-2"><input className="input" type="number" min={0} value={it.price} onChange={(e) => updateItem(it.key, { price: Number(e.target.value) })} required /></td>
                    <td className="px-2 py-2 text-right tabular-nums">{rupiah(Math.round(it.qty * it.price))}</td>
                    <td className="space-x-1 px-2 py-2 text-right whitespace-nowrap text-slate-400">
                      <button type="button" className="px-1 hover:text-slate-700" onClick={() => move(i, -1)} aria-label="Naik">↑</button>
                      <button type="button" className="px-1 hover:text-slate-700" onClick={() => move(i, 1)} aria-label="Turun">↓</button>
                      <button type="button" className="px-1 text-red-500 hover:text-red-700" onClick={() => setItems(items.filter((x) => x.key !== it.key))} aria-label="Hapus">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200">
                  <td colSpan={5} className="px-4 py-4 text-right font-semibold">Total</td>
                  <td className="px-2 py-4 text-right text-base font-semibold tabular-nums">{rupiah(total)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
      <div className="mt-4"><ErrorText error={save.error} /></div>
    </form>
  )
}
