// Deep CDP-driven browser QA suite.
// Complements scripts/browser-smoke.mjs: every assertion below runs in a real
// Chrome page after real DOM interaction (mouse clicks, keyboard, typing).
// Requires `pnpm dev` on port 4321 and an admin account aligned with .env
// (`pnpm seed:admin`). Run with:
//   node --env-file=.env scripts/browser-deep.mjs
//
// Test setup (blog posts / customer accounts / invoices) is inserted directly
// in the database and cleaned up for the blog posts in `finally`. The script
// never prints secrets, session tokens or e-mail addresses.
import { spawn } from 'node:child_process';
import postgres from 'postgres';
import { hashPassword } from 'better-auth/crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.env.QA_BASE_URL ?? 'http://localhost:4321';
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CDP_PORT = Number(process.env.CDP_PORT ?? 9344);
const RUN = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const MARKER = `deepqa${Date.now()}`;
const PASSWORD = 'DeepQa!2026Test';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lrbc-deep-'));

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--no-sandbox',
  '--disable-gpu',
  '--autoplay-policy=no-user-gesture-required',
  '--window-size=1400,1000',
  'about:blank',
], { stdio: 'ignore' });

const failures = [];
const database = postgres(process.env.DATABASE_URL);
let cdp;
let ws;

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, timeout = 30000, label = 'condition') {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      if (await fn()) return true;
    } catch {
      // Navigating; retry.
    }
    await sleep(200);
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

const J = (value) => JSON.stringify(value);

async function goto(url) {
  await cdp.send('Page.navigate', { url: `${BASE}${url}` });
  await waitFor(() => evaluate("document.readyState === 'complete' && !!document.body"), 30000, `navigation to ${url}`);
  await sleep(350);
}

/** Page-context action call used only for test setup, never as an assertion. */
async function action(name, body) {
  return evaluate(`(async () => {
    const r = await fetch('/_actions/${name}', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(${J(body)}),
    });
    return { ok: r.ok, status: r.status, value: await r.json() };
  })()`);
}

/** Focus an element and insert text with real CDP keyboard input. */
async function typeInto(selector, text, { perChar = 0, selectAll = false } = {}) {
  const focused = await evaluate(`(() => {
    const el = document.querySelector(${J(selector)});
    if (!el) return false;
    el.focus();
    return true;
  })()`);
  if (!focused) throw new Error(`element not found for typing: ${selector}`);
  if (selectAll) {
    await pressKey('a', 'KeyA', 65, 2, 'a');
  }
  if (perChar > 0) {
    for (const ch of text) {
      await cdp.send('Input.insertText', { text: ch });
      await sleep(perChar);
    }
  } else {
    await cdp.send('Input.insertText', { text });
  }
}

async function pressKey(key, code, vk, modifiers = 0, text) {
  const base = { key, code, windowsVirtualKeyCode: vk, modifiers };
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(text ? { text } : {}) });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

