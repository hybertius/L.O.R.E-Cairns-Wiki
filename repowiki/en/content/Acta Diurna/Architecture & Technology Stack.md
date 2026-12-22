# Architecture & Technology Stack

**Referenced Files in This Document**
- src/index.html
- src/scripts/app.js
- src/scripts/domain.js
- src/scripts/locale.js
- src/scripts/weekly-summary.js
- tools/prepare-static.mjs
- .github/workflows/publish-static.yml
- tests/reliability.test.mjs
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
8. [Storage Boundary](#storage-boundary)
9. [Static Packaging and Deployment Topology](#static-packaging-and-deployment-topology)
10. [Troubleshooting Guide](#troubleshooting-guide)
11. [Conclusion](#conclusion)

## Introduction
Acta Diurna is a vanilla ES-module single-page application with no dependencies, no bundler, no server framework, and no routing library. The entry point is a plain HTML document that loads four scoped stylesheet files and one boot script. The boot script imports a pure domain layer (activity groups, recommended tie-breaking, energy/location/equipment labels, weekly slot definitions, date helpers), an internationalisation catalogue, and a small weekly-summary renderer. All user data lives in the browser's `localStorage`, coordinated across tabs through the native Web Locks API under same-origin constraints. A Node script copies a fixed whitelist of source files into a flattened `dist/` tree, rewriting relative asset references for the root entry; a GitHub Actions manual workflow then uploads that artifact to GitHub Pages.

[No sources needed since this section summarizes without analyzing specific files]

## Project Structure
The repository separates source, static assets, tests, tooling, and CI configuration:

- `src/index.html` — the single HTML entry point; declares four `<link>` stylesheets and one `<script type="module">`.
- `src/scripts/app.js` — UI state controller: routing, render dispatch, event wiring, persistence, backup import/export.
- `src/scripts/domain.js` — pure domain data module exported as `trainingPlannerDomain`.
- `src/scripts/locale.js` — language catalogues and translation lookup.
- `src/scripts/weekly-summary.js` — small renderer returning DOM markup for the weekly awareness block.
- `src/styles/tokens.css`, `base.css`, `components.css`, `screens.css` — the four scoped style layers.
- `assets/` — images and icons referenced from domain/activity markup.
- `tools/prepare-static.mjs` — reads `src/` and `assets/`, rewrites JS asset paths, flattens into `dist/`, writes `.nojekyll`.
- `.github/workflows/publish-static.yml` — pinned Action revisions, read-only prepare job, write-scoped deploy job, `dist/` artifact.
- `tests/reliability.test.mjs` — Node test harness that executes the app logic in isolated contexts sharing storage and a lock queue.
- `.gitignore` — excludes `node_modules`, `dist/`, `build/`, secrets, and editor artefacts.

```mermaid
graph TB
    subgraph "Source"
        Index["src/index.html"]
        App["src/scripts/app.js"]
        Domain["src/scripts/domain.js"]
        Locale["src/scripts/locale.js"]
        Weekly["src/scripts/weekly-summary.js"]
        Tokens["src/styles/tokens.css"]
        Base["src/styles/base.css"]
        Components["src/styles/components.css"]
        Screens["src/styles/screens.css"]
    end
    subgraph "Assets"
        Assets["assets/*.png, *.svg"]
    end
    subgraph "Tooling"
        Prepare["tools/prepare-static.mjs"]
        Dist["dist/"]
    end
    subgraph "CI"
        Workflow[".github/workflows/publish-static.yml"]
        Tests["tests/reliability.test.mjs"]
    end
    Index --> App
    App --> Domain
    App --> Locale
    App --> Weekly
    App --> Assets
    Prepare --> Dist
    Prepare --> Assets
    Workflow --> Tests
    Workflow --> Prepare
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L12)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [Git ignore rules → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.gitignore#L1-L51)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)

## Core Components
The runtime is composed of four modules with a clear boundary between controller and pure data:

- **UI state controller (`app.js`)** — owns the global `state` object, routes by hash fragment, dispatches screen-specific renderers, wires `change`/`click` listeners on the app root, persists stones/plans/preferences/draft/fire through `updateStoredItems`, handles writing backup export/import, and coordinates tab refresh via `refreshStoredState`/`refreshVisibleState`.
- **Pure domain layer (`domain.js`)** — exports `trainingPlannerDomain`: activity groups, all activities flattened, an `activityById` map, `recommendationTieOrder`, `energyLabels`/`locationLabels`/`equipmentLabels`, `contextMatchBonuses`, `slotDefinitions`, date helpers (`localDateKey`, `dateFromKey`, `startOfWeek`), `createTimeSlots`, match factor computation, `getRecommendations`, `getWeeklyAwareness`, `getWeeklyGuidance`, and `getActivity`. No DOM access or side effects.
- **Internationalisation (`locale.js`)** — exports `locales` (language metadata and `dateLocale`), `messages`, and a `translate(locale, key, values)` function used throughout the controller.
- **Weekly summary renderer (`weekly-summary.js`)** — validates summary/guidance shapes and returns a markup string for the weekly awareness block.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L60)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)

## Architecture Overview
The SPA follows a thin-controller / pure-data pattern. The HTML entry mounts a `<main id="app">`; the script boots, resolves initial route/hash, hydrates persisted state, and renders the active screen. All mutations go through validated, versioned JSON wrappers stored per-key in `localStorage`. Cross-tab consistency is achieved by reading under `navigator.locks.request(key, { mode: "exclusive" })` before writing.

```mermaid
graph TB
    HTML["src/index.html<br/>loads 4 stylesheets + scripts/app.js"]
    App["app.js<br/>route, render, events, persistence"]
    Domain["domain.js<br/>trainingPlannerDomain"]
    Locale["locale.js<br/>locales, messages, translate"]
    Weekly["weekly-summary.js<br/>renderWeeklySummary"]
    LS["localStorage<br/>same-origin keys"]
    Locks["navigator.locks<br/>serialised saves"]
    GH["GitHub Pages"]
    HTML --> App
    App --> Domain
    App --> Locale
    App --> Weekly
    App --> LS
    LS --> Locks
    GH --> HTML
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L60)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L280-L295)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)

## Detailed Component Analysis

### UI State Controller — `src/scripts/app.js`
The controller is the orchestrator of routing, rendering, event handling, and persistence. It maintains the shared `state` object including `locale`, `screen`, `scheduledActivities`, `energyLevel`, `userPreferences`, `stones`, `fireLogs`, `draft`, `draftCheckpoint`, `landings`, and warning flags. Routing is driven by the URL hash fragment updated via `history.pushState`/`replaceState`; the `navigate(screen, { replace })` helper resets removable states and re-renders.

Render dispatch is a centralised `switch (state.screen)` inside `render()`, which also syncs `document.documentElement.lang`, `<title>`, and the meta description from `t("...")`. Screen-specific functions include `renderHomeScreen`, `renderPileScreen`, `renderWriteScreen`, `renderPathsScreen`, `renderFireScreen`, `renderPlannerScreen`, `renderTimeScreen`, `renderActivityScreen`, and `renderConfirmationScreen`. Each writer sets `appRoot.dataset.screen` and focuses a `section h2`.

Event wiring uses two delegating listeners on the app root:
- `change` — handles `writing-backup-file`, `interface-language`, and activity-context preferences (`energy`, `location`, `equipment`) with validation against domain label sets.
- `click` — dispatches actions such as `navigate`, `back`, `next-landing`, `keep-landing`, `keep-draft`, stone add/remove, booking management, `export-writing`, `restore-writing-stones`, `restore-writing-draft`, and `cancel-writing-import`.

Persistence helpers:
- `readStoredItems(key, validateItem, identity)` — parses the `{version, items}` wrapper and rejects unexpected formats.
- `updateStoredItems(key, validateItem, identity, update, { quiet })` — wraps mutation in `navigator.locks.request`, performing a read-modify-write under the exclusive lock.
- `saveStones`, `saveScheduledActivities`, `saveUserPreferences`, `saveFireLog`, `clearFireLogs` — thin wrappers over `updateStoredItems` or direct `setItem`.

Validation predicates guard every stored shape: `isValidStoredStone`, `isValidDraftCheckpoint`, `isValidFireLog`, `isValidStoredActivity`, `isValidStoredPreferences`. Backup I/O includes `createWritingBackup`, `parseWritingBackup`, `mergeWritingStones`, `readWritingBackup`, `restoreWritingStones`, `restoreWritingCheckpoint`. Tab synchronisation happens in `refreshStoredState` (called before navigation) and `refreshVisibleState` (gated on visibility).

```mermaid
flowchart TD
    Start(["Boot"]) --> ReadRoute["Read URL hash fragment"]
    ReadRoute --> Hydrate["Load locale, stones, plans, prefs, draft, fire"]
    Hydrate --> Render["render() switch(state.screen)"]
    Render --> EventChange{"change event?"}
    EventChange -->|Language| ChangeLocale["changeLocale -> save locale key"]
    EventChange -->|Context pref| SavePrefs["saveUserPreferences -> localStorage"]
    EventChange -->|Backup file| ReadBackup["parseWritingBackup"]
    EventChange --> End(["Idle"])
    Render --> EventClick{"click on [data-action]?"}
    EventClick -->|navigate| Navigate["navigate -> history.pushState -> render"]
    EventClick -->|keep-landing| SaveStones["updateStoredItems(STONES_KEY)"]
    EventClick -->|keep-draft| KeepDraft["updateStoredItems(DRAFT_KEY)"]
    EventClick -->|export-writing| ExportJSON["Blob download acta-diurna-writing*.json"]
    EventClick -->|restore-writing-*| Restore["validate & merge under lock"]
    EventClick --> End
    SaveStones --> Refresh["refreshStoredState / refreshVisibleState"]
    KeepDraft --> Refresh
    Restore --> Refresh
    Navigate --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L60)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L260)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L600-L720)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1380-L1480)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1590-L1759)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L2033)

### Pure Domain Layer — `src/scripts/domain.js`
The domain is deliberately side-effect free. It exposes a frozen object `trainingPlannerDomain` containing:

- `activityGroups` — two groups (`group.outdoors`, `group.low`), each with `activities` describing `id`, `name` (message key), `durationMinutes`, `environment`, `equipment`, `requiredEquipment`, `location`, `energyLevel`, `description`, `equipmentReason`, and `icon`.
- `activities` — flat array produced by `activityGroups.flatMap(...)`.
- `activityById` — `Map` for O(1) lookup.
- `recommendationTieOrder` — `[cross-trainer, cycle, bodyweight, walk]` kept independent of display language so recommendations sort deterministically.
- Label dictionaries `energyLabels`, `locationLabels`, `equipmentLabels` and their corresponding `Set`s `energyLevels`, `locations`, `equipmentTypes`.
- `contextMatchBonuses` — weights for `energy` (2), `location` (1), `equipment` (1).
- `slotDefinitions` — five weekday/time tuples yielding Monday–Friday sample slots.
- Date helpers: `localDateKey`, `dateFromKey`, `startOfWeek`.
- Weekly helpers: `getWeeklyAwarenessLabel`, `getWeeklyAwareness(bookings, referenceDate)`, `getWeeklyGuidance(summary)`.
- `createTimeSlots(now)` — generates ten future slots spaced across the week using `slotDefinitions` and a weekly offset.
- Matching helpers: `compareMatch`, `getEquipmentMatch`, `getMatchFactors(activity, userState)`, `getContextMatchBonus(matchFactors)`, `getRecommendations(timeSlot, userState)`.

Complexity highlights:
- `createTimeSlots` runs O(weeks × slotDefinitions) but is bounded (loop breaks at 10 slots).
- `getRecommendations` filters, maps, filters again, then sorts; sorting cost is O(n log n) over available activities.
- `getWeeklyAwareness` iterates bookings once, with string comparison against ISO date range.

```mermaid
classDiagram
    class TrainingPlannerDomain {
        +array activityGroups
        +array activities
        +Map activityById
        +array recommendationTieOrder
        +object energyLabels
        +object locationLabels
        +object equipmentLabels
        +object contextMatchBonuses
        +array slotDefinitions
        +function localDateKey(date)
        +function dateFromKey(dateKey)
        +function startOfWeek(date)
        +function getWeeklyAwareness(bookings, referenceDate)
        +function getWeeklyGuidance(summary)
        +function createTimeSlots(now)
        +function getRecommendations(timeSlot, userState)
        +function getActivity(activityId)
    }
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L295)

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L295)

