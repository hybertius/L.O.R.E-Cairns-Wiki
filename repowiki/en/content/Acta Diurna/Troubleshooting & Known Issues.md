# Troubleshooting & Known Issues

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/locale.js
- src/scripts/domain.js
- src/index.html
- tools/prepare-static.mjs
- tests/reliability.test.mjs
- README.md
- docs/known-quirks.md
- docs/state-2026-12-16.md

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

## Introduction
This document is a symptom-driven troubleshooting guide for Acta Diurna, rooted in the documented failure modes and deliberate boundaries in `src/scripts/app.js` and the README's reliability section. It covers storage quotas, disabled storage, language persistence, route loss, draft checkpoint handling, locking requirements, deployment preparation, and JavaScript-disabled pages. Cross-references point to the known-quirks tracker and the dated state documents where behaviour was recorded at a specific point in time. The guide is written so that readers without deep technical background can identify what is happening and what to do next.

## Project Structure
Acta Diurna is a static, build-free prototype: one HTML entry shell plus scripts, styles, and images. A separate preparation script produces a deployable folder. Storage lives only in `localStorage` under the current origin, and nothing is uploaded or submitted.

```mermaid
graph TB
    Index["src/index.html<br/>shell with #app and #app-status"] --> App["src/scripts/app.js<br/>routing, storage, screens"]
    App --> Locale["src/scripts/locale.js<br/>locales and message catalogue"]
    App --> Domain["src/scripts/domain.js<br/>activities, sample slots, weekly guidance"]
    App --> Weekly["src/scripts/weekly-summary.js<br/>standalone weekly renderer"]
    Prepare["tools/prepare-static.mjs<br/>produces dist/"] --> Dist["dist/<br/>root index.html + modules + styles + images"]
    Readme["README.md<br/>run, prepare, reliability notes"] -. guides .-> App
    Quirks["docs/known-quirks.md<br/>dated behavioural notes"] -. documents .-> App
    State2026["docs/state-2026-12-16.md<br/>state snapshot"] -. documents .-> App
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L40)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L60)

## Core Components
The surface area relevant to troubleshooting sits across five areas:

- **Storage orchestration** — keys for stones, scheduled activities, user preferences, locale, draft checkpoints, and fire logs; read-modify-write validation; and the Web Locks gate.
- **Language switch** — lookup, preference write, visit-time value, and warning state.
- **Route and navigation** — hash-based routing with `#screen`, history push/replace, and fallback to home for unknown routes.
- **Draft checkpoint** — load, keep, clear, detect uncheckpointed text, and merge-or-skip on restore.
- **Static preparation** — destination refusal when it already exists and the explicit file list copied into `dist/`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L120)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L260)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

## Architecture Overview
The application loads as a single page module. Routing is driven by the URL hash. Navigation calls `refreshStoredState` before swapping the screen, which re-reads shared collections so changes from other tabs appear on return. Writes go through `updateStoredItems`, which requests an exclusive same-origin Web Lock keyed by the storage key, validates stored items inside the lock, writes only when changed, and sets `inert` and `aria-busy` while saving. If Web Locks are absent, the call throws immediately.

```mermaid
sequenceDiagram
    participant User as "Visitor"
    participant App as "app.js navigate()"
    participant Render as "render*"()
    participant LS as "localStorage"
    participant Lock as "navigator.locks"
    participant Status as "#app-status"

    User->>App: Click navigation button
    App->>App: refreshStoredState()
    App->>LS: readStoredItems(keys)
    LS-->>App: items or throws
    App->>Render: render(screen)
    Render-->>User: New screen markup
    App->>Status: focusTarget("section h2")

    Note over User,Lock: Saving goes through updateStoredItems()
    User->>App: Save action
    App->>Lock: request(key, exclusive, callback)
    Lock-->>App: error "storage-lock-unavailable" if missing
    App->>App: throw on absence
    App->>Status: show appropriate warning
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L260-L340)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L260-L340)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L520-L560)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L120-L200)

## Detailed Component Analysis

### Language switch and locale persistence
`changeLocale(locale)` refuses to proceed when another save is already in progress (`state.saving`) or when the target is not present in the locale table. On success it updates the in-memory locale, attempts a last-write-wins preference persist, renders again, clears any previous warning, and announces the outcome through `#app-status`. A failed write leaves the visited choice active and sets `localeWarning` to `locale.saveWarning`; reading a bad preference sets `startupLocaleWarning` instead.

