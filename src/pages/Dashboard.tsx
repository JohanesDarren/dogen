import { Link } from 'react-router'
import { PageHeader } from '../components/PageHeader'

const steps = [
  { to: '/pengaturan', title: 'Lengkapi Pengaturan', text: 'Kop perusahaan, logo, rekening, nama & tanda tangan penandatangan.' },
  { to: '/produk', title: 'Isi katalog Produk', text: 'Produk yang nanti dipilih saat membuat pesanan.' },
  { to: '/customer', title: 'Simpan data Customer', text: 'Supaya nama & alamat tidak perlu diketik ulang.' },
  { to: '/pesanan', title: 'Buat Pesanan', text: 'Pilih produk + jumlah, lalu generate List Pemesanan, Invoice, Surat Jalan, Kwitansi.' },
]

export function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl p-8">
      <PageHeader title="Dashboard" subtitle="Mulai dari sini untuk menyiapkan dokumen pertama." />
      <ol className="grid gap-4 sm:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.to}>
            <Link to={s.to} className="card block h-full p-5 transition hover:border-brand-600">
              <div className="text-xs font-semibold text-brand-600">Langkah {i + 1}</div>
              <div className="mt-1 font-semibold text-slate-800">{s.title}</div>
              <p className="mt-1 text-sm text-slate-500">{s.text}</p>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
