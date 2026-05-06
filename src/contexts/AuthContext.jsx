import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        fetchOrCreateUserProfile(session.user)
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      if (session?.user) {
        fetchOrCreateUserProfile(session.user, event)
      } else {
        setUser(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchOrCreateUserProfile = async (sessionUser, event) => {
    try {
      // 1. Try to fetch existing profile
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', sessionUser.id)
        .maybeSingle()

      if (error) throw error

      if (data) {
        // Profile exists — just set it
        setUser({ ...data, email: sessionUser.email })
      } else {
        // 2. No profile found — create one (new signup or missing row)
       const newProfile = {
  id: sessionUser.id,
  email: sessionUser.email,
  username: sessionUser.user_metadata?.username 
    || sessionUser.email.split('@')[0],
  role: 'creator',
  avatar_url: null,
  created_at: new Date().toISOString(),
}

        const { data: created, error: insertError } = await supabase
          .from('users')
          .insert(newProfile)
          .select()
          .single()

        if (insertError) throw insertError

        setUser({ ...created, email: sessionUser.email })
      }
    } catch (err) {
      console.error('Error in fetchOrCreateUserProfile:', err)
      // Fallback: keep session usable
      setUser({ id: sessionUser.id, email: sessionUser.email })
    } finally {
      setLoading(false)
    }
  }

  const value = {
    session,
    user,
    loading,
    isAdmin: user?.role === 'admin',
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)