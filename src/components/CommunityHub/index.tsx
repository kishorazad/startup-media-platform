'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PushSettings } from '@/components/PushSettings'

type Topic = { slug: string; title: string }
type Idea = {
  id: string
  title: string
  body: string
  category_slug: string
  created_at: string
  author_name: string
  likes: number
  comments: number
  views: number
  liked_by_me: boolean
}
type Comment = {
  id: string
  body: string
  created_at: string
  author_name: string
}

function getVisitorID(): string {
  const key = 'startup-media-community-visitor'
  let id = window.localStorage.getItem(key)
  if (!id) {
    id = window.crypto?.randomUUID?.() || 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
    window.localStorage.setItem(key, id)
  }
  return id
}

function IdeaViewTracker({ ideaID, onView }: { ideaID: string; onView: (views: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    let sent = false
    const record = () => {
      if (sent) return
      sent = true
      fetch('/api/community/ideas/' + ideaID + '/view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: getVisitorID() }),
      }).then(async (response) => {
        if (!response.ok) return
        const body = await response.json() as { views?: number }
        if (typeof body.views === 'number') onView(body.views)
      }).catch(() => undefined)
    }
    if (!('IntersectionObserver' in window)) {
      record()
      return
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        record()
        observer.disconnect()
      }
    }, { threshold: 0.35 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ideaID])
  return <div ref={ref} className="sr-only" aria-hidden="true" />
}

