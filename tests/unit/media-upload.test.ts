import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  mkdir: vi.fn(async () => undefined),
  writeFile: vi.fn(async () => undefined),
  unlink: vi.fn(async () => undefined),
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
}));

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {
    code: string;
    constructor(options: { code: string; message: string }) {
      super(options.message);
      this.code = options.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: { insert: mocks.insert } }));
vi.mock('node:fs/promises', () => ({
  mkdir: mocks.mkdir,
  writeFile: mocks.writeFile,
  unlink: mocks.unlink,
}));
vi.mock('@/core/uploads', () => ({
  getUploadsRoot: () => '/tmp/media-uploads',
  getUploadPublicUrl: (path: string) => `/uploads/${path}`,
  findStoredUploadAbsolutePath: vi.fn(),
}));

import { mediaActions, UPLOAD_FILES_FIELD } from '@/modules/media/actions';

const upload = mediaActions.uploadMedia;
const adminContext = { locals: { user: { id: 'admin-1', role: 'admin' } } } as never;
let inserted: Array<Record<string, unknown>>;

beforeEach(() => {
  vi.clearAllMocks();
  inserted = [];
  mocks.values.mockImplementation((value: Record<string, unknown>) => {
    inserted.push(value);
    return {
      returning: async () => [{ id: `media-${inserted.length}`, fileUrl: value.fileUrl }],
    };
  });
  mocks.insert.mockImplementation(() => ({ values: mocks.values }));
});

function makeFile(name: string, type: string, bytes: Uint8Array | number[] = [1, 2, 3]) {
  return new File(bytes, name, { type });
}

function inputFor(files: File[], folder = 'general') {
  return { [UPLOAD_FILES_FIELD]: files, folder, altText: undefined };
}

describe('uploadMedia action / media storage seam', () => {
  it('has one authoritative array field matching the admin form', () => {
    expect(UPLOAD_FILES_FIELD).toBe('files');
    expect(upload.input.shape).toHaveProperty(UPLOAD_FILES_FIELD);
    expect(upload.input.shape).not.toHaveProperty('file');
  });

  it('stores a single file and returns a reusable URL', async () => {
    const file = makeFile('chambre.jpg', 'image/jpeg');

    const result = await upload.handler(inputFor([file], 'rooms'), adminContext);

    expect(result.rejected).toEqual([]);
    expect(result.uploaded).toHaveLength(1);
    expect(result.uploaded[0]).toMatchObject({ filename: 'chambre.jpg', id: 'media-1' });
    expect(result.uploaded[0].fileUrl).toMatch(/^\/uploads\/rooms\/[0-9a-f-]+\.jpg$/);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({
      folder: 'rooms',
      originalFilename: 'chambre.jpg',
      fileType: 'image/jpeg',
      fileUrl: result.uploaded[0].fileUrl,
      uploadedBy: 'admin-1',
    });
    expect(mocks.mkdir).toHaveBeenCalledWith(join('/tmp/media-uploads', 'rooms'), { recursive: true });
    expect(mocks.writeFile).toHaveBeenCalledTimes(1);
  });

  it('stores several files individually in one batch', async () => {
    const files = [
      makeFile('a.jpg', 'image/jpeg'),
      makeFile('b.png', 'image/png'),
      makeFile('menu.pdf', 'application/pdf'),
    ];

    const result = await upload.handler(inputFor(files), adminContext);

    expect(result.rejected).toEqual([]);
    expect(result.uploaded.map((entry) => entry.filename)).toEqual([
      'a.jpg', 'b.png', 'menu.pdf',
    ]);
    expect(result.uploaded.map((entry) => entry.fileUrl)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^\/uploads\/general\//)]),
    );
    expect(new Set(result.uploaded.map((entry) => entry.fileUrl)).size).toBe(3);
    expect(mocks.writeFile).toHaveBeenCalledTimes(3);
    expect(inserted).toHaveLength(3);
  });

  it('rejects invalid files with readable reasons without blocking valid ones', async () => {
    const huge = makeFile('huge.png', 'image/png');
    Object.defineProperty(huge, 'size', { value: 11 * 1024 * 1024 });
    const files = [
      makeFile('a.jpg', 'image/jpeg'),
      makeFile('notes.txt', 'text/plain'),
      huge,
      makeFile('menu.pdf', 'application/pdf'),
    ];

    const result = await upload.handler(inputFor(files, 'blog'), adminContext);

    expect(result.uploaded.map((entry) => entry.filename)).toEqual(['a.jpg', 'menu.pdf']);
    expect(inserted).toHaveLength(2);
    expect(mocks.writeFile).toHaveBeenCalledTimes(2);
    expect(result.rejected).toHaveLength(2);
    expect(result.rejected[0]).toMatchObject({ filename: 'notes.txt' });
    expect(result.rejected[0].reason).toContain('text/plain');
    expect(result.rejected[1]).toMatchObject({ filename: 'huge.png' });
    expect(result.rejected[1].reason).toContain('10MB');
  });
});
