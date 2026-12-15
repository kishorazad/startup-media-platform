import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

const SITEMAP_URL_LIMIT = 50_000
const PAGE_SIZE = 1_000

const getPostsSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL =
      process.env.NEXT_PUBLIC_SERVER_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      'https://example.com'

    const docs: Array<{ slug?: string | null; updatedAt?: string | null }> = []
    let page = 1

    // Keep each database request bounded while traversing the full published
    // collection. A sitemap file must not contain more than 50,000 URLs.
    while (docs.length < SITEMAP_URL_LIMIT) {
      const results: {
        docs: Array<{ slug?: string | null; updatedAt?: string | null }>
        hasNextPage: boolean
      } = await payload.find({
        collection: 'posts',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: Math.min(PAGE_SIZE, SITEMAP_URL_LIMIT - docs.length),
        page,
        where: {
          _status: {
            equals: 'published',
          },
        },
        select: {
          slug: true,
          updatedAt: true,
        },
      })

      docs.push(...results.docs)

      if (!results.hasNextPage || results.docs.length === 0) {
        break
      }

      page += 1
    }

    const dateFallback = new Date().toISOString()

    return docs
      .filter((post) => Boolean(post?.slug))
      .map((post) => ({
        loc: `${SITE_URL}/posts/${post.slug}`,
        lastmod: post.updatedAt || dateFallback,
      }))
  },
  ['posts-sitemap'],
  {
    tags: ['posts-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getPostsSitemap()

  return getServerSideSitemap(sitemap)
}
