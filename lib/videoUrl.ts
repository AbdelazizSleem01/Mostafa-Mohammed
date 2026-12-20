export type VideoRenderKind = 'iframe' | 'video' | 'link'

export interface ParsedVideoUrl {
  valid: boolean
  platform: string
  kind: VideoRenderKind
  embedUrl: string | null
  thumbnailUrl: string | null
  youtubeId: string | null
  hostname: string
}

const DIRECT_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i

export function parseVideoUrl(rawUrl: string, embedType: 'embed' | 'link' = 'embed'): ParsedVideoUrl {
  const empty: ParsedVideoUrl = {
    valid: false,
    platform: 'Link',
    kind: 'link',
    embedUrl: null,
    thumbnailUrl: null,
    youtubeId: null,
    hostname: ''
  }

  if (!rawUrl) return empty

  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return empty
    }
  } catch {
    return empty
  }

  const url = parsed.toString()
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

  // YouTube (watch, youtu.be, shorts, embed, live)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  if (ytMatch?.[1]) {
    const id = ytMatch[1]
    return {
      valid: true,
      platform: 'YouTube',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?modestbranding=1&rel=0&controls=1&fs=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      youtubeId: id,
      hostname: host
    }
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/|manage\/videos\/)?(\d+)/)
  if (vimeoMatch?.[1]) {
    return {
      valid: true,
      platform: 'Vimeo',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // Dailymotion
  const dmMatch = url.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)/)
  if (dmMatch?.[1]) {
    return {
      valid: true,
      platform: 'Dailymotion',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // TikTok
  const ttMatch = url.match(/tiktok\.com\/.*\/video\/(\d+)/)
  if (ttMatch?.[1]) {
    return {
      valid: true,
      platform: 'TikTok',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://www.tiktok.com/embed/v2/${ttMatch[1]}`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // Instagram Reel / Post / TV
  const igMatch = url.match(/instagram\.com\/(reel|reels|p|tv)\/([a-zA-Z0-9_-]+)/)
  if (igMatch?.[2]) {
    const type = igMatch[1] === 'reels' ? 'reel' : igMatch[1]
    return {
      valid: true,
      platform: 'Instagram',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://www.instagram.com/${type}/${igMatch[2]}/embed`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // Facebook video / reel / fb.watch
  if (host.includes('facebook.com') || host === 'fb.watch') {
    return {
      valid: true,
      platform: 'Facebook',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // Google Drive
  const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (gdMatch?.[1]) {
    return {
      valid: true,
      platform: 'Google Drive',
      kind: embedType === 'link' ? 'link' : 'iframe',
      embedUrl: `https://drive.google.com/file/d/${gdMatch[1]}/preview`,
      thumbnailUrl: null,
      youtubeId: null,
      hostname: host
    }
  }

  // Direct video files or Cloudinary video URLs
  if (DIRECT_VIDEO_EXT.test(parsed.pathname) || url.includes('/video/upload/')) {
    let cloudinaryPoster: string | null = null
    if (host.includes('res.cloudinary.com') && url.includes('/video/upload/')) {
      cloudinaryPoster = url
        .replace('/video/upload/', '/video/upload/so_1,w_960,q_auto,f_jpg/')
        .replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg')
    }
    return {
      valid: true,
      platform: cloudinaryPoster ? 'Uploaded Video' : 'Direct Video',
      kind: embedType === 'link' ? 'link' : 'video',
      embedUrl: url,
      thumbnailUrl: cloudinaryPoster,
      youtubeId: null,
      hostname: host
    }
  }

  // Any other valid URL works cleanly as an external video link
  return {
    valid: true,
    platform: host || 'External Link',
    kind: 'link',
    embedUrl: null,
    thumbnailUrl: null,
    youtubeId: null,
    hostname: host
  }
}