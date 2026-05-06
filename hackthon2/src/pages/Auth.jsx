import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Auth() {
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login'
  
  const [isLogin, setIsLogin] = useState(initialTab === 'login')
  const [loading, setLoading] = useState(false)
  const [retryAfter, setRetryAfter] = useState(0)
  
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/feed')
    }
  }, [user, navigate])

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    role: 'creator'
  })

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value})

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (retryAfter > Date.now()) {
      const waitSeconds = Math.ceil((retryAfter - Date.now()) / 1000)
      toast.error(`Too many attempts. Try again in ${waitSeconds}s.`)
      return
    }

    setLoading(true)

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password
        })
        if (error) throw error
        toast.success("Welcome back!")
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password
        })
        if (error) throw error
        
        if (data?.user) {
          const { error: dbError } = await supabase.from('users').upsert({
            id: data.user.id,
            email: formData.email,
            username: formData.username,
            role: formData.role
          }, { onConflict: 'id' })

          if (dbError) {
            const dbMessage = (dbError?.message || '').toLowerCase()
            const usersTableMissing =
              dbError?.status === 404 ||
              dbError?.code === 'PGRST205' ||
              dbMessage.includes("could not find the table") ||
              dbMessage.includes("relation 'public.users' does not exist")

            if (usersTableMissing) {
              console.warn('users table missing. auth user created but profile row not saved.', dbError)
              toast.success('Account created. Please set up the users table to complete profile sync.')
            } else {
              throw dbError
            }
          }
        }
        
        if (!data?.user) {
          toast.success('Check your email to confirm your account.')
        } else {
          toast.success('Account created successfully!')
        }
      }
    } catch (error) {
      const message = (error?.message || '').toLowerCase()
      const isRateLimited =
        error?.status === 429 ||
        message.includes('rate limit') ||
        message.includes('too many requests')

      if (isRateLimited) {
        const nextRetryAt = Date.now() + 60_000
        setRetryAfter(nextRetryAt)
        toast.error('Too many signup attempts. Please wait a minute and try again.')
      } else {
        toast.error(error.message || 'An error occurred')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-surface-2 p-8 rounded-3xl border border-border shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-display font-bold">
            {isLogin ? 'Welcome Back' : 'Join FairFeed'}
          </h1>
          <p className="text-text-muted mt-2">
            {isLogin ? 'Sign in to see your personalized feed.' : 'Start posting and see your FairScore.'}
          </p>
        </div>

        <div className="flex bg-surface rounded-lg p-1 mb-6 border border-border">
          <button
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${isLogin ? 'bg-surface-2 text-text-main shadow' : 'text-text-muted hover:text-text-main'}`}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
          <button
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${!isLogin ? 'bg-surface-2 text-text-main shadow' : 'text-text-muted hover:text-text-main'}`}
            onClick={() => setIsLogin(false)}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-text-muted mb-1">Username</label>
              <input
                type="text"
                name="username"
                required
                value={formData.username}
                onChange={handleChange}
                className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text-main focus:outline-none focus:border-primary transition"
                placeholder="johndoe"
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Email</label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text-main focus:outline-none focus:border-primary transition"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Password</label>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text-main focus:outline-none focus:border-primary transition"
              placeholder="••••••••"
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-text-muted mb-2">Role</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value="creator"
                    checked={formData.role === 'creator'}
                    onChange={handleChange}
                    className="text-primary focus:ring-primary bg-surface border-border"
                  />
                  <span className="text-sm">Creator</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={formData.role === 'admin'}
                    onChange={handleChange}
                    className="text-primary focus:ring-primary bg-surface border-border"
                  />
                  <span className="text-sm">Admin</span>
                </label>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || retryAfter > Date.now()}
            className="w-full bg-text-main text-bg py-3 rounded-xl font-bold mt-6 hover:bg-text-main/90 transition disabled:opacity-50"
          >
            {loading
              ? 'Processing...'
              : retryAfter > Date.now()
                ? `Try again in ${Math.ceil((retryAfter - Date.now()) / 1000)}s`
                : isLogin
                  ? 'Sign In →'
                  : 'Create Account →'}
          </button>
        </form>
      </div>
    </div>
  )
}
