import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors: string[] = [];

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
const collectActions = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectActions(full);
    else if (entry.name === 'index.ts' && full.includes(`${path.sep}actions${path.sep}`)) actionFiles.push(full);
  }
};
collectActions(modulesDir);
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
const walk = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.astro')) {
      const source = fs.readFileSync(full, 'utf8');
      if (/<(Button|Card|CardHeader|CardTitle|CardContent|Badge|Input)\b/.test(source)) {
        errors.push(`${path.relative(root, full)} renders domain markup instead of a module component`);
      }
    }
  }
};
for (const domain of componentModules) {
  const domainPages = path.join(root, 'src/pages/[lang]', domain);
  if (fs.existsSync(domainPages)) walk(domainPages);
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
const walkModuleComponents = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkModuleComponents(full);
    else if (genericNames.has(entry.name)) {
      errors.push(`${path.relative(root, full)} is a domain-neutral component; move it to src/components/engagement/`);
    }
  }
};
walkModuleComponents(modulesDir);

// Les pages sont des adaptateurs : les métadonnées structurées appartiennent
// au module (src/modules/<domain>/seo/), jamais à la page.
const walkAllPages = (dir: string) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkAllPages(full);
    else if (entry.name.endsWith('.astro')) {
      const source = fs.readFileSync(full, 'utf8');
      if (/['"]@context['"]\s*:\s*['"]https:\/\/schema\.org/.test(source)
        || /\bconst\s+jsonLd\s*=\s*(\{|\[)/.test(source)) {
        errors.push(`${path.relative(root, full)} builds JSON-LD in the page; move it to src/modules/<domain>/seo/`);
      }
    }
  }
};
walkAllPages(path.join(root, 'src', 'pages'));

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log('module contracts: OK');
