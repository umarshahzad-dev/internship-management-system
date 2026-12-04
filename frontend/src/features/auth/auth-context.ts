import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { csrfStore } from '../../lib/csrf-store'
import { setDepartmentScope } from '../../lib/department-scope'
import { queryClient } from '../../lib/query-client'
import { queryKeys } from '../../lib/query-keys'
import { invalidateDomainQueries } from '../../lib/mutation-invalidation'
import { fetchCsrfToken, fetchCurrentUser, login as authLogin, logoutRequest } from './auth.service'
import type { LoginRequest, UserProfile } from './auth.types'

export interface AuthContextValue {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  csrfToken: string | null
  login: (credentials: LoginRequest) => Promise<UserProfile>
  logout: () => Promise<void>
  refreshSession: () => Promise<UserProfile | null>
  setSessionUser: (user: UserProfile) => void
}

export interface AuthProviderProps {
  children: ReactNode
  initialUser?: UserProfile | null
  restoreSession?: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({
  children,
  initialUser = null,
  restoreSession = true,
}: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(initialUser)
  const [isLoading, setIsLoading] = useState(restoreSession)
  const [csrfToken, setCsrfTokenState] = useState(csrfStore.getToken())
  const authGeneration = useRef(0)
  const activeUserIdRef = useRef<string | null>(initialUser?.id ?? null)

  const setCsrfToken = useCallback((token: string | null) => {
    csrfStore.setToken(token)
    setCsrfTokenState(token)
  }, [])

  const clearUserScopedQueries = useCallback(() => {
    queryClient.clear()
  }, [])

  const refreshSession = useCallback(async () => {
    const probeGeneration = authGeneration.current
    try {
      const nextUser = await fetchCurrentUser()
      if (probeGeneration !== authGeneration.current) return null
      if (activeUserIdRef.current && activeUserIdRef.current !== nextUser.id) {
        clearUserScopedQueries()
      }
      activeUserIdRef.current = nextUser.id
      setUser(nextUser)
      const nextCsrfToken = await fetchCsrfToken()
      if (probeGeneration !== authGeneration.current) return null
      setCsrfToken(nextCsrfToken)
      return nextUser
    } catch {
      if (probeGeneration === authGeneration.current) {
        activeUserIdRef.current = null
        setUser(null)
        setCsrfToken(null)
        clearUserScopedQueries()
      }
      return null
    }
  }, [clearUserScopedQueries, setCsrfToken])

  useEffect(() => {
    if (!restoreSession) return undefined
    let active = true
    const finishRestore = () => {
      if (active) setIsLoading(false)
    }
    void refreshSession().then(finishRestore, finishRestore)
    return () => {
      active = false
    }
  }, [refreshSession, restoreSession])

  const login = useCallback(
    async (credentials: LoginRequest) => {
      authGeneration.current += 1
      clearUserScopedQueries()
      const nextUser = await authLogin(credentials)
      activeUserIdRef.current = nextUser.id
      setUser(nextUser)
      setCsrfToken(csrfStore.getToken())
      return nextUser
    },
    [clearUserScopedQueries, setCsrfToken],
  )

  const logout = useCallback(async () => {
    authGeneration.current += 1
    try {
      await logoutRequest()
    } finally {
      activeUserIdRef.current = null
      setUser(null)
      setCsrfToken(null)
      setDepartmentScope(null)
      clearUserScopedQueries()
      await invalidateDomainQueries(queryClient, [queryKeys.auth.me])
    }
  }, [clearUserScopedQueries, setCsrfToken])

  const setSessionUser = useCallback(
    (nextUser: UserProfile) => {
      authGeneration.current += 1
      if (activeUserIdRef.current !== nextUser.id) {
        clearUserScopedQueries()
      }
      activeUserIdRef.current = nextUser.id
      setUser(nextUser)
      setCsrfToken(csrfStore.getToken())
    },
    [clearUserScopedQueries, setCsrfToken],
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      csrfToken,
      login,
      logout,
      refreshSession,
      setSessionUser,
    }),
    [csrfToken, isLoading, login, logout, refreshSession, setSessionUser, user],
  )
  return createElement(AuthContext.Provider, { value }, children)
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

export function useOptionalAuth() {
  return useContext(AuthContext)
}
