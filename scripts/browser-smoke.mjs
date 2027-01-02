// Real browser smoke suite driven through Chrome DevTools Protocol.
// Unlike scripts/qa-smoke.mjs (fetch-only), every assertion below is evaluated
// in a real Chrome page after real DOM interaction (clicks, form submits).
// Requires `pnpm dev` and an admin account aligned with .env (`pnpm seed:admin`).
import { spawn } from 'node:child_process';
import postgres from 'postgres';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.env.QA_BASE_URL ?? 'http://localhost:4321';
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = Number(process.env.CDP_PORT ?? 9333);
const POST = '/fr/blog/hotel-semnoz-les-rochers-blancs';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lrbc-browser-'));
const downloads = fs.mkdtempSync(path.join(os.tmpdir(), 'lrbc-downloads-'));

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--no-sandbox',
  '--disable-gpu',
  '--window-size=1400,1000',
  'about:blank',
], { stdio: 'ignore' });

const failures = [];
let cdp;
let ws;

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

async function waitFor(fn, timeout = 30000, label = 'condition') {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      if (await fn()) return true;
    } catch {
      // The page may be navigating; try again.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`timed out waiting for ${label}`);
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      } else if (!message.id) {
        for (const listener of this.listeners) listener(message);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP ${method} timed out`));
        }
      }, 30000);
    });
  }

  on(listener) {
    this.listeners.push(listener);
  }
}

async function evaluate(expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? 'evaluation failed');
  }
  return result.result.value;
}

async function goto(url) {
  await cdp.send('Page.navigate', { url: `${BASE}${url}` });
  await waitFor(() => evaluate("document.readyState === 'complete' && !!document.body"), 30000, `navigation to ${url}`);
  await new Promise((resolve) => setTimeout(resolve, 400));
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** A page-context action call. Used only for test setup, never as an assertion. */
async function action(name, body) {
  return evaluate(`(async () => {
    const r = await fetch('/_actions/${name}', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(${JSON.stringify(body)}),
    });
    return { ok: r.ok, value: await r.json() };
  })()`);
}

async function click(selector) {
  const visibleSelector = `(() => [...document.querySelectorAll(${JSON.stringify(selector)})]
    .some((candidate) => {
      const style = getComputedStyle(candidate);
      const rect = candidate.getBoundingClientRect();
      return !candidate.hidden && style.display !== 'none' && style.visibility !== 'hidden'
        && rect.width > 0 && rect.height > 0;
    }))()`;
  await waitFor(async () => await evaluate(visibleSelector) === true, 10000, `visible ${selector}`);
  const clicked = await evaluate(`(() => {
    const candidates = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const el = candidates.find((candidate) => {
      const style = getComputedStyle(candidate);
      const rect = candidate.getBoundingClientRect();
      return !candidate.hidden && style.display !== 'none' && style.visibility !== 'hidden'
        && rect.width > 0 && rect.height > 0;
    });
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!clicked) throw new Error(`visible element not found: ${selector}`);
}

/** Read-only verification of the effect of a real browser row-action click. */
async function invoiceCorrections(invoiceId, kind) {
  const database = postgres(process.env.DATABASE_URL);
  try {
    return await database`select id, number from credit_notes
      where original_invoice_id = ${invoiceId} and kind = ${kind} order by sequence`;
  } finally {
    await database.end();
  }
}

async function archiveState(invoiceId) {
  const database = postgres(process.env.DATABASE_URL);
  try {
    const [row] = await database`select archive_state from invoice_archive where invoice_id = ${invoiceId}`;
    return row?.archive_state ?? null;
  } finally {
    await database.end();
  }
}

async function rowText(invoiceId) {
  return evaluate(`(() => {
    const row = [...document.querySelectorAll('tr')]
      .find((tr) => tr.querySelector('[data-id=${JSON.stringify(invoiceId)}]'));
    return row ? row.innerText : '';
  })()`);
}

