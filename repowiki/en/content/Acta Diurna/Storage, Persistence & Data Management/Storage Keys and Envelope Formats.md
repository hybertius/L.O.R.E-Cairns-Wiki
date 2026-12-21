# Storage Keys and Envelope Formats

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/domain.js
- src/scripts/locale.js

## Table of Contents

1. [Introduction](#introduction)
2. [Storage Key Registry](#storage-key-registry)
3. [Collection Envelope `{ version: 1, items: [...] }`](#collection-envelope--version-1-items---)
4. [Preferences Envelope `{ version: 1, location, equipment }`](#preferences-envelope--version-1-location-equipment-)
5. [Per-Key Consumer and Validator Analysis](#per-key-consumer-and-validator-analysis)
6. [Validation Pipeline in `readStoredItems`](#validation-pipeline-in-readstoreditems)
7. [Backup, Export and Restore: `acta-diurna-backup` v3 and `acta-diurna-writing` v1 Envelopes](#backup-export-and-restore-acta-diurna-backup-v3-and-acta-diurna-writing-v1-envelopes)
8. [Failure Contract and Degraded State Flags](#failure-contract-and-degraded-state-flags)
9. [Before/After Examples for Malformed Entries](#before-after-examples-for-malformed-entries)
10. [Browser Storage Model Implications](#browser-storage-model-implications)
11. [Summary Checklist](#summary-checklist)

## Introduction

Acta Diurna persists several unrelated data sets behind seven distinct `localStorage` keys declared at module top level in `src/scripts/app.js`. The application deliberately separates two envelope styles:

- A **collection envelope** with shape `{ version: 1, items: [...] }`, shared by scheduled activities, stones, draft checkpoints and fire logs. Every item must individually pass an per-item validator and every item identity must be unique.
- A **single-object preferences envelope** with shape `{ version: 1, location, equipment }`, which is not an array and has its own independent validator.

A third family of formats exists only on the backup boundary as the `acta-diurna-writing` v1 envelope (writing-only import) and the `acta-diurna-backup` v3 envelope (full export). That envelope is serialized only through `createBackup` / the legacy alias referenced by existing documentation and parsed only through `parseBackup`; it is not written directly by any ordinary persistent write path.

The central rule is robustness: a corrupt value is never silently rewritten into a more "reasonable" form, because that would destroy user data. Instead, reading rejects the whole payload, records a startup warning flag, and returns either an empty collection or safe defaults so that the UI remains functional but clearly degraded.

This document also covers the newly added `ACTIVITIES_STORAGE_KEY`, whose literal name is `acta-diurna.activities.v1`. It stores saved activity bookmarks (title plus notes) as `{ version: 1, items: [...] }`, independently of the plans/training record stream carried by `PLANS_STORAGE_KEY` and its deprecated `LEGACY_PLANS_STORAGE_KEY` fallback.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L5-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L38-L49)

## Storage Key Registry

| Key constant | Literal string | Declared in | Persistent data model | Consumer | Reader function | Validator / identity field |
|---|---|---|---|---|---|---|
| `PLANS_STORAGE_KEY` | `acta-diurna.plans.v1` | `src/scripts/app.js` | Planned trip entries forming `{ version: 1, items: [...] }` | Plan screen and save flow | `loadPlans`, `savePlans` | `isValidPlan`, identity `id` |
| `ACTIVITIES_STORAGE_KEY` | `acta-diurna.activities.v1` | `src/scripts/app.js` | Saved activity bookmarks (`id`, `title`, `notes`) forming `{ version: 1, items: [...] }` | Planner "use activity" flow | `loadSavedActivities`, `saveSavedActivities` | `isValidSavedActivity`, identity `id` |
| `LEGACY_PLANS_STORAGE_KEY` | `training-planner.scheduled-activities.v1` | `src/scripts/app.js` | Deprecated training-plan records, now read only for migration | Legacy plan readers | `readPlans` (fallback branch), `migrateLegacyPlans` | `isValidLegacyPlan`, identity `slotId` |
| `PREFERENCES_STORAGE_KEY` | `training-planner.user-preferences.v1` | `src/scripts/app.js` | Non-array `{ version: 1, location, equipment }` | Preferences panel | `loadUserPreferences` / `saveUserPreferences` | `isValidStoredPreferences` (no per-item gate) |
| `STONES_STORAGE_KEY` | `acta-diurna.stones.v1` | `src/scripts/app.js` | Private writing stones forming `{ version: 1, items: [...] }` | Writing pile and note saving | `loadStones`, `saveStones` | `isValidStoredStone`, identity `id` |
| `LOCALE_STORAGE_KEY` | `acta-diurna.locale.v1` | `src/scripts/app.js` | A single locale string such as `"en"` or `"es"` | Interface language switching | `loadLocale` / `changeLocale` | Lookup against the `locales` map from `locale.js` |
| `DRAFT_STORAGE_KEY` | `acta-diurna.draft.v1` | `src/scripts/app.js` | At most one checkpoint entry with id `"draft"` forming `{ version: 1, items: [...] }` | Writing screen auto-save | `loadDraftCheckpoint`, `keepDraftCheckpoint`, `clearDraftCheckpoint` | `isValidDraftCheckpoint`, identity `id` |
| `FIRE_STORAGE_KEY` | `acta-diurna.fire.v1` | `src/scripts/app.js` | Fire-log entries forming `{ version: 1, items: [...] }`, filtered at read time | Campfire screen log save | `loadFireLogs`, `pruneCooledFireLogs`, `saveFireLog` | `isValidFireLog`, identity `id` |

All constants live at file scope in `src/scripts/app.js`, immediately before the `mainScreens` and state declarations. No other module imports them; consumers access the same `app.js` exports and call the reader functions listed above.

### New row description — `ACTIVITIES_STORAGE_KEY`

`acta-diurna.activities.v1` holds merged, normalized copies of saved activity bookmarks. Each item carries exactly `id`, `title` and `notes`, produced by `normalizeSavedActivity({ id, title, notes })`, and compared for duplicates using `sameSavedActivity(left, right)` over those three fields. Backup payloads carry these merged copies in the envelope's `activities` field, validated by `mergeSavedActivities(current, incoming)` with `new Set(backup.activities.map((activity) => activity.id)).size !== backup.activities.length` as the identity uniqueness gate.

```mermaid
flowchart LR
    Activities["acta-diurna.activities.v1<br/>version 1 + items[]"] --> Item["{ id, title, notes }"]
    Item --> Validate["isValidSavedActivity:<br/>id string >0,<br/>title trimmed ≤160,<br/>notes ≤4000"]
    Validate --> Identity["identity = id<br/>Set uniqueness"]
```

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L5-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L42-L49)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L139)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L447-L472)

## Collection Envelope `{ version: 1, items: [...] }`

Every array-backed storage key serializes one object containing exactly two members:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `version` | number | Yes | Must equal `1`. Any other value causes rejection. |
| `items` | array | Yes | Array of raw item objects. Each element passes the per-item validator keyed by `identity`. |

The envelope is written only by the generic `updateStoredItems` helper, which serializes `{ version: 1, items }` when the returned array differs from the loaded array. Reading always goes through `readStoredItems`, which enforces the invariant chain described below.

This envelope is used for:

- Scheduled activities and saved activity bookmarks (`ACTIVITIES_STORAGE_KEY`)
- Training plans (`PLANS_STORAGE_KEY`)
- Stones (`STONES_STORAGE_KEY`)
- Draft checkpoints (`DRAFT_STORAGE_KEY`)
- Fire logs (`FIRE_STORAGE_KEY`)

Note that `DRAFT_STORAGE_KEY` is technically allowed to hold zero items; the business rule requiring exactly one checkpoint is enforced later by `isValidDraftCheckpoint` plus the caller consuming index `[0]`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L214-L256)

## Preferences Envelope `{ version: 1, location, equipment }`

The preferences key is **not** a collection envelope. `loadUserPreferences` reads the raw string, parses it once with `JSON.parse`, and delegates to `isValidStoredPreferences`, which checks:

| Field | Acceptable values | Constraint |
|---|---|---|
| `version` | number | Must equal `1` exactly. |
| `location` | `null` or a string present in `domain.locationLabels` | Coerced back onto the domain vocabulary. |
| `equipment` | `null` or a non-empty unique array of strings present in `domain.equipmentLabels` | Duplicate values are rejected, and only domain members are accepted. |

The reader deliberately returns a **shallow copy** of the saved `equipment` array through `[...parsedValue.equipment]`, so downstream mutations cannot mutate stored data if storage were ever exposed elsewhere. On validation failure, the reader throws so the surrounding `try/catch` can set `startupPreferencesWarning = "warning.preferencesRead"` and return `getDefaultUserPreferences()`, whose shape is `{ location: null, equipment: null }`.

The writer round-trips only what survives validation: `JSON.stringify({ version: 1, ...preferences })`, where the spread operator preserves whatever `location` and `equipment` the caller supplied — including their exact `null` semantics.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L558-L610)

## Per-Key Consumer and Validator Analysis

### `ACTIVITIES_STORAGE_KEY` — Saved Activity Bookmarks

Validator signature: `isValidSavedActivity(activity)`.

Fields validated and their contract:

| Field | Check | Rationale |
|---|---|---|
| Top-level | Not `null` and truthy | Defensive guard against primitive entries. |
| `id` | String type and `length > 0` | Distinguishes an empty bookmark from a valid one; also the `Set` identity for uniqueness. |
| `title` | String type, `trim().length > 0`, full length ≤ 160 | Empty titles are discarded; long titles are truncated by the editor, this gate enforces the ceiling at persistence. |
| `notes` | String type, full length ≤ 4000 | Same discipline as stones and drafts; whitespace-only notes are allowed up to the limit, unlike `title`. |

Consumer responsibilities:

- `loadSavedActivities` calls `readStoredItems(ACTIVITIES_STORAGE_KEY, isValidSavedActivity, "id")`.
- `saveSavedActivities(update)` wraps mutations with the exclusive lock via `updateStoredItems`.
- `isActivityKept()` matches a pending `planDraft` by comparing `title` and `notes` against persisted entries.
- `readExpectedActivity(expected)` reloads the collection, compares each row with `sameSavedActivity`, and moves the selected candidate into `pendingUseActivity` when unchanged.

Identity: `id`. Note that this differs from the older `STORAGE_KEY` / legacy schedule model, where `slotId = date|time` was the deduplication key; here, `id` is a stable bookmark handle independent of calendar position.

```mermaid
flowchart TD
    Act(["Validate saved activity"]) --> Exists{"activity truthy ?"}
    Exists -->|"No"| False["Invalid"]
    Exists -->|"Yes"| IdCheck{"typeof id === string && id.length > 0 ?"}
    IdCheck -->|"No"| False
    IdCheck -->|"Yes"| TitleCheck{"typeof title === string,<br/>trim() length > 0, length <= 160 ?"}
    TitleCheck -->|"No"| False
    TitleCheck -->|"Yes"| NotesCheck{"typeof notes === string, length <= 4000 ?"}
    NotesCheck -->|"Yes"| True["Valid"]
    NotesCheck -->|"No"| False
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L110)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L139)

### `PLANS_STORAGE_KEY` — Plans (with Legacy Migration)

Validator signature: `isValidPlan(plan)` (declared in the plans authoring module, consumed here via `readStoredItems`).

Behavior differs from `ACTIVITIES_STORAGE_KEY` in three ways that matter for this page:

1. Its identity is also `id`, but each entry carries `id`, `title`, `date`, `time` and `notes` and is compared with `samePlan(left, right)` over all five fields.
2. `readPlans` first probes `PLANS_STORAGE_KEY`; if absent, it falls back to `LEGACY_PLANS_STORAGE_KEY` and reads with `isValidLegacyPlan` / `slotId`, then maps every row through `convertLegacyPlan` without touching the source key.
3. `legacyMigrationPending` is set during load and cleared after `migrateLegacyPlans` succeeds, so a failed migration does not leave the app in a permanently inconsistent state.

The migration itself runs inside `navigator.locks.request(LEGACY_PLANS_STORAGE_KEY, { mode: "exclusive" }, ...)`, acquires the legacy key's lock rather than the destination's, re-checks `window.localStorage.getItem(PLANS_STORAGE_KEY) !== null`, and replaces it only when still empty. If migration fails, the original legacy JSON is preserved untouched and `state.storageWarning = "warning.planMigration"` is surfaced.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L280-L346)

### `STONES_STORAGE_KEY` — Private Stones

Validator signature: `isValidStoredStone(stone)`.

Fields validated:

| Field | Constraint | Notes |
|---|---|---|
| Top-level | Truthy object reference | `stone && ...` short-circuit. |
| `id` | String type | Serves as both content identity and `new Set` uniqueness check. |
| `text` | String, trimmed length > 0, full length ≤ 4000 | Empty drafts and oversized notes are rejected. |
| `createdAt` | String parsable by `Date.parse` resulting in a finite timestamp | Blocks unparseable and `NaN` timestamps. |
| `kind` + `sourceId` | `kind === "own" && sourceId === null` OR `kind === "saved" && landings.some(...sourceId matches)` | Own stones carry no source; saved stones must match a registered landing. |

The domain-side landing lookup uses the local `landings` closure, not the exported landing list inside the writer. This means a stone referencing a landing currently absent from runtime configuration is rejected at load time even if the landing was present at export time.

Consumer responsibilities:

- `loadStones` → `readStoredItems(STONES_STORAGE_KEY, isValidStoredStone, "id")`
- `saveStones(update)` → `updateStoredItems(STONES_STORAGE_KEY, isValidStoredStone, "id", update)`
- `normalizeWritingStone` and `mergeWritingStones` shape exported stones independently and detect conflicts between existing and incoming stones.
- `renderStonesWarning` renders the per-feature warning banner derived from `state.stonesWarning`.

The `isWarmFireLog` filter described in the next section applies **only** to the fire key; stones are retained indefinitely in storage regardless of age.

```mermaid
flowchart TD
    Stone(["Validate stone"]) --> Exists{"stone truthy ?"}
    Exists -->|"No"| False["Invalid"]
    Exists -->|"Yes"| IdCheck{"typeof id === string ?"}
    IdCheck -->|"No"| False
    IdCheck -->|"Yes"| TextCheck{"typeof text === string,<br/>trim() length > 0, length <= 4000 ?"}
    TextCheck -->|"No"| False
    TextCheck -->|"Yes"| DateCheck{"createdAt parseable finite date ?"}
    DateCheck -->|"No"| False
    DateCheck -->|"Yes"| Kind{"kind === own && sourceId === null ?"}
    Kind -->|"Yes"| True["Valid"]
    Kind -->|"No"| SavedCheck{"kind === saved<br/>and sourceId lands in register ?"}
    SavedCheck -->|"Yes"| True
    SavedCheck -->|"No"| False
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L671-L678)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L671-L714)

### `DRAFT_STORAGE_KEY` — Single Draft Checkpoint

Validator signature: `isValidDraftCheckpoint(checkpoint)`.

Requirements:

| Requirement | Exact behavior |
|---|---|
| Exactly one row | Caller consumes `readStoredItems(...)[0] ?? null`; multiple rows are valid envelope-wise but only the first becomes the working checkpoint. |
| Identity | `checkpoint.id === "draft"` |
| Text presence | `typeof checkpoint.text === "string"`, trimmed length greater than zero, full length at most 4000 characters. |
| Timestamp | `typeof checkpoint.savedAt === "string"` and `Number.isFinite(Date.parse(checkpoint.savedAt))` — rejects `""`, `"invalid"`, `NaN`, `Infinity` and `undefined`-resolving dates. |
| Shape | Implicitly checked by the property accesses above. |

Additional helpers:

- `sameDraftCheckpoint(left, right)` compares only `text` and `savedAt`, ignoring structural identity, so two independently created checkpoints with identical content compare equal.
- `hasUncheckpointedDraft()` guards unsaved-work detection; it treats a failed `readStoredItems` as "dirty" rather than "clean", preventing accidental loss after a storage error.
- `keepDraftCheckpoint` rejects writes where `sameDraftCheckpoint(current[0] ?? null, expected)` fails, surfacing `draft-changed` when another tab or action already changed the checkpoint.
- `clearDraftCheckpoint(expected)` deletes the row only when its content still matches the expected snapshot, avoiding races between save and checkpoint clearance.

Consumer responsibilities:

- `loadDraftCheckpoint` initializes `initialDraftCheckpoint` and catches errors to mark `draftReadable = false` and `startupDraftWarning = "warning.draftRead"`.
- `saveDraftCheckpoint` is the primary write path gated behind `state.draftReadable` and the 4000-character editor limit.
- `clearDraftCheckpoint` runs during the post-save cleanup after a stone is committed.
- `renderDraftWarning` surfaces the failure message through a `role="alert"` paragraph.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L348-L377)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L400-L429)

### `FIRE_STORAGE_KEY` — Fire Logs

Validator signature: `isValidFireLog(log)`.

Fields validated:

| Field | Constraint | Rationale |
|---|---|---|
| Top-level | Not `null` | Strict null check unlike stones. |
| `id` | String with length > 0 | Rejects empty or missing identifiers outright. |
| `text` | String, trimmed length > 0, full length ≤ 4000 | Same draft-stone discipline. |
| `createdAt` | String with finite `Date.parse` result | Needed for window arithmetic. |

**Important nuance:** The age constraint is *not* part of `isValidFireLog`. It lives in the separate predicate `isWarmFireLog(log, now = Date.now())`, defined as `now - Date.parse(log.createdAt) < FIRE_WINDOW_DAYS * 86400000` with `FIRE_WINDOW_DAYS = 7`. This distinction is significant: an entry older than seven days is still a valid envelope item and can be preserved by export/import, but it will never appear in the default fire log view.

Two read-time filters exist:

- `loadFireLogs` chains `.filter((log) => isWarmFireLog(log))` so the visible list shrinks as entries cool.
- `pruneCooledFireLogs` writes back a shortened array using `updateStoredItems` with the `quiet: true` option, clearing neither `state.saving` busy flags nor the per-feature readability flag. If prune fails, only the console is logged; no warning flag changes.

Write paths:

- `saveFireLog` creates each entry via `crypto.randomUUID()` and prepends it, preserving insertion order.
- Resetting the campfire replaces the entire collection with `[]` and marks `fireReadable = true`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L717-L750)

