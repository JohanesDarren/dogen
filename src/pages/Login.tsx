import { useState, type FormEvent } from 'react'
import { useLogin } from '../lib/auth'

export function LoginPage() {
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    login.mutate({ email, password })
  }

  return (
    <div className="grid min-h-full place-items-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-7">
        <div className="mb-6 flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <div>
            <h1 className="text-base font-bold text-brand-700">DOGEN</h1>
            <p className="text-xs text-slate-500">Masuk sebagai admin</p>
          </div>
        </div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        <label className="label mt-4" htmlFor="password">Password</label>
        <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        {login.error && <p className="mt-3 text-sm text-red-600">{login.error.message}</p>}
        <button type="submit" className="btn-primary mt-6 w-full" disabled={login.isPending}>
          {login.isPending ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
    </div>
  )
}
