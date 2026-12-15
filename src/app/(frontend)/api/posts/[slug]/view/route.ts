import { createHash } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ slug: string }> }

export async function POST(request: Request, { params }: RouteContext) {
  const { slug } = await params
  if (!/^[a-z0-9-]{1,180}$/i.test(slug)) {
    return NextResponse.json({ error: 'Invalid article.' }, { status: 400 })
  }
  if (!process.env.POSTGRES_URL || !process.env.PAYLOAD_SECRET) {
    return NextResponse.json({ error: 'View tracking is unavailable.' }, { status: 503 })
  }

  let visitorId = ''
  try {
    const body = await request.json() as { visitorId?: unknown }
    visitorId = typeof body.visitorId === 'string' ? body.visitorId : ''
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (!/^[0-9a-f-]{36}$/i.test(visitorId)) {
    return NextResponse.json({ error: 'Invalid visitor token.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const found = await payload.find({
      collection: 'posts',
      draft: false,
      fallbackLocale: 'en',
      limit: 1,
      overrideAccess: false,
      pagination: false,
      where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      select: { slug: true },
    })
    const post = found.docs[0]
    if (!post) return NextResponse.json({ error: 'Article not found.' }, { status: 404 })

    const { user } = await payload.auth({ headers: request.headers })
    const viewerID = user ? Number(user.id) : null

    // Store only a salted hash, never the visitor token or IP address.
    const visitorHash = createHash('sha256')
      .update(process.env.PAYLOAD_SECRET + ':' + visitorId)
      .digest('hex')
    const viewedOn = new Date().toISOString().slice(0, 10)
    const sql = neon(process.env.POSTGRES_URL)
    await sql`
      INSERT INTO public.post_views (post_id, visitor_hash, viewed_on, viewer_id)
      VALUES (${post.id}, ${visitorHash}, ${viewedOn}, ${viewerID})
      ON CONFLICT (post_id, visitor_hash, viewed_on)
      DO UPDATE SET viewer_id = COALESCE(EXCLUDED.viewer_id, public.post_views.viewer_id)
    `
    const rows = await sql`SELECT COUNT(*)::int AS views FROM public.post_views WHERE post_id = ${post.id}`
    return NextResponse.json({ views: Number(rows[0]?.views || 0) }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('Post view tracking failed:', error)
    return NextResponse.json({ error: 'View tracking failed.' }, { status: 500 })
  }
}
