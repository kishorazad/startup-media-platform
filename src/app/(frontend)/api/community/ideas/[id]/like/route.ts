import configPromise from '@payload-config'
import { checkCommunityRateLimit } from '@/utilities/communityRateLimit'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!/^[1-9][0-9]{0,17}$/.test(id) || !process.env.POSTGRES_URL) {
    return NextResponse.json({ error: 'Invalid idea.' }, { status: 400 })
  }
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to like an idea.' }, { status: 401 })

    const allowed = await checkCommunityRateLimit('user:' + user.id, 'like', 80, 3600)
    if (!allowed) return NextResponse.json({ error: 'Too many reactions. Try again later.' }, { status: 429 })

    const sql = neon(process.env.POSTGRES_URL)
    const idea = await sql`SELECT id FROM public.community_ideas WHERE id = ${id} AND status = 'published' LIMIT 1`
    if (!idea.length) return NextResponse.json({ error: 'Idea not found.' }, { status: 404 })

    const inserted = await sql`
      INSERT INTO public.community_idea_likes (idea_id, user_id)
      VALUES (${id}, ${Number(user.id)})
      ON CONFLICT (idea_id, user_id) DO NOTHING
      RETURNING id
    `
    const liked = inserted.length > 0
    if (!liked) {
      await sql`DELETE FROM public.community_idea_likes WHERE idea_id = ${id} AND user_id = ${Number(user.id)}`
    }
    const totals = await sql`SELECT COUNT(*)::int AS likes FROM public.community_idea_likes WHERE idea_id = ${id}`
    return NextResponse.json({ liked, likes: Number(totals[0]?.likes || 0) })
  } catch (error) {
    console.error('Community like failed:', error)
    return NextResponse.json({ error: 'Could not update your reaction.' }, { status: 500 })
  }
}
