'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { isOptimizedImageSource } from '@/utilities/isOptimizedImage'

export type StoryRailItem = {
  id: string
  href: string
  title: string
  description?: string | null
  imageUrl?: string | null
  imageAlt?: string | null
  category?: string | null
  meta?: string | null
}

export function ThreeDStoryRail({
  items,
  locale = 'en',
  label = 'Stories',
}: {
  items: StoryRailItem[]
  locale?: 'en' | 'hi'
  label?: string
}) {
  const [active, setActive] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const startX = useRef<number | null>(null)
  const containerRef = useRef<HTMLElement>(null)
  const count = items.length

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver((entries) => {
      setVisible(entries.some((entry) => entry.isIntersecting))
    }, { rootMargin: '100px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (count < 2 || !visible || hovered || reducedMotion) return
    const timer = window.setInterval(() => {
      setActive((value) => (value + 1) % count)
    }, 5600)
    return () => window.clearInterval(timer)
  }, [count, visible, hovered, reducedMotion])

  useEffect(() => {
    if (active >= count) setActive(0)
  }, [active, count])

  if (!count) return null

  const previous = () => setActive((value) => (value - 1 + count) % count)
  const next = () => setActive((value) => (value + 1) % count)

  const positionFor = (index: number) => {
    const relative = (index - active + count) % count
    if (relative === 0) {
      return { transform: 'translate3d(-50%, -50%, 70px) scale(1)', opacity: 1, zIndex: 5, filter: 'none' }
    }
    if (relative === 1 || relative === count - 1) {
      const direction = relative === 1 ? 1 : -1
      return {
        transform: 'translate3d(calc(-50% + ' + (direction * 75) + '%), -50%, 0) scale(.86) rotateY(' + (direction * -10) + 'deg)',
        opacity: .96,
        zIndex: 4,
        filter: 'saturate(.88)',
      }
    }
    if (relative === 2 || relative === count - 2) {
      const direction = relative === 2 ? 1 : -1
      return {
        transform: 'translate3d(calc(-50% + ' + (direction * 138) + '%), -50%, -90px) scale(.72) rotateY(' + (direction * -15) + 'deg)',
        opacity: .48,
        zIndex: 2,
        filter: 'saturate(.65)',
      }
    }
    return {
      transform: 'translate3d(-50%, -50%, -180px) scale(.58)',
      opacity: 0,
      zIndex: 0,
      pointerEvents: 'none' as const,
    }
  }

  const beginDrag = (event: React.PointerEvent<HTMLElement>) => {
    startX.current = event.clientX
  }
  const finishDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (startX.current === null) return
    const delta = event.clientX - startX.current
    startX.current = null
    if (Math.abs(delta) > 42) delta < 0 ? next() : previous()
  }

  return (
    <section
      ref={containerRef}
      className="three-d-rail touch-pan-y relative min-w-0 overflow-hidden py-5"
      aria-label={label}
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); startX.current = null }}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHovered(false)
      }}
      onPointerDown={beginDrag}
      onPointerUp={finishDrag}
      onPointerCancel={() => { startX.current = null }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') next()
        if (event.key === 'ArrowLeft') previous()
      }}
      tabIndex={0}
    >
      <div className="relative mx-auto h-[390px] w-full max-w-6xl select-none [perspective:1400px] sm:h-[440px]">
        {items.map((item, index) => {
          const isActive = index === active
          const position = positionFor(index)
          return (
            <article
              key={item.id}
              className="absolute left-1/2 top-1/2 w-[min(78vw,410px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-950/10 transition-[transform,opacity,filter] duration-500 ease-out [backface-visibility:hidden] sm:w-[min(54vw,410px)]"
              style={position}
              aria-hidden={!isActive && position.opacity === 0}
            >
              <Link
                href={item.href}
                tabIndex={isActive ? 0 : -1}
                className="group block h-full"
                draggable={false}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-800 to-slate-950">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt || item.title}
                      fill
                      unoptimized={!isOptimizedImageSource(item.imageUrl)}
                      sizes="(max-width: 640px) 78vw, 410px"
                      draggable={false}
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl font-black text-emerald-100">SM</div>
                  )}
                  {item.category ? (
                    <span className="absolute left-4 top-4 rounded-full bg-emerald-800/95 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                      {item.category}
                    </span>
                  ) : null}
                </div>
                <div className="p-5 sm:p-6">
                  {item.meta ? <p className="text-[10px] font-bold uppercase tracking-[.14em] text-emerald-800">{item.meta}</p> : null}
                  <h3 className="mt-2 line-clamp-3 text-xl font-black leading-snug tracking-tight text-slate-950 group-hover:text-emerald-800 sm:text-2xl">
                    {item.title}
                  </h3>
                  {item.description ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{item.description}</p> : null}
                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-emerald-800">
                    {locale === 'hi' ? 'कहानी पढ़ें' : 'Read story'} <span aria-hidden="true">→</span>
                  </span>
                </div>
              </Link>
            </article>
          )
        })}
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-3 sm:px-5">
        <button type="button" onClick={previous} aria-label={locale === 'hi' ? 'पिछली कहानी' : 'Previous story'}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800">←</button>
        <div className="flex items-center gap-2" aria-label={(active + 1) + ' of ' + count}>
          {items.map((item, index) => (
            <button key={item.id} type="button" onClick={() => setActive(index)}
              aria-label={(locale === 'hi' ? 'कहानी ' : 'Story ') + (index + 1)}
              aria-current={index === active ? 'true' : undefined}
              className={'h-2.5 rounded-full transition-all ' + (index === active ? 'w-7 bg-emerald-800' : 'w-2.5 bg-slate-300 hover:bg-emerald-500')} />
          ))}
        </div>
        <button type="button" onClick={next} aria-label={locale === 'hi' ? 'अगली कहानी' : 'Next story'}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800">→</button>
      </div>
    </section>
  )
}
