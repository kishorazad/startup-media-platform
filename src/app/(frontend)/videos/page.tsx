import type { Metadata } from 'next'
import type { Where } from 'payload'
import Image from 'next/image'
import Link from 'next/link'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Category, Video } from '@/payload-types'
import { Pagination } from '@/components/Pagination'
import { notFound } from 'next/navigation'
import { isOptimizedImageSource } from '@/utilities/isOptimizedImage'
import { ThreeDStoryRail } from '@/components/ThreeDStoryRail'

type Props = { searchParams: Promise<{ type?: string; category?: string; lang?: string; page?: string }> }

const labels = {
  en: { title: 'Watch the people building tomorrow.', intro: 'Founder conversations, technology explainers, event coverage and partner-channel videos.', all: 'All videos', interviews: 'Interviews', explainers: 'Explainers', events: 'Events', podcasts: 'Podcasts', shorts: 'Shorts', noVideos: 'Your video desk is ready.', add: 'Add a video', allTopics: 'All topics' },
  hi: { title: 'भविष्य बनाने वालों की बातचीत और कहानियाँ देखें।', intro: 'संस्थापक इंटरव्यू, टेक्नोलॉजी एक्सप्लेनर, इवेंट कवरेज और पार्टनर चैनल वीडियो।', all: 'सभी वीडियो', interviews: 'इंटरव्यू', explainers: 'एक्सप्लेनर', events: 'इवेंट', podcasts: 'पॉडकास्ट', shorts: 'शॉर्ट्स', noVideos: 'आपका वीडियो डेस्क तैयार है।', add: 'वीडियो जोड़ें', allTopics: 'सभी विषय' },
} as const

const hindiCategories: Record<string, string> = {
  startups: 'स्टार्टअप', funding: 'फंडिंग', technology: 'टेक्नोलॉजी', business: 'बिज़नेस',
  leadership: 'लीडरशिप', 'founder-stories': 'संस्थापक कहानियाँ',
  'artificial-intelligence': 'आर्टिफिशियल इंटेलिजेंस', fintech: 'फिनटेक', saas: 'सास',
  healthtech: 'हेल्थटेक', 'climate-tech': 'क्लाइमेट टेक', ecommerce: 'ई-कॉमर्स',
  marketing: 'मार्केटिंग', 'policy-regulation': 'नीति और नियमन', 'social-impact': 'सामाजिक प्रभाव',
  'women-in-business': 'महिलाएँ और कारोबार', 'startup-ecosystem': 'स्टार्टअप इकोसिस्टम', founder: 'संस्थापक',
}

function VideoCard({ video, locale }: { video: Video; locale: 'en' | 'hi' }) {
  const thumbnail = video.thumbnailUrl || (video.provider === 'youtube' && video.videoId
    ? `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`
    : null)
  const categories = (video.categories || []).flatMap((item) =>
    typeof item === 'object' && item ? [{ title: item.title, slug: item.slug }] : [],
  )
  return (
    <article className="group">
      <Link href={`/videos/${video.slug}?lang=${locale}`} className="block">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-900">
          {thumbnail ? <Image src={thumbnail} alt={video.title} fill unoptimized={!isOptimizedImageSource(thumbnail)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px" className="object-cover transition duration-500 group-hover:scale-[1.03]" /> : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-800 text-sm font-bold text-white">STARTUP MEDIA / VIDEO</div>
          )}
          <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{video.videoType}</span>
        </div>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-emerald-800">{video.channelName || 'Startup Media'}</p>
        <h2 className="mt-1 text-lg font-extrabold leading-snug text-slate-950 group-hover:text-emerald-800">{video.title}</h2>
        {categories.length ? <p className="mt-2 text-[11px] text-slate-500">{categories.map((item) => locale === 'hi' ? hindiCategories[item.slug] || item.title : item.title).join(' · ')}</p> : null}
      </Link>
    </article>
  )
}

