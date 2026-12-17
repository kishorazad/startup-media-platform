import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { notFound } from 'next/navigation'
import PageClient from './page.client'

export const revalidate = 600

type Props = {
  searchParams: Promise<{ lang?: string; category?: string; page?: string }>
}

export default async function Page({ searchParams }: Props) {
  const { lang, category, page: pageParam } = await searchParams
  const locale = lang === 'hi' ? 'hi' : 'en'
  const page = pageParam === undefined ? 1 : Number(pageParam)
  if (!Number.isSafeInteger(page) || page < 1) notFound()
  const payload = await getPayload({ config: configPromise })

  let categoryID: number | undefined
  if (category) {
    const matchedCategory = await payload.find({
      collection: 'categories',
      depth: 0,
      limit: 1,
      where: { slug: { equals: category } },
    })
    categoryID = matchedCategory.docs[0]?.id
    if (categoryID === undefined) notFound()
  }

  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    draft: false,
    fallbackLocale: 'en',
    locale,
    limit: 12,
    page,
    sort: '-publishedAt',
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
    },
    ...(categoryID ? { where: { categories: { contains: categoryID } } } : {}),
  })

  const heading = locale === 'hi' ? 'ताज़ा कहानियाँ' : 'Latest stories'

  return (
    <div className="min-h-screen bg-white pb-24 pt-12">
      <PageClient />
      <div className="container mb-10">
        <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-emerald-800">
          Startup Media / Newsroom
        </p>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <h1 className="text-4xl font-black tracking-tight text-slate-950">{heading}</h1>
          <p className="text-sm text-slate-500">{posts.totalDocs} {locale === 'hi' ? 'लेख' : 'stories'}</p>
        </div>
      </div>

      <div className="container mb-8">
        <PageRange
          collection="posts"
          currentPage={posts.page}
          limit={12}
          totalDocs={posts.totalDocs}
        />
      </div>

      <div className="container">
        <CollectionArchive posts={posts.docs} locale={locale} />
      </div>

      <div className="container mt-10">
        {posts.totalPages > 1 && posts.page && (
          <Pagination page={posts.page} totalPages={posts.totalPages} locale={locale} category={category} />
        )}
      </div>
    </div>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: 'Startup Media — Latest Stories',
  }
}
