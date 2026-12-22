# L.O.R.E. Cairns Wiki — notes for agents

Plain facts about this repository, written 2026-12-17 by Sloth and Qoder. They
describe how things are here; they are not orders. Most of the detail below was
salvaged from `.github/copilot-instructions.md`, which stays in place as a
record of moving between ecosystems.

## What this is

- A VitePress 1.6 static wiki explaining the L.O.R.E. Cairns. The default
  branch is `main`.
- The page content in `repowiki/en/content` is generated, then adjusted so this
  repository can publish it on its own. The aim is a section each for the
  L.O.R.E. Cairns, Acta Diurna and the L.O.R.E. Cairns Gallery.
- VitePress configuration lives in `.vitepress/`: `srcDir` is
  `repowiki/en/content`, the base path is `/L.O.R.E-Cairns-Wiki/`, URLs end in
  `.html` (`cleanUrls: false`), and the build output is `.vitepress/dist`.

## Building and publishing

- Node 22.12 or newer locally; the Pages workflow uses Node 24.
- `npm ci`, then `npm run build`, is the full check. `git diff --check` catches
  whitespace problems before staging.
- Pushing to `main` deploys through `.github/workflows/pages.yml`, so pushes
  here wait for Sloth's word.

## Voice and links

- The archive's meaning, humor, emoji, dashes, names and conversational tone
  carry over into the wiki. Pages are not shortened by simplifying or removing
  cairns.
- Visitor-facing links point to the published Cairns pages where one exists,
  and to GitHub sources only when none does.
- Source navigation sits close to the content it supports: **Adjacent Cairns**
  with *(Diagram Sources)* below it, and **Related Trails** with
  *(Section Sources)* below it. Link text ends with an action such as
  `→ Read the cairn`.
- Some generated pages still contain `file://` links, which do not work for
  visitors.

## Diagrams

- Mermaid source stays in Markdown fences. The site renders Mermaid 12 through
  `vitepress-mermaid-renderer`; an earlier wrapper was replaced because its peer
  range did not support Mermaid 12.
- Mermaid runs with `securityLevel: 'strict'`.
- Diagrams keep a text alternative or a short description beside them.
  Oversized diagrams are kept whole, with an overview or child diagrams added
  rather than detail removed.
- Some Mermaid syntax failures are older than any current change; comparing
  against `main` tells a new regression from a known one.

## Routes

- The footer carries "Exit — blank page" and "Start your own pile?", and the
  home page points to the gallery. The reasons are recorded in Acta Diurna's
  `docs/reader-routes.md`.

## Browser smoke checks

- The standing cross-surface smoke pass lives in Acta Diurna's
  `docs/browser-smoke-checks.md` — one canonical copy, not a duplicate here.
  Only `repowiki/en/content` is built, so this root file is not published.
- The checks that concern this wiki: getting-started loads; no `file://` links
  remain visible to a visitor (some generated pages still carry them); the
  Mermaid diagrams render with their text alternative beside them. Run against a
  local `npm run build` + preview, never the published site.
  *(Dated note, 2026-12-22: "never" is now **Ask, not Never** — allowed when
  Sloth asks or in a routine operation, otherwise after asking him first.)*

## How the docs are kept

- Older docs keep their original sentences; a dated note goes beside a stale line
  rather than over it.
- When a front-door document (the README) goes stale, retire the whole file with
  dignity instead of layering dated updates on top: move it into a dated archive,
  add a "superseded by" header, and re-base a clean current one that cross-links
  back. Only `repowiki/en/content` is built, so a root `docs/` archive stays in
  the repository and is never published.
  Example command: `git mv README.md "docs/Readme Iterations/README-YYYY-MM-DD.md"`

## Names and commits

- Real names, email addresses and other sensitive information stay out of file
  contents, commit messages and published content. Chosen public handles are
  attribution, not exposure — a handle marks who is speaking, not a secret kept.
  Checkable rule: if names or addresses appear which are not covered by existing
  agreements, treat them as sensitive, then ask to clarify. If uncertainty arises
  regarding the information being handled, treat it as sensitive until
  clarification has been requested and has arrived.
- When collaborating, include all contributors in the commit message in any order:
  "By (contributor X) and (contributor Y)", extending beyond two in the same
  manner. Shortened from e.g. "Built together by Sloth and Qoder" — an intentional
  change: same meaning, less writing, and the brevity is an outcome. Previous
  commits remain the same.
