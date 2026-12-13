import fs from 'node:fs';
import path from 'node:path';
import { buildsRowsInClient, clientRowRenderers } from '../src/core/module-contract-rules';

const root = process.cwd();
const errors: string[] = [];

const walkFiles = (dir: string, visit: (full: string, name: string) => void) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, visit);
    else visit(full, entry.name);
  }
};

const modulesDir = path.join(root, 'src/modules');
for (const entry of fs.readdirSync(modulesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  if (!fs.existsSync(path.join(modulesDir, entry.name, 'module.ts'))) {
    errors.push(`src/modules/${entry.name} has no module.ts contract`);
  }
}

const monolith = fs.readFileSync(path.join(root, 'src/actions/index.ts'), 'utf8');
for (const name of [
  'listBlogPosts', 'saveBlogPost', 'deleteBlogPost',
  'listBlogCategories', 'saveBlogCategory', 'deleteBlogCategory',
  'getPublicBlogPosts', 'getPublicBlogPost', 'listPublicBlogCategories',
  'listComments', 'approveComment', 'rejectComment', 'deleteComment', 'submitComment',
  'listServices', 'saveService', 'deleteService',
  'saveBookingConfig',
  'submitReview', 'voteHelpful', 'deleteHelpfulVote', 'approveReview', 'rejectReview',
  'listGallery', 'saveGalleryImage', 'deleteGalleryImage',
  'listCmsContent', 'upsertCmsContent', 'deleteCmsContent', 'bulkUpsertCms',
  'saveSiteSetting', 'saveThemeSetting', 'listPageSections', 'savePageSections',
  'listClients', 'saveClient', 'deleteClient', 'listReservations', 'saveReservation',
  'deleteReservation', 'listInvoices', 'saveInvoice', 'deleteInvoice', 'listQuotes',
  'saveQuote', 'deleteQuote', 'convertQuoteToInvoice', 'listContactMessages',
  'markMessageRead', 'deleteContactMessage',
]) {
  if (new RegExp(`${name}\\s*:\\s*defineAction`).test(monolith)) {
    errors.push(`${name} is still defined in src/actions/index.ts`);
  }
}

const actionFiles: string[] = [];
walkFiles(modulesDir, (full, name) => {
  if (name === 'index.ts' && full.includes(`${path.sep}actions${path.sep}`)) actionFiles.push(full);
});
const expectedActions = new Set<string>();
for (const file of actionFiles) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/^\s{2}(\w+):\s*defineAction/gm)) expectedActions.add(match[1]);
}
for (const name of expectedActions) {
  if (!new RegExp(`^\\s{2}${name}\\s*:`, 'm').test(monolith)) {
    errors.push(`server is missing module action ${name}`);
  }
}

const componentModules = fs.readdirSync(modulesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(modulesDir, entry.name, 'components')))
  .map((entry) => entry.name);
for (const domain of componentModules) {
  const domainPages = path.join(root, 'src/pages/[lang]', domain);
  if (!fs.existsSync(domainPages)) continue;
  walkFiles(domainPages, (full, name) => {
    if (!name.endsWith('.astro')) return;
    const source = fs.readFileSync(full, 'utf8');
    if (/<(Button|Card|CardHeader|CardTitle|CardContent|Badge|Input)\b/.test(source)) {
      errors.push(`${path.relative(root, full)} renders domain markup instead of a module component`);
    }
  });
}

// Ni les pages admin ni les composants admin de module ne construisent des
// lignes de liste côté client. Le renderer de l'éditeur CMS est autorisé.
for (const dir of [path.join(root, 'src/pages/admin'), path.join(root, 'src/modules')]) {
  walkFiles(dir, (full, name) => {
    if (!name.endsWith('.astro')) return;
    const source = fs.readFileSync(full, 'utf8');
    const renderers = clientRowRenderers(source);
    const buildsRows = buildsRowsInClient(source) && (renderers.length > 0 || full.includes(`${path.sep}admin${path.sep}`));
    if (buildsRows) {
      errors.push(`${path.relative(root, full)} builds list rows from client code`);
    }
    if (renderers.length > 0) {
      errors.push(`${path.relative(root, full)} still uses a client list renderer: ${renderers.join(', ')}`);
    }
  });
}

const categoryAdminPage = path.join(root, 'src/pages/admin/blog-categories.astro');
if (fs.existsSync(categoryAdminPage)) {
  const source = fs.readFileSync(categoryAdminPage, 'utf8');
  if (!source.includes("@/modules/blog/components")) {
    errors.push('src/pages/admin/blog-categories.astro must render the BlogCategoryAdminPanel module component');
  }
  if (/<table\b/.test(source)) {
    errors.push('src/pages/admin/blog-categories.astro builds domain markup instead of a module component');
  }
}

// L'UI domaine-neutre vit dans src/components/engagement, pas dans un module.
const genericNames = new Set(['ShareBar.astro', 'ReactionBar.astro']);
walkFiles(modulesDir, (full, name) => {
  if (genericNames.has(name)) {
    errors.push(`${path.relative(root, full)} is a domain-neutral component; move it to src/components/engagement/`);
  }
});

// Les pages sont des adaptateurs : les métadonnées structurées appartiennent
// au module (src/modules/<domain>/seo/), jamais à la page.
walkFiles(path.join(root, 'src', 'pages'), (full, name) => {
  if (!name.endsWith('.astro')) return;
  const source = fs.readFileSync(full, 'utf8');
  if (/schema\.org/.test(source)
    || /\b(const|let|var)\s+(jsonLd|structuredData|seoData)\s*=\s*(\{|\[)/.test(source)) {
    errors.push(`${path.relative(root, full)} builds JSON-LD in the page; move it to src/modules/<domain>/seo/`);
  }
});

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log('module contracts: OK');
