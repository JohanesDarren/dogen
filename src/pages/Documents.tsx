import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { Badge, Empty, Table } from '../components/ui'
import { tanggal } from '../lib/format'
import { useDocuments } from '../lib/queries'
import { DOC_LABEL, type DocType } from '../../shared/types'

const TYPES = Object.keys(DOC_LABEL) as DocType[]

export function DocumentsPage() {
  const [type, setType] = useState<DocType | undefined>()
  const [q, setQ] = useState('')
  const docs = useDocuments(type)
  const nav = useNavigate()
  const list = (docs.data ?? []).filter((d) => `${d.number} ${d.orderNumber} ${d.customer.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="mx-auto max-w-6xl p-8">
      <PageHeader title="Dokumen" subtitle="Semua dokumen yang sudah dibuat. Klik untuk melihat, cetak, atau simpan PDF." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[undefined, ...TYPES].map((t) => (
          <button key={t ?? 'all'} onClick={() => setType(t)}
            className={`rounded-full px-3 py-1.5 text-sm ${type === t ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {t ? DOC_LABEL[t] : 'Semua'}
          </button>
        ))}
        <input className="input ml-auto max-w-xs" placeholder="Cari nomor / customer…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Table head={['Nomor', 'Jenis', 'Tanggal', 'Customer', 'Pesanan']}>
        {list.map((d) => (
          <tr key={d.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(`/dokumen/${d.id}`)}>
            <td className="px-4 py-3 font-mono text-xs font-medium text-brand-700">{d.number}</td>
            <td className="px-4 py-3"><Badge>{DOC_LABEL[d.type]}</Badge></td>
            <td className="px-4 py-3 whitespace-nowrap">{tanggal(d.issuedDate)}</td>
            <td className="px-4 py-3 font-medium">{d.customer.name}</td>
            <td className="px-4 py-3 font-mono text-xs text-slate-500">{d.orderNumber}</td>
          </tr>
        ))}
      </Table>
      {docs.isSuccess && list.length === 0 && <Empty>Belum ada dokumen.</Empty>}
    </div>
  )
}
