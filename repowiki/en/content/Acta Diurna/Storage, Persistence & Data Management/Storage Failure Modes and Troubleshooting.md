# Storage Failure Modes and Troubleshooting

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/locale.js
- tests/reliability.test.mjs
- tests/goneSource.test.mjs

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

This guide documents every documented failure mode in the Acta Diurna prototype's storage subsystem, organised around what a maintainer or operator observes rather than the internal function names that produce them. The prototype stores private stones, activity bookings, checkpointed notes, fire logs, planning activities and preferences entirely within the browser's `localStorage`, gated by the Web Locks API where available. Nothing is uploaded to any server, and no account exists.

The practical distinction to carry through this document is between **read failures** and **write failures**:

- A read failure surfaces as a *startup alert* or an unavailable list while the current tab retains whatever values it already holds.
- A write failure sets a warning flag so that the user is told the save did not happen; it never deletes the existing collection and never empties stones when saving activity bookings fails.
- A locking failure refuses unsafe writes rather than claiming success — the draft survives and only one note is produced even under double submission.
- Cross-origin keys are partitioned by application prefix so two separate projects sharing one origin do not collide, but cookie/partitioning behaviour differs per browser.
- An unreadable or changed activity affects only that activity path: it leaves plans untouched, sets `warning.activitiesRead` on startup reads and `warning.activityChanged` when an item the user wants to use or remove has been modified elsewhere. Invalid titles or notes set `warning.activityInvalid` without overwriting anything.
- A stone whose stored `sourceId` no longer matches any landing degrades gracefully instead of blanking the pile, and its exported backup parses and restores without throwing.

## Project Structure

The storage subsystem is implemented inside a single front-end bundle split across the application script and its supporting modules. The reliability suite lives outside the source tree and executes the same logic inside isolated `vm` contexts so that it can observe storage internals without opening a real browser.

```mermaid
graph TB
    subgraph "Browser runtime"
        LSP["localStorage<br/>key-per-subsystem"]
        WK["navigator.locks<br/>Web Locks"]
        Evt["window 'storage' event"]
    end

    subgraph "Application script"
        APP["src/scripts/app.js"]
        LOCALE["src/scripts/locale.js"]
        DOMAIN["src/scripts/domain.js"]
        WEEKLY["src/scripts/weekly-summary.js"]
    end

    subgraph "Reliability suite"
        TESTS["tests/reliability.test.mjs"]
        GONE["tests/goneSource.test.mjs"]
        VM["node:vm.runInNewContext"]
    end

    APP --> LSP
    APP --> WK
    APP --> Evt
    APP --> LOCALE
    APP --> DOMAIN
    APP --> WEEKLY
    TESTS --> VM
    GONE --> VM
    VM --> APP
    VM --> LSP
    VM --> WK
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L90-L170)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2000-L2030)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L60)

## Core Components

The subsystem revolves around six stored collections plus one preference object, each identified by a key with a distinct application prefix.

| Storage key | Prefix | Subsystem | Notes on failure behavior |
|---|---|---|---|
| `acta-diurna.plans.v1` | `acta-diurna.*` | Planning plans | Replaced atomically under lock; malformed data is left untouched; conflict produces `warning.planChanged` instead of overwriting another tab's plan. |
| `acta-diurna.activities.v1` | `acta-diurna.*` | Saved activities | Read failures set `activitiesReadable = false` and `warning.activitiesRead`; save failures keep the form entry and set `warning.activitiesSave`. |
| `acta-diurna.stones.v1` | `acta-diurna.*` | Private pile / My pile | Malformed JSON is never overwritten; new stone saves preserve the draft and surface `warning.stonesRefresh` on reload; an orphaned stone stays readable with a visible gone notice. |
| `acta-diurna.draft.v1` | `acta-diurna.*` | Checked-in writing | Save-failure keeps the in-memory draft; unavailable locks map to `warning.draftLock` and conflict maps to `warning.draftChanged`. |
| `acta-diurna.fire.v1` | `acta-diurna.*` | Campfire log | Read failure maps to `warning.fireRead`; write failure maps to `warning.fireLock`. |
| `acta-diurna.locale.v1` | `acta-diurna.*` | Interface language | Failed read falls back to English; failed set sets `localeWarning = "locale.saveWarning"` while leaving the in-tab choice active. |

Every key carries a versioned `version: 1` envelope, and planners and activities use last-write-wins semantics for their objects while reservations are serialized through the lock queue.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L94-L170)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L575-L610)

## Architecture Overview

Storage interactions are layered: user action → validation → lock acquisition (where applicable) → serialise value → write. Every layer has a failure branch.

```mermaid
flowchart TD
    Action(["User action: submit note, confirm booking, change language"])
    Validate(["Validate input and availability"])
    CheckLock{"Web Locks available?"}
    Acquire["Attempt navigator.locks.request"]
    Write["localStorage.setItem(serialised value)"]
    CatchErr{"Write threw?"}
    SetWarning["Set relevant state.warning flag"]
    KeepDraft["Keep previous state values<br/>do not delete original collection"]
    ShowUI["Render storage-warning or startup alert"]

    Action --> Validate
    Validate --> CheckLock
    CheckLock -->|No| SetWarning
    CheckLock -->|Yes| Acquire
    Acquire --> Write
    Write --> CatchErr
    CatchErr -->|Yes| SetWarning
    CatchErr -->|No| ShowUI
    SetWarning --> KeepDraft
    KeepDraft --> ShowUI
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L206-L235)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L370-L430)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L460-L495)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L600-L610)

