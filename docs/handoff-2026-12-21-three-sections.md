# Three sections — where phase 1 stopped (2026-12-21)

A dated handoff, not a front door. It sits in `docs/` because only
`repowiki/en/content` is built, so this file is never published.

The goal is Sloth's, from 2026-12-17: *"a section each for 'L.O.R.E. Cairns' —
'Acta-Diurna' - 'L.O.R.E. Cairns Gallery'"*. This records the first bend of it.

## Decisions already made

Three calls Sloth made on 2026-12-21, so they do not get re-litigated:

1. **Existing Cairns URLs stay where they are.** The new sections land beside
   them at `/acta-diurna/` and `/gallery/`. Nothing moves under a `/cairns/`
   prefix, so every link already pointing in from the Cairns site, the gallery
   footer and the READMEs keeps working.
2. **The trail convention applies uniformly in the new sections only.** Every
   `**Section sources**` becomes `**Related Trails**` + `*(Section Sources)*`,
   every `**Diagram sources**` becomes `**Adjacent Cairns**` +
   *(Diagram Sources)*, and link text ends in an action. The Cairns section
   keeps its mixed state for now — see *Deferred* below.
3. **Acta first, then Gallery.** Two pushes, two review points, so a recipe
   mistake lands 22 times rather than 59.

## State right now

Nothing is committed and nothing is pushed. Three uncommitted entries:

- `M  .vitepress/config.ts` — 22 new rewrites, sidebar converted from an array
  to a path-keyed object, nav gained an Acta Diurna entry.
- `?? repowiki/en/content/Acta Diurna/` — 22 pages, repaired.
- `?? tools/` — the repair script and the Acta name map.
- `?? docs/` — this file.

*(Dated note, 2026-12-22: all four were committed as `1e640fe` and pushed on
Sloth's word — "Commit those four and push them" — and Pages run 50923653942
deployed them green. The section is live at
`https://hybertius.github.io/L.O.R.E-Cairns-Wiki/acta-diurna/`; all 22 pages
return 200, and the existing Cairns pages are unaffected. `docs/`, `tools/` and
`AGENTS.md` return 404, confirming only `repowiki/en/content` publishes.*

*The blocker below went out with it: `deployment-and-static-packaging.html` is
live at 28,205 bytes against 79,783–101,495 for its siblings, so a visitor
reaching it gets a page with no diagrams and most of its body missing. Sloth
knew this when he asked for the push — it was reported to him the evening
before — so it is a chosen state, not an oversight. Fixing it is still the first
bend, and the fix deploys on push the same way.*

*One thing had to change before the push could go: the re-run command below
originally spelled out the owner/repo slug literally, and the push guard blocks
a bare owner slug in added lines with no marker to lift it. It now derives the
slug from the Acta working copy, which keeps the command runnable and the diff
clean. The guard's name check passed on everything else — the 1,189 generated
blob URLs are all in the exempt `github.com/...` form.)*

The sidebar conversion is load-bearing, not cosmetic: an array sidebar renders
on every page, so 59 generated pages appended to it would follow a visitor
through the whole wiki. Path-keyed means each section carries its own tree.
VitePress picks the first matching key, so `'/acta-diurna/'` must stay above
`'/'` in the object.

## The one blocker

`repowiki/en/content/Acta Diurna/Deployment & Static Packaging.md` throws
during SSR:

```
TypeError: Cannot read properties of undefined (reading 'ref')
    at _sfc_ssrRender (.../.vitepress/.temp/acta-diurna_deployment-and-static-packaging.md.js:56:1048)
```

VitePress logs it and continues, so `npm run build` prints *build complete*.
The page is nonetheless **truncated**: 28,205 bytes where its siblings run
78,000–122,000, with zero `language-mermaid` divs and zero *Related Trails*
blocks in the output. The other 21 pages build complete. Do not trust a green
build message here — check the output size.

**Ruled out:** bare HTML or placeholder tags outside code fences and inline
code. A scan of that page stripping both found nothing. The `<anything>`,
`<string>` and `<locale>` tokens in the section are all inside backticks and
are not the cause.

**Not yet identified.** Clear paths for the next bend, cheapest first:

1. Bisect the page. Build it with the prose only, then with the mermaid blocks
   only. That separates a Markdown-structure cause from a diagram cause.
2. Compare it against the 21 that work. It is the only page whose subject is
   the publish workflow, so it is the only one citing
   `.github/workflows/publish-static.yml` heavily — check whether a YAML-ish
   token in prose is being read as a tag.
3. Look at the compiled artifact named in the trace,
   `.vitepress/.temp/acta-diurna_deployment-and-static-packaging.md.js` around
   the reported offset. It shows what Vue actually compiled, which beats
   guessing from the Markdown.
4. If it resists, the fallback is to publish the other 21 and hold this page
   out of the sidebar — but that is a last resort, not a plan, and it is
   Sloth's call.

## Re-running the Acta pass from scratch

