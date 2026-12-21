# Lock-Backed Update Path and Concurrency Contract

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/locale.js
- tests/reliability.test.mjs
- tests/stoneDrift.test.mjs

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

This document describes the write-through persistence contract used by Acta Diurna for its per-origin item collections: stones (private notes), scheduled activities (the planner bookings), draft checkpoints, and fire logs. Every collection write is funneled through a single helper, `updateStoredItems(key, validateItem, identity, update, options)`, which wraps each mutation inside an exclusive Web Lock scoped to the storage key.

The purpose of the lock is deterministic concurrency: when several tabs of the same origin edit the same collection simultaneously, there must be exactly one correct total order over the mutations and no tab can silently clobber another tab's work. Because local storage is synchronous and shared across all browsing contexts on the same origin, a naïve read-update-write sequence would race — two tabs reading the same baseline at the same time would both write back, and one result would be lost. The lock backs this up so that every mutation sees a consistent snapshot taken *after* it acquired the lock, not before.

A second consequence is graceful degradation. Not every browser offers `navigator.locks` (for example, some older browsers or third-party cookie modes disable it). When the lock API is absent, `updateStoredItems` rejects immediately with a sentinel error message. Callers convert that into user-facing warning strings such as `warning.stonesLock`, `warning.planLock`, `warning.fireLock`, or `warning.draftLock`. The important guarantee here is *no silent data loss*: if the lock cannot be acquired, nothing is written, and the UI tells the user explicitly that safety was unavailable. A final safeguard is "quiet pruning" for cooled fire logs, which suppresses the visible saving lock because pruning never changes the user-visible list once items have expired.

Preferences are deliberately outside this contract. They are written directly to storage without acquiring the lock, so they follow last-write-wins semantics. Only the item collections (stones, bookings, drafts, fire logs) use lock ordering.

In addition to the ordering guarantees, the stones path carries a small, intentionally read-only drift detector. Saved stones capture `text: landing.text` at keep time while their `sourceId` keeps the link back to the live landing. On render, the pile screen compares the stored stone text against the currently loaded landing wording; when the wording has drifted (the archive page was reworded after the keep, rather than renamed), the pile renders the original copy alongside a `class="stone-changed"` marker and the locale string `pile.changed`, while leaving `state.stonesWarning` null so the condition is classified as benign drift rather than a read failure. Landing renames remain the fatal path — but since the stone validity rule was relaxed, a missing matching landing no longer invalidates the whole pile; instead the orphaned stone stays in place and displays the `pile.gone` note under its text, while healthy stones continue to render normally. See the section "Stones drift detection and degraded source resolution" below and `tests/stoneDrift.test.mjs` for the three-test contract that pins this behaviour.

## Project Structure

Acta Diurna is a client-side application with a small runtime split across three source modules and a test harness:

| File | Role |
| --- | --- |
| [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js) | Application shell: state tree, storage helpers, event handlers, render logic. Contains `updateStoredItems`, `readStoredItems`, `normalizeWritingStone`, and all callers that mutate collections. |
| [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js) | Pure domain data for the training planner (activity catalog, weekly guidance helpers). |
| [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js) | Message catalogue translated into many languages; defines the `warning.*` keys documented here plus `pile.changed`. |
| [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs) | Headless Node test harness that replaces `localStorage`, `navigator.locks`, `crypto`, and DOM APIs with in-memory collaborators, then executes the exact same `app.js` code. |
| [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs) | Test suite asserting that a saved stone copy stays in agreement with the live landing until the landing is rewritten, that rewritten landings produce the `stone-changed` marker with the correctly localized message, and that drift does not set any warning flag. |

Storage key constants live at the top of `app.js`: `STONES_STORAGE_KEY` for private stones, `LOCALE_STORAGE_KEY` for the language preference, `DRAFT_STORAGE_KEY` for the writing checkpoint, `FIRE_STORAGE_KEY` for fire logs, `PLANS_STORAGE_KEY` for plans, and `ACTIVITIES_STORAGE_KEY` for saved activities. These identifiers double as the lock names passed as `key` to `updateStoredItems`.