/** Real mouse click at the centre of a selector (scrolls it into view first). */
async function mouseClick(selector) {
  const point = await evaluate(`(() => {
    const el = document.querySelector(${J(selector)});
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!point) throw new Error(`element not found for click: ${selector}`);
  await sleep(120);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', {
      type, x: point.x, y: point.y, button: 'left', clickCount: 1,
    });
  }
  return point;
}

async function signInAdmin() {
  await goto('/fr/auth/connexion');
  await typeInto('#sign-in-email', process.env.ADMIN_EMAIL);
  await typeInto('#sign-in-password', process.env.ADMIN_PASSWORD);
  await mouseClick('[data-auth-submit]');
  await waitFor(() => evaluate("location.pathname === '/fr/auth/mon-compte'"), 20000, 'admin sign-in');
  await goto('/admin');
}

async function signOut() {
  await evaluate(`(async () => {
    await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    return true;
  })()`);
  await sleep(250);
}

async function signInCustomer() {
  await goto('/fr/auth/connexion');
  await typeInto('#sign-in-email', globalThis.__isoEmailB);
  await typeInto('#sign-in-password', PASSWORD);
  await mouseClick('[data-auth-submit]');
  await waitFor(() => evaluate("location.pathname === '/fr/auth/mon-compte'"), 20000, 'customer sign-in');
}

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------
async function setupBlogPosts() {
  await database`delete from blog_posts where slug like ${`deep-qa-${RUN}-%`}`;
  const values = [];
  for (let i = 0; i < 22; i += 1) {
    const slug = `deep-qa-${RUN}-${String(i).padStart(2, '0')}`;
    const title = `${MARKER} entry ${String(i).padStart(2, '0')}`;
    values.push({ slug, title, excerpt: `${MARKER} generated QA article` });
  }
  for (const row of values) {
    const [post] = await database`insert into blog_posts (slug, is_published, published_at)
      values (${row.slug}, true, now()) returning id`;
    await database`insert into blog_post_translations (post_id, locale, title, excerpt, content)
      values (${post.id}, 'fr', ${row.title}, ${row.excerpt}, ${row.excerpt})`;
  }
}

async function setupAccounts() {
  const hash = await hashPassword(PASSWORD);
  const idA = crypto.randomUUID();
  const idB = crypto.randomUUID();
  const emailA = `deep-iso-a-${RUN}@example.test`;
  const emailB = `deep-iso-b-${RUN}@example.test`;
  globalThis.__isoEmailB = emailB;

  for (const [id, email, name] of [[idA, emailA, 'Deep QA A'], [idB, emailB, 'Deep QA B']]) {
    await database`insert into "user" (id, name, email, email_verified, role)
      values (${id}, ${name}, ${email}, true, 'user')`;
    await database`insert into account (id, account_id, provider_id, user_id, password)
      values (${crypto.randomUUID()}, ${id}, 'credential', ${id}, ${hash})`;
  }
  const [clientA] = await database`insert into clients (user_id, first_name, last_name, email)
    values (${idA}, 'Deep', 'QA-A', ${emailA}) returning id`;
  const [clientB] = await database`insert into clients (user_id, first_name, last_name, email)
    values (${idB}, 'Deep', 'QA-B', ${emailB}) returning id`;

  const bNumber = `DEEP-ISO-B-${RUN}`;
  await database`insert into invoices (invoice_number, client_id, status, issue_date, due_date, subtotal, tax_rate, tax_amount, total)
    values (${bNumber}, ${clientB.id}, 'draft', '2026-01-01', '2026-02-01', '100', '20', '20', '120')`;
  globalThis.__isoNumberB = bNumber;

  return clientA.id;
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------
async function checkSecurityNoSession() {
  // No session cookie, same-origin POST to a guarded admin action.
  const unauth = await fetch(`${BASE}/_actions/listRooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: '{}',
  });
  check('same-origin admin action without a session is rejected (401/403)',
    unauth.status === 401 || unauth.status === 403, `status ${unauth.status}`);
}

async function checkSecurityCrossOrigin() {
  // With a real admin session the same action succeeds, so a foreign Origin
  // rejection can only come from the origin/CSRF guard.
  const { cookies } = await cdp.send('Network.getCookies', { urls: [BASE] });
  const cookie = cookies
    .filter((c) => c.domain.includes('localhost') || c.domain.includes('127.0.0.1'))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
  const same = await fetch(`${BASE}/_actions/listRooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, Cookie: cookie },
    body: '{}',
  });
  check('same-origin admin POST with a session succeeds', same.status === 200, `status ${same.status}`);

  const cross = await fetch(`${BASE}/_actions/listRooms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://evil.example',
      Cookie: cookie,
    },
    body: '{}',
  });
  const text = await cross.text();
  check('cross-origin admin POST with a session is rejected',
    cross.status === 403 && /invalid request origin/i.test(text),
    `status ${cross.status}`);
}

