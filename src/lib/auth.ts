import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api, ApiError } from './api'

type Me = { email: string }

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      // Reopening the app after 24h idle: end the session before anything renders.
      const at = Number(localStorage.getItem('dogen:lastActive'))
      if (at && Date.now() - at > IDLE_LIMIT_MS) {
        localStorage.removeItem('dogen:lastActive')
        await api('/auth/logout', { method: 'POST' }).catch(() => {})
        return null
      }
      try {
        return await api<Me>('/auth/me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
    staleTime: Infinity,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => api<Me>('/auth/login', { method: 'POST', json: body }),
    onSuccess: (me) => {
      localStorage.setItem('dogen:lastActive', String(Date.now()))
      qc.setQueryData(['me'], me)
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    // Clear local state even if the network call fails: the user asked to leave.
    onSettled: () => {
      localStorage.removeItem('dogen:lastActive')
      signedOut(qc)
    },
  })
}

/** Drop cached data but keep the ['me'] query alive, so the mounted App sees null and shows the login screen. */
function signedOut(qc: QueryClient) {
  qc.setQueryData(['me'], null)
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
}

export const IDLE_LIMIT_MS = 24 * 60 * 60 * 1000
const LAST_ACTIVE = 'dogen:lastActive'
const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/** Logs out after 24h without any interaction (shared across tabs via localStorage). Server enforces the same window. */
export function useIdleLogout() {
  const qc = useQueryClient()
  const logout = useLogout()
  useEffect(() => {
    const signOut = () => {
      if (qc.getQueryData(['me'])) logout.mutate()
    }
    const onUnauthorized = () => {
      signedOut(qc)
    }
    let last = 0
    const touch = () => {
      const now = Date.now()
      if (now - last < 30_000) return // throttle writes
      last = now
      localStorage.setItem(LAST_ACTIVE, String(now))
    }
    const check = () => {
      const at = Number(localStorage.getItem(LAST_ACTIVE) || Date.now())
      if (Date.now() - at > IDLE_LIMIT_MS) signOut()
    }
    check()
    touch()
    ACTIVITY.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('dogen:unauthorized', onUnauthorized)
    const timer = setInterval(check, 60_000)
    return () => {
      ACTIVITY.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('dogen:unauthorized', onUnauthorized)
      clearInterval(timer)
    }
  }, [])
}