```mermaid
graph TB
    subgraph "Application Shell (app.js)"
        App["App State<br/>state, appRoot, statusRegion"]
        Update["updateStoredItems()<br/>lock + read + update + write"]
        Read["readStoredItems()"]
        Validators["isValidStoredStone / isValidFireLog / isValidDraftCheckpoint"]
        Normalize["normalizeWritingStone()"]
    end

    subgraph "Browser Storage"
        LS[("localStorage")]
        Locks["Web Locks<br/>navigator.locks.request"]
    end

    subgraph "Callers"
        SaveStones["saveStones()"]
        RestoreStones["restoreWritingStones()"]
        PlanSave["plan save (bookings)"]
        DraftSave["saveDraftCheckpoint()"]
        FirePrune["pruneCooledFireLogs()"]
        FireSave["saveFireLog() / clearFireLogs()"]
    end

    SaveStones --> Update
    RestoreStones --> Update
    PlanSave --> Update
    DraftSave --> Update
    FirePrune --> Update
    FireSave --> Update
    Update --> Read
    Update --> Locks
    Update --> LS
    Update --> Validators
    Read --> LS
    Normalize --> App
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L203-L238)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L212)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L428-L430)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L142-L171)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1269-L1272)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L70)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L238)

## Core Components

### `readStoredItems(key, validateItem, identity)`

Pure reader function. It reads one `localStorage` entry, parses JSON, validates the envelope (`version === 1` and `items` is an array), asserts every element satisfies the caller-supplied `validateItem`, and asserts the `identity` field is unique across the array. If any check fails it throws with the fixed message `"Saved data has an unexpected format."`. On an empty/null value it returns `[]` rather than throwing. Callers catch this in their own `try/catch` blocks and translate it into `backup.unreadable` or `storage-read-unavailable`.

This is the only place raw JSON leaves storage, and every writer also re-validates through `readStoredItems` under the lock before persisting, which makes corruption self-healing: invalid items are dropped on the next refresh instead of propagated.

### `updateStoredItems(key, validateItem, identity, update, { quiet = false })`

This is the write-through contract. It takes five arguments:

| Parameter | Type | Meaning |
| --- | --- | --- |
| `key` | `string` | Storage key and lock name; ties the lock to a specific collection. |
| `validateItem` | `(item) => boolean` | Predicate applied during validation; must return true for well-formed items. |
| `identity` | `string` | Property name used as the item identifier; uniqueness is asserted across the array. |
| `update` | `(current) => Array` | Caller's idempotent transformation: receives the current valid array and must return the replacement array. |
| `options.quiet` | `boolean` | When true, skip the visible UI saving lock; used by pruning. |

It returns the promise from `navigator.locks.request(...)` once the callback completes.

#### Synchronous UI lock sequence (non-quiet path)

When `quiet` is falsy, four actions happen *before* anything async about the lock:

1. Set `state.saving = true`.
2. Set `appRoot.inert = true` so interactive elements become inert.
3. Set `aria-busy="true"` on `appRoot`.
4. Acquire the exclusive Web Lock via `navigator.locks.request(key, { mode: "exclusive" }, callback)`.

These are set unconditionally, even though the lock acquisition may reject. That is intentional: the `finally` block always clears them, so the UI cannot be left stuck in a locked-up state after a rejection such as `storage-lock-unavailable`.

#### Idempotent three-step cycle inside the lock callback

Once the lock is held, the callback performs exactly three steps:

1. **Read.** Call `readStoredItems(key, validateItem, identity)` and bind it to `current`. This throws `storage-read-unavailable` (wrapped via the `catch` inside the callback) if the stored envelope is malformed.
2. **Transform.** Call `update(current)` to derive the new array. The caller is responsible for making this function idempotent and pure — it must produce a stable reference when nothing changed.
3. **Write conditionally.** Compare `items !== current`. When `update` returns a different object, serialize `{ version: 1, items }` and call `window.localStorage.setItem(key, ...)`. When `update` returns the exact same reference, `setItem` is called *never*.

The reference equality shortcut matters: it lets callers express "nothing changed" efficiently and avoids spurious writes that could trigger unnecessary downstream side effects (rendering, `refreshVisibleState` invocations, or storage-event storms in tests).

#### Rejection paths

| Trigger | Message thrown | Propagation |
| --- | --- | --- |
| `navigator.locks` undefined | `storage-lock-unavailable` | Caught outside; re-thrown unless the lock had already been entered. |
| Lock acquired but `readStoredItems` threw | `storage-read-unavailable` | Returned from the callback promise chain; caught by the caller. |
| Any other error inside the callback | original error | Surface unchanged. |

Because `lockEntered` tracks whether the callback actually ran, the outer `catch` upgrades an early `storage-lock-unavailable` into the same sentinel for uniform handling — callers see one failure shape regardless of where it came from.

#### `finally` cleanup

Regardless of success or rejection, the `finally` block clears `state.saving`, resets `appRoot.inert` to `false`, and removes the `aria-busy` attribute. The comment in the source states the rule precisely: a quiet prune must not clear a flag an ordinary save still holds. The guard `if (!quiet)` protects against a background prune racing a foreground save and inadvertently unlocking the interface.

```mermaid
flowchart TD
    Start([Call updateStoredItems]) --> Quiet{"quiet ?"}
    Quiet -->|Yes| LockCheck
    Quiet -->|No| MarkBusy["state.saving = true<br/>appRoot.inert = true<br/>aria-busy = 'true'"]
    MarkBusy --> LockCheck{"navigator.locks exists?"}
    LockCheck -->|No| RejectLock["throw 'storage-lock-unavailable'"]
    LockCheck -->|Yes| Request["navigator.locks.request(key, {mode:'exclusive'}, callback)"]
    Request --> Entered["lockEntered = true"]
    Entered --> Read["current = readStoredItems(key, ...)<br/>throws storage-read-unavailable on bad envelope"]
    Read --> Transform["items = update(current)"]
    Transform --> Changed{"items !== current ?"}
    Changed -->|Yes| Persist["window.localStorage.setItem(key, '{version:1, items}')"]
    Changed -->|No| SkipPersist["skip setItem entirely"]
    Persist --> Return(["Return items"])
    SkipPersist --> Return
    RejectLock --> Cleanup{"!quiet ?"}
    Return --> Cleanup
    Cleanup -->|Yes| Unmark["state.saving = false<br/>appRoot.inert = false<br/>remove aria-busy"]
    Cleanup -->|No| End([Exit])
    Unmark --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L203-L238)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L238)

