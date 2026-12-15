import configPromise from '@payload-config'
import { checkCommunityRateLimit } from '@/utilities/communityRateLimit'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }
const validID = (value: string) => /^[1-9][0-9]{0,17}$/.test(value)

export async function GET(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to view collaboration requests.' }, { status: 401 })
    const sql = neon(process.env.POSTGRES_URL)
    const idea = await sql`SELECT author_id FROM public.community_ideas WHERE id = ${id} AND status = 'published' LIMIT 1`
    if (!idea.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })
    if (Number(idea[0].author_id) !== Number(user.id)) {
      return NextResponse.json({ error: 'Only the idea owner can view team requests.' }, { status: 403 })
    }
    const requests = await sql`
      SELECT r.id::text AS id, r.message, r.status, r.created_at,
        COALESCE(u.name, 'Community member') AS requester_name
      FROM public.community_team_requests r
      JOIN public.users u ON u.id = r.requester_id
      WHERE r.idea_id = ${id}
      ORDER BY r.created_at DESC
      LIMIT 100
    `
    return NextResponse.json({ requests }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Team requests read failed:', error)
    return NextResponse.json({ error: 'Could not load team requests.' }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to request to join this team.' }, { status: 401 })
    let body: { message?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 800) : ''
    if (message.length < 15) return NextResponse.json({ error: 'Tell the founder briefly how you can contribute (at least 15 characters).' }, { status: 400 })

    const allowed = await checkCommunityRateLimit('user:' + user.id, 'team-request', 5, 3600)
    if (!allowed) return NextResponse.json({ error: 'You have reached the collaboration request limit. Try again later.' }, { status: 429 })

    const sql = neon(process.env.POSTGRES_URL)
    const ideas = await sql`
      SELECT author_id, looking_for_team
      FROM public.community_ideas
      WHERE id = ${id} AND status = 'published'
      LIMIT 1
    `
    if (!ideas.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })
    if (!ideas[0].looking_for_team) return NextResponse.json({ error: 'This founder is not currently looking for a team.' }, { status: 409 })
    if (Number(ideas[0].author_id) === Number(user.id)) return NextResponse.json({ error: 'You cannot request to join your own team.' }, { status: 409 })

    const rows = await sql`
      INSERT INTO public.community_team_requests (idea_id, requester_id, message)
      VALUES (${id}, ${Number(user.id)}, ${message})
      ON CONFLICT (idea_id, requester_id) DO UPDATE SET
        message = EXCLUDED.message,
        status = 'pending',
        updated_at = now()
      RETURNING id::text AS id, message, status, created_at
    `
    const pending = await sql`SELECT COUNT(*)::int AS total FROM public.community_team_requests WHERE idea_id = ${id} AND status = 'pending'`
    return NextResponse.json({ request: rows[0], team_requests: Number(pending[0]?.total || 0) }, { status: 201 })
  } catch (error) {
    console.error('Team request create failed:', error)
    return NextResponse.json({ error: 'Could not send your collaboration request.' }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to manage team requests.' }, { status: 401 })
    let body: { requestId?: unknown; status?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const requestId = typeof body.requestId === 'string' ? body.requestId : String(body.requestId || '')
    const status = body.status === 'accepted' ? 'accepted' : body.status === 'declined' ? 'declined' : ''
    if (!validID(requestId) || !status) return NextResponse.json({ error: 'Choose a valid request and decision.' }, { status: 400 })

    const sql = neon(process.env.POSTGRES_URL)
    const owner = await sql`SELECT author_id FROM public.community_ideas WHERE id = ${id} AND status = 'published' LIMIT 1`
    if (!owner.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })
    if (Number(owner[0].author_id) !== Number(user.id)) return NextResponse.json({ error: 'Only the idea owner can manage requests.' }, { status: 403 })

    const updated = await sql`
      UPDATE public.community_team_requests
      SET status = ${status}, updated_at = now()
      WHERE id = ${requestId} AND idea_id = ${id} AND status = 'pending'
      RETURNING id::text AS id, status
    `
    if (!updated.length) return NextResponse.json({ error: 'Pending request not found.' }, { status: 404 })
    return NextResponse.json({ request: updated[0] })
  } catch (error) {
    console.error('Team request update failed:', error)
    return NextResponse.json({ error: 'Could not update this request.' }, { status: 500 })
  }
}
