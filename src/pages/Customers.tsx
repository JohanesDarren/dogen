import { useState, type FormEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { DeleteButton, Empty, ErrorText, Field, Modal, Table } from '../components/ui'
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
    <div className="mx-auto max-w-6xl p-8">
      <PageHeader
        title="Customer"
        subtitle="Data pelanggan tersimpan, tinggal dipilih saat membuat pesanan."
        actions={<button className="btn-primary" onClick={() => setEditing(blank)}>+ Customer</button>}
      />
      <input className="input mb-4 max-w-xs" placeholder="Cari nama / alamat / telp…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={['Nama', 'Alamat', 'Telepon', 'Email', '']}>
        {list.map((c) => (
          <tr key={c.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-medium">{c.name}</td>
            <td className="max-w-xs truncate px-4 py-3 text-slate-600">{c.address || '—'}</td>
            <td className="px-4 py-3">{c.phone || '—'}</td>
            <td className="px-4 py-3">{c.email || '—'}</td>
            <td className="space-x-4 px-4 py-3 text-right whitespace-nowrap">
              <button className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setEditing(c)}>Edit</button>
              <DeleteButton onConfirm={() => del.mutate(c.id)} />
            </td>
          </tr>
        ))}
      </Table>
      {customers.isSuccess && list.length === 0 && <Empty>Belum ada customer.</Empty>}
      {editing && <CustomerForm initial={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function CustomerForm({ initial, onClose }: { initial: Draft; onClose: () => void }) {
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
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="Nama" className="col-span-2">
          <input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
        </Field>
        <Field label="Alamat" className="col-span-2">
          <textarea className="input" rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label="Telepon"><input className="input" value={d.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Email"><input className="input" type="email" value={d.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Catatan" className="col-span-2">
          <textarea className="input" rows={2} value={d.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        <div className="col-span-2"><ErrorText error={save.error} /></div>
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={save.isPending}>Simpan</button>
        </div>
      </form>
    </Modal>
  )
}
