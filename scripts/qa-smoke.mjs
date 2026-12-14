// Smoke navigateur léger : à lancer avec `pnpm dev` déjà démarré.
const base = process.env.QA_BASE_URL ?? 'http://localhost:4321';
const post = '/fr/blog/hotel-semnoz-les-rochers-blancs';
// Classes réellement émises par BlogPostGrid (trois colonnes sur grand écran).
const blogGrid = 'grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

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
    name: 'admin invoice preview is protected',
    url: '/admin/invoices/preview?id=11111111-1111-4111-8111-111111111111',
    expectRedirect: '/admin/login',
  },
  {
    name: 'authorised invoice download is protected',
    url: '/api/admin/invoices/11111111-1111-4111-8111-111111111111/download',
    expectStatus: 401,
  },
  {
    name: 'account area is protected',
    url: '/fr/auth/mon-compte',
    expectRedirect: '/fr/auth/connexion',
  },
  {
    name: 'account invoice download requires a session',
    url: '/api/account/invoices/11111111-1111-4111-8111-111111111111/download',
    expectStatus: 401,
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

// Avec un compte admin local (`.env`), on vérifie aussi les actions visibles
// dans le navigateur et le fait que la route autorisée est bien atteignable.
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
if (adminEmail && adminPassword) {
  try {
    const signIn = await fetch(`${base}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      redirect: 'manual',
    });
    const cookies = (signIn.headers.getSetCookie?.() ?? [])
      .map((entry) => entry.split(';')[0])
      .join('; ');
    if (!signIn.ok || !cookies) throw new Error(`sign-in failed (${signIn.status})`);

    async function authenticated(path) {
      return fetch(`${base}${path}`, {
        headers: { Cookie: cookies },
        redirect: 'manual',
      });
    }

    const list = await authenticated('/admin/invoices');
    const listBody = await list.text();
    const listOk = list.ok
      && listBody.includes('Aperçu imprimable')
      && listBody.includes('Télécharger le PDF')
      && listBody.includes('Envoyer au client')
      && listBody.includes('aria-live="polite"');
    console.log(`${listOk ? 'PASS' : 'FAIL'}  admin invoice document actions are browser-visible`);
    if (!listOk) failed++;

    const preview = await authenticated('/admin/invoices/preview?id=11111111-1111-4111-8111-111111111111');
    const previewBody = await preview.text();
    const previewOk = preview.ok
      && (previewBody.includes('Aperçu imprimable') || previewBody.includes('Document non disponible'));
    console.log(`${previewOk ? 'PASS' : 'FAIL'}  admin invoice preview is reachable for an admin`);
    if (!previewOk) failed++;

    const download = await authenticated('/api/admin/invoices/11111111-1111-4111-8111-111111111111/download');
    const downloadOk = download.status === 404;
    console.log(`${downloadOk ? 'PASS' : 'FAIL'}  authorised download route answers an admin (404 when absent)`);
    if (!downloadOk) failed++;

    // Parcours navigateur complet : émission → aperçu → téléchargement → envoi.
    const headers = { Origin: new URL(base).origin, 'Content-Type': 'application/json' };
    async function action(name, body) {
      const response = await fetch(`${base}/_actions/${name}`, {
        method: 'POST',
        headers: { ...headers, Cookie: cookies },
        body: JSON.stringify(body),
        redirect: 'manual',
      });
      return { ok: response.ok, value: await response.json() };
    }
    const customerEmail = `invoice-smoke-${Date.now()}@example.test`;
    const client = await action('saveClient', {
      firstName: 'Camille', lastName: 'Martin', email: customerEmail,
    });
    const saved = await action('saveInvoice', {
      clientId: client.value[1],
      issueDate: '2026-01-05', dueDate: '2026-02-04',
      subtotal: '200', taxRate: '10', taxAmount: '20', total: '220',
      items: [{ description: 'Nuitée', quantity: '2', unitPrice: '100', total: '200', taxRate: '10', sortOrder: 0 }],
    });
    const invoiceId = saved.value[1];
    const issued = await action('issueInvoice', { id: invoiceId });
    const emitted = await action('emitInvoiceDocument', { invoiceId });
    const emittedPdf = await authenticated(`/api/admin/invoices/${invoiceId}/download`);
    const pdfBytes = Buffer.from(await emittedPdf.arrayBuffer());
    const printed = await authenticated(`/admin/invoices/preview?id=${invoiceId}`);
    const printedBody = await printed.text();
    const sent = await action('sendInvoiceByEmail', { invoiceId, locale: 'fr' });
    const journal = await authenticated(`/admin/invoices?journal=${invoiceId}`);
    const journalBody = await journal.text();
    const flowOk = client.ok && saved.ok && issued.ok && emitted.ok
      && emittedPdf.status === 200 && pdfBytes.subarray(0, 8).toString('latin1').includes('%PDF-1.7')
      && printed.ok && printedBody.includes('Total TTC : 220.00')
      && sent.ok && !('error' in sent.value)
      && journalBody.includes('Envoi') && journalBody.includes(customerEmail);
    console.log(`${flowOk ? 'PASS' : 'FAIL'}  browser flow: preview, download and send from one snapshot`);
    if (!flowOk) failed++;
  } catch (error) {
    console.log(`FAIL  authenticated admin checks: ${error.message}`);
    failed++;
  }
} else {
  console.log('SKIP  authenticated admin checks (ADMIN_EMAIL / ADMIN_PASSWORD not set)');
}

// Espace compte : une identité individuelle ne voit que ses propres cartes et
// la route de téléchargement refuse un document qui ne lui appartient pas.
try {
  const signUp = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({
      name: 'Compte Smoke',
      email: `account-smoke-${Date.now()}@example.test`,
      password: 'smoke-password-123',
    }),
    redirect: 'manual',
  });
  const accountCookies = (signUp.headers.getSetCookie?.() ?? [])
    .map((entry) => entry.split(';')[0])
    .join('; ');
  if (!signUp.ok || !accountCookies) throw new Error(`sign-up failed (${signUp.status})`);

  const accountPage = await fetch(`${base}/fr/auth/mon-compte`, {
    headers: { Cookie: accountCookies },
    redirect: 'manual',
  });
  const accountBody = await accountPage.text();
  const accountOk = accountPage.ok
    && accountBody.includes('Mon compte')
    && accountBody.includes('Factures')
    && accountBody.includes('Aucune facture pour le moment.');
  console.log(`${accountOk ? 'PASS' : 'FAIL'}  account card is browser-visible to its Account`);
  if (!accountOk) failed++;

  const denied = await fetch(
    `${base}/api/account/invoices/11111111-1111-4111-8111-111111111111/download`,
    { headers: { Cookie: accountCookies }, redirect: 'manual' },
  );
  const deniedOk = denied.status === 404;
  console.log(`${deniedOk ? 'PASS' : 'FAIL'}  account download denies another Customer's invoice`);
  if (!deniedOk) failed++;
} catch (error) {
  console.log(`FAIL  authenticated account checks: ${error.message}`);
  failed++;
}

if (failed > 0) process.exitCode = 1;