async function checkLiveSearch() {
  await goto('/fr/blog');
  const hasInput = await evaluate("!!document.querySelector('[data-live-search-input]')");
  check('blog exposes a live search input', hasInput);
  if (!hasInput) return;

  globalThis.__network = [];
  await typeInto('[data-live-search-input]', MARKER, { perChar: 25 });
  await waitFor(() => evaluate(`location.search.includes(${J(`q=${MARKER}`)})`), 10000, 'search URL update');
  const searchRequests = globalThis.__network.filter((url) => url.includes('/api/search?'));
  const fullRequest = searchRequests.filter((url) => url.includes(`q=${MARKER}`));
  check('typing is debounced into a single search API request',
    searchRequests.length === 1 && fullRequest.length === 1,
    `${searchRequests.length} request(s)`);

  const live = await evaluate(`(() => {
    const panel = document.querySelector('[data-search-results]');
    return {
      cards: panel?.querySelectorAll('article').length ?? 0,
      first: panel?.querySelector('article h3')?.textContent?.trim() ?? '',
    };
  })()`);
  check('live search renders result cards and updates the URL', live.cards > 0, `${live.cards} cards`);
  globalThis.__firstTitle = live.first;

  const page2 = await evaluate(`(() => {
    const link = document.querySelector('a[data-slot="pagination-link"][href*="page=2"]');
    return link ? link.getAttribute('href') : null;
  })()`);
  check('page 2 pagination link is present', !!page2, String(page2));
  if (!page2) return;

  await mouseClick('a[data-slot="pagination-link"][href*="page=2"]');
  await waitFor(() => evaluate(`location.search.includes('page=2') && location.search.includes(${J(`q=${MARKER}`)})`),
    10000, 'page 2 search state');
  const pageTwo = await evaluate(`(() => {
    const panel = document.querySelector('[data-search-results]');
    return {
      first: panel?.querySelector('article h3')?.textContent?.trim() ?? '',
      cards: panel?.querySelectorAll('article').length ?? 0,
    };
  })()`);
  const query = new URL(BASE + '/fr/blog' + (await evaluate('location.search'))).searchParams.get('q');
  check('pagination keeps the query and changes the results',
    query === MARKER && pageTwo.cards > 0 && pageTwo.first !== globalThis.__firstTitle,
    `first: ${globalThis.__firstTitle} -> ${pageTwo.first}`);
}

async function checkAdminDialog() {
  await goto('/admin/rooms');
  await mouseClick('#btn-add-room');
  await waitFor(() => evaluate(`!document.getElementById('room-dialog')?.classList.contains('hidden')`),
    10000, 'room dialog open');

  const semantics = await evaluate(`(() => {
    const d = document.getElementById('room-dialog');
    return { role: d?.getAttribute('role'), modal: d?.getAttribute('aria-modal') };
  })()`);
  check('CRUD dialog exposes role="dialog" and aria-modal="true"',
    semantics.role === 'dialog' && semantics.modal === 'true', JSON.stringify(semantics));

  const focusInside = await evaluate(`(() => {
    const d = document.getElementById('room-dialog');
    return !!d && d.contains(document.activeElement);
  })()`);
  check('focus moves inside the dialog when it opens', focusInside);

  let escaped = false;
  for (let i = 0; i < 12; i += 1) {
    await pressKey('Tab', 'Tab', 9);
    const inside = await evaluate(`(() => {
      const d = document.getElementById('room-dialog');
      return !!d && d.contains(document.activeElement);
    })()`);
    if (!inside) { escaped = true; break; }
  }
  check('Tab stays trapped inside the open dialog', !escaped);

  await pressKey('Escape', 'Escape', 27);
  await waitFor(() => evaluate(`document.getElementById('room-dialog')?.classList.contains('hidden')`),
    10000, 'dialog close');
  const restored = await evaluate(`document.activeElement === document.getElementById('btn-add-room')`);
  check('Escape closes the dialog and restores focus to the trigger', restored);
}

async function checkRtl() {
  for (const route of ['/ar/', '/ar/blog', '/ar/gallery', '/ar/legal']) {
    await goto(route);
    const state = await evaluate(`(() => {
      const html = document.documentElement;
      const overflow = html.scrollWidth - html.clientWidth;
      const h1 = document.querySelector('h1')?.textContent?.trim() ?? '';
      return {
        lang: html.lang,
        dir: html.getAttribute('dir'),
        overflow,
        arabicBody: /[\\u0600-\\u06FF]/.test(document.body.innerText),
        arabicHeading: /[\\u0600-\\u06FF]/.test(h1),
      };
    })()`);
    // The hero heading is the (untranslated) brand name on the home page, so
    // "localized labels present" is asserted from Arabic text anywhere on the
    // page (nav, headings, actions), not from the h1 alone.
    check(`${route} is RTL with localized labels`,
      state.lang === 'ar' && state.dir === 'rtl' && state.arabicBody,
      `dir=${state.dir} arabicText=${state.arabicBody} arabicHeading=${state.arabicHeading}`);
    check(`${route} has no horizontal overflow`, state.overflow <= 2, `overflow=${state.overflow}px`);
  }
}

