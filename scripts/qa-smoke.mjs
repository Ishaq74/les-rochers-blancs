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
    name: 'comment form is hidden from an anonymous visitor',
    url: post,
    expect: (body) =>
      body.includes('Connectez-vous pour laisser un commentaire.') &&
      !body.includes('id="comment-form"'),
  },
  {
    name: 'anonymous comment submission is rejected',
    url: '/_actions/submitComment',
    method: 'POST',
    form: {
      postId: '11111111-1111-4111-8111-111111111111',
      content: 'Commentaire sans session',
      _honey: '',
    },
    expectStatus: 401,
  },
  {
    name: 'anonymous helpful vote toggle is rejected',
    url: '/_actions/toggleHelpfulVote',
    method: 'POST',
    body: JSON.stringify({
      targetType: 'post', reviewId: 'd1000000-0000-4000-8000-000000000001',
    }),
    expectStatus: 401,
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
    expectRedirect: '/fr/auth/connexion',
  },
  {
    name: 'admin gallery list is protected',
    url: '/admin/gallery',
    expectRedirect: '/fr/auth/connexion',
  },
  {
    name: 'admin menus list is protected',
    url: '/admin/menus',
    expectRedirect: '/fr/auth/connexion',
  },
  {
    name: 'admin invoice preview is protected',
    url: '/admin/invoices/preview?id=11111111-1111-4111-8111-111111111111',
    expectRedirect: '/fr/auth/connexion',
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
        Origin: new URL(base).origin,
        ...(check.cookie ? { Cookie: check.cookie } : {}),
        ...(check.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: check.form ? new URLSearchParams(check.form) : check.body,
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

    // Le libellé de la navigation Messages doit être celui de la page, pas
    // celui de la section Contact, dans le HTML rendu au navigateur.
    const messagesPage = await authenticated('/admin/messages');
    const messagesBody = await messagesPage.text();
    const navMatch = messagesBody.match(/<a[^>]+href="\/admin\/messages"[^>]*>([\s\S]*?)<\/a>/);
    const renderedNavLabel = (navMatch?.[1] ?? '').replace(/<[^>]*>/g, '').trim();
    const headingMatch = messagesBody.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const renderedPageTitle = (headingMatch?.[1] ?? '').trim();
    const messagesNavOk = messagesPage.ok
      && Boolean(navMatch)
      && renderedNavLabel === 'Messages'
      && renderedNavLabel === renderedPageTitle;
    console.log(`${messagesNavOk ? 'PASS' : 'FAIL'}  admin Messages nav label matches the page title in the browser`);
    if (!messagesNavOk) failed++;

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
      const value = await response.json();
      if (!response.ok) {
        const message = value?.message ?? value?.error?.message ?? value?.code ?? 'Unknown action error';
        console.log(`ACTION ${name}: HTTP ${response.status} — ${message}`);
      }
      return { ok: response.ok, status: response.status, value };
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

    // Corrections : l'avoir et l'annulation consomment chacun leur numéro,
    // restent lisibles dans le journal admin, et ne réécrivent pas la facture.
    // Le numéro émis est lu depuis l'en-tête de téléchargement (source
    // indépendante de l'action d'émission) puis retrouvé dans l'aperçu.
    const emittedNumber = emittedPdf.headers.get('content-disposition')
      ?.match(/filename="([^"]+)\.pdf"/)?.[1];
    const credit = await action('issueCreditNote', {
      invoiceId, reason: 'Avoir navigateur pour erreur de prix',
    });
    const cancellation = await action('cancelInvoice', {
      invoiceId, reason: 'Annulation navigateur',
    });
    const correctionsPage = await authenticated(`/admin/invoices?journal=${invoiceId}`);
    const correctionsBody = await correctionsPage.text();
    const listAgain = await authenticated('/admin/invoices');
    const listAgainBody = await listAgain.text();
    const printedAgain = await authenticated(`/admin/invoices/preview?id=${invoiceId}`);
    const printedAgainBody = await printedAgain.text();
    const correctionsOk = Boolean(emittedNumber)
      && printedBody.includes(emittedNumber)
      && credit.ok && cancellation.ok
      && correctionsPage.ok
      && correctionsBody.includes('Avoir')
      && correctionsBody.includes('Annulation')
      && correctionsBody.includes('Envoi')
      && correctionsBody.includes('Avoir navigateur pour erreur de prix')
      && correctionsBody.includes('Annulation navigateur')
      && correctionsBody.includes(emittedNumber)
      && listAgainBody.includes(emittedNumber)
      && printedAgainBody.includes('Total TTC : 220.00');
    console.log(`${correctionsOk ? 'PASS' : 'FAIL'}  browser flow: credit note and cancellation are journaled without rewriting the invoice`);
    if (!correctionsOk) failed++;

    // Modération des avis : libellés honnêtes et suppression protégée par une
    // confirmation côté navigateur avant l'appel à l'action.
    const reviewAuthorEmail = `review-smoke-${Date.now()}@example.test`;
    const reviewAuthor = await fetch(`${base}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
      body: JSON.stringify({
        name: 'Avis Smoke', email: reviewAuthorEmail, password: 'smoke-password-123',
      }),
      redirect: 'manual',
    });
    const reviewCookies = (reviewAuthor.headers.getSetCookie?.() ?? [])
      .map((entry) => entry.split(';')[0])
      .join('; ');
    if (!reviewAuthor.ok || !reviewCookies) throw new Error('review author sign-up failed');

    const reviewPost = await fetch(`${base}${post}`, { headers: { Cookie: reviewCookies }, redirect: 'manual' });
    const reviewPostBody = await reviewPost.text();
    const reviewPostId = reviewPostBody.match(/name="postId" value="([0-9a-f-]+)"/)?.[1];
    if (!reviewPostId) throw new Error('post id is missing from the review page');

    const submittedReview = await fetch(`${base}/_actions/submitReview`, {
      method: 'POST',
      headers: { Cookie: reviewCookies, Origin: new URL(base).origin },
      body: new URLSearchParams({
        targetType: 'post', targetId: reviewPostId, rating: '4', body: 'Avis navigateur à supprimer', _honey: '',
      }),
      redirect: 'manual',
    });
    const submittedReviewBody = await submittedReview.text();
    const reviewId = submittedReviewBody.match(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/)?.[0];
    if (!submittedReview.ok || !reviewId) throw new Error('review submission failed');

    const moderationPage = await authenticated('/admin/reviews');
    const moderationBody = await moderationPage.text();
    const moderationOk = moderationPage.ok
      && moderationBody.includes('Approuver')
      && moderationBody.includes('Rejeter')
      && moderationBody.includes('Supprimer')
      && moderationBody.includes('data-admin-action="approve"')
      && moderationBody.includes('data-admin-action="reject"')
      && moderationBody.includes('data-admin-action="delete"')
      && moderationBody.includes('Supprimer cet avis ?')
      && moderationBody.includes('confirm(confirmDelete)');
    console.log(`${moderationOk ? 'PASS' : 'FAIL'}  admin review row actions are honest and deletion asks for confirmation`);
    if (!moderationOk) failed++;

    const deletedReview = await action('deleteReview', {
      id: reviewId, targetType: 'post', targetId: reviewPostId,
    });
    const deletedOk = deletedReview.ok && Boolean(deletedReview.value?.[0]?.success);
    console.log(`${deletedOk ? 'PASS' : 'FAIL'}  an administrator deletes a review`);
    if (!deletedOk) failed++;

    const deletedAgain = await action('deleteReview', {
      id: reviewId, targetType: 'post', targetId: reviewPostId,
    });
    const guardOk = !deletedAgain.ok || !Boolean(deletedAgain.value?.[0]?.success);
    console.log(`${guardOk ? 'PASS' : 'FAIL'}  a deleted review cannot be deleted twice`);
    if (!guardOk) failed++;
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

// Commentaires : l'Account soumet et édite le sien ; un autre Account ne peut
// pas l'éditer, et le visiteur anonyme ne voit plus le texte modifié.
try {
  const commenterEmail = `comment-smoke-${Date.now()}@example.test`;
  const signUp = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({
      name: 'Commentaire Smoke', email: commenterEmail, password: 'smoke-password-123',
    }),
    redirect: 'manual',
  });
  const cookies = (signUp.headers.getSetCookie?.() ?? [])
    .map((entry) => entry.split(';')[0])
    .join('; ');
  if (!signUp.ok || !cookies) throw new Error(`sign-up failed (${signUp.status})`);

  const signedInPage = await fetch(`${base}${post}`, { headers: { Cookie: cookies }, redirect: 'manual' });
  const pageBody = await signedInPage.text();
  const postId = pageBody.match(/name="postId" value="([0-9a-f-]+)"/)?.[1];
  const formOk = signedInPage.ok && Boolean(postId) && pageBody.includes('id="comment-form"');
  console.log(`${formOk ? 'PASS' : 'FAIL'}  comment form is browser-visible to an Account`);
  if (!formOk) throw new Error('signed-in comment form is missing');
  if (!postId) throw new Error('post id is missing from the comment form');

  const original = `Commentaire navigateur ${Date.now()} suffisamment long`;
  const submitted = await fetch(`${base}/_actions/submitComment`, {
    method: 'POST',
    headers: { Cookie: cookies, Origin: new URL(base).origin },
    body: new URLSearchParams({ postId, content: original, _honey: '' }),
    redirect: 'manual',
  });
  const submittedBody = await submitted.text();
  const commentId = submittedBody.match(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/)?.[0];
  const submitOk = submitted.ok && Boolean(commentId) && submittedBody.includes('pending');
  console.log(`${submitOk ? 'PASS' : 'FAIL'}  an Account submits a pending comment`);
  if (!submitOk || !commentId) throw new Error('comment submission failed');

  const editedContent = `Version éditee ${Date.now()} suffisamment longue`;
  const edited = await fetch(`${base}/_actions/editComment`, {
    method: 'POST',
    headers: { Cookie: cookies, 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({ id: commentId, content: editedContent }),
    redirect: 'manual',
  });
  const editedBody = await edited.text();
  const editOk = edited.ok && editedBody.includes('pending');
  console.log(`${editOk ? 'PASS' : 'FAIL'}  an Account edits its own comment back to pending`);
  if (!editOk) failed++;

  const otherSignUp = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({
      name: 'Autre Smoke', email: `other-comment-${Date.now()}@example.test`, password: 'smoke-password-123',
    }),
    redirect: 'manual',
  });
  const otherCookies = (otherSignUp.headers.getSetCookie?.() ?? [])
    .map((entry) => entry.split(';')[0])
    .join('; ');
  const forbidden = await fetch(`${base}/_actions/editComment`, {
    method: 'POST',
    headers: { Cookie: otherCookies, 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({ id: commentId, content: 'Modification par un autre compte' }),
    redirect: 'manual',
  });
  const forbiddenOk = forbidden.status === 403;
  console.log(`${forbiddenOk ? 'PASS' : 'FAIL'}  another Account cannot edit the comment`);
  if (!forbiddenOk) failed++;

  const anonymousPage = await fetch(`${base}${post}`, { redirect: 'manual' });
  const anonymousBody = await anonymousPage.text();
  const hiddenOk = !anonymousBody.includes(original) && !anonymousBody.includes(editedContent);
  console.log(`${hiddenOk ? 'PASS' : 'FAIL'}  an edited comment is hidden from public visitors`);
  if (!hiddenOk) failed++;
} catch (error) {
  console.log(`FAIL  authenticated comment flow: ${error.message}`);
  failed++;
}

// Votes utiles : un Account pose puis retire son vote, et le retrait reste
// limité à son propre vote même lorsqu'un autre Account vote aussi.
try {
  const reviewedId = 'd1000000-0000-4000-8000-000000000001';
  const voterEmail = `vote-smoke-${Date.now()}@example.test`;
  const signUp = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({
      name: 'Vote Smoke', email: voterEmail, password: 'smoke-password-123',
    }),
    redirect: 'manual',
  });
  const cookies = (signUp.headers.getSetCookie?.() ?? [])
    .map((entry) => entry.split(';')[0])
    .join('; ');
  if (!signUp.ok || !cookies) throw new Error('voter sign-up failed');

  async function toggleVote(cookie) {
    const response = await fetch(`${base}/_actions/toggleHelpfulVote`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', Origin: new URL(base).origin },
      body: JSON.stringify({ targetType: 'post', reviewId: reviewedId }),
      redirect: 'manual',
    });
    await response.text();
    return response.ok;
  }
  async function voterPage(cookie) {
    const response = await fetch(`${base}${post}`, { headers: { Cookie: cookie }, redirect: 'manual' });
    const body = await response.text();
    return {
      voted: body.includes(`data-helpful="${reviewedId}" data-voted="true"`),
      count: Number(body.match(/data-helpful-count>(\d+)</)?.[1] ?? -1),
    };
  }

  const before = await voterPage(cookies);
  const initialOk = !before.voted && before.count >= 0;
  console.log(`${initialOk ? 'PASS' : 'FAIL'}  helpful vote button is browser-visible and unvoted`);
  if (!initialOk) failed++;

  const cast = await toggleVote(cookies);
  const afterCast = await voterPage(cookies);
  const castOk = cast && afterCast.voted && afterCast.count === before.count + 1;
  console.log(`${castOk ? 'PASS' : 'FAIL'}  an Account casts a helpful vote`);
  if (!castOk) failed++;

  const afterCastBody = await (await fetch(`${base}${post}`, { headers: { Cookie: cookies } })).text();
  const pressedOk = afterCastBody.includes(`data-helpful="${reviewedId}" data-voted="true"`)
    && afterCastBody.includes('aria-pressed="true"')
    && afterCastBody.includes('Retirer mon vote');
  console.log(`${pressedOk ? 'PASS' : 'FAIL'}  the review reflects the vote and offers withdrawal`);
  if (!pressedOk) failed++;

  const otherSignUp = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(base).origin },
    body: JSON.stringify({
      name: 'Autre Vote', email: `other-vote-${Date.now()}@example.test`, password: 'smoke-password-123',
    }),
    redirect: 'manual',
  });
  const otherCookies = (otherSignUp.headers.getSetCookie?.() ?? [])
    .map((entry) => entry.split(';')[0])
    .join('; ');
  const otherCast = await toggleVote(otherCookies);
  const otherWithdraw = await toggleVote(otherCookies);
  const afterOther = await voterPage(cookies);
  const afterOtherSelf = await voterPage(otherCookies);
  const scopedOk = otherCast && otherWithdraw
    && afterOther.voted && afterOther.count === before.count + 1
    && !afterOtherSelf.voted;
  console.log(`${scopedOk ? 'PASS' : 'FAIL'}  another Account cannot withdraw the first Account's vote`);
  if (!scopedOk) failed++;

  const withdrawn = await toggleVote(cookies);
  const afterWithdraw = await voterPage(cookies);
  const withdrawnOk = withdrawn && !afterWithdraw.voted && afterWithdraw.count === before.count;
  console.log(`${withdrawnOk ? 'PASS' : 'FAIL'}  an Account withdraws its own helpful vote`);
  if (!withdrawnOk) failed++;
} catch (error) {
  console.log(`FAIL  authenticated vote flow: ${error.message}`);
  failed++;
}

if (failed > 0) process.exitCode = 1;
