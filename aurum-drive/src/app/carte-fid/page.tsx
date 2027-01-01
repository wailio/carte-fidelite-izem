import { cookies } from 'next/headers'
import { isPrivilegeLevel, PrivilegeLevel } from '@/lib/privilege-config'
import {
  PRIVILEGE_COOKIE_NAME,
  verifyPrivilegeSessionToken,
} from '@/lib/privilege-auth'
import { getClientSafeProfile } from '@/lib/privilege-repo'
import { PrivilegeClientView } from '@/components/privilege/PrivilegeClientView'

export const dynamic = 'force-dynamic'

export default async function CarteFidPage({
  searchParams,
}: {
  searchParams: Promise<{ niveau?: string }>
}) {
  const params = await searchParams
  const rawLevel = params?.niveau
  const themeLevel: PrivilegeLevel = isPrivilegeLevel(rawLevel) ? rawLevel : 'gold'

  const cookieStore = await cookies()
  const token = cookieStore.get(PRIVILEGE_COOKIE_NAME)?.value
  let initialProfile = null

  if (token) {
    try {
      const session = await verifyPrivilegeSessionToken(token)
      if (session) {
        initialProfile = await getClientSafeProfile(session.cid)
      }
    } catch (err) {
      console.error('CarteFidPage session load fallback:', err)
    }
  }

  return (
    <main id="main" className="priv-shell min-h-[100dvh]" data-priv-theme="auto">
      <PrivilegeClientView
        initialThemeLevel={themeLevel}
        initialProfile={initialProfile}
        initialChecked={true}
      />
    </main>
  )
}
