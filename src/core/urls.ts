// Une URL stockée en base peut être relative (upload local) ou absolue
// (legacy, CDN). Ne jamais concaténer l'origine sur une URL déjà absolue.
export function resolveAssetUrl(url: string, origin: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${origin}${url}`;
  return url;
}
