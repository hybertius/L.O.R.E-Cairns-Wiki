# Getting Started

**Referenced Files in This Document**
- README.md
- .github/workflows/publish-static.yml
- tools/prepare-static.mjs
- src/index.html
- src/scripts/locale.js
- tests/reliability.test.mjs
- tests/stoneDrift.test.mjs
- tests/goneSource.test.mjs
- .gitignore

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
Acta Diurna is a static, build-free prototype for a quiet place in the day. On arrival, a visitor encounters one short Cairns excerpt from the archive, can fetch another, keep it privately, or write a stone of their own. Planning sits beside the reading path, Paths points onward to the archive, wiki guide and gallery, and Campfire offers unattributed logs without requiring the same hour. English is the default interface; Swedish is one click away. A maintained free-running copy, Acta-Diurnas, exists at its own address and writes to separate `localStorage` keys so the two piles never meet, while sharing unchanged backup files with this repository.

The prototype uses plain HTML, CSS and ES modules with no framework, dependency, build step or server. Its main purpose today is exploration, writing, keeping, testing and preparing a shareable package. A prepared `dist/` directory holds only application files and `.nojekyll`, and the GitHub Pages workflow uploads nothing except that directory through a manually started run on `master`. Personal stones are typed into the current browser's `localStorage` and never sent anywhere by normal use.

This getting started page explains prerequisites, running locally, preparing `dist/`, understanding the storage model, using the manual publish workflow, and validating a fresh visit end to end. Experienced developers should then follow the architecture notes, screen contracts, reader routes, domain and reliability-reference documents linked below.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L30)

## Project Structure
The working tree separates runtime, preparation, tests and product records rather than separating concerns into nested feature folders.

- `src/index.html` — small shell that loads the four stylesheets and a single root module.
- `src/scripts/app.js`, `domain.js`, `locale.js`, `weekly-summary.js` — runtime layers for routing, stored collections, languages and planning summaries.
- `assets/` — images, icons and other static assets required by the screens.
- `tools/prepare-static.mjs` — copies the selected scripts, styles, assets and `.nojekyll` into a fresh `dist/`, fixing asset paths for the root entry.
- `tests/reliability.test.mjs` — storage, backup, locale catalogue and draft preservation checks.
- `tests/stoneDrift.test.mjs` — keeps a stone whose landed text changed and verifies agreement, drift wording and the note without editing self-authored stones.
- `tests/goneSource.test.mjs` — keeps a stone whose source page is gone, verifies the “page no longer in the archive” note in both locales, ensures it is not drawn as drift, and confirms export and restoring still work.
- `.github/workflows/publish-static.yml` — manual `workflow_dispatch` build on `master`.
- `.gitignore` — keeps `build/` and other generated output out of version control.

```mermaid
graph TB
    Entry["src/index.html"] --> Scripts["scripts/app.js<br/>domain.js<br/>locale.js<br/>weekly-summary.js"]
    Entry --> Styles["styles/tokens.css<br/>base.css<br/>components.css<br/>screens.css"]
    Entry --> Assets["assets/*"]
    Prepare["tools/prepare-static.mjs"] --> Dist["dist/<br/>app-only package"]
    Dist --> Workflow[".github/workflows/publish-static.yml"]
    Reliability["tests/reliability.test.mjs"] --> Runtime["Runtime under VM-like context"]
    StoneDrift["tests/stoneDrift.test.mjs"] --> Runtime
    GoneSource["tests/goneSource.test.mjs"] --> Runtime
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L159-L194)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L159-L168)

## Core Components

### Prerequisites
Run everything from the repository root.

| Requirement | Used for |
| --- | --- |
| Node.js 24 | Running all test suites and `tools/prepare-static.mjs` |
| Plain HTTP server | Serving `src/` or `dist/` so modules and image URLs resolve |
| Browser with JavaScript enabled | Opening any page |

No package installation is required. Python’s built-in server is the simplest option; any other local HTTP server works identically.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L141-L152)

### Running locally
Start a background server from the repository root:

```
python -m http.server 8000
```

Open the project subpath:

```
http://localhost:8000/src/
```

Use a different port or private browser profile per visitor so one session's `localStorage` does not leak into the next. Background servers die with their session, so start a fresh one each time. Do not open `index.html` directly from the file system when exercising module loading, storage origins or navigation — every surface is tested and served through an HTTP host.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L141-L152)

### Preparing a shareable static package
Generate the deployable tree from the repository root:

```
node tools/prepare-static.mjs
```

The script writes `dist/` unless another path is supplied. The destination must be fresh before building: prepare cannot overwrite an existing folder, and stale files would otherwise remain. For another build, pass a new path beneath the ignored `build/` directory instead, for example:

```
node tools/prepare-static.mjs build/static-next
```

Preparation copies the selected scripts, stylesheets, images and an empty `.nojekyll` marker, adjusts module and asset references for the root entry, and reports success. It does not deploy or contact a network endpoint. The generated package is previewed from the folder containing `dist/`:

```
python -m http.server 8770 --bind 127.0.0.1 --directory dist
```

then open `http://127.0.0.1:8770/`. A changed host or port counts as a different storage origin, so previous stones do not appear automatically; bring them over deliberately through a downloaded backup. Generated output must stay out of commits — treat `dist/` and `build/` as machine-owned trees.

