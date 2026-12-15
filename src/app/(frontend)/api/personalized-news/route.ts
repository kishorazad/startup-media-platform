import configPromise from '@payload-config'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Personalised news is not configured.' }, { status: 503 })
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to see your personal news feed.' }, { status: 401 })

    const url = new URL(request.url)
    const requestedPage = Number(url.searchParams.get('page') || 1)
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(100, requestedPage) : 1
    const locale = url.searchParams.get('lang') === 'hi' ? 'hi' : 'en'
    const sql = neon(process.env.POSTGRES_URL)
    const preferenceRows = await sql`
      SELECT topic_slugs
      FROM public.community_topic_preferences
      WHERE user_id = ${Number(user.id)}
      LIMIT 1
    `
    const rawTopics = preferenceRows[0]?.topic_slugs
    const topicSlugs = Array.isArray(rawTopics)
      ? rawTopics.filter((topic): topic is string => typeof topic === 'string')
      : []

    const categories = topicSlugs.length
      ? await payload.find({
          collection: 'categories',
          depth: 0,
          limit: 30,
          overrideAccess: false,
          where: { slug: { in: topicSlugs } },
        })
      : null
    const categoryIDs = categories?.docs.map((category) => category.id) || []
    const where: Where = categoryIDs.length
      ? {
          and: [
            { _status: { equals: 'published' as const } },
            { or: categoryIDs.map((id) => ({ categories: { contains: id } })) },
          ],
        }
      : { _status: { equals: 'published' as const } }

    const result = await payload.find({
      collection: 'posts',
      depth: 1,
      draft: false,
      fallbackLocale: 'en',
      locale,
      limit: 12,
      page,
      sort: '-publishedAt',
      overrideAccess: false,
      where,
    })

    return NextResponse.json({
      posts: result.docs,
      page: result.page || page,
      totalDocs: result.totalDocs,
      totalPages: result.totalPages,
      topics: topicSlugs,
      hasPreferences: topicSlugs.length > 0,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Personalised news feed failed:', error)
    return NextResponse.json({ error: 'Could not load your news feed.' }, { status: 500 })
  }
}
