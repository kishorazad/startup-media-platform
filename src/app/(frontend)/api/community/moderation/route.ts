import configPromise from '@payload-config'
import { canModerateCommunity } from '@/access/roles'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function getModerator(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  return canModerateCommunity(user) ? user : null
}

export async function GET(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Community moderation is not configured.' }, { status: 503 })
  try {
    const user = await getModerator(request)
    if (!user) return NextResponse.json({ error: 'You do not have permission to review community submissions.' }, { status: 403 })

    const params = new URL(request.url).searchParams
    const requested = params.get('status') || 'pending'
    const status = ['pending', 'approved', 'rejected', 'hidden', 'all'].includes(requested) ? requested : 'pending'
    const pageValue = Number(params.get('page') || 1)
    const page = Number.isInteger(pageValue) && pageValue > 0 ? Math.min(100, pageValue) : 1
    const limit = 25
    const offset = (page - 1) * limit
    const sql = neon(process.env.POSTGRES_URL)

    const rows = status === 'all'
      ? await sql`
          SELECT i.id::text AS id, i.title, i.body, i.category_slug, i.status,
            i.looking_for_team, i.skills_needed, i.created_at, i.reviewed_at, i.moderation_note,
            COALESCE(author.name, 'Community member') AS author_name, author.email AS author_email,
            COALESCE(reviewer.name, '') AS reviewer_name,
            (SELECT COUNT(*)::int FROM public.community_idea_likes l WHERE l.idea_id = i.id) AS likes,
            (SELECT COUNT(*)::int FROM public.community_comments c WHERE c.idea_id = i.id AND c.status = 'published') AS comments,
            (SELECT COUNT(*)::int FROM public.community_idea_views v WHERE v.idea_id = i.id) AS views
          FROM public.community_ideas i
          JOIN public.users author ON author.id = i.author_id
          LEFT JOIN public.users reviewer ON reviewer.id = i.reviewed_by
          ORDER BY CASE i.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, i.created_at DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      : await sql`
          SELECT i.id::text AS id, i.title, i.body, i.category_slug, i.status,
            i.looking_for_team, i.skills_needed, i.created_at, i.reviewed_at, i.moderation_note,
            COALESCE(author.name, 'Community member') AS author_name, author.email AS author_email,
            COALESCE(reviewer.name, '') AS reviewer_name,
            (SELECT COUNT(*)::int FROM public.community_idea_likes l WHERE l.idea_id = i.id) AS likes,
            (SELECT COUNT(*)::int FROM public.community_comments c WHERE c.idea_id = i.id AND c.status = 'published') AS comments,
            (SELECT COUNT(*)::int FROM public.community_idea_views v WHERE v.idea_id = i.id) AS views
          FROM public.community_ideas i
          JOIN public.users author ON author.id = i.author_id
          LEFT JOIN public.users reviewer ON reviewer.id = i.reviewed_by
          WHERE i.status = ${status}
          ORDER BY i.created_at DESC
          LIMIT ${limit} OFFSET ${offset}
        `
    const counts = await sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
        COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected,
        COUNT(*) FILTER (WHERE status = 'hidden')::int AS hidden
      FROM public.community_ideas
    `
    return NextResponse.json({ ideas: rows, counts: counts[0], page, hasMore: rows.length === limit, status }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Community moderation read failed:', error)
    return NextResponse.json({ error: 'Could not load community submissions.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Community moderation is not configured.' }, { status: 503 })
  try {
    const user = await getModerator(request)
    if (!user) return NextResponse.json({ error: 'You do not have permission to review community submissions.' }, { status: 403 })

    let body: { ideaId?: unknown; status?: unknown; note?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const ideaId = typeof body.ideaId === 'string' ? body.ideaId : String(body.ideaId || '')
    const nextStatus = ['approved', 'rejected', 'hidden'].includes(String(body.status)) ? String(body.status) : ''
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : ''
    if (!/^[1-9][0-9]{0,17}$/.test(ideaId) || !nextStatus) {
      return NextResponse.json({ error: 'Choose a valid idea and moderation decision.' }, { status: 400 })
    }
    if (nextStatus === 'rejected' && note.length < 5) {
      return NextResponse.json({ error: 'Add a short reason when rejecting an idea.' }, { status: 400 })
    }

    const sql = neon(process.env.POSTGRES_URL)
    const previous = await sql`SELECT status FROM public.community_ideas WHERE id = ${ideaId} LIMIT 1`
    if (!previous.length) return NextResponse.json({ error: 'Community idea not found.' }, { status: 404 })
    const previousStatus = String(previous[0].status)

    await sql.transaction([
      sql`
        UPDATE public.community_ideas
        SET status = ${nextStatus},
            reviewed_by = ${Number(user.id)},
            reviewed_at = now(),
            moderation_note = ${note || null},
            updated_at = now()
        WHERE id = ${ideaId}
      `,
      sql`
        INSERT INTO public.community_idea_moderation_events
          (idea_id, actor_id, previous_status, new_status, note)
        VALUES
          (${ideaId}, ${Number(user.id)}, ${previousStatus}, ${nextStatus}, ${note || null})
      `,
    ])
    return NextResponse.json({ success: true, ideaId, status: nextStatus, reviewedBy: user.name || user.email })
  } catch (error) {
    console.error('Community moderation update failed:', error)
    return NextResponse.json({ error: 'Could not update this submission.' }, { status: 500 })
  }
}
