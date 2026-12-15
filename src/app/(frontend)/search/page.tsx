import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { Search } from '@/search/Component'
import PageClient from './page.client'
import { CardPostData } from '@/components/Card'
import { Pagination } from '@/components/Pagination'
import { notFound } from 'next/navigation'

type Args = {
  searchParams: Promise<{
    q?: string
    page?: string
    lang?: string
  }>
}
export default async function Page({ searchParams: searchParamsPromise }: Args) {
  const { q: query = '', page: pageParam, lang } = await searchParamsPromise
  const locale = lang === 'hi' ? 'hi' : 'en'
  const page = pageParam ? Number(pageParam) : 1
  if (!Number.isInteger(page) || page < 1) notFound()
  const payload = await getPayload({ config: configPromise })

  const posts = await payload.find({
    collection: 'search',
    depth: 1,
    limit: 12,
    page,
    locale,
    fallbackLocale: 'en',
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
    },
        ...(query
      ? {
          where: {
            or: [
              {
                title: {
                  like: query,
                },
              },
              {
                'meta.description': {
                  like: query,
                },
              },
              {
                'meta.title': {
                  like: query,
                },
              },
              {
                slug: {
                  like: query,
                },
              },
            ],
          },
        }
      : {}),
  })

  if (page > posts.totalPages && posts.totalPages > 0) notFound()

  return (
    <div className="pt-24 pb-24">
      <PageClient />
      <div className="container mb-16">
        <div className="prose dark:prose-invert max-w-none text-center">
          <h1 className="mb-8 lg:mb-16">{locale === 'hi' ? 'खोजें' : 'Search'}</h1>

          <div className="max-w-[50rem] mx-auto">
            <Search />
          </div>
        </div>
      </div>

      {posts.totalDocs > 0 ? (
        <CollectionArchive posts={posts.docs as CardPostData[]} locale={locale} />
      ) : (
        <div className="container">{locale === 'hi' ? 'कोई परिणाम नहीं मिला।' : 'No results found.'}</div>
      )}
      {posts.totalPages > 1 ? <Pagination page={posts.page || page} totalPages={posts.totalPages} basePath="/search" locale={locale} filters={{ q: query }} /> : null}
    </div>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: `Payload Website Template Search`,
  }
}
