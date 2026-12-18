import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const video = readFileSync(
  resolve(process.cwd(), 'src/components/starwind/video/Video.astro'),
  'utf8',
);

describe('shared native video accessibility', () => {
  it('does not emit an empty captions track', () => {
    expect(video).not.toMatch(/<track\s+kind=["']captions["']/);
  });
});
