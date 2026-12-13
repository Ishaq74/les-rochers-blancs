// Smoke navigateur léger : à lancer avec `pnpm dev` déjà démarré.
const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4321';
const post = '/fr/blog/hotel-semnoz-les-rochers-blancs';
const service = '/fr/services/ski';
// Classes réellement émises par BlogPostGrid (trois colonnes sur grand écran).
const blogGrid = 'grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
// Classes réellement émises par ServiceList en vue grille.
const servicesGrid = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

const checks = [
  {
    name: 'blog grid by default',
    url: '/fr/blog',
    expect: (body) => body.includes(blogGrid),
  },
  {
    name: 'blog list from cookie',
    url: '/fr/blog',
    cookie: 'blog-view=horizontal',
    expect: (body) => body.includes('flex flex-col gap-4'),
  },
  {
    name: 'blog category page',
    url: '/fr/blog/hotel',
    expect: (body) => body.includes('aria-label="Breadcrumb"') && body.includes('aria-current="page"'),
  },
  {
    name: 'blog search feedback from q',
    url: '/fr/blog?q=hotel',
    expect: (body) =>
      body.includes('role="search"') &&
      body.includes('name="q"') &&
      body.includes('value="hotel"') &&
      body.includes('aria-live="polite"'),
  },
  {
    name: 'services grid by default',
    url: '/fr/services',
    expect: (body) => body.includes(servicesGrid),
  },
  {
    name: 'services list from cookie',
    url: '/fr/services',
    cookie: 'services-view=list',
    expect: (body) => body.includes('flex flex-col gap-4'),
  },
  {
    name: 'services detail by default',
    url: service,
    expect: (body) => body.includes('data-service-detail'),
  },
  {
    name: 'service reader from cookie',
    url: service,
    cookie: 'services-reader=reader',
    expect: (body) => body.includes('data-reader-article') && !body.includes('data-service-detail'),
  },
  {
    name: 'post reader from cookie',
    url: post,
    cookie: 'blog-reader=reader',
    expect: (body) => body.includes('data-reader-article'),
  },
  {
    name: 'canonical and JSON-LD',
    url: post,
    expect: (body) => body.includes('rel="canonical"') && body.includes('BlogPosting'),
  },
  {
    name: 'action registry reachable',
    url: '/_actions/listRooms',
    method: 'POST',
    body: '{}',
    expectStatus: 401,
  },
];

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(`${base}${check.url}`, {
      method: check.method ?? 'GET',
      headers: {
        ...(check.cookie ? { Cookie: check.cookie } : {}),
        ...(check.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: check.body,
    });
    const body = await response.text();
    const ok = check.expectStatus === undefined
      ? response.ok && check.expect(body)
      : response.status === check.expectStatus;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${check.name}`);
    if (!ok) failed++;
  } catch (error) {
    console.log(`FAIL  ${check.name}: ${error.message}`);
    failed++;
  }
}

if (failed > 0) process.exitCode = 1;