### `PREFERENCES_STORAGE_KEY` — Single Object Preferences

Validator signature: `isValidStoredPreferences(value)`.

Contract table:

| Requirement | Behavior |
|---|---|
| `value === null || typeof value !== "object"` | Immediately returns `false`. |
| `location` | `null`, or a key present in `domain.locationLabels`. |
| `equipment` | `null`, or a non-empty array of strings, each present in `domain.equipmentLabels`, with `new Set(value.equipment).size === value.equipment.length`. |
| `version` | Must equal `1` exactly. |
| Extra fields | Not explicitly rejected by the validator, but `saveUserPreferences` overwrites the key with only `version`, `location` and `equipment`. |

Reader behavior:

- Missing key returns `getDefaultUserPreferences()`.
- Parsed value failing validation throws `Saved user preferences have an unexpected format.` and falls through to the catch block.
- Catch block sets `startupPreferencesWarning = "warning.preferencesRead"` and returns the defaults.

Writer behavior:

- `saveUserPreferences` catches only synchronous `localStorage.setItem` exceptions, logging to the console and setting `state.preferencesWarning = "warning.preferencesSave"`.
- The promise-returning `saveUserPreferences` is not awaited in the examined callers, so persistence failures do not interrupt the preference change in flight.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L546-L610)

