export const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
}

export const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store'
}

export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
])

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024 // 10 MB

export const CLOUDINARY_IMAGE_TRANSFORMATION = [
  { width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'webp' }
]

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Invalid image type. Allowed: JPG, PNG, WebP, GIF, AVIF.'
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    return 'Image size must be between 1 byte and 10 MB.'
  }
  return null
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}