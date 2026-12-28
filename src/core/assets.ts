/**
 * Resolves public asset paths cleanly under Vite's configured BASE_URL
 * (works on localhost, GitHub Pages /<repo>/, Vercel, or any subpath).
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || './';
  const cleanPath = path.replace(/^\/+/, '');
  return `${base.endsWith('/') ? base : `${base}/`}${cleanPath}`;
}
