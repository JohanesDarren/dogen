import { useEffect, useState, type ReactNode } from 'react'
import { AlertCircle, Inbox, Search, Trash2, X } from 'lucide-react'
import type { PaymentStatus } from '../../shared/types'
import { PAYMENT_STATUS_LABEL } from '../../shared/types'

export function Logo({ className = 'size-9' }: { className?: string }) {
  return <img src="/favicon.svg" alt="" className={className} />
}

/** Centered dialog on desktop, bottom sheet on phones. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-start sm:overflow-y-auto sm:p-4 sm:pt-16" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`anim-sheet flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-h-none sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2 sm:border-b sm:border-slate-100 sm:py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button className="btn-icon -mr-2" onClick={onClose} aria-label="Tutup"><X className="size-5" /></button>
        </div>
        <div className="pb-safe overflow-y-auto overscroll-contain px-5 pt-2 pb-5 sm:pt-5">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children, className = '', hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

const statusColor: Record<PaymentStatus, string> = {
  unpaid: 'bg-rose-50 text-rose-700',
  partial: 'bg-amber-50 text-amber-700',
  paid: 'bg-emerald-50 text-emerald-700',
}
const statusDot: Record<PaymentStatus, string> = { unpaid: 'bg-rose-500', partial: 'bg-amber-500', paid: 'bg-emerald-500' }

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <Badge className={statusColor[status]} dot={statusDot[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>
}

export function Badge({ children, className = 'bg-slate-100 text-slate-700', dot }: { children: ReactNode; className?: string; dot?: string }) {
  return (
    <span className={`chip whitespace-nowrap ${className}`}>
      {dot && <span className={`size-1.5 rounded-full ${dot}`} />}
      {children}
    </span>
  )
}

export function Empty({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-slate-500">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">{icon ?? <Inbox className="size-6" />}</span>
      <div>{children}</div>
    </div>
  )
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p className="flex items-center gap-1.5 text-sm text-rose-600">
      <AlertCircle className="size-4 shrink-0" />
      {error instanceof Error ? error.message : String(error)}
    </p>
  )
}

export function Loading() {
  return (
    <div className="space-y-3 p-4 sm:p-8" aria-busy="true" aria-label="Memuat">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-slate-200/70" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/60" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/50" />
    </div>
  )
}

/** Two-step delete without a browser dialog. */
export function DeleteButton({ onConfirm, label = 'Hapus', disabled, icon }: { onConfirm: () => void; label?: string; disabled?: boolean; icon?: boolean }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])
  const click = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (armed) onConfirm()
    else setArmed(true)
  }
  if (icon && !armed) {
    return (
      <button type="button" disabled={disabled} className="btn-icon size-9 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={click} aria-label={label} title={label}>
        <Trash2 className="size-4" />
      </button>
    )
  }
  return (
    <button
      type="button"
      disabled={disabled}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium transition ${armed ? 'bg-rose-600 text-white' : 'text-rose-600 hover:bg-rose-50'}`}
      onClick={click}
    >
      {!icon && !armed && <Trash2 className="size-4" />}
      {armed ? 'Yakin hapus?' : label}
    </button>
  )
}

export function SearchInput({ value, onChange, placeholder, className = '' }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
      <input type="search" className="input pl-10" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export type Column<T> = {
  head: ReactNode
  cell: (row: T) => ReactNode
  className?: string
  /** phone card: 'title' = big line, 'meta' = small line under it, 'aside' = top-right, 'hide' = not shown; default = label/value row */
  mobile?: 'title' | 'meta' | 'aside' | 'hide'
}

/** Table on tablet/desktop, stacked cards on phones. */
export function DataTable<T>({ rows, columns, rowKey, onRowClick, empty }: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (r: T) => string | number
  onRowClick?: (r: T) => void
  empty?: ReactNode
}) {
  if (rows.length === 0) return <div className="card">{empty ?? <Empty>Tidak ada data.</Empty>}</div>
  const pick = (m: Column<T>['mobile']) => columns.filter((c) => c.mobile === m)
  const rest = columns.filter((c) => !c.mobile)

  return (
    <>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
            <tr>{columns.map((c, i) => <th key={i} className={`px-4 py-3 font-medium ${c.className ?? ''}`}>{c.head}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={rowKey(r)} className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-brand-50/40' : ''}`} onClick={onRowClick && (() => onRowClick(r))}>
                {columns.map((c, i) => <td key={i} className={`px-4 py-3 ${c.className ?? ''}`}>{c.cell(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2.5 md:hidden">
        {rows.map((r) => (
          <li
            key={rowKey(r)}
            className={`card p-4 transition ${onRowClick ? 'cursor-pointer active:scale-[.99] active:bg-slate-50' : ''}`}
            onClick={onRowClick && (() => onRowClick(r))}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {pick('title').map((c, i) => <div key={i} className="truncate font-semibold text-slate-900">{c.cell(r)}</div>)}
                {pick('meta').map((c, i) => <div key={i} className="mt-0.5 truncate text-xs text-slate-500">{c.cell(r)}</div>)}
              </div>
              {pick('aside').map((c, i) => <div key={i} className="shrink-0">{c.cell(r)}</div>)}
            </div>
            {rest.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-sm">
                {rest.map((c, i) => (
                  <div key={i} className="min-w-0">
                    <dt className="text-xs text-slate-400">{c.head}</dt>
                    <dd className="truncate">{c.cell(r)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

/** iOS-style toggle (accessible checkbox underneath). */
export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-200 transition peer-checked:bg-emerald-500 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100
        after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  )
}
