/**
 * Unsplash photo served through our own Next.js image optimizer (/_next/image).
 * The server fetches and caches the file, so visitors never connect to Unsplash
 * and their IP address is not sent to a third party (GDPR).
 * `width` must be one of Next's default device sizes (640, 750, 828, 1080, 1200, 1920…).
 */
export function unsplash(photoId: string, width: 640 | 750 | 828 | 1080 | 1200 | 1920 = 828): string {
  const source = `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=80`;
  return `/_next/image?url=${encodeURIComponent(source)}&w=${width}&q=75`;
}
