import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const grid = read('src/modules/gallery/components/lists/GalleryGrid.astro');
const page = read('src/pages/[lang]/gallery/index.astro');

describe('gallery carousels', () => {
  it('uses the shared accessible carousel with responsive slide widths', () => {
    expect(grid).toContain('<Carousel');
    expect(grid).toContain('<CarouselContent>');
    expect(grid).toContain('<CarouselItem class="sm:basis-1/2 lg:basis-1/3">');
    expect(grid).toContain('<CarouselPrevious');
    expect(grid).toContain('<CarouselNext');
    expect(grid).toContain("t('carousel.previous', lang)");
    expect(grid).toContain("t('carousel.next', lang)");
  });

  it('places the video before every photo gallery', () => {
    const video = page.indexOf('<GalleryVideo lang={lang} />');
    const galleries = page.indexOf('galleries.map((section)');
    expect(video).toBeGreaterThan(-1);
    expect(galleries).toBeGreaterThan(video);
  });
});
