'use client'

import { useState } from 'react'

export function PostShare({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  const [sharing, setSharing] = useState(false)

  const getURL = () => window.location.href
  const openShare = (service: 'whatsapp' | 'x' | 'google') => {
    const url = getURL()
    const encodedTitle = encodeURIComponent(title)
    const encodedURL = encodeURIComponent(url)
    const shareURL = service === 'whatsapp'
      ? 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url)
      : service === 'x'
        ? 'https://twitter.com/intent/tweet?text=' + encodedTitle + '&url=' + encodedURL
        : 'https://news.google.com/search?q=' + encodedTitle + '&hl=en-IN&gl=IN&ceid=IN%3Aen'
    window.open(shareURL, '_blank', 'noopener,noreferrer')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getURL())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const nativeShare = async () => {
    setSharing(true)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, text: title, url: getURL() })
      } else {
        await copyLink()
      }
    } catch {
      // A user cancellation is not an error.
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share this story">
      <span className="mr-1 text-xs font-bold text-slate-500">Share:</span>
      <button onClick={() => openShare('whatsapp')} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800">WhatsApp</button>
      <button onClick={() => openShare('x')} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-900 hover:text-slate-950">X</button>
      <button onClick={() => openShare('google')} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-700 hover:text-blue-800">Google News</button>
      <button onClick={copyLink} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800">{copied ? 'Copied' : 'Copy link'}</button>
      <button onClick={nativeShare} disabled={sharing} className="rounded-full bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50">{sharing ? 'Sharing…' : 'More options'}</button>
    </div>
  )
}
