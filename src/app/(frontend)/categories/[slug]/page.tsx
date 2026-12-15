import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { Pagination } from '@/components/Pagination'
import { isOptimizedImageSource } from '@/utilities/isOptimizedImage'
import { ThreeDStoryRail } from '@/components/ThreeDStoryRail'

import type { Category, Post } from '@/payload-types'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ lang?: string; page?: string }>
}

const hindiTitles: Record<string, string> = {
  startups: 'स्टार्टअप',
  funding: 'फंडिंग',
  technology: 'टेक्नोलॉजी',
  business: 'बिज़नेस',
  leadership: 'लीडरशिप',
  'founder-stories': 'संस्थापकों की कहानियाँ',
  'artificial-intelligence': 'आर्टिफिशियल इंटेलिजेंस',
  fintech: 'फिनटेक',
  saas: 'सास',
  healthtech: 'हेल्थटेक',
  'climate-tech': 'क्लाइमेट टेक',
  ecommerce: 'ई-कॉमर्स',
  marketing: 'मार्केटिंग',
  'policy-regulation': 'नीति और नियमन',
  'social-impact': 'सामाजिक प्रभाव',
  'women-in-business': 'महिलाएँ और कारोबार',
  'startup-ecosystem': 'स्टार्टअप इकोसिस्टम',
  founder: 'संस्थापक',
}

function imageFor(post: Post) {
  const hero = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  const meta = typeof post.meta?.image === 'object' && post.meta.image ? post.meta.image : null
  const media = hero || meta
  return media?.sizes?.large?.url || media?.url || media?.sizes?.medium?.url || null
}

function authorsFor(post: Post) {
  const authors = post.populatedAuthors?.map((author) => author.name).filter(Boolean) || []
  return authors.length ? authors.join(', ') : 'Startup Media Desk'
}

