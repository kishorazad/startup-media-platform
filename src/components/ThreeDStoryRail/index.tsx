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

type DragState = { pointerId: number; startX: number; startScroll: number; moved: boolean }

export function ThreeDStoryRail({
  items,
  locale = 'en',
  label = 'Stories',
}: {
  items: StoryRailItem[]
  locale?: 'en' | 'hi'
  label?: string
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const suppressClickRef = useRef(false)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(true)

  const updateEdges = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    setCanGoBack(track.scrollLeft > 4)
    setCanGoForward(track.scrollLeft + track.clientWidth < track.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    updateEdges()
    track.addEventListener('scroll', updateEdges, { passive: true })
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateEdges) : null
    observer?.observe(track)
    return () => {
      track.removeEventListener('scroll', updateEdges)
      observer?.disconnect()
    }
  }, [items.length, updateEdges])

  const move = (direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    const firstCard = track.querySelector<HTMLElement>('[data-story-card]')
    const amount = firstCard ? firstCard.offsetWidth + 20 : track.clientWidth * 0.82
    track.scrollBy({ left: direction * amount, behavior: 'smooth' })
  }

  const handleTrackKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
  }

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const track = trackRef.current
    if (!track || (event.target as HTMLElement).closest('button')) return
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startScroll: track.scrollLeft, moved: false }
    try { track.setPointerCapture(event.pointerId) } catch { /* optional browser support */ }
  }

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const track = trackRef.current
    if (!drag || !track || drag.pointerId !== event.pointerId) return
    const delta = event.clientX - drag.startX
    if (Math.abs(delta) > 5) drag.moved = true
    if (drag.moved) {
      track.scrollLeft = drag.startScroll - delta
      event.preventDefault()
    }
  }

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (drag.moved) {
      suppressClickRef.current = true
      window.setTimeout(() => { suppressClickRef.current = false }, 180)
    }
    try { trackRef.current?.releasePointerCapture(event.pointerId) } catch { /* already released */ }
  }

  if (!items.length) return null

  return (
    <section className="relative min-w-0" aria-label={label}>
      <div
        ref={trackRef}
        tabIndex={0}
        aria-label={label + ' — use left and right arrow keys to scroll'}
        onKeyDown={handleTrackKeyDown}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ scrollBehavior: 'smooth', touchAction: 'pan-x pan-y' }}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={() => { dragRef.current = null }}
        onClickCapture={(event) => {
          if (suppressClickRef.current) {
            event.preventDefault()
            event.stopPropagation()
            suppressClickRef.current = false
          }
        }}
      >
        {items.map((item) => (
          <article key={item.id} data-story-card className="group w-[min(82vw,350px)] shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl sm:w-[min(48vw,390px)]">
            <Link href={item.href} className="block h-full" draggable={false} onDragStart={(event) => event.preventDefault()}>
              <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-800 to-slate-950">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt={item.imageAlt || item.title} fill
                    unoptimized={!isOptimizedImageSource(item.imageUrl)}
                    sizes="(max-width: 640px) 82vw, (max-width: 1024px) 48vw, 390px"
                    draggable={false}
                    className="pointer-events-none object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                ) : <div className="flex h-full items-center justify-center text-4xl font-black text-emerald-100">SM</div>}
                {item.category ? <span className="absolute left-3 top-3 rounded-full bg-emerald-800/95 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">{item.category}</span> : null}
              </div>
              <div className="p-4 sm:p-5">
                {item.meta ? <p className="text-[10px] font-bold uppercase tracking-[.14em] text-emerald-800">{item.meta}</p> : null}
                <h3 className="mt-2 line-clamp-2 text-lg font-black leading-snug tracking-tight text-slate-950 transition-colors group-hover:text-emerald-800 sm:text-xl">{item.title}</h3>
                {item.description ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{item.description}</p> : null}
                <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-emerald-800">{locale === 'hi' ? 'और पढ़ें' : 'Read more'} <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium text-slate-500">{locale === 'hi' ? 'स्वाइप करें या माउस से खींचें' : 'Swipe or drag to explore'}</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => move(-1)} disabled={!canGoBack}
            aria-label={locale === 'hi' ? 'पिछली कहानियाँ' : 'Scroll stories left'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 transition hover:border-emerald-700 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-30">←</button>
          <button type="button" onClick={() => move(1)} disabled={!canGoForward}
            aria-label={locale === 'hi' ? 'अगली कहानियाँ' : 'Scroll stories right'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-bold text-slate-800 transition hover:border-emerald-700 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-30">→</button>
        </div>
      </div>
    </section>
  )
}
