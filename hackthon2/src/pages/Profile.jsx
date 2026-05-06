import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { User, Mail, Shield, Calendar, LogOut } from 'lucide-react'

export default function Profile() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  if (!user) return null

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Profile</h1>
        <p className="text-text-muted mt-1">Manage your account settings.</p>
      </div>

      <div className="bg-surface-2 p-8 rounded-2xl border border-border">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-24 h-24 rounded-full bg-surface flex items-center justify-center border border-border">
            <User className="w-10 h-10 text-text-muted" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-text-main">{user.username || 'User'}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-surface border border-border text-primary">
                <Shield className="w-3 h-3" />
                {user.role || 'Creator'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-4 text-text-muted">
            <Mail className="w-5 h-5" />
            <span className="text-text-main">{user.email}</span>
          </div>
          {user.created_at && (
            <div className="flex items-center gap-4 text-text-muted">
              <Calendar className="w-5 h-5" />
              <span className="text-text-main">
                Joined {new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>

        <div className="mt-8 pt-8 border-t border-border">
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 text-danger hover:text-danger/80 transition-colors font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}
