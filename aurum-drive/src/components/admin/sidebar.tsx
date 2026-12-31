'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { IzemBrandLockup } from '@/components/common/IzemBrandLockup'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Users2,
  Award,
  History,
  Smartphone,
} from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: any
  permKey?: 'dashboard' | 'privilege' | 'users'
  adminOnly?: boolean
}

const NAV: { group: string | null; items: NavItem[] }[] = [
  {
    group: null,
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard, permKey: 'dashboard' },
    ],
  },
  {
    group: 'Programme Privilège',
    items: [
      { label: 'Clients Fidèles', href: '/admin/clients-fideles', icon: Award, permKey: 'privilege' },
      { label: 'Journal & Points', href: '/admin/activite', icon: History, permKey: 'privilege' },
      { label: 'Interface client', href: '/admin/interface-client', icon: Smartphone, permKey: 'privilege' },
    ],
  },
  {
    group: 'Configuration',
    items: [
      { label: 'Utilisateurs', href: '/admin/users', icon: Users2, permKey: 'users', adminOnly: true },
    ],
  },
]

const SIDEBAR_BG =
  'radial-gradient(ellipse 110% 34% at 50% 0%, rgba(15, 133, 146, 0.24) 0%, transparent 72%), radial-gradient(ellipse 120% 26% at 50% 100%, rgba(3, 131, 140, 0.14) 0%, transparent 74%), linear-gradient(180deg, #04212A 0%, #052A36 52%, #031920 100%)'

const ACTIVE_PILL_STYLE: React.CSSProperties = {
  background: 'linear-gradient(90deg, #08717D 0%, #0C8A98 100%)',
  border: '1px solid rgba(125, 226, 237, 0.28)',
  boxShadow: '0 6px 18px -4px rgba(3, 131, 140, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
}

