import { useState, type FormEvent } from 'react'
import { Plus, Users } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { DataTable, DeleteButton, Empty, ErrorText, Field, Loading, Modal, SearchInput } from '../components/ui'
import { api } from '../lib/api'
import { useApiMutation, useCustomers } from '../lib/queries'
import type { Customer } from '../../shared/types'

type Draft = Omit<Customer, 'id'> & { id?: number }
const blank: Draft = { name: '', address: '', phone: '', email: '', notes: '' }

export function CustomersPage() {
  const customers = useCustomers()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Draft | null>(null)
  const del = useApiMutation((id: number) => api(`/customers/${id}`, { method: 'DELETE' }))
  const list = (customers.data ?? []).filter((c) => `${c.name} ${c.address} ${c.phone}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <Page>
      <PageHeader
        title="Customer"
        subtitle="Data pelanggan tersimpan, tinggal dipilih saat membuat pesanan."
        actions={<button className="btn-primary" onClick={() => setEditing(blank)}><Plus className="size-4" />Customer</button>}
      />
      <SearchInput className="mb-4 sm:max-w-xs" placeholder="Cari nama / alamat / telp…" value={q} onChange={setQ} />
      {customers.isPending ? <Loading /> : (
        <DataTable
          rows={list}
          rowKey={(c) => c.id}
          onRowClick={setEditing}
          empty={<Empty icon={<Users className="size-6" />}>{q ? 'Tidak ada yang cocok.' : 'Belum ada customer.'}</Empty>}
          columns={[
            { head: 'Nama', mobile: 'title', cell: (c) => <span className="font-semibold text-slate-900">{c.name}</span> },
            { head: 'Alamat', mobile: 'meta', className: 'max-w-xs truncate text-slate-600', cell: (c) => c.address || '—' },
            { head: 'Telepon', cell: (c) => c.phone || '—' },
            { head: 'Email', cell: (c) => c.email || '—' },
            { head: '', mobile: 'hide', className: 'w-12 text-right', cell: (c) => <DeleteButton icon onConfirm={() => del.mutate(c.id)} /> },
          ]}
        />
      )}
      {editing && <CustomerForm initial={editing} onClose={() => setEditing(null)} onDelete={editing.id ? () => del.mutate(editing.id!, { onSuccess: () => setEditing(null) }) : undefined} />}
    </Page>
  )
}

function CustomerForm({ initial, onClose, onDelete }: { initial: Draft; onClose: () => void; onDelete?: () => void }) {
  const [d, setD] = useState(initial)
  const save = useApiMutation((v: Draft) => {
    const { id, ...data } = v
    return id ? api(`/customers/${id}`, { method: 'PUT', json: data }) : api('/customers', { method: 'POST', json: data })
  })
  const set = (k: keyof Draft, v: string) => setD({ ...d, [k]: v })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(d, { onSuccess: onClose })
  }

  return (
    <Modal title={d.id ? 'Edit Customer' : 'Customer Baru'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama" className="sm:col-span-2">
          <input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
        </Field>
        <Field label="Alamat" className="sm:col-span-2">
          <textarea className="input" rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label="Telepon"><input className="input" value={d.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Email"><input className="input" type="email" value={d.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Catatan" className="sm:col-span-2">
          <textarea className="input" rows={2} value={d.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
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