### `normalizeWritingStone({ id, kind, sourceId, text, createdAt })`

Minimal projection that returns a plain object containing exactly the five fields that survive import/export. It is used both when exporting a backup (`createBackup` maps `stones` through it) and when normalizing imported stones (`parseBackup` restores them). Keeping the projection separate from the persistence layer means the backup format can change independently of the in-memory object structure without leaking unrelated properties around.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L428-L430)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L442)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L475)

### Stones drift detection and degraded source resolution

When a landing is kept, `keep-landing` saves a stone whose `sourceId` points at the landing id and whose `text` is captured from `landing.text` at that moment. Neither of these fields is ever rewritten afterwards — the only other path that writes stones is creating a fresh `kind: "own"` stone. The retained `text` is therefore the provenance-bearing copy of the wording.

On the pile screen, `renderPileScreen` recomputes a `drifted` flag per stone:

- `stone.kind === "saved"` (it originated from a landing, not a freehand note),
- `source` resolves to the live landing matching `stone.sourceId`,
- `source.text !== stone.text`.

When drifted is true the template emits `<p class="stone-changed">${t("pile.changed")}</p>` next to the stone text. Nothing else changes: `state.stonesWarning` stays `null`, no warning banner appears, and the stored record is untouched. The classification matters — the developer intent here is that an archive rewrite is a *benign drift signal*, not a corrupt-data case. Contrast this with the restore path, where `mergeWritingStones` refuses to merge a stone whose `kind`, `sourceId`, `text`, or `createdAt` differs and raises `backup-stone-conflict`.

The validity rule itself now tolerates orphans: `isValidStoredStone` accepts a `saved` stone whenever `sourceId` is a non-empty string, regardless of whether any loading landing matches it. This replaced the earlier behaviour in which a single orphan caused `readStoredItems` to reject the whole envelope, failing `loadStones` and surfacing `warning.stonesRead`. Under the relaxed rule a missing landing is just a missing `source`; the stone survives in memory and renders with a `class="stone-gone"` paragraph carrying `pile.gone`. At the same time the attribution line no longer throws when `source.author` is absent — the expression short-circuits to the literal `"From Cairns"` label carried by `home.from`, so an orphan always shows a readable author line. Neither change touches the export path: `normalizeWritingStone` still projects only `id`, `kind`, `sourceId`, `text`, `createdAt`, and `createBackup` filters `sources` by the present `landings` set, so an orphan produces no backing source entry but its reference travels intact through the backup.

