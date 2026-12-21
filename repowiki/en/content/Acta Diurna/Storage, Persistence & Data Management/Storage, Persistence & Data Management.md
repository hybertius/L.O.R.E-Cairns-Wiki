# Storage, Persistence & Data Management

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/domain.js
- tests/reliability.test.mjs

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
This document is a complete reference for every persisted artefact in Acta Diurna that lives in the browser's `localStorage`. It describes:

- Which `localStorage` key stores which data.
- The envelope format `{ version: 1, items: [...] }` shared by collection-style storage.
- The validation performed by `readStoredItems` (version gate, array guard, per-item validator, and unique-identity invariant).
- The consequences of an invalid stored collection (it is left untouched rather than corrupted or silently truncated).
- The lock-backed update path implemented by `updateStoredItems` (Web Lock acquisition, busy inert subtree under `aria-busy`, `setItem`, storage-quota error handling, and startup warning flags).
- The concurrent-tab contract (same-origin locks prevent overwrites, missing `navigator.locks` degrades to a warning, stale tabs refresh on storage-change events, last-write-wins for preferences).
- The two export/restore flows: plaintext copy inside My pile, and the versioned UTF-8 JSON produced by `createWritingBackup` and consumed by `parseWritingBackup` under the `acta-diurna-writing` type v1 header, including stones with original IDs and dates, source-reference metadata, and the explicitly kept checkpoint.
- Troubleshooting guidance for quota errors, disabled script mode, cross-origin storage differences, and the fact that a backup is recoverable but a plaintext copy is not.

## Project Structure
Persistence logic is concentrated in `app.js`, with shared scheduling domain helpers referenced through `domain.js` and correctness exercised in `reliability.test.mjs`. The table below maps the surviving responsibilities to files.

