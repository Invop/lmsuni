export type ParsedVideo = {
  provider: 'youtube' | 'vimeo'
  id: string
  /** URL для <iframe> вбудованого плеєра */
  embedUrl: string
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

const YOUTUBE_ID = /^[\w-]{11}$/
const VIMEO_ID = /^\d+$/

const youtube = (id: string | undefined | null): ParsedVideo | null =>
  id && YOUTUBE_ID.test(id)
    ? { provider: 'youtube', id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` }
    : null

const vimeo = (id: string | undefined | null): ParsedVideo | null =>
  id && VIMEO_ID.test(id)
    ? { provider: 'vimeo', id, embedUrl: `https://player.vimeo.com/video/${id}` }
    : null

/** Розбирає посилання YouTube або Vimeo. Будь-що інше дає null. */
export const parseVideoUrl = (input: string | null | undefined): ParsedVideo | null => {
  if (!input) return null

  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  const host = url.hostname.toLowerCase()
  const segments = url.pathname.split('/').filter(Boolean)

  if (YOUTUBE_HOSTS.has(host)) {
    if (host === 'youtu.be') return youtube(segments[0])
    if (segments[0] === 'watch') return youtube(url.searchParams.get('v'))
    if (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') {
      return youtube(segments[1])
    }
    return null
  }

  if (VIMEO_HOSTS.has(host)) {
    if (host === 'player.vimeo.com') return segments[0] === 'video' ? vimeo(segments[1]) : null
    return vimeo(segments.at(-1))
  }

  return null
}

export const isVideoUrl = (input: string | null | undefined): boolean =>
  parseVideoUrl(input) !== null