### `LOCALE_STORAGE_KEY` — Interface Locale

This key is fundamentally different from the others: it stores a plain string, not an envelope.

- `loadLocale` fetches the value, returns it unchanged only if `Object.prototype.hasOwnProperty.call(locales, saved)` holds, otherwise returning `"en"`.
- The `catch` handler assigns `startupLocaleWarning = "locale.readWarning"` and returns `"en"`.
- `changeLocale(locale)` gates on `!state.saving` and `locales[locale]` existence, then writes and clears `state.localeWarning`. Write failures surface `locale.saveWarning` instead.

There is no per-item validator and no array, so the general `readStoredItems` pipeline is not involved here.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L190)

## Validation Pipeline in `readStoredItems`

`readStoredItems(key, validateItem, identity)` is the shared admission gate for every collection key except preferences and locale. Its stages execute strictly left to right:

| Stage | Input | Pass condition | Failure consequence |
|---|---|---|---|
| 1 — Null guard | `window.localStorage.getItem(key)` | Returns early with `[]` when the key is absent. | Safe empty collection; nothing else happens. |
| 2 — Parse | `JSON.parse(raw)` | Produces a stable object. | Throws; propagated upward to the calling reader's `try/catch`. |
| 3 — Version gate | `saved?.version !== 1` | Requires exactly `1`. Optional chaining permits undefined without a `TypeError`. | Throws `"Saved data has an unexpected format."`. |
| 4 — Shape gate | `!Array.isArray(saved.items)` | Requires a genuine array. | Throws. |
| 5 — Per-item validator | `!saved.items.every(validateItem)` | Every entry satisfies its feature validator. | Throws. |
| 6 — Uniqueness gate | `new Set(...map(identity)).size !== saved.items.length` | No duplicate identity values. | Throws. |
| 7 — Success | All gates pass | Return `saved.items`. | — |

