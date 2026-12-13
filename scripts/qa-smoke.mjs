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
  // Les listes d'administration existent et sont protégées : un GET anonyme
  // redirige vers le login, il ne doit jamais se terminer en 500.
  {
    name: 'admin blog list is protected',
    url: '/admin/blog',
    expectRedirect: '/admin/login',
  },
  {
    name: 'admin gallery list is protected',
    url: '/admin/gallery',
    expectRedirect: '/admin/login',
  },
  {
    name: 'admin menus list is protected',
    url: '/admin/menus',
    expectRedirect: '/admin/login',
  },
  {
    name: 'admin services list is protected',
    url: '/admin/services',
    expectRedirect: '/admin/login',
  },
];

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(`${base}${check.url}`, {
      method: check.method ?? 'GET',
      // Une protection se vérifie sur la réponse du middleware, avant suivi.
      redirect: check.expectRedirect === undefined ? 'follow' : 'manual',
      headers: {
        ...(check.cookie ? { Cookie: check.cookie } : {}),
        ...(check.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: check.body,
    });
    const body = await response.text();
    let ok;
    if (check.expectRedirect !== undefined) {
      const location = response.headers.get('location');
      ok = response.status >= 300 && response.status < 400
        && location !== null
        && new URL(location, base).pathname === check.expectRedirect;
    } else if (check.expectStatus !== undefined) {
      ok = response.status === check.expectStatus;
    } else {
      ok = response.ok && check.expect(body);
    }
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${check.name}`);
    if (!ok) failed++;
  } catch (error) {
    console.log(`FAIL  ${check.name}: ${error.message}`);
    failed++;
  }
}

if (failed > 0) process.exitCode = 1;