```mermaid
graph TB
    subgraph "src/scripts"
        app["app.js<br/>local-storage persistence"]
        domain["domain.js<br/>activity definitions, date helpers"]
        locale["locale.js<br/>interface language map"]
        weekly["weekly-summary.js<br/>weekly planner stats"]
    end

    subgraph "Browser API surface"
        ls["window.localStorage"]
        nl["navigator.locks"]
        storeEv["window 'storage' event"]
        bf["window beforeunload"]
    end

    subgraph "tests"
        rel["reliability.test.mjs<br/>concurrency, quota, malformed data"]
    end

    app --> domain
    app --> locale
    app --> weekly
    app --> ls
    app --> nl
    app --> storeEv
    app --> bf
    rel --> app
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L130-L190)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L20)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L20)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L30)

## Core Components
Acta Diurna persists seven distinct concerns. Five are collections wrapped as `{ version: 1, items: [...] }`, one is a plain object envelope for user preferences, and one is the interface locale preference. Each collection has its own identity used for uniqueness validation.

| Key constant | `localStorage` key | Envelope / Shape | Item identity field | Primary reader |
| --- | --- | --- | --- | --- |
| `STORAGE_KEY` | `training-planner.scheduled-activities.v1` | `{ version: 1, items: [...] }` | `slotId` | `loadScheduledActivities` / `refreshStoredState` |
| `PREFERENCES_STORAGE_KEY` | `training-planner.user-preferences.v1` | `{ version: 1, location?, equipment? }` | N/A (single object) | `loadUserPreferences` / `saveUserPreferences` |
| `STONES_STORAGE_KEY` | `acta-diurna.stones.v1` | `{ version: 1, items: [...] }` | `id` | `loadStones` / `refreshStoredState` |
| `LOCALE_STORAGE_KEY` | `acta-diurna.locale.v1` | A single locale string | N/A | `loadLocale` / `changeLocale` |
| `DRAFT_STORAGE_KEY` | `acta-diurna.draft.v1` | `{ version: 1, items: [...] }` | `id` | `loadDraftCheckpoint` / `clearDraftCheckpoint` |
| `FIRE_STORAGE_KEY` | `acta-diurna.fire.v1` | `{ version: 1, items: [...] }` | `id` | `loadFireLogs` / `refreshStoredState` |

The first four columns describe the *contract* between the persisted value and the runtime; the last column identifies the entry point that performs the read. All five collections are guarded by `readStoredItems`.

### Envelope format common to collections
Every collection collection is written as `JSON.stringify({ version: 1, items })`. Only one item is retained per collection identity — the draft uses `id === "draft"`, the fire log list uses a `crypto.randomUUID()` identifier per log entry, and scheduled activities use `slotId` as the identity.

### Per-collection validators
Each collection supplies a validate function passed through `readStoredItems`:

| Collection | Validator | Meaning |
| --- | --- | --- |
| Scheduled activities (`STORAGE_KEY`) | `isValidStoredActivity` | Rejects non-object entries; requires a valid `YYYY-MM-DD` date, a valid `HH:MM` time, and `slotId === date|time`; also rejects unknown activity IDs. |
| Stones (`STONES_STORAGE_KEY`) | `isValidStoredStone` | Requires non-empty text up to 4000 characters, a valid ISO timestamp, and kind/sourceId pairs where `kind === "own"` must have null `sourceId` and `kind === "saved"` must reference a known landing. |
| Draft (`DRAFT_STORAGE_KEY`) | `isValidDraftCheckpoint` | Requires exactly one checkpoint `id === "draft"`, a string body of 1..4000 characters, and a parsable ISO saved-at timestamp. |
| Fire logs (`FIRE_STORAGE_KEY`) | `isValidFireLog` | Requires non-empty ID and non-empty body up to 4000 characters plus a valid timestamp. |
| Preferences (`PREFERENCES_STORAGE_KEY`) | `isValidStoredPreferences` | Requires `version === 1`, optional `location` against `locationLabels`, and optional `equipment` array of values within `equipmentLabels` with no duplicates. |

### Uniqueness invariant enforced by `readStoredItems`
`readStoredItems` rejects the whole collection if any item fails validation **or** if duplicate identities exist. Duplicates are detected by comparing `new Set(items.map(item => item[identity])).size` against `items.length`. This means a corrupt collection containing two drafts, or two bookings sharing a `slotId`, cannot be partially applied — it is discarded entirely.

```mermaid
flowchart TD
    Start(["readStoredItems(key, validateItem, identity)"]) --> Get["localStorage.getItem(key)"]
    Get --> NullCheck{"raw is null?"}
    NullCheck -->|Yes| ReturnEmpty["Return []"]
    NullCheck -->|No| Parse["JSON.parse(raw)"]
    Parse --> Version{"saved.version === 1?"}
    Version -->|No| ThrowErr["Throw 'Saved data has an unexpected format.'"]
    Version -->|Yes| IsArray{"Array.isArray(saved.items)?"}
    IsArray -->|No| ThrowErr
    IsArray -->|Yes| ValidateAll{"every(validateItem)?"}
    ValidateAll -->|No| ThrowErr
    ValidateAll -->|Yes| Unique{"Set size == items.length?"}
    Unique -->|No| ThrowErr
    Unique -->|Yes| ReturnItems["Return saved.items"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L130-L141)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L130-L190)

## Architecture Overview
The persistence architecture separates three layers:

1. **Collection readers** — `readStoredItems` plus per-collection validators — always fail loudly on corruption. The caller translates the thrown error into a startup warning flag instead of mutating state.
2. **Update orchestrator** — `updateStoredItems` — serializes all mutations per key using `navigator.locks.request(key, { mode: "exclusive" }, ...)`. Inside the callback it reads, transforms, and conditionally writes once.
3. **Event consumers** — `window.storage`, `focus`, `pageshow`, `visibilitychange`, and a 30-second interval — call `refreshVisibleState()`, which re-reads the affected collections without writing.