### Internationalisation Catalogue — `src/scripts/locale.js`
`locale.js` defines the supported languages in `locales` (`en` → `en-GB`, `sv` → `sv-SE`), the full message dictionary keyed by dotted strings such as `app.title`, `write.save`, `warning.draftSave`, `backup.restoreFailed`, and a `translate(locale, key, values)` helper consumed by `app.js`. The `t` convenience wrapper in `app.js` closes over `state.locale`. Dates are formatted per locale via `Intl.DateTimeFormat(locales[state.locale].dateLocale, options)` in `formatDate`.

Constraint note: there is no localisation runtime beyond this hand-written catalogue; no pluralisation engine is used, and the code explicitly handles count forms (for example `week.one` vs `week.many`). Simplified Chinese remains a documented future pass.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L90-L105)

### Weekly Summary Renderer — `src/scripts/weekly-summary.js`
The module exports `renderWeeklySummary(summary, guidance, heading)`. It validates that both summary and guidance objects conform to expected shapes, throwing a `TypeError` otherwise, and returns a markup string building a `section.weekly-summary` with heading, facts (count + label), and guidance text. `app.js` composes the domain's `getWeeklyAwareness` result and `getWeeklyGuidance` into the shape expected here.

**Related Trails**

*(Section Sources)*

- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1560-L1600)