async function signInAdmin() {
  await goto('/fr/auth/connexion');
  await evaluate(`(() => {
    document.querySelector('#sign-in-email').value = ${JSON.stringify(process.env.ADMIN_EMAIL)};
    document.querySelector('#sign-in-password').value = ${JSON.stringify(process.env.ADMIN_PASSWORD)};
    return true;
  })()`);
  await click('[data-auth-submit]');
  try {
    await waitFor(() => evaluate("location.pathname === '/fr/auth/mon-compte'"), 20000, 'admin sign-in');
    await goto('/admin');
  } catch (error) {
    const detail = await evaluate(`document.querySelector('[data-auth-error]')?.textContent?.trim() ?? location.href`)
      .catch(() => '');
    throw new Error(`admin sign-in failed: ${detail}`);
  }
}

async function run() {
  await waitFor(async () => {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return response.ok;
    } catch {
      return false;
    }
  }, 20000, 'Chrome CDP endpoint');

  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, {
    method: 'PUT',
  })).json();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  cdp = new CDP(ws);
  await cdp.send('Network.enable');
  globalThis.__network = [];
  globalThis.__browserErrors = [];
  cdp.on((message) => {
    if (message.method === 'Page.javascriptDialogOpening') {
      void cdp.send('Page.handleJavaScriptDialog', { accept: true });
    }
    if (message.method === 'Network.requestWillBeSent') {
      globalThis.__network.push(message.params.request.url);
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      globalThis.__browserErrors.push(details.exception?.description ?? details.text);
    }
  });
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Browser.setDownloadBehavior', {
    behavior: 'allow', downloadPath: downloads, eventsEnabled: true,
  }).catch(() => cdp.send('Page.setDownloadBehavior', {
    behavior: 'allow', downloadPath: downloads,
  }));

  // ---- Admin sign-in through the real form ----
  await signInAdmin();
  check('admin signs in through the browser form', true);

  // ---- Messages nav label ----
  await goto('/admin/messages');
  const nav = await evaluate(`(() => {
    const link = document.querySelector('a[href="/admin/messages"]');
    const h1 = document.querySelector('h1');
    return { label: link?.textContent?.trim() ?? '', title: h1?.textContent?.trim() ?? '' };
  })()`);
  check('Messages nav label matches the page title', nav.label === 'Messages' && nav.title === nav.label,
    `${nav.label} / ${nav.title}`);

  // ---- Invoice emit → download → preview → send through real row actions ----
  const email = `browser-invoice-${Date.now()}@example.test`;
  const clientResult = await action('saveClient', { firstName: 'Camille', lastName: 'Martin', email });
  const clientId = clientResult.value?.id ?? clientResult.value?.[1];
  const invoiceResult = await action('saveInvoice', {
    clientId, issueDate: '2026-01-05', dueDate: '2026-02-04',
    subtotal: '200', taxRate: '10', taxAmount: '20', total: '220',
    items: [{ description: 'Nuitée', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 }],
  });
  const invoiceId = invoiceResult.value?.id ?? invoiceResult.value?.[1];
  await action('issueInvoice', { id: invoiceId });
  await goto('/admin/invoices');

  const dataView = await evaluate(`(() => {
    const root = document.querySelector('.data-view');
    const select = root?.querySelector('[data-slot="select"].data-view-mode select');
    return {
      modes: [...root?.querySelectorAll(':scope > [data-view]') ?? []].map((view) => view.dataset.view),
      options: [...select?.options ?? []].map((option) => option.value),
      mode: root?.dataset.mode,
    };
  })()`);
  check('DataView uses the Starwind selector with list, table and cards',
    ['list', 'table', 'cards'].every((mode) => dataView.modes.includes(mode) && dataView.options.includes(mode)),
    JSON.stringify(dataView));
  const cardsMode = await evaluate(`(() => {
    const root = document.querySelector('.data-view');
    const select = root?.querySelector('[data-slot="select"].data-view-mode select');
    if (!root || !select) return false;
    select.dispatchEvent(new CustomEvent('starwind-select:change', {
      bubbles: true, detail: { value: 'cards' },
    }));
    return root.dataset.mode === 'cards'
      && root.querySelector('[data-view="cards"]').hidden === false
      && localStorage.getItem('atlaselle:admin:data-view') === 'cards';
  })()`);
  check('DataView cards mode is visible and persisted', cardsMode);
  await goto('/admin/invoices');
  check('DataView restores the stored mode after reload',
    await evaluate("document.querySelector('.data-view')?.dataset.mode === 'cards'"));
  await evaluate(`(() => {
    const root = document.querySelector('.data-view');
    const select = root?.querySelector('[data-slot="select"].data-view-mode select');
    select?.dispatchEvent(new CustomEvent('starwind-select:change', {
      bubbles: true, detail: { value: 'table' },
    }));
    localStorage.removeItem('atlaselle:admin:data-view');
  })()`);

  await click(`[data-admin-action="emit"][data-id="${invoiceId}"]`);
  await sleep(1200);
  const emitted = await evaluate(`(async () => {
    const r = await fetch('/api/admin/invoices/${invoiceId}/download');
    const bytes = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, head: String.fromCharCode(...bytes.subarray(0, 8)) };
  })()`);
  check('emit action produces a downloadable PDF', emitted.status === 200 && emitted.head.includes('%PDF-1.7'),
    `status ${emitted.status}`);

  // Preview opens a new URL; capture it, then read the printable page.
  await evaluate("window.__previewUrl = null; window.open = (url) => { window.__previewUrl = url; return null; };");
  await click(`[data-admin-action="preview"][data-id="${invoiceId}"]`);
  const previewUrl = await evaluate('window.__previewUrl');
  check('preview row action resolves the printable URL', String(previewUrl).includes(`id=${invoiceId}`),
    String(previewUrl));
  await goto(String(previewUrl).replace(BASE, ''));
  const previewBody = await evaluate('document.body.innerText');
  check('printable preview shows the frozen total', previewBody.includes('220.00'));

  await goto('/admin/invoices');
  const before = fs.readdirSync(downloads);
  await click(`[data-admin-action="download"][data-id="${invoiceId}"]`);
  await waitFor(() => fs.readdirSync(downloads).some((file) =>
    !before.includes(file) && file.endsWith('.pdf') && fs.statSync(path.join(downloads, file)).size > 100),
  15000, 'PDF download');
  const downloaded = fs.readdirSync(downloads).find((file) =>
    !before.includes(file) && file.endsWith('.pdf'));
  const bytes = fs.readFileSync(path.join(downloads, downloaded));
  check('download row action saves a real PDF in the browser', bytes.subarray(0, 8).toString('latin1').includes('%PDF-1.7'));

  await click(`[data-admin-action="send"][data-id="${invoiceId}"]`);
  await waitFor(() => evaluate(`document.querySelector('#document-feedback')?.textContent?.trim().length > 0`),
    15000, 'send feedback');
  const feedback = await evaluate("document.querySelector('#document-feedback')?.textContent?.trim()");
  check('send action reports success feedback in the page',
    feedback === 'Facture envoyée au client', feedback);
  await goto(`/admin/invoices?journal=${invoiceId}`);
  const journal = await evaluate('document.body.innerText');
  check('send is journaled with the customer email',
    journal.includes('Envoi') && journal.includes(email) && !journal.includes("Échec d'envoi"));

  // ---- Lifecycle row actions: issue, credit note, cancel, archive ----
  const lifecycleClient = await action('saveClient', {
    firstName: 'Léa', lastName: 'Durand', email: `browser-lifecycle-${Date.now()}@example.test`,
  });
  const lifecycleClientId = lifecycleClient.value?.id;
  const lifecycleInvoice = await action('saveInvoice', {
    clientId: lifecycleClientId, issueDate: '2026-03-01', dueDate: '2026-03-31',
    subtotal: '100', taxRate: '10', taxAmount: '10', total: '110',
    items: [{ description: 'Prestation', quantity: '1', unitPrice: '100', taxRate: '10', total: '100', sortOrder: 0 }],
  });
  const lifecycleId = lifecycleInvoice.value?.id;
  await goto('/admin/invoices');
  check('issue row action is reachable on a draft invoice',
    await evaluate(`!!document.querySelector('[data-admin-action="issue"][data-id="${lifecycleId}"]')`));
  await click(`[data-admin-action="issue"][data-id="${lifecycleId}"]`);
  await waitFor(() => evaluate(`location.search.includes('journal=${lifecycleId}')`), 15000, 'issue navigation');
  await waitFor(() => evaluate("document.body.innerText.includes('Émission')"), 15000, 'issue journal content');
  check('issue row action journals the emission',
    (await evaluate('document.body.innerText')).includes('Émission'));
  await goto('/admin/invoices');
  check('issued invoice shows the issued badge', (await rowText(lifecycleId)).includes('Émise'));

  await click(`[data-admin-action="credit-note"][data-id="${lifecycleId}"]`);
  await waitFor(() => evaluate(`location.search.includes('journal=${lifecycleId}')`), 15000, 'credit-note navigation');
  const credits = await invoiceCorrections(lifecycleId, 'credit');
  check('credit-note row action creates a numbered avoir',
    credits.length === 1 && /^F-\d{4}-\d{3}$/.test(credits[0].number), JSON.stringify(credits));
  await waitFor(() => evaluate(`document.body.innerText.includes(${JSON.stringify(credits[0]?.number ?? '')})`),
    15000, 'credit note history content');
  check('credit note is visible in the invoice correction history',
    (await evaluate('document.body.innerText')).includes('Avoirs et annulations')
      && (await evaluate('document.body.innerText')).includes(credits[0]?.number ?? ''));

  await goto('/admin/invoices');
  await click(`[data-admin-action="cancel"][data-id="${lifecycleId}"]`);
  await waitFor(() => evaluate(`location.search.includes('journal=${lifecycleId}')`), 15000, 'cancel navigation');
  const cancellations = await invoiceCorrections(lifecycleId, 'cancellation');
  check('cancel row action creates a numbered cancellation',
    cancellations.length === 1 && /^F-\d{4}-\d{3}$/.test(cancellations[0].number), JSON.stringify(cancellations));
  check('cancellation is visible in the invoice correction history',
    (await evaluate('document.body.innerText')).includes(cancellations[0]?.number ?? ''));

  // A second cancellation must be refused by the action, not silently duplicated.
  await goto('/admin/invoices');
  await click(`[data-admin-action="cancel"][data-id="${lifecycleId}"]`);
  await waitFor(() => evaluate(`(document.querySelector('#document-feedback')?.textContent ?? '').length > 0`),
    10000, 'duplicate cancellation rejection');
  check('second cancellation is enforced without creating a duplicate',
    (await invoiceCorrections(lifecycleId, 'cancellation')).length === 1);

  const expiredInvoice = await action('saveInvoice', {
    issueDate: '2010-01-05', dueDate: '2010-02-04',
    subtotal: '50', taxRate: '10', taxAmount: '5', total: '55',
    items: [{ description: 'Ancienne prestation', quantity: '1', unitPrice: '50', taxRate: '10', total: '50', sortOrder: 0 }],
  });
  const expiredId = expiredInvoice.value?.id;
  await action('issueInvoice', { id: expiredId });
  // Retention metadata is test setup: the real row action archives through archiveExpiredInvoices.
  const archiveDb = postgres(process.env.DATABASE_URL);
  try {
    await archiveDb`insert into invoice_archive (invoice_id, retention_until, retention_years, archive_state)
      values (${expiredId}, '2020-12-31', 10, 'active')`;
  } finally {
    await archiveDb.end();
  }
  await goto('/admin/invoices');
  check('archive row action is reachable on an expired invoice',
    await evaluate(`!!document.querySelector('[data-admin-action="archive"][data-id="${expiredId}"]')`));
  await click(`[data-admin-action="archive"][data-id="${expiredId}"]`);
  await waitFor(async () => (await archiveState(expiredId)) === 'intermediate_archive', 15000, 'archive state');
  check('archive row action moves the expired invoice into the intermediate archive',
    (await archiveState(expiredId)) === 'intermediate_archive');
  await goto('/admin/invoices');
  check('archived invoice shows the archived badge', (await rowText(expiredId)).includes('Archivée'));

  // ---- Quote conversion: no ignored invoice-number field, generated number shown ----
  const quoteResult = await action('saveQuote', {
    quoteNumber: `DEV-BROWSER-${Date.now()}`, issueDate: '2026-04-01', validUntil: '2026-05-01',
    subtotal: '80', taxRate: '10', taxAmount: '8', total: '88',
    items: [{ description: 'Devis navigateur', quantity: '1', unitPrice: '80', taxRate: '10', total: '80', sortOrder: 0 }],
  });
  const quoteId = quoteResult.value?.id;
  await goto('/admin/quotes');
  await click(`[data-admin-action="convert"][data-id="${quoteId}"]`);
  const convertDialog = await evaluate(`(() => {
    const dialog = document.getElementById('convert-dialog');
    return { open: !!dialog && !dialog.classList.contains('hidden'), ignoredField: !!dialog?.querySelector('[name=invoiceNumber]') };
  })()`);
  check('convert dialog opens without the ignored invoice-number field',
    convertDialog.open && !convertDialog.ignoredField, JSON.stringify(convertDialog));
  await evaluate(`(() => {
    const form = document.getElementById('convert-form');
    form.querySelector('[name=dueDate]').value = '2026-05-01';
    return true;
  })()`);
  await click('#convert-form button[type=submit]');
  await waitFor(() => evaluate('location.search.includes("converted=")'), 15000, 'conversion redirect');
  const converted = await evaluate(`(() => ({
    number: document.querySelector('[data-converted-invoice]')?.dataset.invoiceNumber ?? '',
    text: document.querySelector('[data-converted-invoice]')?.textContent ?? '',
  }))()`);
  check('conversion shows the generated invoice number after redirect',
    /^F-\d{4}-\d{3}$/.test(converted.number) && converted.text.includes(converted.number), JSON.stringify(converted));

  // ---- Comment edit through the real edit form ----
  await goto(POST);
  const postId = await evaluate("document.querySelector('input[name=postId]')?.value");
  const comment = await evaluate(`(async () => {
    const params = new URLSearchParams({ postId: ${JSON.stringify(postId)}, content: 'Commentaire navigateur suffisamment long pour etre accepte', _honey: '' });
    const r = await fetch('/_actions/submitComment', { method: 'POST', body: params });
    return (await r.text()).match(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/)?.[0];
  })()`);
  await action('approveComment', { id: comment });
  await goto(POST);
  const editOpened = await evaluate(`(() => {
    const button = document.querySelector('[data-comment-edit-open]');
    if (!button) return false;
    button.click();
    const form = document.querySelector('[data-comment-edit-form]');
    return form && !form.classList.contains('hidden');
  })()`);
  check('comment edit form opens from the browser', editOpened);
  const requestsBefore = globalThis.__network.filter((url) => url.includes('editComment')).length;
  await evaluate(`(() => {
    const form = document.querySelector('[data-comment-edit-form]');
    form.querySelector('textarea').value = 'Commentaire edite dans le navigateur, suffisamment long';
    form.querySelector('button[type=submit]')?.click();
    return true;
  })()`);
  await waitFor(() => globalThis.__network.filter((url) => url.includes('editComment')).length > requestsBefore,
    10000, 'comment edit action request');
  check('comment edit form calls the edit action from the browser',
    globalThis.__network.filter((url) => url.includes('editComment')).length > requestsBefore);

  // ---- Review vote toggle through the real button ----
  await goto(POST);
  await click('[data-tabs-trigger][data-value="reviews"]');
  const beforeVote = await evaluate(`(() => {
    const b = document.querySelector('[data-helpful]');
    return { pressed: b?.getAttribute('aria-pressed'), count: Number(b?.querySelector('[data-helpful-count]')?.textContent ?? -1) };
  })()`);
  await click('[data-helpful]');
  await sleep(700);
  const afterVote = await evaluate(`(() => {
    const b = document.querySelector('[data-helpful]');
    return { pressed: b?.getAttribute('aria-pressed'), count: Number(b?.querySelector('[data-helpful-count]')?.textContent ?? -1) };
  })()`);
  check('helpful vote toggles on when clicked in the browser',
    afterVote.pressed === 'true' && afterVote.count === beforeVote.count + 1,
    `${beforeVote.pressed}/${beforeVote.count} -> ${afterVote.pressed}/${afterVote.count}`);
  await click('[data-helpful]');
  await sleep(700);
  const afterUndo = await evaluate(`(() => {
    const b = document.querySelector('[data-helpful]');
    return { pressed: b?.getAttribute('aria-pressed'), count: Number(b?.querySelector('[data-helpful-count]')?.textContent ?? -1) };
  })()`);
  check('helpful vote toggles off when clicked again',
    afterUndo.pressed !== 'true' && afterUndo.count === beforeVote.count,
    `${afterUndo.pressed}/${afterUndo.count}`);

  // ---- Review delete through the admin table with a real confirm dialog ----
  // Seed one pending review in the database (test setup only), then delete it
  // from the real admin table with a CDP-accepted confirm dialog.
  const database = postgres(process.env.DATABASE_URL);
  try {
    const [user] = await database`select id from "user" where email = ${process.env.ADMIN_EMAIL}`;
    await database`insert into post_reviews (post_id, author_id, rating, body, moderation_state)
      values (${postId}, ${user.id}, 4, ${`Avis navigateur ${Date.now()} a supprimer`}, 'pending')`;
  } finally {
    await database.end();
  }
  await goto('/admin/reviews');
  const reviewToDelete = await evaluate(`(() => {
    const button = [...document.querySelectorAll('button[data-admin-action="delete"]')]
      .find((candidate) => candidate.getClientRects().length > 0);
    if (!button) return null;
    try { return JSON.parse(button.dataset.id ?? '{}').id ?? null; } catch { return null; }
  })()`);
  if (!reviewToDelete) throw new Error('no pending review is available for the delete check');
  const deleteClicked = await evaluate(`(() => {
    const button = [...document.querySelectorAll('button[data-admin-action="delete"]')]
      .find((el) => (el.dataset.id ?? '').includes(${JSON.stringify(reviewToDelete)})
        && el.getClientRects().length > 0);
    if (!button) return false;
    button.click();
    return true;
  })()`);
  await sleep(1500);
  await goto('/admin/reviews');
  const stillThere = await evaluate(`[...document.querySelectorAll('button[data-admin-action="delete"]')]
    .some((el) => (el.dataset.id ?? '').includes(${JSON.stringify(reviewToDelete)}))`);
  check('review delete button removes the review after confirmation', deleteClicked && !stillThere);

  // ---- Legal CMS: template variables resolve in the live preview ----
  await goto('/admin/cms/legal');
  const legalEditor = await evaluate(`Boolean(document.getElementById('legal-editor') && document.querySelector('.legal-title-input'))`);
  check('legal CMS editor renders with variable previews', legalEditor);
  const previewResult = await evaluate(`(() => {
    const input = document.querySelector('.legal-title-input');
    if (!input) return null;
    input.value = 'Mentions {{brand_name}}';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(500);
  const preview = await evaluate(`(() => {
    const pill = document.querySelector('#legal-editor .legal-var-preview[data-preview-for="title"] [data-preview-state]');
    return pill ? { state: pill.getAttribute('data-preview-state'), text: pill.textContent.trim() } : null;
  })()`);
  check('typing a variable shows a resolved preview pill', Boolean(previewResult) && preview?.state === 'valid', JSON.stringify(preview));

  // ---- Live search: typing filters without pressing a search button ----
  await goto('/fr/blog');
  await evaluate(`(() => {
    const input = document.querySelector('[data-live-search-input]');
    if (!input) return false;
    input.value = 'hotel';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await waitFor(() => evaluate(`location.search.includes('q=hotel')`), 10000, 'live search URL update');
  const live = await evaluate(`(() => {
    const panel = document.querySelector('[data-search-results]');
    return { found: Boolean(panel), cards: panel?.querySelectorAll('article').length ?? 0 };
  })()`);
  check('live search updates results and URL without a submit', live.found && live.cards > 0, JSON.stringify(live));

  // ---- Restaurant menu: default tab has dishes and prints on one A4 page ----
  await goto('/fr/');
  const menuState = await evaluate(`(() => {
    const active = document.querySelector('[data-menu-content]:not([hidden])');
    return {
      id: active?.dataset.menuContent ?? null,
      dishes: active?.querySelectorAll('h5').length ?? 0,
      priced: active?.querySelectorAll('.text-accent').length ?? 0,
    };
  })()`);
  check('menu opens on a menu that has dishes', menuState.dishes > 0, `${menuState.id} — ${menuState.dishes} plats`);

  // ---- Public gallery video: the fallback control is real, not behind an overlay ----
  await goto('/fr/gallery');
  const galleryVideo = await evaluate(`(() => {
    const section = document.querySelector('[data-gallery-video]');
    const video = section?.querySelector('video');
    const button = section?.querySelector('[data-video-toggle]');
    return {
      exists: !!section,
      src: video?.querySelector('source')?.getAttribute('src') ?? '',
      poster: video?.getAttribute('poster') ?? '',
      playsInline: video?.hasAttribute('playsinline') ?? false,
      label: button?.getAttribute('aria-label') ?? '',
      focusable: button?.tagName === 'BUTTON' && !button.hasAttribute('disabled'),
      hasRoot: section?.hasAttribute('data-video-root') ?? false,
    };
  })()`);
  check('gallery video section renders the shared video with a poster and a labelled control',
    galleryVideo.exists && galleryVideo.src === '/videos/video.mp4' && galleryVideo.poster.length > 0
      && galleryVideo.playsInline && galleryVideo.label.length > 0 && galleryVideo.focusable && galleryVideo.hasRoot,
    JSON.stringify(galleryVideo));

  // The site sets `scroll-behavior: smooth`, so an animated scrollIntoView would
  // leave stale coordinates; 'instant' keeps the hit-test in the viewport.
  await evaluate(`(() => {
    const button = document.querySelector('[data-gallery-video] [data-video-toggle]');
    if (!button) return false;
    button.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    return true;
  })()`);
  await sleep(300);
  const controlPoint = await evaluate(`(() => {
    const button = document.querySelector('[data-gallery-video] [data-video-toggle]');
    if (!button) return null;
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return { x, y, reachable: hit === button || button.contains(hit), hit: hit?.tagName ?? '' };
  })()`);
  check('gallery video play control is the topmost element at its centre',
    !!controlPoint?.reachable, JSON.stringify(controlPoint));
  if (!controlPoint) throw new Error('gallery video control was not found for the real click');

  const pausedBefore = await evaluate(`document.querySelector('[data-gallery-video] video').paused`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', {
      type, x: controlPoint.x, y: controlPoint.y, button: 'left', clickCount: 1,
    });
  }
  await waitFor(() => evaluate(`document.querySelector('[data-gallery-video] video').paused !== ${JSON.stringify(pausedBefore)}`),
    8000, 'gallery video pause toggle');
  const pausedAfter = await evaluate(`document.querySelector('[data-gallery-video] video').paused`);
  check('real click toggles the gallery video paused state', pausedAfter !== pausedBefore,
    `${pausedBefore} -> ${pausedAfter}`);

  await evaluate(`(() => {
    const target = document.querySelector('[data-menu-content]:not([hidden])')?.dataset.menuContent;
    document.querySelectorAll('[data-menu-content]').forEach((node) => {
      node.dataset.printActive = String(node.dataset.menuContent === target);
      if (node.dataset.menuContent === target) node.removeAttribute('hidden');
    });
    return target;
  })()`);
  await cdp.send('Emulation.setEmulatedMedia', { media: 'print' });
  await sleep(400);
  const pdf = await cdp.send('Page.printToPDF', {
    printBackground: true, preferCSSPageSize: true, format: 'A4',
  });
  await cdp.send('Emulation.setEmulatedMedia', { media: 'screen' });
  const pages = (Buffer.from(pdf.data, 'base64').toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
  check('restaurant menu prints on one A4 page', pages === 1, `${pages} page(s)`);
}

try {
  await run();
} catch (error) {
  console.error(`browser smoke aborted: ${error.stack ?? error.message}`);
  failures.push('browser smoke execution');
} finally {
  try {
    ws?.close();
  } catch {
    // ignore
  }
  chrome.kill();
}

if (globalThis.__browserErrors?.length) {
  console.log(`browser console exceptions: ${globalThis.__browserErrors.slice(-5).join(' | ')}`);
}
if (failures.length > 0) {
  console.error(`browser smoke: ${failures.length} failure(s)`);
  process.exitCode = 1;
} else {
  console.log('browser smoke: all checks passed');
}