The storage-event listener is the reconciliation bridge between tabs. When `window.storage` fires with `storageArea === window.localStorage` and the affected key matches one of the plans, activities, legacy plans, stones or fire keys, the current tab refreshes its visible state. Unrelated changes do not force a redraw when content is unchanged.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2000-L2030)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L730)

## Detailed Component Analysis

### Quota errors and direct synchronous writes

`localStorage.setItem` throws synchronously on quota exhaustion. Direct writers such as the locale setter and other synchronous setters call it without awaiting anything, so they must guard themselves:

- The locale writer wraps its `setItem` in `try`/`catch` and assigns `state.localeWarning = "locale.saveWarning"` on failure. It does not throw out of the caller, which is why tests assert that changing locale still reports a save warning even after forcing a quota error.
- Stone and draft writers take the same shape: a blocked write leaves the in-memory draft untouched and flips the corresponding warning field. For locked updates the caught error propagates to the generic save warning (`warning.stonesSave`, `warning.draftSave`) rather than keeping the specific message.
- Preference handling follows the same shape; when `localStorage.setItem` fails during preference writing, the catch path records `state.preferencesWarning = "warning.preferencesSave"`.

```mermaid
sequenceDiagram
    participant User as "User"
    participant App as "app.js writer"
    participant LS as "localStorage"
    participant State as "state object"

    User->>App: Change language / Save preference
    App->>LS: localStorage.setItem(key, value)
    LS-->>App: throws "Storage quota exceeded"
    App->>State: localeWarning = "locale.saveWarning" / preferencesWarning set
    App->>User: Render <p class="storage-warning"> warning text
    Note over App,State: Previous stored values are untouched
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L110-L120)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L598-L610)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L560-L585)

### Disabled script mode and missing globals

Two different absence-of-capability paths exist:

1. **`window.localStorage` missing.** Early initialization code attempts to read and write these globals. Without them, the page shows an explanatory message rather than an empty screen; the readiness test deliberately opens the page with script execution disabled in a sandboxed frame to verify this fallback.
2. **`navigator.locks` missing.** When the lock object is absent, writers enter their `catch` blocks immediately. The resulting state flags include `stonesWarning` and `storageWarning`, and because no write reaches `localStorage`, the submitted draft is preserved in memory. Tests prove this by setting `browser.locks = undefined`, submitting a note, then asserting the draft survived and only a warning flag was set.

When locking is unavailable, the observable state is consistent with other write failures: the user retains control, nothing is lost, and the UI explains that safe concurrent saving could not proceed.

```mermaid
flowchart TD
    Start(["Startup / Write attempt"])
    CheckLS{"window.localStorage exists?"}
    MissingLS["Explain script-disabled mode<br/>show fallback message"]
    CheckLock{"navigator.locks exists?"}
    NoLock["Skip lock acquisition<br/>fail write safely"]
    LockOk["Proceed under navigator.locks.request"]
    Done(["Show relevant warning<br/>retain in-memory data"])

    Start --> CheckLS
    CheckLS -->|No| MissingLS
    CheckLS -->|Yes| CheckLock
    CheckLock -->|No| NoLock
    CheckLock -->|Yes| LockOk
    NoLock --> Done
    LockOk --> Done
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L450-L480)

### Cross-origin key prefixes and multi-project coexistence

Every key begins with exactly one of two prefixes, and the suffix encodes both subsystem identity and schema version:

- `training-planner.*` — legacy planning-related data (`training-planner.scheduled-activities.v1`). In the active prototype this becomes `acta-diurna.plans.v1` via migration, but the legacy key still triggers restoration when present.
- `acta-diurna.*` — private pile, draft, locale, campfire logs and saved activities (`stones.v1`, `draft.v1`, `locale.v1`, `fire.v1`, `plans.v1`, `activities.v1`).

Because the prefixes are distinct, two separate planning-only applications can safely share the same origin without colliding over stones or checkpoints, while the two planning apps will also remain independent from each other since each project supplies its own key strings.

Key implications:

- Keys shown in **DevTools > Application > Local Storage** are literal and exact. A copy-paste into a different key name will be silently ignored.
- Deleting any subset of the prefixed keys resets only that subsystem. Clearing `localStorage` entirely wipes every subsystem at once.
- A changed host or port creates a different storage origin; existing writing does not appear there. Bring it deliberately through a backup.

