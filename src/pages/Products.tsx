import { useState, type FormEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Badge, DeleteButton, Empty, ErrorText, Field, Modal, Table } from '../components/ui'
import { api } from '../lib/api'
import { rupiah } from '../lib/format'
import { useApiMutation, useProducts } from '../lib/queries'
import type { Product } from '../../shared/types'

type Draft = Omit<Product, 'id'> & { id?: number }
const blank: Draft = { sku: '', name: '', unit: 'pcs', defaultPrice: 0, description: '', active: true }

export function ProductsPage() {
  const products = useProducts()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Draft | null>(null)
  const del = useApiMutation((id: number) => api(`/products/${id}`, { method: 'DELETE' }))

  const list = (products.data ?? []).filter((p) => `${p.sku} ${p.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="mx-auto max-w-6xl p-8">
      <PageHeader
        title="Produk"
        subtitle="Katalog produk untuk dipilih saat membuat pesanan. Jumlah diisi di setiap pesanan."
        actions={<button className="btn-primary" onClick={() => setEditing(blank)}>+ Produk</button>}
      />
      <input className="input mb-4 max-w-xs" placeholder="Cari kode / nama…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={['Kode', 'Nama', 'Satuan', 'Harga', 'Status', '']}>
        {list.map((p) => (
          <tr key={p.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku || '—'}</td>
            <td className="px-4 py-3 font-medium">{p.name}</td>
            <td className="px-4 py-3">{p.unit}</td>
            <td className="px-4 py-3 tabular-nums">{rupiah(p.defaultPrice)}</td>
            <td className="px-4 py-3">{p.active ? <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">Aktif</Badge> : <Badge>Nonaktif</Badge>}</td>
            <td className="space-x-4 px-4 py-3 text-right whitespace-nowrap">
              <button className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setEditing(p)}>Edit</button>
              <DeleteButton onConfirm={() => del.mutate(p.id)} />
            </td>
          </tr>
        ))}
      </Table>
      {products.isSuccess && list.length === 0 && <Empty>Belum ada produk.</Empty>}
      {editing && <ProductForm initial={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function ProductForm({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const [d, setD] = useState(initial)
  const save = useApiMutation((v: Draft) => {
    const { id, ...data } = v
    return id ? api(`/products/${id}`, { method: 'PUT', json: data }) : api('/products', { method: 'POST', json: data })
  })
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD({ ...d, [k]: v })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(d, { onSuccess: onClose })
  }

  return (
    <Modal title={d.id ? 'Edit Produk' : 'Produk Baru'} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="Nama produk" className="col-span-2">
          <input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
        </Field>
        <Field label="Kode / SKU">
          <input className="input" value={d.sku} onChange={(e) => set('sku', e.target.value)} />
        </Field>
        <Field label="Satuan">
          <input className="input" value={d.unit} onChange={(e) => set('unit', e.target.value)} placeholder="pcs, kg, dus…" required />
        </Field>
        <Field label="Harga default (Rp)" className="col-span-2" hint="Bisa diubah lagi per pesanan.">
          <input className="input" type="number" min={0} value={d.defaultPrice} onChange={(e) => set('defaultPrice', Number(e.target.value))} required />
        </Field>
        <Field label="Keterangan" className="col-span-2">
          <textarea className="input" rows={2} value={d.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <label className="col-span-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={d.active} onChange={(e) => set('active', e.target.checked)} /> Aktif (muncul di pilihan produk)
        </label>
        <div className="col-span-2"><ErrorText error={save.error} /></div>
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={save.isPending}>Simpan</button>
        </div>
      </form>
    </Modal>
  )
}
