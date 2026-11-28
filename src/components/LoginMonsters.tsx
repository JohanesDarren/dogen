import { useEffect, useRef, useState } from 'react'

/** What the form is doing; the characters react to it. */
export type Mood = 'idle' | 'email' | 'peek-away' | 'peek' | 'error' | 'happy'

type Mouth = 'o' | 'smile' | 'grin' | 'flat' | 'sad'
type Pt = { x: number; y: number }

const H = 340
/** Visible crop of the scene (tight around the characters). */
const VX = 6, VY = 22, VW = 372, VH = H - 22
const C = {
  arch: '#cbc3ff', stick: '#4632d9', cloud: '#ffb020', ball: '#3b82f6', ink: '#1e1b4b',
}

/** Eye centres (viewBox units) per character, used to aim pupils at a screen point. */
const EYES = {
  arch: [{ x: 285, y: 150, r: 24, p: 11 }],
  stick: [{ x: 128, y: 60, r: 12, p: 6 }, { x: 157, y: 60, r: 12, p: 6 }],
  cloud: [{ x: 95, y: 212, r: 11, p: 5.5 }, { x: 126, y: 212, r: 11, p: 5.5 }],
  ball: [{ x: 228, y: 242, r: 12, p: 6 }, { x: 262, y: 242, r: 12, p: 6 }],
}
type Who = keyof typeof EYES

const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * Four little monsters for the login screen.
 * Desktop: pupils follow the cursor / the field being typed in.
 * Touch: no cursor, so they glance around on their own and react to taps.
 */