```mermaid
graph LR
    Origin["Same browser origin"]
    TP["training-planner.* keys"]
    AD["acta-diurna.* keys"]
    Empty["Other app on same origin"]

    Origin --> TP
    Origin --> AD
    Origin --> Empty
    TP -.->|"distinct prefix"| Empty
    AD -.->|"distinct prefix"| Empty
```

### Draft-changed and beforeunload warnings

The draft is treated as valuable uncheckpointed work. The suite covers four related behaviors:

- Exact-match checkpoints: if the persisted checkpoint equals the currently checked-in draft, no unload prompt is raised.
- Available-but-corrupt checkpoints: an unavailable or corrupt checkpoint warns beforeunload without attempting to repair storage.
- Newer other-tab checkpoint: a newer draft held by another tab triggers the beforeunload warning even when the local tab receives no storage event.
- Pending writes: the warning is also raised while a checkpoint save or ordinary-note save waits for the lock.

The diagnostic helper inspects the dispatched `beforeunload` event rather than relying on the native dialog.

```mermaid
flowchart TD
    Leave(["Tab navigation / close attempt"])
    ReadDraft{"Stored draft matches open draft?"}
    ExactMatch["No beforeunload warning"]
    Mismatch["Check stored draft validity"]
    Valid{"Valid checkpoint?"}
    Corrupt["Warn beforeunload,<br/>no repair attempt"]
    Newer{"Another tab has newer draft?"}
    Warn["Warn beforeunload"]
    LockWaiting{"Checkpoint or note save pending?"}
    YesLock["Warn beforeunload"]
    NoLock["No warning"]

    Leave --> ReadDraft
    ReadDraft -->|Yes| ExactMatch
    ReadDraft -->|No| Mismatch
    Mismatch --> Valid
    Valid -->|No| Corrupt
    Valid -->|Yes| Newer
    Newer -->|Yes| Warn
    Newer -->|No| LockWaiting
    LockWaiting -->|Yes| YesLock
    LockWaiting -->|No| NoLock
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1733-L1820)

### Activity-specific failure modes

The activity subsystem adds four additional observable outcomes beyond the generic storage path:

| Trigger | Internal signal or check | Resulting state flag | User-visible outcome |
|---|---|---|---|
| Startup read fails | `loadSavedActivities` catches a storage read exception | `activitiesReadable = false`, `startupActivitiesWarning = "warning.activitiesRead"` | `activitiesReadable` remains false and the planner shows activities are unavailable; the rest of the store is untouched. |
| Save update fails | `saveSavedActivities.updateStoredItems` rejects | `savedActivitiesWarning = "warning.activitiesSave"` | The form entry stays filled; the persisted collection is unchanged. |
| Lock unavailable | `updateStoredItems` throws `"storage-lock-unavailable"` | `savedActivitiesWarning = "warning.activitiesLock"` | Nothing was saved or removed; the user can try again later. |
| Target item changed or removed | `readExpectedActivity` compares the requested item against storage | `pendingUseActivity = null`, `savedActivitiesWarning = "warning.activityChanged"` | The stale selection is cleared without replacing the draft with something the user did not choose. |
| Validation error | `isValidSavedActivity` rejects title or notes length | Form-level rejection | Warning `warning.activityInvalid` instructs the user about title and note limits; no write occurs. |

Saving an independent plan is resilient to unreadable activities: when `ACTIVITIES_STORAGE_KEY` holds malformed JSON, the planner still persists the plan and sets `savedActivitiesWarning = "warning.activitiesRead"`, while exporting the backup yields `backup.unreadable` and performs no download.

Stale removal and use both follow the same conservative pattern: when the target activity has diverged in storage, the removal is abandoned, `removingActivity` is cleared and `warning.activityChanged` is shown; when the selected activity disappears, `pendingUseActivity` is cleared and the same warning appears. Neither operation mutates unrelated collections.

Backup restore mirrors the same isolation rules. `restoreSavedActivities` adds matching IDs and raises `backup-activity-conflict` when an incoming ID exists with different words or metadata; the caller maps that to `state.backupWarning = "backup.activityConflict"` and leaves `savedActivities` untouched. Invalid activity payloads reject the whole preview — including `null` activities, duplicate identities, blank titles and notes longer than 4000 characters — and report `backup.invalid` with zero writes. Restore failures preserve both the collection and per-part completion flags: plans restored earlier keep `plansRestored = true` while `activitiesRestored` stays false and `backupWarning` becomes `backup.restoreFailed`.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Planner as "activity path"
    participant Store as "localStorage"

    User->>Planner: Click "keep-activity"
    Planner->>Store: updateStoredItems(ACTIVITIES_KEY, validate, save)
    alt Lock unavailable
        Store-->>Planner: throws "storage-lock-unavailable"
        Planner->>User: warning.activitiesLock
    else Save throws
        Store-->>Planner: throws quota/read error
        Planner->>User: warning.activitiesSave
    else Item changed elsewhere
        Store-->>Planner: expected ≠ current
        Planner->>User: warning.activityChanged + clear pendingUseActivity
    else Validated successfully
        Store-->>Planner: persisted items
        Planner->>User: notice.activityKept
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L175)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L680-L710)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L730-L760)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L700-L780)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L175)

### Backup validation conflicts

Writing backups use a two-stage process: preview, then restore stones, draft checkpoint, plans and activities separately. Conflicts are resolved conservatively:

| Error signal | Internal meaning | User-visible outcome |
|---|---|---|
| `backup-invalid` | File could not be parsed as the expected app format. | Import part is skipped; no overwrite occurs. |
| `backup-stone-conflict` | Matching stone ID exists with differing contents. | Stones matching that ID are skipped; rest continue. |
| `backup-draft-conflict` | Existing checkpoint differs from the incoming draft. | Older draft is never replaced; current tab stays intact. |
| `plan-changed` | Underlying plan state changed during restore. | Restoration proceeds part-by-part under its own lock. |
| `booking-changed` | Booking entry changed while being restored. | Part fails independently; unrelated parts keep going. |
| `backup-activity-conflict` | Matching saved activity has different words or metadata. | `state.backupWarning = "backup.activityConflict"`; no activities are written and the banner shows instead of silently dropping records. |
| `backup-migration-failed` | Legacy migration aborted during plan restore. | Plans restore part fails while independent parts may still succeed. |

A key guarantee: invalid files or unreadable storage are left untouched, and restoring one part does not promise the other succeeded.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1700-L1820)

### Slot-unavailable and competing bookings

Conflicting bookings follow a strict protocol rather than a naive race:

1. Both tabs acquire the training planning lock.
2. The first commit succeeds.
3. The second validates the selected slot again inside the lock callback after release.
4. If the slot is now occupied, it records a slot-unavailable warning and leaves the UI on the times selection screen rather than persisting a duplicate.

Additional protections tested explicitly:

- A stale deletion preserves another tab's new stone.
- Saving from a stale tab cannot resurrect a removed stone.
- An expired selection is cleared and corrected on return to the tab.
- Invalid dates, invalid times and duplicate slots are left untouched in storage.
- Resetting an unchanged plan succeeds and restores available slots.

```mermaid
sequenceDiagram
    participant T1 as "Tab A"
    participant T2 as "Tab B"
    participant Lock as "Lock queue"
    participant Store as "localStorage"

    T1->>Lock: request(BOOKING_KEY)
    T2->>Lock: request(BOOKING_KEY)
    Lock-->>T1: queued
    Lock-->>T2: queued
    T1->>Store: write first booking
    T1->>Lock: release
    Lock-->>T2: proceed
    T2->>T2: re-check selected slot availability
    T2-->>T2: slotUnavailable warning + stay on times screen
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L250)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L300-L395)