```mermaid
flowchart LR
    Source["src/, assets/"] --> Prepare["tools/prepare-static.mjs"]
    Prepare -->|"Write once"| Dist["dist/index.html, scripts, styles, assets, .nojekyll"]
    Dist --> Preview["python -m http.server 8770 --directory dist"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L152-L162)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L152-L162)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

### Browser storage model
Every collection lives under its own named key. Clearing browser data removes them all. The important keys are:

| Key | Purpose | Notes |
| --- | --- | --- |
| `acta-diurna.stones.v1` | Private stones | Saved excerpts and personal notes survive reloads in the same origin |
| `acta-diurna.draft.v1` | Kept draft checkpoint | Created manually, restored after reopening, independent of the pile |
| `acta-diurna.plans.v1` | Sample booking plans | Plans created from saved activities |
| `acta-diurna.activities.v1` | Saved activity templates | Name and notes only; used but not edited by plans made from them |
| `training-planner.scheduled-activities.v1` | Legacy planner key | Still read during migration so earlier sample data is preserved |
| `acta-diurna.fire.v1` | Campfire logs | Local log entries expire and cool in this browser |
| `acta-diurna.locale.v1` | Chosen interface language | Default is English |

Saved stones, plans and checkpoints are written under same-origin Web Locks where available. Without locking, save operations stop with a warning instead of silently overwriting another tab. Language preference is persisted separately and follows last-write-wins behavior across open tabs until explicitly changed or reloaded elsewhere. Unsaved text survives navigation and a language switch within the open app, but not a reload. A kept draft checkpoint restores when the app reopens; saving a stone clears its unchanged checkpoint, and a newer checkpoint written by another tab remains untouched.

A versioned backup file — `acta-diurna-backup` version 3 — contains stones (with original IDs, dates and source references), the kept draft checkpoint, saved plans and saved activities. Unfinished forms, preferences, interface language and fire logs are not included. Export is a plain UTF-8 JSON file, so it crosses browsers and sessions; the browser's own storage does not. Earlier versions still import: a version 1 writing-only backup restores stones and the checkpoint and leaves plans and activities alone, and a version 2 general backup also imports activities. All backup files are unencrypted and should be kept private; nothing is uploaded by backup creation, and hashing is left to your own tools.

Restoration previews each candidate backup and lets you import stones, checkpoint, plans and activities individually. Matching IDs with matching contents are skipped. Different words under the same ID stop that part without overwriting what is here. A different existing checkpoint is never replaced, unfinished words in the current tab stay intact, invalid files or unreadable storage are left untouched, and canceled removal is not applied.

A kept excerpt always shows the words it was kept with. Later visits compare that saved copy with whatever the archive landing now offers, which is why a reworded page adds a quiet note rather than rewriting what you saved. If the landing has disappeared entirely, that stone carries a note saying the page is no longer in the archive, its words keep surviving, and the rest of the pile, saving, checkpoints and backups continue normally.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L32-L68)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L118)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L4)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)

### Manual GitHub Pages workflow
The workflow is named **Publish static site**. It is not triggered by ordinary pushes or pull requests. Start it manually from GitHub → Actions → Publish static site → **Run workflow**, selecting `master`; the configured Sloth action can also dispatch it.

1. Commit and push the desired source change to `master`.
2. Confirm GitHub Pages reads from GitHub Actions rather than raw branches.
3. Open Actions → Publish static site → Run workflow and select `master`.
4. Review the `prepare` job output: checkout with read-only access, Node 24 setup, test execution, static preparation and artifact upload.
5. Approve deployment so the `deploy` job uploads `dist/` to GitHub Pages.

The `prepare` job runs only on `refs/heads/master`. It checks out sources with read-only content permissions, installs Node.js 24 without caching packages, runs the reliability suite, builds the app-only package, checks Pages configuration, and uploads `dist` as an artifact. The `deploy` job depends on `prepare`, requires pages and identity-token write permissions, and publishes the artifact through `actions/deploy-pages`. Nothing except the listed application files is published; `docs/`, `tests/` and `AGENTS.md` remain in the repository.

```mermaid
flowchart LR
    Dev["Push to master"] --> Dispatch["Manual Run workflow"]
    Dispatch --> Guard["Branch guard: refs/heads/master"]
    Guard --> Tests["node --test tests/reliability.test.mjs"]
    Tests --> Build["node tools/prepare-static.mjs"]
    Build --> Artifact["Upload dist as pages artifact"]
    Artifact --> Approve["Approve deployment"]
    Approve --> Deploy["GitHub Pages serves dist/"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L162-L173)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

