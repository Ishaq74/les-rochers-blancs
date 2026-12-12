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

const blogPages = path.join(root, 'src/pages/[lang]/blog');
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
if (fs.existsSync(blogPages)) walk(blogPages);

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log('module contracts: OK');
