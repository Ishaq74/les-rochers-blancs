## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`Ishaq74/les-rochers-blancs`) using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles map to GitHub labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Onrender from zero

When the user wants to reconstruct the Render environment, read `docs/deployment/render/rebuild-existing.md` first. The factual platform references are under `docs/deployment/render/reference/`; the primary-source research is under `docs/research/platforms/render/`. The reconstruction runbook is destructive and must not be used as a normal first-deployment or update guide. The human can run `/onrender-from-zero` or `bash scripts/onrender-from-zero.sh`. Render dashboard logs are not accessible here; ask for the exact error line rather than inferring one. Use only cited UI labels; stop when a label or value is not documented.

## Architecture

Before writing any action, page, or component under `src/actions`, `src/pages`, or `src/components`, read [the Astro reference research](docs/research/architecture/astro-reference-repositories.md) §1. Domain code lives in `src/modules/<domain>/` (`module.ts`, `actions`, `loaders`, `schema`, `validation`, `admin`, `components/{cards,lists,single,ui}`, `i18n`); shared contracts live in `src/core/`. Done when every new domain file sits under its module, pages call module loaders and render module components (admin pages included), and `pnpm check:module-contracts` passes. See `CODING_STANDARDS.md`.

When writing or reviewing a public page, read the Astro reference research §6–7 and the reference's `BlogListingPage` and `BlogPostPage` before composing the layout. When a card or section needs a visual, read `src/modules/gallery/domain/default-media.ts` and `public/images/fallback/` first.

### Admin browser testing

Align the local admin account with the credentials in `.env` by running `pnpm seed:admin` before driving `/admin/*` in a browser; otherwise sign-in fails with an invalid-password error even though the dev server is healthy.
