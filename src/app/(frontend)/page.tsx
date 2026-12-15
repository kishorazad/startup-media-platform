import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { unstable_cache } from 'next/cache'
import { neon } from '@neondatabase/serverless'
import { isOptimizedImageSource } from '@/utilities/isOptimizedImage'
import { NewsletterSignup } from '@/components/NewsletterSignup'
import { BreakingNewsTicker } from '@/components/BreakingNewsTicker'
import { WeatherPanel } from '@/components/WeatherPanel'
import { ThreeDStoryRail } from '@/components/ThreeDStoryRail'

import type { Category, Post, Video } from '@/payload-types'

type HomeProps = { searchParams: Promise<{ lang?: string }> }

const copy = {
  en: {
    eyebrow: 'The stories shaping tomorrow',
    heading: 'Ideas, ambition and the people building what comes next.',
    featured: 'Editor’s picks',
    latest: 'The latest stories',
    viewAll: 'View all stories',
    noStories: 'Your newsroom is ready. Publish the first story from the editorial dashboard.',
    admin: 'Open editorial dashboard',
    trending: 'Explore the conversation',
    videoHeading: 'Watch, listen and learn',
    videoIntro: 'Founder interviews, technology explainers and event coverage.',
    partners: 'News and video partners',
    topics: 'Explore every topic',
    mostRead: 'Most read this month',
    viewCount: 'reader views in the last 30 days',
  },
  hi: {
    eyebrow: 'कल को आकार देने वाली कहानियाँ',
    heading: 'विचार, महत्वाकांक्षा और भविष्य बनाने वाले लोग।',
    featured: 'संपादक की पसंद',
    latest: 'ताज़ा कहानियाँ',
    viewAll: 'सभी कहानियाँ देखें',
    noStories: 'आपका न्यूज़रूम तैयार है। एडिटोरियल डैशबोर्ड से पहली कहानी प्रकाशित करें।',
    admin: 'एडिटोरियल डैशबोर्ड खोलें',
    trending: 'चर्चित विषय',
    videoHeading: 'वीडियो, बातचीत और विचार',
    videoIntro: 'संस्थापक इंटरव्यू, टेक्नोलॉजी एक्सप्लेनर और इवेंट कवरेज।',
    partners: 'हमारे न्यूज़ और वीडियो स्रोत',
    topics: 'सभी विषय देखें',
    mostRead: 'इस महीने सबसे ज़्यादा पढ़ी गई खबरें',
    viewCount: 'पिछले 30 दिनों में पाठक दृश्य',
  },
} as const

const shelfDefinitions = [
  { slug: 'startups', en: 'Startup stories', hi: 'स्टार्टअप कहानियाँ', kicker: 'STARTUPS' },
  { slug: 'funding', en: 'Funding & investment', hi: 'फंडिंग और निवेश', kicker: 'FUNDING' },
  { slug: 'technology', en: 'Technology & AI', hi: 'टेक्नोलॉजी और एआई', kicker: 'TECHNOLOGY' },
  { slug: 'business', en: 'Business & leadership', hi: 'बिज़नेस और लीडरशिप', kicker: 'BUSINESS' },
  { slug: 'founder-stories', en: 'Founder voices', hi: 'संस्थापकों की आवाज़', kicker: 'PEOPLE' },
  { slug: 'climate-tech', en: 'Climate & impact', hi: 'क्लाइमेट और प्रभाव', kicker: 'IMPACT' },
]

function getPostImage(post: Post): { url: string; alt: string } | null {
  const hero = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  const meta = typeof post.meta?.image === 'object' && post.meta.image ? post.meta.image : null
  const media = hero || meta
  if (!media) return null
  const url = media.sizes?.large?.url || media.url || media.sizes?.medium?.url
  if (!url) return null
  return { url, alt: media.alt || post.title }
}

function getCategory(post: Post): string {
  const first = post.categories?.find((item) => typeof item === 'object') as Category | undefined
  return first?.title || 'Startup'
}

function getAuthors(post: Post): string {
  const names = post.populatedAuthors?.map((author) => author.name).filter(Boolean) || []
  return names.length ? names.join(', ') : 'Startup Media Desk'
}

