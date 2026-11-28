import { useState } from 'react'
import { useNavigate } from 'react-router'
import { FileText } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { Badge, DataTable, Empty, Loading, SearchInput } from '../components/ui'
import { tanggal } from '../lib/format'
import { useDocuments } from '../lib/queries'
import { DOC_LABEL, type DocType } from '../../shared/types'

const TYPES = Object.keys(DOC_LABEL) as DocType[]
const tone: Record<DocType, string> = {
  order_list: 'bg-sky-50 text-sky-700',
  invoice: 'bg-brand-50 text-brand-700',
  delivery_note: 'bg-amber-50 text-amber-700',
  receipt: 'bg-emerald-50 text-emerald-700',
}

export function DocumentsPage() {
  const [type, setType] = useState<DocType | undefined>()
  const [q, setQ] = useState('')
  const docs = useDocuments(type)
  const nav = useNavigate()
  const list = (docs.data ?? []).filter((d) => `${d.number} ${d.orderNumber} ${d.customer.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <Page>
      <PageHeader title="Dokumen" subtitle="Semua dokumen yang sudah dibuat. Buka untuk cetak atau simpan PDF." />
      {/* underline tabs, horizontally scrollable on phones */}
      <div className="-mx-4 mb-4 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        <div className="flex gap-5 whitespace-nowrap">
          {[undefined, ...TYPES].map((t) => (
            <button key={t ?? 'all'} onClick={() => setType(t)}
              className={`-mb-px border-b-2 py-2.5 text-sm transition ${type === t ? 'border-brand-600 font-semibold text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t ? DOC_LABEL[t] : 'Semua'}
            </button>
          ))}
        </div>
      </div>
      <SearchInput className="mb-4 sm:max-w-xs" placeholder="Cari nomor / customer…" value={q} onChange={setQ} />
      {docs.isPending ? <Loading /> : (
        <DataTable
          rows={list}
          rowKey={(d) => d.id}
          onRowClick={(d) => nav(`/dokumen/${d.id}`)}
          empty={<Empty icon={<FileText className="size-6" />}>{q ? 'Tidak ada yang cocok.' : 'Belum ada dokumen.'}</Empty>}
          columns={[
            { head: 'Nomor', mobile: 'meta', cell: (d) => <span className="font-mono text-xs text-brand-700">{d.number}</span> },
            { head: 'Jenis', mobile: 'aside', cell: (d) => <Badge className={tone[d.type]}>{DOC_LABEL[d.type]}</Badge> },
            { head: 'Tanggal', className: 'whitespace-nowrap', cell: (d) => tanggal(d.issuedDate) },
            { head: 'Customer', mobile: 'title', cell: (d) => <span className="font-semibold text-slate-900">{d.customer.name}</span> },
            { head: 'Pesanan', cell: (d) => <span className="font-mono text-xs text-slate-500">{d.orderNumber}</span> },
          ]}
        />
      )}
    </Page>
  )
}
