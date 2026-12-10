// Two-domain deployment configuration.
//
// APP_MODE = 'login'  -> this build serves ONLY the auth flow
// APP_MODE = 'main'   -> this build serves the rest of the site
//
// The two domains cross-link: in 'login' mode, any non-auth route redirects
// to APP_ORIGIN; in 'main' mode, auth routes redirect to LOGIN_ORIGIN.
// The backend is exposed only from the login domain.

type Env = Record<string, string | undefined>
const env = (import.meta as unknown as { env: Env }).env ?? {}

export type AppMode = 'login' | 'main'

export const APP_MODE: AppMode = (env.VITE_APP_MODE === 'login' ? 'login' : 'main')

export const LOGIN_ORIGIN = (env.VITE_LOGIN_ORIGIN || 'https://tryps.duckdns.org').replace(/\/$/, '')
export const APP_ORIGIN = (env.VITE_APP_ORIGIN || 'https://trystlink.duckdns.org').replace(/\/$/, '')

// On the login domain, nginx proxies the backend on the same origin
// (VITE_API_URL="/"). On the main domain, there is no backend.
export const API_BASE = (env.VITE_API_URL || '/').replace(/\/+$/, '')

// Routes that live on the login domain.
export const LOGIN_ROUTES = ['/login', '/sign-up', '/password', '/confirmation', '/support']

export function isLoginRoute(path: string): boolean {
  return LOGIN_ROUTES.some(prefix => path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?'))
}

export function loginUrl(path = '/login'): string {
  return `${LOGIN_ORIGIN}${path.startsWith('/') ? path : '/' + path}`
}

export function appUrl(path = '/'): string {
  return `${APP_ORIGIN}${path.startsWith('/') ? path : '/' + path}`
}
