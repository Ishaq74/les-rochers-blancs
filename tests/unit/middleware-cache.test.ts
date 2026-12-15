import { describe, expect, it } from 'vitest';
import { cacheControlFor, cacheDecisionFor } from '@/core/freshness';

describe('middleware cache decisions', () => {
  it('caches immutable public assets for a long time in production', () => {
    for (const path of [
      '/_astro/index.abc123.js',
      '/images/fallback/hotel.jpg',
      '/videos/video.mp4',
      '/favicon.ico',
      '/icon-192.png',
      '/icon-512.png',
    ]) {
      expect(cacheDecisionFor(path)).toBe('immutable');
      expect(cacheControlFor(cacheDecisionFor(path))).toBe(
        'public, max-age=31536000, immutable',
      );
    }
  });

  it('revalidates HTML and does not treat uploads as immutable', () => {
    expect(cacheDecisionFor('/fr/chambres')).toBe('revalidate');
    expect(cacheDecisionFor('/uploads/photo.jpg')).toBe('revalidate');
    expect(cacheControlFor('revalidate')).toBe('no-cache, must-revalidate');
  });

  it('never caches authenticated, admin or failed responses', () => {
    for (const path of ['/admin/hotel', '/api/admin/invoices', '/api/account/documents', '/_actions/saveRoom', '/fr/compte']) {
      expect(cacheDecisionFor(path, { isPrivate: true })).toBe('no-store');
    }
    expect(cacheDecisionFor('/images/hotel.jpg', { status: 404 })).toBe('no-store');
    expect(cacheControlFor('no-store')).toBe('private, no-store');
  });

  it('does not pin assets in development', () => {
    expect(cacheDecisionFor('/_astro/index.abc123.js', { isDev: true })).toBe('revalidate');
    expect(cacheDecisionFor('/favicon.ico', { isDev: true, isPrivate: true })).toBe('no-store');
  });
});