```mermaid
sequenceDiagram
    participant UI as "UI action"
    participant Upd as "updateStoredItems"
    participant Lck as "navigator.locks"
    participant LS as "localStorage"
    participant TabB as "Other tab"

    UI->>Upd: key, validateItem, identity, update, {quiet}
    alt quiet === false
        Upd->>Upd: set saving=true, appRoot.inert, aria-busy
    end
    Upd->>Lck: request(key, exclusive)
    Lck-->>Upd: callback invoked (lock held)
    Upd->>LS: getItem(key) via readStoredItems
    LS-->>Upd: items or exception
    Upd->>Upd: items = update(current)
    alt items !== current
        Upd->>LS: setItem(key, "{ version: 1, items }")
    end
    Upd-->>UI: returned items
    Upd->>Upd: clear saving/inert/aria-busy (finally)

    Note over TabB: Same origin + same key<br/>write blocked until lock released
    TabB->>LS: changes visible later
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L142-L186)

## Detailed Component Analysis

### Scheduled Activities — `STORAGE_KEY`
Key: `training-planner.scheduled-activities.v1`. Items carry `date`, `time`, `slotId`, and `activityId`. Validity is asserted by `isValidStoredActivity`, which validates the date against `domain.localDateKey`, the time against a `HH:MM` pattern, and the slot identity against the activity registry.

Readers:
- `loadScheduledActivities` — catches exceptions and sets `startupStorageWarning = "warning.planRead"` while returning `[]`.
- `refreshStoredState` — catches exceptions and leaves the previous state intact, setting `bookingsReadable = false` and `state.storageWarning = "warning.planRead"`.

Writer:
- `saveScheduledActivities(update)` — wraps the update in `updateStoredItems`. On failure it maps `"slot-unavailable"`, `"plan-changed"`, `"booking-changed"`, `"storage-lock-unavailable"`, and the default to corresponding warning keys such as `warning.slotUnavailable`, `warning.planChanged`, `warning.bookingChanged`, and `warning.planLock`.

Concurrent contracts exercised in tests:
- Different bookings survive concurrent saves and reload across already-open tabs.
- Returning to a stale open tab invalidates an expired selection and corrects its route.
- Reset refuses to erase an unseen concurrent booking; changed-activity removal preserves fresh storage.
- Invalid dates, times, and duplicate slots remain untouched.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L537-L615)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L680-L696)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L257-L314)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L410-L456)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L456-L480)

### User Preferences — `PREFERENCES_STORAGE_KEY`
Key: `training-planner.user-preferences.v1`. This is not a collection: it stores a single object shaped like `{ version, location?, equipment? }`, validated by `isValidStoredPreferences`. Location may be `null` or a key of `domain.locationLabels`; equipment may be `null` or a deduplicated array whose members belong to `domain.equipmentLabels`.

Load behaviour is self-contained and does not use `readStoredItems`:
- `loadUserPreferences` returns `{ location: null, equipment: null }` when nothing is stored.
- A parsed value that fails validation throws `"Saved user preferences have an unexpected format."`, caught at startup and mapped to `startupPreferencesWarning = "warning.preferencesRead"`.
- `saveUserPreferences` writes `{ version: 1, ...preferences }` directly and maps failures to `state.preferencesWarning = "warning.preferencesSave"`.

Because preferences bypass `updateStoredItems` (and therefore the Web Lock), they follow last-write-wins across tabs. The `storage` listener does not react to this key either, so other tabs do not automatically resync — they pick up the new value on next interaction or navigation.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L537-L615)

### Private Stones — `STONES_STORAGE_KEY`
Key: `acta-diurna.stones.v1`. Each stone carries `id`, `kind`, `sourceId`, `text`, and `createdAt`. Validation is strict: body length between 1 and 4000, parseable created-at timestamp, and an allowed `(kind, sourceId)` pairing — `own` stones must have null `sourceId`, `saved` stones must match a known landing.

Readers:
- `loadStones` — catches exceptions, sets `stonesReadable = false` and `startupStonesWarning = "warning.stonesRead"`, and returns `[]`.
- `refreshStoredState` — re-reads on storage change, visibility change, focus, pageshow, and every 30 seconds.

Writers:
- `saveStones(update)` — the single entry point used when adding, removing, or merging stones. On error it sets `state.stonesWarning` to either `warning.stonesLock` or `warning.stonesSave`.
- Export inside My pile (`export-stones`) — builds plaintext lines formatted as the stone body, followed by source attribution (author, title, link) or `export.ownWords`, and `export.saved` with `stone.createdAt`, joined by `\n---\n`. The filename is `acta-diurna-${locale}-${localDateKey(new Date())}.txt` with MIME type `text/plain;charset=utf-8`.

Note the asymmetry documented in the objective: this flow is a **plaintext copy**, not a recovery-format backup. There is no way to distinguish stones authored by the user from stones copied from another collection purely from the exported content.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L380-L435)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L665-L676)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1712-L1726)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L216-L230)

### Interface Language — `LOCALE_STORAGE_KEY`
Key: `acta-diurna.locale.v1`. Stores a single string, validated by membership in `locales`.

- `loadLocale` falls back to `"en"` when the stored value is absent or unknown, and on exception records `startupLocaleWarning = "locale.readWarning"`.
- `changeLocale` validates the target against `locales` again, persists it, clears `state.localeWarning`, and updates the status region to `locale.changed` or `locale.saveWarning`.

This key is excluded from the `storage` listener's `event.key` allowlist; language changes propagate only through a full re-render triggered by the action handler.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L20-L60)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L95-L129)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L505-L582)

### Checkpointed Draft — `DRAFT_STORAGE_KEY`
Key: `acta-diurna.draft.v1`. Exactly one checkpoint survives, identified by `id === "draft"`. Validation is stricter than ordinary stone validation: it additionally requires `typeof checkpoint.savedAt === "string"` and `Number.isFinite(Date.parse(checkpoint.savedAt))`.

Lifecycle functions:
- `loadDraftCheckpoint` — reads `[0] ?? null` and records `startupDraftWarning = "warning.draftRead"` with `draftReadable = false` on failure.
- `isValidDraftCheckpoint` — enforces the shape described above.
- `sameDraftCheckpoint(left, right)` — compares `text` and `savedAt`; used to detect whether the checkpoint was replaced elsewhere.
- `clearDraftCheckpoint(checkpoint)` — used after publishing a note so that newly typed words become uncheckpointed again.

The draft is deliberately *not* autosaved. Typing, navigating, history pushes, `popstate`, `focus`, `storage` events, and every render leave `browser.writes` unchanged unless the user explicitly clicks keep-draft. The `beforeunload` handler blocks leaving only when `state.saving || hasUncheckpointedDraft()`, so an unsaved draft warns on page close even though it never wrote anything yet.

Concurrency constraints:
- Two already-open tabs race the first checkpoint: only one write succeeds, the loser receives `warning.draftChanged` while retaining its own `state.draft` contents.
- A stale checkpoint write compares both original text and `savedAt`; changing either is considered a conflict.
- Malformed checkpoint collections leave the raw value completely untouched, show `warning.draftRead`, and keep the tab usable for ordinary notes.
- A checkpoint that becomes malformed mid-session is reread and never overwritten.

Quota behavior:
- When `localStorage.setItem` throws (for example `"Storage quota exceeded"`), `updateStoredItems` propagates the error upwards. The caller retains `state.draftWarning`, keeps the existing checkpoint in memory, and marks the draft as still needing saving, which keeps `beforeunload` protection active. Repeating the action once storage recovers completes the save.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L186-L245)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L197-L245)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1248-L1420)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1420-L1520)

### Fire Logs — `FIRE_STORAGE_KEY`
Key: `acta-diurna.fire.v1`. Items carry `id`, `text`, and `createdAt`. `isValidFireLog` enforces non-empty id/body and a parseable timestamp.

- `isWarmFireLog(log, now)` filters out logs older than `FIRE_WINDOW_DAYS` days (default 7); cold logs are never shown but remain in storage until pruned.
- `loadFireLogs` applies the warm filter before storing into `state.fireLogs`.
- `pruneCooledFireLogs` runs once during bootstrap with `{ quiet: true }`, meaning it holds the save flag only for the duration of its lock callback and does not block page interactivity.
- `saveFireLog(text)` prepends the new log under the lock and maps `"storage-lock-unavailable"` to `warning.fireLock`.
- `clearFireLogs` replaces the entire collection with an empty array under the lock.

Cold-log pruning does not participate in the `storage` listener's refresh; it is a background housekeeping step.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L435-L520)

### Read/Write Invariants Across Collections

| Aspect | Behaviour |
| --- | --- |
| Missing key | `getItem` returns `null`; `readStoredItems` returns `[]`. No warning flag is raised. |
| Non-JSON value | `JSON.parse` throws; caught by the caller into a read warning (or early bail-out for `updateStoredItems`). |
| Wrong `version` | Thrown immediately. Collection is left untouched. |
| Missing or non-array `items` | Thrown immediately. |
| Failing per-item validator | Thrown immediately; no partial application. |
| Duplicate identity | Thrown immediately. |
| Write rejected by `setItem` | Error bubbles out of the lock callback; catch block rethrows `"storage-lock-unavailable"` when the lock was never acquired, otherwise propagates the original error. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L130-L190)

## Dependency Analysis
`app.js` depends on `domain.js` for date and activity resolution, on `locale.js` for translation, and on `weekly-summary.js` for planner stats. From a persistence standpoint the effective dependency graph is:

```mermaid
graph LR
    app["app.js"]
    dom["domain.js"]
    loc["locale.js"]
    wk["weekly-summary.js"]

    app --> dom
    app --> loc
    app --> wk

    subgraph "External browser APIs"
        LS["localStorage"]
        NL["navigator.locks"]
        SE["window 'storage'"]
    end

    app --> LS
    app --> NL
    app --> SE
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L3)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2018-L2026)

