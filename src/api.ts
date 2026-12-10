// FastAPI backend client (/auth, /browser, /captcha).
// Only used from the login domain; nginx proxies to the backend on the
// same origin, so there are no CORS issues.

import { API_BASE } from './config'

export type BrowserStartResponse = {
  status: 'ready'
  mode: 'platform_image'
  image_data_url: string // data URL base64
  request_id: string
}

export type CaptchaSolveResponse = {
  text: string
  solver: 'local' | 'capsolver'
}

export type AuthStart2FA = { status: 'requires_2fa'; challenge_id: string }
export type AuthStartDone = {
  status?: string
  session_id?: string
  redirect_url: string
  view_url?: string
  proxy_token?: string
}
export type AuthStartResponse = AuthStart2FA | AuthStartDone

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
    credentials: 'include',
  })
  const text = await res.text()
  const data = text ? safeJson(text) : null
  if (!res.ok) {
    const detail = (data && (data.detail || data.message)) || `HTTP ${res.status}`
    throw new ApiError(detail, res.status, data)
  }
  return data as T
}

function safeJson(text: string): any {
  try { return JSON.parse(text) } catch { return { raw: text } }
}

export class ApiError extends Error {
  status: number
  data: any
  constructor(message: string, status: number, data: any) {
    super(message)
    this.status = status
    this.data = data
  }
}

// request_id must be 32 hex characters (backend validates this).
export function newRequestId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export const api = {
  health: () => request<{ ok?: boolean; status?: string }>('/health'),
  browserStart: (request_id: string, force = false) =>
    request<BrowserStartResponse>('/browser/start', {
      method: 'POST',
      body: JSON.stringify({ request_id, force }),
    }),
  browserClose: (request_id: string) =>
    request<null>('/browser/close', {
      method: 'POST',
      body: JSON.stringify({ request_id, force: false }),
    }),
  captchaSolve: (request_id: string) =>
    request<CaptchaSolveResponse>('/captcha/solve', {
      method: 'POST',
      body: JSON.stringify({ request_id, force: false }),
    }),
  authStart: (request_id: string, email: string, password: string, captcha: string) =>
    request<AuthStartResponse>('/auth/start', {
      method: 'POST',
      body: JSON.stringify({ request_id, email, password, captcha }),
    }),
  authVerify: (challenge_id: string, code: string) =>
    request<AuthStartDone>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ challenge_id, code }),
    }),
}