```mermaid
flowchart TD
    Kept["keep-landing sets text: landing.text beside sourceId: landing.id"] --> Stored["stone persisted under STONES_STORAGE_KEY"]
    Stored --> Validate["isValidStoredStone checks only id, text, createdAt<br/>and non-empty sourceId for saved stones"]
    Validate --> Render["renderPileScreen maps each stone"]
    Render --> Source["lookup landings by stone.sourceId"]
    Source --> Drift{"kind == saved AND<br/>source exists AND<br/>source.text !== stone.text ?"}
    Drift -->|No| Honest["emit stone-text only;<br/>state.stonesWarning = null"]
    Drift -->|Yes| Marker["emit class=\"stone-changed\"<br/>plus t('pile.changed')<br/>still state.stonesWarning = null"]
    Source --> Orphan{"source missing ?"}
    Orphan -->|Yes| Gone["emit stone text, class=\"stone-gone\"<br/>plus t('pile.gone'), author = home.from"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L666)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1031-L1047)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1269-L1272)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L666)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1031-L1047)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1269-L1272)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L428-L446)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L210-L263)

### Stones: read-only initial load, lock-backed save

Stones are loaded eagerly in the state tree construction via `loadStones()`, which calls `readStoredItems(STONES_STORAGE_KEY, isValidStoredStone, "id")` inside a `try/catch`. On failure the initializer sets `startupStonesWarning` to `"warning.stonesRead"` so the warning banner appears before the first render. `stonesReadable` starts as `true` and is flipped to `false` only inside `refreshStoredState` when a refresh read throws.

Saving stones goes through `saveStones()`, which awaits `updateStoredItems(STONES_STORAGE_KEY, isValidStoredStone, "id", update)`. The `update` callback prepends the new stone onto `current` and returns the combined array, so it always returns a distinct reference and always writes. On success it clears `state.stonesWarning`; on failure it maps `storage-lock-unavailable` to `"warning.stonesLock"` and any other error to `"warning.stonesSave"`.

A parallel path, `restoreWritingStones()`, uses the same helper with a `mergeWritingStones` combinator that rejects with `"backup-stone-conflict"` when a conflict is detected. Failures here map to `storage-lock-unavailable → "backup.lock"`, `storage-read-unavailable → "backup.unreadable"`, or `"backup.restoreFailed"`.

### Bookings (planner): lock-backed plan saves

The planner's collection keys are `PLANS_STORAGE_KEY` for plans and `ACTIVITIES_STORAGE_KEY` for saved activities. Initial loading follows the same pattern and falls back to an empty list on read errors while setting `startupStorageWarning` to `"warning.planRead"`. Saves go through `updateStoredItems` with `isValidPlan` and `"id"` as identity. Success sets `plansReadable = true` and clears `state.storageWarning`; failures map `storage-lock-unavailable` to `"warning.planLock"` and any other error to `"warning.planSave"`. Activity saves use `isValidSavedActivity` and `"id"`, mapping lock read failures to `activitiesReadable = false` and `warning.activitiesRead`, write failures to `warning.activitiesSave`, and lock absence to `warning.activitiesLock`.

### Draft checkpoint: lock-backed periodic and manual saves

Drafts are persisted with `isValidDraftCheckpoint` and identity `"id"`. The save path uses `sameDraftCheckpoint(left, right)` to decide whether the text plus saved-at timestamp changed; when unchanged, it returns the same reference and skips the write. This is the canonical illustration of the identity-based write-skipping rule: the draft is considered "not modified" when neither `text` nor `savedAt` differs. Failure mapping yields `storage-lock-unavailable → "warning.draftLock"`, `storage-read-unavailable → "warning.draftRead"`, otherwise `"warning.draftChanged"`.

### Fire logs: warm/cool window and quiet pruning

Fire logs are loaded with `loadFireLogs()`, which filters results through `isWarmFireLog(log)` using the constant `FIRE_WINDOW_DAYS = 7`. Warm entries form the visible list; cold ones remain in storage until pruned.

`pruneCooledFireLogs()` calls `updateStoredItems(FIRE_STORAGE_KEY, isValidFireLog, "id", ..., { quiet: true })`. Its `update` callback filters out cold logs but *returns the original array reference when no log was removed*, which means the pruning silently does nothing beyond a fresh read when everything is already warm. The `{ quiet: true }` option suppresses the saving lock, so users do not see the UI freeze during startup maintenance. Failure is logged and swallowed — no warning is raised, because pruning is internal hygiene.

`saveFireLog(text)` and `clearFireLogs()` both await `updateStoredItems`. Success sets `fireReadable = true` and clears `state.fireWarning`. Failure maps `storage-lock-unavailable` to `"warning.fireLock"` and any other error to `"warning.fireSave"`.

### Refresh path: `refreshStoredState` and storage-change reload

`refreshStoredState()` re-reads all three collections in sequence using `readStoredItems`, catching each independently. For each collection it flips the corresponding readability flag and either clears or sets the related warning banner key:

- Stones: clears `state.stonesWarning` when readable and clears `removingStoneId` if the removed stone no longer exists.
- Bookings: clears `state.storageWarning` when readable and only if the prior warning was `"warning.planRead"`, preventing unrelated warnings from being accidentally suppressed. Also detects removal conflicts.
- Fire logs: filters to warm logs only.

The storage-change reload is registered once at module load via `window.addEventListener("storage", ...)`. It only reacts to `event.storageArea === window.localStorage` and only when `event.key` is one of `[null, PLANS_STORAGE_KEY, STONES_STORAGE_KEY, FIRE_STORAGE_KEY]`. Matching events route to `refreshVisibleState()`.

`refreshVisibleState()` is a guarded updater. It bails early when `state.saving` is true (preventing a nested save from refreshing mid-flight) or when the document is not visible. It snapshots a serialized tuple of `state.stones`, `state.plans`, `state.savedActivities`, `state.stonesWarning`, `state.storageWarning`, `state.fireLogs`, `state.fireWarning`, calls `refreshStoredState()`, and re-snaps. Only when the tuple changed — or when the time context changed — does it re-render. This coalesces bursty `storage` events from multiple tabs so the UI is not needlessly redrawn. It also special-cases the `write` screen to update only the warning banner and submit button rather than a full re-render.

```mermaid
flowchart TD
    StorageEvent(["'storage' event"]) --> Allowed{"localStorage and key in [PLANS_STORAGE_KEY, STONES_STORAGE_KEY, FIRE_STORAGE_KEY]?"}
    Allowed -->|No| Ignore([Ignore])
    Allowed -->|Yes| Visible["refreshVisibleState()"]
    Visible --> Saved{"state.saving ? or !document.visibilityState ?"}
    Saved -->|Yes| Ignore
    Saved -->|No| Snapshot["serialize previous state tuple"]
    Snapshot --> Refresh["refreshStoredState()"]
    Refresh --> Resnapshot["serialize current state tuple"]
    Resnapshot --> Changed{"tuple changed or time context changed?"}
    Changed -->|No| Ignore
    Changed -->|Yes| WriteScreen{"screen === 'write' ?"}
    WriteScreen -->|Yes| PatchBanner["Update stones warning banner and submit button"]
    WriteScreen -->|No| FullRender["render() and preserve focus"]
    PatchBanner --> End([End])
    FullRender --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L669-L739)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2023-L2029)

