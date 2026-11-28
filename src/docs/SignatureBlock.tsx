import { useRef } from 'react'
import type { SigPosition } from '../../shared/types'

const PX_PER_MM = 96 / 25.4 // the sheet is laid out in real mm, unscaled

type Props = {
  heading: string
  name: string
  title?: string
  signatureUrl?: string | null
  position?: SigPosition | null
  editable?: boolean
  onMove?: (p: SigPosition) => void
}

/** Signature column. When `signatureUrl` is given the image can be dragged (edit mode); position saved in mm. */
export function SignatureBlock({ heading, name, title, signatureUrl, position, editable, onMove }: Props) {
  const pos = position ?? { x: 0, y: 0 }
  const start = useRef<{ px: number; py: number; x: number; y: number; k: number } | null>(null)

  function down(e: React.PointerEvent<HTMLImageElement>) {
    if (!editable) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    // on phones the sheet is shown scaled; k = on-screen px per layout px
    const box = e.currentTarget.parentElement!
    const k = box.getBoundingClientRect().width / box.offsetWidth || 1
    start.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y, k }
  }
  function move(e: React.PointerEvent) {
    if (!start.current) return
    const clamp = (v: number) => Math.max(-60, Math.min(60, Math.round(v * 2) / 2))
    onMove?.({
      x: clamp(start.current.x + (e.clientX - start.current.px) / start.current.k / PX_PER_MM),
      y: clamp(start.current.y + (e.clientY - start.current.py) / start.current.k / PX_PER_MM),
    })
  }
  const up = () => (start.current = null)

  return (
    <div className="doc-keep text-center text-[10.5pt]">
      <div className="whitespace-pre-line">{heading}</div>
      <div className={`relative mx-auto h-[24mm] ${editable && signatureUrl ? 'rounded outline-2 outline-dashed outline-brand-600/60' : ''}`}>
        {signatureUrl && (
          <img
            src={signatureUrl}
            alt="Tanda tangan"
            draggable={false}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            className={`absolute top-[1mm] left-1/2 max-h-[22mm] max-w-[48mm] select-none ${editable ? 'cursor-move touch-none' : ''}`}
            style={{ transform: `translate(calc(-50% + ${pos.x}mm), ${pos.y}mm)` }}
          />
        )}
      </div>
      <div className="font-semibold underline underline-offset-2">{name || '(.................................)'}</div>
      {title && <div>{title}</div>}
    </div>
  )
}
