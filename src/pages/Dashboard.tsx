import { Link } from 'react-router'
import { ArrowRight, Boxes, FileText, Settings, ShoppingBag, Users, type LucideIcon } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { PaymentBadge } from '../components/ui'
import { rupiah, tanggal } from '../lib/format'
import { useOrders } from '../lib/queries'

const steps: { to: string; title: string; text: string; icon: LucideIcon; tone: string }[] = [
  { to: '/pengaturan', title: 'Lengkapi Pengaturan', text: 'Kop perusahaan, logo, rekening, nama & tanda tangan.', icon: Settings, tone: 'bg-brand-50 text-brand-600' },
  { to: '/produk', title: 'Isi katalog Produk', text: 'Produk yang dipilih saat membuat pesanan.', icon: Boxes, tone: 'bg-amber-50 text-amber-600' },
  { to: '/customer', title: 'Simpan data Customer', text: 'Nama & alamat tidak perlu diketik ulang.', icon: Users, tone: 'bg-sky-50 text-sky-600' },
  { to: '/pesanan/baru', title: 'Buat Pesanan', text: 'Lalu generate List Pemesanan, Invoice, Surat Jalan, Kwitansi.', icon: ShoppingBag, tone: 'bg-emerald-50 text-emerald-600' },
]

export function DashboardPage() {
  const orders = useOrders()
  const list = orders.data ?? []
  const unpaid = list.filter((o) => o.paymentStatus !== 'paid')
  const outstanding = unpaid.reduce((s, o) => s + o.total - o.paid, 0)

  return (
    <Page>
      <PageHeader title="Dashboard" subtitle="Ringkasan pesanan & langkah menyiapkan dokumen." />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Total pesanan" value={String(list.length)} />
        <Stat label="Belum lunas" value={String(unpaid.length)} />
        <Stat label="Sisa tagihan" value={rupiah(outstanding)} className="col-span-2 lg:col-span-1" />
      </div>

      <h2 className="mb-3 text-sm font-semibold text-slate-700">Langkah cepat</h2>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.to}>
            <Link to={s.to} className="card group flex h-full items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-600/5 xl:flex-col">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${s.tone}`}><s.icon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-slate-400">Langkah {i + 1}</div>
                <div className="font-semibold text-slate-900">{s.title}</div>
                <p className="mt-0.5 text-sm text-slate-500">{s.text}</p>
              </div>
              <ArrowRight className="mt-1 size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600 xl:hidden" />
            </Link>
          </li>
        ))}
      </ol>

      {list.length > 0 && (
        <>
          <div className="mt-8 mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Pesanan terbaru</h2>
            <Link to="/pesanan" className="text-sm font-medium text-brand-600 hover:underline">Lihat semua</Link>
          </div>
          <ul className="card divide-y divide-slate-100">
            {list.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link to={`/pesanan/${o.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><FileText className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{o.customer.name}</div>
                    <div className="truncate text-xs text-slate-500">{o.number} · {tanggal(o.date)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums">{rupiah(o.total)}</div>
                    <PaymentBadge status={o.paymentStatus} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}

function Stat({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className={`card p-4 ${className}`}>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 truncate text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">{value}</div>
    </div>
  )
}
