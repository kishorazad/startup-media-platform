const serverHostname = (() => {
  const configured = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.NEXT_PUBLIC_SERVER_URL
  if (!configured) return null
  try {
    return new URL(configured.startsWith('http') ? configured : `https://${configured}`).hostname
  } catch {
    return null
  }
})()

/** Allow built-in image resizing only for hosts configured in next.config.ts. */
export function isOptimizedImageSource(source: string): boolean {
  if (source.startsWith('/')) return true
  try {
    const url = new URL(source)
    const hostname = url.hostname.toLowerCase()
    return url.protocol === 'https:' && (
      hostname === serverHostname ||
      hostname.endsWith('.public.blob.vercel-storage.com') ||
      hostname === 'i.ytimg.com' ||
      hostname === 'i.vimeocdn.com' ||
      hostname === 'images.unsplash.com' ||
      hostname === 'openweathermap.org'
    )
  } catch {
    return false
  }
}
