'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import type { Post } from '@/payload-types'

type Topic = { slug: string; title: string }

function getImage(post: Post): { url: string; alt: string } | null {
  const hero = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  const meta = typeof post.meta?.image === 'object' && post.meta.image ? post.meta.image : null
  const media = hero || meta
  const url = media?.sizes?.medium?.url || media?.url
  return url ? { url, alt: media?.alt || post.title } : null
}

export function PersonalizedNewsFeed({
  topics,
  signedIn,
  locale = 'en',
}: {
  topics: Topic[]
  signedIn: boolean
  locale?: 'en' | 'hi'
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadFeed = useCallback(async (targetPage = 1, append = false) => {
    if (!signedIn) {
      setLoading(false)
      return
    }
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/personalized-news?page=' + targetPage + '&lang=' + locale, {
        credentials: 'include',
        cache: 'no-store',
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not load your feed.')
      setPosts((current) => append ? [...current, ...(data.posts || [])] : (data.posts || []))
      setPage(Number(data.page || targetPage))
      setTotalPages(Number(data.totalPages || 1))
      setSelected(Array.isArray(data.topics) ? data.topics : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your feed.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [locale, signedIn])

  useEffect(() => { void loadFeed(1, false) }, [loadFeed])

  const toggleTopic = (slug: string) => {
    setSelected((current) => current.includes(slug)
      ? current.filter((topic) => topic !== slug)
      : current.length < 30 ? [...current, slug] : current)
  }

  const saveTopics = async () => {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const response = await fetch('/api/community/preferences', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics: selected }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not save your interests.')
      setSelected(data.topics || [])
      setMessage(locale === 'hi' ? 'आपकी पसंद सेव हो गई। फीड अपडेट हो रहा है।' : 'Interests saved. Your feed is updating.')
      await loadFeed(1, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your interests.')
    } finally {
      setSaving(false)
    }
  }

  const title = locale === 'hi' ? 'आपकी पसंद की खबरें' : 'Your news, your interests'
  const intro = locale === 'hi'
    ? 'स्टार्टअप, फंडिंग, एआई, फिनटेक और उन विषयों को चुनें जिनकी खबरें आप पढ़ना चाहते हैं।'
    : 'Choose the startup, funding, technology and business topics you want to follow. Your feed and push alerts use these interests.'

  if (!signedIn) {
    return (
      <main className="min-h-[70vh] bg-[#f7f9f7] px-4 py-12">
        <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">STARTUP MEDIA / FOR YOU</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">{intro}</p>
          <Link href="/community/join" className="mt-6 inline-flex rounded-full bg-emerald-800 px-5 py-3 text-sm font-bold text-white">
            {locale === 'hi' ? 'लॉगिन / अकाउंट बनाएं' : 'Sign in or create a reader account'}
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f7f9f7] text-slate-950">
      <section className="bg-[#10251e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-emerald-300">STARTUP MEDIA / FOR YOU</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/75">{intro}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-8 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-8">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-5">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">{locale === 'hi' ? 'विषय चुनें' : 'PERSONALISE YOUR FEED'}</p>
          <h2 className="mt-2 text-lg font-black">{locale === 'hi' ? 'आपकी रुचियाँ' : 'Topics you follow'}</h2>
          <p className="mt-2 text-xs leading-6 text-slate-500">{locale === 'hi' ? 'चुने गए विषय आपकी खबरों और पुश नोटिफिकेशन को पर्सनलाइज़ करते हैं।' : 'Your selected topics shape this news feed and matching FCM notifications.'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {topics.map((topic) => {
              const active = selected.includes(topic.slug)
              return (
                <button type="button" key={topic.slug} onClick={() => toggleTopic(topic.slug)}
                  className={'rounded-full border px-3 py-2 text-[11px] font-bold transition ' + (active ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-700')}>
                  {active ? '✓ ' : '+ '}{topic.title}
                </button>
              )
            })}
          </div>
          <button type="button" onClick={saveTopics} disabled={saving || selected.length === 0}
            className="mt-5 w-full rounded-xl bg-slate-950 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">
            {saving ? (locale === 'hi' ? 'सेव हो रहा है…' : 'Saving…') : (locale === 'hi' ? 'रुचियाँ सेव करें' : 'Save my interests')}
          </button>
          {message ? <p role="status" className="mt-3 text-[11px] font-semibold text-emerald-800">{message}</p> : null}
          {error ? <p role="alert" className="mt-3 text-[11px] text-red-600">{error}</p> : null}
          <Link href="/community" className="mt-4 inline-block text-[11px] font-bold text-emerald-800 underline">{locale === 'hi' ? 'संस्थापक समुदाय खोलें' : 'Open founder community'}</Link>
        </aside>

        <section className="min-w-0">
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">LATEST / MATCHED TOPICS</p>
              <h2 className="mt-1 text-2xl font-black">{locale === 'hi' ? 'आपका न्यूज़ फीड' : 'Stories selected for you'}</h2>
            </div>
            <button type="button" onClick={() => void loadFeed(1, false)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600">{locale === 'hi' ? 'रीफ्रेश' : 'Refresh'}</button>
          </div>

          {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading your news…</div> : null}
          {!loading && !error && posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-9 text-center">
              <h3 className="text-lg font-black">{locale === 'hi' ? 'इन विषयों पर अभी खबरें उपलब्ध नहीं हैं।' : 'No stories match these topics yet.'}</h3>
              <p className="mt-2 text-sm text-slate-500">{locale === 'hi' ? 'कुछ अन्य विषय चुनें या बाद में फिर देखें।' : 'Try another interest or check back after the newsroom publishes more coverage.'}</p>
            </div>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => {
              const image = getImage(post)
              const firstCategory = post.categories?.find((item) => typeof item === 'object')
              return (
                <article key={post.id} className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <Link href={'/posts/' + post.slug + '?lang=' + locale} className="block">
                    <div className="relative aspect-[16/10] bg-gradient-to-br from-emerald-950 to-slate-800">
                      {image ? <Image src={image.url} alt={image.alt} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : (
                        <div className="flex h-full items-center justify-center text-3xl font-black text-white">SM</div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-black uppercase tracking-wider text-emerald-800">{firstCategory && typeof firstCategory === 'object' ? firstCategory.title : 'Startup Media'}</p>
                      <h3 className="mt-2 line-clamp-3 text-lg font-black leading-snug text-slate-950 group-hover:text-emerald-800">{post.title}</h3>
                      {post.meta?.description ? <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-500">{post.meta.description}</p> : null}
                      <p className="mt-3 text-[10px] text-slate-400">{new Date(post.publishedAt || post.createdAt).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN')}</p>
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
          {page < totalPages ? (
            <button type="button" onClick={() => void loadFeed(page + 1, true)} disabled={loadingMore}
              className="mt-7 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 disabled:opacity-50">
              {loadingMore ? 'Loading…' : (locale === 'hi' ? 'और खबरें लोड करें' : 'Load more news')}
            </button>
          ) : null}
        </section>
      </div>
    </main>
  )
}
