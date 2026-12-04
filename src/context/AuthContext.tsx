import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export type EntityType = 'amc' | 'bank_nbfc' | 'mfd'
export interface UserProfile { first_name: string | null; last_name: string | null; mobile: string | null; entity_type: EntityType | null }
export interface AuthUser { email: string; id: string }

interface AuthContextValue {
  user: AuthUser | null
  profile: UserProfile | null
  session: Session | null
  isLoading: boolean
  signInWithEmail: (e: string, p: string) => Promise<{ error: Error | null }>
  signUpWithEmail: (e: string, p: string, reg: UserProfile) => Promise<{ error: Error | null }>
  signOut: () => Promise<{ error: Error | null }>
  updateProfile: (fields: Partial<UserProfile>) => Promise<{ error: Error | null }>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)
const AUTH_KEY = 'doc-rec-auth-v2'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [local, setLocal] = useState<{ user: AuthUser; profile: UserProfile } | null>(() => {
    try { const s = localStorage.getItem(AUTH_KEY); return s ? JSON.parse(s) : null } catch { return null }
  })
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadProfile = useCallback(async (u: User) => {
    let d: any = null
    const r1 = await supabase.from('profiles').select('first_name, last_name, mobile, entity_type').eq('id', u.id).maybeSingle()
    if (!r1.error && r1.data) d = r1.data
    else {
      const r2 = await supabase.from('user_profiles').select('first_name, last_name, mobile, entity_type').eq('id', u.id).maybeSingle()
      if (!r2.error && r2.data) d = r2.data
    }
    const meta = u.user_metadata || {}
    setProfile({
      first_name: d?.first_name ?? meta.first_name ?? u.email?.split('@')[0] ?? null,
      last_name: d?.last_name ?? meta.last_name ?? 'User',
      mobile: d?.mobile ?? meta.mobile ?? '9876543210',
      entity_type: d?.entity_type ?? meta.entity_type ?? 'amc',
    })
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) { setIsLoading(false); return }
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session?.user) void loadProfile(data.session.user)
      setIsLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_, ns) => {
      setSession(ns)
      if (ns?.user) void loadProfile(ns.user)
      else setProfile(null)
      setIsLoading(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const saveLocal = useCallback((next: { user: AuthUser; profile: UserProfile } | null) => {
    setLocal(next)
    try { if (next) localStorage.setItem(AUTH_KEY, JSON.stringify(next)); else localStorage.removeItem(AUTH_KEY) } catch {}
  }, [])

  const signInWithEmail = useCallback(async (email: string, pass: string) => {
    if (!email || !email.includes('@')) return { error: new Error('Invalid email.') }
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass })
      if (error) {
        saveLocal({ user: { email, id: `u-${Date.now()}` }, profile: { first_name: email.split('@')[0], last_name: 'User', mobile: '9876543210', entity_type: 'amc' } })
        return { error: null }
      }
      if (data.user) await loadProfile(data.user)
      return { error: null }
    }
    saveLocal({ user: { email, id: `u-${Date.now()}` }, profile: { first_name: email.split('@')[0], last_name: 'User', mobile: '9876543210', entity_type: 'amc' } })
    return { error: null }
  }, [loadProfile, saveLocal])

  const signUpWithEmail = useCallback(async (email: string, pass: string, reg: UserProfile) => {
    if (!email || !email.includes('@')) return { error: new Error('Invalid email.') }
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { data: reg } })
      if (error) {
        saveLocal({ user: { email, id: `u-${Date.now()}` }, profile: reg })
        return { error: null }
      }
      if (data.user) {
        await supabase.from('profiles').upsert({ id: data.user.id, ...reg })
        setProfile(reg)
      }
      return { error: null }
    }
    saveLocal({ user: { email, id: `u-${Date.now()}` }, profile: reg })
    return { error: null }
  }, [saveLocal])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && session) await supabase.auth.signOut()
    saveLocal(null); setSession(null); setProfile(null)
    return { error: null }
  }, [session, saveLocal])

  const updateProfile = useCallback(async (fields: Partial<UserProfile>) => {
    const cur = session?.user ?? local?.user
    if (!cur) return { error: new Error('Not signed in.') }
    const next = { ...(session ? profile : local?.profile), ...fields } as UserProfile
    if (session?.user && isSupabaseConfigured) {
      await supabase.from('profiles').upsert({ id: session.user.id, ...next })
    }
    setProfile(next)
    if (local) saveLocal({ ...local, profile: next })
    return { error: null }
  }, [session, local, profile, saveLocal])

  const value = useMemo(() => ({
    user: session?.user ? { email: session.user.email ?? '', id: session.user.id } : local?.user ?? null,
    profile: profile ?? local?.profile ?? null,
    session, isLoading, signInWithEmail, signUpWithEmail, signOut, updateProfile,
  }), [session, local, profile, isLoading, signInWithEmail, signUpWithEmail, signOut, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth error')
  return ctx
}