Key constraints to remember:
- Other open tabs retain their chosen language until they change it there or reload.
- Changing language preserves the current route, valid booking choices, draft, and stored collections.
- Interface copy is translated; excerpts and personal words are not.

```mermaid
flowchart TD
    Start(["changeLocale(locale)"]) --> GuardSave{"saving?"}
    GuardSave -->|Yes| Deny["Return silently - call refused"]
    GuardSave -->|No| GuardLocale{"target in locales?"}
    GuardLocale -->|No| Deny
    GuardLocale -->|Yes| UpdateMem["state.locale = locale"]
    UpdateMem --> TrySet["localStorage.setItem(LOCALE_STORAGE_KEY, locale)"]
    TrySet --> SetOk{"write ok?"}
    SetOk -->|Yes| ClearWarn["state.localeWarning = null"]
    SetOk -->|No| Warn["state.localeWarning = 'locale.saveWarning'"]
    ClearWarn --> Render["render()"]
    Warn --> Render
    Render --> Announce["statusRegion.textContent = t(warning or 'locale.changed')"]
    Announce --> Focus["focusTarget('#interface-language')"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L100-L140)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L100-L140)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L20-L45)

### Draft checkpoint lifecycle
A kept checkpoint lives under `acta-diurna.draft.v1` and has exactly one item whose identifier is `draft`. Loading validates the record shape and length, then falls back to `null` while recording a read warning. Keeping compares the expected checkpoint against storage (rejecting concurrent changes) and stores a new timestamp. Clearing filters out the matching checkpoint but leaves any newer one untouched.

Uncheckpointed text behaves differently depending on where it lives:
- While the app tab stays open, typing survives navigation within the app because it is held in `state.draft`.
- After a full page reload, the box is populated only when a kept checkpoint exists; otherwise the empty string is shown.
- Choosing **Keep draft for later** persists the current box content separately from the pile. Later edits are not persisted automatically.
- Saving a stone clears an unchanged checkpoint; a newer checkpoint from another tab is left alone and surfaced as a conflict.

```mermaid
flowchart TD
    Load(["loadDraftCheckpoint()"]) --> Validate["readStoredItems(validates id='draft', length<=4000, savedAt)"]
    Validate --> Valid{"valid?"}
    Valid -->|No| MarkBad["draftReadable=false<br/>startupDraftWarning='warning.draftRead'"]
    Valid -->|Yes| Return["return checkpoint ?? null"]

    Keep(["keepDraftCheckpoint()"]) --> CheckSame{"expected equals stored?"}
    CheckSame -->|No| Changed["throw 'draft-changed' -> 'warning.draftChanged'"]
    CheckSame -->|Yes| Persist["store {id:'draft', text, savedAt}"]
    Persist --> Ok["clear warnings, set draftCheckpoint"]

    Clear(["clearDraftCheckpoint(expected)"]) --> Filter["filter out matching checkpoint"]
    Filter --> Done["set draftCheckpoint=null"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L170)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L260)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L170)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L260)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L60-L95)

### Storage read-modify-write and locking
`readStoredItems` parses the versioned envelope, rejects malformed records, and throws on duplicates. `updateStoredItems` wraps the work in an exclusive Web Lock keyed by the storage key; it reads fresh data inside the lock before applying the update function. On absence of `navigator.locks` it throws early with the message `storage-lock-unavailable`, which callers map to their own warning keys. The outer flag `state.saving`, plus `appRoot.inert` and `aria-busy`, prevent further interaction while an ordinary save runs; quiet pruning operations deliberately skip the inert flag.

Quota failures bubble out of `localStorage.setItem` and are caught per-call site, where they are treated as generic saves failing rather than a special quota message, because no distinct error name is thrown by the browser implementation used by the tests.

