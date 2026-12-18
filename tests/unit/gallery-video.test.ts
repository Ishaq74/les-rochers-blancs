import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '@/core/i18n';
import { translations } from '@/core/catalogue';
import { galleryI18n } from '@/modules/gallery/i18n';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const hero = read('src/modules/content/components/sections/HeroSection.astro');
const gallery = read('src/modules/gallery/components/lists/GalleryVideo.astro');
const page = read('src/pages/[lang]/gallery/index.astro');
const barrel = read('src/modules/gallery/components/lists/index.ts');
const scriptOf = (source: string) =>
  source.match(/<script>([\s\S]*?)<\/script>/)?.[1].replace(/\r\n/g, '\n').trim();

describe('gallery video i18n keys', () => {
  it('defines the video heading and shared play/pause labels in all four catalogues', () => {
    for (const lang of LOCALES) {
      const galleryNamespace = translations[lang]?.gallery as Record<string, unknown> | undefined;
      const heroNamespace = translations[lang]?.hero as Record<string, unknown> | undefined;
      expect(galleryNamespace?.video).toEqual(expect.any(String));
      expect(heroNamespace?.play).toEqual(expect.any(String));
      expect(heroNamespace?.pause).toEqual(expect.any(String));
      expect(t('gallery.video', lang)).not.toBe('gallery.video');
      expect(t('hero.play', lang)).not.toBe('hero.play');
      expect(t('hero.pause', lang)).not.toBe('hero.pause');
    }
  });

  it('uses the gallery module i18n seam and barrel from the public page', () => {
    expect(galleryI18n.video).toBe('gallery.video');
    expect(gallery).toContain('t(galleryI18n.video, lang)');
    expect(barrel).toContain("export { default as GalleryVideo } from './GalleryVideo.astro';");
    expect(page).toContain('GalleryGrid, GalleryVideo');
    expect(page).toContain('<GalleryVideo lang={lang} />');
  });
});

describe('video controls markup', () => {
  it('keeps the hero gradient decorative and exposes a focusable labelled control', () => {
    expect(hero).toContain('pointer-events-none absolute inset-0 bg-gradient-hero');
    expect(hero).toContain('aria-hidden="true"');
    for (const attribute of ['muted', 'loop', 'playsinline']) {
      expect(hero).toContain(attribute);
    }
    expect(hero).toContain("t('hero.play', lang)");
    expect(hero).toContain("t('hero.pause', lang)");
    expect(hero).toContain('<button');
    expect(hero).toContain('type="button"');
    expect(hero).toContain('data-video-toggle');
    expect(hero).toContain('aria-label={playLabel}');
    expect(hero).toContain('data-label-pause={pauseLabel}');
  });

  it('renders the shared video with a poster and a responsive control in the gallery module', () => {
    expect(gallery).toContain('<source src="/videos/video.mp4" type="video/mp4" />');
    expect(gallery).toContain("defaultImagesFor('restaurant')");
    expect(gallery).toContain('poster={poster}');
    expect(gallery).toContain('aspect-video');
    for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline']) {
      expect(gallery).toContain(attribute);
    }
    expect(gallery).toContain('data-gallery-video');
    expect(gallery).toContain('<button');
    expect(gallery).toContain('data-video-toggle');
    expect(gallery).toContain('aria-label={playLabel}');
    expect(gallery).toContain('mdi:play');
    expect(gallery).toContain('mdi:pause');
  });

  it('ships robust autoplay fallback logic in both components', () => {
    expect(scriptOf(hero)).toBeTruthy();
    expect(scriptOf(gallery)).toBeTruthy();
    for (const source of [hero, gallery]) {
      expect(source).toContain('video.muted = true');
      expect(source).toContain('video.play()');
      expect(source).toContain('video.pause()');
      expect(source).toContain("addEventListener('canplay'");
      expect(source).toContain('videoReady');
      expect(source).toContain("astro:page-load");
    }
  });

  it('keeps the hero video paused by default when reduced motion is requested', () => {
    const videoMarkup = hero.match(/<video[\s\S]*?<\/video>/)?.[0] ?? '';
    const script = scriptOf(hero) ?? '';
    expect(videoMarkup).not.toContain('autoplay');
    expect(script).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
    expect(script).toContain('const tryAutoplay = () =>');
    expect(script).toContain("video.addEventListener('canplay', tryAutoplay");
    expect(script).toContain("reducedMotion.addEventListener('change'");
    expect(script).toContain("root.dataset.autoplay = 'reduced-motion'");
  });
});