### First-visit acceptance checklist
Validate this against a freshly prepared `dist/` served from an HTTP server, or the live GitHub Pages site.

1. Open the home screen and read the introduction.
2. Confirm the first Cairns excerpt is visible with author attribution and its label as an excerpt.
3. Choose “Find another” and verify a different excerpt appears.
4. Keep the excerpt in My pile and confirm that offering the same excerpt again is not duplicated.
5. Go to the Paths screen and open the archive, guide or gallery link. Verify the external link opens as described.
6. Start writing your own stone and navigate away. Confirm your unsaved words remain while the app stays open.
7. Reload or close the tab. Your current draft disappears, but the saved stones remain.
8. Write something again, choose “Keep draft for later”, then close or reopen. Verify the checkpoint returns.
9. Save the stone again and check that its unchanged checkpoint was cleared while newer checkpoints in other tabs are left alone.
10. Download a writing backup and inspect the exported JSON structure.
11. Preview another backup and confirm that matching stones are skipped, mismatched content stops restoration for that part, and an unknown or older checkpoint is preserved.
12. Change the interface to Swedish and verify labels, date format and export headings follow the language while stones, authors and original text remain untranslated.
13. Follow Planning → pick a sample time → choose an activity → review → save. Return through Back and confirm valid choices remain until the next step changes them.
14. Remove a saved activity template and verify all other templates and plans made from it remain.
15. Disable JavaScript and confirm the bilingual explanatory message appears.
16. Test the root entry and a subpath if the site routes that way. Check narrow width and ensure there is no horizontal overflow.
17. If possible, keep a stone whose source excerpt has been removed or rewritten, reload, and confirm the stone keeps its words and shows the appropriate note.

This walkthrough verifies the core experience without implying that real calendar integration, accounts, notifications, a shared mountain connection or automatic publishing exist.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L32-L118)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L152-L162)

## Architecture Overview
The prototype separates three concerns that are often tangled in heavier applications.

1. **Runtime layer** — renders screens, routes between them, reads and writes stored collections and produces downloadable backups.
2. **Domain layer** — planning state, validation, weekly summaries and legacy plan migration live independently from UI rendering.
3. **Packaging layer** — `tools/prepare-static.mjs` generates the minimal `dist/` tree without a framework or build pipeline.

There is no service worker, analytics tracker or background synchronization task. Rendering happens inside the opened page, and persistence goes through the synchronous-style `localStorage` API exposed to that tab. Because everything is per-origin, opening the app is fast after the scripts load once, while large piles, many backups, concurrent writers and long-lived drafts increase memory and storage cost.