The uniqueness check is evaluated only after `validateItem`, so a malformed item throws before duplicates matter. Because the gate throws rather than repairing, corrupted payloads leave the original raw bytes untouched in storage forever — the browser retains the broken JSON until it is explicitly overwritten by a successful fresh write.

The `identity` parameter is a string key name:

| Storage key | `identity` value |
|---|---|
| `ACTIVITIES_STORAGE_KEY` | `"id"` |
| `PLANS_STORAGE_KEY` | `"id"` |
| `LEGACY_PLANS_STORAGE_KEY` | `"slotId"` (migration branch only) |
| `STONES_STORAGE_KEY` | `"id"` |
| `DRAFT_STORAGE_KEY` | `"id"` |
| `FIRE_STORAGE_KEY` | `"id"` |

Because `DRAFT_STORAGE_KEY` expects at most one checkpoint, its identity is `"id"` and validators enforce `id === "draft"`. The uniqueness gate therefore accepts a single-row collection, and a second row with the same id fails identically to any other duplicate.

`updateStoredItems(key, validateItem, identity, update, { quiet })` re-invokes `readStoredItems` under `navigator.locks.request(key, { mode: "exclusive" })`, reads the latest items through the same validator chain, runs the caller-supplied `update(current)` transform, and serializes `{ version: 1, items }` only when the transformed array is referentially unequal to the loaded array. The `quiet` flag suppresses the `aria-busy` instrumentation while still mutating storage.

