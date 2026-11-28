import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowDown, ArrowUp, Boxes, ClipboardList, UserRound, X } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { ErrorText, Field, Loading } from '../components/ui'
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

  if (orderId && !loaded) return <Loading />

  const cancelTo = orderId ? `/pesanan/${orderId}` : '/pesanan'
  const saveLabel = save.isPending ? 'Menyimpan…' : 'Simpan Pesanan'

  return (
    <form onSubmit={submit}>
      <Page>
        <PageHeader
          title={orderId ? `Edit Pesanan ${existing.data?.number ?? ''}` : 'Pesanan Baru'}
          subtitle="Pilih customer & produk, isi jumlahnya. Dokumen dibuat dari halaman detail pesanan."
          actions={
            <div className="hidden gap-2 md:flex">
              <Link to={cancelTo} className="btn-ghost">Batal</Link>
              <button className="btn-primary" disabled={save.isPending || items.length === 0}>{saveLabel}</button>
            </div>
          }
        />

        <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_300px]">
          <section className="card p-4 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><UserRound className="size-4 text-brand-600" />Customer</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Pilih dari data customer" className="sm:col-span-2">
                <select className="input" value={customerId ?? ''} onChange={(e) => pickCustomer(e.target.value)}>
                  <option value="">— Customer baru / ketik manual —</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Nama">
                <input className="input" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} required />
              </Field>
              <Field label="Telepon">
                <input className="input" type="tel" inputMode="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
              </Field>
              <Field label="Alamat" className="sm:col-span-2">
                <textarea className="input" rows={2} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
              </Field>
              {customerId === null && (
                <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
                  <input type="checkbox" className="size-4 accent-brand-600" checked={saveCustomer} onChange={(e) => setSaveCustomer(e.target.checked)} />
                  Simpan sebagai customer baru
                </label>
              )}
            </div>
          </section>
          <section className="card space-y-4 p-4 sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold"><ClipboardList className="size-4 text-brand-600" />Pesanan</h2>
            <Field label="Tanggal pesanan">
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Catatan">
              <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </section>
        </div>

        <section className="card">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 className="flex items-center gap-2 font-semibold"><Boxes className="size-4 text-brand-600" />Produk dipesan</h2>
            <select className="input sm:max-w-sm" value="" onChange={(e) => addProduct(e.target.value)}>
              <option value="">+ Tambah produk dari katalog…</option>
              {activeProducts.map((p) => <option key={p.id} value={p.id}>{p.sku ? `${p.sku} — ` : ''}{p.name} ({rupiah(p.defaultPrice)}/{p.unit})</option>)}
            </select>
          </div>
          {items.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-slate-500">
              Belum ada produk. Pilih dari katalog di atas{activeProducts.length === 0 && <> — katalog masih kosong, <Link to="/produk" className="text-brand-600 underline">tambah produk</Link></>}.
            </p>
          ) : (
            <>
              <div className="hidden grid-cols-[28px_1fr_96px_96px_150px_130px_104px] gap-2 px-6 pt-3 text-xs font-medium text-slate-500 md:grid">
                <span>#</span><span>Produk</span><span>Qty</span><span>Satuan</span><span>Harga</span><span className="text-right">Subtotal</span><span />
              </div>
              <ul className="divide-y divide-slate-100">
                {items.map((it, i) => (
                  <li key={it.key} className="grid grid-cols-3 gap-2 px-4 py-3 md:grid-cols-[28px_1fr_96px_96px_150px_130px_104px] md:items-center md:px-6">
                    <span className="hidden text-sm text-slate-400 md:block">{i + 1}</span>
                    <label className="col-span-3 md:col-span-1">
                      <span className="mb-1 block text-xs text-slate-500 md:hidden">Produk {i + 1}</span>
                      <input className="input" aria-label="Nama produk" value={it.name} onChange={(e) => updateItem(it.key, { name: e.target.value })} required />
                    </label>
                    <label><span className="mb-1 block text-xs text-slate-500 md:hidden">Qty</span>
                      <input className="input" aria-label="Qty" type="number" inputMode="decimal" min={0} step="any" value={it.qty} onChange={(e) => updateItem(it.key, { qty: Number(e.target.value) })} required /></label>
                    <label><span className="mb-1 block text-xs text-slate-500 md:hidden">Satuan</span>
                      <input className="input" aria-label="Satuan" value={it.unit} onChange={(e) => updateItem(it.key, { unit: e.target.value })} required /></label>
                    <label><span className="mb-1 block text-xs text-slate-500 md:hidden">Harga</span>
                      <input className="input" aria-label="Harga" type="number" inputMode="numeric" min={0} value={it.price} onChange={(e) => updateItem(it.key, { price: Number(e.target.value) })} required /></label>
                    <div className="col-span-2 self-center text-sm font-semibold tabular-nums md:col-span-1 md:text-right">{rupiah(Math.round(it.qty * it.price))}</div>
                    <div className="flex justify-end text-slate-400">
                      <button type="button" className="btn-icon size-9" onClick={() => move(i, -1)} aria-label="Naik" disabled={i === 0}><ArrowUp className="size-4" /></button>
                      <button type="button" className="btn-icon size-9" onClick={() => move(i, 1)} aria-label="Turun" disabled={i === items.length - 1}><ArrowDown className="size-4" /></button>
                      <button type="button" className="btn-icon size-9 hover:bg-rose-50 hover:text-rose-600" onClick={() => setItems(items.filter((x) => x.key !== it.key))} aria-label="Hapus"><X className="size-4" /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden items-center justify-end gap-6 border-t border-slate-100 px-6 py-4 md:flex">
                <span className="font-semibold">Total</span>
                <span className="text-lg font-bold tabular-nums">{rupiah(total)}</span>
              </div>
            </>
          )}
        </section>
        <div className="mt-4"><ErrorText error={save.error} /></div>
      </Page>

      {/* phone: sticky total + save, above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-slate-500">Total ({items.length} item)</div>
          <div className="truncate text-base font-bold tabular-nums">{rupiah(total)}</div>
        </div>
        <button className="btn-primary" disabled={save.isPending || items.length === 0}>{saveLabel}</button>
      </div>
      <div className="h-20 md:hidden" />
    </form>
  )
}