### Source landing disappeared or renamed

When a kept stone's `sourceId` no longer matches any entry in the live `landings` array — because the landing page was deleted or renamed — the pile degrades by skipping only that stone rather than blanking every entry.

The validation rule itself stopped requiring a stored `sourceId` to be present in `landings`; instead it accepts any non-empty string on a `saved` stone, and lets render time detect the absence. Inside the pile renderer, `landings.find((landing) => landing.id === stone.sourceId)` returns `undefined`, so:

- The eyebrow still says `pile.privateNote` and the date is shown.
- The excerpt keeps its `lang="en"` attribute because the stone remains marked as `kind === "saved"`.
- A `<p class="stone-gone">` notice carrying `t("pile.gone")` is rendered beneath the text, separated from the drift marker. Drift is reported only when the landing was found but `source.text !== stone.text`, so a vanished landing does not confuse the user into thinking their wording changed.
- Removal continues to work normally — the row renders its `remove-stone` button and `confirm-removal` filters by stone id without touching the landing array.

Neither `loadStones` nor the pile renderer throws, neither `stonesReadable` nor `stonesWarning` is touched, and `console.error` receives nothing. The distinction matters for diagnostics: a genuine parse failure still sets `stonesReadable = false`, `startupStonesWarning = "warning.stonesRead"` and emits `"Unable to read private stones."`, but an orphaned stone is not considered unreadable.

```mermaid
flowchart TD
    Seed(["Pile contains stone(s), one with\nsourceId not present in landings"])
    Load["loadStones reads acta-diurna.stones.v1"]
    Validate["isValidStoredStone checks id, text,\ncreatedAt, kind/sourceId contract"]
    Accept["Accept stone regardless of whether\nlandings contains sourceId"]
    Render["renderStones looks up sourceId"]
    Found{"Landing found?"}
    Drifted{"text matches landed text?"}
    GoneNotice["Draw pile.gone under the excerpt"]
    Link["Draw landing link and title"]
    OtherStones["Unrelated stones render normally"]
    NotGone["Do not draw pile.changed"]

    Seed --> Load
    Load --> Validate
    Validate --> Accept
    Accept --> Render
    Render --> Found
    Found -->|Yes| Drifted
    Drifted -->|Yes| Link
    Drifted -->|No| NotGone
    Found -->|No| GoneNotice
    Render --> OtherStones
```

