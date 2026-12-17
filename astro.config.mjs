import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { fontProviders } from 'astro/config';
import { getDeploymentConfig } from './src/core/deployment-config.ts';
import { DEFAULT_LOCALE, LOCALES } from './src/core/catalogue.ts';

// Le build Docker (Render) n'a ni .env ni variables d'environnement : la
// configuration doit donc pouvoir être chargée sans origine publique. Toutes
// les pages sont SSR et `getDeploymentConfig()` relit l'origine au runtime
// (SITE_URL ou BETTER_AUTH_URL depuis .env.render), donc `site` peut rester
// absent du build sans conséquence — aucune intégration ne l'utilise ici.
let site;
try {
  site = getDeploymentConfig().publicOrigin;
} catch {
  // Build sans environnement : l'origine sera résolue à chaque requête.
}

// Le même dépôt produit deux artefacts : le serveur Node standalone (défaut,
// utilisé par Docker/Render et les tests de smoke) et le build Vercel. Le choix
// se fait au moment du build, sans toucher au code source, via `ASTRO_ADAPTER`.
// L'adaptateur Vercel n'est instancié que lorsqu'il est explicitement sélectionné.
const isVercel = process.env.ASTRO_ADAPTER === 'vercel';
const adapter = isVercel ? vercel() : node({ mode: 'standalone' });

// Chaque cible écrit dans son propre dossier : un build Vercel ne doit jamais
// nettoyer ni remplacer l'artefact Node utilisé par Docker/Render et le smoke.
const outDir = isVercel ? 'dist-vercel' : 'dist';

export default defineConfig({
  site,
  outDir,

  // Astro 7 fait passer le défaut de compression HTML de true à 'jsx' ; on
  // explicite true pour conserver le rendu actuel du texte (mots non collés).
  compressHTML: true,

  adapter,

  integrations: [
    icon({
      include: {
        mdi: ['*'],
        openmoji: ['*'],
        'circle-flags': ['*'],
      },
    }),
    // Le sitemap n'est pas généré par @astrojs/sitemap : toutes les pages
    // publiques sont SSR, donc l'intégration n'émettrait qu'une entrée locale.
    // Les routes src/pages/sitemap-index.xml.ts et sitemap-0.xml.ts produisent
    // le document à partir de l'origine SITE_URL et des loaders publics.
  ],

  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Playfair Display',
      cssVariable: '--font-playfair',
    },
    {
      provider: fontProviders.google(),
      name: 'Cormorant Garamond',
      cssVariable: '--font-cormorant',
    },
    {
      provider: fontProviders.google(),
      name: 'Manrope',
      cssVariable: '--font-manrope',
    },
  ],

  i18n: {
    defaultLocale: DEFAULT_LOCALE,
    locales: [...LOCALES],
    routing: 'manual',
  },

  // Image service (fix erreur /_image)
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp'
    }
  },

  // Vite
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    optimizeDeps: {
      noDiscovery: true,
    }
  },

  // Server
  server: {
    port: 4321,
    host: true
  },

  // Nettoyage
  telemetry: false,
  devToolbar: {
    enabled: false
  }
});