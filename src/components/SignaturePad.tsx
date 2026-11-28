import { useEffect, useRef } from 'react'

/** Draw a signature with mouse/touch; returns a transparent PNG data URL. */
export function SignaturePad({ onSave, onCancel }: { onSave: (dataUrl: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const dirty = useRef(false)

  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0f1f4a'
  }, [])

  function pos(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * ref.current!.width, y: ((e.clientY - r.top) / r.height) * ref.current!.height }
  }

  function down(e: React.PointerEvent) {
    ref.current!.setPointerCapture(e.pointerId)
    drawing.current = true
    const ctx = ref.current!.getContext('2d')!
    const p = pos(e)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return
    const ctx = ref.current!.getContext('2d')!
    const p = pos(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    dirty.current = true
  }
  const up = () => (drawing.current = false)

  function clear() {
    const c = ref.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    dirty.current = false
  }

  return (
    <div>
      <canvas
        ref={ref}
        width={600}
        height={220}
        className="w-full touch-none rounded-md border border-dashed border-slate-300 bg-white"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
      />
      <div className="mt-2 flex justify-between">
        <button type="button" className="btn-ghost" onClick={clear}>Bersihkan</button>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" onClick={onCancel}>Batal</button>
          <button type="button" className="btn-primary" onClick={() => dirty.current && onSave(ref.current!.toDataURL('image/png'))}>
            Pakai tanda tangan ini
          </button>
        </div>
      </div>
    </div>
  )
}
