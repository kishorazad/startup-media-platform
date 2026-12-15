'use client'

import { useCallback, useEffect, useState } from 'react'

type Status = 'pending' | 'approved' | 'rejected' | 'hidden' | 'all'
type Idea = {
  id: string; title: string; body: string; category_slug: string; status: Status
  created_at: string; author_name: string; author_email: string
  looking_for_team: boolean; skills_needed: string[]; likes: number; comments: number; views: number
  reviewed_at?: string | null; moderation_note?: string | null; reviewer_name?: string
}
type Reader = {
  id: string; name: string; email: string; created_at: string; interests: string[]
  news_views: number; idea_views: number; ideas_shared: number; comments: number
}
type Analytics = {
  summary: Record<string, number>
  topics: Array<{ slug: string; followers: number }>
  readers: Reader[]
  topIdeas: Array<{ id: string; title: string; category_slug: string; status: string; author_name: string; views: number; likes: number; comments: number }>
  anonymousViewsNote: string
}
const tabs: Array<{ value: Status | 'audience'; label: string }> = [
  { value: 'pending', label: 'Pending review' }, { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' }, { value: 'hidden', label: 'Hidden' },
  { value: 'audience', label: 'Audience insights' },
]
function Metric({ label, value }: { label: string; value?: number }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4">
    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
    <p className="mt-2 text-2xl font-black tabular-nums text-slate-950">{Number(value || 0).toLocaleString('en-IN')}</p>
  </div>
}
export function CommunityAdminDashboard({ initialTab = 'pending' }: { initialTab?: string }) {
  const [tab, setTab] = useState<Status | 'audience'>(tabs.some((x) => x.value === initialTab) ? initialTab as Status | 'audience' : 'pending')
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadQueue = useCallback(async (status: Status) => {
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/community/moderation?status=' + status, { credentials: 'include', cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not load submissions.')
      setIdeas(body.ideas || []); setCounts(body.counts || {})
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load submissions.') }
    finally { setLoading(false) }
  }, [])
  const loadAudience = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/community/analytics', { credentials: 'include', cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not load audience insights.')
      setAnalytics(body)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load audience insights.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => {
    if (tab === 'audience') void loadAudience()
    else void loadQueue(tab)
  }, [tab, loadAudience, loadQueue])

  const decide = async (idea: Idea, status: 'approved' | 'rejected' | 'hidden') => {
    const note = (notes[idea.id] || '').trim()
    if (status === 'rejected' && note.length < 5) { setError('Add a short reason before rejecting.'); return }
    setBusy(idea.id); setError(''); setNotice('')
    try {
      const res = await fetch('/api/community/moderation', {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ideaId: idea.id, status, note }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Could not update submission.')
      setNotice('Idea ' + status + '. The decision has been logged.')
      await loadQueue(tab === 'audience' ? 'pending' : tab)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update submission.') }
    finally { setBusy('') }
  }

  return <main className="min-h-screen bg-[#f6f8f6]">
    <header className="bg-[#10251e] px-4 py-9 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-emerald-300">STARTUP MEDIA / STAFF WORKSPACE</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tight sm:text-4xl">Community review & audience</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/75">Approve founder ideas before publication and understand the topics readers follow.</p></div>
          <a href="/admin" className="rounded-full border border-white/30 px-4 py-2 text-xs font-bold">Payload admin ↗</a>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2">
        {tabs.map((item) => <button key={item.value} type="button" onClick={() => setTab(item.value)}
          className={'whitespace-nowrap rounded-xl px-4 py-3 text-xs font-bold ' + (tab === item.value ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:bg-slate-100')}>
          {item.label}{item.value === 'pending' ? ' (' + (counts.pending || 0) + ')' : ''}
        </button>)}
      </div>
      {error ? <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      {tab === 'audience' ? <section className="mt-6 space-y-6">
        {loading && !analytics ? <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading reader insights…</p> : null}
        {analytics ? <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Registered readers" value={analytics.summary.registered_readers}/>
            <Metric label="New readers / 30d" value={analytics.summary.new_readers_30d}/>
            <Metric label="News views / 30d" value={analytics.summary.news_views_30d}/>
            <Metric label="Idea views / 30d" value={analytics.summary.idea_views_30d}/>
            <Metric label="Signed-in news readers / 30d" value={analytics.summary.readers_of_news_30d}/>
            <Metric label="Unique news visitors / 30d" value={analytics.summary.unique_news_visitors_30d}/>
            <Metric label="Ideas awaiting approval" value={analytics.summary.ideas_pending}/>
            <Metric label="Ideas approved" value={analytics.summary.ideas_approved}/>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-black">Reader interests</h2>
              <p className="mt-1 text-xs text-slate-500">Topics readers have explicitly followed.</p>
              <div className="mt-4 space-y-3">{analytics.topics.map((topic) => <div key={topic.slug}>
                <div className="flex justify-between text-xs"><span className="font-semibold text-slate-700">{topic.slug}</span><b className="tabular-nums text-emerald-800">{topic.followers}</b></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-700" style={{ width: Math.max(3, topic.followers / Math.max(1, analytics.topics[0]?.followers || 1) * 100) + '%' }}/></div>
              </div>)}
              {!analytics.topics.length ? <p className="text-xs text-slate-500">No topic preferences saved yet.</p> : null}</div>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-black">Top community ideas</h2>
              <div className="mt-4 space-y-3">{analytics.topIdeas.map((idea) => <div key={idea.id} className="flex flex-wrap justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-bold">{idea.title}</p><p className="mt-1 text-[10px] text-slate-500">{idea.author_name} · {idea.category_slug} · {idea.status}</p></div>
                <span className="text-[11px] tabular-nums text-slate-600">{idea.views} views · {idea.likes} likes</span>
              </div>)}</div>
            </section>
          </div>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-black">Registered audience</h2>
              <p className="mt-1 text-xs text-slate-500">Accounts, interests and identified in-app activity. Anonymous visits remain aggregate-only.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr>
                <th className="px-4 py-3">Reader</th><th className="px-4 py-3">Interests</th><th className="px-4 py-3">News views</th><th className="px-4 py-3">Idea views</th><th className="px-4 py-3">Ideas / comments</th><th className="px-4 py-3">Joined</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">{analytics.readers.map((reader) => <tr key={reader.id}>
                <td className="px-4 py-3"><p className="font-bold">{reader.name}</p><p className="mt-1 text-[10px] text-slate-500">{reader.email}</p></td>
                <td className="max-w-[260px] px-4 py-3 text-slate-600">{reader.interests.length ? reader.interests.join(', ') : 'Not selected'}</td>
                <td className="px-4 py-3 tabular-nums">{reader.news_views}</td><td className="px-4 py-3 tabular-nums">{reader.idea_views}</td>
                <td className="px-4 py-3 tabular-nums">{reader.ideas_shared} / {reader.comments}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{new Date(reader.created_at).toLocaleDateString('en-IN')}</td>
              </tr>)}</tbody>
            </table>{!analytics.readers.length ? <p className="p-6 text-xs text-slate-500">No reader accounts yet.</p> : null}</div>
            <p className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">{analytics.anonymousViewsNote}</p>
          </section>
        </> : null}
      </section> : <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-black">{tab === 'pending' ? 'Ideas awaiting approval' : tab[0].toUpperCase() + tab.slice(1) + ' ideas'}</h2>
            <p className="mt-1 text-xs text-slate-500">Only approved ideas appear in the public community feed.</p></div>
          <button type="button" onClick={() => void loadQueue(tab)} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold">Refresh</button>
        </div>
        {loading ? <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading ideas…</p> : null}
        {!loading && ideas.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">No {tab} submissions.</div> : null}
        <div className="space-y-4">{ideas.map((idea) => <article key={idea.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase text-emerald-800">{idea.category_slug}</span><span className="text-[10px] uppercase text-slate-400">{idea.status} · {new Date(idea.created_at).toLocaleString('en-IN')}</span></div>
          <h3 className="mt-4 text-xl font-black">{idea.title}</h3><p className="mt-2 text-[11px] text-slate-500">By {idea.author_name} · {idea.author_email}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{idea.body}</p>
          {idea.looking_for_team ? <p className="mt-3 text-xs text-emerald-800">Looking for teammates · {(idea.skills_needed || []).join(', ')}</p> : null}
          <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500"><span>{idea.views} views</span><span>{idea.likes} likes</span><span>{idea.comments} comments</span>{idea.reviewer_name ? <span>Reviewed by {idea.reviewer_name}</span> : null}</div>
          <label htmlFor={'moderation-note-' + idea.id} className="mt-4 block text-xs font-bold text-slate-600">Internal note / rejection reason</label>
          <textarea id={'moderation-note-' + idea.id} value={notes[idea.id] ?? idea.moderation_note ?? ''} onChange={(e) => setNotes((state) => ({ ...state, [idea.id]: e.target.value }))} rows={2} maxLength={1000} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs"/>
          {idea.status === 'pending' ? <div className="mt-4 flex justify-end gap-2">
            <button type="button" disabled={busy === idea.id} onClick={() => void decide(idea, 'rejected')} className="rounded-full border border-red-200 px-4 py-2.5 text-xs font-bold text-red-700">Reject</button>
            <button type="button" disabled={busy === idea.id} onClick={() => void decide(idea, 'approved')} className="rounded-full bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white">{busy === idea.id ? 'Saving…' : 'Approve & publish'}</button>
          </div> : <div className="mt-4 flex justify-end gap-2">
            {idea.status !== 'hidden' ? <button type="button" disabled={busy === idea.id} onClick={() => void decide(idea, 'hidden')} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Hide</button> : null}
            {idea.status !== 'approved' ? <button type="button" disabled={busy === idea.id} onClick={() => void decide(idea, 'approved')} className="rounded-full bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Approve & publish</button> : null}
          </div>}
        </article>)}</div>
      </section>}
    </div>
  </main>
}