```mermaid
sequenceDiagram
    participant Caller as "Reader function"
    participant Locked as "updateStoredItems"
    participant Store as "window.localStorage"
    participant Guard as "readStoredItems"

    Caller->>Locked: request(key, validateItem, identity, update)
    Locked->>Store: getItem(key)
    Store-->>Guard: raw string or null
    alt raw is null
        Guard-->>Locked: []
        Locked-->>Caller: update([]) then serialize
    else raw present
        Guard->>Guard: JSON.parse(raw)
        Guard->>Guard: version === 1
        Guard->>Guard: Array.isArray(items)
        Guard->>Guard: every item passes validateItem
        Guard->>Guard: Set identity sizes match
        alt all pass
            Guard-->>Locked: items array
            Locked->>Store: setItem(JSON.stringify(version 1 envelope))
            Locked-->>Caller: updated items
        else gate fails
            Guard-->>Locked: throw
            Locked-->>Caller: propagate storage-read-unavailable or original error
        end
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L214-L256)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L214-L256)

## Backup, Export and Restore: `acta-diurna-backup` v3 and `acta-diurna-writing` v1 Envelopes

Acta Diurna publishes two related transfer documents. Both are temporary envelopes and both ultimately produce flat arrays that are merged into the owning collections through `updateStoredItems` with the corresponding per-item validator.

### Written shapes

`createBackup` builds a **`acta-diurna-backup` v3** envelope (aliased through the existing export code path):

| Field | Type | Source | Validation at restore time |
|---|---|---|---|
| `format` | string literal | Constant `"acta-diurna-backup"` | `backup.format === "acta-diurna-backup"` and `backup.version === 3` |
| `version` | number | Constant `3` | Recognized alongside `2`. |
| `exportedAt` | ISO date string | `new Date().toISOString()` | String plus finite `Date.parse` |
| `stones` | array | Current stones collection | `Array.isArray` plus `isValidStoredStone` on each, plus unique `id` set |
| `checkpoint` | object or null | First draft row, or `null` | When non-null, must satisfy `isValidDraftCheckpoint` |
| `plans` | array | Current plans collection | `Array.isArray`, `isValidPlan` on each, unique `id` |
| `activities` | array | Current `savedActivities` | `Array.isArray`, `isValidSavedActivity` on each, unique `id`; included only when `backup.version === 3` |
| `sources` | array | Registered landings whose ids appear among the stones' `sourceId`s | Array of objects with string `id`, `title`, `author`, `url` |

The `stones` array is first normalized through `normalizeWritingStone`, which projects `{ id, kind, sourceId, text, createdAt }`. The `activities` array is first normalized through `normalizeSavedActivity`, which projects `{ id, title, notes }`. In both cases, anything beyond the projected fields is invisible to backups.

`acta-diurna-writing` v1 is a reduced variant used when importing writing artifacts separately from full backups:

| Field | Type | Source | Validation at restore time |
|---|---|---|---|
| `format` | string literal | Constant `"acta-diurna-writing"` | `backup.format === "acta-diurna-writing"` and `backup.version === 1` |
| `version` | number | Constant `1` | Matches exactly. |
| `exportedAt` | ISO date string | `new Date().toISOString()` | String plus finite `Date.parse` |
| `stones` | array | Current stones collection | `Array.isArray` plus `isValidStoredStone` on each, plus unique `id` set |
| `checkpoint` | object or null | First draft row, or `null` | When non-null, must satisfy `isValidDraftCheckpoint` |
| `sources` | array | Registered landings whose ids appear among the stones' `sourceId`s | Array of objects with string `id`, `title`, `author`, `url` |

### Parsed and merged output

`parseBackup(text)` rejects the whole payload unless:

- The raw text parses as JSON.
- The combination of `format` and `version` is one of: `acta-diurna-writing` v1, `acta-diurna-backup` v2, or `acta-diurna-backup` v3.
- `exportedAt` is a parseable date string.
- `stones` is an array with every entry passing `isValidStoredStone` and unique ids.
- `checkpoint`, when present, passes `isValidDraftCheckpoint`.
- `sources` is an array of objects with string members `id`, `title`, `author`, `url`.
- For backup v2/v3: `plans` is an array with every entry passing `isValidPlan` and unique ids.
- For backup v3 additionally: `activities` is an array with every entry passing `isValidSavedActivity` and unique ids.

On success it returns a flattened record:

| Field | Value |
|---|---|
| `stones` | `backup.stones.map(normalizeWritingStone)` |
| `checkpoint` | `{ id: "draft", text: backup.checkpoint.text, savedAt: backup.checkpoint.savedAt }` when present, otherwise `null` |
| `plans` | `backup.plans.map(normalizePlan)` (empty array when unsupported format) |
| `activities` | `backup.activities.map(normalizeSavedActivity)` (empty array when unsupported format) |
| `hasPlans` | Whether plans could be restored |
| `hasActivities` | Whether activities could be restored |

Conflict resolution:

- `mergeWritingStones(current, incoming)` builds a `Map` keyed by `stone.id`. New ids are appended; existing ids are rejected with `backup-stone-conflict` if any of `kind`, `sourceId`, `text`, `createdAt` differs. Equal-id stones with identical fields are ignored.
- `mergePlans(current, incoming)` compares all five plan fields through `samePlan`; mismatches raise `backup-plan-conflict`.
- `mergeSavedActivities(current, incoming)` compares `id`, `title` and `notes` through `sameSavedActivity`; mismatches raise `backup-activity-conflict`.
- `restoreWritingStones` reports `backup.oneStoneRestored` or `backup.stonesRestored`. Errors surface as `backup.invalid`, `backup.fileReadFailed`, `backup.stoneConflict`, `backup.lock`, `backup.unreadable` or `backup.restoreFailed`.
- `restorePlanning` / `restorePlans` report counts through `backup.onePlanRestored` / `backup.plansRestored` and fail with `backup.planConflict`, `backup.migration-failed` and the standard lock/read messages.
- `restoreSavedActivities` reports `backup.oneActivityRestored` / `backup.activitiesRestored` and fails with `backup.activityConflict` on mismatch.
- `restoreWritingCheckpoint` allows restoring into an empty draft store, refuses restoration when an existing checkpoint differs from the backed-up one (`backup-draft-conflict`), and restores into `state.draft` only when the current draft is empty.

Because the parser validates imported stones with `isValidStoredStone`, a landing id that no longer exists at restore time invalidates every stone carrying that id — even if the stones themselves are otherwise well-formed. Because `isValidSavedActivity` is applied to imported `activities`, entries with blank titles or oversized notes are dropped entirely from the restored collection rather than being silently corrected.

```mermaid
flowchart TD
    File["Reading file text"] --> ParseTry{"JSON.parse succeeds ?"}
    ParseTry -->|"No"| Invalid["backup-invalid"]
    ParseTry -->|"Yes"| Format{"format/version recognized ?"}
    Format -->|"No"| Invalid
    Format -->|"Yes"| ExportDate{"exportedAt is parseable date string ?"}
    ExportDate -->|"No"| Invalid
    ExportDate -->|"Yes"| Items{"stones array, every stone valid,<br/>unique ids ?"}
    Items -->|"No"| Invalid
    Items -->|"Yes"| CheckpointCheck{"checkpoint null or isValidDraftCheckpoint ?"}
    CheckpointCheck -->|"No"| Invalid
    CheckpointCheck -->|"Yes"| SourcesCheck{"sources array of string-member objects ?"}
    SourcesCheck -->|"No"| Invalid
    SourcesCheck -->|"Yes"| Optional{"backup v2 or v3?<br/>plans valid + unique ids ?"}
    Optional -->|"No (v2/v3)"| Invalid
    Optional -->|"Yes"| Optional2{"backup v3?<br/>activities valid + unique ids ?"}
    Optional2 -->|"No (v3)"| Invalid
    Optional2 -->|"Yes"| Normalize["Normalize stones, plans and activities"]
    Normalize --> Merge{"Merge or conflict ?"}
    Merge -->|"Conflict"| Conflict["backup-*-conflict"]
    Merge -->|"OK"| Result["Flattened stones, plans and activities"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L434-L472)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L434-L472)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L575-L665)