```mermaid
flowchart TD
    Browser["Browser"] --> Router["Hash-based route:<br/>home, pile, write, paths, planner, fire"]
    Router --> Screen["Screen rendering"]
    Screen --> Domain["Planning domain and summaries"]
    Screen --> Storage["localStorage + optional Web Locks"]
    Screen --> Backup["Backup create / parse / restore"]
    Storage --> Stones["acta-diurna.stones.v1"]
    Storage --> Drafts["acta-diurna.draft.v1"]
    Storage --> Plans["acta-diurna.plans.v1"]
    Storage --> Activities["acta-diurna.activities.v1"]
    Storage --> Locale["acta-diurna.locale.v1"]
    Storage --> Fire["acta-diurna.fire.v1"]
    Static["Static package"] --> Entry["Root index.html"]
    Entry --> Scripts["Application scripts"]
    Entry --> Styles["App styles"]
    Entry --> Assets["App images"]
```

[This diagram presents conceptual relationships rather than exact line references]

## Detailed Component Analysis

### Home, Excerpts and Writing
Home presents a short introduction, one offered landing and nearby routes to writing, the private pile and planning. Each of the three landings is attributed, labelled as an excerpt and linked to its full source. Saving prevents duplicate entries for the same offered excerpt in the private pile. Writing supports literal input and preserves whitespace and Unicode characters.

Checkpoint support adds a second persistence boundary: only a checkpoint created with “Keep draft for later” survives a reload or tab close. Later edits are not auto-saved. Successful saving clears only its unchanged checkpoint; a newer checkpoint written by another tab is left untouched. Failed checkpoint saves keep the current words and show a warning.

A kept excerpt is treated as a settled record. The interface compares the saved text with the current landing on each visit; agreement shows nothing, drift shows the older words beside the updated archive wording, and a removed source shows a specific note that the page is no longer in the archive. In all cases, the stone's own words are never overwritten, self-authored stones are never marked as drifted, and the rest of the pile keeps operating normally.

```mermaid
flowchart TD
    Landing["Excerpt landing"] --> SaveCheck{"Save to My pile?"}
    SaveCheck -->|"Yes"| Duplicate{"Already saved?"}
    Duplicate -->|"Yes"| Skip["Keep current view"]
    Duplicate -->|"No"| Append["Add stone with original source metadata"]
    SaveCheck -->|"No"| Write["Write a stone"]
    Write --> Submit{"Submit?"}
    Submit -->|"No"| Draft["Unsaved draft in view"]
    Draft --> Checkpoint{"Keep checkpoint?"}
    Checkpoint -->|"Yes"| StoreDraft["acta-diurna.draft.v1"]
    Checkpoint -->|"No"| LeaveDraft["No saved checkpoint"]
    Submit -->|"Yes"| SaveStone["acta-diurna.stones.v1"]
    SaveStone --> ClearDraft["Clear unchanged checkpoint"]
```

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L10-L22)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L32-L68)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L102-L118)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L40)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L1-L40)

### Storage boundaries and reliability
Storage operations are separated by purpose. Private stones, kept checkpoints, plans, saved activities, language preferences and campfire logs each have distinct keys and handling paths. Writer state changes under same-origin locks where possible. Preferences do not use that lock and therefore follow last-write-wins semantics.

The repository ships three explicit Node test suites:

| Suite | Responsibility | Verified behaviors |
| --- | --- | --- |
| `tests/reliability.test.mjs` | Storage and backup round-trips, locale catalogue parity, draft and selection preservation, and the publish guard | Cycling excerpts, saving, literal multilingual writing, checkpoints, reload recovery, language switching, failed storage writes, invalid stored data, canceled removal, text and JSON downloads, preview and restore, duplicate imports, concurrent planners, campfire window pruning and manual workflow behavior |
| `tests/stoneDrift.test.mjs` | Comparison between a kept excerpt and a later landing | Agreement shows nothing, drift shows the older words beside the note in both interfaces, a stone you wrote yourself is never marked, and an export-and-restore round trip preserves the note without changing its format |
| `tests/goneSource.test.mjs` | A kept stone whose source page has left the archive | The stone keeps its words and displays the “page no longer in the archive” note in both interface languages, is not drawn as drift, survives export and restore, and keeping and saving continue beside it |

