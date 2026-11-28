import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { Empty, PaymentBadge, Table } from '../components/ui'
import { rupiah, tanggal } from '../lib/format'
import { useOrders } from '../lib/queries'

export function OrdersPage() {
  const orders = useOrders()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const list = (orders.data ?? []).filter((o) => `${o.number} ${o.customer.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="mx-auto max-w-6xl p-8">
      <PageHeader
        title="Pesanan"
        subtitle="Input pesanan sekali, lalu generate List Pemesanan, Invoice, Surat Jalan, dan Kwitansi."
        actions={<Link to="/pesanan/baru" className="btn-primary">+ Pesanan Baru</Link>}
      />
      <input className="input mb-4 max-w-xs" placeholder="Cari nomor / customer…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={['Nomor', 'Tanggal', 'Customer', 'Total', 'Dibayar', 'Status']}>
        {list.map((o) => (
          <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => nav(`/pesanan/${o.id}`)}>
            <td className="px-4 py-3 font-mono text-xs font-medium text-brand-700">{o.number}</td>
            <td className="px-4 py-3 whitespace-nowrap">{tanggal(o.date)}</td>
            <td className="px-4 py-3 font-medium">{o.customer.name}</td>
            <td className="px-4 py-3 tabular-nums">{rupiah(o.total)}</td>
            <td className="px-4 py-3 tabular-nums text-slate-600">{rupiah(o.paid)}</td>
            <td className="px-4 py-3"><PaymentBadge status={o.paymentStatus} /></td>
          </tr>
        ))}
      </Table>
      {orders.isSuccess && list.length === 0 && <Empty>Belum ada pesanan.</Empty>}
    </div>
  )
}
