import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Post } from '@/payload-types'

export const dynamic = 'force-dynamic'

function authorised(request: Request): boolean {
  const expected = process.env.PARTNER_API_KEY
  const received = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!expected || !received) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

function imageURL(post: Post): string | null {
  const image = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  return image?.url || null
}

export async function GET(request: Request) {
  if (!authorised(request)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const url = new URL(request.url)
  const locale = url.searchParams.get('lang') === 'hi' ? 'hi' : 'en'
  const requestedLimit = Number(url.searchParams.get('limit') || 20)
  const limit = Number.isFinite(requestedLimit) ? Math.min(50, Math.max(1, Math.floor(requestedLimit))) : 20
  const sinceValue = url.searchParams.get('since')
  const since = sinceValue ? new Date(sinceValue) : null

  if (sinceValue && (!since || Number.isNaN(since.getTime()))) {
    return NextResponse.json({ error: 'The since parameter must be a valid ISO date.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const and: Where[] = [{ _status: { equals: 'published' } }]
    if (since) and.push({ publishedAt: { greater_than: since.toISOString() } })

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
      where: { and },
    })

    const baseURL = (process.env.NEXT_PUBLIC_SERVER_URL || url.origin).replace(/\/$/, '')
    const items = (result.docs as Post[]).map((post) => {
      const categories = (post.categories || [])
        .flatMap((item) => typeof item === 'object' && item ? [{ title: item.title, slug: item.slug }] : [])
      const authors = (post.populatedAuthors || []).map((author) => author.name).filter(Boolean)

      return {
        id: post.id,
        title: post.title,
        slug: post.slug,
        locale,
        excerpt: post.meta?.description || '',
        publishedAt: post.publishedAt || post.createdAt,
        updatedAt: post.updatedAt,
        authors: authors.length ? authors : ['Startup Media Desk'],
        categories,
        imageUrl: imageURL(post),
        canonicalUrl: `${baseURL}/posts/${post.slug}?lang=${locale}`,
        source: 'Startup Media',
        rights: 'Metadata and short excerpt for partner discovery. Do not republish full article text without permission.',
      }
    })

    return NextResponse.json(
      { source: 'Startup Media', locale, count: items.length, items },
      { headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } },
    )
  } catch (error) {
    console.error('Partner news API failed:', error)
    return NextResponse.json({ error: 'Partner news API is temporarily unavailable.' }, { status: 500 })
  }
}
