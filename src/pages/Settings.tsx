import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Check, Hash, Landmark, PenLine, Plus, Upload } from 'lucide-react'
import { Page, PageHeader } from '../components/PageHeader'
import { ErrorText, Field, Loading, Modal } from '../components/ui'
import { SignaturePad } from '../components/SignaturePad'
import { api } from '../lib/api'
import { fileToDataUrl } from '../lib/image'
import { useApiMutation, useSettings } from '../lib/queries'
import { DOC_LABEL, type NumberKey, type Settings } from '../../shared/types'

const NUMBER_KEYS: { key: NumberKey; label: string }[] = [
  { key: 'order', label: 'Pesanan' },
  { key: 'order_list', label: DOC_LABEL.order_list },
  { key: 'invoice', label: DOC_LABEL.invoice },
  { key: 'delivery_note', label: DOC_LABEL.delivery_note },
  { key: 'receipt', label: DOC_LABEL.receipt },
]

export function SettingsPage() {
  const settings = useSettings()
  const [d, setD] = useState<Settings | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [imgError, setImgError] = useState('')
  const save = useApiMutation((v: Settings) => api<Settings>('/settings', { method: 'PUT', json: v }))

  useEffect(() => {
    if (settings.data && !d) setD(settings.data)
  }, [settings.data, d])

  if (!d) return <Loading />

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    setD({ ...d, [k]: v })
    setSaved(false)
  }

  async function pickImage(k: 'logoUrl' | 'signatureUrl', file?: File) {
    if (!file) return
    setImgError('')
    try {
      set(k, await fileToDataUrl(file, k === 'logoUrl' ? 400 : 600))
    } catch (e) {
      setImgError((e as Error).message)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(d!, { onSuccess: () => setSaved(true) })
  }

  return (
    <form onSubmit={submit}>
    <Page>
      <PageHeader
        title="Pengaturan"
        subtitle="Data ini otomatis dipakai di kop & tanda tangan semua dokumen baru."
        actions={
          <>
            {saved && <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600"><Check className="size-4" />Tersimpan</span>}
            <button className="btn-primary hidden md:inline-flex" disabled={save.isPending}>{save.isPending ? 'Menyimpan…' : 'Simpan'}</button>
          </>
        }
      />
      <ErrorText error={save.error || imgError} />
      <div className="grid items-start gap-5 xl:grid-cols-2">

      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><Building2 className="size-4 text-brand-600" />Kop Perusahaan</h2>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div>
            <span className="label">Logo</span>
            <div className="grid h-32 w-36 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
              {d.logoUrl ? <img src={d.logoUrl} alt="Logo" className="max-h-28 max-w-32 object-contain" /> : <span className="text-xs text-slate-400">Belum ada</span>}
            </div>
            <div className="mt-2 flex gap-3 text-sm">
              <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-600 hover:underline">
                <Upload className="size-4" />Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage('logoUrl', e.target.files?.[0])} />
              </label>
              {d.logoUrl && <button type="button" className="font-medium text-rose-600" onClick={() => set('logoUrl', null)}>Hapus</button>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama perusahaan" className="sm:col-span-2">
              <input className="input" value={d.companyName} onChange={(e) => set('companyName', e.target.value)} />
            </Field>
            <Field label="Alamat" className="sm:col-span-2">
              <textarea className="input" rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
            <Field label="Kota" hint="Dipakai di baris tanggal tanda tangan, mis. “Bandung, 28 November 2026”.">
              <input className="input" value={d.city} onChange={(e) => set('city', e.target.value)} />
            </Field>
            <Field label="Telepon"><input className="input" value={d.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            <Field label="Email" className="sm:col-span-2"><input className="input" value={d.email} onChange={(e) => set('email', e.target.value)} /></Field>
          </div>
        </div>
      </section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><PenLine className="size-4 text-brand-600" />Penandatangan</h2>
        <div className="grid gap-4 sm:grid-cols-[1fr_260px]">
          <div className="grid content-start gap-4">
            <Field label="Nama"><input className="input" value={d.signerName} onChange={(e) => set('signerName', e.target.value)} /></Field>
            <Field label="Jabatan"><input className="input" value={d.signerTitle} onChange={(e) => set('signerTitle', e.target.value)} /></Field>
          </div>
          <div>
            <span className="label">Tanda tangan</span>
            <div className="grid h-28 place-items-center rounded-xl border border-dashed border-slate-300 bg-white">
              {d.signatureUrl ? <img src={d.signatureUrl} alt="TTD" className="max-h-24 object-contain" /> : <span className="text-xs text-slate-400">Belum ada</span>}
            </div>
            <div className="mt-2 flex gap-3 text-sm">
              <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-600 hover:underline">
                <Upload className="size-4" />Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage('signatureUrl', e.target.files?.[0])} />
              </label>
              <button type="button" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline" onClick={() => setDrawing(true)}><PenLine className="size-4" />Gambar</button>
              {d.signatureUrl && <button type="button" className="font-medium text-rose-600" onClick={() => set('signatureUrl', null)}>Hapus</button>}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Posisi tanda tangan bisa digeser di masing-masing dokumen (tombol “Atur posisi TTD”).</p>
      </section>

      <section className="card p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold"><Landmark className="size-4 text-brand-600" />Rekening Bank <span className="hidden font-normal text-slate-500 sm:inline">(tampil di Invoice)</span></h2>
          <button type="button" className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-brand-600 hover:bg-brand-50"
            onClick={() => set('bankAccounts', [...d.bankAccounts, { bank: '', number: '', holder: '' }])}><Plus className="size-4" />Rekening</button>
        </div>
        {d.bankAccounts.length === 0 && <p className="text-sm text-slate-500">Belum ada rekening.</p>}
        <div className="space-y-3">
          {d.bankAccounts.map((b, i) => {
            const upd = (k: keyof typeof b, v: string) => set('bankAccounts', d.bankAccounts.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
            return (
              <div key={i} className="grid grid-cols-2 items-center gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:gap-3 sm:bg-transparent sm:p-0">
                <input className="input" placeholder="Bank" value={b.bank} onChange={(e) => upd('bank', e.target.value)} />
                <input className="input" placeholder="No. rekening" value={b.number} onChange={(e) => upd('number', e.target.value)} />
                <input className="input col-span-2 sm:col-span-1" placeholder="Atas nama" value={b.holder} onChange={(e) => upd('holder', e.target.value)} />
                <button type="button" className="col-span-2 justify-self-end text-sm font-medium text-rose-600 sm:col-span-1" onClick={() => set('bankAccounts', d.bankAccounts.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><Hash className="size-4 text-brand-600" />Format Nomor</h2>
        <p className="mb-4 text-xs text-slate-500">
          Kode: <code>{'{YYYY}'}</code> tahun, <code>{'{MM}'}</code> bulan, <code>{'{ROMAN}'}</code> bulan romawi, <code>{'{DD}'}</code> tanggal,
          <code>{' {SEQ:3}'}</code> nomor urut 3 digit (reset tiap bulan).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {NUMBER_KEYS.map(({ key, label }) => (
            <Field key={key} label={label}>
              <input className="input font-mono" value={d.numberFormats[key]} onChange={(e) => set('numberFormats', { ...d.numberFormats, [key]: e.target.value })} />
            </Field>
          ))}
        </div>
      </section>

      <section className="card p-4 sm:p-6 xl:col-span-2">
        <Field label="Catatan kaki dokumen" hint="Tampil di bagian bawah setiap dokumen (opsional).">
          <textarea className="input" rows={2} value={d.footerNote} onChange={(e) => set('footerNote', e.target.value)} />
        </Field>
      </section>
      </div>

    </Page>
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <button className="btn-primary w-full" disabled={save.isPending}>{save.isPending ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan Pengaturan'}</button>
      </div>
      <div className="h-20 md:hidden" />
      {drawing && (
        <Modal title="Gambar tanda tangan" onClose={() => setDrawing(false)}>
          <SignaturePad onCancel={() => setDrawing(false)} onSave={(url) => { set('signatureUrl', url); setDrawing(false) }} />
        </Modal>
      )}
    </form>
  )
}
