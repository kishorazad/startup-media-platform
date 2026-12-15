'use client'

import { useEffect, useState } from 'react'

export function PostViewTracker({ slug }: { slug: string }) {
  const [views, setViews] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const track = async () => {
      try {
        let visitorId = localStorage.getItem('startup-media-visitor-id')
        if (!visitorId) {
          visitorId = window.crypto.randomUUID()
          localStorage.setItem('startup-media-visitor-id', visitorId)
        }
        const response = await fetch('/api/posts/' + encodeURIComponent(slug) + '/view', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
        })
        if (!response.ok) return
        const body = await response.json() as { views?: number }
        if (!cancelled && typeof body.views === 'number') setViews(body.views)
      } catch {
        // Analytics must never block reading the article.
      }
    }
    void track()
    return () => { cancelled = true }
  }, [slug])

  if (views === null) return <span className="text-xs text-slate-400">Views loading…</span>
  return <span className="text-xs font-semibold text-slate-500">{views.toLocaleString('en-IN')} views</span>
}