Cross-cutting dependencies worth noting:

- Every collection writer funnels through `updateStoredItems`, so the Web Lock key equals the persisted key. Two collections sharing a name would serialize past each other; here each key is unique, so there is no cross-collection blocking.
- `refreshVisibleState` re-reads all three collections guarded separately, so a failure reading one cannot hide the success of another.
- The `storage` listener only triggers `refreshVisibleState` for `STORAGE_KEY`, `STONES_STORAGE_KEY`, and `FIRE_STORAGE_KEY`; `PREFERENCES_STORAGE_KEY` and `DRAFT_STORAGE_KEY` are intentionally left out because the draft is owned by the editing tab and preferences use last-write-wins semantics.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2018-L2026)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L696)

## Performance Considerations
- Storage writes are serialized by the Web Lock per key, so repeated small edits (each keystroke in the draft *does not* write; only explicit checkpoints and published notes do) produce bounded disk pressure.
- Stone and activity lists grow linearly; validation is O(n) over the stored array for each read, plus one Set construction for the uniqueness check — still O(n) and short-circuits on the first invalid item.
- Cold-fire pruning runs once with `quiet: true`, avoiding a prolonged save-flag hold on startup.
- The 30-second polling loop calls only reads; no lock is ever taken inside the interval, so refreshes never contend with writers.
- Backup export streams the entire stones array into a Blob URL immediately and revokes the object URL after one second, keeping memory pressure temporary.

