import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import {
  Boxes, CalendarClock, ChevronRight, FileText, LayoutGrid, LogOut, Menu,
  Plus, Settings, ShoppingBag, Users, type LucideProps,
} from 'lucide-react'
import { useIdleLogout, useLogout, useMe } from '../lib/auth'
import { Logo } from './ui'

type Item = { to: string; label: string; icon: ComponentType<LucideProps>; end?: boolean }
type Group = { id: string; label: string; items: Item[] }

const groups: Group[] = [
  { id: 'trx', label: 'Transaksi', items: [
    { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
    { to: '/pesanan', label: 'Pesanan', icon: ShoppingBag },
    { to: '/jadwal-kirim', label: 'Jadwal Kirim', icon: CalendarClock },
    { to: '/dokumen', label: 'Dokumen', icon: FileText },
  ] },
  { id: 'master', label: 'Master Data', items: [
    { to: '/produk', label: 'Produk', icon: Boxes },
    { to: '/customer', label: 'Customer', icon: Users },
  ] },
  { id: 'sys', label: 'Sistem', items: [
    { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
  ] },
]
const allItems = groups.flatMap((g) => g.items)


/** Icon with a hover/focus tooltip to its right (labels are hidden in the icon-only sidebar). */
function RailLink({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="group relative">
      {children}
      <span role="tooltip" className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-[-4px] rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100">
        {label}
      </span>
    </div>
  )
}

function Initials({ email, className = '' }: { email?: string; className?: string }) {
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-full bg-amber-300 text-xs font-bold text-amber-950 uppercase ${className}`}>
      {(email ?? '?').slice(0, 2)}
    </span>
  )
}

export function AppLayout() {
  useIdleLogout()
  const me = useMe()
  const logout = useLogout()
  const { pathname } = useLocation()
  const [more, setMore] = useState(false)

  useEffect(() => setMore(false), [pathname])

  return (
    <div className="flex h-full print:block print:h-auto">
      {/* ---------- icon sidebar (tablet & desktop) ---------- */}
      <aside className="hidden w-[76px] shrink-0 flex-col items-center py-4 md:flex print:hidden">
        <Link to="/" aria-label="DOGEN" className="mb-5"><Logo className="size-10" /></Link>
        <nav className="flex flex-col items-center gap-1.5">
          {groups.map((g, gi) => (
            <div key={g.id} className="flex flex-col items-center gap-1.5">
              {gi > 0 && <span className="my-1.5 h-px w-7 bg-slate-200" aria-hidden />}
              {g.items.map((it) => (
                <RailLink key={it.to} label={it.label}>
                  <NavLink to={it.to} end={it.end} aria-label={it.label}
                    className={({ isActive }) => `grid size-11 place-items-center rounded-xl transition ${
                      isActive ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30' : 'text-slate-500 hover:bg-white hover:text-slate-900'}`}>
                    <it.icon className="size-5" />
                  </NavLink>
                </RailLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-2">
          <RailLink label="Pesanan baru">
            <Link to="/pesanan/baru" aria-label="Pesanan baru"
              className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/30 transition hover:bg-brand-700 active:scale-95">
              <Plus className="size-5" />
            </Link>
          </RailLink>
          <RailLink label="Keluar">
            <button aria-label="Keluar" className="btn-icon size-11 hover:bg-rose-50 hover:text-rose-600" onClick={() => logout.mutate()} disabled={logout.isPending}>
              <LogOut className="size-5" />
            </button>
          </RailLink>
          <RailLink label={`${me.data?.email ?? ''} · otomatis keluar setelah 24 jam tidak aktif`}>
            <Initials email={me.data?.email} />
          </RailLink>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2 print:block print:p-0">
        {/* ---------- phone top bar ---------- */}
        <header className="pt-safe sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200/70 bg-canvas/85 px-4 py-2.5 backdrop-blur md:hidden print:hidden">
          <Link to="/" aria-label="DOGEN"><Logo className="size-8" /></Link>
          <div className="min-w-0 flex-1 text-base font-bold tracking-tight text-slate-900">DOGEN</div>
          <button className="btn-icon" onClick={() => setMore(true)} aria-label="Menu"><Initials email={me.data?.email} className="size-8" /></button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto pb-24 md:rounded-3xl md:border md:border-slate-200/70 md:bg-white md:pb-0 print:overflow-visible print:rounded-none print:border-0 print:pb-0">
          <Outlet />
        </main>
      </div>

      {/* ---------- phone bottom tab bar ---------- */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-white/90 backdrop-blur md:hidden print:hidden">
        <div className="grid h-16 grid-cols-5 items-center">
          {[allItems[0], allItems[1]].map((it) => <TabLink key={it.to} item={it} />)}
          <div className="grid place-items-center">
            <Link to="/pesanan/baru" aria-label="Pesanan baru"
              className="-mt-6 grid size-14 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/40 ring-4 ring-canvas transition active:scale-95">
              <Plus className="size-6" />
            </Link>
          </div>
          <TabLink item={allItems[3]} />
          <button onClick={() => setMore(true)} className={`flex flex-col items-center gap-1 text-[11px] font-medium ${more ? 'text-brand-600' : 'text-slate-500'}`}>
            <Menu className="size-[22px]" />Lainnya
          </button>
        </div>
      </nav>

      {/* ---------- phone "more" sheet ---------- */}
      {more && (
        <div className="anim-fade fixed inset-0 z-50 flex items-end bg-slate-900/40 backdrop-blur-[2px] md:hidden" onClick={() => setMore(false)}>
          <div className="anim-sheet pb-safe w-full rounded-t-3xl bg-white px-4 pt-2.5" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <Initials email={me.data?.email} />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Admin</div>
                <div className="truncate text-xs text-slate-500">{me.data?.email}</div>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {allItems.filter((it) => ![0, 1, 3].includes(allItems.indexOf(it))).map((it) => (
                <Link key={it.to} to={it.to} className="flex min-h-14 items-center gap-3 px-1 text-[15px] font-medium text-slate-800 active:bg-slate-50">
                  <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><it.icon className="size-[18px]" /></span>
                  <span className="flex-1">{it.label}</span>
                  <ChevronRight className="size-4 text-slate-300" />
                </Link>
              ))}
            </div>
            <button className="btn mt-3 mb-4 w-full bg-rose-50 text-rose-700 hover:bg-rose-100" onClick={() => logout.mutate()} disabled={logout.isPending}>
              <LogOut className="size-4" /> Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function TabLink({ item }: { item: Item }) {
  return (
    <NavLink to={item.to} end={item.end}
      className={({ isActive }) => `flex flex-col items-center gap-1 text-[11px] font-medium transition ${isActive ? 'text-brand-600' : 'text-slate-500'}`}>
      <item.icon className="size-[22px]" />{item.label}
    </NavLink>
  )
}