The stored bytes are untouched and the stone stays readable until its `sourceId` matches a landing again. Backups behave consistently: `createBackup()` still serialises every stone — including the one whose landing is missing — while `sources` is filtered to `landings.filter((landing) => sourceIds.has(landing.id))`, so only surviving landings travel with the file. Importing that same backup parses cleanly, restores both the orphan and the healthy stone, and the orphan still renders as `pile.gone`. Shape errors — missing id, blank trimmed text, or bad timestamps — still fail the whole read; the degradation applies only to a valid stone whose landing vanished.

This failure mode is covered by dedicated assertions: three stones with one orphaned id yield `tab.state.stones.length === 3`, `tab.state.stonesWarning === null`, no console errors, exactly one `pile.gone` notice, and no `pile.changed`; the Swedish locale uses `tab.messages.sv["pile.gone"]` instead of the English label without leaking `undefined` markup; a pile holding only an orphan allows `home.keep` to render enabled; `saveStones` accepted alongside it and wrote both rows verbatim; and a shape-error seed still returns `tab.state.stones.length === 0`, `warning.stonesRead` and the "could not be read" message.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L428-L446)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L664-L666)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1038-L1046)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1296-L1316)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L6-L258)

### What a failed write does NOT do

These guarantees are worth stating explicitly, since several are violated by naive persistence implementations:

- It never deletes the original collection.
- It never empties stones when saving activity bookings fails.
- It never overwrites existing checkpoint words with an older copy.
- It never claims success for a write that did not reach durable storage.
- It never raises a native confirm dialog for booking removal — removal uses an in-page snapshot and only writes the confirmed result.
- It never repairs invalid or unreadable storage; those bytes stay verbatim until repaired deliberately.
- It never replaces a draft with a stale activity when `warning.activityChanged` fires.
- It never accepts a title longer than 160 characters or notes longer than 4000 characters into any activity collection.
- It never silently drops records on `backup-activity-conflict`; the warning banner appears instead and `savedActivities` is left unchanged.
- It never blanks the pile on a vanished source landing; the stone remains with a `pile.gone` notice and exports correctly.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L700-L780)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L200-L258)

## Dependency Analysis