## Dependency Analysis
Module-level relationships form a strict acyclic graph. The only consumer of other internal modules is `app.js`; `domain.js`, `locale.js`, and `weekly-summary.js` depend on nothing else. Stylesheets and the HTML entry are loaded declaratively.

```mermaid
graph LR
    index_html["src/index.html"]
    app_js["src/scripts/app.js"]
    domain_js["src/scripts/domain.js"]
    locale_js["src/scripts/locale.js"]
    weekly_js["src/scripts/weekly-summary.js"]
    styles["styles/*.css"]
    index_html --> styles
    index_html --> app_js
    app_js --> domain_js
    app_js --> locale_js
    app_js --> weekly_js
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L5)

External dependency boundaries:
- **None** — no npm packages, no bundler, no CDN, no framework, no routing library.
- Runtime APIs used: `localStorage`, `navigator.locks`, `crypto.randomUUID`, `URL.createObjectURL`/`revokeObjectURL`, `Intl.DateTimeFormat`, `DOMParser`-free string templating, `HTMLElement`, `Blob`, `FileReader`-adjacent `file.text()`, `window.history`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L12)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)

## Performance Considerations
- Rendering is re-entrant and cheap because screen renderers write raw innerHTML fragments derived from state arrays; no virtual-DOM diffing overhead exists by design.
- Recommendation sorting is O(n log n) over the small, fixed activity set.
- Weekly awareness scans the booking list once; keep it linear.
- Storage writes coalesce into a single JSON stringify per `updateStoredItems` call under a lock, avoiding repeated parse/write races.
- Asset references are static; no lazy hydration means the first paint includes all content immediately.

[No sources needed since this section provides general guidance]

## Storage Boundary
Every persisted record is wrapped as `{version: 1, items: [...]}`, parsed through `readStoredItems` with a dedicated predicate, and mutated only under `navigator.locks.request(key, { mode: "exclusive" })`. Keys and their roles:

| Key | Purpose | Schema validator | Notes |
| --- | --- | --- | --- |
| `acta-diurna.stones.v1` | Private pile (own words and saved excerpts) | `isValidStoredStone` | Versioned items; removed on `remove-stone`/`confirm-removal` |
| `acta-diurna.locale.v1` | Chosen interface language | not applicable | Defaults to `en` if unreadable; write-on-change |
| `acta-diurna.draft.v1` | Explicitly kept checkpoint | `isValidDraftCheckpoint` | Not auto-persisted beyond current edit; survives tab navigation but not reload unless checked |
| `acta-diurna.fire.v1` | Campfire logs | `isValidFireLog` | Pruned to `FIRE_WINDOW_DAYS` window |
| `training-planner.scheduled-activities.v1` | Booking list | `isValidStoredActivity` | Verifies date/time regex and `slotId` join |
| `training-planner.user-preferences.v1` | Location/equipment | `isValidStoredPreferences` | Last-write-wins; written directly rather than through locks |

Cross-tab guarantees:
- Same-origin constraint applies: only pages served from the same origin share keys. Changing host or port isolates data.
- Web Locks-backed serial saves ensure a reader sees either the old or new consistent snapshot; if locking is unavailable, saves stop with a warning instead of risking overwrite.
- Uncheckpointed draft text survives navigation within the open app (still held in memory), but a reload discards it unless a kept checkpoint exists. Restoring a checkpoint updates the draft field.

```mermaid
flowchart TD
    Mutation(["updateStoredItems(key, validate, identity, update)"]) --> HasLocks{"navigator.locks present?"}
    HasLocks -->|No| ThrowLock["throw 'storage-lock-unavailable'"]
    HasLocks -->|Yes| Request["locks.request(key, exclusive, callback)"]
    Request --> Read["readStoredItems(key, validate, identity)"]
    Read --> Update["items = update(current)"]
    Update --> Changed{"items !== current?"}
    Changed -->|Yes| Persist["localStorage.setItem(key, JSON.stringify({version,items}))"]
    Changed -->|No| SkipPersist["no-op"]
    Persist --> Return(["return items"])
    SkipPersist --> Return
    ThrowLock --> Return
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L185)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L60)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L260)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L600-L720)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)