## Troubleshooting Guide

### Quota errors
Symptom: saving stones, bookings, checkpoints, fire logs, or restoring stones raises an error from `localStorage.setItem`. The underlying error is preserved as the rejection reason.

Diagnosis and recovery:
- For checkpoints and stones, `updateStoredItems` clears the save flag in `finally`, but the caller retains the pre-existing warning and the in-memory draft text, so the `beforeunload` warning remains active and the user can retry.
- `saveUserPreferences` and `saveFireLog` set `state.preferencesWarning = "warning.preferencesSave"` or `state.fireWarning = "warning.fireSave"` respectively.
- Concurrency detection: when `updateStoredItems` throws before acquiring the lock, the catch block converts it to `"storage-lock-unavailable"`, surfaced as `warning.stonesLock`, `warning.planLock`, or `warning.fireLock`. The difference between quota and lock errors matters: quota errors are genuine failures with data loss risk, whereas lock errors mean the tab simply could not enter the critical section.

Recommended steps: free localStorage space, remove old stones, then retry the failing action. The prior value is never half-written.

### Disabled script mode / missing Web Locks
If scripting is disabled, the module bootstrap fails outright (required elements or domain data missing), and nothing persists at all. If `navigator.locks` is present but unavailable or rejects requests, `updateStoredItems` throws `"storage-lock-unavailable"` which callers translate into their lock-specific warning. The `reliability.test.mjs` matrix covers both `undefined` and `{ request: () => Promise.reject(...) }`, confirming the degradation path is a warning, not silent loss.