A local guard test verifies the workflow trigger, branch restriction, Pages artifact path, pinned action identifiers and permission separation. Where possible, writer state is checked under locks; when locking is unavailable, saves report a warning rather than risk overwriting another tab.

```mermaid
sequenceDiagram
    participant User as "Visitor"
    participant App as "Application"
    participant Storage as "localStorage"
    participant Lock as "Web Lock (optional)"
    participant Backup as "Backup file"

    User->>App: "Keep draft for later"
    App->>Lock: "request(draft, callback)"
    alt "Lock available"
      Lock-->>App: "callback permitted"
      App->>Storage: "Write acta-diurna.draft.v1"
      Storage-->>App: "success"
      App-->>User: "Checkpoint kept notice"
    else "Lock unavailable"
      Lock-->>App: "lock rejected"
      App-->>User: "Warning and current draft preserved"
    end

    User->>App: "Save stone"
    App->>Storage: "Write acta-diurna.stones.v1"
    Storage-->>App: "Success or failure"
    App-->>User: "Updated pile or warning"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L102-L118)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L40)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L1-L40)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L102-L118)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L173-L194)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L40)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L1-L40)

### Interface language
Language is a runtime locale rather than a theme or audience boundary. English is the default, and `sv-SE` is the other supported choice. The selected value is persisted in `acta-diurna.locale.v1`; open tabs keep their own language until you change it there or reload elsewhere. Changing language preserves the current route, valid booking choices, the unsaved draft and stored collections. It does not translate excerpts, titles, authors, source links or personal words. Export headings follow the chosen locale while the exported words and ISO timestamps remain original. Dates use `en-GB` or `sv-SE`, times stay 24-hour, and weeks start Monday.

The locale catalogue lives in `src/scripts/locale.js`. There is no external internationalization library or build-time translation step, and English and Swedish share keys so a missing key is caught rather than rendered blank. Simplified Chinese is a planned future pass and is not currently selectable.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L118-L141)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L4)

### Manual GitHub Pages workflow
The workflow is named `Publish static site` and triggers only by hand through **Run workflow**.

1. Commit and push the desired source change to `master`.
2. Confirm GitHub Pages is set to read from GitHub Actions.
3. Open Actions → Publish static site → Run workflow and select `master`.
4. Review the `prepare` job output.
5. Approve deployment so the `deploy` job uploads `dist/` to GitHub Pages.

The `prepare` job checks out only read access, installs Node.js 24, runs the reliability suite, builds the app-only package, checks Pages configuration and uploads `dist`. The `deploy` job needs Pages and identity-token write permissions and depends on `prepare`. It does not run on ordinary pushes or pull requests.

```mermaid
flowchart LR
    Dev["Developer push to master"] --> Dispatch["Manual Run workflow"]
    Dispatch --> Branch["Branch guard: master only"]
    Branch --> Tests["Run tests"]
    Tests --> Build["node tools/prepare-static.mjs"]
    Build --> Artifact["Upload dist/"]
    Artifact --> Approve["Approve deployment"]
    Approve --> Pages["GitHub Pages serves dist/"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L162-L173)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

## Dependency Analysis
Acta Diurna deliberately avoids heavy tooling.

```mermaid
graph LR
    Index["src/index.html"] --> App["scripts/app.js"]
    Index --> Locale["scripts/locale.js"]
    App --> Domain["scripts/domain.js"]
    App --> Summary["scripts/weekly-summary.js"]
    Prepare["tools/prepare-static.mjs"] --> RootFiles["Scripts, styles, assets"]
    Workflow[".github/workflows/publish-static.yml"] --> Prepare
    Workflow --> Reliability["tests/reliability.test.mjs"]
    Reliability --> StoneDrift["tests/stoneDrift.test.mjs"]
    Reliability --> GoneSource["tests/goneSource.test.mjs"]
```

The build dependency graph is intentionally small. Preparation touches the listed source files, adjusts module asset paths, writes a `.nojekyll` marker and reports success without performing a network upload. The reliability runner executes application logic inside an isolated VM-like context using simulated `localStorage`, event handling, download blobs and a lock queue. The two additional suites reuse that same runtime isolation to assert kept-stone drift behavior and the absence-of-source case without starting a browser.

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L40)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L1-L40)

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L40)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L1-L40)