```mermaid
graph TB
    SUB["Subsystems"]
    STONES["acta-diurna.stones.v1"]
    DRAFT["acta-diurna.draft.v1"]
    FIRE["acta-diurna.fire.v1"]
    BOOKINGS["training-planner.scheduled-activities.v1"]
    PLANS["acta-diurna.plans.v1"]
    ACTIVITIES["acta-diurna.activities.v1"]
    Prefs["training-planner.user-preferences.v1"]
    Locale["acta-diurna.locale.v1"]

    FAIL["Failure paths"]
    Q["Quota / synchronous setItem failure"]
    L["Missing navigator.locks"]
    R["Malformed / unreadable data"]
    C["Conflict detection"]
    ORPHAN["Orphaned stone / vanished source"]

    SUB --> STONES
    SUB --> DRAFT
    SUB --> FIRE
    SUB --> BOOKINGS
    SUB --> PLANS
    SUB --> ACTIVITIES
    SUB --> Prefs
    SUB --> Locale

    Q --> Prefs
    Q --> STONES
    Q --> DRAFT
    L --> STONES
    L --> ACTIVITIES
    R --> STONES
    R --> BOOKINGS
    R --> DRAFT
    R --> ACTIVITIES
    C --> BOOKINGS
    C --> ACTIVITIES
    ORPHAN --> STONES
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L90-L170)

Coupling is intentionally low and directional: writers know only about their own key and their own warning field. The cross-tab synchronization layer is centralised in the storage event handler, which limits the blast radius of any change to one place. There are no circular dependencies between subsystems; a stone writer never touches planning bookings and vice versa.

The test harness depends on the module export boundary of `locale.js`, `domain.js`, `weekly-summary.js` and `app.js`, inlining and stripping export statements to run them inside `runInNewContext`. Changing any export surface breaks the harness unless the inline wrapper is adjusted first.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L35)

## Performance Considerations

- Each save is wrapped in a lock. Heavy lists of booked activities increase the duration of that lock, so avoid rendering large trees while holding it. The suite releases pending locks via an asynchronous settle step rather than sleeping blindly.
- Read failures short-circuit. They do not retry; malformed data is preserved verbatim so the user can act later.
- Avoid redundant renders: the visibility handler compares the prior and current snapshots before redrawing, so repeated storage events with identical visible state cost little.
- The weekly sample pool is recalculated as time advances, with a final availability check performed after the write lock is acquired. Treat the pool as a finite snapshot, not a live calendar.
- The reliability suite itself is fast: it runs purely in-process with no network and no real browser, measuring payloads directly from `browser.writes`.

## Troubleshooting Guide

### Symptom: quota error after manual actions

**What you see:** a persistent warning banner explaining that a save could not be completed; the application continues working.

**Why it happens:** a direct `localStorage.setItem` call threw. The catch path assigned the appropriate warning field so the user retained control.

**Remediation:**

1. Inspect DevTools > Application > Local Storage and remove oversized entries if you know which one exceeds the quota.
2. Reattempt the failing action. If it persists, clear the whole origin's `localStorage` using the DevTools pane controls.
3. Do not assume clearing the origin recovers everything — only the plain-text backup you exported from **My pile** is a portable recovery artifact.

**How the suite verifies it:** the harness sets `browser.failWrites = true`, which makes the injected `localStorage.setItem` throw `Storage quota exceeded`. Assertions then check that `console.error` output contains the thrown error payload and that the warning flag is set on state.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L24-L45)

### Symptom: disabled script mode

**What you see:** an explanatory message instead of the normal landing area, or the storage area reporting `bookingsReadable = false`, `stonesReadable = false`, `draftReadable = false` or `fireReadable = false` alongside a start-up alert.

**Why it happens:** either `window.localStorage` is absent, or `navigator.locks` is absent. The early validation or the immediate lock acquisition path throws and is surfaced as an unavailable-storage warning.

**Remediation:**

1. Open DevTools Console and confirm no JavaScript execution error occurred on load.
2. Ensure the page loads over HTTPS or localhost, since browsers restrict Web Locks.
3. Reload older open tabs after upgrading the application so every writer uses the current lock-guarded path.
4. If storage keys are suspected to be corrupt, reset only the affected `acta-diurna.*` keys rather than wiping the whole origin.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L450-L480)

### Symptom: activity list is unavailable but the rest works

**What you see:** the planner says saved activities cannot be shown, yet plans, stones, drafts and fire logs render normally. On startup the flag is `activitiesReadable = false` and the warning is `warning.activitiesRead`.

**Why it happens:** `loadSavedActivities` calls `readStoredItems`, which parses and validates the entire `acta-diurna.activities.v1` array. Any parse error, version mismatch, malformed record or duplicate identity raises `"Saved data has an unexpected format."`, the catch block logs the error, sets `activitiesReadable = false` and records `startupActivitiesWarning = "warning.activitiesRead"`.

**Remediation:**

1. Confirm the planner plan itself still saved — `submitPlan` ignores unreadable activities and returns success.
2. Reset only `acta-diurna.activities.v1` if the corrupted entry belongs to saved activities; do not touch `acta-diurna.plans.v1`, `acta-diurna.stones.v1` or the others.
3. Restore from a versioned `.json` backup taken before the corruption appeared.

### Symptom: "that saved activity changed or was removed"

**What you see:** `warning.activityChanged` instead of the expected keep or confirmation notice. The draft title and notes that were already typed remain untouched.

**Why it happens:** the user either clicked "use" for an activity that no longer matches what storage returned, or clicked "remove" for an activity that diverged since the row was rendered. `refreshVisibleState` clears `pendingUseActivity` and `removingActivity` respectively and sets `savedActivitiesWarning = "warning.activityChanged"`.

**Remediation:** Refresh the planner list, pick the updated row again and retry. The operation was rejected precisely because persistence would have recorded a different result than the user asked for.

### Symptom: "Give the activity a title …"

**What you see:** `warning.activityInvalid`. No write reached storage.

**Why it happens:** `isValidSavedActivity` rejects activities whose `title` is missing, shorter than one trimmed character, longer than 160 characters overall, or whose `notes` exceed 4000 characters.

**Remediation:** Shorten the title or notes and resubmit. Because no write occurs, the previous collection is automatically preserved.

### Symptom: stone says the archive page is gone but the rest of the pile works

**What you see:** a quiet line under one excerpt reading `pile.gone` (or its translation); other stones keep their author, links and status; `stonesReadable` stays true and `stonesWarning` stays null.

**Why it happens:** the stone's stored `sourceId` no longer matches any entry in the live `landings` array — the page was moved, renamed or removed — and `landings.find(...)` returns `undefined`. `isValidStoredStone` accepts it anyway because the stone has a valid non-empty `sourceId` and correct shape. The orphan travels through `readStoredItems` unchanged, so the bytes in `acta-diurna.stones.v1` are untouched.

**Remediation:**

1. Verify whether the archive URL has moved rather than editing the stored stone text.
2. If you want it gone, use the normal remove flow; removal is driven by stone id and bypasses `landings` entirely.
3. To recover it, restore the archive entry or replace its id with the current landing id and re-save — the stone becomes a linked stone again.
4. Export a backup before touching archive links; the orphan's full text and timestamp survive the round trip.

### Symptom: backup containing a vanished stone throws or loses data

**What you see:** nothing thrown; the backup parses, restores two stones, and the orphan still displays `pile.gone` afterwards.

**Why it happens:** `createBackup()` includes every stone regardless of whether its `sourceId` is live, and filters `sources` down to only the landings that still exist. `parseBackup` rejects invalid formats but never rejects an orphan whose reference simply points at a missing id. The old failure described in the preservation notes — one stale id blanking the whole pile and causing `createBackup` to throw — is no longer possible.

**Remediation:** Treat the backup as the authoritative recovery artifact. After importing, confirm the restored stone shows `pile.gone` rather than assuming it silently became a fresh linked stone.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L428-L446)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1038-L1046)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L200-L258)

### Symptom: cross-origin storage differences between devices

**What you see:** writing present on one device does not appear on another.

**Why it happens:** keys are partitioned per browser origin, and a different host or port is a different origin. Cookie and third-party partitioning rules vary by browser, so the same site loaded through different navigators may hold separate stores.

**Remediation:**

1. To reset one subsystem only, delete just the affected `acta-diurna.*` keys from DevTools.
2. When recovering plans from a different device, keep the `training-planner.*` keys intact until the destination has a verified backup of the old store.
3. To wipe the whole prototype, clear `localStorage` entirely from the Application tab.
4. Always create a versioned `.json` backup from **My pile** before making major changes; the plaintext my pile copy is unrecoverable.

### Step-by-step remediation paths

| Goal | Exact steps | Data risk |
|---|---|---|
| Reset one subsystem | Delete only the matching `acta-diurna.*` key from DevTools > Application > Local Storage. | That subsystem returns to empty; stones/draft/locale/fire/activities are isolated. |
| Recover plans from another device | Keep all `training-planner.*` keys until the target device has imported a JSON backup. | Minimal risk — planning data remains on the source until confirmed. |
| Wipe everything | Clear `localStorage` for the origin. | Complete loss of stones, plans, drafts, preferences, activities, locale and fire logs. |
| Preserve before migration | Export **Download writing backup**, which includes private stones, IDs, dates, plans and saved activities. | Zero loss risk if the JSON is kept private. |

```mermaid
flowchart TD
    Choose(["Choose remediation"])
    One{"Only one subsystem affected?"}
    SelectKeys["Delete matching acta-diurna.* key"]
    All{"Entire origin needs refresh?"}
    ClearLS["Clear localStorage for origin"]
    Migrate{"Moving between devices?"}
    Backup["Export versioned .json writing backup"]
    Restore["Restore stones, plans and activities separately"]
    Orphan{"Orphaned stone present?"}
    KeepOrDelete["Leave stone as gone or remove through pile UI"]
    Done(["Verify in DevTools and re-run acceptance checks"])

    Choose --> One
    One -->|Yes| SelectKeys
    One -->|No| All
    All -->|Yes| ClearLS
    All -->|No| Migrate
    Migrate -->|Yes| Backup
    Migrate -->|No| Orphan
    Orphan -->|Yes| KeepOrDelete
    Orphan -->|No| Done
    KeepOrDelete --> Done
    Backup --> Restore
    SelectKeys --> Done
    ClearLS --> Done
    Restore --> Done
