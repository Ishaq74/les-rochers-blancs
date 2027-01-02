/**
 * Production-like smoke test against the BUILT server (dist/server/entry.mjs).
 *
 * Run: node scripts/prod-smoke.mjs        (after `pnpm build`)
 *      SMOKE_PORT=4352 node scripts/prod-smoke.mjs
 *
 * The server is spawned with NODE_ENV=production, SITE_URL=https://lesrochersblancs.fr
 * and the DATABASE_URL / BETTER_AUTH_SECRET values from .env. Secret values are
 * never printed: every log line and failure detail goes through `redact()`.
 *
 * The script owns nothing but its own file: it reports bugs, it does not fix them.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = path.join(ROOT, 'dist/server/entry.mjs');
const PORT = Number(process.env.SMOKE_PORT ?? 4351);
const HOST = '127.0.0.1';
const BASE = `http://${HOST}:${PORT}`;
const PROD_ORIGIN = 'https://lesrochersblancs.fr';
const READY_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 20_000;

// ---------------------------------------------------------------------------
// Environment (read .env without ever echoing its values)
// ---------------------------------------------------------------------------

function readEnvFile(file) {
  const result = {};
  if (!existsSync(file)) return result;
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const withoutExport = line.replace(/^export\s+/, '');
    const index = withoutExport.indexOf('=');
    if (index < 0) continue;
    const key = withoutExport.slice(0, index).trim();
    let value = withoutExport.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const dotenv = readEnvFile(path.join(ROOT, '.env'));
const DATABASE_URL = process.env.DATABASE_URL ?? dotenv.DATABASE_URL;
const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET ?? dotenv.BETTER_AUTH_SECRET;

if (!DATABASE_URL || !BETTER_AUTH_SECRET) {
  console.error('FAIL  setup: DATABASE_URL / BETTER_AUTH_SECRET are missing (.env)');
  process.exit(1);
}

const SECRET_VALUES = [DATABASE_URL, BETTER_AUTH_SECRET].filter(Boolean);

function redact(value) {
  let out = String(value ?? '');
  for (const secret of SECRET_VALUES) out = out.split(secret).join('[REDACTED]');
  return out.replace(/postgresql:\/\/[^\s'"`,;)}\]]+/gi, 'postgresql://[REDACTED]');
}

// ---------------------------------------------------------------------------
// Result reporting
// ---------------------------------------------------------------------------

let passed = 0;
let failed = 0;
const failures = [];

function check(name, ok, detail = '') {
  const suffix = detail ? ` — ${redact(detail)}` : '';
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}${suffix}`);
  } else {
    failed += 1;
    failures.push(`${name}${suffix}`);
    console.log(`FAIL  ${name}${suffix}`);
  }
}

function note(ok, message) {
  console.log(`${ok ? 'NOTE' : 'WARN'}  ${redact(message)}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Server lifecycle — always killed, including on failure / signals
// ---------------------------------------------------------------------------

let server = null;
let exited = null;
const logTail = [];

function remember(line) {
  logTail.push(String(line).replace(/\r?\n$/, ''));
  if (logTail.length > 120) logTail.shift();
}

function startServer() {
  server = spawn(process.execPath, [ENTRY], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST,
      PORT: String(PORT),
      SITE_URL: PROD_ORIGIN,
      NODE_ENV: 'production',
      TRUSTED_PROXY_IPS: process.env.TRUSTED_PROXY_IPS ?? '127.0.0.1',
      DATABASE_URL,
      BETTER_AUTH_SECRET,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.setEncoding('utf8');
  server.stderr.setEncoding('utf8');
  server.stdout.on('data', remember);
  server.stderr.on('data', remember);
  server.on('error', (error) => {
    exited = { code: null, signal: null, error: error.message };
    remember(error.message);
  });
  server.on('exit', (code, signal) => {
    exited = { code, signal };
  });
}

function stopServer() {
  if (!server || exited) return;
  try {
    server.kill('SIGTERM');
  } catch {
    // Already gone.
  }
  setTimeout(() => {
    if (!exited) {
      try { server.kill('SIGKILL'); } catch { /* already gone */ }
    }
  }, 3000).unref();
}

async function waitForExit(timeoutMs = 5000) {
  if (!server || exited) return;
  const deadline = Date.now() + timeoutMs;
  while (!exited && Date.now() < deadline) await sleep(50);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopServer();
    process.exit(130);
  });
}
process.on('exit', stopServer);

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

let securityResponses = 0;
let securityMissing = 0;

const SECURITY_HEADERS = [
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'strict-transport-security',
];

