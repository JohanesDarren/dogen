import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Plus, ShoppingBag } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { DataTable, Empty, Loading, PaymentBadge, SearchInput } from '../components/ui'
import { rupiah, tanggal } from '../lib/format'
import { useOrders } from '../lib/queries'

export function OrdersPage() {
  const orders = useOrders()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const list = (orders.data ?? []).filter((o) => `${o.number} ${o.customer.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <Page>
      <PageHeader
        title="Pesanan"
        subtitle="Input pesanan sekali, lalu generate semua dokumennya."
        actions={<Link to="/pesanan/baru" className="btn-primary hidden md:inline-flex"><Plus className="size-4" />Pesanan Baru</Link>}
      />
      <SearchInput className="mb-4 sm:max-w-xs" placeholder="Cari nomor / customer…" value={q} onChange={setQ} />
      {orders.isPending ? <Loading /> : (
        <DataTable
          rows={list}
          rowKey={(o) => o.id}
          onRowClick={(o) => nav(`/pesanan/${o.id}`)}
          empty={<Empty icon={<ShoppingBag className="size-6" />}>{q ? 'Tidak ada yang cocok.' : 'Belum ada pesanan.'}</Empty>}
          columns={[
            { head: 'Nomor', mobile: 'meta', cell: (o) => <span className="font-mono text-xs text-brand-700">{o.number}</span> },
            { head: 'Tanggal', className: 'whitespace-nowrap', cell: (o) => tanggal(o.date) },
            { head: 'Customer', mobile: 'title', cell: (o) => <span className="font-semibold text-slate-900">{o.customer.name}</span> },
            { head: 'Total', className: 'tabular-nums whitespace-nowrap', cell: (o) => rupiah(o.total) },
            { head: 'Dibayar', className: 'tabular-nums whitespace-nowrap text-slate-600', mobile: 'hide', cell: (o) => rupiah(o.paid) },
            { head: 'Status', mobile: 'aside', cell: (o) => <PaymentBadge status={o.paymentStatus} /> },
          ]}
        />
      )}
    </Page>
  )
}
