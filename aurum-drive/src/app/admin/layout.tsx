'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import AdminSidebar from '@/components/admin/sidebar'
import IosDialogContainer from '@/components/ui/ios-dialog'
import AdminNotifications from '@/components/admin/notifications'
import { AdminBrandBackdrop } from '@/components/admin/AdminBrandBackdrop'

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isLoginPage = pathname === '/admin/login' || pathname === '/admin'
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(!isLoginPage)

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false)
      return
    }

    let isMounted = true

    // Check with server if current session cookie is valid
    fetch('/api/admin/me')
      .then((res) => {
        if (res.ok) return res.json()
        throw new Error('Unauthorized')
      })
      .then((data) => {
        if (isMounted) {
          if (data?.authenticated) {
            const user = data.user
            const isDev = user?.role === 'developer' || user?.username === 'wailio'
            const isSuperAdmin = user?.username === 'toweradmin'

            if (!isDev && !isSuperAdmin) {
              const perms: string[] = Array.isArray(user?.permissions) ? user.permissions : []
              const routePermMap: Record<string, string> = {
                '/admin/dashboard': 'dashboard',
                '/admin/avis-google': 'dashboard',
                '/admin/clients-fideles': 'privilege',
                '/admin/activite': 'privilege',
                '/admin/interface-client': 'privilege',
                '/admin/users': 'users',
              }

              for (const [route, perm] of Object.entries(routePermMap)) {
                if (pathname === route || pathname.startsWith(route + '/')) {
                  if (!perms.includes(perm)) {
                    const firstAllowed = perms.includes('dashboard')
                      ? '/admin/dashboard'
                      : perms.includes('privilege')
                      ? '/admin/clients-fideles'
                      : perms.includes('users')
                      ? '/admin/users'
                      : '/admin/login'

                    if (pathname !== firstAllowed) {
                      window.location.href = firstAllowed
                      return
                    }
                  }
                }
              }
            }

            setAuthorized(true)
            setChecking(false)
          } else {
            window.location.href = '/admin/login'
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          window.location.href = '/admin/login'
        }
      })

    return () => {
      isMounted = false
    }
  }, [isLoginPage, pathname])

  if (isLoginPage) {
    return <div style={{ fontFamily: 'var(--font-body)' }}>{children}</div>
  }

  if (checking) {
    return (
      <div className="flex h-screen items-center justify-center relative overflow-hidden">
        <AdminBrandBackdrop variant="app" />
        <div className="relative z-10 w-8 h-8 border-2 border-[#097480]/25 border-t-[#097480] rounded-full animate-spin" />
      </div>
    )
  }

  if (!authorized) {
    return null
  }

  return (
    <div
      className="flex flex-col md:flex-row h-[100dvh] overflow-hidden text-[#0F172A] admin-area relative"
      style={{
        fontFamily: 'var(--font-body)',
        height: '100dvh',
        cursor: 'default',
      }}
    >
      <AdminBrandBackdrop variant="app" />
      <IosDialogContainer />
      <AdminNotifications />

      <AdminSidebar />

      <main
        className="flex-1 overflow-y-auto relative w-full z-10 bg-transparent"
        style={{
          WebkitOverflowScrolling: 'touch',
          overscrollBehaviorY: 'contain',
          touchAction: 'pan-y',
          scrollBehavior: 'smooth',
        }}
      >
        <div key={pathname} className="pb-16 md:pb-8 min-h-full admin-page-pop">
          {children}
        </div>
      </main>
    </div>
  )
}
