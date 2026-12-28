'use client'

import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { isPrivilegeLevel, PrivilegeLevel } from '@/lib/privilege-config'
import { PrivilegeClientView } from '@/components/privilege/PrivilegeClientView'

function PrivilegeRouteContent() {
  const searchParams = useSearchParams()
  const rawLevel = searchParams.get('niveau')
  const themeLevel: PrivilegeLevel = isPrivilegeLevel(rawLevel) ? rawLevel : 'gold'

  return (
    <main id="main" className="min-h-[100dvh] bg-[#F7F6F2]">
      <PrivilegeClientView initialThemeLevel={themeLevel} />
    </main>
  )
}

export default function PrivilegePage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="min-h-[100dvh] bg-[#F7F6F2] flex items-center justify-center">
          <div className="text-[13px] font-medium text-[#6B7280]">
            Chargement…
          </div>
        </main>
      }
    >
      <PrivilegeRouteContent />
    </Suspense>
  )
}
