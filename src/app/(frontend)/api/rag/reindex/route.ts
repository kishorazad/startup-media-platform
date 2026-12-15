import { timingSafeEqual } from 'node:crypto'
import configPromise from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { indexPostForRAG } from '@/utilities/rag'

function authorised(request: Request): boolean {
  const expected = process.env.RAG_API_KEY
  const received = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!expected || !received) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  if (!process.env.OPENAI_API_KEY || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'RAG configuration is missing.' }, { status: 503 })
  }
  try {
    const body = (await request.json().catch(() => ({}))) as { limit?: number }
    const limit = typeof body.limit === 'number' ? Math.max(1, Math.min(100, Math.floor(body.limit))) : 40
    const payload = await getPayload({ config: configPromise })
    const posts = await payload.find({
      collection: 'posts', depth: 0, draft: false, limit, overrideAccess: true,
      sort: '-publishedAt', where: { _status: { equals: 'published' } },
    })
    let indexed = 0
    let skipped = 0
    const failures: Array<{ id: string | number; message: string }> = []
    for (const post of posts.docs) {
      for (const locale of ['en', 'hi'] as const) {
        try {
          const localized = await payload.findByID({
            collection: 'posts', id: post.id, depth: 0, draft: false,
            locale, fallbackLocale: false, overrideAccess: true,
          })
          const result = await indexPostForRAG({ post: localized, locale })
          indexed += result.indexed
          if (!result.indexed) skipped += 1
        } catch (error) {
          failures.push({ id: post.id, message: error instanceof Error ? error.message : 'Unknown indexing error' })
        }
      }
    }
    return NextResponse.json({ processedPosts: posts.docs.length, indexedChunks: indexed, skipped, failures })
  } catch (error) {
    console.error('RAG reindex failed:', error)
    return NextResponse.json({ error: 'RAG reindex failed.' }, { status: 500 })
  }
}
