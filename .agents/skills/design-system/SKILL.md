---
name: design-system
description: Build and change UI in this repo with Starwind primitives, theme tokens, localised strings and RTL. Use when adding a page section, card, form, navbar/footer or admin panel, changing colours or typography, or when a UI fails the contrast or module-contract checks.
---

# Design system

Primitives live in `src/components/starwind/`. Domain UI lives in `src/modules/<domain>/components/`. Pages compose modules; they do not invent markup.

## Steps

1. **Reach for the existing primitive first.** Check `src/components/starwind/` for Button, Card, Input, Toaster, Sheet, Dropdown, Tabs and friends before writing a custom element. Icons come from `astro-icon/components` with the Iconify sets declared in `package.json` (`mdi`, `circle-flags`, `openmoji`). Done when the new UI uses an existing primitive wherever one fits.

2. **Style with theme tokens, not literal colours.** `BaseLayout` injects `--<settingKey>` from `getThemeCssOverrides()` in `src/modules/content/loaders`. Use the Tailwind tokens (`bg-primary`, `text-muted-foreground`, `border-border`, `aria-pressed:*`) so admin theme changes apply. Done when no new hard-coded hex colour sits in a component.

3. **Make state accessible.** Toggle controls carry `aria-pressed` plus the matching `aria-pressed:` variants; icon-only buttons carry `aria-label`; asynchronous feedback carries `aria-live="polite"`. Done when the accessible state and the visual state change together.

4. **Localise every string.** Use `t(key, lang)` from `@/core/i18n`; add the key to all four files under `src/i18n/locales/`. `isRtl(lang)` in `BaseLayout` sets `dir`; prefer logical spacing (`ms-`, `me-`) so Arabic mirrors correctly. Done when `pnpm i18n:check` passes with the new key in every catalogue.

5. **Keep UI inside its module.** Cards, lists, single-item views and UI pieces go under `src/modules/<domain>/components/{cards,lists,single,ui}` and are re-exported by the barrel. Register a new presentation variant in `module.ts`. Done when `pnpm check:module-contracts` passes and the page renders module components through module loaders.

6. **Verify with the repo's guardrails.** Run `pnpm check` (typecheck, i18n, contrast, module contracts, tests) and open the page in a browser. Done when contrast passes and the layout reads correctly in both `fr` and `ar`.

## Reference

- `src/styles/starwind.css` holds the design tokens; Tailwind 4 and `tw-animate-css` are already configured.
- Toasts require `<Toaster />` in the layout. `AdminLayout` mounts it; public pages do not, so use inline status text there.
- The repo's own scripts are the source of truth for checks; see `package.json`.
- Reference pattern: `Ishaq74/atlaselle:src/components/molecules/Engagement/`; see `docs/research/architecture/astro-reference-repositories.md`.
