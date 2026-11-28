import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Check, Move, Printer, RefreshCw, RotateCcw } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ErrorText, Loading } from '../components/ui'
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

  if (doc.isPending) return <Loading />
  if (doc.error) return <div className="p-4 sm:p-8"><ErrorText error={doc.error} /></div>
  const d = doc.data
  const Template = TEMPLATES[d.type]
  const hasSignature = !!d.snapshot.company.signatureUrl

  return (
    <div className="min-h-full bg-slate-100 print:bg-white">
      <div className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/90 px-3 py-2.5 backdrop-blur sm:px-6 print:hidden">
        <div className="flex items-center gap-2">
          <Link to={`/pesanan/${d.orderId}`} className="btn-icon shrink-0" aria-label="Kembali ke pesanan"><ArrowLeft className="size-5" /></Link>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{DOC_LABEL[d.type]} <span className="font-mono text-sm text-brand-700">{d.number}</span></div>
            <div className="truncate text-xs text-slate-500">Tanggal dokumen {tanggal(d.issuedDate)}</div>
          </div>
          {!editSig && (
            <button className="btn-primary shrink-0" onClick={() => window.print()}><Printer className="size-4" /><span className="hidden sm:inline">Cetak / PDF</span><span className="sm:hidden">Cetak</span></button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ErrorText error={saveSig.error || refresh.error} />
          {editSig ? (
            <>
              <span className="mr-auto flex items-center gap-1.5 text-sm text-slate-500"><Move className="size-4" />Geser gambar tanda tangan</span>
              <button className="btn-ghost" onClick={() => setSig({ x: 0, y: 0 })}><RotateCcw className="size-4" />Reset</button>
              <button className="btn-ghost" onClick={() => setEditSig(false)}>Batal</button>
              <button className="btn-primary" disabled={saveSig.isPending} onClick={() => saveSig.mutate(sig ?? { x: 0, y: 0 }, { onSuccess: () => setEditSig(false) })}>
                <Check className="size-4" />Simpan posisi
              </button>
            </>
          ) : (
            <>
              <button className="btn-outline min-h-9 px-3" disabled={!hasSignature} title={hasSignature ? '' : 'Upload tanda tangan di Pengaturan dulu'} onClick={() => setEditSig(true)}>
                <Move className="size-4" />Atur posisi TTD
              </button>
              <button className="btn-outline min-h-9 px-3" disabled={refresh.isPending} onClick={() => refresh.mutate()}
                title="Ambil ulang data terbaru pesanan (kop & TTD selalu ikut Pengaturan; nomor dan tanggal dokumen tetap)">
                <RefreshCw className={`size-4 ${refresh.isPending ? 'animate-spin' : ''}`} />{refresh.isPending ? 'Memperbarui…' : 'Perbarui data'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="p-3 sm:p-8 print:p-0">
        <DocFit>
          <article className={`doc-sheet ${d.type === 'receipt' ? 'doc-landscape' : ''} bg-white text-slate-900 shadow-lg`}>
            <Template doc={d} sigPosition={sig} editSig={editSig} onSigMove={setSig} />
          </article>
        </DocFit>
      </div>
    </div>
  )
}

/** Scales the real-size A4 sheet down to the available width on small screens (print is unaffected). */
function DocFit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ scale: 1, height: 0 })

  useLayoutEffect(() => {
    const o = outer.current!, i = inner.current!
    const measure = () => {
      const scale = Math.min(1, o.clientWidth / i.offsetWidth)
      setFit({ scale, height: i.offsetHeight * scale })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(o)
    ro.observe(i)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={outer} className="doc-fit w-full overflow-hidden" style={{ height: fit.height || undefined }}>
      <div ref={inner} className="mx-auto w-max origin-top-left" style={fit.scale < 1 ? { transform: `scale(${fit.scale})` } : undefined}>
        {children}
      </div>
    </div>
  )
}