### Preferences: last-write-wins exception

User preferences are loaded and written directly without calling `updateStoredItems`. Because they bypass the lock, concurrent edits simply resolve in JavaScript execution order — the later assignment wins, with no ordering guarantee. This trade-off is explicit in the code comments and reflects the fact that preferences are trivially commutative small values rather than growing lists. The locale preference specifically, `changeLocale()`, guards against double submission with a `state.saving || ...` early return and stores the value directly via `window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)`.

### Concurrency guarantees, carefully stated

Three guarantees are provided by the lock design, and two limitations must be understood equally clearly.

Guarantees:

1. **Serialization within an origin and browsing-context group.** `navigator.locks.request` with `mode: "exclusive"` returns a Promise that does not settle until the previous holder for the same `key` has settled. Within a single page that means sequential callbacks. Across tabs sharing the origin, the browser groups the contexts together, so Tab A and Tab B contend for the same lock token.
2. **Snapshot freshness per hold.** The read happens *inside* the lock callback, not before it. Therefore a stale open tab cannot build its new array on an outdated baseline — it will read whatever the previous lock-holder wrote. Overwrites between tabs holding the same lock are prevented.
3. **Forced reconciliation of stale tabs.** After any write, other tabs observe the change through the `storage` event handler, which routes into `refreshStoredState()` and re-reads each collection key. A tab that was frozen behind a long-running lock will wake up and replay its pending `update` against the freshest base.

Limitations:

1. **Only one exclusive hold at a time per key.** Two concurrent requests for the same `key` queue; others for different keys proceed concurrently. The planner and the stones are therefore mutually safe, but planning and stones can run in parallel because they use different keys.
2. **Failure is surfaced, not retried.** There is no retry loop. `updateStoredItems` rejects and callers translate that into a warning string. Data in flight is preserved in memory and shown to the user rather than being discarded.
3. **Quiet pruning may not write.** When `quiet` is true and no item changed, `setItem` is skipped entirely. Pruning is idempotent with respect to the visible list because cold items are filtered at read time anyway.
4. **Preferences ignore the lock.** Direct writes follow last-write-wins and carry no collision protection.

### Observable side effects table

| Side effect | Set by | Cleared by | Meaning |
| --- | --- | --- | --- |
| `state.saving` | `updateStoredItems` (non-quiet) | `finally` of `updateStoredItems` | Global busy indicator; also gates `refreshVisibleState`. |
| `appRoot.inert` | `updateStoredItems` (non-quiet) | `finally` of `updateStoredItems` | Disables all controls during a write. |
| `aria-busy` | `updateStoredItems` (non-quiet) | `finally` of `updateStoredItems` | Accessibility busy state. |
| `state.stonesWarning` | `loadStones`, `saveStones`, `restoreWritingStones`, `refreshStoredState` | Successful save or successful refresh | Warning banner on the Pile screen; remains `null` for benign drift markers. |
| `state.storageWarning` | Planner save/read, `refreshStoredState` | Successful planner save or successful refresh | Banner for booking storage issues. |
| `state.fireWarning` | `saveFireLog`, `clearFireLog`, `refreshStoredState` | Successful fire operation or successful refresh | Banner on the Fire screen. |
| `stavesReadable` | Planner save/read, `refreshStoredState` | Planner read failure | Determines whether the planner shows available slots. |
| `fireReadable` | Fire operations, `refreshStoredState` | Fire read failure | Disables the fire save button. |
| `draftReadable` | Draft save path | Successful draft save | Enables the draft-checkpoint button. |

