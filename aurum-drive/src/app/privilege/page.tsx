import { redirect } from 'next/navigation'
import { isPrivilegeLevel } from '@/lib/privilege-config'

export default async function PrivilegeLegacyRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ niveau?: string }>
}) {
  const params = await searchParams
  const rawLevel = params?.niveau
  if (isPrivilegeLevel(rawLevel)) {
    redirect(`/carte-fid?niveau=${rawLevel}`)
  }
  redirect('/carte-fid')
}
