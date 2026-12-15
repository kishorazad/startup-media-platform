'use client'

import {
  Pagination as PaginationComponent, PaginationContent, PaginationEllipsis, PaginationItem,
  PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination'
import { cn } from '@/utilities/ui'
import { useRouter } from 'next/navigation'
import React from 'react'

export const Pagination: React.FC<{
  className?: string
  page: number
  totalPages: number
  basePath?: string
  locale?: 'en' | 'hi'
  category?: string
  filters?: Record<string, string>
}> = ({ className, page, totalPages, basePath = '/posts', locale = 'en', category, filters }) => {
  const router = useRouter()
  const safePage = Math.max(1, page)
  const safeTotalPages = Math.max(1, totalPages)
  const hasNextPage = safePage < safeTotalPages
  const hasPrevPage = safePage > 1
  const hasExtraPrevPages = safePage - 1 > 1
  const hasExtraNextPages = safePage + 1 < safeTotalPages

  const hrefForPage = (targetPage: number) => {
    const params = new URLSearchParams()
    params.set('lang', locale)
    if (basePath === '/posts' && category) params.set('category', category)
    if (basePath === '/posts') {
      const query = params.toString()
      return targetPage === 1 ? `/posts?${query}` : `/posts/page/${targetPage}?${query}`
    }
    Object.entries(filters || {}).forEach(([key, value]) => { if (value) params.set(key, value) })
    if (targetPage > 1) params.set('page', String(targetPage))
    return `${basePath}?${params.toString()}`
  }
  const goTo = (targetPage: number) => {
    if (targetPage >= 1 && targetPage <= safeTotalPages) router.push(hrefForPage(targetPage))
  }

  return (
    <div className={cn('my-12', className)}>
      <PaginationComponent>
        <PaginationContent>
          <PaginationItem><PaginationPrevious disabled={!hasPrevPage} onClick={() => goTo(safePage - 1)} /></PaginationItem>
          {hasExtraPrevPages ? <PaginationItem><PaginationEllipsis /></PaginationItem> : null}
          {hasPrevPage ? <PaginationItem><PaginationLink onClick={() => goTo(safePage - 1)}>{safePage - 1}</PaginationLink></PaginationItem> : null}
          <PaginationItem><PaginationLink isActive>{safePage}</PaginationLink></PaginationItem>
          {hasNextPage ? <PaginationItem><PaginationLink onClick={() => goTo(safePage + 1)}>{safePage + 1}</PaginationLink></PaginationItem> : null}
          {hasExtraNextPages ? <PaginationItem><PaginationEllipsis /></PaginationItem> : null}
          <PaginationItem><PaginationNext disabled={!hasNextPage} onClick={() => goTo(safePage + 1)} /></PaginationItem>
        </PaginationContent>
      </PaginationComponent>
    </div>
  )
}
