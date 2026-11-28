import { Navigate, Route, Routes } from 'react-router'
import { useMe } from './lib/auth'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './pages/Login'
import { DashboardPage } from './pages/Dashboard'
import { ComingSoon } from './pages/ComingSoon'

export function App() {
  const me = useMe()

  if (me.isPending) {
    return <div className="grid h-full place-items-center text-sm text-slate-500">Memuat…</div>
  }

  if (!me.data) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="pesanan" element={<ComingSoon title="Pesanan" />} />
        <Route path="jadwal-kirim" element={<ComingSoon title="Jadwal Kirim" />} />
        <Route path="dokumen" element={<ComingSoon title="Dokumen" />} />
        <Route path="produk" element={<ComingSoon title="Produk" />} />
        <Route path="customer" element={<ComingSoon title="Customer" />} />
        <Route path="pengaturan" element={<ComingSoon title="Pengaturan" />} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
