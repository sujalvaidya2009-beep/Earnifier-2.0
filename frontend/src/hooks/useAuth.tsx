import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'

import { setAppLanguage } from '../i18n'
import { fetchMyProfile } from '../services/api'
import { isSupabaseConfigured, supabase } from '../services/supabase'
import type { Profile } from '../types/auth'

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  profileError: string | null
  isConfigured: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [profileError, setProfileError] = useState<string | null>(null)

  const loadProfileForSession = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.access_token) {
      setProfile(null)
      setProfileError(null)
      return
    }

    try {
      const data = await fetchMyProfile(activeSession.access_token)
      setProfile(data)
      setProfileError(null)
      if (data.preferred_language) {
        void setAppLanguage(data.preferred_language)
      }
      return
    } catch {
      // On Vercel (without the Python backend), read the caller's own row directly via RLS-protected Supabase client
    }

    if (supabase && activeSession.user?.id) {
      const { data: row, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', activeSession.user.id)
        .maybeSingle()

      if (!error && row) {
        const directProfile = {
          ...(row as Profile),
          email: activeSession.user.email ?? null,
        }
        setProfile(directProfile)
        setProfileError(null)
        if (directProfile.preferred_language) {
          void setAppLanguage(directProfile.preferred_language)
        }
        return
      }
      setProfile(null)
      setProfileError(error?.message ?? 'Profile not found yet.')
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    await loadProfileForSession(session)
  }, [loadProfileForSession, session])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let isMounted = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!isMounted) return
        setSession(data.session)
        await loadProfileForSession(data.session)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      void loadProfileForSession(nextSession)
    })

    return () => {
      isMounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfileForSession])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        profileError,
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