```mermaid
classDiagram
    class StorageCore {
        +string LOCALE_STORAGE_KEY
        +string DRAFT_STORAGE_KEY
        +string STONES_STORAGE_KEY
        +boolean saving
        +boolean stonesReadable
        +boolean draftReadable
        +boolean bookingsReadable
        +readStoredItems(key, validateItem, identity) Array
        +updateStoredItems(key, validateItem, identity, update, options) Promise
        +saveStones(update) Promise~boolean~
        +saveUserPreferences(preferences) boolean
        +saveScheduledActivities(update) Promise~boolean~
    }
    class WebLockGate {
        +request(key, options, callback)
    }
    class Validators {
        +isValidStoredStone(stone) boolean
        +isValidDraftCheckpoint(checkpoint) boolean
        +isValidStoredActivity(item) boolean
        +isValidStoredPreferences(value) boolean
        +isValidFireLog(log) boolean
    }
    StorageCore --> WebLockGate : "requires exclusively"
    StorageCore --> Validators : "validates inside lock"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L340-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L470-L500)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L540-L580)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L60)

### Route and navigation
Navigation pushes or replaces history with `{ screen }` and sets the URL hash to `#${screen}`. Before switching, it resets removal flags, refreshes the readable state from storage, assigns the new screen, and re-renders. Unknown hashes fall back to `#home`, so a direct reload of an arbitrary path should still land somewhere useful. However, the chosen screen is not restored from storage during startup — it is derived from the URL. A plain reload of a route such as `#write` returns home unless the hash is present.

Checkpoint merging into the private pile is intentional: keeping a checkpoint writes `acta-diurna.draft.v1` only and adds nothing to `acta-diurna.stones.v1`. Restoration of stones and restoration of the checkpoint are two separate actions backed by two separate locks; succeeding on one does not promise the other succeeded, and restoring stones never touches the existing checkpoint.

```mermaid
flowchart TD
    Enter(["User enters route"]) --> HashCheck{"hash present?"}
    HashCheck -->|No| Home["Show home screen"]
    HashCheck -->|Yes| Map["Resolve screen from hash"]
    Map --> Nav["navigate(screen)"]
    Nav --> Refresh["refreshStoredState()"]
    Refresh --> Render["render(screen)"]
    Render --> Focus["focusTarget('section h2')"]

    subgraph "Checkpoint vs Pile"
        Keep(["Keep draft for later"]) --> DraftOnly["Write acta-diurna.draft.v1 only"]
        RestoreStone(["Restore writing backup"]) --> StoneOnly["Additive merge to stones"]
        RestoreCheckpoint(["Restore checkpoint"]) --> SkipExisting["Skip when different checkpoint exists"]
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L520-L560)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L300-L390)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L520-L560)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L20)

### Static package preparation
`prepare-static.mjs` builds a destination directory from its first argument or `dist`. It resolves the repository root, copies a fixed file list, adjusts asset paths inside `.js` modules, recursively creates directories, and writes `.nojekyll`. It calls `mkdir(destination)` directly, which fails when the folder already exists — this is the intended guard that prevents overwriting or carrying stale files. The README therefore recommends creating a fresh path such as `build/static-next` for repeated preparations and keeping generated output out of commits.

```mermaid
flowchart TD
    Start(["node tools/prepare-static.mjs <dest?>"]) --> Resolve["resolve(root, argv[2] ?? 'dist')"]
    Resolve --> List["Load fixed files array"]
    List --> Read["readFile(path) for each"]
    Read --> Adjust[".js files replace '../assets/' with 'assets/'"]
    Adjust --> MkDir["mkdir(destination)"]
    MkDir --> Exists{"destination exists?"}
    Exists -->|No| Copy["writeFile(entry.path, entry.data)"]
    Exists -->|Yes| Fail["Throw - cannot overwrite existing folder"]
    Copy --> NoJekyll["writeFile('.nojekyll','')"]
    NoJekyll --> Log["console.log('Nothing deployed.')"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L45-L75)

## Dependency Analysis
The main runtime dependency chain for troubleshooting is short but sensitive to environment conditions:

- `src/index.html` boots `src/scripts/app.js` as a module.
- `app.js` depends on `domain.js` for activity data and time-slot geometry, `weekly-summary.js` for calendar rendering, and `locale.js` for interface translation.
- All persistence uses native `window.localStorage`; all concurrency uses native `navigator.locks`.
- The preparation step depends only on Node built-in filesystem promises.
- Tests provide an isolated mock localStorage and a lock queue, including a `failWrites` mode that throws a storage-quota-like error, and use `spawnSync` to exercise the preparation command.

