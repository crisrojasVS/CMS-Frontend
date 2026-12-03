import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, getToken, setToken } from './api'
import type { User } from './types'

interface Auth {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener('session-expired', logout)
    if (getToken()) {
      api<User>('/auth/me')
        .then(setUser)
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) setToken(null)
        })
        .finally(() => setLoading(false))
    }
    return () => window.removeEventListener('session-expired', logout)
  }, [logout])

  const startSession = async (path: string, body: unknown) => {
    const session = await api<{ access_token: string; user: User }>(path, { method: 'POST', body })
    setToken(session.access_token)
    setUser(session.user)
  }
  const login = (email: string, password: string) => startSession('/auth/login', { email, password })
  const register = (name: string, email: string, password: string) => startSession('/auth/register', { name, email, password })

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('Falta AuthProvider')
  return auth
}
