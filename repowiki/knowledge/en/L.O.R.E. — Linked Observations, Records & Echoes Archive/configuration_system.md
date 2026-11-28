## What system/approach is used

The repository publishes its Markdown archive as a VitePress site under `site/`. There is no runtime application configuration layer (no `.env`, YAML/TOML loaders, feature flags, or secrets manager). The only "configuration" present is site-level VitePress configuration plus a prebuild script that syncs the root archive into `site/docs/archive/` so that `docs/archive/...` mirrors the repo's top-level Markdown tree.

## Key files and packages

- `site/.vitepress/config.ts` — single-source-of-truth VitePress site config
- `site/package.json` — build/dev scripts; `dev` and `build` both run `node scripts/sync-archive.mjs` before VitePress
- `site/scripts/sync-archive.mjs` — prebuild step that mirrors root Markdown into `site/docs/archive`
- `site/tsconfig.json`, `site/env.d.ts` — TypeScript/type declarations used by `vue-tsc` in `typecheck`/`build`

No other project-wide config files exist at the repo root (`package.json` is absent there) — the repository is essentially a Markdown content source; the `site/` sub-project is the only software with runtime behavior.

## Architecture and conventions

- **Static-site-first**: The whole archive is built via `vitepress build`; there is no server-side process consuming environment variables.
- **Single config file**: All site options live in one file, `site/.vitepress/config.ts`:
  - `title`: `"L.O.R.E. — The Cairns"`
  - `srcDir: "docs"` tells VitePress to source content from `site/docs/`
  - `base: "/lore-cairns/"` mounts the site under `/lore-cairns/` on the host origin
  - `cleanUrls: false` enables `.html` page suffixes
  - `themeConfig.nav` hard-codes three nav entries (`Start Here`, `Index`, `Leave a Stone`) linking into `/archive/...` and `/leave-a-stone.html`
  - Search uses the local provider; outline label is set to `"On this page"`.
- **Archive mirroring convention**: The npm `dev` and `build` scripts run `node scripts/sync-archive.mjs` first. This prestep copies each top-level `.md` from the repo root into `site/docs/archive/` (alongside already-published per-topic archives) so the published navigation routes match the in-repo folder structure. A contributor adds new root Markdown without modifying any config; the sync script makes it appear in the site.
- **No layered config loading**: There is no merge of env vars / defaults / overrides. The only configurable values are literal strings inside `config.ts` and the package scripts in `package.json`.
- **TypeScript build hygiene**: `vue-tsc --noEmit -p tsconfig.json` runs during `build`/`typecheck` to validate the TS config and type-check without emitting JS artifacts; `@types/node` provides types for the sync script.

## Conventions and constraints observed

- All site content lives under `site/docs/` because `srcDir` is set to `"docs"`; anything outside that path is ignored by VitePress.
- Root-level narrative Markdown is not copied manually — it is synchronized automatically by `scripts/sync-archive.mjs` when running `pnpm dev` or `pnpm build`.
- The deployed URL base is fixed to `/lore-cairns/`; this couples deployment to a path-mounted service unless `site/.vitepress/config.ts` is edited.
- Navigation is explicit and manual: adding a new archive folder does not auto-generate a nav item; one must edit `themeConfig.nav`.
- No `.env*`, environment-variable interpolation, feature-flag registry, or secret handling exists anywhere in the repository — configuration is entirely declarative in `config.ts` and `package.json`.