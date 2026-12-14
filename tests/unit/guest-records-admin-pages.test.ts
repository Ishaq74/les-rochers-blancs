import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const readPage = (name: string) =>
  readFileSync(resolve(process.cwd(), 'src/pages/admin', name), 'utf8');

describe('Guest records admin forms', () => {
  it('offers a converted status and keeps it read-only when editing a converted quote', () => {
    const page = readPage('quotes.astro');

    expect(page).toContain('<option value="converted">');
    expect(page).toContain("f.status.value=r.status;f.status.disabled=r.status==='converted'");
    expect(page).toContain("f.status.disabled=false; f.status.value='draft';");
    expect(page).toContain('status:f.status.value');
  });

  it('sends the selected client with the reservation payload', () => {
    const page = readPage('reservations.astro');

    expect(page).toContain('name="clientId"');
    expect(page).toContain("f.querySelector('[name=clientId]').value=r.clientId||''");
    expect(page).toContain("clientId:f.querySelector('[name=clientId]').value||null");
  });
});
