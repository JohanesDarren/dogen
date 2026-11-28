import { useId } from 'react'

/** Security-paper background (light blue crosshatch + guilloche rosettes), like printed kwitansi books. */

function rosette(cx: number, cy: number, r: number, offset: number, n: number, stroke: string, ry = r) {
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2
    return (
      <ellipse key={`${cx}-${k}`} cx={cx + offset * Math.cos(a)} cy={cy + offset * Math.sin(a)} rx={r} ry={ry}
        fill="none" stroke={stroke} strokeWidth={0.7} />
    )
  })
}

function flower(cx: number, cy: number, rx: number, ry: number, n: number, stroke: string) {
  return Array.from({ length: n }, (_, k) => (
    <ellipse key={`f${cx}-${k}`} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${(k * 180) / n} ${cx} ${cy})`}
      fill="none" stroke={stroke} strokeWidth={0.7} />
  ))
}

export function Guilloche({ variant = 'main' }: { variant?: 'main' | 'stub' }) {
  const id = useId().replace(/:/g, '')
  const main = variant === 'main'
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={main ? '0 0 1000 430' : '0 0 200 400'}
      preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id={`x${id}`} width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 0L9 9M9 0L0 9" stroke="#ffffff" strokeWidth="0.6" opacity="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#bfe0f1" />
      <rect width="100%" height="100%" fill={`url(#x${id})`} />
      {main ? (
        <>
          <ellipse cx="500" cy="215" rx="420" ry="170" fill="#d3ebf6" opacity="0.8" />
          {flower(500, 215, 410, 140, 40, '#ffffff')}
          {rosette(500, 215, 75, 40, 40, '#8fc3df')}
          {rosette(100, 215, 60, 32, 30, '#ffffff')}
          {rosette(900, 215, 60, 32, 30, '#ffffff')}
        </>
      ) : (
        <>
          {flower(100, 200, 80, 170, 24, '#ffffff')}
          {rosette(100, 200, 40, 25, 30, '#8fc3df')}
        </>
      )}
    </svg>
  )
}
