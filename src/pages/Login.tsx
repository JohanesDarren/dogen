import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useLogin } from '../lib/auth'
import { ErrorText, Logo } from '../components/ui'

export function LoginPage() {
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)

  function submit(e: FormEvent) {
    e.preventDefault()
    login.mutate({ email, password })
  }

  return (
    <div className="relative grid min-h-full place-items-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-brand-200/50 blur-3xl" />
      <form onSubmit={submit} className="card relative w-full max-w-sm p-6 shadow-xl shadow-slate-900/5 sm:p-8">
        <Logo className="size-12" />
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">Masuk ke DOGEN</h1>
        <p className="mt-1 text-sm text-slate-500">Buat List Pemesanan, Invoice, Surat Jalan & Kwitansi.</p>

        <label className="label mt-6" htmlFor="email">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input id="email" type="email" inputMode="email" className="input pl-10" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </div>
        <label className="label mt-4" htmlFor="password">Password</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input id="password" type={show ? 'text' : 'password'} className="input px-10" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          <button type="button" className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center text-slate-400 hover:text-slate-700"
            onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <div className="mt-3"><ErrorText error={login.error} /></div>
        <button type="submit" className="btn-primary mt-4 w-full py-3" disabled={login.isPending}>
          {login.isPending ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
    </div>
  )
}
