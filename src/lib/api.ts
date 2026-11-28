export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, headers, ...rest } = init ?? {}
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    ...rest,
    headers: json !== undefined ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  })
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null
  // Session expired mid-use: let the app drop back to the login screen.
  if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('dogen:unauthorized'))
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Request gagal (${res.status})`)
  return data as T
}