function checkSecurity(headers, label) {
  securityResponses += 1;
  const missing = SECURITY_HEADERS.filter((name) => !(headers.get(name) ?? '').trim());
  if (missing.length) securityMissing += 1;
  check(`security headers: ${label}`, missing.length === 0, missing.length ? `missing ${missing.join(', ')}` : '');
}

async function probe(pathname, label, options = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    method: options.method ?? 'GET',
    redirect: options.redirect ?? 'follow',
    headers: options.headers ?? {},
    body: options.body,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.text();
  if (!options.skipSecurity) checkSecurity(response.headers, label);
  return {
    status: response.status,
    headers: response.headers,
    body,
    location: response.headers.get('location'),
  };
}

async function waitForReady() {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let last = 'no response';
  while (Date.now() < deadline) {
    if (exited) throw new Error(`server exited before readiness (${redact(JSON.stringify(exited))})`);
    try {
      const response = await fetch(`${BASE}/api/health`, {
        signal: AbortSignal.timeout(3000),
      });
      const body = await response.text();
      if (response.status === 200) return;
      last = `health returned ${response.status}: ${body.slice(0, 160)}`;
    } catch (error) {
      last = error.message;
    }
    await sleep(250);
  }
  throw new Error(`server did not become ready: ${last}`);
}

// ---------------------------------------------------------------------------
// HTML helpers
// ---------------------------------------------------------------------------

function decodeEntities(value) {
  return value
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)));
}

function stripTags(value) {
  return decodeEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function htmlLang(html) {
  return html.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1] ?? '';
}

function htmlDir(html) {
  return html.match(/<html\b[^>]*\bdir="([^"]+)"/i)?.[1] ?? '';
}

function firstH1(html) {
  const match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  return match ? stripTags(match[1]) : '';
}