## Failure Contract and Degraded State Flags

The failure contract is uniform across every reader: **do not corrupt or overwrite surviving data**, and expose degradation through explicit flags.

### Startup warning variables

| Variable | Set by | Initial value | Semantics |
|---|---|---|---|
| `startupStorageWarning` | `loadPlans` | `null` | Indicates the trained-activities plan collection could not be loaded. |
| `startupActivitiesWarning` | `loadSavedActivities` | `null` | Indicates the saved-activities collection could not be loaded. |
| `startupStonesWarning` | `loadStones` | `null` | Indicates private stone storage could not be read. |
| `startupLocaleWarning` | `loadLocale` catch path | `null` | Indicates language preference could not be read. |
| `startupDraftWarning` | `loadDraftCheckpoint` | `null` | Indicates the draft checkpoint envelope is unreadable. |
| `startupFireWarning` | `loadFireLogs` | `null` | Indicates fire logs could not be read. |

These six booleans start as `null` and become localized translation keys once a failure is detected. They are wired into the initial `state` object as `storageWarning`, `savedActivitiesWarning`, `stonesWarning`, `localeWarning` and `draftWarning`; there is no separate `localeWarning` field because locale handling is split between `state.localeWarning` and these flags.

### Per-feature readability flags

| Flag | Set to `false` by | Set to `true` by | UI effect |
|---|---|---|---|
| `plansReadable` | `loadPlans` | Successful plan save/update, retry routes that reload `PLANS_STORAGE_KEY` | Disables planned-activity operations and shows `planRead` variants. |
| `activitiesReadable` | `loadSavedActivities` | Successful saved-activity save/update, retry routes that reload `ACTIVITIES_STORAGE_KEY` | Disables the "use activity" button and shows `warning.activitiesRead`. |
| `stonesReadable` | `loadStones` | Successful save or retry path | Disables the note submit button and keep actions until recovery. |
| `draftReadable` | `keepDraftCheckpoint` on storage-read failure, `hasUncheckpointedDraft` fallback | Successful checkpoint save, restore path | Disables checkpoint controls and alters dirty-state detection. |
| `fireReadable` | `loadFireLogs` | Successful fire log save or reset | Disables the campfire save button. |

The `activitiesReadable` flag is the additional signal introduced alongside the new book-marked activities stream. It governs the planner's activity reuse controls specifically and appears as disabled attributes on concrete buttons such as the "use activity" selector, mirroring the existing `bookingsReadable`/`plansReadable` pattern.

### Route-based recoverability

Certain navigation paths attempt to re-read the relevant collection after a prior failure, mapping transient `storage-read-unavailable` conditions back to readable state while preserving a transient warning banner:

- The route handling saved activities reads `ACTIVITIES_STORAGE_KEY` again and clears `state.savedActivitiesWarning` when recovery succeeded.
- The route handling plans reads `PLANS_STORAGE_KEY` again and clears `state.storageWarning` only when the previous warning was exactly `warning.planRead`.
- The route handling stones reads `STONES_STORAGE_KEY` again and clears `state.stonesWarning` when recovery succeeded.
- The route handling fire logs reads `FIRE_STORAGE_KEY` again, filtering warm logs, and clears `state.fireWarning` only when it previously held `warning.fireRead`.

Not all readers perform a post-navigate retry: `loadDraftCheckpoint` and `loadUserPreferences` initialize state only once at module bootstrap, so recovering from a fully unavailable storage backend during navigation depends on page reload or an explicit reimport operation.

### Error messages surfaced by the validation and lock layers

| Condition | Thrown message | Where it is translated to a user-facing key |
|---|---|---|
| Corrupt or unexpected envelope | `Saved data has an unexpected format.` | `draftChanged`, `planRead`, `stonesRead`, `fireRead`, `preferencesRead`, `activitiesRead` depending on the reader. |
| Exclusive lock acquisition failed | `storage-lock-unavailable` | `warning.draftLock`, `warning.stonesLock`, `warning.fireLock`, `warning.activitiesLock`. |
| Read under lock failed | `storage-read-unavailable` | Marks `activitiesReadable`, `draftReadable`, `stonesReadable` or `fireReadable` false and maps to `warning.activitiesRead` / `warning.draftRead` / `warning.stonesRead` / `warning.fireRead`. |
| Concurrent checkpoint modification | `draft-changed` | `warning.draftChanged`. |
| Conflicting imported stone id | `backup-stone-conflict` | `backup.stoneConflict`. |
| Conflicting imported plan id | `backup-plan-conflict` | `backup.planConflict`. |
| Conflicting imported activity id | `backup-activity-conflict` | `backup.activityConflict`. |
| Import failed entirely | `backup-invalid` | `backup.invalid`. |
| Draft import conflicts with existing checkpoint | `backup-draft-conflict` | `backup.draftConflict`. |
| Preference serialization error | Caught synchronously | `warning.preferencesSave`. |

### What stays untouched

Every failure path either returns a safe default array, returns `getDefaultUserPreferences()`, or returns `null`/`"en"` — none of these assignments write to `localStorage`. The original malformed JSON remains byte-for-byte in the browser's origin-scoped store until a later successful write path intentionally replaces it.

```mermaid
flowchart TD
    LoadCall([Load storage key]) --> Try{"try block"}
    Try -->|"readStoredItems throws"| Catch["console.error,<br/>set startup*Warning,<br/>return empty or default"]
    Try -->|"updateStoredItems throws"| UpdateCatch["console.error,<br/>set per-feature flag false,<br/>return boolean failure"]
    Try -->|"success"| ClearFlag["Clear per-feature warning,<br/>mark readable true"]
    UpdateCatch --> Degrade["UI disables affected controls"]
    Catch --> Degrade
    ClearFlag --> Available["UI enables controls normally"]
```