## Performance Considerations
Acta Diurna is intentionally lightweight. The prototype contains no build pipeline, bundler, analytics tracker or background synchronization task. Rendering happens on demand within the opened page, and persistence uses the synchronous-style `localStorage` API exposed to the active tab.

Because everything lives in one browser session:

- Opening the app is fast after the bundle has loaded once.
- Large piles, many backups and many checkpoints increase file size and load cost.
- Many concurrent writers compete for storage and optional locks.
- Time-sensitive sample data must still respect the finite planning pool.
- Reloading may require recalculating time slots or re-reading storage.
- Comparing a landed excerpt with a saved stone adds a read on each visit but keeps old text honest.

Prefer exporting useful work instead of depending on temporary tab memory. Regularly back up your writing when you want a recoverable copy beyond the current browser profile.

## Troubleshooting Guide

| Symptom | Likely cause | What to check |
| --- | --- | --- |
| Page shows nothing or scripts fail to load | Direct `file://` access or missing HTTP server | Serve `src/` or `dist/` through `python -m http.server` |
| Stones disappear after closing the tab | Only the last draft was checkpointed | Use “Keep draft for later” before leaving |
| Another tab's draft reappears | Remote checkpoint changed during edit | Copy useful words into the pile before reloading |
| Lock failures or save warnings | Host lacks secure-context locking | Use HTTPS or localhost and reload older tabs |
| Same-origin mismatch after preparation | Changed host or port | Treat it as a fresh store; import backups deliberately |
| Backup fails validation | Wrong or corrupt file | Inspect the file format or create a new export |
| Restoration partially succeeds | Separate parts have individual outcomes | Review stone, checkpoint, plan and activity results independently |
| Old pages still load | Cached `dist/` or browser cache | Refresh, clear temporary cache, rebuild `dist/` |
| Deployment did not run | Push does not trigger the workflow | Run the workflow manually on `master` |
| Generated files appear in version control | `dist/` or `build/` was committed | Restore `.gitignore` rules and remove those trees from history |
| Drift note appears for a stone I wrote myself | Comparison treats the source differently | The stone itself is not changed; it shows the older recorded wording safely |
| Archive-source stone shows “no longer in the archive” | Its landing has been removed | The stone's words still survive and restore normally |
| Action workflow does not run | Not started by hand, or pushed to another branch | Start Run workflow explicitly on `master` |

For deeper reliability questions, consult the three Node test suites and the dated app-state document. For design intent, navigation and verification details, use the product and screen contract documents beside this getting started guide.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L152-L173)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L173-L194)
- [Git ignore rules → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.gitignore#L1-L51)

## Conclusion
Acta Diurna is designed as a calm, dependency-light prototype. You can encounter a Cairns excerpt, find another one, save it privately, write your own stone, keep a checkpoint and optionally plan an activity beside the reading path. Every kept excerpt remembers its original words even when the archive landing is reworded or gone, and every backup stays portable between browsers. All personal data is stored in `localStorage`, with explicit checkpoints, a separate language preference and an unencrypted JSON backup you keep private. The GitHub Pages workflow is safe by construction: it triggers only by hand, runs three test suites, builds a focused package and uploads only `dist/`.

For newcomers, begin with running locally, reading the acceptance checklist, creating a backup and exploring the planning path. For experienced developers, continue with the architecture note, screen contracts, reader routes, domain and reliability-reference documents before extending the application.

## Appendices

### Quick commands summary
| Task | Command |
| --- | --- |
| Run local development server | `python -m http.server 8000` |
| Open development page | `http://localhost:8000/src/` |
| Prepare static package | `node tools/prepare-static.mjs` |
| Prepare a second package | `node tools/prepare-static.mjs build/static-next` |
| Preview the generated package | `python -m http.server 8770 --bind 127.0.0.1 --directory dist` |
| Run the reliability suite | `node --test tests/reliability.test.mjs` |
| Run the kept-stone drift suite | `node --test tests/stoneDrift.test.mjs` |
| Run the absent-source suite | `node --test tests/goneSource.test.mjs` |

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L141-L173)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L173-L194)