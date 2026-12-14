/**
 * In development the browser calls "/api/..." and Vite's proxy forwards
 * it to localhost:5000. In production there is no proxy, so the deploy
 * sets VITE_API_BASE_URL to the real API origin.
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })

  // A failed request may return HTML or nothing at all, so never assume JSON.
  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      body?.message ?? `Request failed with status ${response.status}`
    throw new ApiError(response.status, message)
  }

  return body as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
}