[No sources needed since this diagram shows a conceptual degradation contract, not a specific class or method body.]

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L38-L49)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L139)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L546-L610)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L575-L665)

## Before/After Examples for Malformed Entries

The examples below describe what the browser actually contains before failure and what the application does afterward.

### Example 1 — Missing `ACTIVITIES_STORAGE_KEY`

Before: no `acta-diurna.activities.v1` entry exists.

What happens:

1. `window.localStorage.getItem("acta-diurna.activities.v1")` returns `null`.
2. `readStoredItems` returns `[]` immediately.
3. `loadSavedActivities` sets `activitiesReadable = false` and `startupActivitiesWarning = "warning.activitiesRead"`.

After: the planner screen loads with zero saved activities. No data is written back, and the status region carries the `warning.activitiesRead` marker until a route-specific retry succeeds.

### Example 2 — Unexpected `version` in activities

Before:

`acta-diurna.activities.v1` contains `{"version": 2, "items": [{"id":"hike","title":"Morning hike","notes":""}]}`.

What fails: Stage 3 of `readStoredItems`, `saved?.version !== 1`.

After: the original JSON is still present in `localStorage`. `activitiesReadable` is `false`, `startupActivitiesWarning` is `"warning.activitiesRead"`, and the UI offers the degraded planner view. Only an explicit write through `updateStoredItems` would replace it, and the write requires a new valid `update` transformer.

### Example 3 — `items` is an object instead of an array

Before:

`acta-diurna.stones.v1` contains `{"version": 1, "items": {"id": "abc","text": "note"}}`.

What fails: Stage 4, `!Array.isArray(saved.items)`.

After: `stonesReadable = false`, `startupStonesWarning = "warning.stonesRead"`, and the stone load returns `[]`. The malformed object remains intact for later inspection.

### Example 4 — Blank title in a saved activity

Before:

`acta-diurna.activities.v1` contains `{"version":1,"items":[{"id":"x","title":"","notes":"something"}]}`.

What fails: Stage 5, `activity.title.trim().length > 0` evaluates to `false`.

After: `activitiesReadable = false`, `startupActivitiesWarning = "warning.activitiesRead"`, and the entire envelope is rejected — the valid-looking entry is not partially repaired. The full envelope stays untouched.

### Example 5 — Duplicate activity id

Before:

`acta-diurna.activities.v1` contains `{"version":1,"items":[{"id":"dup","title":"First","notes":""},{"id":"dup","title":"Second","notes":""}]}`.

What fails: Stage 6, `new Set(items.map(i => i.id)).size` is `1` while `items.length` is `2`.

After: the collection is unreadable, `activitiesReadable` is `false`, and the warning flag is set. The duplicated envelope remains as-is.

### Example 6 — Saved stone referencing a deleted landing

Before:

`acta-diurna.stones.v1` contains a stone with `kind === "saved"` and `sourceId` pointing to a landing id not present in the current `landings` registry.

What fails: Stage 5, `landings.some((landing) => landing.id === stone.sourceId)` is `false`.

After: `stonesReadable = false` and `startupStonesWarning = "warning.stonesRead"`. Because the `landings` closure is closed at module load, this failure also affects stones referencing landings removed in a subsequent deployment.

### Example 7 — Multiple draft checkpoints

Before:

`acta-diurna.draft.v1` contains `{"version":1,"items":[{"id":"draft","text":"A","savedAt":"2026-01-01T00:00:00.000Z"},{"id":"draft","text":"B","savedAt":"2026-01-02T00:00:00.000Z"}]}`.

What fails: Stage 6, the two `id` values collide, producing a smaller `Set` than `items.length`.

After: `draftReadable = false`, `startupDraftWarning = "warning.draftRead"`, and `hasUncheckpointedDraft` treats unreadable state as dirty rather than clean, which encourages preservation during navigation.

### Example 8 — Fire log older than seven days

Before:

`acta-diurna.fire.v1` contains `{"version":1,"items":[{"id":"old","text":"campfire memory","createdAt":"2020-05-01T12:00:00.000Z"}]}`.

What succeeds: `readStoredItems` and `isValidFireLog` both pass because the age check is outside the validator.

What happens next: `isWarmFireLog` computes `now - Date.parse(log.createdAt)` against `7 * 86400000`, finds the gap too large, and filters the entry out of `loadFireLogs`.

After: the entry survives in `localStorage` and can be recovered by exporting/importing through `parseBackup`, but it is invisible in the default fire log view. `pruneCooledFireLogs` would remove it from storage on the next quiet write pass.

### Example 9 — Preferences envelope with duplicate equipment ids

Before:

`training-planner.user-preferences.v1` contains `{"version":1,"location":"home","equipment":["tent","tent"]}`.

What fails: Stage in `isValidStoredPreferences`, `new Set(value.equipment).size === value.equipment.length` evaluates `1 === 2`, so it returns `false`.

After: `loadUserPreferences` catches the thrown `"Saved user preferences have an unexpected format."`, sets `startupPreferencesWarning = "warning.preferencesRead"`, and returns `{ location: null, equipment: null }`. The original envelope remains in place.

### Example 10 — Fire log with empty id

Before:

`acta-diurna.fire.v1` contains `{"version":1,"items":[{"id":"","text":"something","createdAt":"2026-12-18T00:00:00.000Z"}]}`.

What fails: `isValidFireLog` rejects it immediately because `log.id.length > 0` is false.

After: `fireReadable = false`, `startupFireWarning = "warning.fireRead"`, and the log list is empty. The entry is not partially repaired.

### Example 11 — Acta Diurna backup with conflicting activity id

Before: `acta-diurna.activities.v1` already holds a bookmark with id `X`. The imported `acta-diurna-backup` v3 envelope also declares a bookmark with id `X` but different `title`.

What fails: `mergeSavedActivities` detects differing `title` or `notes` and throws `backup-activity-conflict`.

After: `state.backupWarning` becomes `backup.activityConflict`, no activities are merged, and the existing collection remains untouched.

### Example 12 — Plan migrated from legacy key without overwriting a destination

