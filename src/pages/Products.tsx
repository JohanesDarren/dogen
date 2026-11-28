import { useState, type FormEvent } from 'react'
import { Boxes, Plus } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { Badge, DataTable, DeleteButton, Empty, ErrorText, Field, Loading, Modal, SearchInput, Switch } from '../components/ui'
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
    <Page>
      <PageHeader
        title="Produk"
        subtitle="Katalog produk untuk dipilih saat membuat pesanan. Jumlah diisi di setiap pesanan."
        actions={<button className="btn-primary" onClick={() => setEditing(blank)}><Plus className="size-4" />Produk</button>}
      />
      <SearchInput className="mb-4 sm:max-w-xs" placeholder="Cari kode / nama…" value={q} onChange={setQ} />
      {products.isPending ? <Loading /> : (
        <DataTable
          rows={list}
          rowKey={(p) => p.id}
          onRowClick={setEditing}
          empty={<Empty icon={<Boxes className="size-6" />}>{q ? 'Tidak ada yang cocok.' : 'Belum ada produk.'}</Empty>}
          columns={[
            { head: 'Kode', mobile: 'meta', cell: (p) => <span className="font-mono text-xs text-slate-500">{p.sku || '—'}</span> },
            { head: 'Nama', mobile: 'title', cell: (p) => <span className="font-semibold text-slate-900">{p.name}</span> },
            { head: 'Satuan', cell: (p) => p.unit },
            { head: 'Harga', className: 'tabular-nums whitespace-nowrap', cell: (p) => rupiah(p.defaultPrice) },
            { head: 'Status', mobile: 'aside', cell: (p) => p.active ? <Badge className="bg-emerald-50 text-emerald-700" dot="bg-emerald-500">Aktif</Badge> : <Badge>Nonaktif</Badge> },
            { head: '', mobile: 'hide', className: 'w-12 text-right', cell: (p) => <DeleteButton icon onConfirm={() => del.mutate(p.id)} /> },
          ]}
        />
      )}
      {editing && <ProductForm initial={editing} onClose={() => setEditing(null)} onDelete={editing.id ? () => del.mutate(editing.id!, { onSuccess: () => setEditing(null) }) : undefined} />}
    </Page>
  )
}

function ProductForm({ initial, onClose, onDelete }: { initial: Draft; onClose: () => void; onDelete?: () => void }) {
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
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama produk" className="sm:col-span-2">
          <input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
        </Field>
        <Field label="Kode / SKU">
          <input className="input" value={d.sku} onChange={(e) => set('sku', e.target.value)} />
        </Field>
        <Field label="Satuan">
          <input className="input" value={d.unit} onChange={(e) => set('unit', e.target.value)} placeholder="pcs, kg, dus…" required />
        </Field>
        <Field label="Harga default (Rp)" className="sm:col-span-2" hint="Bisa diubah lagi per pesanan.">
          <input className="input" type="number" min={0} value={d.defaultPrice} onChange={(e) => set('defaultPrice', Number(e.target.value))} required />
        </Field>
        <Field label="Keterangan" className="sm:col-span-2">
          <textarea className="input" rows={2} value={d.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="sm:col-span-2"><Switch label="Aktif" hint="Muncul di pilihan produk saat membuat pesanan" checked={d.active} onChange={(v) => set('active', v)} /></div>
        <div className="sm:col-span-2"><ErrorText error={save.error} /></div>
        <div className="flex items-center gap-2 sm:col-span-2">
          {onDelete && <DeleteButton onConfirm={onDelete} />}
          <button type="button" className="btn-ghost ml-auto" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={save.isPending}>Simpan</button>
        </div>
      </form>
    </Modal>
  )
}
