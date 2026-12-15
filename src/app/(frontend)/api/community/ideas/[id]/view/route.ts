import { createHash } from 'node:crypto'
import configPromise from '@payload-config'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!/^[1-9][0-9]{0,17}$/.test(id)) return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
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
  if (!/^[0-9a-f-]{36}$/i.test(visitorId)) return NextResponse.json({ error: 'Invalid visitor token.' }, { status: 400 })

  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    const viewerID = user ? Number(user.id) : null
    const visitorHash = createHash('sha256')
      .update(process.env.PAYLOAD_SECRET + ':' + visitorId)
      .digest('hex')
    const sql = neon(process.env.POSTGRES_URL)
    await sql`
      INSERT INTO public.community_idea_views (idea_id, visitor_hash, viewed_on, viewer_id)
      SELECT id, ${visitorHash}, CURRENT_DATE, ${viewerID}
      FROM public.community_ideas
      WHERE id = ${id} AND status = 'approved'
      ON CONFLICT (idea_id, visitor_hash, viewed_on)
      DO UPDATE SET viewer_id = COALESCE(EXCLUDED.viewer_id, public.community_idea_views.viewer_id)
    `
    const rows = await sql`SELECT COUNT(*)::int AS views FROM public.community_idea_views WHERE idea_id = ${id}`
    return NextResponse.json({ views: Number(rows[0]?.views || 0) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Community idea view tracking failed:', error)
    return NextResponse.json({ error: 'Could not record this view.' }, { status: 500 })
  }
}
