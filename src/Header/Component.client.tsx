'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

import type { Header } from '@/payload-types'
import { HeaderLiveStatus } from '@/components/HeaderLiveStatus'

interface HeaderClientProps {
  data: Header
}

const primaryLinks = [
  { label: 'Latest', href: '/posts' },
  { label: 'Community', href: '/community' },
  { label: 'For You', href: '/my-feed' },
  { label: 'Startups', href: '/categories/startups' },
  { label: 'Funding', href: '/categories/funding' },
  { label: 'Technology', href: '/categories/technology' },
  { label: 'Business', href: '/categories/business' },
  { label: 'Leadership', href: '/categories/leadership' },
  { label: 'Videos', href: '/videos' },
  { label: 'All Topics', href: '/categories' },
]

export const HeaderClient: React.FC<HeaderClientProps> = ({ data }) => {
  const pathname = usePathname() || '/'
  const englishHref = pathname === '/' ? '/?lang=en' : `${pathname}?lang=en`
  const hindiHref = pathname === '/' ? '/?lang=hi' : `${pathname}?lang=hi`

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 text-slate-950 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/90"
      data-has-cms-navigation={Boolean(data?.navItems?.length)}
    >
      <div className="border-b border-slate-100 bg-slate-50">
        <div className="mx-auto flex min-h-10 max-w-7xl items-center justify-between gap-2 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 sm:px-6 lg:px-8">
          <span className="hidden sm:inline">News, ideas and insight for builders</span>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href={englishHref} className="hover:text-emerald-700">EN</Link>
            <span className="text-slate-300">|</span>
            <Link href={hindiHref} className="hover:text-emerald-700">हिंदी</Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-5 sm:px-6 sm:py-3 lg:px-8">
        <Link href="/" className="min-w-max" aria-label="Startup Media home">
          <span className="block text-2xl font-black tracking-[-0.06em] text-slate-950 sm:text-3xl">
            Startup<span className="text-emerald-700">Media</span>
          </span>
          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.24em] text-slate-500">
            Stories that move business
          </span>
        </Link>

        <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-3">
          <div className="shrink-0"><HeaderLiveStatus /></div>
          <Link href="/search" aria-label="Search Startup Media"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-base text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800 sm:hidden">
            <span aria-hidden="true">⌕</span>
          </Link>
          <nav aria-label="Main navigation" className="hidden flex-1 items-center justify-center gap-5 lg:flex">
          {primaryLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="whitespace-nowrap text-[13px] font-semibold text-slate-700 transition hover:text-emerald-700"
            >
              {item.label}
            </Link>
          ))}
          </nav>

        <div className="hidden min-w-max items-center gap-2 sm:flex">
          <Link
            href="/search"
            className="hidden rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-700 hover:text-emerald-700 sm:inline-flex"
          >
            Search
          </Link>
          <Link
            href="/admin"
            className="rounded-full bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
          >
            Editor Login
          </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 lg:hidden">
        <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 py-3 text-xs font-semibold text-slate-700 sm:px-6">
          {primaryLinks.map((item) => (
            <Link key={item.label} href={item.href} className="whitespace-nowrap hover:text-emerald-700">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