### Two-tab scenario: Tab A and Tab B edit stones concurrently

Consider two tabs open at the same origin, both rendering the pile. Each tab holds a `saveStones()` promise whose `update` closure captures the tab-local `current` array.

```mermaid
sequenceDiagram
    participant TA as "Tab A"
    participant TBL as "Web Locks"
    participant LB as "Local Storage"
    participant TB as "Tab B"
    participant RS as "refreshStoredState"

    TB->>TBL: locks.request("acta-diurna.stones.v1", exclusive, callback_B)
    Note over TB: waiting for lock
    TA->>TBL: locks.request("acta-diurna.stones.v1", exclusive, callback_A)
    TBL-->>TA: granted
    TA->>LB: getItem("acta-diurna.stones.v1")
    LB-->>TA: baseline ["stone_1"]
    TA->>TA: update(["new_stone_A"], ["stone_1"]) → ["new_stone_A", "stone_1"]
    TA->>LB: setItem("acta-diurna.stones.v1", {version:1, items: ["new_stone_A","stone_1"]})
    TA-->>TBL: return
    TBL->>TB: granted
    TB->>LB: getItem("acta-diurna.stones.v1")
    LB-->>TB: baseline ["new_stone_A", "stone_1"]
    TB->>TB: update(["new_stone_B"], ["new_stone_A","stone_1"]) → ["new_stone_B","new_stone_A","stone_1"]
    TB->>LB: setItem("acta-diurna.stones.v1", ...)
    TB-->>TBL: return
    LB-->>RS: storage event fires
    RS->>LB: read all collection keys
    RS->>RS: compare snapshot tuple, re-render if changed
```

Ordering is strict: whichever tab acquires the lock first finishes fully before the second tab's callback runs. Because both reads occur inside their respective lock callbacks, neither builds on an outdated baseline. The resulting array contains both new stones, and the order matches the lock-acquisition order. Stale tabs reconcile automatically via `refreshStoredState` whenever any storage key changes, so a tab frozen behind the lock sees the latest array on its next refresh tick.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1031-L1047)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1269-L1272)

## Dependency Analysis

