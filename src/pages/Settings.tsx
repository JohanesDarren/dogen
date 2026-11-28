import { useEffect, useState, type FormEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { ErrorText, Field, Modal } from '../components/ui'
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

  if (!d) return <div className="p-8 text-sm text-slate-500">Memuat…</div>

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
    <form onSubmit={submit} className="mx-auto max-w-4xl p-8">
      <PageHeader
        title="Pengaturan"
        subtitle="Data ini otomatis dipakai di kop & tanda tangan semua dokumen baru."
        actions={
          <>
            {saved && <span className="self-center text-sm text-emerald-600">Tersimpan ✓</span>}
            <button className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Menyimpan…' : 'Simpan'}</button>
          </>
        }
      />
      <ErrorText error={save.error || imgError} />

      <section className="card mb-6 p-6">
        <h2 className="mb-4 font-semibold">Kop Perusahaan</h2>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div>
            <span className="label">Logo</span>
            <div className="grid h-32 w-36 place-items-center rounded-md border border-dashed border-slate-300 bg-slate-50">
              {d.logoUrl ? <img src={d.logoUrl} alt="Logo" className="max-h-28 max-w-32 object-contain" /> : <span className="text-xs text-slate-400">Belum ada</span>}
            </div>
            <div className="mt-2 flex gap-3 text-sm">
              <label className="cursor-pointer font-medium text-brand-700 hover:underline">
                Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage('logoUrl', e.target.files?.[0])} />
              </label>
              {d.logoUrl && <button type="button" className="text-red-600" onClick={() => set('logoUrl', null)}>Hapus</button>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nama perusahaan" className="col-span-2">
              <input className="input" value={d.companyName} onChange={(e) => set('companyName', e.target.value)} />
            </Field>
            <Field label="Alamat" className="col-span-2">
              <textarea className="input" rows={2} value={d.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
            <Field label="Kota" hint="Dipakai di baris tanggal tanda tangan, mis. “Bandung, 28 November 2026”.">
              <input className="input" value={d.city} onChange={(e) => set('city', e.target.value)} />
            </Field>
            <Field label="Telepon"><input className="input" value={d.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            <Field label="Email" className="col-span-2"><input className="input" value={d.email} onChange={(e) => set('email', e.target.value)} /></Field>
          </div>
        </div>
      </section>

      <section className="card mb-6 p-6">
        <h2 className="mb-4 font-semibold">Penandatangan</h2>
        <div className="grid gap-4 sm:grid-cols-[1fr_260px]">
          <div className="grid content-start gap-4">
            <Field label="Nama"><input className="input" value={d.signerName} onChange={(e) => set('signerName', e.target.value)} /></Field>
            <Field label="Jabatan"><input className="input" value={d.signerTitle} onChange={(e) => set('signerTitle', e.target.value)} /></Field>
          </div>
          <div>
            <span className="label">Tanda tangan</span>
            <div className="grid h-28 place-items-center rounded-md border border-dashed border-slate-300 bg-white">
              {d.signatureUrl ? <img src={d.signatureUrl} alt="TTD" className="max-h-24 object-contain" /> : <span className="text-xs text-slate-400">Belum ada</span>}
            </div>
            <div className="mt-2 flex gap-3 text-sm">
              <label className="cursor-pointer font-medium text-brand-700 hover:underline">
                Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage('signatureUrl', e.target.files?.[0])} />
              </label>
              <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setDrawing(true)}>Gambar</button>
              {d.signatureUrl && <button type="button" className="text-red-600" onClick={() => set('signatureUrl', null)}>Hapus</button>}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Posisi tanda tangan bisa digeser di masing-masing dokumen (tombol “Atur posisi TTD”).</p>
      </section>

      <section className="card mb-6 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Rekening Bank <span className="font-normal text-slate-500">(tampil di Invoice)</span></h2>
          <button type="button" className="text-sm font-medium text-brand-700 hover:underline"
            onClick={() => set('bankAccounts', [...d.bankAccounts, { bank: '', number: '', holder: '' }])}>+ Rekening</button>
        </div>
        {d.bankAccounts.length === 0 && <p className="text-sm text-slate-500">Belum ada rekening.</p>}
        <div className="space-y-3">
          {d.bankAccounts.map((b, i) => {
            const upd = (k: keyof typeof b, v: string) => set('bankAccounts', d.bankAccounts.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
            return (
              <div key={i} className="grid grid-cols-[1fr_1fr_1.4fr_auto] items-center gap-3">
                <input className="input" placeholder="Bank" value={b.bank} onChange={(e) => upd('bank', e.target.value)} />
                <input className="input" placeholder="No. rekening" value={b.number} onChange={(e) => upd('number', e.target.value)} />
                <input className="input" placeholder="Atas nama" value={b.holder} onChange={(e) => upd('holder', e.target.value)} />
                <button type="button" className="text-sm text-red-600" onClick={() => set('bankAccounts', d.bankAccounts.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card mb-6 p-6">
        <h2 className="mb-1 font-semibold">Format Nomor</h2>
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

      <section className="card p-6">
        <Field label="Catatan kaki dokumen" hint="Tampil di bagian bawah setiap dokumen (opsional).">
          <textarea className="input" rows={2} value={d.footerNote} onChange={(e) => set('footerNote', e.target.value)} />
        </Field>
      </section>

      {drawing && (
        <Modal title="Gambar tanda tangan" onClose={() => setDrawing(false)}>
          <SignaturePad onCancel={() => setDrawing(false)} onSave={(url) => { set('signatureUrl', url); setDrawing(false) }} />
        </Modal>
      )}
    </form>
  )
}
