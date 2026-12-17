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

## Names and commits

- Public content names Sloth, Bird and Qoder. Real names and email addresses
  stay out of file contents and commit messages; the sites' own addresses are
  the exception.
- Commits made together end with "Built together by Sloth and Qoder."