Before: `acta-diurna.plans.v1` is absent, but `training-planner.scheduled-activities.v1` holds legacy slot entries.

What happens: `readPlans` reads the legacy key, sets `legacyMigrationPending = true`, converts the rows to plans and returns them without writing. Later, `savePlans` invokes `migrateLegacyPlans`, which acquires the exclusive lock on `LEGACY_PLANS_STORAGE_KEY`, re-checks that `PLANS_STORAGE_KEY` is still null, migrates the data, and sets `plansReadable = true`.

After: the legacy JSON survives in the source key, and the destination key now holds `{ version: 1, items: [...] }` with `id` identities. A second migration invocation returns early because `legacyMigrationPending` is already falsified.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L139)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L280-L346)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L434-L472)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L575-L665)

## Browser Storage Model Implications

Acta Diurna relies entirely on `window.localStorage`, which imposes several constraints worth documenting explicitly.

### Same-origin isolation

Each key lives under the script's origin and path. A deployed page served from a different origin, host, or port cannot see these keys. Local development previews, staging domains and published production URLs each maintain completely independent copies. Sharing backups across origins requires manual export/import rather than direct storage access.

### No quota handling

`localStorage` allocates roughly 5–10 MB per origin depending on the browser, with no automatic eviction strategy. Acta Diurna does not poll `Storage.quota` or `Storage.remainingSpace`, and it does not throttle writes based on remaining capacity. Consequences of exhaustion include synchronous exceptions from `setItem`:

- `saveUserPreferences` catches the exception, logs it, sets `state.preferencesWarning = "warning.preferencesSave"`, and returns `false`.
- Writers under `updateStoredItems` propagate `storage-lock-unavailable` or rethrow the underlying exception; only callers that explicitly handle `storage-read-unavailable` translate it into a readability flag. Users may observe a stalled spinner followed by a console error if storage is suddenly full.

### No encryption or integrity protection

Values are plain JSON strings. Anyone with access to the browser developer tools can read and rewrite them. There is no checksum, HMAC or tamper evidence beyond the `version` gate, so a deliberate edit can bypass structural validation only up to the point where `version` and shape checks run. `isValidStoredPreferences` accepts additional properties but overwrites them on the next successful write, so unknown legacy fields are discarded.

### No cross-tab replication

`localStorage` events are synchronous and scoped. Acta Diurna registers a listener on `window` that watches `event.storageArea === window.localStorage` and responds only to `PLANS_STORAGE_KEY`, `ACTIVITIES_STORAGE_KEY`, `LEGACY_PLANS_STORAGE_KEY`, `STONES_STORAGE_KEY` and `FIRE_STORAGE_KEY`. Changing one tab does not trigger the same event handler in another tab, and the guarded refresh function exists only to reconcile visible state when `localStorage` emits a cross-frame notification. The comments in `updateStoredItems` are explicit: acquiring a lock makes the read/write pair atomic *within* the process, but "a fresh read alone still races other tabs." Cross-tab consistency therefore relies on the exclusive lock for write coordination and on the listener-plus-refresh path for eventual UI convergence.

### Clearing site data destroys everything

Every key except `PREFERENCES_STORAGE_KEY` follows the collection envelope; clearing site data removes all seven keys simultaneously. The application has no confirmation prompt, no undo history and no migration registry for migrated keys. The safest recovery path is importing an exported `acta-diurna-backup` v3 or `acta-diurna-writing` v1 artifact before clearing site data.

### Event delivery caveats

The storage-event listener is attached once and inspects `event.key`, so custom keys or extensions added to future writers must be added to that comparison list to participate in visibility refresh. Omitting a new key from the list means other tabs will not redraw when it changes — the inclusion of `ACTIVITIES_STORAGE_KEY` is therefore necessary so changes made by one tab reflect in the planner of another tab.

```mermaid
flowchart LR
    TabA["Tab A write"] --> Lock["navigator.locks exclusive key"]
    Lock --> WriteLocal["localStorage.setItem"]
    WriteLocal --> Emit["storage event dispatched"]
    Emit --> Listener["window storage listener"]
    Listener --> Refresh["refreshVisibleState"]
    TabB["Tab B"] -.->|"does not receive event handler automatically"| WaitEvent["waits for storage event"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L214-L256)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1644-L1644)

[No further sources needed because this subsection describes platform semantics, not additional code structure.]

## Summary Checklist

| Check | Expected behavior |
|---|---|
| Missing key | Reader returns `[]` or default; no write occurs. |
| Wrong `version` | Entire payload rejected; original bytes preserved. |
| Non-array `items` | Rejected at stage 4 with immediate exception propagation. |
| Failing per-item validator | Rejected before the uniqueness gate. |
| Duplicate identity | Rejected at stage 6; `new Set(...).size` comparison drives the assertion. |
| Valid but stale fire log | Passes validation, excluded by `isWarmFireLog` at read time. |
| Preferences duplicate equipment | Rejected by the uniqueness check on `equipment`; defaults substituted. |
| Corrupted collection | `startup*Warning` becomes a localized key; per-feature readability flag becomes `false`; UI disables the associated controls. |
| Lock contention | Thrown as `storage-lock-unavailable`; converted to `*Lock` warnings. |
| Read under lock failure | Thrown as `storage-read-unavailable`; converted to `*Read` readability flags. |
| Draft mismatch | Detected by `sameDraftCheckpoint`; mapped to `draft-changed`. |
| Export/import conflict | Reported as `backup-stone-conflict`, `backup-plan-conflict` or `backup-activity-conflict`. |
| Quota exhausted | `localStorage.setItem` throws synchronously; handled per writer. |
| Clear site data | All seven keys disappear instantly; import the written envelope first. |
| Legacy plan present | `readPlans` falls back to `LEGACY_PLANS_STORAGE_KEY`; `migrateLegacyPlans` upgrades without destroying source. |
| New activities key added | `ACTIVITIES_STORAGE_KEY` participates in cross-tab refresh, carries merged `activities` in backup v3, and is covered by `activitiesReadable` plus `startupActivitiesWarning`. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L5-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L105-L139)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L214-L256)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L280-L346)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L434-L472)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L546-L610)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L575-L665)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1644-L1644)