import { Navigate, Route, Routes } from 'react-router'
import { useMe } from './lib/auth'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './pages/Login'
import { DashboardPage } from './pages/Dashboard'
import { ProductsPage } from './pages/Products'
import { CustomersPage } from './pages/Customers'
import { SettingsPage } from './pages/Settings'
import { OrdersPage } from './pages/Orders'
import { OrderFormPage } from './pages/OrderForm'
import { OrderDetailPage } from './pages/OrderDetail'
import { ShipmentsPage } from './pages/Shipments'
import { DocumentsPage } from './pages/Documents'
import { DocumentViewPage } from './pages/DocumentView'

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
        <Route path="pesanan" element={<OrdersPage />} />
        <Route path="pesanan/baru" element={<OrderFormPage key="new" />} />
        <Route path="pesanan/:id" element={<OrderDetailPage />} />
        <Route path="pesanan/:id/edit" element={<OrderFormPage />} />
        <Route path="jadwal-kirim" element={<ShipmentsPage />} />
        <Route path="dokumen" element={<DocumentsPage />} />
        <Route path="dokumen/:id" element={<DocumentViewPage />} />
        <Route path="produk" element={<ProductsPage />} />
        <Route path="customer" element={<CustomersPage />} />
        <Route path="pengaturan" element={<SettingsPage />} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
