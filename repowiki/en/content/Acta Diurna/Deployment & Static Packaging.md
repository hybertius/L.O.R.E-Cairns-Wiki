# Deployment & Static Packaging

**Referenced Files in This Document**
- tools/prepare-static.mjs
- .github/workflows/publish-static.yml
- tests/reliability.test.mjs
- src/index.html
- README.md
- .gitignore

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Pre-Deployment Verification Checklist](#pre-deployment-verification-checklist)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction

This document describes how Acta Diurna is turned into a static website and published through GitHub Actions. The project ships as plain HTML, CSS and JavaScript with no build step, so deployment consists of two cooperating parts:

- A **local static packaging tool** at `tools/prepare-static.mjs` that copies exactly the files the browser needs into a fresh `dist/` directory and rewrites one asset path segment.
- A **manual GitHub Actions workflow** at `.github/workflows/publish-static.yml` that runs only on demand, validates the bundle with an automated reliability test, and uploads only `dist/` for GitHub Pages.

Both parts are intentionally narrow: they do not install dependencies, do not run a full build, do not configure a remote repository, and do not publish on push. The README records this as a 2026-12-16 preparation milestone.

## Project Structure

The relevant layout for deployment is small and explicit:

```mermaid
graph TB
    Root["Repository root"] --> Src["src/"]
    Root --> Assets["assets/"]
    Root --> Tools["tools/"]
    Root --> Tests["tests/"]
    Root --> Workflow[".github/workflows/"]
    Root --> Docs["docs/"]
    Root --> Gitignore[".gitignore"]

    Src --> Index["index.html"]
    Src --> Scripts["scripts/app.js, domain.js, locale.js, weekly-summary.js"]
    Src --> Styles["styles/tokens.css, base.css,<br/>components.css, screens.css"]

    Assets --> Images["1.png, 2.png,<br/>empty-state-sloth.png,<br/>activity-* and selection-* SVGs"]

    Tools --> Preparer["prepare-static.mjs"]
    Tests --> Reliability["reliability.test.mjs"]
    Workflow --> Publish["publish-static.yml"]
    Docs --> Debrieftxt["debriefs/"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)

The file list below maps directly onto the hard-coded whitelist inside the packaging tool. Only twenty source entries (`src/...`) and nine assets (`assets/...`) appear there — 29 packaged files — plus the generated `.nojekyll` marker.

| Category | Path in repository | Notes |
|---|---|---|
| Markup | `src/index.html` | Entry point; loads four style sheets and one module script. |
| Markup | `src/public-logs.html` | Read-only public log viewer page. |
| Markup | `src/public-log-compose.html` | Composer page with the consent gate. |
| Markup | `src/public-logs-notice.html` | The notice page (version tracked in config). |
| Script | `src/scripts/app.js` | Application bootstrap and UI wiring. |
| Script | `src/scripts/domain.js` | Planning domain logic used by `app.js`. |
| Script | `src/scripts/locale.js` | Locale catalogue and translation helpers. |
| Script | `src/scripts/weekly-summary.js` | Weekly summary rendering helper. |
| Script | `src/scripts/link-chain.js` | Link records and public-only chain verification. |
| Script | `src/scripts/public-log-format.js` | Canonical payload rules and bundle verification. |
| Script | `src/scripts/public-logs-view.js` | Viewer logic for `public-logs.html`. |
| Script | `src/scripts/public-log-compose.js` | Composer logic: drafts, consent, packets and mailto. |
| Style | `src/styles/tokens.css` | Design tokens shared across styles. |
| Style | `src/styles/base.css` | Base resets and typography. |
| Style | `src/styles/components.css` | Shared component rules. |
| Style | `src/styles/screens.css` | Screen-level and viewport rules. |
| Data | `src/public-logs.chain.json` | The log chain itself — a pure array of signed links. |
| Data | `src/public-logs.payloads.json` | Payload map keyed by link digest, with entries and withdrawn. |
| Data | `src/public-chain-keys.json` | Trusted public signing keys. |
| Data | `src/public-logs-config.json` | Mailbox, GPG fields, notice version and consent labels. |
| Image | `assets/1.png` | Cairns excerpt thumbnail. |
| Image | `assets/2.png` | Cairns excerpt thumbnail. |
| Image | `assets/empty-state-sloth.png` | Empty-state illustration. |
| Image | `assets/activity-confirmed.svg` | Confirmation activity icon. |
| Image | `assets/activity-home.svg` | Home activity icon. |
| Image | `assets/activity-option.svg` | Option activity icon. |
| Image | `assets/activity-time.svg` | Time activity icon. |
| Image | `assets/selection-activity.svg` | Activity selection indicator. |
| Image | `assets/selection-time.svg` | Time selection indicator. |
| Generated | `dist/.nojekyll` | Jekyll skip marker produced by the tool. |

Files that exist but are **not** copied include every entry under `docs/` (including `docs/debriefs/`), the entire `tests/` folder, any credentials, and anything written at runtime by the browser. The `.gitignore` already excludes `dist/`, `build/`, environment variables, private keys and secrets from version control.

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L8-L24)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L10-L14)
- [Git ignore rules → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.gitignore#L1-L30)

## Core Components

### The static packaging tool — line by line

The tool is deliberately short and uses only built-in Node modules. Its behaviour can be read as a sequence of six phases.

**Phase 1 — Import capabilities.** Three built-in submodules are imported: asynchronous filesystem operations, path resolution utilities, and URL-to-path conversion. No third-party packages are involved, which keeps the packaging step dependency-free.

**Phase 2 — Resolve the repository root.** The first executable statement converts `import.meta.url` into a filesystem path and steps up one directory level with a trailing `../`. That becomes `root`, the canonical project root against which both input and output paths are resolved. This avoids any reliance on the current working directory.

**Phase 3 — Determine the destination.** The destination is computed by resolving a command-line argument from `process.argv[2]`, falling back to the literal string `"dist"`. Because `resolve(root, ...)` is always used, the user-supplied path is anchored to the repository rather than relative to wherever `node` was invoked.

**Phase 4 — Record the whitelist.** The `files` array enumerates exactly the entries to copy. Every entry is expressed relative to `root` using a leading `src/` or `assets/` segment. There are no glob patterns, no directory walks and no exclusion list.

**Phase 5 — Transform each entry concurrently.** For every listed file the tool reads it synchronously via `Promise.all`, then returns a pair describing the target path and data. Two transformations apply:

- Any entry whose path starts with `src/` has its first four characters stripped, so `src/scripts/app.js` becomes `scripts/app.js` inside the package. Entries without the `src/` prefix pass through unchanged.
- Any file ending in `.js` has its content converted to a UTF-8 string and all occurrences of the substring `../assets/` replaced with `assets/`. This compensates for the fact that `src/index.html` references assets relative to its own location while the packaged page will live at the archive root. Non-JS files are written with their original buffer intact.

**Phase 6 — Create directories, write files, emit the marker and report.** Before the loop begins, the destination directory itself is created. Each entry's parent directory is then created with `{ recursive: true }`, guaranteeing nested paths such as `scripts/` and `styles/` exist even if the package tree were later deepened. All targets are written, followed by an empty `.nojekyll` marker placed at `resolve(destination, ".nojekyll")`. Finally a single log line reports the total count — the number of processed entries plus one for the marker — and states explicitly that nothing was deployed.

```mermaid
flowchart TD
    Start(["Tool entry"]) --> Imports["Import fs/promises, path, url<br/>built-in modules"]
    Imports --> Root["Resolve root from import.meta.url + '..'"]
    Root --> Dest["Resolve destination from process.argv[2] or 'dist'"]
    Dest --> Whitelist["Read hard-coded files whitelist"]
    Whitelist --> Map["For each file: readFile(resolve(root, file))"]
    Map --> Transform{"path starts with 'src/'?"}
    Transform -->|Yes| Strip["Strip leading 4 chars -> scripts/*.css etc."]
    Transform -->|No| KeepPath["Keep path as-is -> assets/*"]
    Strip --> DataCheck{"file ends with '.js'?"}
    KeepPath --> DataCheck
    DataCheck -->|Yes| Rewrite["Replace '../assets/' with 'assets/'"]
    DataCheck -->|No| Buffer["Keep original Buffer"]
    Rewrite --> Entry["Collect { path, data }"]
    Buffer --> Entry
    Entry --> Next{"More files?"}
    Next -->|Yes| Map
    Next -->|No| MkRoot["mkdir destination"]
    MkRoot --> Loop["For each entry:<br/>mkdir -p dirname(target)<br/>writeFile(target, data)"]
    Loop --> Marker["Write empty .nojekyll at destination root"]
    Marker --> Report["console.log prepared count + 'Nothing deployed.'"]
    Report --> End(["Exit"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

**Important safety property.** The comment in `README.md` documents that the destination must not already exist. The tool does not delete an existing `dist/`; because `mkdir` without `{ force: true }` fails when the target exists, the command aborts instead of silently overwriting or merging stale content. This is the mechanism that prevents old artifacts from leaking into a new build.

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L79-L92)

### The readiness test — what it guards

The reliability test drives the "check reliability and packaging" step of the workflow. It uses only Node's built-in `test`, `assert`, `fs`, `os`, `path`, `url`, `child_process` and `vm` modules, matching the same dependency-free philosophy as the packaging tool.

The test constructs a minimal browser-like runtime inside an isolated context per tab. Key elements of the mock:

- `localStorage` backed by an in-memory `Map`, with an optional `failWrites` flag that throws a storage-quota error to exercise persistence failure paths.
- A `navigator.locks.request` queue that serialises callbacks behind a key, mirroring Web Locks behavior.
- A fake `document`/`window`/`Element` hierarchy, event dispatch, `<noscript>` detection, download blob handling, a controllable `Date.now()`, `crypto.randomUUID` and a shared error sink.
- An `openTab` factory that bundles the application sources into a closure and exposes helpers such as `setTime`, `click`, `submit`, `input`, `chooseBackup`, `fire`, `show` and `getAvailableTimeSlots`.

The test asserts behavior across three broad areas:

1. **Application correctness** — excerpt cycling and saving, multilingual writing, draft checkpoints and reload, language switching, shared saved writing with independent unfinished edits, text and JSON download payloads, separate backup restoration, duplicate imports and invalid/conflicting backup files.
2. **Planning flow** — the sample booking flow including Back navigation, choice preservation, removal cancellation and confirmation.
3. **Reliability policy** — arrival at the landing, excerpt browsing, optional writing, checkpoint and reload, backup preview plus separate restore, English/Swedish parity, the existing planning flow, source/path links, storage boundaries, root and project-subpath loading, narrow-screen layout at 320/375/1280 pixels, and the JavaScript-disabled fallback.

The last item — the JS-disabled fallback — is validated by running assertions in a fresh sandboxed frame with script execution disabled, rather than by toggling a browser extension setting.

The test also covers locale catalogue parity, language persistence and failure states, translated screens, draft/selection preservation and unchanged recommendation order. Local acceptance recorded in `README.md` confirms that the suites pass on Node.js 24 before the manual Pages deployment step is ever reached; the README defers exact case counts to running the commands.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L140)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L95-L115)

