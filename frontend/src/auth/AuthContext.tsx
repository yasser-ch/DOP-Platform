import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { setTokenProvider, setUnauthorizedHandler } from '../api/client'
import { login as loginRequest } from '../api/endpoints'
import { ApiError, MESSAGES } from '../api/errors'
import { createSession } from './session'
import type { Session } from './session'

// Seule copie du jeton : une variable en mémoire. Recharger la page déconnecte, c'est voulu.
let current: Session | null = null
setTokenProvider(() => (current && current.expiresAt > Date.now() ? current.token : null))

interface AuthState {
  user: Pick<Session, 'email' | 'role'> | null
  /** Vrai après une déconnexion automatique (jeton expiré ou refusé). */
  expired: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(current)
  const [expired, setExpired] = useState(false)

  const end = useCallback((wasExpired: boolean) => {
    current = null
    setSession(null)
    setExpired(wasExpired)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const next = createSession(await loginRequest({ email, password }))
    if (!next) throw new ApiError('server', null, MESSAGES.server)
    current = next
    setSession(next)
    setExpired(false)
  }, [])

  const logout = useCallback(() => end(false), [end])

  // 401 sur une requête authentifiée : la session n'est plus valable.
  useEffect(() => setUnauthorizedHandler(() => end(true)), [end])

  // Déconnexion automatique à l'expiration du jeton (15 minutes).
  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(() => end(true), Math.max(0, session.expiresAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [session, end])

  const value = useMemo(
    () => ({ user: session ? { email: session.email, role: session.role } : null, expired, login, logout }),
    [session, expired, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext)
  if (!state) throw new Error('useAuth doit être utilisé sous AuthProvider')
  return state
}
