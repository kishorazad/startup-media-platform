'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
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

type DragState = {
  pointerId: number
  startX: number
  startY: number
  currentX: number
  currentY: number
  horizontal: boolean
  cancelled: boolean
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
  const [interacting, setInteracting] = useState(false)
  const dragRef = useRef<DragState | null>(null)
  const pointerCaptureRef = useRef<HTMLElement | null>(null)
  const suppressClickRef = useRef(false)
  const clickResetRef = useRef<number | null>(null)
  const interactionResetRef = useRef<number | null>(null)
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
    }, { rootMargin: '120px' })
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
    if (count < 2 || !visible || hovered || reducedMotion || interacting) return
    const timer = window.setTimeout(() => {
      setActive((value) => (value + 1) % count)
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [active, count, visible, hovered, reducedMotion, interacting])

  useEffect(() => {
    if (active >= count) setActive(0)
  }, [active, count])

  useEffect(() => () => {
    if (clickResetRef.current !== null) window.clearTimeout(clickResetRef.current)
    if (interactionResetRef.current !== null) window.clearTimeout(interactionResetRef.current)
  }, [])

  const previous = useCallback(() => {
    if (count > 1) setActive((value) => (value - 1 + count) % count)
  }, [count])
  const next = useCallback(() => {
    if (count > 1) setActive((value) => (value + 1) % count)
  }, [count])

  const positionFor = (index: number) => {
    const relative = (index - active + count) % count
    if (relative === 0) {
      return { transform: 'translate3d(-50%, -50%, 70px) scale(1)', opacity: 1, zIndex: 5, filter: 'none' }
    }
    if (relative === 1 || relative === count - 1) {
      const direction = relative === 1 ? 1 : -1
      return {
        transform: 'translate3d(calc(-50% + ' + (direction * 82) + '%), -50%, 0) scale(.86) rotateY(' + (direction * -9) + 'deg)',
        opacity: .94,
        zIndex: 4,
        filter: 'saturate(.9)',
      }
    }
    if (count > 4 && (relative === 2 || relative === count - 2)) {
      const direction = relative === 2 ? 1 : -1
      return {
        transform: 'translate3d(calc(-50% + ' + (direction * 150) + '%), -50%, -100px) scale(.72) rotateY(' + (direction * -14) + 'deg)',
        opacity: .38,
        zIndex: 2,
        filter: 'saturate(.7)',
      }
    }
    return {
      transform: 'translate3d(-50%, -50%, -190px) scale(.56)',
      opacity: 0,
      zIndex: 0,
      pointerEvents: 'none' as const,
    }
  }

  const pauseAutoplay = () => {
    setInteracting(true)
    if (interactionResetRef.current !== null) window.clearTimeout(interactionResetRef.current)
    interactionResetRef.current = window.setTimeout(() => setInteracting(false), 3500)
  }

  const beginDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    if ((event.target as HTMLElement).closest('button')) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      horizontal: false,
      cancelled: false,
    }
    pauseAutoplay()
    try {
      const captureTarget = event.target instanceof HTMLElement ? event.target : event.currentTarget
      captureTarget.setPointerCapture(event.pointerId)
      pointerCaptureRef.current = captureTarget
    } catch {
      // Pointer capture is not available in every embedded browser.
    }
  }

  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.currentX = event.clientX
    drag.currentY = event.clientY
    const deltaX = drag.currentX - drag.startX
    const deltaY = drag.currentY - drag.startY

    if (!drag.horizontal && !drag.cancelled && (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10)) {
      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        drag.cancelled = true
        return
      }
      drag.horizontal = true
    }
    if (drag.horizontal) event.preventDefault()
  }

  const finishDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.currentX = event.clientX
    const deltaX = drag.currentX - drag.startX
    dragRef.current = null

    try {
      const captureTarget = pointerCaptureRef.current
      if (captureTarget?.hasPointerCapture(event.pointerId)) {
        captureTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // The browser may already have released the pointer.
    } finally {
      pointerCaptureRef.current = null
    }

    if (drag.horizontal && Math.abs(deltaX) > 42) {
      suppressClickRef.current = true
      if (clickResetRef.current !== null) window.clearTimeout(clickResetRef.current)
      clickResetRef.current = window.setTimeout(() => {
        suppressClickRef.current = false
      }, 550)
      if (deltaX < 0) next()
      else previous()
    }
  }

  const cancelDrag = () => {
    dragRef.current = null
    pointerCaptureRef.current = null
  }

  if (!count) return null

  return (
    <section
      ref={containerRef}
      className="three-d-rail touch-pan-y relative min-w-0 overflow-hidden py-5"
      aria-label={label}
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHovered(false)
      }}
      onPointerDown={beginDrag}
      onPointerMove={moveDrag}
      onPointerUp={finishDrag}
      onPointerCancel={cancelDrag}
      onClickCapture={(event) => {
        if (suppressClickRef.current) {
          event.preventDefault()
          event.stopPropagation()
          suppressClickRef.current = false
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') next()
        if (event.key === 'ArrowLeft') previous()
      }}
      tabIndex={0}
    >
      <div className="relative mx-auto h-[378px] w-full max-w-6xl select-none [perspective:1500px] sm:h-[440px]">
        {items.map((item, index) => {
          const isActive = index === active
          const position = positionFor(index)
          return (
            <article
              key={item.id}
              className="absolute left-1/2 top-1/2 w-[min(78vw,390px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-950/10 transition-[transform,opacity,filter] duration-500 ease-out [backface-visibility:hidden] sm:w-[min(54vw,410px)]"
              style={position}
              aria-hidden={!isActive && position.opacity === 0}
            >
              <Link
                href={item.href}
                tabIndex={isActive ? 0 : -1}
                className="group block h-full"
                draggable={false}
                onDragStart={(event) => event.preventDefault()}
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
                      className="pointer-events-none object-cover transition-transform duration-500 group-hover:scale-[1.03]"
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
                <div className="p-4 sm:p-6">
                  {item.meta ? <p className="text-[10px] font-bold uppercase tracking-[.14em] text-emerald-800">{item.meta}</p> : null}
                  <h3 className="mt-2 line-clamp-3 text-lg font-black leading-snug tracking-tight text-slate-950 group-hover:text-emerald-800 sm:text-2xl">
                    {item.title}
                  </h3>
                  {item.description ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{item.description}</p> : null}
                  <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-emerald-800">
                    {locale === 'hi' ? 'कहानी पढ़ें' : 'Read story'} <span aria-hidden="true">→</span>
                  </span>
                </div>
              </Link>
            </article>
          )
        })}
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-3 sm:px-5">
        <button type="button" onClick={() => { pauseAutoplay(); previous() }} aria-label={locale === 'hi' ? 'पिछली कहानी' : 'Previous story'}
          disabled={count < 2}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800 disabled:opacity-30">←</button>
        <div className="flex items-center gap-2" aria-label={(active + 1) + ' of ' + count}>
          {items.map((item, index) => (
            <button key={item.id} type="button" onClick={() => { pauseAutoplay(); setActive(index) }}
              aria-label={(locale === 'hi' ? 'कहानी ' : 'Story ') + (index + 1)}
              aria-current={index === active ? 'true' : undefined}
              className={'h-2.5 rounded-full transition-all ' + (index === active ? 'w-7 bg-emerald-800' : 'w-2.5 bg-slate-300 hover:bg-emerald-500')} />
          ))}
        </div>
        <button type="button" onClick={() => { pauseAutoplay(); next() }} aria-label={locale === 'hi' ? 'अगली कहानी' : 'Next story'}
          disabled={count < 2}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800 disabled:opacity-30">→</button>
      </div>
      <p className="sr-only" aria-live="polite">{locale === 'hi' ? 'कहानी' : 'Story'} {active + 1} / {count}</p>
    </section>
  )
}
