// astro check 0.9.12 refuses TypeScript 7 and its language server loads
// `typescript` by name. The project declares TypeScript 7, so this preload
// points only the checker at the aliased TypeScript 6 compatibility copy.
// The check itself, its tsconfig and its diagnostics stay unchanged.
const Module = require('node:module');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ts6 = require.resolve('@typescript/typescript6', { paths: [root] });
const ts6PackageJson = require.resolve('@typescript/typescript6/package.json', { paths: [root] });

const checkerParents = [
  '@astrojs/check',
  '@astrojs+check',
  '@astrojs/language-server',
  '@astrojs+language-server',
  '@volar/kit',
  '@volar+kit',
];
const astroInstaller = /[\\/]astro[\\/]dist[\\/]cli[\\/]install-package\.js$/;
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function (request, parent, ...rest) {
  if (
    request === 'typescript' &&
    parent &&
    checkerParents.some((name) => parent.filename.includes(name))
  ) {
    return ts6;
  }
  if (parent && astroInstaller.test(parent.filename)) {
    if (request === 'typescript/package.json') return ts6PackageJson;
    if (request === 'typescript') return ts6;
  }
  return originalResolveFilename.call(this, request, parent, ...rest);
};
