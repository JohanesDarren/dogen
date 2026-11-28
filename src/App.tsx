import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { useMe } from './lib/auth'
import { AppLayout } from './components/AppLayout'
import { Loading, Logo } from './components/ui'
import { LoginPage } from './pages/Login'

// Each page is its own chunk: the first load only ships the shell + the page being opened.
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))
const DashboardPage = named(() => import('./pages/Dashboard'), 'DashboardPage')
const ProductsPage = named(() => import('./pages/Products'), 'ProductsPage')
const CustomersPage = named(() => import('./pages/Customers'), 'CustomersPage')
const SettingsPage = named(() => import('./pages/Settings'), 'SettingsPage')
const OrdersPage = named(() => import('./pages/Orders'), 'OrdersPage')
const OrderFormPage = named(() => import('./pages/OrderForm'), 'OrderFormPage')
const OrderDetailPage = named(() => import('./pages/OrderDetail'), 'OrderDetailPage')
const ShipmentsPage = named(() => import('./pages/Shipments'), 'ShipmentsPage')
const DocumentsPage = named(() => import('./pages/Documents'), 'DocumentsPage')
const DocumentViewPage = named(() => import('./pages/DocumentView'), 'DocumentViewPage')

export function App() {
  const me = useMe()

  if (me.isPending) {
    return <div className="grid h-full place-items-center"><Logo className="size-12 animate-pulse" /></div>
  }

  if (!me.data) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  const page = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={page(<DashboardPage />)} />
        <Route path="pesanan" element={page(<OrdersPage />)} />
        <Route path="pesanan/baru" element={page(<OrderFormPage key="new" />)} />
        <Route path="pesanan/:id" element={page(<OrderDetailPage />)} />
        <Route path="pesanan/:id/edit" element={page(<OrderFormPage />)} />
        <Route path="jadwal-kirim" element={page(<ShipmentsPage />)} />
        <Route path="dokumen" element={page(<DocumentsPage />)} />
        <Route path="dokumen/:id" element={page(<DocumentViewPage />)} />
        <Route path="produk" element={page(<ProductsPage />)} />
        <Route path="customer" element={page(<CustomersPage />)} />
        <Route path="pengaturan" element={page(<SettingsPage />)} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