async function checkVideo(route, rootSelector, label) {
  await goto(route);
  const buttonSelector = `${rootSelector} [data-video-toggle]`;
  const initial = await evaluate(`(() => {
    const b = document.querySelector(${J(buttonSelector)});
    return {
      exists: !!b,
      tag: b?.tagName,
      disabled: b?.hasAttribute('disabled'),
      state: b?.getAttribute('data-video-state'),
      pressed: b?.getAttribute('aria-pressed'),
      label: b?.getAttribute('aria-label'),
    };
  })()`);
  check(`${label} play/pause control is a focusable button`,
    initial.exists && initial.tag === 'BUTTON' && !initial.disabled && !!initial.label,
    JSON.stringify(initial));

  const reachable = await evaluate(`(() => {
    const b = document.querySelector(${J(buttonSelector)});
    if (!b) return false;
    b.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = b.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit === b || b.contains(hit);
  })()`);
  check(`${label} play/pause control is reachable by elementFromPoint`, reachable);

  const focusable = await evaluate(`(() => {
    const b = document.querySelector(${J(buttonSelector)});
    if (!b) return false;
    b.focus();
    return document.activeElement === b;
  })()`);
  check(`${label} play/pause control can receive keyboard focus`, focusable);

  await sleep(200);
  await mouseClick(buttonSelector);
  await waitFor(() => evaluate(`(() => {
    const b = document.querySelector(${J(buttonSelector)});
    return b && b.getAttribute('data-video-state') !== ${J(initial.state)};
  })()`), 8000, `${label} video state toggle`);
  const after = await evaluate(`(() => {
    const b = document.querySelector(${J(buttonSelector)});
    return { state: b?.getAttribute('data-video-state'), pressed: b?.getAttribute('aria-pressed') };
  })()`);
  check(`${label} autoplay fallback toggles the button state`,
    after.state !== initial.state,
    `${initial.state} -> ${after.state}`);
}

async function checkLegalCms() {
  await goto('/admin/cms/legal');
  await waitFor(() => evaluate(`document.querySelectorAll('#legal-editor .legal-section-card').length > 0`),
    20000, 'legal editor load');
  const typed = await typeInto('#legal-editor .legal-intro-input', '{{legal_siret}}', { selectAll: true });
  check('legal CMS editor accepts a token in a field', typed !== false);

  await waitFor(() => evaluate(`!!document.querySelector('#legal-editor .legal-var-pill[data-variable-key="legal_siret"]')`),
    8000, 'token preview pill');
  const pill = await evaluate(`(() => {
    const p = document.querySelector('#legal-editor .legal-var-pill[data-variable-key="legal_siret"]');
    return p ? { state: p.getAttribute('data-preview-state'), cls: p.className } : null;
  })()`);
  check('preview pill classifies the legal token (valid/empty)',
    !!pill && ['valid', 'empty'].includes(pill.state)
      && (pill.cls.includes('emerald-300') || pill.cls.includes('error/40')),
    JSON.stringify(pill));

  await pressKey('s', 'KeyS', 83, 2, 's');
  await waitFor(() => evaluate(`!!document.querySelector('[data-slot="toast"][data-variant="success"]')`),
    30000, 'legal save success toast');
  const saveToast = await evaluate(`!!document.querySelector('[data-slot="toast"][data-variant="success"]')`);
  check('Ctrl+S saves the legal CMS and shows a success toast', saveToast === true);
  await waitFor(() => evaluate(`(() => {
    const b = document.getElementById('legal-save');
    return b && !b.disabled && b.textContent.trim().length > 0;
  })()`), 30000, 'legal save completion');

  await goto('/admin/cms/legal');
  await waitFor(() => evaluate(`document.querySelectorAll('#legal-editor .legal-section-card').length > 0`),
    20000, 'legal editor reload');
  const persisted = await evaluate(`document.querySelector('#legal-editor .legal-intro-input')?.value ?? ''`);
  check('reload keeps the raw token in the editor', persisted.includes('{{legal_siret}}'),
    persisted.length ? 'token present' : 'empty');
}

