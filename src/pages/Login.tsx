import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useLogin } from '../lib/auth'
import { Logo } from '../components/ui'
import { LoginMonsters, type Mood } from '../components/LoginMonsters'

type Field = 'email' | 'password' | null

export function LoginPage() {
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [focus, setFocus] = useState<Field>(null)
  const [oops, setOops] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const passRef = useRef<HTMLInputElement>(null)

  // Wrong credentials: the monsters look sad for a moment.
  useEffect(() => {
    if (!login.error) return
    setOops(true)
    const t = setTimeout(() => setOops(false), 1800)
    return () => clearTimeout(t)
  }, [login.error])

  function submit(e: FormEvent) {
    e.preventDefault()
    login.mutate({ email, password })
  }

  const mood: Mood = login.isPending || login.isSuccess ? 'happy'
    : oops ? 'error'
    : password && show && (focus === 'password' || focus === null) ? 'peek'
    : focus === 'password' && password ? 'peek-away'
    : focus ? 'email'
    : 'idle'

  // Where they look while typing: roughly at the caret of the focused field.
  const el = focus === 'email' ? emailRef.current : focus === 'password' ? passRef.current : null
  const value = focus === 'email' ? email : password
  const r = el?.getBoundingClientRect()
  const target = r ? { x: r.left + 16 + Math.min(value.length * 8, r.width - 32), y: r.top + r.height / 2 } : null

  return (
    <div className="flex min-h-full flex-col bg-white lg:grid lg:h-full lg:grid-cols-[1.15fr_1fr]">
      <>
        {/* characters */}
        <div className="relative flex h-[40dvh] min-h-60 items-end justify-center overflow-hidden bg-brand-50 px-6 pt-8 lg:h-full lg:px-[8%] lg:pt-[12vh]">
          <div className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-brand-100 blur-2xl lg:size-[32rem]" />
          <LoginMonsters mood={mood} target={target} className="relative h-full w-full" />
        </div>

        {/* form */}
        <form onSubmit={submit}
          className="pb-safe relative -mt-6 flex flex-1 flex-col rounded-t-[2rem] bg-white px-6 pt-8 pb-8 sm:px-10 lg:mt-0 lg:justify-center lg:rounded-none lg:px-14">
          <div className="mx-auto w-full max-w-sm">
            <Logo className="size-11" />
            <h1 className="mt-5 mb-7 text-[1.7rem] font-bold tracking-tight text-slate-900">Selamat datang!</h1>

            <label className="label" htmlFor="email">Email</label>
            <input id="email" ref={emailRef} type="email" inputMode="email" className="input" value={email}
              onChange={(e) => { setEmail(e.target.value); setOops(false) }}
              onFocus={() => setFocus('email')} onBlur={() => setFocus(null)} autoComplete="username" required />

            <label className="label mt-4" htmlFor="password">Password</label>
            <div className="relative">
              <input id="password" ref={passRef} type={show ? 'text' : 'password'} className="input pr-12" value={password}
                onChange={(e) => { setPassword(e.target.value); setOops(false) }}
                onFocus={() => setFocus('password')} onBlur={() => setFocus(null)} autoComplete="current-password" required />
              <button type="button" className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-slate-700"
                onMouseDown={(e) => e.preventDefault()} onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
                {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>

            <p className={`mt-3 h-5 text-sm text-rose-600 transition ${login.error ? 'opacity-100' : 'opacity-0'}`} role="alert">
              {login.error?.message}
            </p>

            <button type="submit" className="btn-primary mt-3 w-full py-3.5 text-base" disabled={login.isPending}>
              {login.isPending ? 'Memproses…' : 'Masuk'}
            </button>
          </div>
        </form>
      </>
    </div>
  )
}