## Static Packaging and Deployment Topology
### Static packaging pipeline (`tools/prepare-static.mjs`)
The script accepts an optional destination path (default `dist`) and builds a whitelisted set of 29 files: the core app entries `src/index.html`, `src/scripts/{app,domain,locale,weekly-summary}.js`, `src/styles/{tokens,base,components,screens}.css`; the public log surface `src/{public-logs,public-log-compose,public-logs-notice}.html`, `src/scripts/{link-chain,public-log-format,public-logs-view,public-log-compose}.js`, `src/public-logs.chain.json`, `src/public-logs.payloads.json`, `src/public-chain-keys.json`, `src/public-logs-config.json`; and nine asset files under `assets/`. For each entry it:

1. Reads the source file.
2. Rewrites `.js` content replacing `../assets/` with `assets/` so references resolve from the flattened root.
3. Strips the `src/` prefix for JS/CSS entries, leaving assets at their original path.
4. Recursively creates parent directories under the destination and writes the file.

Finally it writes an empty `.nojekyll` marker and prints a confirmation line. Nothing in `dist/` is committed; `.gitignore` excludes `dist/` and `build/`. The source tree remains untouched.

### CI topology (`.github/workflows/publish-static.yml`)
- Triggered manually via `workflow_dispatch`; gated to `refs/heads/master`.
- `prepare` job:
  - Checks out with `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` with `persist-credentials: false`.
  - Sets up Node 24 via `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`.
  - Runs `node --test tests/reliability.test.mjs`.
  - Runs `node --test tests/publicLogs.test.mjs` and `node tools/verify-public-chain.mjs --release`, so a release refuses placeholder configuration, a draft notice version, or a chain that does not verify.
  - Runs `node tools/prepare-static.mjs`.
  - Configures Pages via `actions/configure-pages@983d7736d9b0ae728b81ab479565c72886d7745b`.
  - Uploads the `dist` folder using `actions/upload-pages-artifact@7b1f4a764d45c48632c6b24a0339c27f5614fb0b`.
  - Permissions: `contents: read`, `pages: read`.
