import type { Metadata } from 'next'

import { RelatedPosts } from '@/blocks/RelatedPosts/Component'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import RichText from '@/components/RichText'

import type { Post } from '@/payload-types'

import { PostHero } from '@/heros/PostHero'
import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { PostShare } from '@/components/PostShare'
import { PostViewTracker } from '@/components/PostViewTracker'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  const params = posts.docs.map(({ slug }) => {
    return { slug }
  })

  return params
}

type Args = {
  params: Promise<{
    slug?: string
  }>
  searchParams: Promise<{
    lang?: string
  }>
}

export default async function Post({ params: paramsPromise, searchParams }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const { lang } = await searchParams
  const locale = lang === 'hi' ? 'hi' : 'en'
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/posts/' + decodedSlug
  const post = await queryPostBySlug({ slug: decodedSlug, locale })

  if (!post) return <PayloadRedirects url={url} />

  const heroMedia = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  const authors = post.populatedAuthors?.map((author) => author.name).filter(Boolean) || []
  const siteURL = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')
  const articleStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.meta?.description || post.title,
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    image: heroMedia?.url ? [heroMedia.url] : undefined,
    inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
    author: authors.length
      ? authors.map((name) => ({ '@type': 'Person', name }))
      : [{ '@type': 'Organization', name: 'Startup Media Desk' }],
    publisher: { '@type': 'Organization', name: 'Startup Media' },
    mainEntityOfPage: siteURL ? `${siteURL}/posts/${post.slug}?lang=${locale}` : undefined,
  }

  return (
    <article className="pt-16 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleStructuredData).replace(/</g, '\\u003c') }} />
      <PageClient />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      <PostHero post={post} />

      {!draft ? (
        <div className="container mx-auto flex max-w-[48rem] flex-wrap items-center justify-between gap-4 border-b border-slate-200 py-5">
          <PostShare title={post.title} locale={locale} />
          <PostViewTracker slug={post.slug} />
        </div>
      ) : null}

      <div className="flex flex-col items-center gap-4 pt-8">
        <div className="container">
          <RichText className="max-w-[48rem] mx-auto" data={post.content} enableGutter={false} />
          {post.relatedPosts && post.relatedPosts.length > 0 && (
            <RelatedPosts
              className="mt-12 max-w-[52rem] lg:grid lg:grid-cols-subgrid col-start-1 col-span-3 grid-rows-[2fr]"
              docs={post.relatedPosts.filter((post) => typeof post === 'object')}
            />
          )}
        </div>
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise, searchParams }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const { lang } = await searchParams
  const locale = lang === 'hi' ? 'hi' : 'en'
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const post = await queryPostBySlug({ slug: decodedSlug, locale })

  return generateMeta({ doc: post })
}

const queryPostBySlug = cache(async ({ slug, locale }: { slug: string; locale: 'en' | 'hi' }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'posts',
    draft,
    fallbackLocale: 'en',
    locale,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