```mermaid
graph LR
    Index["index.html"] --> App["app.js"]
    App --> Domain["domain.js"]
    App --> Weekly["weekly-summary.js"]
    App --> Locale["locale.js"]
    App --> LS["window.localStorage"]
    App --> Locks["navigator.locks"]
    Prepare["prepare-static.mjs"] --> FS["node:fs / node:path"]
    Tests["reliability.test.mjs"] --> VM["vm.runInNewContext"]
    Tests --> MockLS["mock localStorage + lock queue"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)

## Performance Considerations
- Storage reads happen once per navigation plus periodically via focus, pageshow, visibility-change, and a thirty-second interval on visible non-writing screens. Writing screens avoid a full redraw and update warnings and buttons instead.
- `readStoredItems` performs JSON parsing and per-item validation on every read. Invalid shapes short-circuit with a single thrown error rather than degrading piece by piece.
- `updateStoredItems` acquires the lock only for the duration of read, transform, and write, minimising cross-tab contention.
- Image loading is delegated to the browser; CSS handles layout. No large assets are inlined.
- The test suite intentionally exercises both normal and quota-failure code paths without holding references that would leak context between cases.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
This section is organised by observable symptom rather than by feature. Each symptom maps to a failure mode, a likely cause, and a remediation drawn from the source and the documented reliability behaviour.

### Symptom: Saving appears blocked, and the UI shows `setState` style warnings or a frozen appearance
**What you observe.** A save is pending longer than expected, or the interface looks locked.

**Why it happens.** Every ordinary save sets `state.saving = true`, applies `appRoot.inert = true`, and sets `aria-busy = true` before acquiring the lock. This deliberately greys out interactions and marks the app busy until the promise settles — success, lock failure, quota failure, or data-validation failure. The readiness check also guards against `state.saving` being set by quiet pruning operations.

**Likely causes.**
- Another save is running.
- The Web Lock queue is waiting behind a long-held lock from another tab.
- A store contains invalid items, causing the inner read to fail and the whole operation to resolve with an error.
- The origin has exceeded its storage quota.

**Remediation.**
- Wait for the status region to clear or close any tab holding a long-running save.
- Check the console for `Unable to save private stones`, `Unable to save the scheduled activity`, or similar messages.
- Run the acceptance checklist in the README to confirm the same-origin setup.
- If quota is suspected, export your writing backup and free space, then restart with clean storage in a fresh sandbox session.

**Related warnings and mapping.** See the table below for every `#app-status`-surfaced warning key.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L200)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L30-L50)

### Symptom: `localStorage.getItem` fails, throws, or reports that storage is disabled or restricted
**What you observe.** An immediate crash-like state or a warning banner; the interface may still fall back, but some sections show read-only or empty states.

**Why it happens.** `loadLocale`, `loadUserPreferences`, `loadStones`, `loadScheduledActivities`, `loadDraftCheckpoint`, and `loadFireLogs` wrap their storage access in `try/catch`. A rejected read leaves the corresponding readability flag false (`stonesReadable`, `bookingsReadable`, `draftReadable`, `fireReadable`), surfaces a startup warning key, and returns a safe default — an empty array, a null checkpoint, English, or default preferences.

**Likely causes.**
- Storage is blocked by browser settings, private browsing rules, or third-party restrictions for this origin.
- A previous corrupt payload makes `JSON.parse` throw, which is caught and turned into a collection-specific read warning.
- In automated contexts, the injected mock overrides `getItem` to return a map value or `null`, so a missing key is a valid "absent" case rather than an error.

**Remediation.**
- Re-open the page in a normal window and allow storage for the origin.
- Export a writing backup from a working session if available.
- Confirm the origin matches the README local server address; `localhost:8000` and `127.0.0.1:8000` are not the same storage origin.
- Investigate the console for `Unable to read the language preference`, `Unable to load saved user preferences`, `Unable to read private stones`, `Unable to load saved activities`, `Unable to read the draft checkpoint`, or `Unable to read the fire logs`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L80-L120)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L390-L430)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L540-L580)

### Symptom: Empty or malformed collections are left untouched instead of being rewritten
**What you observe.** A blank pile, blank plans, or a warning banner; no attempt is made to repair or rebuild the data.

**Why it happens.** `readStoredItems` enforces version, structure, unique identifiers, and per-item validation. A mismatch throws, the catch block records a readability flag and a startup warning, and returns an empty-safe default. Nothing is rewritten on read, because rewriting unvalidated data could corrupt it further. Subsequent writes to that collection also refuse until it becomes readable again.

