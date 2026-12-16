'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { isOptimizedImageSource } from '@/utilities/isOptimizedImage'

type HeroItem = {
  id: string
  href: string
  title: string
  description?: string | null
  imageUrl?: string | null
  imageAlt?: string | null
  category?: string | null
}

export function HomepageHeroCarousel({ items, locale = 'en' }: { items: HeroItem[]; locale?: 'en' | 'hi' }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const pointer = useRef<{ id: number; x: number; start: number } | null>(null)
  const count = items.length

  const next = useCallback(() => setActive((value) => (value + 1) % Math.max(count, 1)), [count])
  const previous = useCallback(() => setActive((value) => (value - 1 + count) % Math.max(count, 1)), [count])

  useEffect(() => {
    if (count < 2 || paused) return
    const timer = window.setInterval(next, 6500)
    return () => window.clearInterval(timer)
  }, [count, next, paused])

  if (!count) return null

  const begin = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    pointer.current = { id: event.pointerId, x: event.clientX, start: event.clientX }
    setPaused(true)
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* optional browser support */ }
  }

  const move = (event: React.PointerEvent<HTMLElement>) => {
    const current = pointer.current
    if (!current || current.id !== event.pointerId) return
    current.x = event.clientX
    if (Math.abs(current.x - current.start) > 8) event.preventDefault()
  }

  const finish = (event: React.PointerEvent<HTMLElement>) => {
    const current = pointer.current
    if (!current || current.id !== event.pointerId) return
    const delta = event.clientX - current.start
    pointer.current = null
    if (Math.abs(delta) > 48) delta < 0 ? next() : previous()
    window.setTimeout(() => setPaused(false), 1800)
  }

  return (
    <section
      aria-label={locale === 'hi' ? 'मुख्य कहानियाँ' : 'Featured stories'}
      aria-roledescription="carousel"
      className="relative isolate overflow-hidden bg-[#071b14] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false) }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return
        if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
        if (event.key === 'ArrowRight') { event.preventDefault(); next() }
      }}
      tabIndex={0}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={() => { pointer.current = null; setPaused(false) }}
      onLostPointerCapture={() => { pointer.current = null }}
      style={{ touchAction: 'pan-y' }}
    >
      <div className="relative min-h-[270px] sm:min-h-[360px] lg:min-h-[420px]">
        <div className="absolute inset-0 flex transition-transform duration-700 ease-[cubic-bezier(.22,.75,.2,1)] motion-reduce:transition-none"
          style={{ transform: 'translate3d(-' + (active * 100) + '%,0,0)' }}>
          {items.map((item, index) => (
            <article key={item.id} aria-hidden={index !== active}
              className="relative min-w-full select-none">
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt={item.imageAlt || item.title} fill priority={index === 0}
                  unoptimized={!isOptimizedImageSource(item.imageUrl)}
                  sizes="100vw" draggable={false}
                  className="pointer-events-none object-cover object-center" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-slate-800 to-slate-950" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#061810]/90 via-[#071b14]/65 to-[#071b14]/25" />
              <div className="relative mx-auto flex min-h-[270px] max-w-7xl items-end px-4 pb-12 pt-12 sm:min-h-[360px] sm:px-6 sm:pb-14 lg:min-h-[420px] lg:px-8">
                <div className="max-w-3xl">
                  <p className="text-[10px] font-black uppercase tracking-[.22em] text-emerald-300 sm:text-xs">
                    {item.category || (locale === 'hi' ? 'स्टार्टअप मीडिया' : 'Startup Media')}
                  </p>
                  <h1 className="mt-3 line-clamp-3 text-3xl font-black leading-[1.04] tracking-[-.045em] text-white sm:text-5xl lg:text-6xl">
                    {item.title}
                  </h1>
                  {item.description ? <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">{item.description}</p> : null}
                  <Link href={item.href} tabIndex={index === active ? 0 : -1}
                    className="mt-5 inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-black text-emerald-950 transition-colors hover:bg-white">
                    {locale === 'hi' ? 'और पढ़ें' : 'Read more'} →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      {count > 1 ? (
        <div className="absolute bottom-4 left-0 right-0 z-10 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <button type="button" onClick={previous} aria-label={locale === 'hi' ? 'पिछली कहानी' : 'Previous story'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-black/25 text-lg text-white backdrop-blur transition hover:bg-white hover:text-slate-950">←</button>
            <button type="button" onClick={next} aria-label={locale === 'hi' ? 'अगली कहानी' : 'Next story'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-black/25 text-lg text-white backdrop-blur transition hover:bg-white hover:text-slate-950">→</button>
          </div>
          <div className="flex items-center gap-2" aria-label={(active + 1) + ' of ' + count}>
            {items.map((item, index) => (
              <button key={item.id} type="button" onClick={() => setActive(index)}
                aria-label={(locale === 'hi' ? 'कहानी ' : 'Story ') + (index + 1)}
                aria-current={index === active ? 'true' : undefined}
                className={'h-2 rounded-full transition-all ' + (index === active ? 'w-7 bg-emerald-300' : 'w-2 bg-white/60 hover:bg-white')} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