### Cross-origin storage differences
Different origins, schemes (`http` vs `https`), ports, and file-origin sandboxes receive separate `localStorage` namespaces. A plan made on one origin will not appear on another, even though the keys are identical strings. Preferences use last-write-wins with no refresh event, so switching origins effectively resets them to defaults. Test coverage includes unreadable-storage refreshes that confirm the stored value is left alone while the UI shows `warning.planRead`.

### Backup vs plaintext copy
Two exports exist and behave very differently:

| Flow | File type | Recoverable? | Can merge with existing? | Overwrite risks |
| --- | --- | --- | --- | --- |
| Plaintext copy (My pile, `export-stones`) | `text/plain;charset=utf-8`, `.txt` | No — pure human-readable transcript | No mechanism to distinguish author | Cannot be imported by the app |
| Writing backup (`export-writing`) | `application/json;charset=utf-8`, `.json` with `acta-diurna-writing-YYYY-MM-DD.json` | Yes — parsed back into stones and checkpoint | Merge-addition based; identical IDs compared for conflicts | Never replaces an existing checkpoint |

Restoration rules proven by `mergeWritingStones` and the checkpoint branch:
- Matching contents are skipped: for a given `id`, if `kind`, `sourceId`, `text`, and `createdAt` all match the existing stone, the incoming stone is treated as a no-op and added to the additions list only if something differs.
- Differing contents stop that part without overwrite: any mismatch among `kind`, `sourceId`, `text`, or `createdAt` throws `"backup-stone-conflict"`, which surfaces as `backup.stoneConflict`. Nothing is written for that restore attempt.
- Existing checkpoints are never replaced: `restoreWritingCheckpoint` returns the current checkpoint array when it is non-empty, unless the existing item matches exactly; otherwise it throws `"backup-draft-conflict"` → `backup.draftConflict`. Only an empty stored checkpoint accepts the backup's checkpoint.
- Each part runs under its own `updateStoredItems` call, so a stones restore never accidentally write into the draft bucket.

Failure mapping for import:
- Malformed JSON → `backup-invalid` → `backup.invalid`.
- File read failure → `backup.fileReadFailed`.
- Stone conflict → `backup.stoneConflict`.
- Missing lock → `backup.lock`.
- Read error inside the lock → `backup.unreadable`.
- Everything else → `backup.restoreFailed`.

The backup header is strictly validated: `format === "acta-diurna-writing"`, `version === 1`, `exportedAt` must be a finite-parseable ISO string, `stones` must be an array of `isValidStoredStone` stones with unique ids, optional `checkpoint` must pass `isValidDraftCheckpoint` when present, and `sources` must be an array of objects whose every member exposes `id`, `title`, `author`, and `url` as strings.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L250-L388)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1712-L1748)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L370-L384)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L765-L800)

## Conclusion
Acta Diurna's persistence layer follows a consistent discipline: every mutable collection is expressed as `{ version: 1, items: [...] }`, validated eagerly by `readStoredItems`, and mutated exclusively through `updateStoredItems`, which acquires a per-key exclusive Web Lock before reading, transforming, and conditionally writing. Corruption never mutates a neighbouring collection — the rule is "leave it untouched and show a warning". Stale tabs observe other tabs' writes through `localStorage`'s cross-tab event, except for preferences which deliberately rely on last-write-wins and manual resynchronization. Users gain two independent export paths: a non-recoverable plaintext transcript of stones, and a fully recoverable versioned backup that merges additions, skips identical stones, refuses conflicting ones, and preserves existing checkpoints. Where `navigator.locks` is unavailable, the degradation is a visible warning rather than silent data loss.