export default async function VideosPage({ searchParams }: Props) {
  const { type, category, lang, page: pageParam } = await searchParams
  const page = pageParam ? Number(pageParam) : 1
  if (!Number.isInteger(page) || page < 1) notFound()
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const text = labels[locale]
  const payload = await getPayload({ config: configPromise })

  const categoriesResult = await payload.find({ collection: 'categories', depth: 0, limit: 30, overrideAccess: false, sort: 'title' })
  const categories = categoriesResult.docs as Category[]
  const categoryID = category ? categories.find((item) => item.slug === category)?.id : undefined
  if (category && categoryID === undefined) notFound()
  const conditions: Where[] = [{ _status: { equals: 'published' } }]
  if (type) conditions.push({ videoType: { equals: type } })
  if (categoryID !== undefined) conditions.push({ categories: { contains: categoryID } })

  const result = await payload.find({
    collection: 'videos', depth: 1, draft: false, fallbackLocale: 'en', locale,
    limit: 24, page, overrideAccess: false, sort: '-publishedAt', where: { and: conditions },
  })
  if (page > result.totalPages && result.totalPages > 0) notFound()
  const videos = result.docs as Video[]
  const typeFilters = [
    { label: text.all, value: '' }, { label: text.interviews, value: 'interview' },
    { label: text.explainers, value: 'explainer' }, { label: text.events, value: 'event' },
    { label: text.podcasts, value: 'podcast' }, { label: text.shorts, value: 'short' },
  ]

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <section className="border-b border-slate-200 bg-[#10251e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">Startup Media / Watch</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">{text.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-emerald-50/75">{text.intro}</p>
          <div className="mt-5 flex gap-3 text-xs font-bold text-emerald-300">
            <Link href="/videos?lang=en">EN</Link><span className="text-emerald-100/40">|</span><Link href="/videos?lang=hi">हिंदी</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="Video types">
          {typeFilters.map((filter) => {
            const params = new URLSearchParams()
            if (filter.value) params.set('type', filter.value)
            if (category) params.set('category', category)
            params.set('lang', locale)
            return <Link key={filter.value} href={`/videos?${params.toString()}`} className={`rounded-full border px-4 py-2 text-xs font-bold ${(type || '') === filter.value ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 text-slate-700 hover:border-emerald-700'}`}>{filter.label}</Link>
          })}
        </nav>
        <nav className="mb-9 flex flex-wrap gap-2" aria-label="Video categories">
          <Link href={`/videos?lang=${locale}`} className={`rounded-full border px-3 py-2 text-[11px] font-bold ${!category ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{text.allTopics}</Link>
          {categories.map((item) => {
            const selected = item.slug === category
            const name = locale === 'hi' ? hindiCategories[item.slug] || item.title : item.title
            const params = new URLSearchParams()
            params.set('category', item.slug)
            if (type) params.set('type', type)
            params.set('lang', locale)
            return <Link key={item.id} href={`/videos?${params.toString()}`} className={`rounded-full border px-3 py-2 text-[11px] font-bold ${selected ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 text-slate-600 hover:border-emerald-700'}`}>{name}</Link>
          })}
        </nav>
        {videos.length ? (
          <>
            <ThreeDStoryRail
              label={text.title}
              locale={locale}
              items={videos.map((video) => ({
                id: String(video.id),
                href: '/videos/' + video.slug + '?lang=' + locale,
                title: video.title,
                description: video.description,
                imageUrl: video.thumbnailUrl || (video.provider === 'youtube' && video.videoId ? 'https://i.ytimg.com/vi/' + video.videoId + '/hqdefault.jpg' : undefined),
                imageAlt: video.title,
                category: video.videoType,
                meta: video.channelName || 'Startup Media',
              }))}
            />
            {result.totalPages > 1 ? <Pagination page={result.page || page} totalPages={result.totalPages} basePath="/videos" locale={locale} filters={{ type: type || '', category: category || '' }} /> : null}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <h2 className="text-2xl font-black">{text.noVideos}</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-600">{locale === 'hi' ? 'एडमिन पैनल से YouTube या Vimeo वीडियो जोड़ें, या Newsroom → News Sources में चैनल सेट करें। इम्पोर्ट किए गए वीडियो समीक्षा के लिए ड्राफ्ट में आएँगे।' : 'Add a YouTube or Vimeo video from the admin panel, or configure a partner YouTube channel in Newsroom → News Sources. Imported channel videos arrive as drafts for editorial approval.'}</p>
            <Link href="/admin/collections/videos/create" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white">{text.add}</Link>
          </div>
        )}
      </section>
    </main>
  )
}

export const metadata: Metadata = {
  title: 'Videos | Startup Media',
  description: 'Watch founder interviews, startup explainers, technology and business coverage.',
}