**Likely causes.**
- Data predates the enforced envelope format.
- Duplicate identifiers were introduced by hand-edited storage.
- A field length exceeds the allowed maximum (text fields are capped at 4000 characters).
- A reference is unknown — for example, a saved excerpt whose landing id no longer exists in `landings`, or a planning slot without a matching activity.

**Remediation.**
- Back up what you can, then clear browser data for this origin and start fresh.
- Import a writing backup when available; its restore path validates before touching anything.
- For plans, reset the sample plan only after confirming it will remove all activities in this browser.
- Verify the schema table in the state document against whatever legacy payload is present.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L140)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L360-L430)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L95-L120)

### Symptom: Uncheckpointed draft survives navigation but disappears on reload
**What you observe.** Typing remains in the box when you move between screens inside the app, but a hard reload gives an empty box.

**Why it happens.** The draft is held in `state.draft`. In-page navigation swaps screen state and re-renders, so the in-memory value is preserved. Full reload discards memory; the text box is only repopulated when a kept checkpoint exists.

**Remediation.**
- Use **Keep draft for later** while the word count is above zero and the checkpoint can be read.
- If the checkbox is disabled because storage is unreadable, copy the text out of the textarea before leaving.
- Understand that keeping a checkpoint adds nothing to the private pile — those are two independent stores.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L60-L95)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L260)

### Symptom: `storage-lock-unavailable` is reported and saving stops with a warning
**What you observe.** A notice explains that the browser cannot safely keep or lock data, and the action is not completed.

**Why it happens.** `updateStoredItems` checks `navigator.locks` before requesting an exclusive lock. If it is absent, an error with the message `storage-lock-unavailable` is thrown before any storage read or write occurs. Callers translate that message into their domain warning — for example `warning.stonesLock`, `warning.planLock`, `warning.fireLock`, `warning.draftLock`, or `backup.lock`. The app keeps the visitor's words in place and reports the warning instead of risking an overwrite.

**Required browser context.** Web Locks must be provided by a supporting browser running on HTTPS or localhost. Development on `http://localhost:8000/src/` satisfies the requirement; published pages generally need HTTPS. Tabs without a supporting lock mechanism stop saves gracefully.

**Remediation.**
- Open the app under HTTPS or localhost.
- Update older open tabs to the version that ships the lock gate.
- Do not treat the warning as a data-loss problem — the words you were editing remain in the textarea.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L220)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L470)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L160-L190)

### Symptom: Switching language does nothing, or the change is lost after save
**What you observe.** Selecting a language produces no visible effect, or the choice reverts on reload.

**Why it happens.** `changeLocale` refuses the call when a save is already in progress or when the target is not defined in the locale table. A failed preference write leaves the currently chosen language active for the visit and sets `localeWarning`. Reading a stored preference that is neither a supported key nor present falls back to English and sets `startupLocaleWarning`.

**Cross-tab note.** Even a successful preference save does not propagate to other open tabs; they keep their current language until changed or reloaded.

**Remediation.**
- Ensure the selected value is exactly `en` or `sv`.
- Retry after any in-progress save completes.
- Reload any other tab whose language you expect to match.
- If the preference did not survive, accept the visit-time choice and retry; the warning tells you exactly which step failed.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L100-L140)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L45)
- [Known quirks → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/known-quirks.md#L130-L160)

### Symptom: Direct reload loses your route, or navigating back needs the hash
**What you observe.** Opening the app without a fragment goes to home; copying a page URL without `#screen` lands you at home instead of where you were.

**Why it happens.** Routing is purely hash-driven. Startup derives the screen from the URL, and unknown fragments fall back to home. There is no persistent route cookie or search-store write.

**Remediation.**
- Append the intended fragment, such as `#pile`, `#write`, `#planner`, `#times`, `#activities`, or `#confirmation`.
- Bookmark the fully qualified fragment if you reuse the address often.
- Expect the header's navigation buttons to rebuild the correct hash as you move.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L20)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L520-L560)

### Symptom: Navigating away loses your unkept draft, or the checkpoint was never merged into the private pile
**What you observe.** You typed something but had no visible reminder, left the screen, and came back to an empty box.

**Why it happens.** Only a deliberately kept checkpoint is persisted. Drafts not committed to `acta-diurna.draft.v1` exist only in memory. Keeping a checkpoint is also not the same as adding a stone; the checkpoint is written separately and the private pile is not touched.

**Remediation.**
- Look for the **Keep draft for later** control while still on the write screen.
- Remember that the control is disabled when storage is unreadable or when the box already matches the kept checkpoint.
- To move words into the pile, use **Add to my pile**, which runs under the stones lock and clears an unchanged checkpoint on success.
- If another tab replaced the checkpoint, the keep action refuses and shows `warning.draftChanged`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L260)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L60-L95)