function dateLabel(date: string | null | undefined, locale: 'en' | 'hi'): string {
  if (!date) return locale === 'hi' ? 'हाल ही में' : 'Recently'
  return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date(date))
}

function StoryImage({ post, priority = false }: { post: Post; priority?: boolean }) {
  const image = getPostImage(post)
  if (!image) {
    return <div className="flex h-full min-h-48 items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-800 to-slate-950 text-4xl font-black text-white">SM</div>
  }
  return (
    <Image src={image.url} alt={image.alt} fill priority={priority}
      unoptimized={!isOptimizedImageSource(image.url)}
      sizes={priority ? '(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px'}
      className="object-cover transition duration-500 group-hover:scale-[1.03]" />
  )
}

function StoryMeta({ post, locale }: { post: Post; locale: 'en' | 'hi' }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500">
      <span className="font-bold uppercase tracking-[0.12em] text-emerald-700">{getCategory(post)}</span>
      <span aria-hidden="true">•</span><span>{getAuthors(post)}</span>
      <span aria-hidden="true">•</span>
      <time dateTime={post.publishedAt || post.createdAt}>{dateLabel(post.publishedAt || post.createdAt, locale)}</time>
    </div>
  )
}

function StoryCard({ post, locale }: { post: Post; locale: 'en' | 'hi' }) {
  return (
    <article className="group min-w-0">
      <Link href={`/posts/${post.slug}?lang=${locale}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100"><StoryImage post={post} /></div>
        <StoryMeta post={post} locale={locale} />
        <h3 className="mt-2 text-lg font-extrabold leading-snug tracking-tight text-slate-950 transition group-hover:text-emerald-800">{post.title}</h3>
        {post.meta?.description ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{post.meta.description}</p> : null}
      </Link>
    </article>
  )
}

function VideoCard({ video }: { video: Video }) {
  const thumbnail = video.thumbnailUrl || (video.provider === 'youtube' && video.videoId
    ? `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`
    : null)
  return (
    <Link href={`/videos/${video.slug}`} className="group">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-800">
        {thumbnail ? <Image src={thumbnail} alt={video.title} fill unoptimized={!isOptimizedImageSource(thumbnail)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px" className="object-cover transition duration-500 group-hover:scale-[1.03]" /> : (
          <div className="flex h-full items-center justify-center text-xs font-bold text-emerald-100">STARTUP MEDIA VIDEO</div>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold uppercase text-white">{video.videoType}</span>
      </div>
      <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-emerald-300">{video.channelName || 'Startup Media'}</p>
      <h3 className="mt-1 text-lg font-extrabold leading-snug text-white group-hover:text-emerald-300">{video.title}</h3>
    </Link>
  )
}


const getHomepageData = unstable_cache(
  async (locale: 'en' | 'hi') => {
    const payload = await getPayload({ config: configPromise })
    const [postsResult, categoriesResult, videosResult, partnerResult] = await Promise.all([
      payload.find({
        collection: 'posts', depth: 1, draft: false, fallbackLocale: 'en',
        limit: 24, locale, overrideAccess: false, sort: '-publishedAt',
      }),
      payload.find({ collection: 'categories', depth: 0, limit: 30, overrideAccess: false, sort: 'title' }),
      payload.find({
        collection: 'videos', depth: 1, draft: false, fallbackLocale: 'en', locale, limit: 4, overrideAccess: false,
        sort: '-publishedAt', where: { _status: { equals: 'published' } },
      }),
      payload.find({
        collection: 'news-sources', depth: 0, limit: 6, overrideAccess: true,
        where: { active: { equals: true }, showOnHomepage: { equals: true } },
      }),
    ])
    let mostRead: Array<{ post: Post; views: number }> = []
    if (process.env.POSTGRES_URL) {
      try {
        const sql = neon(process.env.POSTGRES_URL)
        const rankings = await sql`
          SELECT post_id, COUNT(*)::int AS views
          FROM public.post_views
          WHERE viewed_on >= CURRENT_DATE - INTERVAL '30 days'
          GROUP BY post_id
          ORDER BY views DESC, MAX(created_at) DESC
          LIMIT 5
        `
        const ids = rankings.map((row) => Number(row.post_id)).filter(Number.isInteger)
        if (ids.length) {
          const popularResult = await payload.find({
            collection: 'posts',
            depth: 1,
            draft: false,
            fallbackLocale: 'en',
            locale,
            limit: ids.length,
            overrideAccess: false,
            where: { id: { in: ids } },
          })
          const byId = new Map((popularResult.docs as Post[]).map((post) => [Number(post.id), post]))
          mostRead = rankings.flatMap((row) => {
            const post = byId.get(Number(row.post_id))
            return post ? [{ post, views: Number(row.views) }] : []
          })
        }
      } catch (error) {
        console.error('Most-read homepage query failed:', error)
      }
    }

    return {
      posts: postsResult.docs as Post[],
      categories: categoriesResult.docs as Category[],
      videos: videosResult.docs as Video[],
      partners: partnerResult.docs as Array<{ id: number; name: string; homepageUrl?: string | null }>,
      mostRead,
    }
  },
  ['startup-media-home-v4'],
  { revalidate: 60, tags: ['homepage-content'] },
)

export default async function HomePage({ searchParams }: HomeProps) {
  const { lang } = await searchParams
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const labels = copy[locale]
  const { posts, categories, videos, partners, mostRead } = await getHomepageData(locale)
  const featured = posts[0]
  const sideStories = posts.slice(1, 4)
  const latestStories = posts.slice(4, 10)
  const shelves = shelfDefinitions.map((shelf) => ({
    ...shelf,
    posts: posts.filter((post) => (post.categories || []).some((item) =>
      typeof item === 'object' && item !== null && item.slug === shelf.slug,
    )).slice(0, 3),
  })).filter((shelf) => shelf.posts.length > 0)

  const jsonLD = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: 'Startup Media',
    url: process.env.NEXT_PUBLIC_SERVER_URL,
    knowsLanguage: ['en', 'hi'],
    publishingPrinciples: `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/editorial-policy`,
  }

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLD).replace(/</g, '\\u003c') }} />
      <section className="relative isolate min-h-[390px] overflow-hidden bg-[#10251e] text-white sm:min-h-[450px]">
        <Image src="https://images.unsplash.com/photo-1572021335469-31706a17aaef?auto=format&fit=crop&w=1600&q=75" alt="Indian startup founders collaborating in a modern workspace" fill priority quality={75} sizes="100vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071b14]/70 via-[#0b241b]/50 to-[#0b241b]/90" />
        <div className="relative mx-auto flex min-h-[390px] max-w-7xl items-end px-4 pb-12 pt-28 sm:min-h-[450px] sm:px-6 lg:min-h-[470px] lg:px-8 lg:pb-16">
          <div className="max-w-3xl">
            <p className="text-[11px] font-black uppercase tracking-[0.24em] text-emerald-300">{labels.eyebrow}</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[1.04] tracking-[-0.05em] text-white sm:text-5xl lg:text-6xl">{labels.heading}</h1>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link href="/posts" className="inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-black text-emerald-950 transition hover:bg-white">{labels.viewAll} →</Link>
              <Link href="/videos" className="text-sm font-bold text-white/90 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-200">{labels.videoHeading}</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)] lg:px-8">
          <BreakingNewsTicker posts={posts.slice(0, 8)} locale={locale} />
          <WeatherPanel locale={locale} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {categories.length > 0 ? (
          <nav aria-label="Topics" className="mb-9 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link key={category.id} href={`/categories/${category.slug}?lang=${locale}`} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-800">{category.title}</Link>
            ))}
            <Link href="/categories" className="rounded-full border border-emerald-800 px-4 py-2 text-xs font-bold text-emerald-800">{labels.topics} →</Link>
          </nav>
        ) : null}

        {featured ? (
          <>
            <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-950">{labels.featured}</h2>
              <span className="text-[11px] font-semibold text-slate-400">STARTUP MEDIA / EDITORIAL</span>
            </div>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
              <article className="group">
                <Link href={`/posts/${featured.slug}?lang=${locale}`} className="block">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100"><StoryImage post={featured} priority /></div>
                  <StoryMeta post={featured} locale={locale} />
                  <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight tracking-[-0.04em] text-slate-950 transition group-hover:text-emerald-800 sm:text-4xl">{featured.title}</h2>
                  {featured.meta?.description ? <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">{featured.meta.description}</p> : null}
                </Link>
              </article>
              <aside aria-label={labels.trending} className="border-t border-slate-200 lg:border-l lg:border-t-0 lg:pl-7">
                <h2 className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-slate-950">{labels.trending}</h2>
                {sideStories.length ? (
                  <div className="divide-y divide-slate-200">
                    {sideStories.map((post, index) => (
                      <article key={post.id} className="py-5">
                        <Link href={`/posts/${post.slug}?lang=${locale}`} className="group">
                          <p className="text-[11px] font-black uppercase tracking-[0.15em] text-emerald-700">0{index + 1} / {getCategory(post)}</p>
                          <h3 className="mt-2 text-xl font-extrabold leading-snug tracking-tight text-slate-950 group-hover:text-emerald-800">{post.title}</h3>
                          <p className="mt-2 text-xs text-slate-500">{dateLabel(post.publishedAt || post.createdAt, locale)}</p>
                        </Link>
                      </article>
                    ))}
                  </div>
                ) : <p className="py-6 text-sm text-slate-500">{labels.noStories}</p>}
              </aside>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <p className="mx-auto max-w-xl text-lg font-semibold text-slate-700">{labels.noStories}</p>
            <Link href="/admin" className="mt-5 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">{labels.admin}</Link>
          </div>
        )}
      </section>

      {latestStories.length > 0 ? (
        <section id="latest" className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-7 flex items-end justify-between">
              <div><p className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-800">{labels.eyebrow}</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{labels.latest}</h2></div>
              <Link href="/posts" className="text-sm font-bold text-emerald-800 hover:text-slate-950">{labels.viewAll} →</Link>
            </div>
            <ThreeDStoryRail
              label={labels.latest}
              locale={locale}
              items={latestStories.map((post) => ({
                id: String(post.id),
                href: '/posts/' + post.slug + '?lang=' + locale,
                title: post.title,
                description: post.meta?.description,
                imageUrl: getPostImage(post)?.url,
                imageAlt: getPostImage(post)?.alt,
                category: getCategory(post),
                meta: getAuthors(post),
              }))}
            />
          </div>
        </section>
      ) : null}


      {mostRead.length > 0 ? (
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-7 flex items-end justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">READER PICKS / 30 DAYS</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{labels.mostRead}</h2>
              </div>
              <Link href="/posts" className="text-xs font-bold text-emerald-800 hover:text-slate-950">{labels.viewAll} →</Link>
            </div>
            <ThreeDStoryRail
              label={labels.mostRead}
              locale={locale}
              items={mostRead.slice(0, 5).map(({ post, views }, index) => ({
                id: String(post.id),
                href: '/posts/' + post.slug + '?lang=' + locale,
                title: post.title,
                description: post.meta?.description,
                imageUrl: getPostImage(post)?.url,
                imageAlt: getPostImage(post)?.alt,
                category: getCategory(post),
                meta: String(index + 1).padStart(2, '0') + ' / ' + views.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN') + ' ' + labels.viewCount,
              }))}
            />
          </div>
        </section>
      ) : null}

      {shelves.map((shelf) => (
        <section key={shelf.slug} className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between border-b border-slate-200 pb-3">
              <div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">{shelf.kicker} / STARTUP MEDIA</p><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{locale === 'hi' ? shelf.hi : shelf.en}</h2></div>
              <Link href={`/categories/${shelf.slug}?lang=${locale}`} className="text-xs font-bold text-emerald-800 hover:text-slate-950">{labels.viewAll} →</Link>
            </div>
            <ThreeDStoryRail
              label={locale === 'hi' ? shelf.hi : shelf.en}
              locale={locale}
              items={shelf.posts.map((post) => ({
                id: String(post.id),
                href: '/posts/' + post.slug + '?lang=' + locale,
                title: post.title,
                description: post.meta?.description,
                imageUrl: getPostImage(post)?.url,
                imageAlt: getPostImage(post)?.alt,
                category: getCategory(post),
                meta: getAuthors(post),
              }))}
            />
          </div>
        </section>
      ))}

      <section className="border-t border-slate-200 bg-[#f5f8f5]">
        <div className="mx-auto grid max-w-7xl gap-7 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">{locale === 'hi' ? 'समुदाय / संस्थापक विचार' : 'COMMUNITY / FOUNDER IDEAS'}</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">{locale === 'hi' ? 'आपके अगले बड़े विचार की शुरुआत यहीं से हो सकती है।' : 'Your next big idea could start with one conversation.'}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{locale === 'hi' ? 'अपना स्टार्टअप आइडिया साझा करें, प्रतिक्रिया पाएं और दूसरे बिल्डर्स के साथ जुड़ें।' : 'Share a startup idea, get feedback, like promising projects and meet potential collaborators.'}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-bold text-slate-900">{locale === 'hi' ? 'आइडिया फीड में शामिल हों' : 'Join the idea feed'}</p>
            <p className="mt-2 text-xs leading-6 text-slate-500">{locale === 'hi' ? 'यह न्यूज़ फीड से अलग समुदाय सेक्शन है।' : 'A dedicated community space, separate from the newsroom.'}</p>
            <Link href="/community" className="mt-5 inline-flex rounded-full bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700">{locale === 'hi' ? 'समुदाय खोलें' : 'Explore community'} →</Link>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">PERSONALISED NEWS</p><h2 className="mt-1 text-lg font-black text-slate-950">Your topics. Your news feed.</h2><p className="mt-1 text-xs text-slate-500">Choose interests and get matching stories and alerts.</p></div>
          <Link href="/my-feed" className="rounded-full bg-emerald-800 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-700">Build my feed →</Link>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-[#10251e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div><p className="text-[10px] font-black uppercase tracking-[0.22em] text-emerald-300">WATCH / STARTUP MEDIA</p><h2 className="mt-2 text-3xl font-black tracking-tight">{labels.videoHeading}</h2><p className="mt-2 text-sm text-emerald-50/70">{labels.videoIntro}</p></div>
            <Link href="/videos" className="text-xs font-bold text-emerald-300 hover:text-white">{locale === 'hi' ? 'सभी वीडियो' : 'All videos'} →</Link>
          </div>
          {videos.length ? (
            <ThreeDStoryRail
              label={labels.videoHeading}
              locale={locale}
              items={videos.slice(0, 8).map((video) => ({
                id: String(video.id),
                href: '/videos/' + video.slug + '?lang=' + locale,
                title: video.title,
                description: video.description,
                imageUrl: video.thumbnailUrl || (video.provider === 'youtube' && video.videoId ? 'https://i.ytimg.com/vi/' + video.videoId + '/hqdefault.jpg' : undefined),
                imageAlt: video.title,
                category: video.videoType,
                meta: video.channelName || 'Startup Media',
              }))}
            />
          ) : (
            <div className="rounded-xl border border-white/15 bg-white/5 p-6 text-sm text-emerald-50/75">
              {locale === 'hi' ? 'वीडियो डेस्क तैयार है। एडमिन पैनल से पहला वीडियो जोड़ें।' : 'The video desk is ready. Add the first interview or channel video from the admin panel.'}
              <Link href="/admin/collections/videos/create" className="ml-2 font-bold text-emerald-300 underline">{locale === 'hi' ? 'वीडियो जोड़ें' : 'Add video'}</Link>
            </div>
          )}
        </div>
      </section>

      {partners.length ? (
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">PARTNERS / CHANNELS</p>
            <h2 className="mt-2 text-2xl font-black">{labels.partners}</h2>
            <div className="mt-5 flex flex-wrap gap-3">
              {partners.map((partner) => partner.homepageUrl ? <a key={partner.id} href={partner.homepageUrl} target="_blank" rel="noreferrer" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-emerald-700 hover:text-emerald-800">{partner.name} ↗</a> : null)}
            </div>
          </div>
        </section>
      ) : null}

      <NewsletterSignup locale={locale} />
    </main>
  )
}

export const metadata: Metadata = {
  title: 'Startup Media — Stories that move business',
  description: 'Bilingual startup, funding, technology and business journalism from Startup Media.',
}
