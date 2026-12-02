# Copilot instructions for the L.O.R.E. Cairns Wiki

## Project shape

- This is a VitePress 1.6 static wiki.
- Visitor-facing Markdown lives under `repowiki/en/content`.
- VitePress configuration lives in `.vitepress`; the output is `.vitepress/dist`.
- GitHub Pages deploys from `.github/workflows/pages.yml` after pushes to `main`.
- Use Node.js 22.12 or newer locally. The Pages workflow uses Node.js 24.

## Changes and voice

- Preserve the archive's meaning, humor, emoji, dashes, names, and conversational tone.
- Make focused changes. Do not simplify or remove cairns merely to make a layout shorter.
- Prefer published Cairns pages for visitor-facing source links. Use GitHub source links only when no published destination exists.
- Keep source navigation close to the content it supports:
  - `**Adjacent Cairns**` with `*(Diagram Sources)*` below it.
  - `**Related Trails**` with `*(Section Sources)*` below it.
- Use descriptive link text ending with a useful action such as `→ Read the cairn`.
- Do not leave new `file://` links in visitor-facing Markdown.
- Preserve text alternatives for Mermaid diagrams. Add a short description beside a diagram when its structure is not otherwise explained.

## Diagrams

- Mermaid source remains in Markdown fences.
- The site uses Mermaid 12 with `vitepress-mermaid-renderer`; do not reintroduce an unmaintained wrapper with an incompatible peer range.
- Keep Mermaid's `securityLevel: 'strict'`.
- For oversized structures, preserve the complete diagram and prefer adding a readable overview or child diagrams rather than deleting detail.
- Check large diagrams at realistic viewport sizes and verify zoom, reset, and fullscreen controls still work.
- Distinguish new rendering regressions from known pre-existing Mermaid syntax failures by comparing against the current `main` baseline.

## Validation

- Install from the lockfile with `npm ci` before final verification.
- Run `npm run build` for any change affecting site output.
- Run `git diff --check` before staging.
- For dependency changes, use a clean install and inspect peer compatibility before accepting the update.
- For diagram changes, verify the affected page in a browser preview and check for syntax or console errors.
- After a Pages deployment, verify that the workflow succeeded and that affected live URLs return successfully.

## Git and publishing

- Do not commit, push, merge, close pull requests, or publish without explicit user approval.
- Do not stage or publish unrelated files. In particular, leave local `.github/reviews/` reports alone unless the user explicitly includes them.
- If approval is given to commit, include the Copilot co-author trailer:

  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`

- Treat an update as live only after the GitHub Pages workflow for the pushed commit succeeds.
- Never expose secrets, private submission details, credentials, or personal inbox information in public files.
