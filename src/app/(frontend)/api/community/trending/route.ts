import configPromise from '@payload-config'
import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (!process.env.POSTGRES_URL) return NextResponse.json({ topics: [] })
  try {
    const sql = neon(process.env.POSTGRES_URL)
    const rows = await sql`
      WITH activity AS (
        SELECT i.id, i.category_slug, i.author_id,
          (SELECT COUNT(*) FROM public.community_idea_likes l WHERE l.idea_id = i.id) AS likes,
          (SELECT COUNT(*) FROM public.community_comments c WHERE c.idea_id = i.id AND c.status = 'published') AS comments,
          (SELECT COUNT(*) FROM public.community_idea_views v WHERE v.idea_id = i.id AND v.viewed_on >= CURRENT_DATE - 30) AS views
        FROM public.community_ideas i
        WHERE i.status = 'published' AND i.created_at >= now() - interval '30 days'
      )
      SELECT category_slug,
        COUNT(*)::int AS ideas,
        COUNT(DISTINCT author_id)::int AS builders,
        COALESCE(SUM(likes), 0)::int AS likes,
        COALESCE(SUM(comments), 0)::int AS comments,
        COALESCE(SUM(views), 0)::int AS views
      FROM activity
      GROUP BY category_slug
      ORDER BY (COUNT(*) + COALESCE(SUM(likes), 0) * 3 + COALESCE(SUM(comments), 0) * 2 + COALESCE(SUM(views), 0)) DESC
      LIMIT 8
    `
    const payload = await getPayload({ config: configPromise })
    const slugs = rows.map((row) => String(row.category_slug))
    const categories = await payload.find({
      collection: 'categories',
      depth: 0,
      limit: 30,
      overrideAccess: false,
      where: { slug: { in: slugs } },
    })
    const names = new Map(categories.docs.map((category) => [category.slug, category.title]))
    return NextResponse.json({
      topics: rows.map((row) => ({
        slug: row.category_slug,
        title: names.get(String(row.category_slug)) || row.category_slug,
        ideas: Number(row.ideas || 0),
        builders: Number(row.builders || 0),
        likes: Number(row.likes || 0),
        comments: Number(row.comments || 0),
        views: Number(row.views || 0),
      })),
    }, { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } })
  } catch (error) {
    console.error('Community hot topics failed:', error)
    return NextResponse.json({ error: 'Could not load hot topics.' }, { status: 500 })
  }
}
