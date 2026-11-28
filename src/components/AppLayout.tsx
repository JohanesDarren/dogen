import { useEffect, useState, type ComponentType } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import {
  Boxes, CalendarClock, ChevronRight, FileText, LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen,
  Plus, Receipt, Settings, ShoppingBag, Users, type LucideProps,
} from 'lucide-react'
import { useIdleLogout, useLogout, useMe } from '../lib/auth'
import { Logo } from './ui'

type Item = { to: string; label: string; icon: ComponentType<LucideProps>; end?: boolean }
type Group = { id: string; label: string; icon: ComponentType<LucideProps>; items: Item[] }

const groups: Group[] = [
  { id: 'trx', label: 'Transaksi', icon: Receipt, items: [
    { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
    { to: '/pesanan', label: 'Pesanan', icon: ShoppingBag },
    { to: '/jadwal-kirim', label: 'Jadwal Kirim', icon: CalendarClock },
    { to: '/dokumen', label: 'Dokumen', icon: FileText },
  ] },
  { id: 'master', label: 'Master Data', icon: Boxes, items: [
    { to: '/produk', label: 'Produk', icon: Boxes },
    { to: '/customer', label: 'Customer', icon: Users },
  ] },
  { id: 'sys', label: 'Sistem', icon: Settings, items: [
    { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
  ] },
]
const allItems = groups.flatMap((g) => g.items)

const matches = (it: Item, path: string) => (it.end ? path === it.to : path === it.to || path.startsWith(`${it.to}/`))
const currentGroup = (path: string) => groups.find((g) => g.items.some((it) => matches(it, path))) ?? groups[0]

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
  const group = currentGroup(pathname)
  const [panel, setPanel] = useState(() => localStorage.getItem('dogen:panel') !== 'closed')
  const [more, setMore] = useState(false)

  useEffect(() => localStorage.setItem('dogen:panel', panel ? 'open' : 'closed'), [panel])
  useEffect(() => setMore(false), [pathname])

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
      isActive ? 'bg-white font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200/70' : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
    }`

  return (
    <div className="flex h-full print:block print:h-auto">
      {/* ---------- icon rail (tablet & desktop) ---------- */}
      <aside className="hidden w-[72px] shrink-0 flex-col items-center gap-1 py-4 md:flex print:hidden">
        <Link to="/" aria-label="DOGEN" className="mb-4"><Logo className="size-10" /></Link>
        {groups.map((g) => {
          const active = g.id === group.id
          const Icon = g.icon
          return (
            <NavLink key={g.id} to={g.items[0].to} title={g.label} aria-label={g.label}
              className={`grid size-11 place-items-center rounded-xl transition ${active ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30' : 'text-slate-500 hover:bg-white hover:text-slate-900'}`}>
              <Icon className="size-5" />
            </NavLink>
          )
        })}
        <button className="btn-icon mt-2 hidden size-11 lg:inline-grid" onClick={() => setPanel(!panel)}
          aria-label={panel ? 'Sembunyikan panel' : 'Tampilkan panel'} title={panel ? 'Sembunyikan panel' : 'Tampilkan panel'}>
          {panel ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
        </button>
        <div className="mt-auto flex flex-col items-center gap-2">
          <Link to="/pesanan/baru" title="Pesanan baru" aria-label="Pesanan baru"
            className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/30 transition hover:bg-brand-700 active:scale-95">
            <Plus className="size-5" />
          </Link>
          <button title="Keluar" aria-label="Keluar" className="btn-icon size-11" onClick={() => logout.mutate()}>
            <LogOut className="size-5" />
          </button>
          <Initials email={me.data?.email} />
        </div>
      </aside>

      {/* ---------- secondary panel (desktop) ---------- */}
      {panel && (
        <aside className="hidden w-60 shrink-0 flex-col py-5 pr-3 lg:flex print:hidden">
          <div className="flex items-center justify-between px-3">
            <div>
              <div className="text-lg font-bold tracking-tight text-slate-900">DOGEN</div>
              <div className="text-xs text-slate-500">Document Generator</div>
            </div>
          </div>
          <nav className="mt-6 flex-1 space-y-6 overflow-y-auto">
            {groups.map((g) => (
              <div key={g.id}>
                <div className="px-3 pb-2 text-xs font-semibold text-slate-400">{g.label}</div>
                <div className="space-y-0.5">
                  {g.items.map((it) => (
                    <NavLink key={it.to} to={it.to} end={it.end} className={navCls}>
                      <it.icon className="size-[18px] shrink-0" />{it.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-4">
            <div className="flex items-center gap-3">
              <Initials email={me.data?.email} />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">Admin</div>
                <div className="truncate text-xs text-slate-500">{me.data?.email}</div>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Otomatis keluar setelah 24 jam tidak aktif.</p>
            <button className="btn-outline mt-3 w-full" onClick={() => logout.mutate()} disabled={logout.isPending}>
              <LogOut className="size-4" /> Keluar
            </button>
          </div>
        </aside>
      )}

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
