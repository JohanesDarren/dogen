import { NavLink, Outlet } from 'react-router'
import { useLogout, useMe } from '../lib/auth'

const nav = [
  { section: 'Transaksi', items: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/pesanan', label: 'Pesanan' },
    { to: '/jadwal-kirim', label: 'Jadwal Kirim' },
    { to: '/dokumen', label: 'Dokumen' },
  ] },
  { section: 'Master Data', items: [
    { to: '/produk', label: 'Produk' },
    { to: '/customer', label: 'Customer' },
  ] },
  { section: 'Sistem', items: [
    { to: '/pengaturan', label: 'Pengaturan' },
  ] },
]

export function AppLayout() {
  const me = useMe()
  const logout = useLogout()

  return (
    <div className="flex h-full print:block print:h-auto">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white print:hidden">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <div>
            <div className="text-sm font-bold tracking-wide text-brand-700">DOGEN</div>
            <div className="text-xs text-slate-500">Document Generator</div>
          </div>
        </div>
        <nav className="flex-1 space-y-5 px-3 py-2">
          {nav.map((group) => (
            <div key={group.section}>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.section}
              </div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `block rounded-md px-2.5 py-2 text-sm ${
                      isActive ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 px-5 py-4">
          <div className="truncate text-xs text-slate-500">{me.data?.email}</div>
          <button className="mt-1 text-sm font-medium text-slate-700 hover:text-brand-700" onClick={() => logout.mutate()}>
            Keluar
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto print:overflow-visible">
        <Outlet />
      </main>
    </div>
  )
}
