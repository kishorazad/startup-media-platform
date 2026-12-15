import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { NewsletterSignup } from '@/components/NewsletterSignup'

import type { Category, Post } from '@/payload-types'

type HomeProps = {
  searchParams: Promise<{ lang?: string }>
}

const copy = {
  en: {
    eyebrow: 'The stories shaping tomorrow',
    heading: 'Ideas, ambition and the people building what comes next.',
    featured: 'Editor’s picks',
    latest: 'The latest stories',
    viewAll: 'View all stories',
    read: 'Read story',
    noStories: 'Your newsroom is ready. Publish the first story from the editorial dashboard.',
    admin: 'Open editorial dashboard',
    trending: 'Explore the conversation',
  },
  hi: {
    eyebrow: 'कल को आकार देने वाली कहानियाँ',
    heading: 'विचार, महत्वाकांक्षा और भविष्य बनाने वाले लोग।',
    featured: 'संपादक की पसंद',
    latest: 'ताज़ा कहानियाँ',
    viewAll: 'सभी कहानियाँ देखें',
    read: 'कहानी पढ़ें',
    noStories: 'आपका न्यूज़रूम तैयार है। एडिटोरियल डैशबोर्ड से पहली कहानी प्रकाशित करें।',
    admin: 'एडिटोरियल डैशबोर्ड खोलें',
    trending: 'चर्चित विषय',
  },
} as const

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
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

function StoryImage({ post, priority = false }: { post: Post; priority?: boolean }) {
  const image = getPostImage(post)
  if (!image) {
    return (
      <div className="flex h-full min-h-48 items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-800 to-slate-950 text-4xl font-black tracking-tight text-white">
        SM
      </div>
    )
  }

  return (
    <Image
      src={image.url}
      alt={image.alt}
      fill
      priority={priority}
      unoptimized
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 60vw, 760px"
      className="object-cover transition duration-500 group-hover:scale-[1.03]"
    />
  )
}

function StoryMeta({ post, locale }: { post: Post; locale: 'en' | 'hi' }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500">
      <span className="font-bold uppercase tracking-[0.12em] text-emerald-700">{getCategory(post)}</span>
      <span aria-hidden="true">•</span>
      <span>{getAuthors(post)}</span>
      <span aria-hidden="true">•</span>
      <time dateTime={post.publishedAt || post.createdAt}>{dateLabel(post.publishedAt || post.createdAt, locale)}</time>
    </div>
  )
}

function StoryCard({ post, locale }: { post: Post; locale: 'en' | 'hi' }) {
  const summary = post.meta?.description
  return (
    <article className="group min-w-0">
      <Link href={`/posts/${post.slug}?lang=${locale}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
          <StoryImage post={post} />
        </div>
        <StoryMeta post={post} locale={locale} />
        <h3 className="mt-2 text-lg font-extrabold leading-snug tracking-tight text-slate-950 transition group-hover:text-emerald-800">
          {post.title}
        </h3>
        {summary ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{summary}</p> : null}
      </Link>
    </article>
  )
}

export default async function HomePage({ searchParams }: HomeProps) {
  const { lang } = await searchParams
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const labels = copy[locale]
  const payload = await getPayload({ config: configPromise })

  const [postsResult, categoriesResult] = await Promise.all([
    payload.find({
      collection: 'posts',
      depth: 2,
      draft: false,
      fallbackLocale: 'en',
      limit: 10,
      locale,
      overrideAccess: false,
      sort: '-publishedAt',
    }),
    payload.find({
      collection: 'categories',
      depth: 0,
      limit: 10,
      overrideAccess: false,
      sort: 'title',
    }),
  ])

  const posts = postsResult.docs as Post[]
  const featured = posts[0]
  const sideStories = posts.slice(1, 4)
  const latestStories = posts.slice(4)
  const categories = categoriesResult.docs as Category[]

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <section className="border-b border-slate-200 bg-[#f7f8f6]">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-14 lg:pt-16">
          <p className="text-[11px] font-black uppercase tracking-[0.24em] text-emerald-800">{labels.eyebrow}</p>
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <h1 className="max-w-4xl text-4xl font-black leading-[1.05] tracking-[-0.055em] text-slate-950 sm:text-5xl lg:text-6xl">
              {labels.heading}
            </h1>
            <Link href="/posts" className="w-fit border-b-2 border-emerald-700 pb-1 text-sm font-bold text-slate-900 hover:text-emerald-800">
              {labels.viewAll} →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {categories.length > 0 ? (
          <nav aria-label="Topics" className="mb-9 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}?lang=${locale}`}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {category.title}
              </Link>
            ))}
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
                  <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
                    <StoryImage post={featured} priority />
                  </div>
                  <StoryMeta post={featured} locale={locale} />
                  <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight tracking-[-0.04em] text-slate-950 transition group-hover:text-emerald-800 sm:text-4xl">
                    {featured.title}
                  </h2>
                  {featured.meta?.description ? (
                    <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">{featured.meta.description}</p>
                  ) : null}
                </Link>
              </article>

              <aside aria-label={labels.trending} className="border-t border-slate-200 lg:border-l lg:border-t-0 lg:pl-7">
                <h2 className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-slate-950">{labels.trending}</h2>
                {sideStories.length > 0 ? (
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
                ) : (
                  <p className="py-6 text-sm text-slate-500">{labels.noStories}</p>
                )}
              </aside>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <p className="mx-auto max-w-xl text-lg font-semibold text-slate-700">{labels.noStories}</p>
            <Link href="/admin" className="mt-5 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
              {labels.admin}
            </Link>
          </div>
        )}
      </section>

      {latestStories.length > 0 ? (
        <section id="latest" className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-7 flex items-end justify-between">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-800">{labels.eyebrow}</p>
                <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{labels.latest}</h2>
              </div>
              <Link href="/posts" className="text-sm font-bold text-emerald-800 hover:text-slate-950">{labels.viewAll} →</Link>
            </div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {latestStories.map((post) => <StoryCard key={post.id} post={post} locale={locale} />)}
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
