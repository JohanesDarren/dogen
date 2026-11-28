import { Link, useNavigate } from 'react-router'
import { Plus, Truck } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { Badge, DataTable, Empty, Loading } from '../components/ui'
import { tanggal, todayISO } from '../lib/format'
import { useGenerateDocument, useShipments } from '../lib/queries'
import { SHIPMENT_STATUS_LABEL, type ShipmentStatus } from '../../shared/types'

const color: Record<ShipmentStatus, string> = {
  scheduled: 'bg-sky-50 text-sky-700',
  shipped: 'bg-amber-50 text-amber-700',
  delivered: 'bg-emerald-50 text-emerald-700',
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
      <h2 className="mt-6 mb-3 text-sm font-semibold text-slate-700 first:mt-0">{title}</h2>
      <DataTable
        rows={list}
        rowKey={(s) => s.id}
        onRowClick={(s) => nav(`/pesanan/${s.orderId}`)}
        empty={<Empty icon={<Truck className="size-6" />}>Tidak ada.</Empty>}
        columns={[
          { head: 'Tanggal', mobile: 'meta', className: 'whitespace-nowrap', cell: (s) => (
            <span className="inline-flex items-center gap-1.5">{tanggal(s.date)}{s.date === today && <Badge className="bg-brand-50 text-brand-700">Hari ini</Badge>}</span>
          ) },
          { head: 'Pesanan', cell: (s) => <span className="font-mono text-xs text-brand-700">{s.orderNumber}</span> },
          { head: 'Customer', mobile: 'title', cell: (s) => <span className="font-semibold text-slate-900">{s.customer.name}</span> },
          { head: 'Sopir / Kendaraan', className: 'text-slate-600', cell: (s) => [s.driver, s.vehicleNo].filter(Boolean).join(' · ') || '—' },
          { head: 'Status', mobile: 'aside', cell: (s) => <Badge className={color[s.status]}>{SHIPMENT_STATUS_LABEL[s.status]}</Badge> },
          { head: 'Surat Jalan', cell: (s) => s.documentId ? (
            <Link to={`/dokumen/${s.documentId}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-brand-700 hover:underline">{s.documentNumber}</Link>
          ) : (
            <button className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-brand-600 hover:bg-brand-50" disabled={gen.isPending}
              onClick={(e) => { e.stopPropagation(); gen.mutate({ type: 'delivery_note', orderId: s.orderId, shipmentId: s.id }, { onSuccess: (d) => nav(`/dokumen/${d.id}`) }) }}>
              <Plus className="size-4" />Buat
            </button>
          ) },
        ]}
      />
    </>
  )

  return (
    <Page>
      <PageHeader title="Jadwal Kirim" subtitle="Semua jadwal pengiriman. Tambah jadwal dari halaman detail pesanan." />
      {shipments.isPending ? <Loading /> : rows.length === 0 ? (
        <div className="card"><Empty icon={<Truck className="size-6" />}>Belum ada jadwal kirim. Buka sebuah <Link to="/pesanan" className="text-brand-600 underline">pesanan</Link> lalu tambah jadwal kirim.</Empty></div>
      ) : (
        <>
          {section('Akan datang & belum diterima', upcoming)}
          {past.length > 0 && section('Selesai', past)}
        </>
      )}
    </Page>
  )
}
