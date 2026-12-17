import type { APIRoute } from 'astro';
import { readFile, stat } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import sharp from 'sharp';
import { findStoredUploadAbsolutePath, normalizeUploadRelativePath } from '@/core/uploads';

export const prerender = false;

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
};

function getMimeType(filePath: string): string {
  return MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

function isInlineSafeMimeType(mimeType: string): boolean {
  return ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType);
}

async function serveUpload(rawPath: string | undefined, url: URL): Promise<Response> {
  if (!rawPath) {
    return new Response('Not found', { status: 404 });
  }

  let relativePath: string;
  try {
    relativePath = normalizeUploadRelativePath(rawPath);
  } catch {
    return new Response('Invalid path', { status: 400 });
  }

  const absolutePath = await findStoredUploadAbsolutePath(relativePath);
  if (!absolutePath) {
    return new Response('Not found', { status: 404 });
  }

  const [buffer, fileStat] = await Promise.all([
    readFile(absolutePath),
    stat(absolutePath),
  ]);
  const mimeType = getMimeType(absolutePath);
  const inlineSafe = isInlineSafeMimeType(mimeType);

  let body: Uint8Array = buffer;
  let responseType = mimeType;

  const width = Number(url.searchParams.get('w'));
  const wantsWebp = url.searchParams.get('format') === 'webp';
  if (inlineSafe && (Number.isInteger(width) && width > 0 || wantsWebp)) {
    let pipeline = sharp(buffer);
    if (Number.isInteger(width) && width > 0) pipeline = pipeline.resize({ width, withoutEnlargement: true });
    body = wantsWebp ? await pipeline.webp().toBuffer() : await pipeline.toBuffer();
    if (wantsWebp) responseType = 'image/webp';
  }

  return new Response(new Uint8Array(body), {
    status: 200,
    headers: {
      'Content-Type': responseType,
      'Content-Length': String(body.byteLength),
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      'Content-Disposition': `${inlineSafe ? 'inline' : 'attachment'}; filename="${basename(absolutePath)}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export const GET: APIRoute = async ({ params, url }) => serveUpload(params.path, url);
export const HEAD: APIRoute = async ({ params, url }) => serveUpload(params.path, url);
