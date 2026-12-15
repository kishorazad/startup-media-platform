import configPromise from '@payload-config'
import { canModerateCommunity } from '@/access/roles'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ error: 'Community analytics are not configured.' }, { status: 503 })
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: request.headers })
    if (!canModerateCommunity(user)) {
      return NextResponse.json({ error: 'You do not have permission to view audience analytics.' }, { status: 403 })
    }

    const sql = neon(process.env.POSTGRES_URL)
    const [summary, topics, readers, ideas] = await Promise.all([
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM public.users WHERE role = 'reader') AS registered_readers,
          (SELECT COUNT(*)::int FROM public.users WHERE role = 'reader' AND created_at >= now() - interval '30 days') AS new_readers_30d,
          (SELECT COUNT(DISTINCT viewer_id)::int FROM public.post_views WHERE viewed_on >= CURRENT_DATE - 30 AND viewer_id IS NOT NULL) AS readers_of_news_30d,
          (SELECT COUNT(*)::int FROM public.post_views WHERE viewed_on >= CURRENT_DATE - 30) AS news_views_30d,
          (SELECT COUNT(*)::int FROM public.community_idea_views WHERE viewed_on >= CURRENT_DATE - 30) AS idea_views_30d,
          (SELECT COUNT(DISTINCT visitor_hash)::int FROM public.post_views WHERE viewed_on >= CURRENT_DATE - 30) AS unique_news_visitors_30d,
          (SELECT COUNT(*)::int FROM public.community_ideas WHERE status = 'pending') AS ideas_pending,
          (SELECT COUNT(*)::int FROM public.community_ideas WHERE status = 'approved') AS ideas_approved,
          (SELECT COUNT(*)::int FROM public.community_ideas WHERE status = 'rejected') AS ideas_rejected,
          (SELECT COUNT(*)::int FROM public.community_idea_likes) AS idea_likes,
          (SELECT COUNT(*)::int FROM public.community_comments WHERE status = 'published') AS idea_comments
      `,
      sql`
        SELECT topic.value AS slug, COUNT(*)::int AS followers
        FROM public.community_topic_preferences p
        CROSS JOIN LATERAL jsonb_array_elements_text(p.topic_slugs) AS topic(value)
        GROUP BY topic.value
        ORDER BY followers DESC, topic.value ASC
        LIMIT 15
      `,
      sql`
        SELECT
          u.id::text AS id,
          COALESCE(u.name, 'Community reader') AS name,
          u.email,
          u.created_at,
          COALESCE(p.topic_slugs, '[]'::jsonb) AS interests,
          (SELECT COUNT(*)::int FROM public.post_views pv WHERE pv.viewer_id = u.id) AS news_views,
          (SELECT COUNT(*)::int FROM public.community_idea_views iv WHERE iv.viewer_id = u.id) AS idea_views,
          (SELECT COUNT(*)::int FROM public.community_ideas ci WHERE ci.author_id = u.id) AS ideas_shared,
          (SELECT COUNT(*)::int FROM public.community_comments cc WHERE cc.author_id = u.id AND cc.status = 'published') AS comments
        FROM public.users u
        LEFT JOIN public.community_topic_preferences p ON p.user_id = u.id
        WHERE u.role = 'reader'
        ORDER BY u.created_at DESC
        LIMIT 100
      `,
      sql`
        SELECT
          i.id::text AS id,
          i.title,
          i.category_slug,
          i.status,
          COALESCE(u.name, 'Community member') AS author_name,
          (SELECT COUNT(*)::int FROM public.community_idea_views v WHERE v.idea_id = i.id) AS views,
          (SELECT COUNT(*)::int FROM public.community_idea_likes l WHERE l.idea_id = i.id) AS likes,
          (SELECT COUNT(*)::int FROM public.community_comments c WHERE c.idea_id = i.id AND c.status = 'published') AS comments
        FROM public.community_ideas i
        JOIN public.users u ON u.id = i.author_id
        ORDER BY views DESC, i.created_at DESC
        LIMIT 10
      `,
    ])

    return NextResponse.json({
      summary: summary[0],
      topics,
      readers,
      topIdeas: ideas,
      anonymousViewsNote: 'Anonymous visitors are counted in aggregates only. Names and emails appear only for signed-in reader accounts.',
    }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Community audience analytics failed:', error)
    return NextResponse.json({ error: 'Could not load audience analytics.' }, { status: 500 })
  }
}