function serviceLinks(html) {
  const links = [];
  for (const match of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1];
    const text = stripTags(match[2]);
    if (/\bservices\b/i.test(href) || /^(?:nos\s+|our\s+)?services\b/i.test(text)) {
      links.push(`${href} (${text})`);
    }
  }
  return links;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!existsSync(ENTRY)) {
    check('build exists (dist/server/entry.mjs)', false, 'run `pnpm build` first');
    return;
  }
  check('build exists (dist/server/entry.mjs)', true);

  startServer();
  await waitForReady();
  check('server readiness on /api/health', true);

  const pages = [
    { path: '/fr/', lang: 'fr', dir: 'ltr', heading: 'Les Rochers Blancs' },
    { path: '/en/', lang: 'en', dir: 'ltr', heading: 'Les Rochers Blancs' },
    { path: '/ar/', lang: 'ar', dir: 'rtl', heading: 'Les Rochers Blancs' },
    { path: '/zh/', lang: 'zh', dir: 'ltr', heading: 'Les Rochers Blancs' },
    { path: '/fr/blog', lang: 'fr', dir: 'ltr', heading: 'Blog' },
    { path: '/fr/gallery', lang: 'fr', dir: 'ltr', heading: 'Galerie' },
    { path: '/fr/legal', lang: 'fr', dir: 'ltr', heading: 'Mentions légales' },
    {
      path: '/fr/blog/hotel-semnoz-les-rochers-blancs',
      lang: 'fr',
      dir: 'ltr',
      heading: 'Hôtel au Semnoz : Les Rochers Blancs',
    },
  ];

  const bodies = new Map();
  console.log('\n--- 1. Public pages ---');
  for (const page of pages) {
    const label = `GET ${page.path}`;
    let result;
    try {
      result = await probe(page.path, label);
    } catch (error) {
      check(`${label} is reachable`, false, error.message);
      continue;
    }
    bodies.set(page.path, result.body);
    check(`${label} returns 200`, result.status === 200, `got ${result.status}`);
    const lang = htmlLang(result.body);
    const dir = htmlDir(result.body);
    check(
      `${label} lang=${page.lang} dir=${page.dir}`,
      lang === page.lang && dir === page.dir,
      `got lang=${lang || '(none)'} dir=${dir || '(none)'}`,
    );
    const heading = firstH1(result.body);
    check(
      `${label} h1 contains "${page.heading}"`,
      heading.includes(page.heading),
      `got "${heading}"`,
    );
    const cache = result.headers.get('cache-control') ?? '';
    check(`${label} HTML cache is no-cache`, /no-cache/.test(cache), `got "${cache}"`);
    const links = serviceLinks(result.body);
    check(`${label} has no services links`, links.length === 0, links.join(' | '));
  }

  console.log('\n--- 2. Sitemap & robots ---');
  const sitemapIndex = await probe('/sitemap-index.xml', 'GET /sitemap-index.xml');
  check('/sitemap-index.xml returns 200', sitemapIndex.status === 200, `got ${sitemapIndex.status}`);
  check(
    '/sitemap-index.xml Content-Type is XML',
    /application\/xml/i.test(sitemapIndex.headers.get('content-type') ?? ''),
    `got "${sitemapIndex.headers.get('content-type')}"`,
  );
  check(
    '/sitemap-index.xml uses production origin',
    sitemapIndex.body.includes(`${PROD_ORIGIN}/sitemap-0.xml`),
  );
  check('/sitemap-index.xml has no localhost', !/localhost|127\.0\.0\.1/i.test(sitemapIndex.body));

  const sitemap = await probe('/sitemap-0.xml', 'GET /sitemap-0.xml');
  check('/sitemap-0.xml returns 200', sitemap.status === 200, `got ${sitemap.status}`);
  check(
    '/sitemap-0.xml Content-Type is XML',
    /application\/xml/i.test(sitemap.headers.get('content-type') ?? ''),
    `got "${sitemap.headers.get('content-type')}"`,
  );
  check(
    '/sitemap-0.xml uses production origin',
    sitemap.body.includes(`<loc>${PROD_ORIGIN}/fr/</loc>`),
  );
  check('/sitemap-0.xml has no localhost', !/localhost|127\.0\.0\.1/i.test(sitemap.body));
  const locales = ['fr', 'en', 'ar', 'zh'];
  for (const locale of locales) {
    check(
      `/sitemap-0.xml has hreflang="${locale}"`,
      sitemap.body.includes(`hreflang="${locale}"`),
    );
  }
  // Correctness: alternates of the FR home entry must point to each locale's
  // own URL, not all back to /fr/.
  const urlBlock = sitemap.body.match(
    new RegExp(`<url>\\s*<loc>${PROD_ORIGIN.replace(/\./g, '\\.')}/fr/</loc>[\\s\\S]*?</url>`),
  )?.[0] ?? '';
  for (const locale of locales) {
    const expected = `${PROD_ORIGIN}/${locale}/`;
    const actual = urlBlock.match(
      new RegExp(`hreflang="${locale}"\\s+href="([^"]+)"`),
    )?.[1] ?? '';
    check(
      `/sitemap-0.xml hreflang="${locale}" points to /${locale}/`,
      actual === expected,
      actual ? `got ${actual}` : 'entry not found',
    );
  }

  const robots = await probe('/robots.txt', 'GET /robots.txt');
  check('/robots.txt returns 200', robots.status === 200, `got ${robots.status}`);
  check(
    '/robots.txt Content-Type is text/plain',
    /text\/plain/i.test(robots.headers.get('content-type') ?? ''),
    `got "${robots.headers.get('content-type')}"`,
  );
  check(
    '/robots.txt points to the production sitemap',
    robots.body.includes(`Sitemap: ${PROD_ORIGIN}/sitemap-index.xml`),
  );
  check('/robots.txt has no localhost', !/localhost|127\.0\.0\.1/i.test(robots.body));

  console.log('\n--- 3. Security headers & 4. Cache headers ---');
  const homeHtml = bodies.get('/fr/') ?? '';
  const astroAsset = homeHtml.match(/(?:href|src)="(\/_astro\/[^"]+)"/i)?.[1]
    ?? '/_astro/__missing__.css';
  const imageAsset = homeHtml.match(/(?:href|src)="(\/images\/[^"]+)"/i)?.[1]
    ?? '/images/fallback/room-suite.jpg';
  // Astro serves /_astro/* itself (with immutable caching). Other public
  // assets are served by the Node adapter outside middleware; their headers
  // are applied by Caddy in production, so validate the proxy config instead.
  for (const asset of [astroAsset, imageAsset]) {
    const label = `GET ${asset}`;
    try {
      const result = await probe(asset, label, { skipSecurity: true });
      if (asset.startsWith('/_astro/')) {
        check(
          `${label} is immutable`,
          result.status === 200 && /immutable/.test(result.headers.get('cache-control') ?? ''),
          `status ${result.status}, cache "${result.headers.get('cache-control')}"`,
        );
      } else {
        check(`${label} is served`, result.status === 200, `status ${result.status}`);
      }
    } catch (error) {
      check(`${label} is served`, false, error.message);
    }
  }

  const caddy = readFileSync(path.resolve(process.cwd(), 'Caddyfile'), 'utf8');
  check('Caddyfile applies security headers to proxied responses',
    SECURITY_HEADERS.every((name) => caddy.toLowerCase().includes(name.toLowerCase())));
  check('Caddyfile caches public assets immutably',
    /@immutableAsset/.test(caddy) && /immutable/.test(caddy) && /\/images\//.test(caddy));
  if (astroAsset.includes('__missing__')) note(true, 'no /_astro/ asset URL found in /fr/ HTML');

  for (const privatePath of ['/admin/login', '/api/health']) {
    const label = `GET ${privatePath}`;
    const result = await probe(privatePath, label);
    const cache = result.headers.get('cache-control') ?? '';
    check(
      `${label} is private/no-store`,
      /private/.test(cache) && /no-store/.test(cache),
      `got "${cache}"`,
    );
    if (privatePath === '/admin/login') {
      check(`${label} returns 404 without a compatibility redirect`, result.status === 404, `got ${result.status}`);
    }
  }

  console.log('\n--- 5. Admin routes (unauthenticated) ---');
  for (const pathname of ['/admin', '/admin/blog', '/admin/gallery', '/admin/settings', '/admin/invoices']) {
    const label = `GET ${pathname}`;
    let result;
    try {
      result = await probe(pathname, label, { redirect: 'manual' });
    } catch (error) {
      check(`${label} redirects to /fr/auth/connexion`, false, error.message);
      continue;
    }
    const destination = result.location ? new URL(result.location, BASE).pathname : '';
    check(
      `${label} redirects to /fr/auth/connexion (no 500)`,
      result.status >= 300 && result.status < 400 && destination === '/fr/auth/connexion',
      `status ${result.status}, location ${destination || '(none)'}`,
    );
  }

  console.log('\n--- 6. Health ---');
  const health = await probe('/api/health', 'GET /api/health');
  check('/api/health returns 200', health.status === 200, `got ${health.status}`);
  let healthStatus = '';
  try { healthStatus = JSON.parse(health.body).status ?? ''; } catch { /* not JSON */ }
  check('/api/health reports status=ok', healthStatus === 'ok', `got "${healthStatus}"`);

  console.log('\n--- 7. 404 behaviour ---');
  const unknownPage = await probe('/fr/cette-page-nexiste-pas-prod-smoke', 'GET unknown public path');
  check('unknown public path returns 404', unknownPage.status === 404, `got ${unknownPage.status}`);
  const unknownSlug = await probe(
    '/fr/blog/slug-inexistant-prod-smoke',
    'GET unknown blog slug',
    { redirect: 'manual' },
  );
  check(
    'unknown blog slug returns 404',
    unknownSlug.status === 404,
    `status ${unknownSlug.status}, location ${unknownSlug.location ?? '(none)'}`,
  );

  console.log('\n--- 8. Content hygiene ---');
  const legal = bodies.get('/fr/legal') ?? '';
  check('/fr/legal has no "À compléter" placeholder', !/à\s+compléter/i.test(legal));
  check('/fr/legal has no unresolved {{variable}} token', !/\{\{[\s\S]*?\}\}/.test(legal));
  check('/fr/legal has no [To be completed] placeholder', !/to be completed/i.test(legal));
  const identityFallback = /A definir/i.test(legal);
  check(
    '/fr/legal has no "A definir" fallback',
    !identityFallback,
    identityFallback
      ? 'legal site settings are empty in the seed'
      : 'no fallback text found',
  );
  const expectedIdentity = [
    '331 676 205 00015',
    'FR08 331676205',
    'Société à responsabilité limitée (SARL)',
    '331 676 205 R.C.S. Annecy',
    'Le Semnoz',
    '+33 4 50 01 23 60',
  ];
  const missingIdentity = expectedIdentity.filter((value) => !legal.includes(value));
  check(
    '/fr/legal contains the expected seller identity and contact values',
    missingIdentity.length === 0,
    missingIdentity.length ? `missing: ${missingIdentity.join(', ')}` : 'SIRET, VAT, legal form, RCS, address and phone present',
  );

  check(
    'security headers on every probed response',
    securityMissing === 0,
    `${securityMissing} of ${securityResponses} responses missing at least one header`,
  );

  if (failures.length) {
    console.log('\n--- Failed checks ---');
    for (const failure of failures) console.log(`  - ${failure}`);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  failed += 1;
  console.log(`FAIL  fatal: ${redact(error.message ?? error)}`);
  // Server logs can repeat the same stack on every request. Print each
  // distinct line once, stripped of ANSI codes, to keep the report readable.
  const ansi = /\u001b\[[0-9;]*m/g;
  const unique = [...new Set(logTail.map((line) => redact(line.replace(ansi, '').trim())))];
  for (const line of unique.filter(Boolean).slice(0, 12)) console.log(`  log: ${line}`);
  process.exitCode = 1;
} finally {
  stopServer();
  await waitForExit();
}
