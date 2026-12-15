import Link from 'next/link'
import type { Post } from '@/payload-types'

export function BreakingNewsTicker({ posts, locale }: { posts: Post[]; locale: 'en' | 'hi' }) {
  const headlines = posts.slice(0, 8)
  const label = locale === 'hi' ? 'ताज़ा अपडेट' : 'Latest updates'

  if (!headlines.length) {
    return (
      <div className="flex min-h-20 items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <span className="shrink-0 rounded-full bg-emerald-800 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">{label}</span>
        <p className="text-sm text-slate-600">{locale === 'hi' ? 'नई खबरें जल्द यहाँ दिखाई देंगी।' : 'New newsroom headlines will appear here.'}</p>
      </div>
    )
  }

  const items = [...headlines, ...headlines]
  return (
    <section className="news-ticker flex min-h-20 min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-4" aria-label={label}>
      <span className="shrink-0 rounded-full bg-emerald-800 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">{label}</span>
      <div className="news-ticker-viewport min-w-0 flex-1 overflow-hidden" dir="ltr">
        <div className="news-ticker-track items-center gap-8">
          {items.map((post, index) => (
            <span className="flex shrink-0 items-center gap-3" key={String(post.id) + '-' + String(index)}>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <Link href={'/posts/' + post.slug + '?lang=' + locale} className="max-w-[22rem] truncate text-sm font-semibold text-slate-800 hover:text-emerald-800">
                {post.title}
              </Link>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
