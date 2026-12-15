import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'
import type { Post } from '@/payload-types'

export const dynamic = 'force-dynamic'

function xml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET(request: Request) {
  const requestURL = new URL(request.url)
  const locale = requestURL.searchParams.get('lang') === 'hi' ? 'hi' : 'en'
  const limitValue = Number(requestURL.searchParams.get('limit') || 30)
  const limit = Number.isFinite(limitValue) ? Math.min(50, Math.max(1, Math.floor(limitValue))) : 30

  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'posts',
      depth: 2,
      draft: false,
      fallbackLocale: 'en',
      locale,
      limit,
      overrideAccess: false,
      pagination: false,
      sort: '-publishedAt',
      where: { _status: { equals: 'published' } },
    })

    const baseURL = (process.env.NEXT_PUBLIC_SERVER_URL || requestURL.origin).replace(/\/$/, '')
    const items = (result.docs as Post[]).map((post) => {
      const link = `${baseURL}/posts/${post.slug}?lang=${locale}`
      const authors = (post.populatedAuthors || []).map((author) => author.name).filter(Boolean)
      const categoryNames = (post.categories || [])
        .flatMap((item) => typeof item === 'object' && item?.title ? [item.title] : [])
      const publishedAt = new Date(post.publishedAt || post.createdAt).toUTCString()
      const description = post.meta?.description || ''
      return `
        <item>
          <title>${xml(post.title)}</title>
          <link>${xml(link)}</link>
          <guid isPermaLink="true">${xml(link)}</guid>
          <description>${xml(description)}</description>
          <pubDate>${xml(publishedAt)}</pubDate>
          <author>${xml(authors.join(', ') || 'Startup Media Desk')}</author>
          ${categoryNames.map((category) => `<category>${xml(category)}</category>`).join('')}
        </item>`
    }).join('')

    const title = locale === 'hi' ? 'Startup Media — हिंदी समाचार' : 'Startup Media — Latest stories'
    const description = locale === 'hi'
      ? 'स्टार्टअप, फंडिंग, तकनीक और कारोबार की कहानियाँ।'
      : 'Startup, funding, technology and business journalism.'

    const feed = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <title>${xml(title)}</title>
          <link>${xml(baseURL)}</link>
          <description>${xml(description)}</description>
          <language>${locale === 'hi' ? 'hi-IN' : 'en-IN'}</language>
          <generator>Startup Media</generator>
          <copyright>Copyright Startup Media. Republishing article text requires permission.</copyright>
          ${items}
        </channel>
      </rss>`

    return new NextResponse(feed, {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=300',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.error('Startup Media RSS feed failed:', error)
    return NextResponse.json({ error: 'RSS feed is temporarily unavailable.' }, { status: 500 })
  }
}