### The GitHub Actions workflow — structure and guards

The workflow file defines a single top-level job grouping `prepare` and a `deploy` job that depends on it.

```mermaid
flowchart TD
    Trigger["workflow_dispatch"] --> Branch["if: github.ref == refs/heads/master"]
    Branch -->|false| Skip["Job skipped entirely"]
    Branch -->|true| Checkout["actions/checkout@pin persist-credentials:false"]
    Checkout --> Node["setup-node 24, cache disabled"]
    Node --> Test["node --test tests/reliability.test.mjs"]
    Test --> Prepare["node tools/prepare-static.mjs"]
    Prepare --> PagesCfg["actions/configure-pages"]
    PagesCfg --> Upload["upload-pages-artifact path dist"]
    Upload --> DeployJob["deploy job needs prepare"]
    DeployJob --> GHPages["actions/deploy-pages"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

#### Guards checked by the readiness test

| Guard | Where enforced | Mechanism |
|---|---|---|
| Manual-only trigger | Workflow file | `on.workflow_dispatch` with no other event triggers. |
| Branch restriction | Workflow file | Job-level <code v-pre>if: ${{ github.ref == 'refs/heads/master' }}</code>. |
| Artifact path | Workflow file | `upload-pages-artifact` fixed to `path: dist`. |
| Pinned action revisions | Workflow file | Full commit SHA for `actions/checkout`, `actions/setup-node`, `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`. |
| Read-only preparation permissions | Workflow file | `contents: read` at both top level and `prepare.permissions`, plus `pages: read`. |
| Write permissions for deployment only | Workflow file | `deploy.permissions` grants `pages: write` and `id-token: write`; `prepare` gets none. |
| Deterministic concurrency | Workflow file | `group: github-pages` with `cancel-in-progress: false`, preventing concurrent deployments from overlapping. |
| Credentials hygiene | Workflow file | `persist-credentials: false` on checkout. |
| Reproducible toolchain | Workflow file | `package-manager-cache: false` so the Node step never caches arbitrary tool state between runs. |

The separation of permissions is the critical design decision: `prepare` can read source and query Pages configuration, but cannot write anything. Only the downstream `deploy` job, which requires a successful `prepare`, obtains the identity token needed to sign the Pages artifact. The workflow therefore fails closed if the branch guard rejects it, and fails fast if the test suite or packaging step exits non-zero.

**Related Trails**

*(Section Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L140)

## Architecture Overview

The deployment architecture separates preparation from publishing along strict permission and trigger boundaries.

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant GH as "GitHub Repository"
    participant WA as "Workflows UI"
    participant Run as "Actions Runner (ubuntu-latest)"
    participant FS as "Runner workspace"

    Dev->>GH: Commit and push prepare changes
    Dev->>WA: Settings &rarr; Pages &rarr; Source = GitHub Actions
    Note right of WA: Do not select suggested templates.<br/>Do not publish repo root or docs/.
    Dev->>WA: Actions &rarr; Publish static site &rarr; Run workflow on master
    WA->>Run: Dispatch job on refs/heads/master
    Run->>FS: Checkout pinned revision
    Run->>Run: Setup Node 24
    Run->>FS: node --test tests/reliability.test.mjs
    alt Tests fail
        Run-->>Dev: Red status, deploy skipped
    else Tests pass
        Run->>FS: node tools/prepare-static.mjs
        Run->>FS: mkdir dist / rewrite ../assets/ to assets/
        Run->>FS: writeFile(.nojekyll)
        Run->>FS: actions/upload-pages-artifact dist
        Run->>Run: deploy job (needs prepare)
        Run->>Run: pages: write + id-token: write
        Run->>FS: actions/deploy-pages
        FS-->>Dev: Green run with Page URL
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

Three distinct layers emerge:

1. **Source layer** — `src/index.html`, `src/scripts/*`, `src/styles/*` and `assets/*`, kept clean and reviewed as ordinary code.
2. **Packaging layer** — `tools/prepare-static.mjs`, a pure function of the whitelist plus the filesystem contents, producing `dist/`.
3. **Delivery layer** — `.github/workflows/publish-static.yml`, which gates on `master`, validates the source, produces the package, pins exact action commits and confines writes to the `deploy` job.

The runtime side of the delivered site is equally constrained: everything reads from or writes to the current origin's `localStorage`, with keys named `acta-diurna.*` and `training-planner.scheduled-activities.v1`. Nothing is uploaded anywhere during normal use, which makes the delivery boundary easy to reason about.

## Detailed Component Analysis

### Static packaging transformation rules

Because the tool whitelists individual files rather than walking directories, adding a new resource requires updating exactly one array. The table below summarises the transformation contract.

| Input path kind | Output path rule | Content rewrite rule |
|---|---|---|
| `src/<anything>` | strip first 4 characters (`src/`) | None, unless it also ends in `.js` |
| `assets/<anything>` | keep verbatim | None |
| Any `.js` file | after path rule | Replace every `../assets/` occurrence with `assets/` |

A direct consequence is that the image reference in `src/index.html`, which resolves correctly from `src/`, would resolve incorrectly from `dist/` without this rewrite. The `.nojekyll` file carries no content and exists solely to suppress GitHub Pages' default Jekyll processing.

```mermaid
flowchart LR
    SrcIndex["src/index.html<br/>'./scripts/app'<br/>'./styles/*.css'"] --> OutIndex["dist/index.html"]
    SrcJS["src/scripts/*.js<br/>'../assets/X'"] --> Rewrite["replaceAll('../assets/', 'assets/')"]
    Rewrite --> OutJS["dist/scripts/*.js<br/>'assets/X'"]
    Assets["assets/*.png, *.svg"] --> Direct["dist/assets/*.png, *.svg"]
    OutIndex -.->|no ../assets/ needed| OutJS
    Marker[".nojekyll marker"] --> DistRoot["dist/.nojekyll"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L25-L38)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L10-L14)

### Manual deployment sequence

The sequence below reflects the documented procedure. Each step is mandatory in the order shown.

1. **Commit the preparation changes** — edit either `tools/prepare-static.mjs` (for example to extend the whitelist) or the workflow file. Commit both together so the tested source and the executing workflow stay in sync.
2. **Push to `master`** — the branch guard blocks all other branches, including feature and pull-request branches.
3. **Select GitHub Actions as the Pages source** — navigate to repository **Settings → Pages → Build and deployment**, set **Source** to *GitHub Actions*, and choose the supplied workflow name *Publish static site*. Do **not** accept a suggested template.
4. **Verify the deployment scope** — confirm that the configured source publishes neither the repository root nor `docs/`. The workflow uploads only `dist`, so the wrong setting should not matter, but the setting should still match intent.
5. **Manually start the workflow** — open **Actions → Publish static site → Run workflow** and select `master`.
6. **Inspect the run** — confirm green status through the *Prepare* and *Deploy* jobs. The deploy job outputs a `page_url` value accessible from the run logs.
7. **Treat the run as a verification, not an automation** — pushing these files alone does not trigger the workflow, and selecting GitHub Actions as the source does not deploy anything automatically.

```mermaid
flowchart TD
    Step1["1. Commit preparation changes"] --> Step2["2. Push to master"]
    Step2 --> Step3["3. Settings > Pages > Source = GitHub Actions"]
    Step3 --> Step4["4. Confirm source, not root or docs/"]
    Step4 --> Step5["5. Actions > Publish static site > Run workflow on master"]
    Step5 --> Step6["6. Inspect run"]
    Step6 --> Step7["7. Treat as verification, not automation"]
    Step7 --> Done["Site served from GitHub Pages"]
```

**What the workflow does NOT do**

- It does not configure the remote repository (Settings, Pages, domains, redirects).
- It does not create the Pages environment; that must be done manually once in repository settings.
- It does not publish automatically on `push`, `pull_request` or `schedule`.
- It does not change `docs/` or any developer notes.
- It does not handle rollback beyond deleting or rebuilding the artifact.
- It does not upload credentials; the checkout step disables credential persistence.
- It does not run tests against a real browser, keyboard focus or native cross-tab events.

**Related Trails**

*(Section Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L116-L132)
- [Git ignore rules → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.gitignore#L1-L30)

## Dependency Analysis

The deployment surface contains no external runtime dependencies. The only required tool is Node.js 24, selected explicitly by both the local acceptance instructions and the `setup-node` step.

```mermaid
graph LR
    Node24["Node.js 24"] --> Tool["prepare-static.mjs"]
    Node24 --> Test["reliability.test.mjs"]
    Tool --> FSPromises["node:fs/promises"]
    Tool --> PathMod["node:path"]
    Tool --> URLMod["node:url"]
    Test --> TestMod["node:test"]
    Test --> Assert["node:assert/strict"]
    Test --> ChildProc["node:child_process"]
    Test --> VMMOD["node:vm"]
    Workflow[".github/workflows/publish-static.yml"] --> Checkout["actions/checkout@SHA"]
    Workflow --> Setup["actions/setup-node@SHA"]
    Workflow --> CfgPages["actions/configure-pages@SHA"]
    Workflow --> UpArt["actions/upload-pages-artifact@SHA"]
    Workflow --> DeployPages["actions/deploy-pages@SHA"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L3)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L9)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L20-L52)

**Coupling analysis.**

| Pair | Relationship | Risk |
|---|---|---|
| Whitelist ↔ `src/index.html` | Implicit — adding a new CSS or script requires extending the array | Low; the build fails early if the script misbehaves, but orphan HTML references survive until someone visits the page |
| Whitelist ↔ assets | Explicit | Medium; forgetting an asset yields a silent blank area rather than a failed check |
| Whitelist ↔ `prepare-static.mjs` rewrite rule | Behavioral | Low; the `.js` rewrite is narrowly scoped to `../assets/` |
| Workflow pin ↔ upstream action | Strong | High; a SHA mismatch breaks the run and should always be corrected inline |
| Test coverage ↔ production features | Loose | Medium; browser-visible concerns such as keyboard focus and native cross-tab events remain unchecked |

The implicit coupling between `src/index.html` and the whitelist is the weakest link. A future addition of a fifth stylesheet or a second HTML entry point would silently break at runtime unless the array is updated. Moving toward a declarative scan or an import-graph generator would remove this blind spot at the cost of introducing a controlled build dependency.

## Performance Considerations

The packaging operation performs exactly one read per listed file, one regular-expression substitution per JavaScript file, and one filesystem write per entry plus the `.nojekyll` marker. With eighteen source entries plus one generated file, the work is constant with respect to repository size — growing only when the whitelist grows. `Promise.all` parallelises the reads, so I/O waits overlap rather than queue sequentially.

For a human operator, the dominant cost is waiting for GitHub runners. The workflow avoids network cost entirely by disabling package-manager caching and by listing only built-in Node modules, so `npm install` never runs.

On the runtime side, the delivered site holds no server-side session state; all durability lives in `localStorage`, which is bounded per origin. Large checkpoint strings or long-term stone collections hit quota, and the application treats a quota failure gracefully by logging a warning and preserving the current in-session words.

Two operational recommendations follow from this analysis:

1. Keep the whitelist precise. Every extra PNG or SVG adds network transfer and memory allocation on every load.
2. Prefer incremental development of the packaging step rather than switching to a full bundler, since the current flat-file approach is predictable and debuggable.

[No sources needed since this section provides general guidance]

## Pre-Deployment Verification Checklist

Perform every item before approving a run. Record the outcome, not just the pass/fail.

**Arrival**
- Open the freshly published page and confirm the title, description meta tag and theme color are applied.
- Confirm the landing displays the expected excerpts and that none of the excluded paths are reachable.
- Check the root entry works and that a project-style subpath (the `src/` equivalent under the hosted origin) works too.

**Excerpt browsing**
- Cycle through the visible excerpts manually and confirm each attribution renders.
- Verify that saved excerpts and personal notes appear under the correct pile, and that deletion shows an in-page confirmation.

**Optional writing**
- Enter new text and confirm it persists in the draft key while remaining absent from the public pile.
- Confirm that an unsuccessful checkpoint save leaves the on-screen words untouched and reports a warning.

**Checkpoint and reload**
- Save a checkpoint, reload the page, and verify the words reappear.
- Close and reopen the tab; the checkpoint should still restore.
- Confirm that saving a stone clears only the unchanged checkpoint, and that a newer checkpoint from another tab is left alone.

**Backup preview and restore**
- Download the writing backup as UTF-8 JSON and inspect the shape privately; it is unencrypted.
- Preview the backup without restoring it.
- Restore stones separately from the checkpoint and verify that matching but identical stones are skipped and differing contents reject the overwrite without replacing the existing pile.
- Confirm that an unrelated existing checkpoint is never overwritten.

**English and Swedish**
- Switch to Svenska and back to English, checking headers, titles and screen copy.
- Confirm that source excerpts, titles, authors and personal words are never translated.
- Check that export headings follow the locale while exported text stays original, with ISO timestamps and Monday-start weeks.

**Sample planning flow**
- Select a time slot, pick an activity, reach confirmation and complete the booking.
- Use Back through the flow and verify choices survive.
- Remove the single removable plan via confirmation; confirm other plans and preferences are untouched.

**Source links and storage boundaries**
- Click every source/path link and verify a 200 response; these must be the archived locations, not the hosting origin.
- Confirm the page distinguishes the external archive/wiki from any future shared mountain.
- Open two tabs sharing a storage key and confirm shared saved stones while independent unfinished editing remains per tab.

**Layout and accessibility**
- Check narrow-screen layout at 320px, 375px and 1280px, including populated piles.
- Confirm there is no horizontal overflow at any breakpoint.
- Load the page with JavaScript disabled and verify the explanatory message appears instead of a blank screen — the English and Swedish messages included in `src/index.html`.

**Storage origins**
- Confirm that changing host or port creates a different origin; previously saved writing does not leak into a differently-port preview server.
- Confirm that Same-Origin tabs share saved stones, plans and the kept checkpoint, but not unfinished writing or route state.
- Confirm that clearing browser data removes all per-origin keys, including `acta-diurna.*` and `training-planner.scheduled-activities.v1`.

**Deployment scoping**
- Confirm `dist/` is present, `.nojekyll` exists, and no `docs/`, `debriefs/`, credentials or `tests/` files were uploaded.
- Confirm no repository root content was published and the Pages source remains GitHub Actions.
- Confirm the run shows the "Nothing deployed." log from the packaging step and that the deploy job's `page_url` matches expectations.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L92-L145)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L18-L23)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L39-L42)

## Troubleshooting Guide

| Symptom | Likely cause | Resolution |
|---|---|---|
| Packaging command fails immediately | Destination directory already exists | Delete or rename the existing `dist/` (or supply a fresh path such as `build/static-next`) and rerun. |
| Asset images missing after packaging | Whitelist missing the asset or `../assets/` rewrite not applied | Add the asset to the array and ensure the consuming `.js` file contains the `../assets/` prefix. |
| `dist/` contains stale files from a previous build | Old destination was preserved despite a new path argument | Always use a brand-new path; the tool does not clear prior output. |
| Workflow stays green but nothing deploys | `deploy` job did not inherit `pages`/`id-token` write permissions | Add `permissions: pages: write, id-token: write` to the `deploy` job block. |
| Workflow fails on an unexpected branch | Branch guard evaluates `refs/heads/master` literally | Push to `master` and re-run, or amend the `if` expression to the intended ref. |
| Action installation fails after an upstream update | Pinned SHA points to a deleted or moved ref | Update the SHA in-place to the current commit and add a changelog note. |
| Backup restore skips a stone | Stone ID matches but content differs, or the file lacks a known excerpt ID | Validate the backup payload; mismatches are intentional and leave existing stones untouched. |
| Storage write fails during save | Quota exceeded or Web Locks unavailable | The app logs a warning and preserves in-session words; encourage users to clear space or move to an HTTPS/localhost origin. |
| Blank screen after enabling JavaScript-disabled mode | Misconfigured test rather than a bug | Validate the fallback using a fresh sandboxed frame with script execution disabled, per the README procedure. |
| Saved writing disappears between hosts | Different origin due to changed host or port | Transfer writing deliberately through the backup download, not by opening another localhost port. |

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L79-L145)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L6-L38)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L140)

## Conclusion

Acta Diurna's deployment model trades automation for clarity. The static packaging tool is nineteen statements of purpose: resolve the root, choose a destination, read a fixed whitelist, rewrite one path prefix, recreate directories, write files, emit `.nojekyll`, and announce that nothing was deployed. Twenty source entries — eight scripts, four style sheets, four markup pages and four JSON data files — plus nine image assets participate, and the README explicitly lists what is intentionally excluded: `docs/`, `tests/`, credentials, debrief notes and browser-written data.

The workflow mirrors that discipline. It is triggered manually, restricted to `master`, validates the reliability suite and the public-log suite behind a release gate that verifies the log chain and refuses placeholder configuration, builds a dependency-free package, uploads only `dist/`, pins every action to a full commit SHA, and restricts write capability to the deployment job alone. Pushing the workflow file or selecting GitHub Actions as the Pages source does not deploy anything — the operator must press Run workflow.

The pre-deployment checklist closes the gaps the automation cannot cover: arrival, excerpt browsing, optional writing, checkpoint and reload, backup preview and restore, English and Swedish, the sample planning flow, source links and storage origins, both root and project-subpath loading, narrow-screen layout, and the JavaScript-disabled fallback. Together these provide a complete, reviewable deployment contract for a prototype whose data stays strictly local and whose only published artifact is a quiet static site.