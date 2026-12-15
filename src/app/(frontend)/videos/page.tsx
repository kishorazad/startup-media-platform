import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Video } from '@/payload-types'

type Props = { searchParams: Promise<{ type?: string }> }

function VideoCard({ video }: { video: Video }) {
  const thumbnail = video.thumbnailUrl || (video.provider === 'youtube' && video.videoId
    ? `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`
    : null)
  return (
    <article className="group">
      <Link href={`/videos/${video.slug}`} className="block">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-900">
          {thumbnail ? <Image src={thumbnail} alt={video.title} fill unoptimized className="object-cover transition duration-500 group-hover:scale-[1.03]" /> : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-800 text-sm font-bold text-white">STARTUP MEDIA / VIDEO</div>
          )}
          <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{video.videoType}</span>
        </div>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-emerald-800">{video.channelName || 'Startup Media'}</p>
        <h2 className="mt-1 text-lg font-extrabold leading-snug text-slate-950 group-hover:text-emerald-800">{video.title}</h2>
      </Link>
    </article>
  )
}

export default async function VideosPage({ searchParams }: Props) {
  const { type } = await searchParams
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'videos', depth: 1, draft: false, limit: 40, overrideAccess: false, sort: '-publishedAt',
    ...(type ? { where: { videoType: { equals: type } } } : {}),
  })
  const videos = result.docs as Video[]
  const filters = [
    { label: 'All videos', value: '' }, { label: 'Interviews', value: 'interview' },
    { label: 'Explainers', value: 'explainer' }, { label: 'Events', value: 'event' },
    { label: 'Podcasts', value: 'podcast' }, { label: 'Shorts', value: 'short' },
  ]
  return (
    <main className="min-h-screen bg-white text-slate-950">
      <section className="border-b border-slate-200 bg-[#10251e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">Startup Media / Watch</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Watch the people building tomorrow.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-emerald-50/75">Founder conversations, technology explainers, event coverage and partner-channel videos.</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <nav className="mb-9 flex flex-wrap gap-2" aria-label="Video types">
          {filters.map((filter) => (
            <Link key={filter.value} href={filter.value ? `/videos?type=${filter.value}` : '/videos'} className={`rounded-full border px-4 py-2 text-xs font-bold ${(type || '') === filter.value ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 text-slate-700 hover:border-emerald-700'}`}>
              {filter.label}
            </Link>
          ))}
        </nav>
        {videos.length ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{videos.map((video) => <VideoCard key={video.id} video={video} />)}</div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <h2 className="text-2xl font-black">Your video desk is ready.</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-600">Add a YouTube or Vimeo video from the admin panel, or configure a partner YouTube channel in Newsroom → News Sources. Imported videos arrive as drafts for editorial approval.</p>
            <Link href="/admin/collections/videos/create" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white">Add a video</Link>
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
