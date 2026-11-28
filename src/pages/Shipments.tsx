import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { Badge, Empty, Table } from '../components/ui'
import { tanggal, todayISO } from '../lib/format'
import { useGenerateDocument, useShipments } from '../lib/queries'
import { SHIPMENT_STATUS_LABEL, type ShipmentStatus } from '../../shared/types'

const color: Record<ShipmentStatus, string> = {
  scheduled: 'bg-sky-50 text-sky-700 ring-sky-200',
  shipped: 'bg-amber-50 text-amber-700 ring-amber-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

export function ShipmentsPage() {
  const shipments = useShipments()
  const gen = useGenerateDocument()
  const nav = useNavigate()
  const today = todayISO()
  const rows = shipments.data ?? []
  const upcoming = rows.filter((s) => s.date >= today || s.status !== 'delivered')
  const past = rows.filter((s) => !upcoming.includes(s)).reverse()

  const section = (title: string, list: typeof rows) => (
    <>
      <h2 className="mt-8 mb-3 text-sm font-semibold text-slate-700">{title}</h2>
      <Table head={['Tanggal', 'Pesanan', 'Customer', 'Sopir / Kendaraan', 'Status', 'Surat Jalan']}>
        {list.map((s) => (
          <tr key={s.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 whitespace-nowrap">
              {tanggal(s.date)} {s.date === today && <Badge className="ml-1 bg-brand-50 text-brand-700 ring-brand-100">Hari ini</Badge>}
            </td>
            <td className="px-4 py-3"><Link to={`/pesanan/${s.orderId}`} className="font-mono text-xs text-brand-700 hover:underline">{s.orderNumber}</Link></td>
            <td className="px-4 py-3 font-medium">{s.customer.name}</td>
            <td className="px-4 py-3 text-slate-600">{[s.driver, s.vehicleNo].filter(Boolean).join(' · ') || '—'}</td>
            <td className="px-4 py-3"><Badge className={color[s.status]}>{SHIPMENT_STATUS_LABEL[s.status]}</Badge></td>
            <td className="px-4 py-3">
              {s.documentId ? (
                <Link to={`/dokumen/${s.documentId}`} className="font-mono text-xs text-brand-700 hover:underline">{s.documentNumber}</Link>
              ) : (
                <button className="text-sm font-medium text-brand-700 hover:underline" disabled={gen.isPending}
                  onClick={() => gen.mutate({ type: 'delivery_note', orderId: s.orderId, shipmentId: s.id }, { onSuccess: (d) => nav(`/dokumen/${d.id}`) })}>
                  + Buat
                </button>
              )}
            </td>
          </tr>
        ))}
      </Table>
      {list.length === 0 && <Empty>Tidak ada.</Empty>}
    </>
  )

  return (
    <div className="mx-auto max-w-6xl p-8">
      <PageHeader title="Jadwal Kirim" subtitle="Semua jadwal pengiriman. Tambah jadwal dari halaman detail pesanan." />
      {shipments.isSuccess && rows.length === 0 ? (
        <div className="card"><Empty>Belum ada jadwal kirim. Buka sebuah <Link to="/pesanan" className="text-brand-700 underline">pesanan</Link> lalu klik “+ Jadwal kirim”.</Empty></div>
      ) : (
        <>
          {section('Akan datang & belum diterima', upcoming)}
          {past.length > 0 && section('Selesai', past)}
        </>
      )}
    </div>
  )
}
