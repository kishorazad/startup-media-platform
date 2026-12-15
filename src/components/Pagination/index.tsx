import {
  Pagination as PaginationComponent,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { cn } from '@/utilities/ui'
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
      return targetPage === 1 ? '/posts?' + query : '/posts/page/' + targetPage + '?' + query
    }
    Object.entries(filters || {}).forEach(([key, value]) => { if (value) params.set(key, value) })
    if (targetPage > 1) params.set('page', String(targetPage))
    return basePath + '?' + params.toString()
  }

  const previousHref = hrefForPage(hasPrevPage ? safePage - 1 : safePage)
  const nextHref = hrefForPage(hasNextPage ? safePage + 1 : safePage)

  return (
    <div className={cn('my-12', className)}>
      <PaginationComponent>
        <PaginationContent>
          <PaginationItem><PaginationPrevious href={previousHref} disabled={!hasPrevPage} /></PaginationItem>
          {hasExtraPrevPages ? <PaginationItem><PaginationEllipsis /></PaginationItem> : null}
          {hasPrevPage ? <PaginationItem><PaginationLink href={hrefForPage(safePage - 1)}>{safePage - 1}</PaginationLink></PaginationItem> : null}
          <PaginationItem><PaginationLink href={hrefForPage(safePage)} isActive>{safePage}</PaginationLink></PaginationItem>
          {hasNextPage ? <PaginationItem><PaginationLink href={hrefForPage(safePage + 1)}>{safePage + 1}</PaginationLink></PaginationItem> : null}
          {hasExtraNextPages ? <PaginationItem><PaginationEllipsis /></PaginationItem> : null}
          <PaginationItem><PaginationNext href={nextHref} disabled={!hasNextPage} /></PaginationItem>
        </PaginationContent>
      </PaginationComponent>
    </div>
  )
}