function IdeaCard({
  idea,
  topics,
  signedIn,
  locale,
  onLike,
  onView,
  onCommentCount,
}: {
  idea: Idea
  topics: Topic[]
  signedIn: boolean
  locale: 'en' | 'hi'
  onLike: (id: string, liked: boolean, likes: number) => void
  onView: (id: string, views: number) => void
  onCommentCount: (id: string, comments: number) => void
}) {
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentError, setCommentError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shareLabel, setShareLabel] = useState(locale === 'hi' ? 'शेयर' : 'Share')
  const topic = topics.find((item) => item.slug === idea.category_slug)?.title || idea.category_slug
  const date = new Date(idea.created_at).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  const openComments = async () => {
    const opening = !commentsOpen
    setCommentsOpen(opening)
    if (!opening || comments.length) return
    setCommentsLoading(true)
    setCommentError('')
    try {
      const response = await fetch('/api/community/ideas/' + idea.id + '/comments')
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Could not load comments.')
      setComments(body.comments || [])
    } catch {
      setCommentError(locale === 'hi' ? 'कमेंट लोड नहीं हो सके।' : 'Comments could not be loaded.')
    } finally {
      setCommentsLoading(false)
    }
  }

  const submitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!commentText.trim() || busy) return
    setBusy(true)
    setCommentError('')
    try {
      const response = await fetch('/api/community/ideas/' + idea.id + '/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ comment: commentText }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Comment could not be sent.')
      setComments((items) => [...items, body.comment])
      onCommentCount(idea.id, idea.comments + 1)
      setCommentText('')
    } catch (error) {
      setCommentError(error instanceof Error ? error.message : 'Comment could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  const toggleLike = async () => {
    if (!signedIn || busy) return
    setBusy(true)
    try {
      const response = await fetch('/api/community/ideas/' + idea.id + '/like', {
        method: 'POST',
        credentials: 'include',
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Reaction could not be saved.')
      onLike(idea.id, body.liked, body.likes)
    } catch {
      // Keep the feed usable if the reaction request fails.
    } finally {
      setBusy(false)
    }
  }

  const shareIdea = async () => {
    const url = window.location.origin + '/community?idea=' + encodeURIComponent(idea.id)
    try {
      if (navigator.share) {
        await navigator.share({ title: idea.title, text: idea.body.slice(0, 180), url })
      } else {
        await navigator.clipboard.writeText(url)
        setShareLabel(locale === 'hi' ? 'कॉपी हुआ' : 'Copied')
        window.setTimeout(() => setShareLabel(locale === 'hi' ? 'शेयर' : 'Share'), 1800)
      }
    } catch {
      // User cancelled native sharing.
    }
  }

  return (
    <article id={'idea-' + idea.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <IdeaViewTracker ideaID={idea.id} onView={(views) => onView(idea.id, views)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">{topic}</span>
        <time className="text-[11px] text-slate-400" dateTime={idea.created_at}>{date}</time>
      </div>
      <div className="mt-4">
        <p className="text-xs font-semibold text-slate-500">{locale === 'hi' ? 'आइडिया साझा किया' : 'Shared by'} <span className="text-slate-800">{idea.author_name}</span></p>
        <h2 className="mt-2 text-xl font-black leading-snug tracking-tight text-slate-950 sm:text-2xl">{idea.title}</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{idea.body}</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span>{idea.views.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')} {locale === 'hi' ? 'व्यू' : 'views'}</span>
          <span>{idea.comments.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')} {locale === 'hi' ? 'कमेंट' : 'comments'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={toggleLike} disabled={!signedIn || busy}
            className={'rounded-full border px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ' + (idea.liked_by_me ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 text-slate-700 hover:border-emerald-700')}>
            {idea.liked_by_me ? '♥' : '♡'} {idea.likes.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')} {locale === 'hi' ? 'पसंद' : 'Like'}
          </button>
          <button type="button" onClick={openComments} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-700">
            {locale === 'hi' ? 'कमेंट' : 'Comment'}
          </button>
          <button type="button" onClick={shareIdea} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-700">{shareLabel}</button>
        </div>
      </div>
      {!signedIn ? <p className="mt-3 text-[11px] text-slate-500"><Link href="/community/join" className="font-bold text-emerald-800 underline">Join the community</Link> to like or comment.</p> : null}
      {commentsOpen ? (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-black text-slate-900">{locale === 'hi' ? 'बातचीत' : 'Discussion'}</h3>
          {commentsLoading ? <p className="mt-3 text-xs text-slate-500">Loading comments…</p> : null}
          <div className="mt-3 space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-bold text-slate-800">{comment.author_name}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{comment.body}</p>
              </div>
            ))}
            {!commentsLoading && comments.length === 0 ? <p className="text-xs text-slate-500">{locale === 'hi' ? 'पहला कमेंट करें।' : 'Start the discussion with the first comment.'}</p> : null}
          </div>
          {signedIn ? (
            <form onSubmit={submitComment} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor={'comment-' + idea.id}>Comment</label>
              <input id={'comment-' + idea.id} value={commentText} onChange={(event) => setCommentText(event.target.value)}
                maxLength={1200} placeholder={locale === 'hi' ? 'अपना कमेंट लिखें…' : 'Write a comment…'}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
              <button type="submit" disabled={busy || !commentText.trim()} className="rounded-xl bg-slate-950 px-5 py-3 text-xs font-bold text-white disabled:opacity-50">{locale === 'hi' ? 'भेजें' : 'Post comment'}</button>
            </form>
          ) : null}
          {commentError ? <p className="mt-2 text-xs text-red-600">{commentError}</p> : null}
        </div>
      ) : null}
    </article>
  )
}

export function CommunityHub({
  topics,
  signedIn,
  userName,
  locale = 'en',
}: {
  topics: Topic[]
  signedIn: boolean
  userName?: string
  locale?: 'en' | 'hi'
}) {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [sort, setSort] = useState<'recent' | 'popular' | 'following'>('recent')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState(topics[0]?.slug || '')
  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState('')
  const [notice, setNotice] = useState('')

  const loadFeed = useCallback(async (
    targetSort: 'recent' | 'popular' | 'following' = sort,
    targetPage = 1,
    append = false,
  ) => {
    if (append) setLoadingMore(true)
    else {
      setLoading(true)
      setError('')
    }
    try {
      const response = await fetch('/api/community/ideas?sort=' + targetSort + '&page=' + targetPage, { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not load ideas.')
      setIdeas((current) => append ? [...current, ...(data.ideas || [])] : (data.ideas || []))
      setPage(Number(data.page || targetPage))
      setTotalPages(Number(data.totalPages || 1))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load ideas.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [sort])

  useEffect(() => { void loadFeed(sort, 1, false) }, [loadFeed, sort])

  const publishIdea = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!signedIn || posting) return
    setPosting(true)
    setPostError('')
    setNotice('')
    try {
      const response = await fetch('/api/community/ideas', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, category }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not publish your idea.')
      setTitle('')
      setBody('')
      setNotice(locale === 'hi' ? 'आपका आइडिया प्रकाशित हो गया।' : 'Your idea has been shared with the community.')
      setSort('recent')
      if (sort === 'recent') await loadFeed('recent', 1, false)
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Could not publish your idea.')
    } finally {
      setPosting(false)
    }
  }

  const loadMore = () => { if (page < totalPages && !loadingMore) void loadFeed(sort, page + 1, true) }

  const updateLike = (id: string, liked: boolean, likes: number) => {
    setIdeas((items) => items.map((item) => item.id === id ? { ...item, liked_by_me: liked, likes } : item))
  }

  const updateViews = (id: string, views: number) => {
    setIdeas((items) => items.map((item) => item.id === id ? { ...item, views } : item))
  }

  const updateCommentCount = (id: string, comments: number) => {
    setIdeas((items) => items.map((item) => item.id === id ? { ...item, comments } : item))
  }

  const strings = locale === 'hi'
    ? {
        eyebrow: 'Startup Media / समुदाय',
        heading: 'आइडिया साझा करें। मिलकर आगे बढ़ें।',
        intro: 'संस्थापकों, बिल्डर्स और बिज़नेस उत्साही लोगों से जुड़ें। अपना आइडिया साझा करें और उपयोगी सुझाव पाएं।',
        compose: 'अपना स्टार्टअप आइडिया साझा करें',
        title: 'आइडिया का शीर्षक',
        body: 'समस्या, समाधान और किसकी मदद होगी—बताएं।',
        topic: 'विषय चुनें',
        submit: 'आइडिया साझा करें',
        recent: 'नए आइडिया',
        popular: 'सबसे लोकप्रिय',
        following: 'मेरे पसंदीदा विषय',
        empty: 'अभी कोई आइडिया नहीं है। पहला आइडिया साझा करें।',
      }
    : {
        eyebrow: 'Startup Media / Community',
        heading: 'Share an idea. Build it together.',
        intro: 'Meet founders, builders and business enthusiasts. Share a startup idea, get feedback and find potential collaborators.',
        compose: 'Share your startup idea',
        title: 'Idea title',
        body: 'Explain the problem, your solution and who it helps.',
        topic: 'Choose a topic',
        submit: 'Share idea',
        recent: 'Newest ideas',
        popular: 'Most liked',
        following: 'Following topics',
        empty: 'No ideas have been shared yet. Be the first to start a discussion.',
      }

  return (
    <main className="min-h-screen bg-[#f7f9f7] text-slate-950">
      <section className="bg-[#10251e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">{strings.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight tracking-[-0.05em] sm:text-5xl">{strings.heading}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-emerald-50/75">{strings.intro}</p>
          {signedIn ? <p className="mt-5 text-xs text-emerald-200">{locale === 'hi' ? 'स्वागत है' : 'Signed in as'} {userName || 'community member'}</p> : (
            <Link href="/community/join" className="mt-6 inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-black text-emerald-950 hover:bg-white">{locale === 'hi' ? 'समुदाय से जुड़ें' : 'Join the community'}</Link>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8">
        <div className="min-w-0 space-y-6">
          {signedIn ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-black">{strings.compose}</h2>
              <form onSubmit={publishIdea} className="mt-4 space-y-3">
                <label className="block text-xs font-bold text-slate-600" htmlFor="idea-title">{strings.title}</label>
                <input id="idea-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required minLength={8}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
                <label className="block text-xs font-bold text-slate-600" htmlFor="idea-body">{strings.body}</label>
                <textarea id="idea-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={3000} minLength={30} required rows={4}
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-emerald-700" />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <label htmlFor="idea-topic" className="text-xs font-bold text-slate-600">{strings.topic}</label>
                    <select id="idea-topic" value={category} onChange={(event) => setCategory(event.target.value)}
                      className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700">
                      {topics.map((topic) => <option key={topic.slug} value={topic.slug}>{topic.title}</option>)}
                    </select>
                  </div>
                  <button type="submit" disabled={posting || !category || title.trim().length < 8 || body.trim().length < 30}
                    className="rounded-full bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50">
                    {posting ? (locale === 'hi' ? 'शेयर हो रहा है…' : 'Sharing…') : strings.submit}
                  </button>
                </div>
              </form>
              {postError ? <p className="mt-3 text-xs text-red-600">{postError}</p> : null}
              {notice ? <p className="mt-3 text-xs font-semibold text-emerald-800" role="status">{notice}</p> : null}
            </section>
          ) : (
            <section className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
              <h2 className="text-lg font-black text-slate-950">{strings.compose}</h2>
              <p className="mt-2 text-sm text-slate-600">{locale === 'hi' ? 'आइडिया पोस्ट करने, पसंद करने और कमेंट करने के लिए अकाउंट बनाएं।' : 'Create a free community account to post ideas, like projects and join discussions.'}</p>
              <Link href="/community/join" className="mt-4 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white">{locale === 'hi' ? 'अकाउंट बनाएं' : 'Create account / Sign in'}</Link>
            </section>
          )}

          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">COMMUNITY FEED</p>
                <h2 className="mt-1 text-2xl font-black">{locale === 'hi' ? 'लोग क्या बना रहे हैं' : 'What people are building'}</h2>
              </div>
              <div className="flex rounded-full border border-slate-200 bg-white p-1">
                <button type="button" onClick={() => setSort('recent')} className={'rounded-full px-3 py-2 text-xs font-bold ' + (sort === 'recent' ? 'bg-slate-950 text-white' : 'text-slate-600')}>{strings.recent}</button>
                <button type="button" onClick={() => setSort('popular')} className={'rounded-full px-3 py-2 text-xs font-bold ' + (sort === 'popular' ? 'bg-slate-950 text-white' : 'text-slate-600')}>{strings.popular}</button>
                {signedIn ? <button type="button" onClick={() => setSort('following')} className={'rounded-full px-3 py-2 text-xs font-bold ' + (sort === 'following' ? 'bg-slate-950 text-white' : 'text-slate-600')}>{strings.following}</button> : null}
              </div>
            </div>
            {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading community ideas…</div> : null}
            {error ? <div className="rounded-2xl border border-red-100 bg-white p-6 text-sm text-red-600">{error}</div> : null}
            {!loading && !error && ideas.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{strings.empty}</div> : null}
            <div className="space-y-5">{ideas.map((idea) => <IdeaCard key={idea.id} idea={idea} topics={topics} signedIn={signedIn} locale={locale} onLike={updateLike} onView={updateViews} onCommentCount={updateCommentCount} />)}</div>
            {page < totalPages ? (
              <button type="button" onClick={loadMore} disabled={loadingMore}
                className="mt-6 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:border-emerald-700 disabled:opacity-50">
                {loadingMore ? (locale === 'hi' ? 'लोड हो रहा है…' : 'Loading…') : (locale === 'hi' ? 'और आइडिया लोड करें' : 'Load more ideas')}
              </button>
            ) : null}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">{locale === 'hi' ? 'आपकी पसंद' : 'Personalise your feed'}</p>
            <h2 className="mt-2 text-lg font-black">{locale === 'hi' ? 'अपने विषय चुनें' : 'Follow topics you care about'}</h2>
            <TopicPreferences topics={topics} signedIn={signedIn} locale={locale} />
          </section>
          {signedIn ? <PushSettings locale={locale} /> : (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-black">{locale === 'hi' ? 'नोटिफिकेशन पाएं' : 'Get topic alerts'}</h2>
              <p className="mt-2 text-xs leading-6 text-slate-500">{locale === 'hi' ? 'अलर्ट पाने के लिए कम्युनिटी अकाउंट में साइन इन करें।' : 'Sign in to choose topics and enable web push notifications.'}</p>
            </section>
          )}
        </aside>
      </div>
    </main>
  )
}

function TopicPreferences({ topics, signedIn, locale }: { topics: Topic[]; signedIn: boolean; locale: 'en' | 'hi' }) {
  const [selected, setSelected] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!signedIn) return
    fetch('/api/community/preferences', { credentials: 'include' })
      .then(async (response) => {
        const body = await response.json()
        if (response.ok) setSelected(body.topics || [])
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true))
  }, [signedIn])

  const save = async () => {
    setSaving(true)
    setStatus('')
    try {
      const response = await fetch('/api/community/preferences', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics: selected }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Could not save preferences.')
      setSelected(body.topics || [])
      setStatus(locale === 'hi' ? 'पसंद सेव हो गई।' : 'Your topics have been saved.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save preferences.')
    } finally {
      setSaving(false)
    }
  }

  if (!signedIn) {
    return <p className="mt-3 text-xs leading-6 text-slate-500">{locale === 'hi' ? 'साइन इन करके अपना फीड पर्सनलाइज़ करें।' : 'Sign in to follow topics and personalise your feed.'}</p>
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => {
          const checked = selected.includes(topic.slug)
          return (
            <button key={topic.slug} type="button" disabled={!loaded}
              onClick={() => setSelected((current) => checked ? current.filter((item) => item !== topic.slug) : [...current, topic.slug])}
              className={'rounded-full border px-3 py-2 text-[11px] font-bold transition ' + (checked ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 text-slate-600 hover:border-emerald-700')}>
              {checked ? '✓ ' : '+ '}{topic.title}
            </button>
          )
        })}
      </div>
      <button type="button" onClick={save} disabled={!loaded || saving} className="mt-4 w-full rounded-xl bg-slate-950 px-4 py-3 text-xs font-bold text-white disabled:opacity-50">
        {saving ? 'Saving…' : (locale === 'hi' ? 'विषय सेव करें' : 'Save topics')}
      </button>
      {status ? <p className="mt-2 text-[11px] text-slate-500" role="status">{status}</p> : null}
    </div>
  )
}