export default function AdminSidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [currentUser, setCurrentUser] = useState<{
    username: string
    role: string
    displayName: string
    permissions?: string[]
  }>({
    username: 'admin',
    role: 'admin',
    displayName: 'Admin',
    permissions: ['dashboard', 'privilege', 'users'],
  })

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Prevent background scrolling when mobile drawer is open OR confirm is shown
  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (mobileOpen || showLogoutConfirm) {
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = ''
      }
    }
  }, [mobileOpen, showLogoutConfirm])

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('admin_user')
      if (stored) {
        setCurrentUser(JSON.parse(stored))
      }
    } catch {}

    fetch('/api/admin/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data.user) {
          setCurrentUser(data.user)
          try {
            sessionStorage.setItem('admin_user', JSON.stringify(data.user))
          } catch {}
        }
      })
      .catch(() => {})
  }, [])

  // Show iOS action-sheet confirm instead of logging out immediately
  function confirmLogout() {
    setMobileOpen(false)
    setTimeout(() => setShowLogoutConfirm(true), 50)
  }

  async function handleLogout() {
    setShowLogoutConfirm(false)
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch {}
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('admin_auth')
        sessionStorage.removeItem('admin_user')
      } catch {}
      window.location.href = '/admin/login'
    }
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')
  const isSettingsActive =
    pathname === '/admin/settings' || pathname.startsWith('/admin/settings/')

  function hasItemAccess(item: NavItem) {
    if (
      currentUser.role === 'developer' ||
      currentUser.username === 'wailio' ||
      currentUser.username === 'toweradmin'
    ) {
      return true
    }
    const perms = Array.isArray(currentUser.permissions) ? currentUser.permissions : []
    if (item.adminOnly || item.permKey === 'users') {
      return perms.includes('users')
    }
    if (item.permKey === 'privilege') {
      return perms.includes('privilege')
    }
    if (item.permKey) {
      return perms.includes(item.permKey)
    }
    return true
  }

  const canSeeSettings =
    currentUser.role === 'developer' ||
    currentUser.username === 'wailio' ||
    currentUser.username === 'toweradmin'

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────────
          MOBILE TOP BAR (Dark Cyan brand bar matching desktop sidebar)
         ───────────────────────────────────────────────────────────────── */}
      <header
        className="flex md:hidden items-center justify-between px-4 h-14 shrink-0 sticky top-0 z-40 border-b border-white/10"
        style={{
          background: 'linear-gradient(90deg, #04212A 0%, #062D39 50%, #04212A 100%)',
          boxShadow: '0 4px 16px -4px rgba(3, 26, 34, 0.28)',
        }}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex items-center justify-center w-9 h-9 rounded-xl active:scale-95 transition-all text-white/85 hover:text-white hover:bg-white/10 border border-white/12 bg-white/[0.05]"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <Link href="/admin/dashboard" className="flex items-center no-underline group">
          <IzemBrandLockup theme="dark" size="sm" />
        </Link>

        {/* User Pill / Logout on mobile header */}
        <button
          type="button"
          onClick={confirmLogout}
          className="flex items-center justify-center w-9 h-9 rounded-xl border border-[#7DE2ED]/25 text-white active:scale-95 transition-all"
          style={{
            background: 'linear-gradient(135deg, #08717D 0%, #0E96A5 100%)',
          }}
          title="Se déconnecter"
        >
          <span className="text-xs font-bold">
            {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'A'}
          </span>
        </button>
      </header>

      {/* ─────────────────────────────────────────────────────────────────
          MOBILE DRAWER OVERLAY (Slides in over the screen on < md)
         ───────────────────────────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[#031920]/55 backdrop-blur-xs transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 md:hidden w-[280px] border-r border-white/10 flex flex-col transition-transform duration-300 ease-out shadow-2xl ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
        style={{
          fontFamily: 'var(--font-body)',
          background: SIDEBAR_BG,
        }}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-white/[0.08]">
          <Link
            href="/admin/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center no-underline group"
          >
            <IzemBrandLockup theme="dark" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Nav links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {NAV.map((section, si) => {
            const visibleItems = section.items.filter(hasItemAccess)
            if (visibleItems.length === 0) return null
            return (
              <div key={si} className="mb-3">
                {section.group && (
                  <p className="text-[10px] font-bold tracking-[0.12em] text-[#A5E0EA]/50 uppercase px-3 py-2">
                    {section.group}
                  </p>
                )}
                {visibleItems.map((item) => {
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all mb-1 ${
                        active
                          ? 'text-white font-semibold'
                          : 'text-[#E2F2F6]/75 hover:text-white hover:bg-white/[0.06] font-medium border border-transparent'
                      }`}
                      style={active ? ACTIVE_PILL_STYLE : undefined}
                    >
                      <item.icon
                        className={`w-[17px] h-[17px] shrink-0 ${
                          active ? 'text-white' : 'text-[#8AD5DF]/75'
                        }`}
                      />
                      <span>{item.label}</span>
                      {active && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#B7F4FA] shadow-[0_0_8px_rgba(183,244,250,0.9)]" />
                      )}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Drawer Bottom */}
        <div className="border-t border-white/[0.08] p-3 space-y-2">
          {canSeeSettings && (
            <Link
              href="/admin/settings"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all ${
                isSettingsActive
                  ? 'text-white font-semibold'
                  : 'text-[#E2F2F6]/75 hover:text-white hover:bg-white/[0.06] font-medium border border-transparent'
              }`}
              style={isSettingsActive ? ACTIVE_PILL_STYLE : undefined}
            >
              <Settings
                className={`w-[17px] h-[17px] shrink-0 ${
                  isSettingsActive ? 'text-white' : 'text-[#8AD5DF]/75'
                }`}
              />
              <span>Paramètres</span>
              {isSettingsActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#B7F4FA]" />
              )}
            </Link>
          )}

          <div
            onClick={confirmLogout}
            className="flex items-center gap-3 p-2.5 rounded-xl border border-white/[0.10] bg-white/[0.05] cursor-pointer hover:bg-white/[0.09] transition-colors"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 text-white border border-white/15"
              style={{ background: 'linear-gradient(135deg, #08717D 0%, #0E96A5 100%)' }}
            >
              {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {currentUser.displayName || 'Admin'}
              </p>
              <p className="text-[10.5px] text-[#A5E0EA]/65 truncate">
                {currentUser.role === 'developer' ? 'Développeur' : 'Administrateur'}
              </p>
            </div>
            <LogOut className={`w-4 h-4 ${loggingOut ? 'text-red-400' : 'text-white/50'}`} />
          </div>
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────────
          DESKTOP SIDEBAR (Dark Mineral Cyan CRM Rail)
         ───────────────────────────────────────────────────────────────── */}
      <aside
        className="hidden md:flex flex-col shrink-0 transition-all duration-300 relative z-20"
        style={{
          width: collapsed ? 76 : 254,
          background: SIDEBAR_BG,
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '6px 0 28px -10px rgba(3, 25, 32, 0.24)',
          height: '100vh',
          position: 'sticky',
          top: 0,
        }}
      >
        {/* Top Brand Header + Collapse Toggle */}
        <div
          className="flex items-center shrink-0"
          style={{
            height: 74,
            padding: collapsed ? '0 14px' : '0 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {collapsed ? (
            <button
              onClick={() => setCollapsed(false)}
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors mx-auto text-[#A5E0EA] hover:text-white cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between w-full gap-2">
              <Link href="/admin/dashboard" className="flex items-center no-underline group min-w-0">
                <IzemBrandLockup theme="dark" size="sm" />
              </Link>
              <button
                onClick={() => setCollapsed(true)}
                className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] transition-colors shrink-0 text-[#A5E0EA]/70 hover:text-white cursor-pointer"
                aria-label="Réduire le menu"
              >
                <ChevronRight className="w-3.5 h-3.5 rotate-180" />
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          {NAV.map((section, si) => {
            const visibleItems = section.items.filter(hasItemAccess)
            if (visibleItems.length === 0) return null
            return (
              <div key={si} className={si > 0 ? 'pt-2' : ''}>
                {section.group && !collapsed && (
                  <p className="text-[10px] font-bold tracking-[0.13em] text-[#A5E0EA]/48 uppercase px-3.5 pt-2 pb-2">
                    {section.group}
                  </p>
                )}
                {section.group && collapsed && (
                  <div className="h-px bg-white/[0.08] mx-2.5 my-3" />
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const active = isActive(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={`flex items-center gap-3 rounded-xl transition-all duration-150 group no-underline ${
                          collapsed ? 'justify-center py-2.5 px-0' : 'px-3.5 py-2.5'
                        } ${
                          active
                            ? 'text-white'
                            : 'text-[#E2F2F6]/75 hover:text-white hover:bg-white/[0.07] border border-transparent'
                        }`}
                        style={active ? ACTIVE_PILL_STYLE : undefined}
                      >
                        <item.icon
                          className={`shrink-0 transition-colors ${
                            active
                              ? 'text-white'
                              : 'text-[#8AD5DF]/75 group-hover:text-[#B7F4FA]'
                          }`}
                          style={{ width: 17, height: 17 }}
                        />
                        {!collapsed && (
                          <span
                            className={`text-[13.5px] tracking-[0.005em] truncate ${
                              active ? 'font-semibold' : 'font-medium'
                            }`}
                          >
                            {item.label}
                          </span>
                        )}
                        {!collapsed && (
                          <span
                            className={`ml-auto w-1.5 h-1.5 rounded-full transition-opacity duration-200 ${
                              active
                                ? 'opacity-100 bg-[#B7F4FA] shadow-[0_0_8px_rgba(183,244,250,0.9)]'
                                : 'opacity-0 group-hover:opacity-60 bg-[#A5E0EA]'
                            }`}
                          />
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Bottom Block: Settings + Dark Glass Account Card */}
        <div
          className="px-2.5 py-3 space-y-2"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}
        >
          {canSeeSettings && (
            <Link
              href="/admin/settings"
              title={collapsed ? 'Paramètres' : undefined}
              className={`flex items-center gap-3 rounded-xl transition-all duration-150 group no-underline ${
                collapsed ? 'justify-center py-2.5 px-0' : 'px-3.5 py-2.5'
              } ${
                isSettingsActive
                  ? 'text-white'
                  : 'text-[#E2F2F6]/75 hover:text-white hover:bg-white/[0.07] border border-transparent'
              }`}
              style={isSettingsActive ? ACTIVE_PILL_STYLE : undefined}
            >
              <Settings
                className={`shrink-0 transition-colors ${
                  isSettingsActive
                    ? 'text-white'
                    : 'text-[#8AD5DF]/75 group-hover:text-[#B7F4FA]'
                }`}
                style={{ width: 17, height: 17 }}
              />
              {!collapsed && (
                <span
                  className={`text-[13.5px] tracking-[0.005em] ${
                    isSettingsActive ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  Paramètres
                </span>
              )}
              {!collapsed && isSettingsActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#B7F4FA] shadow-[0_0_8px_rgba(183,244,250,0.9)]" />
              )}
            </Link>
          )}

          {/* Account row */}
          <button
            type="button"
            onClick={confirmLogout}
            title="Se déconnecter"
            className={`w-full flex items-center rounded-xl border border-white/[0.10] bg-white/[0.055] hover:bg-white/[0.10] hover:border-[#7DE2ED]/25 transition-all duration-150 cursor-pointer text-left ${
              collapsed ? 'justify-center py-2.5 px-0' : 'gap-2.5 px-3 py-2.5'
            }`}
          >
            <div
              className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs text-white font-bold border border-white/15"
              style={{
                background: 'linear-gradient(135deg, #08717D 0%, #0E96A5 100%)',
              }}
            >
              {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'A'}
            </div>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] text-white font-semibold truncate leading-tight">
                    {currentUser.displayName || 'Admin'}
                  </p>
                  <p className="text-[10.5px] text-[#A5E0EA]/65 mt-0.5 font-medium truncate">
                    {currentUser.role === 'developer' ? 'Développeur' : 'Administrateur'}
                  </p>
                </div>
                <LogOut
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    loggingOut ? 'text-red-400' : 'text-white/50 group-hover:text-white'
                  }`}
                />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────────
          LOGOUT CONFIRMATION MODAL
         ───────────────────────────────────────────────────────────────── */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-[9999] flex items-end justify-center md:items-center"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          {/* Scrim */}
          <div
            className="absolute inset-0"
            style={{
              background: 'rgba(15, 23, 42, 0.4)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
            }}
            onClick={() => setShowLogoutConfirm(false)}
          />

          {/* Action Sheet */}
          <div
            className="relative w-full mx-4 mb-6 md:mb-0 md:w-[360px] flex flex-col gap-2.5"
            style={{
              maxWidth: 380,
              animation: 'iosSheetIn 0.38s cubic-bezier(0.32, 0.72, 0, 1) both',
            }}
          >
            {/* Main card */}
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 18,
                overflow: 'hidden',
                boxShadow: '0 20px 45px -10px rgba(0,0,0,0.18)',
                border: '1px solid #E5E7EB',
              }}
            >
              {/* Title + message */}
              <div
                style={{
                  padding: '20px 22px 16px',
                  textAlign: 'center',
                  borderBottom: '1px solid #F1F5F9',
                }}
              >
                <p style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                  Se déconnecter ?
                </p>
                <p style={{ fontSize: 13, color: '#64748B', lineHeight: 1.5 }}>
                  Vous allez quitter l&apos;espace d&apos;administration de IZEM MOTORS.
                </p>
              </div>

              {/* Confirm (Destructive) */}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  textAlign: 'center',
                  fontSize: 15,
                  fontWeight: 600,
                  color: '#DC2626',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLButtonElement).style.background = '#FEF2F2'
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                }}
              >
                <LogOut style={{ width: 17, height: 17 }} />
                {loggingOut ? 'Déconnexion...' : 'Se déconnecter'}
              </button>
            </div>

            {/* Cancel button */}
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(false)}
              style={{
                width: '100%',
                padding: '14px 20px',
                textAlign: 'center',
                fontSize: 15,
                fontWeight: 600,
                color: '#0F172A',
                background: '#FFFFFF',
                borderRadius: 14,
                border: '1px solid #E5E7EB',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                transition: 'background 0.15s',
              }}
              onMouseEnter={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = '#F8FAFC'
              }}
              onMouseLeave={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = '#FFFFFF'
              }}
            >
              Annuler
            </button>
          </div>

          <style>{`
            @keyframes iosSheetIn {
              from { opacity: 0; transform: translateY(30px) scale(0.97); }
              to   { opacity: 1; transform: translateY(0)    scale(1); }
            }
          `}</style>
        </div>
      )}
    </>
  )
}