export function LoginMonsters({ mood, target, className = '' }: { mood: Mood; target: Pt | null; className?: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const [pointer, setPointer] = useState<Pt | null>(null)
  const [wander, setWander] = useState<Pt>({ x: 0, y: 0 })
  const [tapped, setTapped] = useState<Who | null>(null)
  const [, force] = useState(0)

  // Desktop: track the cursor (one update per frame).
  useEffect(() => {
    if (!finePointer()) return
    let raf = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setPointer({ x: e.clientX, y: e.clientY }))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])

  // Touch: look around by themselves.
  useEffect(() => {
    if (finePointer()) return
    const t = setInterval(() => setWander({ x: Math.random() * 2 - 1, y: Math.random() * 1.4 - 0.7 }), 2200)
    return () => clearInterval(t)
  }, [])

  // Re-aim when the layout changes size.
  useEffect(() => {
    const onResize = () => force((n) => n + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!tapped) return
    const t = setTimeout(() => setTapped(null), 700)
    return () => clearTimeout(t)
  }, [tapped])

  /** viewBox point -> screen point (svg uses xMidYMax meet). */
  function toScreen(p: Pt): Pt | null {
    const el = svg.current
    if (!el) return null
    const r = el.getBoundingClientRect()
    const s = Math.min(r.width / VW, r.height / VH)
    return { x: r.left + (r.width - VW * s) / 2 + (p.x - VX) * s, y: r.top + (r.height - VH * s) + (p.y - VY) * s }
  }

  function aim(who: Who, i: number): Pt {
    const e = EYES[who][i]
    const max = e.r - e.p - 1.5
    if (mood === 'peek-away') return { x: -max * 0.8, y: -max * 0.6 }
    const goal = mood === 'idle' ? pointer : (target ?? pointer)
    if (!goal) return mood === 'idle' ? { x: wander.x * max, y: wander.y * max } : { x: 0, y: max * 0.3 }
    const from = toScreen(e)
    if (!from) return { x: 0, y: 0 }
    const dx = goal.x - from.x, dy = goal.y - from.y
    const d = Math.hypot(dx, dy) || 1
    const k = Math.min(max, d / 25) / d
    return { x: dx * k, y: dy * k }
  }

  /** Lean towards what they're looking at (degrees). */
  function lean(who: Who): number {
    if (mood === 'peek-away') return who === 'stick' ? -10 : -5
    if (mood === 'peek') return who === 'stick' ? 12 : 6
    const a = aim(who, 0)
    const max = EYES[who][0].r - EYES[who][0].p - 1.5
    return (a.x / max) * (mood === 'email' ? 6 : 3)
  }

  const mouth = (who: Who): Mouth => {
    if (tapped === who) return 'grin'
    switch (mood) {
      case 'happy': return who === 'stick' ? 'grin' : 'smile'
      case 'error': return 'sad'
      case 'peek': return who === 'stick' ? 'grin' : 'o'
      case 'peek-away': return 'flat'
      case 'email': return who === 'ball' ? 'o' : 'smile'
      default: return who === 'cloud' ? 'o' : who === 'stick' ? 'flat' : 'smile'
    }
  }

  const body = (who: Who, foot: number, children: React.ReactNode, delay: string) => (
    <g
      className={`monster ${mood === 'error' ? 'monster-shake' : ''} ${mood === 'happy' || tapped === who ? 'monster-hop' : ''}`}
      style={{ transform: `rotate(${lean(who)}deg)`, transformOrigin: `${foot}px ${H}px`, transformBox: 'view-box', animationDelay: delay }}
      onPointerDown={() => setTapped(who)}
    >
      {children}
    </g>
  )

  const eyes = (who: Who, blink: string) => EYES[who].map((e, i) => {
    const a = aim(who, i)
    return (
      <g key={i} className="monster-blink" style={{ animationDuration: blink }}>
        <circle cx={e.x} cy={e.y} r={e.r} fill="#fff" />
        <circle cx={e.x} cy={e.y} r={e.p} fill={C.ink} className="monster-pupil" style={{ transform: `translate(${a.x}px, ${a.y}px)` }} />
      </g>
    )
  })

  return (
    <svg ref={svg} viewBox={`${VX} ${VY} ${VW} ${VH}`} preserveAspectRatio="xMidYMax meet" className={`select-none ${className}`} aria-hidden>
      {/* tall arch, one big eye */}
      {body('arch', 275, <>
        <path d={`M200 ${H}V140a75 75 0 0 1 150 0V${H}Z`} fill={C.arch} />
        {eyes('arch', '5.3s')}
        <MouthShape kind={mouth('arch')} x={288} y={200} w={26} color={C.arch} />
      </>, '0s')}

      {/* stick legs + capsule head */}
      {body('stick', 135, <>
        <path d={`M100 ${H}L148 104M136 ${H}L166 104`} stroke={C.stick} strokeWidth={14} />
        <rect x={58} y={68} width={172} height={48} rx={24} fill={C.stick} />
        {eyes('stick', '4.1s')}
        <MouthShape kind={mouth('stick')} x={112} y={92} w={mouth('stick') === 'grin' ? 128 : 34} color={C.stick} />
      </>, '.15s')}

      {/* cloud blob */}
      {body('cloud', 110, <>
        <rect x={88} y={262} width={12} height={H - 262} fill={C.cloud} />
        <rect x={118} y={262} width={12} height={H - 262} fill={C.cloud} />
        <circle cx={110} cy={225} r={44} fill={C.cloud} />
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2
          return <circle key={i} cx={110 + Math.cos(a) * 42} cy={225 + Math.sin(a) * 40} r={17} fill={C.cloud} />
        })}
        {eyes('cloud', '6.2s')}
        <MouthShape kind={mouth('cloud')} x={110} y={246} w={24} color={C.cloud} />
      </>, '.3s')}

      {/* round ball */}
      {body('ball', 245, <>
        <rect x={228} y={296} width={12} height={H - 296} fill={C.ball} />
        <rect x={252} y={296} width={12} height={H - 296} fill={C.ball} />
        <circle cx={245} cy={258} r={50} fill={C.ball} />
        {eyes('ball', '4.7s')}
        <MouthShape kind={mouth('ball')} x={245} y={280} w={22} color={C.ball} />
      </>, '.45s')}
    </svg>
  )
}

function MouthShape({ kind, x, y, w, color }: { kind: Mouth; x: number; y: number; w: number; color: string }) {
  const h = w / 2
  switch (kind) {
    case 'o':
      return <ellipse cx={x} cy={y} rx={w * 0.32} ry={w * 0.4} fill={C.ink} />
    case 'smile':
      return <path d={`M${x - h} ${y - 3}q${h} ${h * 0.9} ${w} 0`} fill="none" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
    case 'sad':
      return <path d={`M${x - h} ${y + 5}q${h} ${-h * 0.8} ${w} 0`} fill="none" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
    case 'flat':
      return <path d={`M${x - h * 0.7} ${y}h${w * 0.7}`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
    case 'grin': {
      const gh = Math.min(30, w * 0.45)
      const left = x - (w > 60 ? 50 : h)
      return (
        <g>
          <rect x={left} y={y - gh / 2} width={w} height={gh} rx={gh / 2} fill="#fff" stroke={color === '#fff' ? C.ink : 'none'} />
          {Array.from({ length: Math.max(2, Math.round(w / 22)) - 1 }, (_, i) => {
            const n = Math.max(2, Math.round(w / 22))
            const tx = left + (w / n) * (i + 1)
            return <path key={i} d={`M${tx} ${y - gh / 2}v${gh}`} stroke={color} strokeWidth={3} />
          })}
        </g>
      )
    }
  }
}
