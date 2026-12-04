import { useEffect, useRef, useState } from 'react'
import { LogIn, LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AuthModal } from './AuthModal'
import { ProfileModal } from './ProfileModal'

function initials(firstName: string | null | undefined, lastName: string | null | undefined, email: string | undefined): string {
  if (firstName || lastName) return `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase()
  return (email?.split('@')[0].replace(/[^a-z]/gi, '').slice(0, 2) || 'U').toUpperCase()
}

export function NavbarUser() {
  const { user, profile, signOut, updateProfile } = useAuth()
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function closeMenu(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [])

  if (!user) {
    return (
      <>
        <button type="button" className="google-sign-in" onClick={() => setIsAuthOpen(true)}>
          <LogIn size={13} /> Sign In / Register
        </button>
        <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      </>
    )
  }

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Account'
  const entityType = profile?.entity_type
  const activeCategory = entityType === 'bank_nbfc' ? 'Bank / NBFC' : 'Asset Management Company (AMC)'

  return (
    <div className="user-menu" ref={menuRef}>
      <button type="button" className="user-menu-trigger" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-haspopup="menu" aria-label="Open profile menu">
        <span className="user-avatar">{initials(profile?.first_name, profile?.last_name, user.email)}</span>
      </button>
      {isOpen && (
        <div className="user-dropdown" role="menu">
          <div className="user-dropdown-heading">
            <strong>{fullName}</strong>
            <span>{user.email}</span>
            {profile?.mobile && <span>{profile.mobile}</span>}
          </div>
          <div className="user-role-pill">{activeCategory}</div>
          <button type="button" className="profile-settings" role="menuitem" onClick={() => { setIsOpen(false); setIsSettingsOpen(true) }}>
            <UserRound size={14} /> Profile Settings
          </button>
          <div className="user-dropdown-divider" />
          <button type="button" className="sign-out-menu" role="menuitem" onClick={() => void signOut()}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      )}
      {isSettingsOpen && <ProfileModal profile={profile} onClose={() => setIsSettingsOpen(false)} onSave={(fields) => updateProfile(fields)} />}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </div>
  )
}