```mermaid
graph LR
    AppJS["app.js"] --> LocksAPI["navigator.locks"]
    AppJS --> LocalStorage["window.localStorage"]
    AppJS --> CryptoAPI["crypto.randomUUID"]
    AppJS --> LocaleJS["locale.js messages"]
    AppJS --> DomainJS["domain.js helpers"]
    Reliability["reliability.test.mjs"] --> AppJS
    Reliability --> MockLS["in-memory values Map"]
    Reliability --> MockLocks["queueing navigator.locks.request"]
    Reliability --> MockCrypto["test crypto.randomUUID"]
    StoneDrift["stoneDrift.test.mjs"] --> AppJS
    StoneDrift --> MockLocals["openBrowser + openTab globals"]
    StoneDrift --> MARKER["MARKER = class='stone-changed'"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L238)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2023-L2029)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L22-L60)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L20-L50)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L70)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L80)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L60)

## Performance Considerations

The most important performance characteristic is *conditional persistence*. Because `updateStoredItems` compares the returned array with the received `current` by reference, an `update` that returns the original array causes zero storage I/O. This keeps frequent but-no-op operations — draft saves where nothing changed, and pruning where all logs are still warm — effectively free of disk writes and storage-event broadcasts.

`refreshVisibleState` further reduces re-renders by comparing a serialized snapshot of derived fields against the previous snapshot. Only when content or warning state genuinely changed does it invoke the renderer, and it additionally short-circuits when the time context has not changed. The interval-backed refresh runs every 30 seconds, plus explicit triggers on `focus`, `pageshow`, and `visibilitychange`, ensuring a stale tab reconciles promptly without polling continuously.

The exclusive lock serializes writes at the JavaScript level and at the storage-event level. In practice this adds negligible latency for a small in-memory array plus a single `JSON.stringify` call, but it prevents the much more expensive pathological case of competing `setItem` calls resolving nondeterministically, which would otherwise require a full re-layout cascade on the slower tab.

Pruning is the clearest optimization example: it runs with `{ quiet: true }` so the global saving flag is never toggled, and it only persists when the warmed list differs from the stored list. The warm/cool window (`FIRE_WINDOW_DAYS = 7`) bounds how often pruning actually needs to discard items.

The drift detector adds only one extra per-stone string comparison against the live landing during pile rendering, and no persistence overhead at all — the comparison is computed purely from objects already in hand, and `state.stonesWarning` is deliberately not touched for the drifted case. Source-resolution fall-back to the literal `home.from` label adds a branch but no storage access.

## Troubleshooting Guide

| Symptom | Likely cause | Where to look | Resolution |
| --- | --- | --- | --- |
| Save buttons stay disabled indefinitely | `state.saving` remained true | `updateStoredItems` `finally` block | Check that the lock callback is settling; a rejected lock should still clear the flag. |
| `warning.stonesLock`, `warning.planLock`, `warning.fireLock`, `warning.draftLock` appear | `navigator.locks` is unavailable or the lock request did not resolve | `updateStoredItems` lock check and each caller's `catch` | No data loss occurred; the UI warns explicitly. Retrying the operation will attempt again. |
| `warning.stonesRefresh`, `warning.planRead`, `warning.fireRead` | `readStoredItems` threw due to a malformed envelope | `readStoredItems` validation and the surrounding `try/catch` | Invalid items are dropped; the next successful write heals the file. |
| Planner shows unavailable slots unexpectedly | `bookingsReadable` flipped to false | `refreshStoredState` planner branch | Once storage becomes readable again, the flag and warning reset. |
| Fire save button disabled | `fireReadable` is false | `loadFireLogs` and `refreshStoredState` | Recovered automatically on next refresh cycle. |
| Backup restore reports conflict | Duplicate stone id or mismatched metadata | `mergeWritingStones` and `restoreWritingStones` | Conflicts are rejected safely; no partial restore is committed. |
| Draft checkpoint lost on close | Draft did not change recently enough to be saved | Draft save path using `sameDraftCheckpoint` | The in-memory draft survives until saved; copy manually if `warning.draftLock` appears. |
| Pile shows `class="stone-changed"` marker | Saved stone text differs from the live landing wording | `renderPileScreen` drifted computation | Benign archival drift; the stored copy is retained unchanged. No warning flag is set. |
| Pile shows `class="stone-gone"` under a stone | `sourceId` does not match any loaded landing | `renderPileScreen` source lookup | Expected for deleted archive pages; the author line falls back to `home.from` ("From Cairns"). The stone is still readable and exportable. |
| Backup throws for a stone whose landing vanished | Old validation rejecting missing `sourceId` | `isValidStoredStone` | Fixed — the rule now requires only a non-empty `sourceId`, so the whole pile is not rejected. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L238)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L640-L676)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L666)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1031-L1047)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1269-L1272)

## Conclusion

`updateStoredItems` is the single coordination point that turns a plain `localStorage` append into a deterministic, per-origin, per-collection serializable write. It achieves this by combining four mechanisms:

1. An exclusive Web Lock scoped to the storage key, so concurrent mutations are ordered.
2. A read-inside-the-lock callback, so every write is based on the freshest persisted array.
3. Reference-equality comparison of `update(current)` to skip unchanged writes entirely.
4. A `finally` block that guarantees clearing the synchronous UI flags even on rejection.

Together these deliver three concrete properties: deterministic interleaving of multi-tab edits, automatic reconciliation of stale tabs through the `storage` event path, and fail-open behaviour when the lock API is absent — surfaced as `warning.stonesLock`, `warning.planLock`, `warning.fireLock`, or `warning.draftLock` with no silent overwrite. The one deliberate exception is preferences, which are written directly and follow last-write-wins, reflecting their trivially commutative nature. Pruning is handled separately with `{ quiet: true }` so maintenance never interferes with user-visible saving.

The stones path extends the contract with a zero-cost drift signal: saved stones retain the wording that was copied at keep time, and the pile screen flags benign divergence between that stored copy and the live landing as a `stone-changed` marker plus `pile.changed` message, without touching `state.stonesWarning`. Renaming of a landing remains the destructive branch and continues to surface through the existing validity and restore-conflict checks. The recent loosening of `isValidStoredStone` complements this: a saved stone is now valid solely on the presence of a non-empty `sourceId`, so an archive page deletion degrades gracefully into a per-stone `pile.gone` note and a fallback `home.from` ("From Cairns") author line instead of failing the whole pile read, closing the keep button only when the underlying store was unreadable, and restoring backup-export for previously orphaned stones.

## Appendices

### Test contract under `tests/reliability.test.mjs`

The test harness is what makes the contract verifiable. It constructs an in-memory environment and executes the real `app.js` module in a fresh VM context, so the assertions below describe the exact runtime behaviour rather than a mock variant.

Key collaborators:

| Collaborator | Real implementation | Test replacement |
| --- | --- | --- |
| `window.localStorage` | Browser native | `browser.values` `Map` with `getItem`/`setItem`. |
| `navigator.locks.request` | Browser native Web Locks | `browser.locks.request`, which queues callbacks by key and chains them sequentially. |
| `crypto.randomUUID` | Browser native | Returns `test-${tabId}-${nextId}`. |
| `document.querySelector("#app")` | Real DOM node | Synthetic `Element` instance. |
| `Date` / `Date.now` | Native | Instrumented class exposing a controllable `now` clock. |

Two aspects are especially revealing:

- **`browser.values`** is the ground truth of the stored envelope. The helper `saved(browser, key)` reads it back and extracts `items`, which allows tests to assert the precise array produced by a save rather than just the presence of a warning.
- **`browser.writes` capture** records every `setItem` call with its `key` and `value`. Tests can therefore confirm both *how many* writes happened and *what* was written — including the crucial observation that an `update` returning the same reference produces no entry at all.
- **`failWrites` quota fault injection** makes `browser.localStorage.setItem` throw immediately after recording the write. This exercises the `catch` branches around `updateStoredItems` in every caller, proving that quota failures surface as warnings (e.g. `warning.fireSave`, `warning.draftSave`) rather than swallowing the error or corrupting state.
- **`browser.locks.request` queueing** simulates a real lock manager without the asynchronous quirks of the real API. Chaining promises per key ensures the test observes exact serialization order, which is necessary to verify that the later tab's `update` runs against the earlier tab's persisted result.

Tests referenced throughout this document include assertions that `state.stonesWarning` is populated under lock failure conditions, that unreadable booking storage is not presented as an empty list and recovers without writing, that unreadable storage refresh hides stale removal controls until recovery, and that the full warning vocabulary (`warning.draftRead`, `warning.draftSave`, `warning.draftLock`, `warning.draftChanged`, `warning.draftClear`) is exercised. The backup path is similarly verified, asserting that an unreadable write prevents an incomplete backup without touching stored data and that the warning resolves to the expected key depending on whether the fault originates from read, lock, or write.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L120)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L340-L380)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L620-L804)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1380-L1390)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1600-L1620)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1860-L1870)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1950-L1965)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2060-L2075)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2135-L2145)

### Drift and gone-source contracts under `tests/stoneDrift.test.mjs`

The drift suite is organised as an in-memory browser fixture plus a two-tab-style setup, and it pins three things:

- **Agreement at keep time.** `seedStone` writes a stone whose `text` equals the landing's `ORIGINAL` value; opening a tab, finding the `size` landing, and rendering the pile confirms the stone is present, its text matches, the pile includes the stone text, and the `stone-changed` marker is absent.
- **Disagreement after rewrite.** The same seeded stone is rendered after `landing.text` is reassigned to `REWRITTEN`. The assertions require that the old text is still shown (the copy is never silently rewritten), that the attribution line still resolves to the live landing title, that the `stone-changed` marker and the localized `pile.changed` string are both present, and crucially that `state.stonesWarning`, `state.backupWarning`, and `state.backupNotice` are all `null` — drift is not a read failure. The stored copy is also confirmed to remain at `ORIGINAL`.
- **Marker follows the interface language.** With `LOCALE_STORAGE_KEY` set to `sv` before the tab opens, the marker text is drawn from `tab.messages.sv["pile.changed"]` and the English variant must not be present, verifying that the marker is translated at render rather than hard-coded.
- **Orphan resilience.** A stone whose `sourceId` refers to a non-existent landing still loads, still renders its own words, and still shows `class="stone-gone"` with the localized `pile.gone` note rather than the drift marker. `isValidStoredStone` now accepts it, so `loadStones` no longer fails the whole read. The subsequent round-trip through `createBackup` and `parseBackup` succeeds, preserving the exact `sourceId` without adding any extra fields.

The fixture mirrors the production runtime closely enough to exercise the real code path: `openBrowser()` returns an in-memory `values` map acting as localStorage, `openTab()` builds `window`, `document`, a synthetic `Element` subclass, a `navigator.locks` shim that resolves callbacks synchronously, a controllable `Date` clock, and a `crypto.randomUUID` that returns probe IDs. The source is assembled by concatenating the non-export portions of `locale.js`, `domain.js`, and `weekly-summary.js` with the `import` lines stripped from `app.js`, then evaluating it through `runInNewContext`. Because the test injects a no-op `navigator.locks.request`, the actual lock is not part of this contract — it verifies the *render-time* comparison and messaging behaviour around `updateStoredItems`'s output.

**Related Trails**

*(Section Sources)*

- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L1-L20)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L22-L100)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L110-L160)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L160-L210)
- [Kept-stone drift suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/stoneDrift.test.mjs#L210-L263)