- `deploy` job:
  - Depends on `prepare`; permissions `pages: write`, `id-token: write`; publishes through `actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e`.

```mermaid
sequenceDiagram
    participant User as "Developer"
    participant GH as "GitHub Actions"
    participant Checkout as "actions/checkout"
    node as "Node 24"
    Test as "reliability.test.mjs"
    Prep as "prepare-static.mjs"
    Upload as "upload-pages-artifact"
    Deploy as "deploy-pages"

    User->>GH: Run workflow (master)
    GH->>Checkout: checkout ref=master
    GH->>node: node --test tests/reliability.test.mjs
    node-->>GH: test pass/fail
    GH->>Prep: node tools/prepare-static.mjs
    Prep-->>GH: dist/ created + .nojekyll
    GH->>Upload: path=dist
    Upload-->>GH: artifact uploaded
    GH->>Deploy: needs=prepare, pages/id-token write
    Deploy-->>GH: site published to github-pages
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L40)

Constraints:
- No CDN, no bundler, no server, no framework, no routing library.
- No hosting configuration is performed by the repository; the README instructs enabling GitHub Pages to use GitHub Actions and uploading the prepared artifact.
- The preparation step does not deploy; it only builds.

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [Publish workflow → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/.github/workflows/publish-static.yml#L1-L53)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)

## Troubleshooting Guide
Common failure modes and their signals:

- **Storage unreadable** — any `try/catch` around `getItem`/`readStoredItems` records a warning key (`warning.stonesRead`, `warning.planRead`, `warning.draftRead`, `warning.fireRead`) and flips a readable flag. The UI surfaces them as `storage-warning` alerts.
- **Lock unavailable** — `updateStoredItems` throws `storage-lock-unavailable` when `navigator.locks` is absent; saves fail closed with warnings (`warning.stonesLock`, `warning.planLock`, `warning.fireLock`, `warning.draftLock`).
- **Draft checkpoint conflicts** — `draft-changed` and `backup-draft-conflict` map to `warning.draftChanged` / `backup.draftConflict`, preserving existing data.
- **Backup invalid** — `parseWritingBackup` throws `backup-invalid` for malformed format/version/checkpoint/source structures.
- **Preference write failure** — `saveUserPreferences` falls back to last-write-wins and sets `warning.preferencesRead` / `warning.preferencesSave`.
- **Unknown screen** — `render()` throws `Unknown screen: ...` if `state.screen` is unrecognised.
- **Missing controls** — missing context inputs or IDs throw explicit errors intended to fail fast during development.

Verification:
- Run `node --test tests/reliability.test.mjs` with Node 24. The harness simulates `localStorage`, `navigator.locks`, DOM elements, and cross-tab queues, covering locale catalogue parity, language persistence, translated screens, draft preservation, and recommendation order.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L90-L185)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L600-L720)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L80)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)

## Conclusion
Acta Diurna demonstrates a minimal, dependency-free SPA architecture: a single HTML entry, four scoped stylesheets, and one boot module that imports a pure domain layer, a hand-written locale catalogue, and a small renderer. Its strengths are predictability — deterministic recommendation ordering, versioned storage schemas, same-origin Web Locks serialisation, and a fully localisable catalogue without a runtime library — and transparency: deployment is reduced to copying a known whitelist and uploading a `dist/` artifact. The trade-offs are deliberate: no CDN, no bundler, no framework, and no routing library mean the developer understands exactly where each value is computed and where each byte lands in `localStorage`.

[No sources needed since this section summarizes without analyzing specific files]