async function checkAccountIsolation(clientAId) {
  // Emit a real document for the victim invoice while still signed in as admin.
  const saved = await action('saveInvoice', {
    clientId: clientAId,
    issueDate: '2026-01-05', dueDate: '2026-02-04',
    subtotal: '200', taxRate: '10', taxAmount: '20', total: '220',
    items: [{ description: 'Deep QA', quantity: '1', unitPrice: '200', taxRate: '10', total: '200', sortOrder: 0 }],
  });
  const invoiceId = saved.value?.id ?? saved.value?.[1];
  check('victim invoice is created before the isolation check', saved.ok && Boolean(invoiceId),
    `status ${saved.status}`);
  if (!invoiceId) throw new Error('victim invoice setup failed');

  const issued = await action('issueInvoice', { id: invoiceId });
  check('victim invoice is issued before the isolation check', issued.ok, `status ${issued.status}`);
  const emitted = await action('emitInvoiceDocument', { invoiceId });
  check('victim document is emitted before the isolation check', emitted.ok, `status ${emitted.status}`);

  const adminDownload = await evaluate(`(async () => {
    const r = await fetch('/api/admin/invoices/${invoiceId}/download');
    const bytes = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, head: String.fromCharCode(...bytes.subarray(0, 8)) };
  })()`);
  check('emitted victim document downloads for an administrator',
    adminDownload.status === 200 && adminDownload.head.includes('%PDF-1.7'),
    `status ${adminDownload.status}`);

  const [victimInvoice] = await database`
    select invoice_number from invoices where id = ${invoiceId}
  `;
  const victimNumber = victimInvoice.invoice_number;
  globalThis.__victimInvoiceId = invoiceId;
  globalThis.__victimNumber = victimNumber;

  await signOut();
  await signInCustomer();
  const dom = await evaluate(`document.body.innerText`);
  check("second account cannot see another customer's invoice in the DOM",
    !dom.includes(victimNumber), 'victim number absent');
  check('second account sees its own invoice in the DOM',
    dom.includes(globalThis.__isoNumberB), 'own number present');

  const status = await evaluate(`(async () => {
    const id = ${J(invoiceId)};
    const r = await fetch('/api/account/invoices/' + id + '/download');
    return r.status;
  })()`);
  check("second account's direct download of another customer's document is denied",
    status === 404, `status ${status}`);
}

async function run() {
  await waitFor(async () => {
    try {
      return (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).ok;
    } catch {
      return false;
    }
  }, 20000, 'Chrome CDP endpoint');

  const target = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, {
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

  console.log('--- security (no session) ---');
  await checkSecurityNoSession();

  console.log('--- setup: test data ---');
  await setupBlogPosts();
  const clientAId = await setupAccounts();

  console.log('--- admin sign-in ---');
  await signInAdmin();
  check('admin signs in through the real browser form',
    await evaluate("location.pathname === '/admin'"));

  console.log('--- security (session) ---');
  await checkSecurityCrossOrigin();

  console.log('--- live search ---');
  await checkLiveSearch();

  console.log('--- admin dialog ---');
  await checkAdminDialog();

  console.log('--- RTL ---');
  await checkRtl();

  console.log('--- video ---');
  await checkVideo('/fr/', '[data-video-root]', 'hero');
  await checkVideo('/fr/gallery', '[data-gallery-video]', 'gallery');

  console.log('--- legal CMS ---');
  await checkLegalCms();

  console.log('--- account isolation ---');
  await checkAccountIsolation(clientAId);
}

try {
  await run();
} catch (error) {
  console.error(`browser deep suite aborted: ${error.stack ?? error.message}`);
  failures.push('browser deep execution');
} finally {
  try {
    ws?.close();
  } catch {
    // ignore
  }
  chrome.kill();
  try {
    await database`delete from blog_posts where slug like ${`deep-qa-${RUN}-%`}`;
    // Restore the seeded intro deterministically. The captured value may itself
    // be a token left by an earlier run, so an unconditional seed restore is
    // the only way to leave no trace regardless of the starting state.
    await database`update cms_content set content = ${'Conformément aux dispositions des articles 6-III et 19 de la Loi n° 2004-575 du 21 juin 2004 pour la Confiance dans l\'Économie Numérique (LCEN), les informations suivantes sont portées à la connaissance des utilisateurs du site.'}
      where section_key = 'legal_mentions' and locale = 'fr' and field_key = 'intro'`;
  } catch {
    // cleanup is best-effort
  }
  await database.end().catch(() => undefined);
}

if (globalThis.__browserErrors?.length) {
  console.log(`browser console exceptions: ${globalThis.__browserErrors.slice(-5).join(' | ')}`);
}
if (failures.length > 0) {
  console.error(`browser deep: ${failures.length} failure(s)`);
  process.exitCode = 1;
} else {
  console.log('browser deep: all checks passed');
}
