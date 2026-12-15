import configPromise from '@payload-config'
import { checkCommunityRateLimit } from '@/utilities/communityRateLimit'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }
const validID = (value: string) => /^[1-9][0-9]{0,17}$/.test(value)

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  try {
    const sql = neon(process.env.POSTGRES_URL)
    const idea = await sql`SELECT id FROM public.community_ideas WHERE id = ${id} AND status = 'approved' LIMIT 1`
    if (!idea.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })
    const rows = await sql`
      SELECT c.id::text AS id, c.body, c.created_at,
        COALESCE(u.name, 'Startup Media member') AS author_name
      FROM public.community_comments c
      JOIN public.users u ON u.id = c.author_id
      WHERE c.idea_id = ${id} AND c.status = 'published'
      ORDER BY c.created_at ASC
      LIMIT 100
    `
    return NextResponse.json({ comments: rows }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Community comments read failed:', error)
    return NextResponse.json({ error: 'Could not load comments.' }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!validID(id) || !process.env.POSTGRES_URL) return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to comment.' }, { status: 401 })

    let body: { comment?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
    if (comment.length < 2 || comment.length > 1200) return NextResponse.json({ error: 'Comment must be 2–1,200 characters.' }, { status: 400 })

    const allowed = await checkCommunityRateLimit('user:' + user.id, 'comment', 10, 600)
    if (!allowed) return NextResponse.json({ error: 'You are commenting too quickly. Try again in a few minutes.' }, { status: 429 })

    const sql = neon(process.env.POSTGRES_URL)
    const idea = await sql`SELECT id FROM public.community_ideas WHERE id = ${id} AND status = 'approved' LIMIT 1`
    if (!idea.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })
    const rows = await sql`
      INSERT INTO public.community_comments (idea_id, author_id, body)
      VALUES (${id}, ${Number(user.id)}, ${comment})
      RETURNING id::text AS id, body, created_at
    `
    return NextResponse.json({ comment: { ...rows[0], author_name: user.name || 'You' } }, { status: 201 })
  } catch (error) {
    console.error('Community comment create failed:', error)
    return NextResponse.json({ error: 'Could not add your comment.' }, { status: 500 })
  }
}