function formatDate(date: string | null | undefined, locale: 'en' | 'hi') {
  if (!date) return locale === 'hi' ? 'हाल ही में' : 'Recently'
  return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

function StoryCard({ post, locale }: { post: Post; locale: 'en' | 'hi' }) {
  const image = imageFor(post)
  return (
    <article className="group">
      <Link href={`/posts/${post.slug}?lang=${locale}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
          {image ? (
            <Image
              src={image}
              alt={post.title}
              fill
              unoptimized={!isOptimizedImageSource(image)}
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-800 text-3xl font-black text-white">
              SM
            </div>
          )}
        </div>
        <p className="mt-3 text-[11px] font-semibold text-slate-500">
          {authorsFor(post)} <span className="px-1">·</span>
          {formatDate(post.publishedAt || post.createdAt, locale)}
        </p>
        <h2 className="mt-2 text-xl font-extrabold leading-snug tracking-tight text-slate-950 transition group-hover:text-emerald-800">
          {post.title}
        </h2>
        {post.meta?.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{post.meta.description}</p>
        ) : null}
      </Link>
    </article>
  )
}

export default async function CategoryDetailPage({ params, searchParams }: Props) {
  const [{ slug }, { lang, page: pageParam }] = await Promise.all([params, searchParams])
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const page = pageParam ? Number(pageParam) : 1
  if (!Number.isInteger(page) || page < 1) notFound()
  const payload = await getPayload({ config: configPromise })

  const categoryResult = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 1,
    overrideAccess: false,
    where: { slug: { equals: slug } },
  })

  const category = categoryResult.docs[0] as Category | undefined
  if (!category) notFound()

  const postsResult = await payload.find({
    collection: 'posts',
    depth: 2,
    draft: false,
    fallbackLocale: 'en',
    locale,
    limit: 12,
    page,
    overrideAccess: false,
    sort: '-publishedAt',
    where: { categories: { contains: category.id } },
  })

  if (page > postsResult.totalPages && postsResult.totalPages > 0) notFound()
  const posts = postsResult.docs as Post[]
  const featured = posts[0]
  const rest = posts.slice(1)
  const title = locale === 'hi' ? hindiTitles[slug] || category.title : category.title

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <section className="border-b border-slate-200 bg-[#f5f7f5]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">
            <Link href="/categories" className="hover:text-slate-950">
              {locale === 'hi' ? 'सभी विषय' : 'All topics'}
            </Link>
            <span className="px-2 text-slate-400">/</span>
            <span>{title}</span>
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-[-0.05em] sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
            {locale === 'hi'
              ? 'इस विषय पर नवीनतम रिपोर्ट, विश्लेषण और संस्थापकों की कहानियाँ।'
              : `The latest reporting, analysis and founder stories from across ${category.title.toLowerCase()}.`}
          </p>
          <p className="mt-5 text-xs font-semibold text-slate-500">
            {postsResult.totalDocs} {locale === 'hi' ? 'प्रकाशित कहानियाँ' : 'published stories'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {featured ? (
          <>
            <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-xs font-black uppercase tracking-[0.2em]">
                {locale === 'hi' ? 'मुख्य कहानी' : 'Top story'}
              </h2>
              <span className="text-[10px] font-bold tracking-[0.16em] text-slate-400">STARTUP MEDIA</span>
            </div>
            <div className="grid gap-8 lg:grid-cols-[1.6fr_0.9fr]">
              <StoryCard post={featured} locale={locale} />
              <aside className="border-t border-slate-200 pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                <h2 className="mb-4 text-xs font-black uppercase tracking-[0.2em]">
                  {locale === 'hi' ? 'और खबरें' : 'More in this topic'}
                </h2>
                {rest.slice(0, 4).length ? (
                  <div className="divide-y divide-slate-200">
                    {rest.slice(0, 4).map((post) => (
                      <article key={post.id} className="py-4 first:pt-0">
                        <Link href={`/posts/${post.slug}?lang=${locale}`} className="text-base font-bold leading-snug hover:text-emerald-800">
                          {post.title}
                        </Link>
                        <p className="mt-2 text-xs text-slate-500">{authorsFor(post)}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    {locale === 'hi' ? 'अभी और कहानियाँ नहीं हैं।' : 'More stories will appear here as they are published.'}
                  </p>
                )}
              </aside>
            </div>
            {rest.length > 4 ? (
              <div className="mt-12">
                <h2 className="mb-6 border-b border-slate-200 pb-3 text-xs font-black uppercase tracking-[0.2em]">
                  {locale === 'hi' ? 'ताज़ा कहानियाँ' : 'Latest stories'}
                </h2>
                <ThreeDStoryRail
                  label={locale === 'hi' ? 'ताज़ा कहानियाँ' : 'Latest stories'}
                  locale={locale}
                  items={rest.map((post) => ({
                    id: String(post.id),
                    href: '/posts/' + post.slug + '?lang=' + locale,
                    title: post.title,
                    description: post.meta?.description,
                    imageUrl: imageFor(post),
                    imageAlt: post.title,
                    category: (post.categories || []).flatMap((item) => typeof item === 'object' && item ? [item.title] : [])[0],
                    meta: authorsFor(post),
                  }))}
                />
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <p className="text-xl font-bold">{locale === 'hi' ? 'इस कैटेगरी में अभी कोई लेख प्रकाशित नहीं है।' : 'No stories published in this category yet.'}</p>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
              {locale === 'hi'
                ? 'एडिटोरियल टीम जल्द ही यहाँ नई कहानियाँ जोड़ेगी।'
                : 'The editorial team can publish the first story from the admin dashboard.'}
            </p>
            <Link href="/admin" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
              {locale === 'hi' ? 'एडमिन डैशबोर्ड' : 'Open editorial dashboard'}
            </Link>
          </div>
        )}
        {postsResult.totalPages > 1 ? (
          <Pagination
            className="mt-10"
            page={postsResult.page || page}
            totalPages={postsResult.totalPages}
            basePath={`/categories/${slug}`}
            locale={locale}
          />
        ) : null}
      </section>
    </main>
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `${slug.replace(/-/g, ' ')} | Startup Media`,
    description: `Startup Media coverage and analysis on ${slug.replace(/-/g, ' ')}.`,
  }
}
