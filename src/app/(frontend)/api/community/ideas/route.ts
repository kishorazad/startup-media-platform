import configPromise from '@payload-config'
import { checkCommunityRateLimit } from '@/utilities/communityRateLimit'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Community feed is not configured.' }, { status: 503 })
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    const viewerId = user ? Number(user.id) : 0
    const url = new URL(request.url)
    const requestedPage = Number(url.searchParams.get('page') || 1)
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(50, requestedPage) : 1
    const limit = 18
    const offset = (page - 1) * limit
    const requestedSort = url.searchParams.get('sort')
    const sort = requestedSort === 'popular' ? 'popular' : requestedSort === 'following' ? 'following' : 'recent'
    if (sort === 'following' && !viewerId) {
      return NextResponse.json({ error: 'Sign in to see ideas from followed topics.' }, { status: 401 })
    }
    const category = (url.searchParams.get('category') || '').trim().slice(0, 80)
    const sql = neon(process.env.POSTGRES_URL)

    let rows
    let totals
    if (sort === 'following') {
      rows = await sql`
        SELECT i.id::text AS id, i.title, i.body, i.category_slug, i.created_at,
          i.looking_for_team, i.skills_needed,
          COALESCE(tr.request_count, 0)::int AS team_requests,
          (i.author_id = ${viewerId}) AS is_mine,
          EXISTS(
            SELECT 1 FROM public.community_team_requests membership
            WHERE membership.idea_id = i.id AND membership.requester_id = ${viewerId} AND membership.status = 'accepted'
          ) AS is_member,
          COALESCE(u.name, 'Startup Media member') AS author_name,
          COALESCE(l.like_count, 0)::int AS likes,
          COALESCE(c.comment_count, 0)::int AS comments,
          COALESCE(v.view_count, 0)::int AS views,
          EXISTS(SELECT 1 FROM public.community_idea_likes mine WHERE mine.idea_id = i.id AND mine.user_id = ${viewerId}) AS liked_by_me
        FROM public.community_ideas i
        JOIN public.users u ON u.id = i.author_id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS like_count FROM public.community_idea_likes GROUP BY idea_id) l ON l.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS comment_count FROM public.community_comments WHERE status = 'published' GROUP BY idea_id) c ON c.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS view_count FROM public.community_idea_views GROUP BY idea_id) v ON v.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS request_count FROM public.community_team_requests WHERE status = 'pending' GROUP BY idea_id) tr ON tr.idea_id = i.id
        WHERE i.status = 'published'
          AND (${category} = '' OR i.category_slug = ${category})
          AND EXISTS (
            SELECT 1 FROM public.community_topic_preferences p
            WHERE p.user_id = ${viewerId} AND p.topic_slugs ? i.category_slug
          )
        ORDER BY i.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      totals = await sql`
        SELECT COUNT(*)::int AS total
        FROM public.community_ideas i
        WHERE i.status = 'published'
          AND (${category} = '' OR i.category_slug = ${category})
          AND EXISTS (
            SELECT 1 FROM public.community_topic_preferences p
            WHERE p.user_id = ${viewerId} AND p.topic_slugs ? i.category_slug
          )
      `
    } else if (sort === 'popular') {
      rows = await sql`
        SELECT i.id::text AS id, i.title, i.body, i.category_slug, i.created_at,
          i.looking_for_team, i.skills_needed,
          COALESCE(tr.request_count, 0)::int AS team_requests,
          (i.author_id = ${viewerId}) AS is_mine,
          EXISTS(
            SELECT 1 FROM public.community_team_requests membership
            WHERE membership.idea_id = i.id AND membership.requester_id = ${viewerId} AND membership.status = 'accepted'
          ) AS is_member,
          COALESCE(u.name, 'Startup Media member') AS author_name,
          COALESCE(l.like_count, 0)::int AS likes,
          COALESCE(c.comment_count, 0)::int AS comments,
          COALESCE(v.view_count, 0)::int AS views,
          EXISTS(SELECT 1 FROM public.community_idea_likes mine WHERE mine.idea_id = i.id AND mine.user_id = ${viewerId}) AS liked_by_me
        FROM public.community_ideas i
        JOIN public.users u ON u.id = i.author_id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS like_count FROM public.community_idea_likes GROUP BY idea_id) l ON l.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS comment_count FROM public.community_comments WHERE status = 'published' GROUP BY idea_id) c ON c.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS view_count FROM public.community_idea_views GROUP BY idea_id) v ON v.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS request_count FROM public.community_team_requests WHERE status = 'pending' GROUP BY idea_id) tr ON tr.idea_id = i.id
        WHERE i.status = 'published' AND (${category} = '' OR i.category_slug = ${category})
        ORDER BY (COALESCE(l.like_count, 0) * 3 + COALESCE(c.comment_count, 0) * 2 + COALESCE(v.view_count, 0)) DESC, i.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      totals = await sql`
        SELECT COUNT(*)::int AS total
        FROM public.community_ideas
        WHERE status = 'published' AND (${category} = '' OR category_slug = ${category})
      `
    } else {
      rows = await sql`
        SELECT i.id::text AS id, i.title, i.body, i.category_slug, i.created_at,
          i.looking_for_team, i.skills_needed,
          COALESCE(tr.request_count, 0)::int AS team_requests,
          (i.author_id = ${viewerId}) AS is_mine,
          EXISTS(
            SELECT 1 FROM public.community_team_requests membership
            WHERE membership.idea_id = i.id AND membership.requester_id = ${viewerId} AND membership.status = 'accepted'
          ) AS is_member,
          COALESCE(u.name, 'Startup Media member') AS author_name,
          COALESCE(l.like_count, 0)::int AS likes,
          COALESCE(c.comment_count, 0)::int AS comments,
          COALESCE(v.view_count, 0)::int AS views,
          EXISTS(SELECT 1 FROM public.community_idea_likes mine WHERE mine.idea_id = i.id AND mine.user_id = ${viewerId}) AS liked_by_me
        FROM public.community_ideas i
        JOIN public.users u ON u.id = i.author_id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS like_count FROM public.community_idea_likes GROUP BY idea_id) l ON l.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS comment_count FROM public.community_comments WHERE status = 'published' GROUP BY idea_id) c ON c.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS view_count FROM public.community_idea_views GROUP BY idea_id) v ON v.idea_id = i.id
        LEFT JOIN (SELECT idea_id, COUNT(*) AS request_count FROM public.community_team_requests WHERE status = 'pending' GROUP BY idea_id) tr ON tr.idea_id = i.id
        WHERE i.status = 'published' AND (${category} = '' OR i.category_slug = ${category})
        ORDER BY i.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      totals = await sql`
        SELECT COUNT(*)::int AS total
        FROM public.community_ideas
        WHERE status = 'published' AND (${category} = '' OR category_slug = ${category})
      `
    }

    const total = Number(totals[0]?.total || 0)
    return NextResponse.json({
      ideas: rows,
      page,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      signedIn: Boolean(user),
      sort,
    }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Community feed read failed:', error)
    return NextResponse.json({ error: 'Could not load community ideas.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Community feed is not configured.' }, { status: 503 })
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) return NextResponse.json({ error: 'Sign in to share a startup idea.' }, { status: 401 })

    let body: { title?: unknown; body?: unknown; category?: unknown; lookingForTeam?: unknown; skillsNeeded?: unknown }
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const ideaBody = typeof body.body === 'string' ? body.body.trim() : ''
    const category = typeof body.category === 'string' ? body.category.trim() : ''
    const lookingForTeam = body.lookingForTeam === true
    const skillsNeeded = Array.isArray(body.skillsNeeded)
      ? [...new Set(body.skillsNeeded.filter((skill): skill is string => typeof skill === 'string').map((skill) => skill.trim().slice(0, 40)).filter(Boolean))].slice(0, 8)
      : []

    if (title.length < 8 || title.length > 160) return NextResponse.json({ error: 'Title must be 8–160 characters.' }, { status: 400 })
    if (ideaBody.length < 30 || ideaBody.length > 3000) return NextResponse.json({ error: 'Describe your idea in 30–3,000 characters.' }, { status: 400 })
    if (!/^[a-z0-9-]{2,80}$/.test(category)) return NextResponse.json({ error: 'Choose a valid topic.' }, { status: 400 })

    const allowed = await checkCommunityRateLimit('user:' + user.id, 'idea', 3, 3600)
    if (!allowed) return NextResponse.json({ error: 'You have reached the idea-post limit. Try again later.' }, { status: 429 })

    const categoryResult = await payload.find({
      collection: 'categories', depth: 0, limit: 1, overrideAccess: false,
      where: { slug: { equals: category } },
    })
    if (!categoryResult.docs.length) return NextResponse.json({ error: 'Choose a topic from the list.' }, { status: 400 })

    const sql = neon(process.env.POSTGRES_URL)
    const rows = await sql`
      INSERT INTO public.community_ideas (author_id, title, body, category_slug, looking_for_team, skills_needed)
      VALUES (${Number(user.id)}, ${title}, ${ideaBody}, ${category}, ${lookingForTeam}, ${JSON.stringify(skillsNeeded)}::jsonb)
      RETURNING id::text AS id, title, body, category_slug, created_at
    `
    return NextResponse.json({ idea: rows[0] }, { status: 201 })
  } catch (error) {
    console.error('Community idea create failed:', error)
    return NextResponse.json({ error: 'Could not publish your idea.' }, { status: 500 })
  }
}
