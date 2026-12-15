import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Video } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

export default async function VideoDetailPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'videos', depth: 1, draft: false, limit: 1, overrideAccess: false,
    where: { slug: { equals: slug }, _status: { equals: 'published' } },
  })
  const video = result.docs[0] as Video | undefined
  if (!video) notFound()

  const safeId = video.videoId && /^[\w-]{6,20}$/.test(video.videoId) ? video.videoId : null
  const embedURL = safeId
    ? video.provider === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${safeId}`
      : `https://player.vimeo.com/video/${safeId}`
    : null
  const jsonLD = {
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: video.title, description: video.description || video.title,
    thumbnailUrl: video.thumbnailUrl ? [video.thumbnailUrl] : [],
    uploadDate: video.publishedAt || undefined,
    embedUrl: embedURL || undefined, contentUrl: video.videoUrl || undefined,
    publisher: { '@type': 'Organization', name: 'Startup Media' },
  }
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLD).replace(/</g, '\\u003c') }} />
      <Link href="/videos" className="text-xs font-bold uppercase tracking-wider text-emerald-800 hover:text-slate-950">← All videos</Link>
      <p className="mt-8 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-800">{video.channelName || 'Startup Media'} / {video.videoType}</p>
      <h1 className="mt-3 max-w-4xl text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-5xl">{video.title}</h1>
      {embedURL ? (
        <div className="mt-8 aspect-video overflow-hidden rounded-2xl bg-slate-950">
          <iframe src={embedURL} title={video.title} className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      ) : (
        <div className="mt-8 flex aspect-video items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-800 text-white">
          <div className="text-center"><p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300">Video scheduled</p><p className="mt-2 text-lg font-bold">The player appears when an embed ID is added.</p></div>
        </div>
      )}
      {video.description ? <p className="mt-7 max-w-3xl whitespace-pre-line text-base leading-8 text-slate-600">{video.description}</p> : null}
      {video.videoUrl ? <a href={video.videoUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex text-sm font-bold text-emerald-800">Watch on original channel ↗</a> : null}
    </main>
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return { title: `${slug.replace(/-/g, ' ')} | Startup Media Video` }
}
