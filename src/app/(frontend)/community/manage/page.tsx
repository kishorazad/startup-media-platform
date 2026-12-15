import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { canModerateCommunity } from '@/access/roles'
import { CommunityAdminDashboard } from '@/components/CommunityAdminDashboard'

type Props = { searchParams: Promise<{ tab?: string }> }

export default async function CommunityManagePage({ searchParams }: Props) {
  const { tab } = await searchParams
  const payload = await getPayload({ config: configPromise })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!canModerateCommunity(user)) redirect('/admin')
  return <CommunityAdminDashboard initialTab={tab || 'pending'} />
}

export const metadata: Metadata = {
  title: 'Community Review & Audience | Startup Media',
  description: 'Staff-only moderation queue and registered reader interest analytics.',
}
