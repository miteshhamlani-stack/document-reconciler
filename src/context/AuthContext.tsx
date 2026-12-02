import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface UserProfile {
  first_name: string | null
  last_name: string | null
  mobile: string | null
  entity_type: 'mfd' | 'amc' | null
}

export interface AuthUser {
  email: string
  id: string
}

interface AuthContextValue {
  user: AuthUser | null
  profile: UserProfile | null
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>
  signUpWithEmail: (email: string, password: string, registration: UserProfile) => Promise<{ error: Error | null }>
  signOut: () => Promise<{ error: Error | null }>
  updateProfile: (fields: Partial<UserProfile>) => Promise<{ error: Error | null }>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)
const AUTH_STORAGE_KEY = 'document-reconciler-auth-session-v1'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ user: AuthUser; profile: UserProfile } | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const saveSession = useCallback((next: { user: AuthUser; profile: UserProfile } | null) => {
    setSession(next)
    try {
      if (next) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
      else localStorage.removeItem(AUTH_STORAGE_KEY)
    } catch {
      // ignore
    }
  }, [])

  const signInWithEmail = useCallback(async (email: string) => {
    if (!email || !email.includes('@')) {
      return { error: new Error('Invalid email address.') }
    }
    const defaultProfile: UserProfile = {
      first_name: email.split('@')[0],
      last_name: 'User',
      mobile: '9876543210',
      entity_type: 'mfd',
    }
    const next = { user: { email, id: `user-${Date.now()}` }, profile: defaultProfile }
    saveSession(next)
    return { error: null }
  }, [saveSession])

  const signUpWithEmail = useCallback(async (email: string, _password: string, registration: UserProfile) => {
    if (!email || !email.includes('@')) {
      return { error: new Error('Invalid email address.') }
    }
    const next = { user: { email, id: `user-${Date.now()}` }, profile: registration }
    saveSession(next)
    return { error: null }
  }, [saveSession])

  const signOut = useCallback(async () => {
    saveSession(null)
    return { error: null }
  }, [saveSession])

  const updateProfile = useCallback(async (fields: Partial<UserProfile>) => {
    if (!session) return { error: new Error('Not signed in.') }
    const nextProfile = { ...session.profile, ...fields }
    const next = { ...session, profile: nextProfile }
    saveSession(next)
    return { error: null }
  }, [session, saveSession])

  const value = useMemo<AuthContextValue>(() => ({
    user: session?.user ?? null,
    profile: session?.profile ?? null,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    updateProfile,
  }), [session, signInWithEmail, signUpWithEmail, signOut, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
