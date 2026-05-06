import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Menu, X, Bell, User, PlusSquare } from 'lucide-react'
import { useState } from 'react'
import clsx from 'clsx'

export default function Navbar() {
  const { user, isAdmin } = useAuth()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const isActive = (path) => location.pathname === path

  const NavLinks = () => (
    <>
      <Link
        to="/feed"
        className={clsx(
          'px-3 py-2 rounded-md text-sm font-medium transition-colors',
          isActive('/feed') ? 'text-primary bg-surface-2' : 'text-text-muted hover:text-text-main hover:bg-surface-2'
        )}
      >
        Feed
      </Link>
      {user && user.role !== 'admin' && (
        <Link
          to="/dashboard"
          className={clsx(
            'px-3 py-2 rounded-md text-sm font-medium transition-colors',
            isActive('/dashboard') ? 'text-primary bg-surface-2' : 'text-text-muted hover:text-text-main hover:bg-surface-2'
          )}
        >
          Dashboard
        </Link>
      )}
      {user?.role === 'admin' && (
        <>
          <Link
            to="/simulate"
            className={clsx(
              'px-3 py-2 rounded-md text-sm font-medium transition-colors',
              isActive('/simulate') ? 'text-primary bg-surface-2' : 'text-text-muted hover:text-text-main hover:bg-surface-2'
            )}
          >
            Simulate
          </Link>
          <Link
            to="/admin"
            className={clsx(
              'px-3 py-2 rounded-md text-sm font-medium transition-colors',
              isActive('/admin') ? 'text-primary bg-surface-2' : 'text-text-muted hover:text-text-main hover:bg-surface-2'
            )}
          >
            Admin
          </Link>
        </>
      )}
    </>
  )

  return (
    <nav className="sticky top-0 z-50 bg-bg/80 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2">
              <span className="text-xl font-display font-bold text-text-main tracking-tight">FAIRFEED</span>
            </Link>
            <div className="hidden md:block">
              <div className="flex items-baseline space-x-2">
                <NavLinks />
              </div>
            </div>
          </div>
          
          <div className="hidden md:block">
            <div className="ml-4 flex items-center gap-4">
              {user ? (
                <>
                  {user.role !== 'admin' && (
                    <Link
                      to="/create"
                      className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                      <PlusSquare className="w-4 h-4" />
                      Post
                    </Link>
                  )}
                  <button className="p-2 text-text-muted hover:text-text-main transition-colors">
                    <Bell className="w-5 h-5" />
                  </button>
                  <Link to="/profile" className="flex items-center gap-2 p-1 rounded-full border border-border hover:border-text-muted transition-colors">
                    <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center">
                      <User className="w-4 h-4 text-text-muted" />
                    </div>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/auth" className="text-sm font-medium text-text-muted hover:text-text-main transition-colors">
                    Login
                  </Link>
                  <Link
                    to="/auth?tab=signup"
                    className="bg-text-main text-bg px-4 py-2 rounded-full text-sm font-medium hover:bg-text-main/90 transition-colors"
                  >
                    Sign Up →
                  </Link>
                </>
              )}
            </div>
          </div>
          
          <div className="-mr-2 flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-text-muted hover:text-text-main hover:bg-surface focus:outline-none"
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <X className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="block h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-border">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <NavLinks />
          </div>
          <div className="pt-4 pb-3 border-t border-border">
            {user ? (
              <div className="flex items-center px-5 gap-4">
                {user.role !== 'admin' && (
                  <Link
                    to="/create"
                    className="flex-1 flex justify-center items-center gap-2 bg-primary text-white px-4 py-2 rounded-full text-sm font-medium"
                  >
                    <PlusSquare className="w-4 h-4" />
                    Post
                  </Link>
                )}
              </div>
            ) : (
              <div className="px-5 flex flex-col gap-3">
                <Link
                  to="/auth"
                  className="block text-center bg-surface-2 text-text-main px-4 py-2 rounded-full text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/auth?tab=signup"
                  className="block text-center bg-text-main text-bg px-4 py-2 rounded-full text-sm font-medium"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