The pristine source is the generated tree in the Acta repo, which is
git-ignored and can be regenerated:
`C:\Qoder Workspaces\Acta-Diurna\.qoder\repowiki\en\content`. The repaired copy
in `repowiki/en/content/Acta Diurna/` is the durable one.

```sh
cd "C:/Qoder Workspaces/L.O.R.E Cairns - Wiki"
cp -r "C:/Qoder Workspaces/Acta-Diurna/.qoder/repowiki/en/content/." \
      "repowiki/en/content/Acta Diurna/"

# The live Acta repository's owner/name slug, read from the working copy rather
# than written out here: the push guard checks added lines for private names,
# and the owner is one. Deriving it keeps this command runnable and clean.
ACTA_REPO="$(git -C "C:/Qoder Workspaces/Acta-Diurna" remote get-url origin \
  | sed -E 's#^https://github\.com/##; s#\.git$##')"

node tools/repair-source-links.mjs \
  --dir "repowiki/en/content/Acta Diurna" \
  --repo "$ACTA_REPO" \
  --branch master \
  --names tools/link-names/acta-diurna.json
```

An overwrite-copy restores the pristine content; there is no need to delete the
folder first, and on Windows `rm -rf` fails with *Device or resource busy* when
the shell's own cwd is inside it.

Expected output: 22 pages changed, 22 cite blocks, 22 referenced labels, 124
cite list items, 296 Related Trails, 147 Adjacent Cairns, 1189 source links.
124 + 1189 + 1 = 1314, which is every `file://` the generator emitted; the
surviving one is prose in a troubleshooting table at `Getting Started.md:464`
and is meant to survive.

### Integrity checks, with the numbers they should give

```sh
D="repowiki/en/content/Acta Diurna"
grep -ro 'file://' "$D" --include=*.md | wc -l          # 1
grep -ro '<cite>'  "$D" --include=*.md | wc -l          # 0
grep -rh '^```'    "$D" --include=*.md | wc -l          # 328
find "$D" -name '*.md' -print0 | xargs -0 cat | wc -l   # 12436
find "$D" -name '*.md' -print0 | sort -z | xargs -0 \
  awk '/^```mermaid$/{f=1;next} /^```$/{if(f)f=0} f' | sha256sum   # 34fdfc2b91b91781...
```

The line count is the strong one. 12436 is exactly baseline 11151 minus 44
`<cite>`/`</cite>` lines plus 886 label lines, so it proves nothing was added
or dropped beyond the labels. The mermaid hash proves the diagrams are
byte-identical. Baseline for comparison was captured before the first run; if
the source tree is regenerated, re-capture it.

## Generator defects found, and how they are handled

Four, all corrected in the copy rather than upstream:

| Defect | Handling |
| --- | --- |
| `src/scripts\app.js` — backslash for slash | normalized by the script |
| `src/styles/screes.css` — typo | `aliases` in the name map |
| `docs/user-flow.md` — moved by the 2026-12-20 docs restructure | aliased to `Older Builds/Older Docs/user-flow.md`, its real home |
| `#L105-115` — malformed range anchor, 2 of them | normalized to `#L105-L115`; GitHub does not read a range without the second `L` |

The `user-flow.md` one is worth knowing about: the tree was generated
2026-12-21 22:10, *after* the move, and still cited the old path. So generated
citations can lag the tree they came from. Every target path should be checked
for existence against the live repo, not assumed.

## Phase 2 — the Gallery

Same recipe, bigger tree: 37 pages, 1805 `file://` links, 239 mermaid
diagrams. Source is `C:\Qoder Workspaces\L.O.R.E-Cairns-Gallery\.qoder\repowiki\en\content`.

Differences to plan for:

- **Branch is `main`, not `master`.** The script takes `--branch`, so this is a
  flag, but getting it wrong silently produces 404s.
- **It needs its own name map**, `tools/link-names/gallery.json`. Expect more
  distinct target paths than Acta's 27.
- **Filenames are nastier.** They carry literal `&`, `,`, parentheses, and one
  underscore standing in for a colon:
  `Layout Skeleton_ Masthead, Skip-Link, Footer.md`. Rewrites sidestep all of
  it by mapping every page to a clean kebab URL — that is why every page gets a
  rewrite entry rather than relying on the raw path. The Cairns pass already
  learned that built filenames keep literal `,` and `&`, so `%2C` and `%26`
  links 404.
- **One nesting level deeper than Acta.** `Data Model & Manifest Reference/
  PictureEntry Schema & Variant Rules/` holds four files three levels down.
- **Capture the baseline before running**, and expect the same SSR class of
  failure. Check output sizes per page, not just the build message.

The seven sidebar groups the generated folders already imply: Getting oriented
(4), Data model & manifest (7), Behaviour — gallery.js (7), UI components &
layout (5), Styling system (4), Building the gallery (4), Architecture &
shipping (6).

## Phase 3 — the shared front door

This is where three stacked wikis become one. Not started, and deliberately not
started early:

- Nav becomes `Start Here · The Cairns · Acta Diurna · Gallery · Contributing`.
  *"The Cairns"* needs a landing, which means either a handwritten `/cairns/`
  front door or renaming the existing `Collections` entry. Phase 1 only added
  the Acta entry and left the rest alone, to avoid churning this twice.
- A Start Here that names all three surfaces.
- Cross-links between them: Acta's pile ↔ Cairns stones ↔ gallery pictures.
  This is the part with real editorial judgement in it.
- **Visitor-facing links.** `AGENTS.md` says they point at published pages
  where one exists and at GitHub sources only where none does. The script does
  *not* inject these — it stays a faithful repair. Acta's published surface is
  a single app at `https://hybertius.github.io/Acta-Diurna/`, so the curated
  set is small and belongs here, by hand, on the section front door and a few
  key pages.

## Deferred, and still open

- **The Cairns section's own raw blocks.** 268 `**Section sources**` and 111
  `**Diagram sources**` remain unconverted there, against 38 *Related Trails*
  and 24 *Adjacent Cairns* that were done by hand on Getting Started and a few
  collection pages. `AGENTS.md` describes the trail convention as though it were
  uniform, and it is not. Roughly 379 blocks if it ever gets finished.
- **`AGENTS.md:38` and `:64`** both say some generated pages still contain
  `file://` links. The count in `repowiki/en/content` is zero and has been
  since `4ef7c4b`. That wants a dated note beside the lines, not a rewrite.
- **`wiki_plan.yaml` was never written.** The `/knowledge-plan` from
  2026-12-18 was turned aside by an AGENTS.md question and never resumed. Its
  open questions — audience, whether the generator plans fresh titles or keeps
  these, knowledge-card boundaries — bear on whether the Gallery section is
  generated again or repaired as-is.
- **Knowledge cards stay unpublished.** Ten per repo, under `knowledge/` not
  `en/content`, so `srcDir` excludes them. That matches what the Cairns section
  already does. Confirmed as intentional, not an oversight.

## Shell gotchas hit on this machine

- Filenames with spaces and `&` break `$(find ...)` word-splitting. Use
  `find ... -print0 | xargs -0`.
- `awk -F:` on a count-per-file result mis-splits, because Windows paths
  contain a colon in `C:`. The sum silently becomes the path.
- `rm -rf` on a directory that is the shell's own cwd fails with *Device or
  resource busy*. Step out first, or overwrite-copy instead.

---

## Dated note, 2026-12-22 — the blocker is fixed (locally, not pushed)

Root cause was not mermaid and not a tag. On line 219 an **inline code span**
held GitHub Actions syntax: `` `if: ${{ github.ref == 'refs/heads/master' }}` ``.
VitePress leaves `{{ ... }}` unescaped inside inline `<code>` elements (unlike
fenced code blocks, where syntax highlighting separates tokens into spans and
breaks up `{{`). Vue's template compiler therefore compiled that `<code>` into:

```js
_createElementVNode("code", null, "if: $" + _toDisplayString(_ctx.github.ref == 'refs/heads/master'), 1)
```

In SSR `_ctx.github` is undefined, so reading `.ref` threw
`Cannot read properties of undefined (reading 'ref')` — the exact property name
in the trace — and aborted rendering mid-table. That is why the page came out at
28,205 bytes with none of its body or source blocks after that point.

Fix applied on line 219: write that one span as raw HTML `<code v-pre>…</code>`
so Vue skips compiling inside it (output HTML is a plain `<code>` and the browser
shows the literal `${{ … }}` verbatim).

Verified: `npm run build` completes with no SSR errors; all 22 Acta pages render
and the smallest is 78,175 bytes (the fixed page is 86,314, with all 7 mermaid
blocks and 7 Related Trails blocks). Checked in a real browser against local
`vitepress preview` only. **Not committed or pushed as of writing** — pushing to
wiki deploys, so it waits for Sloth's word.

**Rule for phase 2 (Gallery) and any future generated pages:** before building,
scan inline code spans outside fences for `{{` (a lone `}}` is harmless) and
rewrite any hit as `<code v-pre>…</code>`. Scan run on the 22 Acta pages found
exactly this one span. Also note the general lesson that held here: a scan that
strips inline backticks can hide the very bug inline code causes — Vue compiles
`<code>` contents too.

Follow-up on verification, same day: in a real browser against local preview the
fixed page renders end to end (text reaches Conclusion, all 7 Related Trails
blocks, the GitHub expression shown verbatim) and the Acta sidebar shows Acta
groups only (path-keyed sidebar works). Two traps for future browser checks of
this wiki: `vitepress-mermaid-renderer` lazy-renders offscreen diagrams with an
IntersectionObserver — `data-mermaid-processed` is set immediately while SVGs
only appear when scrolled to, so a check that never scrolls sees zero SVGs and
is lying to you; and the lone console error on local preview is `favicon.ico`
404. Gallery raw source scanned for inline-code `{{`: **0 spans**.
