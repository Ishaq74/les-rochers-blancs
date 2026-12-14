import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

/** System boundary for document bytes; tests inject an in-memory store. */
export type InvoiceDocumentStore = {
  write(key: string, bytes: Uint8Array): Promise<void>;
  read(key: string): Promise<Uint8Array | null>;
};

const safeKey = (key: string): string => {
  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = normalized.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..' || segment.includes('\0'))) {
    throw new Error('Invalid document storage key');
  }
  return segments.join('/');
};

/**
 * Disk-backed store outside the public uploads tree. Invoices are not public
 * assets: the download/email route (ticket 05) must go through an authorised
 * loader rather than the generic `/uploads/*` handler.
 */
export function documentStorageRoot(): string {
  return resolve(process.env.INVOICE_DOCUMENTS_DIR ?? 'storage/invoices');
}

export function createFileDocumentStore(root: string = documentStorageRoot()): InvoiceDocumentStore {
  const base = resolve(root);
  return {
    async write(key, bytes) {
      const target = resolve(base, ...safeKey(key).split('/'));
      if (!target.startsWith(`${base}${sep}`)) throw new Error('Invalid document storage key');
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
    },
    async read(key) {
      const target = resolve(base, ...safeKey(key).split('/'));
      if (!target.startsWith(`${base}${sep}`)) throw new Error('Invalid document storage key');
      try {
        return new Uint8Array(await readFile(target));
      } catch {
        return null;
      }
    },
  };
}

function slug(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]+/g, '-');
}

/** Deterministic, content-addressed keys: identical bytes never rewrite a file. */
export function documentStorageKeys(
  number: string,
  pdfSha256: string,
  xmlSha256: string,
): { pdf: string; xml: string } {
  const stem = `invoices/${slug(number)}`;
  return {
    pdf: `${stem}-${pdfSha256.slice(0, 16)}.pdf`,
    xml: `${stem}-${xmlSha256.slice(0, 16)}.xml`,
  };
}