### Symptom: Preparation fails because the destination already exists
**What you observe.** Running the preparation script crashes with a filesystem error about an existing directory.

**Why it happens.** The script resolves the destination and calls `mkdir` unconditionally. An existing folder is rejected by design so the tool cannot silently overwrite or carry stale files forward.

**Remediation.**
- Pass a fresh path such as `node tools/prepare-static.mjs build/static-next`.
- Delete the old `dist/` folder yourself if you want to reuse that name.
- Never commit `dist/`; the README instructs keeping generated output out of version control.

**Related Trails**

*(Section Sources)*

- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs#L1-L42)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L45-L75)

### Symptom: Blank page with a noscript-style explanatory message when JavaScript is disabled
**What you observe.** The app shows a short explanatory message and no interactive content.

**Why it happens.** This is the documented fallback path: the README explicitly states that a fresh page with JavaScript disabled displays an explanatory message instead of an empty screen. No client-side logic executes, so there is no route resolution, no storage read, and no language switch.

**Remediation.**
- Enable JavaScript for the site.
- Treat the message as confirmation that the fallback works, not as a data-loss signal.
- Remember that nothing a visitor keeps is sent anywhere, so enabling JS restores local-only behaviour.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L60-L95)

### Symptom: A failed locale persist leaves the chosen language intact with a warning
**What you observe.** Immediately after choosing a language the interface switches, but on reload the original preference wins and a warning mentions that the preference could not be saved.

**Why it happens.** Language is persisted as a last-write-wins string, with no transaction or rollback. A failed `setItem` therefore means the preference did not survive the visit; the visited choice remains valid until the tab closes.

**Remediation.**
- Retry after clearing temporary blocks on storage.
- If this is a deployment boundary such as a Content-Security-Policy that blocks the write endpoint used by the fallback path, adjust only after reviewing the README's deployment notes.
- Accept the visited choice and rely on the warning as the audit trail.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L100-L140)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L45)

### Symptom: Restoring a writing backup does not replace an existing checkpoint
**What you observe.** The checkpoint restore succeeds or warns without changing the saved checkpoint.

**Why it happens.** This is intentional defensive behaviour. Restoration of the checkpoint adds it only when no checkpoint exists, treats an identical checkpoint as a no-op, and never replaces a different existing one. Unfinished words in the current tab stay in the box regardless.

**Remediation.**
- Confirm whether a checkpoint already exists before restoring.
- If you need the imported wording, add it manually to your draft and then keep it.
- Remember that stones and checkpoint are restored in separate steps and take separate locks — one part succeeding does not promise the other.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L300-L390)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L120-L160)

### Symptom: A storage-quota failure produces a save warning but keeps your draft
**What you observe.** A save aborts and shows a generic storage warning. Your draft text remains in the textarea.

**Why it happens.** `localStorage.setItem` throws when the quota is exceeded; there is no browser-supplied error string distinguishing quota from other errors, so the catch sites map the error generically. Drafts are in-memory and unaffected by a stones or planning save failure. A simulated quota failure in the test suite reproduces exactly this path.

**Remediation.**
- Free space in the browser profile or try a fresh sandboxed frame.
- Export your writing backup when possible.
- Confirm the same-origin setup so another port or host is not actually masking the real origin's quota.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L60)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L30-L50)

### Warning key table for `#app-status`
The live region `#app-status` receives translated announcements after critical transitions. The table maps each key the application may surface to its likely cause and the recommended remediation.