```

### What a failed write does NOT do

These guarantees are worth stating explicitly, since several are violated by naive persistence implementations:

- It never deletes the original collection.
- It never empties stones when saving activity bookings fails.
- It never overwrites existing checkpoint words with an older copy.
- It never claims success for a write that did not reach durable storage.
- It never raises a native confirm dialog for booking removal — removal uses an in-page snapshot and only writes the confirmed result.
- It never repairs invalid or unreadable storage; those bytes stay verbatim until repaired deliberately.
- It never replaces a draft with a stale activity when `warning.activityChanged` fires.
- It never accepts a title longer than 160 characters or notes longer than 4000 characters into any activity collection.
- It never silently drops records on `backup-activity-conflict`; the warning banner appears instead and `savedActivities` is left unchanged.
- It never blanks the pile on a vanished source landing; the stone remains with a `pile.gone` notice and exports correctly.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L700-L780)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L200-L258)

### Diagnostic checklist from the Node-based reliability suite

Run the suite with Node.js 24 and inspect these surfaces:

| Objective | How to verify |
|---|---|
| Confirm payload shapes | Read `browser.writes` and assert `key` and `value` fields for each write. |
| Simulate lock contention | Pre-populate `browser.locks.request` queues so the next write must wait behind a long-running callback; assert ordering and that no write escapes the queue. |
| Force quota exceptions | Set `browser.failWrites = true` so every `localStorage.setItem` throws `Storage quota exceeded`; assert warning flags and retained drafts. |
| Assert `beforeunload` prompt | Call `assertUnloadWarning(tab, expected)` and assert that `event.preventDefault()` was called and `event.returnValue` is set accordingly. |
| Inspect console capture | Read `tab.globals.console.error(...)` output pushed into `errors` during the tab bootstrap. |
| Verify localized messages | Run the bilingual message-parity assertion and the full-screen rendering assertion for every combination of locale and screen. |
| Exercise unreadable activities | Block `ACTIVITIES_STORAGE_KEY` reads, add an activity, assert `savedActivitiesWarning === "warning.activitiesRead"`, then confirm an independent plan still saved. |
| Exercise save and lock failures | Add `browser.failKeys.add(ACTIVITIES_KEY)` or set `tab.globals.navigator.locks = undefined` and assert the corresponding `warning.activitiesSave` / `warning.activitiesLock` flag while `planDraft` remains intact. |
| Exercise stale-change detection | Mutate `ACTIVITIES_STORAGE_KEY` between "use" click and confirmation, then assert `pendingUseActivity` is cleared and the warning is `warning.activityChanged`. |
| Exercise an orphaned source id | Seed one `saved` stone whose `sourceId` is not in `landings`; assert `tab.state.stones.length` includes it, `stonesWarning` is null, no `console.error` lines were pushed, exactly one `pile.gone` notice appears, and `createBackup` / `parseBackup` round-trip without throwing. |
| Distinguish orphan from shape error | Seed malformed stones and assert `tab.state.stones.length === 0`, `warning.stonesRead`, and the "could not be read" UI message — confirming only a missing page degrades the pile. |

The `assertUnloadWarning` helper drives the `beforeunload` event against the running tab context and asserts the prevention flag and the return value — useful whenever a new write path introduces a pending operation.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L180-L210)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L700-L780)
- [Absent-source suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/goneSource.test.mjs#L200-L258)

### Internal error-to-localization-key mapping

Use this table to move quickly from a stack trace or an asserted error message to the UI label shown to users.

| Internal error message | Localization key(s) observed | Meaning |
|---|---|---|
| `storage-lock-unavailable` | Draft, stones, fire and activity writers' warning branches | `navigator.locks` was missing or unavailable; the save refused rather than claimed success. |
| `storage-read-unavailable` | Activities writer maps this to `savedActivitiesWarning = "warning.activitiesRead"` and marks `activitiesReadable = false` | The activity collection could not be read during a scoped refresh. |
| `draft-changed` | Maps to `warning.draftChanged` before `beforeunload` fires | The checked-in draft differed from the stored checkpoint. |
| `backup-invalid` | `backup.invalid` | The import file was not a valid application backup. |
| `backup-stone-conflict` | `backup.stoneConflict` | Existing stone with the same ID had different content. |
| `backup-draft-conflict` | `backup.draftConflict` | Conflict between incoming draft and current stored draft. |
| `backup-plan-conflict` | `backup.planConflict` | A plan with the same ID contained different details. |
| `backup-activity-conflict` | `backup.activityConflict` | A saved activity with the same ID had different words or metadata. |
| `plan-changed` | `warning.planChanged` | Underlying plan state changed while restoring; unrelated parts still proceed. |
| `booking-changed` | Separate save lock per restoration part | Booking entry changed during restore. |
| `slot-unavailable` | Previously mapped to `warning.slotUnavailable` in the legacy training build; the active prototype gates plans through the generic plan-warning path instead. | Competing booking won the lock; the losing tab stays on the times selection screen. |
| `pile.gone` | Displayed when a `saved` stone's `sourceId` is not present in `landings` | Not an error — a graceful notice that the originating page is gone. |

Note that the same internal message can be translated to different localization keys depending on subsystem: `storage-lock-unavailable` routes through `draftWarning` for checkpoints, `stonesWarning` for stones, `fireWarning` for campfire logs and `savedActivitiesWarning` for saved activities, each selecting the most descriptive failure category from the mapper.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L206-L235)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L370-L430)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L460-L495)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L680-L710)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1043-L1045)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L560-L585)

## Conclusion

The storage subsystem is small in size but careful by design. Failures are compartmentalised behind per-subsystem warning flags, every key carries a distinct application prefix so multiple projects coexist safely, and no destructive side effect follows a failed write. Operators recover gracefully by targeting the correct prefixed key, maintaining the JSON writing backup, and reading the `internal error → localization key` table rather than hunting through stack traces. Maintainers should always pair a change to a write path with a `browser.writes` assertion, a lock-contention simulation and a `assertUnloadWarning` assertion covering the same guarded branch — and, for the activity subsystem, additionally assert that read/save/lock/change/validation failures leave `planDraft`, existing collections and unrelated subsystems intact. For the pile specifically, ensure that storing or retrieving a stone whose landing vanished leaves `stonesReadable` true, emits no `console.error`, renders `pile.gone` instead of confusing drift, and exports/restores without throwing.