import type { Metadata } from 'next'
import { headers } from 'next/headers'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { CommunityHub } from '@/components/CommunityHub'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ lang?: string }> }

export default async function CommunityPage({ searchParams }: Props) {
  const { lang } = await searchParams
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const payload = await getPayload({ config: configPromise })
  const requestHeaders = await headers()
  const [{ user }, categories] = await Promise.all([
    payload.auth({ headers: requestHeaders }),
    payload.find({ collection: 'categories', depth: 0, limit: 30, overrideAccess: false, sort: 'title' }),
  ])
  return (
    <CommunityHub
      topics={categories.docs.map((category) => ({ slug: category.slug, title: category.title }))}
      signedIn={Boolean(user)}
      userName={user?.name || undefined}
      locale={locale}
    />
  )
}

export const metadata: Metadata = {
  title: 'Startup Media Community | Share startup ideas',
  description: 'Share startup ideas, meet founders, discuss projects and find potential collaborators.',
}
