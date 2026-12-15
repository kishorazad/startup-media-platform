import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

const SITEMAP_URL_LIMIT = 49_998
const PAGE_SIZE = 1_000

const getPagesSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL =
      process.env.NEXT_PUBLIC_SERVER_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      'https://example.com'

    const docs: Array<{ slug?: string | null; updatedAt?: string | null }> = []
    let page = 1

    // Reserve two entries for the search and posts landing pages, and keep
    // database reads bounded while traversing the published pages collection.
    while (docs.length < SITEMAP_URL_LIMIT) {
      const results: {
        docs: Array<{ slug?: string | null; updatedAt?: string | null }>
        hasNextPage: boolean
      } = await payload.find({
        collection: 'pages',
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
    const defaultSitemap = [
      {
        loc: `${SITE_URL}/search`,
        lastmod: dateFallback,
      },
      {
        loc: `${SITE_URL}/posts`,
        lastmod: dateFallback,
      },
    ]

    const sitemap = docs
      .filter((page) => Boolean(page?.slug))
      .map((page) => ({
        loc: page.slug === 'home' ? `${SITE_URL}/` : `${SITE_URL}/${page.slug}`,
        lastmod: page.updatedAt || dateFallback,
      }))

    return [...defaultSitemap, ...sitemap]
  },
  ['pages-sitemap'],
  {
    tags: ['pages-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getPagesSitemap()

  return getServerSideSitemap(sitemap)
}
