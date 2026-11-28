## What system/approach is used
This repository is an L.O.R.E. (Linked Observations, Records & Echoes) archive of Markdown documents. The only build system is a **VitePress** static site published to **GitHub Pages**. There are no Makefiles, Dockerfiles, cross-compilation targets, or test frameworks in the repo. Dependency management is through npm with `package-lock.json`.

## Key files and packages
- `site/package.json` — declares VitePress 1.6.x, Vue TS tooling, TypeScript, and four scripts: `dev`, `build`, `preview`, `typecheck`. No lint/format/test scripts are present.
- `site/.vitepress/config.ts` — VitePress config: `srcDir: "docs"`, `base: "/lore-cairns/"`, `cleanUrls: false` (serves `.html`). Nav entries point into the generated `/archive/...` tree.
- `site/scripts/sync-archive.mjs` — custom prebuild step that recursively copies every `.md` file from the repository root into `site/docs/archive/`, skipping `node_modules` / `.git` / `site`; renames `INDEX.md` → `index.md`, replaces `#` with `-` in paths, and normalizes `%23` in content.
- `.github/workflows/deploy-site.yml` — GitHub Actions workflow that runs on push to `main` and `workflow_dispatch`, uses `actions/setup-node@v4` with Node 22 + npm cache keyed off `site/package-lock.json`, installs via `npm ci`, runs `npm run build`, uploads `site/.vitepress/dist`, then deploys through the `github-pages` environment.
- `.github/copilot-instructions.md` — documents the npm script surface, the external Formspree submission endpoint (`VITE_STONE_SUBMISSION_ENDPOINT`), and the deployment flow.
- `site/README.md`, `site/CARING-FOR-THE-CAIRNS.md` — user-facing docs describing `npm.cmd ci` / `dev` / `build` / `preview` for Windows contributors.

## Architecture and conventions

### Source-of-truth separation
The canonical artifacts live at the repository root as plain Markdown. They are **not** edited directly inside `site/docs/archive/`. Every dev/build invocation first runs `node scripts/sync-archive.mjs` which deletes and recreates `docs/archive/` from the repo root. This makes root-level Markdown the single source of truth; the `docs/` tree under `site/` is a generated staging area (and appears in `.gitignore`).

### Pre-sync convention enforced by code
`sync-archive.mjs` applies deterministic transformations during the copy:
- Files named `INDEX.md` are rewritten to `index.md` so VitePress treats them as section roots.
- Filename hash fragments (`#`) are replaced by dashes so the URL fragment doesn't collide with filename hashing in VitePress routing.
- Content-level `%23` sequences are replaced by literal `-` to keep encoded hashes readable.
- Hidden directories (`node_modules`, `.git`) and the `site/` subtree itself are skipped, preventing recursive re-cycling.

### Build pipeline surface
```text
npm ci (or npm install) ──► npm run dev   │ local watcher (VitePress)
                           npm run build  │ sync → vue-tsc typecheck → vitepress build
                           npm run typecheck │ standalone vue-tsc
                           npm run preview │ serve .vitepress/dist
```
The `build` script chains three stages: archive sync, TypeScript/Vue typechecking via `vue-tsc --noEmit -p tsconfig.json`, then `vitepress build`. There is no separate linting or unit-test stage.

### Deployment model
- A single workflow job builds on `ubuntu-latest`, running from `site/`, and uploads the built artifact at `site/.vitepress/dist`. It does not use a Pages framework preset; the output directory is explicit.
- The deployment job depends on the build job and publishes via `actions/deploy-pages@v4` against a `github-pages` environment.
- The workflow sets `VITE_STONE_SUBMISSION_ENDPOINT=https://formspree.io/f/xljbdwzd` so the Formspree-backed comment form works in CI.
- CI uses **Node.js 22** (per the workflow); `copilot-instructions.md` also states Node 22, though the environment summary reports Node 24 locally — `site/package.json` has no `engines` field so the exact runtime is not declared in the package manifest.
- No Dockerfile exists; containerization is delegated entirely to GitHub-hosted runners.

### Constraints reflected in configuration
- Clean URLs are disabled (`cleanUrls: false`), so VitePress emits `.html` suffixes. This is both a config choice and a deployed-path contract (nav links and search all target `.html`).
- The site is served under the path prefix `/lore-cairns/` (`base` in VitePress config), matching how it is embedded under that subpath in another project (`L.O.R.E. Cairns Documentation Site`).
- No tests, linters, or formatting tools are declared. The authoritative validation command is `npm run build` — there is no separate `lint`, `test`, or `format` script.

## Conventions and constraints
- Contributors edit Markdown at the repository root, not inside `site/docs/archive/`. Editing the generated archive will be overwritten on the next sync step.
- To develop locally from the `site/` directory, install dependencies and run one of the documented commands (`dev`, `build`, `preview`, `typecheck`). On Windows terminals, the docs explicitly recommend `npm.cmd` instead of bare `npm`.
- New top-level Markdown is automatically picked up on the next sync; there is no index declaration to maintain — navigation is driven by the static nav menu plus the generated `/archive/` tree.
- CI enforces `npm ci` (locked-install-only mode), so `package-lock.json` and its sha must be committed alongside any dependency change.
- The only deployment gate is pushing to `main`; tag-based or PR-triggered releases do not exist in this workflow.