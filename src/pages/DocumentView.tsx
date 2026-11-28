import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorText } from '../components/ui'
import { api } from '../lib/api'
import { tanggal } from '../lib/format'
import { useApiMutation, useDocument } from '../lib/queries'
import { TEMPLATES } from '../docs/Templates'
import { DOC_LABEL, type DocumentFull, type SigPosition } from '../../shared/types'

export function DocumentViewPage() {
  const id = Number(useParams().id)
  const doc = useDocument(id)
  const [editSig, setEditSig] = useState(false)
  const [sig, setSig] = useState<SigPosition | null>(null)

  const saveSig = useApiMutation((p: SigPosition) => api<DocumentFull>(`/documents/${id}`, { method: 'PATCH', json: { sigPosition: p } }))
  const refresh = useApiMutation(() => api<DocumentFull>(`/documents/${id}/refresh`, { method: 'POST' }))

  useEffect(() => {
    if (doc.data && !editSig) setSig(doc.data.sigPosition)
  }, [doc.data, editSig])

  // Browser "Save as PDF" uses the page title as the file name.
  useEffect(() => {
    if (!doc.data) return
    const prev = document.title
    document.title = `${DOC_LABEL[doc.data.type]} ${doc.data.number}`.replace(/\//g, '-')
    return () => { document.title = prev }
  }, [doc.data])

  if (doc.isPending) return <div className="p-8 text-sm text-slate-500">Memuat…</div>
  if (doc.error) return <div className="p-8"><ErrorText error={doc.error} /></div>
  const d = doc.data
  const Template = TEMPLATES[d.type]
  const hasSignature = !!d.snapshot.company.signatureUrl

  return (
    <div className="min-h-full bg-slate-200/70 print:bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-6 py-3 print:hidden">
        <Link to={`/pesanan/${d.orderId}`} className="text-sm text-slate-500 hover:text-slate-700">← Pesanan</Link>
        <div className="mr-auto">
          <div className="font-semibold">{DOC_LABEL[d.type]} <span className="font-mono text-sm text-brand-700">{d.number}</span></div>
          <div className="text-xs text-slate-500">Tanggal dokumen {tanggal(d.issuedDate)}</div>
        </div>
        <ErrorText error={saveSig.error || refresh.error} />
        {editSig ? (
          <>
            <span className="text-sm text-slate-500">Geser gambar tanda tangan</span>
            <button className="btn-ghost" onClick={() => setSig({ x: 0, y: 0 })}>Reset</button>
            <button className="btn-ghost" onClick={() => setEditSig(false)}>Batal</button>
            <button className="btn-primary" disabled={saveSig.isPending} onClick={() => saveSig.mutate(sig ?? { x: 0, y: 0 }, { onSuccess: () => setEditSig(false) })}>
              Simpan posisi
            </button>
          </>
        ) : (
          <>
            <button className="btn-ghost border border-slate-300" disabled={!hasSignature} title={hasSignature ? '' : 'Upload tanda tangan di Pengaturan dulu'} onClick={() => setEditSig(true)}>
              Atur posisi TTD
            </button>
            <button className="btn-ghost border border-slate-300" disabled={refresh.isPending} onClick={() => refresh.mutate()}
              title="Ambil ulang data terbaru pesanan (kop & TTD selalu ikut Pengaturan; nomor dan tanggal dokumen tetap)">
              {refresh.isPending ? 'Memperbarui…' : 'Perbarui data'}
            </button>
            <button className="btn-primary" onClick={() => window.print()}>Cetak / PDF</button>
          </>
        )}
      </div>
      <div className="py-8 print:py-0">
        <article className={`doc-sheet ${d.type === 'receipt' ? 'doc-landscape' : ''} mx-auto bg-white text-slate-900 shadow-lg`}>
          <Template doc={d} sigPosition={sig} editSig={editSig} onSigMove={setSig} />
        </article>
      </div>
    </div>
  )
}
