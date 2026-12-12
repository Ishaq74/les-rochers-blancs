// Smoke navigateur léger : à lancer avec `pnpm dev` déjà démarré.
const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4321';
const post = '/fr/blog/hotel-semnoz-les-rochers-blancs';

const checks = [
  {
    name: 'blog grid by default',
    url: '/fr/blog',
    expect: (body) => body.includes('grid gap-6 md:grid-cols-2'),
  },
  {
    name: 'blog list from cookie',
    url: '/fr/blog',
    cookie: 'blog-view=horizontal',
    expect: (body) => body.includes('flex flex-col gap-4'),
  },
  {
    name: 'services list from cookie',
    url: '/fr/services',
    cookie: 'services-view=list',
    expect: (body) => body.includes('flex flex-col gap-4'),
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
