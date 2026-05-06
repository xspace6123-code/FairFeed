import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const ProtectedRoute = ({ children, requireAdmin = false, preventAdmin = false }) => {
  const { user, loading } = useAuth()
  
  if (loading) {
    return <div className="p-8">Loading...</div>
  }
  
  // Not logged in
  if (!user) {
    return <Navigate to="/auth" replace />
  }
  
  // Admin check
  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/feed" replace />
  }

  // Prevent admin from accessing creator routes
  if (preventAdmin && user.role === 'admin') {
    return <Navigate to="/feed" replace />
  }
  
  return children
}

export default ProtectedRoute
