import configPromise from '@payload-config'
import { checkCommunityRateLimit } from '@/utilities/communityRateLimit'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }
const validID = (value: string) => /^[1-9][0-9]{0,17}$/.test(value)

async function canAccessTeamRoom(request: Request, ideaID: string) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return { user: null, allowed: false }
  const sql = neon(process.env.POSTGRES_URL as string)
  const rows = await sql`
    SELECT i.author_id,
      EXISTS(
        SELECT 1 FROM public.community_team_requests r
        WHERE r.idea_id = i.id AND r.requester_id = ${Number(user.id)} AND r.status = 'accepted'
      ) AS is_member
    FROM public.community_ideas i
    WHERE i.id = ${ideaID} AND i.status = 'published'
    LIMIT 1
  `
  if (!rows.length) return { user, allowed: false }
  const allowed = Number(rows[0].author_id) === Number(user.id) || Boolean(rows[0].is_member)
  return { user, allowed }
}

export async function GET(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const { user, allowed } = await canAccessTeamRoom(request, id)
    if (!user) return NextResponse.json({ error: 'Sign in to open the team room.' }, { status: 401 })
    if (!allowed) return NextResponse.json({ error: 'Only the founder and accepted teammates can access this room.' }, { status: 403 })

    const sql = neon(process.env.POSTGRES_URL)
    const messages = await sql`
      SELECT m.id::text AS id, m.body, m.created_at,
        COALESCE(u.name, 'Team member') AS author_name,
        (m.author_id = ${Number(user.id)}) AS mine
      FROM public.community_team_messages m
      JOIN public.users u ON u.id = m.author_id
      WHERE m.idea_id = ${id}
      ORDER BY m.created_at ASC
      LIMIT 100
    `
    return NextResponse.json({ messages }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Team room read failed:', error)
    return NextResponse.json({ error: 'Could not open the team room.' }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const { user, allowed } = await canAccessTeamRoom(request, id)
    if (!user) return NextResponse.json({ error: 'Sign in to send a team message.' }, { status: 401 })
    if (!allowed) return NextResponse.json({ error: 'Only the founder and accepted teammates can send messages.' }, { status: 403 })

    let body: { message?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    if (message.length < 1 || message.length > 2000) {
      return NextResponse.json({ error: 'Team messages must be between 1 and 2,000 characters.' }, { status: 400 })
    }
    const allowedRate = await checkCommunityRateLimit('user:' + user.id, 'team-chat', 30, 600)
    if (!allowedRate) return NextResponse.json({ error: 'You are sending messages too quickly. Try again shortly.' }, { status: 429 })

    const sql = neon(process.env.POSTGRES_URL)
    const rows = await sql`
      INSERT INTO public.community_team_messages (idea_id, author_id, body)
      VALUES (${id}, ${Number(user.id)}, ${message})
      RETURNING id::text AS id, body, created_at
    `
    return NextResponse.json({
      message: { ...rows[0], author_name: user.name || 'You', mine: true },
    }, { status: 201 })
  } catch (error) {
    console.error('Team room message create failed:', error)
    return NextResponse.json({ error: 'Could not send your message.' }, { status: 500 })
  }
}