| Warning key | Likely cause | Remediation |
| --- | --- | --- |
| `locale.readWarning` | Stored locale preference could not be read, or the stored value is absent or unsupported. | Allow storage for the origin; the interface remains in English until you successfully choose another. |
| `locale.saveWarning` | Language changed for the visit but the preference could not be saved. | Retry after storage is allowed; the visited choice remains active. |
| `locale.changed` | A language switch succeeded and the preference persisted. | None required. |
| `warning.stonesRead` | Private stones could not be read due to format or storage error. | Back up if possible, clear broken storage for this origin, and verify the versioned envelope shape. |
| `warning.stonesSave` | Generic failure saving private stones, including quota or invalid items. | Export a writing backup when available; free storage space and retry. |
| `warning.stonesLock` | Web Locks unavailable for this origin. | Serve over HTTPS or run on localhost and reload all writer tabs. |
| `warning.stonesRefresh` | An unexpected failure refreshing private stones during navigation. | Refresh manually and verify storage is readable. |
| `warning.planRead` | Scheduled activities or user preferences could not be read. | Clear corrupt planner storage for the origin and choose a new time. |
| `warning.planSave` | Generic failure saving a planned activity. | Retry after other tabs finish; inspect the console for details. |
| `warning.planLock` | Web Locks unavailable while planning. | Serve over HTTPS or localhost; wait for the offending lock to release. |
| `warning.slotUnavailable` | The selected time expired or became booked by another tab. | Choose again from the updated pool. |
| `warning.planChanged` | A saved plan changed before confirmation. | Review the list again before proceeding. |
| `warning.bookingChanged` | The target booking changed or vanished in another tab. | Review the updated list; stale confirmations are cancelled. |
| `warning.preferencesRead` | Stored user preferences have an unexpected format. | Clear planner preferences and re-select them. |
| `warning.preferencesSave` | Storing location or equipment preferences failed. | Retry; defaults are used on next load. |
| `warning.draftRead` | Draft checkpoint could not be read. | Leave it untouched; you can still write or save a stone. |
| `warning.draftSave` | Keeping the draft checkpoint failed. | Copy the current words manually before leaving. |
| `warning.draftLock` | Browser cannot safely keep a draft checkpoint. | Copy your words before leaving; the draft itself stayed in the box. |
| `warning.draftChanged` | The checkpoint changed in another tab while you tried to keep it. | Copy or add your words to the pile before reloading. |
| `warning.draftClear` | The stone saved but the checkpoint could not be cleared. | Inspect the draft store; your stone is still safe. |
| `warning.fireRead` | Fire logs could not be read. | Retain the log text you typed; try again once storage is readable. |
| `warning.fireSave` | Leaving a fire log failed. | Re-enter the message and retry. |
| `warning.fireLock` | The fire could not be locked. | Use HTTPS or localhost; wait for competing writers. |
| `backup.invalid` | Imported file is not a recognised writing backup format. | Produce a fresh backup from a working session and try again. |
| `backup.fileReadFailed` | Selected file could not be read. | Re-download the backup and try again. |
| `backup.unreadable` | Stored writing could not be read safely. | Existing writing was left unchanged; free storage or clear corruption. |
| `backup.lock` | This browser cannot lock writing safely. | Serve over HTTPS or localhost; one part was not restored. |
| `backup.restoreFailed` | Restoring a part failed. | Existing writing was left unchanged; inspect console details. |
| `backup.stoneConflict` | A stone with the same ID carries different words or metadata. | The pile was left unchanged; compare versions before merging. |
| `backup.draftConflict` | A different checkpoint is already here. | It was left unchanged; decide whether to preserve yours. |
| `backup.checkpointRestoredWithDraft` | Checkpoint restored while unfinished words remained in the box. | None required; your current draft is unchanged. |

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L260)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L260-L390)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L140-L195)

## Conclusion
Acta Diurna's failure model is deliberately conservative: invalid stored data is validated and left alone, saves that cannot acquire a lock refuse rather than risk another tab's work, write-screen drafts survive in-page navigation but not reload unless checked, failed language preference saves leave the visited choice active, and an existing destination folder is refused outright. Most recoverable symptoms can be diagnosed by matching the visible warning key in `#app-status` to the table above, confirming whether the problem is environmental (storage, locking, protocol, origin), structural (schema or version mismatch), or operational (stale destination, unchecked draft, wrong route fragment). The reliability tests reproduce the lock-queue, quota-failure, duplicate, corrupt-data, and draft-retention paths locally; actual browser checks remain necessary for rendering, focus, and native cross-tab events.

[No sources needed since this section summarises without analyzing specific files]