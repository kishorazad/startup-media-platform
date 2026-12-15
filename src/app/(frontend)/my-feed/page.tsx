import type { Metadata } from 'next'
import { headers } from 'next/headers'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { PersonalizedNewsFeed } from '@/components/PersonalizedNewsFeed'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ lang?: string }> }

export default async function MyFeedPage({ searchParams }: Props) {
  const { lang } = await searchParams
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const payload = await getPayload({ config: configPromise })
  const requestHeaders = await headers()
  const [{ user }, categories] = await Promise.all([
    payload.auth({ headers: requestHeaders }),
    payload.find({ collection: 'categories', depth: 0, limit: 30, overrideAccess: false, sort: 'title' }),
  ])
  return (
    <PersonalizedNewsFeed
      topics={categories.docs.map((category) => ({ slug: category.slug, title: category.title }))}
      signedIn={Boolean(user)}
      locale={locale}
    />
  )
}

export const metadata: Metadata = {
  title: 'Your News Feed | Startup Media',
  description: 'Follow your favourite startup, funding, technology and business topics.',
}
