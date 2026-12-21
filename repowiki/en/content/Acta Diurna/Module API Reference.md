# Module API Reference

**Referenced Files in This Document**
- src/scripts/domain.js
- src/scripts/locale.js
- src/scripts/weekly-summary.js
- src/scripts/app.js
- tests/reliability.test.mjs

## Table of Contents

1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion
10. Appendix: Persistence Key Constants

## Introduction

This document describes the internal module contracts consumed by the Acta Diurna prototype’s static application. It focuses on four JavaScript modules under `src/scripts`:

- `src/scripts/domain.js` — training planning data, lookup helpers, and weekly-awareness calculation.
- `src/scripts/locale.js` — locale registry, messages, and translation function.
- `src/scripts/weekly-summary.js` — HTML rendering for the weekly activity summary.
- `src/scripts/app.js` — runtime state, storage operations, routing, backup handling, and rendering driver.

These exports are intentionally not a published third-party API. They are an internal interface for a prototype whose signatures may evolve as the application matures. The test harness at `tests/reliability.test.mjs` treats this surface as the contract it exercises: it imports `state`, `t`, `changeLocale`, `readRoute`, `createWritingBackup`, `parseWritingBackup`, `pruneCooledFireLogs`, `formatTime`, `getAvailableTimeSlots`, `getTimeSlot`, and `render`.

A key design boundary is that most storage mutations are serialized through Web Locks so that multiple browser tabs can update stones, plans, drafts, or fire logs without silently overwriting one another. Storage failures do not erase unreadable persisted data; instead, they mark the relevant `*Readable` flag and surface localized warnings.

## Project Structure

The relevant source files form a small layered arrangement:

```mermaid
graph TB
    app["app.js<br/>State, I/O, routing, render"] --> domain["domain.js<br/>Activities, labels, recommendations"]
    app --> locale["locale.js<br/>Locales, messages, translate"]
    app --> weekly["weekly-summary.js<br/>Weekly section markup"]
    tests["reliability.test.mjs<br/>Module import contract"] --> app
    domain --> localesOnly["uses only label objects<br/>(no reverse imports)"]
    weekly --> app
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L55)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L266-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L3)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L578-L589)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L8)

The application entry point `src/index.html` loads the bundled scripts. The static package contains exactly `scripts/app.js`, `scripts/domain.js`, `scripts/locale.js`, and `scripts/weekly-summary.js`, which matches the cross-import graph above.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L8)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L18-L35)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L32)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1997-L2038)

## Core Components

| Module | Primary purpose | Internal consumers |
|---|---|---|
| `domain.js` | Training activity catalog, date keys, weekly awareness, and recommendation scoring | `app.js` |
| `locale.js` | Supported locales and UI message catalogue with `{name}` interpolation | `app.js`, translation consumer code |
| `weekly-summary.js` | Validates and renders a weekly summary card | `app.js` planner screen |
| `app.js` | Application state, persistence, routing, UX flow, and DOM rendering | Test harness and event handlers inside the same module |

The internal dependency direction is one-way: `app.js` imports from `domain.js`, `locale.js`, and `weekly-summary.js`. Neither `domain.js` nor `locale.js` depends back on `app.js`.

## Architecture Overview

The runtime behaves like a local tab-state model around three persistent collections plus user preferences and draft state:

```mermaid
sequenceDiagram
    participant User as "User"
    participant App as "app.js"
    participant Domain as "domain.js"
    participant Locale as "locale.js"
    participant Weekly as "weekly-summary.js"
    participant Storage as "localStorage + Web Locks"

    User->>App: Navigate or choose activity
    App->>Domain: localDateKey() / startOfWeek() / getRecommendations()
    Domain-->>App: Date keys, weekly count, scores
    App->>Locale: t(key, values)
    Locale-->>App: Interpolated message
    App->>Weekly: renderWeeklySummary(weeklyAwareness, guidance, heading)
    Weekly-->>App: Validated HTML fragment
    App->>Storage: updateStoredItems(key, validator, identity, update)
    Storage-->>App: Updated or unchanged items
    App->>App: render()
    App->>App: statusRegion.textContent = warning or notice
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L112)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L134-L196)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L620-L702)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L142-L186)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L578-L589)

The most important architectural guarantee is defensive persistence. A stored value is rejected if its schema is malformed, if item identities are duplicated, or if validation fails. The existing content is then preserved rather than replaced, while `state.stonesWarning`, `state.storageWarning`, or the appropriate draft/fire warning reflects the failure mode.

## Detailed Component Analysis

### `src/scripts/domain.js` Export Contract

The module returns a frozen object named `trainingPlannerDomain`. Its bindings fall into three groups: descriptive data, date/time helpers, and scheduling computations.

#### Descriptive Data Bindings

| Binding | Type shape | Purpose | Representative usage |
|---|---|---|---|
| `activityGroups` | Array of `{ name: string, activities: Activity[] }` | Groups planable activities by theme. The example uses `"group.outdoors"` and `"group.low"`. | Imported destructured by `app.js` as `domain.activityGroups`. |
| `activities` | Flattened `Activity[]` | All activities produced by expanding `activityGroups`. | Used to build `activityById`. |
| `activityById` | `Map<string, Activity>` | Fast lookup by activity identifier. | Implemented as `new Map(activities.map((activity) => [activity.id, activity]))`. |
| `recommendationTieOrder` | String array of activity IDs | Breaks ties between equal recommendation scores independent of display language. | Uses `["cross-trainer", "cycle", "bodyweight", "walk"]`. |
| `energyLabels` | Object mapping energy value to message key | Energy-level dictionary. Keys are `low`, `normal`, and `high`. | Consumed indirectly for preference and matching logic elsewhere. |
| `locationLabels` | Object mapping location value to message key | Location dictionary with `indoors` and `outdoors`. | Imported and read as an object in `app.js`. |
| `equipmentLabels` | Object mapping equipment identifier to message key | Equipment dictionary containing `bike` and `cross-trainer`. | Used both by labels and by validation. |
| `energyLevels` | `Set<string>` | Validation set for legal energy levels. Created from `Object.keys(energyLabels)`. | Enforces `low`, `normal`, `high`. |
| `locations` | `Set<string>` | Validation set for legal locations. Created from `Object.keys(locationLabels)`. | Enforces `indoors`, `outdoors`. |
| `equipmentTypes` | `Set<string>` | Validation set for permitted equipment identifiers. Created from `Object.keys(equipmentLabels)`. | Guards required equipment and available equipment arrays. |
| `contextMatchBonuses` | Object mapping match factor to numeric weight | Weights used when computing recommendation bonus. Contains `energy: 2`, `location: 1`, and `equipment: 1`. | Accumulated by context-match bonus logic. |
| `slotDefinitions` | Array of `{ weekdayOffset: number, time: string }` | Base calendar slots across a week. Defaults include five weekday definitions. | Expanded into ten future slots during availability generation. |

Each exported data binding except `activityById` is a plain constant or frozen container. `activityById` wraps activities in a `Map` because callers need `O(1)` existence checks. `recommendationTieOrder` exists specifically so recommendation ordering does not vary when the interface language changes.

Invariants enforced by these validation sets:

- An activity’s `energyLevel` should be one of `energyLevels`.
- An activity’s `location` should be one of `locations`.
- An activity’s `requiredEquipment` should belong to `equipmentTypes`.
- Per-user `equipment` should contain only values from `equipmentTypes`.
- Preference values outside `locationLabels` or `equipmentLabels` are considered invalid by `isValidStoredPreferences`.
- Unknown comparisons produce `"unknown"`, mismatching known values produce `"mismatch"`, and exact matches produce `"match"`.

#### Date and Week Helpers

| Function | Parameters | Return type | Behavior |
|---|---|---|---|
| `localDateKey(date)` | `date: Date` | `string` in `YYYY-MM-DD` form padded to two-digit month and day. | Normalizes dates to stable keys suitable for sorting and storage. |
| `dateFromKey(dateKey)` | `dateKey: string` | `Date` constructed from split-and-parse year, month, and day. Month is passed as zero-indexed month. | Rounds-trips ISO-style date keys back into JavaScript dates. |
| `startOfWeek(date)` | `date: Date` | `Date` representing Monday of the same week. | Subtracts `(day + 6) % 7` days to always land on Monday. |
| `createTimeSlots(now)` | Optional `now: Date`, default `new Date()` | Future-oriented slot array. | Emits up to ten slots by walking `slotDefinitions`, skipping past `now`. Each slot has `id`, `date`, `time`, and `durationMinutes: 30`. |
| `getWeeklyAwareness(bookings, referenceDate?)` | `bookings: unknown`, optional `referenceDate: Date` | `{ activitiesThisWeek: number, label: string }` | Counts bookings in `[startOfWeek(referenceDate), end)` where each booking is an object with a `booking.date >= startKey && booking.date < endKey` string. Non-array input counts as zero. |
| `getWeeklyGuidance(summary)` | `summary: object` | `{ key: string, message: string }` | Throws `TypeError` when `activitiesThisWeek` is absent, non-integer, negative, or when `label` disagrees with `getWeeklyAwarenessLabel(summary.activitiesThisWeek)`. Returns singular “activity is” when the count equals one. |
| `getWeeklyAwarenessLabel(activitiesThisWeek)` | `activitiesThisWeek: number` | String category label | Maps `0 → "Open Horizon"`, `1–2 → "Light Activity"`, `3–4 → "Steady Activity"`, `5–6 → "High Activity"`, otherwise `"Full Week"`. |

The `getWeeklyGuidance` contract is stricter than `getWeeklyAwareness`. Callers must first create the summary with `getWeeklyAwareness` before using it with `getWeeklyGuidance`.

The public API surface returned by `trainingPlannerDomain` is intentionally narrower than all defined functions. `getEquipmentMatch`, `compareMatch`, `getMatchFactors`, `getContextMatchBonus`, and `getRecommendations` exist internally but are not re-exported. Likewise, `getWeeklyAwarenessLabel` is not included even though `getWeeklyGuidance` calls it internally.

```mermaid
classDiagram
    class TrainingPlannerDomain {
        +Array activityGroups
        +Array activities
        +Map activityById
        +Array~string~ recommendationTieOrder
        +Object energyLabels
        +Object locationLabels
        +Object equipmentLabels
        +Set energyLevels
        +Set locations
        +Set equipmentTypes
        +Object contextMatchBonuses
        +Array slotDefinitions
        +string localDateKey(date)
        +Date dateFromKey(dateKey)
        +Date startOfWeek(date)
        +Array createTimeSlots(now)
        +object getWeeklyAwareness(bookings, referenceDate)
        +object getWeeklyGuidance(summary)
        +Activity getActivity(activityId)
        +array getRecommendations(timeSlot, userState)
    }
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L101)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L142-L186)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L210-L295)

Representative parameter shapes visible in the file:

- `Activity` entries include `id`, `name`, `durationMinutes`, `environment`, `equipment`, `requiredEquipment`, `location`, `energyLevel`, `description`, `equipmentReason`, and `icon`.
- `BookingsEntry` used by `getWeeklyAwareness` should have a `date` string; null and non-object entries are filtered safely.
- `TimeSlot` produced by `createTimeSlots` has `id`, `date`, `time`, and `durationMinutes`.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L101)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L102-L141)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L142-L186)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L187-L214)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L215-L265)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L266-L295)

### `src/scripts/locale.js` Translation Contract

The locale module exports three bindings:

| Export | Type | Semantics |
|---|---|---|
| `locales` | Object keyed by locale code | Maps locale codes such as `en` and `sv` to `{ name, dateLocale }`. English maps to `dateLocale` `"en-GB"` and Swedish to `"sv-SE"`. |
| `messages` | Object keyed by locale, containing message-key strings | Provides every UI message. Keys are dot-separated identifiers such as `app.title`, `action.write`, `week.one`, and `times.slotLabel`. |
| `translate(locale, key, values)` | Function returning `string` | Looks up `messages[locale][key]` and replaces `{name}` placeholders with stringified values from the `values` map. |

The `translate` signature is:

- `locale`: any key. Lookup assumes the caller supplies a locale present in `locales` and `messages`.
- `key`: string message identifier.
- `values`: optional object used for `{word}` interpolation. Defaults to an empty object.

Lookup failure behavior is strict and minimal. No fallback locale, no default message, and no explicit catch exist in `translate`. If `messages[locale]` is undefined or the key is missing, JavaScript throws a `TypeError` before replacement occurs. Consumers that receive unknown keys should therefore expect a thrown error rather than a literal token.

Supported interpolation format is `{identifier}`, where the identifier becomes a property access on the `values` object. Missing interpolated properties evaluate as `undefined`, so callers supplying incomplete values will render literal `undefined` text rather than silently omitting the placeholder. Tests validate concrete cases such as `{ checkpoint }`, `{ count }`, `{ days }`, `{ name }`, `{ date }`, `{ time }`, `{ minutes }`, `{ activity }`, `{ energy }`, and `{ selected }`.

Message examples observable in the file include:

- Static labels such as `app.homeLabel` and `action.write`.
- Template strings such as `pile.removeLabel`, `times.slotLabel`, and `fire.windowNote`.
- Count pluralization keys such as `week.one` and `week.many`, which `app.js` selects based on `activitiesThisWeek === 1`.

```mermaid
flowchart TD
    Start(["translate(locale, key, values)"]) --> LookupMessages["Resolve messages[locale][key]"]
    LookupMessages --> Found{"Found?"}
    Found -->|No| ThrowError["Throw TypeError"]
    Found -->|Yes| HasPlaceholders{"Has interpolation tokens?"}
    HasPlaceholders -->|No| ReturnString["Return unmodified message"]
    HasPlaceholders -->|Yes| Replace["Replace each {name} with String(values[name)]"]
    Replace --> ReturnInterpolated["Return interpolated string"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L578-L589)

The test bundle removes the raw `export { locales, messages, translate };` declaration and instead evaluates the source together with stripped domains and app scripts. This confirms that the module is expected to expose those three bindings directly.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L3)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L578-L589)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L32)

### `src/scripts/weekly-summary.js` Rendering Contract

The file exposes one named export:

| Export | Signature | Input validation | Return value |
|---|---|---|---|
| `renderWeeklySummary` | `renderWeeklySummary(summary, guidance, heading): string` | `summary` must be a non-null object with a non-negative integer `activitiesThisWeek` and a non-empty `label` string. `guidance` must be a non-null object with non-empty `key` and `message` strings. | Sanitized HTML string containing a `<section class="weekly-summary">` with count, label, and a paragraph carrying `data-guidance-key`. |

If either argument fails validation, the function throws `TypeError("Weekly summary facts and guidance are required.")`. It does not escape the incoming `heading` itself; HTML escaping responsibility belongs to the caller, which passes `t("week.heading")`.

Input shape received from the planner:

- `summary.activitiesThisWeek`: number already computed by `domain.getWeeklyAwareness`.
- `summary.label`: translated category label.
- `guidance.key`: guidance message identifier, normally `"weekly-activity-count"`.
- `guidance.message`: translated sentence such as `"N activity(ies) are planned this week."`.

Output semantics:

- The section element receives class `weekly-summary`.
- The count paragraph receives class `weekly-summary__count`.
- The label paragraph receives class `weekly-summary__label`.
- The guidance paragraph receives class `weekly-summary__guidance` and `data-guidance-key` copied from `guidance.key`.
- The result is a plain template string intended for insertion into `innerHTML` by `app.js`.

```mermaid
flowchart TD
    Start(["renderWeeklySummary(summary, guidance, heading)"]) --> ValidateSummary["Validate summary shape"]
    ValidateSummary --> ValidateGuidance["Validate guidance shape"]
    ValidateGuidance --> Valid{"Both valid?"}
    Valid -->|No| ThrowType["Throw TypeError"]
    Valid -->|Yes| BuildSection["Build section, heading, count, label, guidance"]
    BuildSection --> ReturnHTML["Return HTML string"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)

The planner composes the presentation by translating the raw `label` value, then passing the resulting summary object alongside guidance built from `domain.getWeeklyGuidance`.

**Related Trails**

*(Section Sources)*

- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1148-L1168)

### `src/scripts/app.js` Runtime Surface

`app.js` is not exported as a module API. Instead, the test harness evaluates the source inside a virtual machine and extracts a small public-ish surface:

| Binding | Kind | Parameter names | Expected inputs | Return semantics and side effects |
|---|---|---|---|---|
| `state` | Mutable state object | None | None | Holds `locale`, `screen`, `scheduledActivities`, `userPreferences`, `stones`, `fireLogs`, `draft`, `draftCheckpoint`, `storageWarning`, `stonesWarning`, `preferencesWarning`, `saving`, and other UI state. Changing fields and calling `render()` updates the page. |
| `t` | Message helper | `key`, optional `values` | A message key supported by `messages[state.locale]`, optionally an interpolation map. | Calls `translate(state.locale, key, values)`. Does not perform storage or routing. |
| `changeLocale` | Locale updater | `locale` | Locale key present in `locales`. | Persists `locale` to `LOCALE_STORAGE_KEY`, updates `state.locale` and `state.localeWarning`, calls `render()`, and writes a notice to `statusRegion`. |
| `readRoute` | Routing reader | None | Reads the current route hash. | Returns the current screen used for navigation. The test harness asserts that changing routes preserves the route and clears stale selections when focus returns. |
| `createWritingBackup` | Export helper | None | None | Produces a versioned writing backup shape including stones, optional checkpoint, and landing sources derived from `STONES_STORAGE_KEY`, `DRAFT_STORAGE_KEY`, and `landings`. |
| `parseWritingBackup` | Import parser | `text: string` | JSON string with `format`, `version`, `exportedAt`, `stones`, optional `checkpoint`, and `sources`. | Throws `Error("backup-invalid")` for malformed backups. Returns normalized `stones` and either a normalized checkpoint object or `null`. |
| `pruneCooledFireLogs` | Fire maintenance | None | None | Removes fire logs older than seven days using a quiet lock call. Updates `fireReadable` and catches errors without surfacing them. |
| `formatTime` | Time formatter | `time: string` | `HH:MM` timestamp string. | Formats the time according to the current locale’s `dateLocale`, using `h23` cycle. |
| `getAvailableTimeSlots` | Availability generator | None | None | Returns future sample slots excluding scheduled ones, recomputed around the current date. |
| `getTimeSlot` | Slot lookup | `slotId` | Slot identifier such as `date|time`. | Returns the slot object or null when unavailable. |
| `render` | Renderer | None | None | Recomputes and writes `appRoot.innerHTML`, focuses a screen target, and refreshes stored state when visible and not currently saving. |

Representative state shape observed by startup and tests:

```mermaid
classDiagram
    class State {
        +string locale
        +string localeWarning
        +boolean saving
        +string screen
        +string selectedTimeId
        +string selectedActivityId
        +Array scheduledActivities
        +string energyLevel
        +object userPreferences
        +boolean preferencesPanelOpen
        +string storageWarning
        +string preferencesWarning
        +Array stones
        +string stonesWarning
        +Array fireLogs
        +string fireWarning
        +string fireDraft
        +boolean clearingFire
        +number landingIndex
        +object draftCheckpoint
        +string draft
        +string draftWarning
        +object writingImport
        +boolean backupReading
        +object writingBackupWarning
        +object writingBackupNotice
        +string removingStoneId
        +object removingBooking
    }
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L62-L100)

The following subsections describe side-effect responsibilities.

#### Route Handling

`navigate(screen, options)` accepts an optional boolean `replace`. It calls `refreshStoredState()`, resets removal state, assigns `state.screen`, then uses `history.replaceState` or `history.pushState` accordingly. It ends by calling `render()`, focusing `section h2`, and scrolling to the top. Tests confirm that navigating back restores downstream choices, that stale selections are cleared when a time passes, and that the window hash stays in sync.

The test harness additionally reads `state.screen` and the window hash to assert `readRoute`-like behaviour: returning to a focused tab with an expired selection navigates back to the time screen.

#### Backup Contract

`createWritingBackup()` builds:

- `format: "acta-diurna-writing"`
- `version: 1`
- `exportedAt` ISO string
- `stones` array normalized by `normalizeWritingStone`
- optional `checkpoint`
- `sources` array restricted to landings referenced by stone `sourceId`

`parseWritingBackup(text)` validates every field, rejects duplicate stone IDs, and normalizes checkpoint output. `mergeWritingStones(current, incoming)` adds new stones and throws `"backup-stone-conflict"` when existing stones differ in `kind`, `sourceId`, `text`, or `createdAt`.

Test coverage verifies that malformed backups throw without mutating storage, that empty backups preserve existing records, that filenames are rendered as text, and that aborting a background file read never restores anything after navigation.

#### Storage Pattern

Every write goes through `updateStoredItems(key, validateItem, identity, update, options)`. On non-quiet calls, it:

1. Sets `state.saving = true`.
2. Makes `appRoot` inert.
3. Sets `aria-busy` on the root element.
4. Requests an exclusive `navigator.locks` entry.
5. Reads the current item list.
6. Applies the user-provided `update`.
7. Writes only when the returned array differs.

On success, it clears save flags. On failure, it translates the error kind into a localized warning string while leaving unreadable storage untouched.

The `FIRE_WINDOW_DAYS` constant of seven defines the cooled-fire pruning horizon used by `isWarmFireLog` and `pruneCooledFireLogs`.

#### Accessibility Live Region

The accessibility notification target is obtained once as `statusRegion = document.querySelector("#app-status")`. Functions that complete a user-visible operation set `statusRegion.textContent` to the localized message, falling back from `state.localeWarning` where applicable. Read-only failures log through `console.error` and update per-collection warning fields such as `stonesWarning`, `storageWarning`, `draftWarning`, and `fireWarning` instead of writing to the live region. Rendered warning fragments also use `role="alert"` for the pile, draft, storage, and fire warning sections.

Rendering avoids unnecessary redrawing: `refreshVisibleState` skips rendering while saving or while the tab is hidden, compares a small serialized subset of state, and ignores unchanged time context. When focus remains stable, it attempts to restore focus to the previously active element or defaults to `section h2`.

```mermaid
sequenceDiagram
    participant Handler as "Event handler"
    participant Update as "updateStoredItems"
    participant Lock as "Web Locks"
    participant Store as "localStorage"
    participant View as "app.js renderer"

    Handler->>Update: updateStoredItems(key, validate, identity, update)
    Update->>View: state.saving = true, inert, aria-busy
    Update->>Lock: request exclusive lock
    Lock-->>Update: lock acquired
    Update->>Store: read versioned items
    Store-->>Update: items
    Update->>Update: apply update callback
    Update->>Store: write only if changed
    Store-->>Update: success
    Update->>View: clear save flags
    Handler->>View: render()
    Handler->>View: set statusRegion.textContent
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L134-L196)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L703-L734)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1186-L1210)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L100)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L101-L196)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L197-L297)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L298-L404)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L405-L636)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L637-L734)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L735-L935)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1148-L1168)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1169-L1210)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L32)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L481-L660)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1938-L1997)

## Dependency Analysis

```mermaid
graph LR
    appJS["app.js"] --> domainJS["domain.js<br/>trainingPlannerDomain"]
    appJS --> localeJS["locale.js<br/>locales, messages, translate"]
    appJS --> weeklyJS["weekly-summary.js<br/>renderWeeklySummary"]
    reliability["reliability.test.mjs"] --> appJS
    reliability -.imports state and helpers.-> appJS
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L8)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L266-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L588-L589)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L34-L35)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L32)

Coupling highlights:

- `app.js` is the only consumer of `trainingPlannerDomain`, `renderWeeklySummary`, and `translate`.
- `domain.js` performs no DOM, storage, or localization work. Its only external contract is the frozen export object.
- `locale.js` has no business dependency beyond message storage.
- `weekly-summary.js` performs structural validation but delegates all human-facing text resolution to `app.js`.
- The test harness constructs its own `domain` wrapper by stripping export syntax and inlining domain contents. This makes the module boundaries implementation details rather than package interfaces.

There is no circular dependency among the four script modules. Circular risk exists only inside `app.js`, which maintains many related handlers but does not import itself.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L8)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L266-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L588-L589)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L34-L35)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L32)

## Performance Considerations

The repository favors predictable simplicity over optimization:

- **Linear filtering.** Weekly counting filters `bookings` linearly and creates intermediate arrays. Because collection sizes represent single-user plans and fire logs, linear scans are acceptable.
- **Recommendation sorting.** Recommendations filter durations, compute scores, drop unmatched required-equipment activities, and then sort by score and tie order. Sorting cost grows with the number of activities rather than the number of bookings.
- **Snapshot comparison.** `refreshVisibleState` serializes a fixed set of eight state members into JSON strings before deciding whether to redraw. This trades memory allocation for avoiding deep tree reconciliation.
- **Immutable-like stores.** `updateStoredItems` compares returned arrays and writes only when mutated, preventing redundant `localStorage.setItem` calls.
- **Concurrent safety cost.** Exclusive Web Lock callbacks read and write in a single atomic step, reducing contention but increasing critical-section duration.
- **Recomputed availability.** Every call to `createTimeSlots` rebuilds ten slots and discards them immediately. For a prototype, allocation churn is low; caching could reduce repeated calls during a busy week.
- **Formatting frequency.** `formatDate`, `formatWeekday`, and `formatTime` allocate new `Intl.DateTimeFormat` instances through `new Date(...)`. Memoizing frequently formatted dates would avoid repeated formatting.

Recommended next improvements without changing the public contracts:

- Cache recent dates returned from `createTimeSlots`.
- Cache formatted weekday strings per day key and locale.
- Consider debouncing rapid visibility refreshes during high-frequency storage events.
- Avoid reconstructing large `Intl.DateTimeFormat` objects inside tight loops if future testing expands collection sizes.
- Preserve defensive validation while moving hot-path checks such as `getUpcomingActivity` toward prefiltered indices if plans grow beyond dozens.

## Troubleshooting Guide

| Symptom | Likely cause | Where to inspect | Resolution path |
|---|---|---|---|
| `translate` throws `TypeError` | Missing locale or missing message key. | `messages[locale][key]` resolution. | Ensure `state.locale` comes from `loadLocale`, and supply a message key present in `messages[state.locale]`. |
| `getWeeklyGuidance` throws `TypeError` | Summary lacks `activitiesThisWeek`, has a non-integer or negative count, or `label` disagrees with `getWeeklyAwarenessLabel(count)`. | `getWeeklyGuidance` guard block. | Create the summary exclusively with `domain.getWeeklyAwareness`, then pass the original summary to `getWeeklyGuidance`. |
| `parseWritingBackup` throws `"backup-invalid"` | Wrong `format`, unsupported `version`, bad `exportedAt`, invalid stone, duplicate stone ID, invalid checkpoint, or malformed `sources`. | `parseWritingBackup` validation block. | Regenerate the backup with `createWritingBackup` or repair the JSON structure before restoring. |
| Restore fails with `"backup-stone-conflict"` | Incompatible existing stone differing in `kind`, `sourceId`, `text`, or `createdAt`. | `mergeWritingStones`. | Remove the conflicting stone first or import into a fresh store. |
| Plan persists as malformed JSON | A previous tab wrote garbage or `localStorage` became corrupted. | `readStoredItems` and `loadScheduledActivities`. | The old value is preserved; `state.storageWarning` reflects the problem and further saves are blocked until readable data appears. |
| Duplicate slots remain untouched | Validation rejected invalid dates, invalid times, or duplicate `slotId`s. | `isValidStoredActivity`. | Redo the plan with valid `HH:MM` and unique `slotId` values. |
| Concurrent tabs overwrite one another | Web Locks unavailable, or locks failed before entering the callback. | `updateStoredItems` catch blocks. | Ensure the page runs under HTTPS or localhost where required, and retry after locks become available. |
| Fire logs disappear later | Logs exceeded the seven-day window. | `isWarmFireLog` and `pruneCooledFireLogs`. | Warm logs remain visible; pruning occurs lazily without surfacing normal cleanup errors. |
| Warning appears but text still exists | Write entered failure path after reading the current buffer. | Failure handlers in `saveStones`, `saveScheduledActivities`, `saveFireLog`, and `clearFireLogs`. | Copy user text before leaving; storage warning and draft preservation indicate safe failure. |
| Status region shows nothing | Operation raised an exception caught before setting `statusRegion.textContent`. | Individual try/catch blocks. | Inspect `console.error` output and the corresponding `state.*Warning` field. |

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L578-L589)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L142-L186)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L298-L404)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L405-L636)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L660-L780)

## Conclusion

Acta Diurna’s internal module contract is intentionally narrow and defensive:

- `domain.js` owns vocabulary, date normalization, weekly counting, and deterministic recommendation ordering.
- `locale.js` owns message catalogues and strict `{name}` interpolation.
- `weekly-summary.js` owns validated section markup.
- `app.js` owns mutable state, persistence, routing, backup round-tripping, and rendering, exposing a small read-write surface for the test harness.

Persistence is guarded by schema validation, identity uniqueness, exclusive locks, and optimistic change detection. Human-readable outputs pass through `t` where possible, and failures prefer preserving existing data and surfacing localized warnings over crashing or erasing the user’s stones, plans, drafts, or logs.

Because this is a prototype, treat `state`, `t`, `changeLocale`, `readRoute`, `createWritingBackup`, `parseWritingBackup`, `pruneCooledFireLogs`, `formatTime`, `getAvailableTimeSlots`, `getTimeSlot`, and `render` as evolving internal contracts rather than stable public APIs.

## Appendix: Persistence Key Constants

The following constants act as the application’s storage key vocabulary. Their values are tested implicitly because `reliability.test.mjs` declares matching constants and asserts behavior against the same keys.

| Constant | Value | Collection | Reader |
|---|---|---|---|
| `STORAGE_KEY` | `training-planner.scheduled-activities.v1` | Scheduled activities | `loadScheduledActivities`, `saveScheduledActivities`, `saveStones`, `clearFireLogs`, `chooseBooking`, `reset-plan`, `confirm-booking` |
| `PREFERENCES_STORAGE_KEY` | `training-planner.user-preferences.v1` | User preferences | `loadUserPreferences`, `saveUserPreferences` |
| `STONES_STORAGE_KEY` | `acta-diurna.stones.v1` | Private stones and saved landings | `loadStones`, `saveStones`, `createWritingBackup`, `parseWritingBackup`, `readWritingBackup`, `restoreWritingStones` |
| `LOCALE_STORAGE_KEY` | `acta-diurna.locale.v1` | Current interface locale | `loadLocale`, `changeLocale` |
| `DRAFT_STORAGE_KEY` | `acta-diurna.draft.v1` | Draft checkpoint | `loadDraftCheckpoint`, `keepDraftCheckpoint`, `clearDraftCheckpoint`, `hasUncheckpointedDraft`, `restoreWritingCheckpoint` |
| `FIRE_STORAGE_KEY` | `acta-diurna.fire.v1` | Campfire logs | `loadFireLogs`, `pruneCooledFireLogs`, `saveFireLog`, `clearFireLogs` |
| `FIRE_WINDOW_DAYS` | `7` | Log lifetime in days | `isWarmFireLog`, `loadFireLogs`, `pruneCooledFireLogs`, fire screen help text |

All stores share the same versioned envelope pattern: `{ version: 1, items: [...] }`. Items must satisfy their per-collection validator, and identity collisions are rejected to protect concurrent edits.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L9-L16)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L100)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L134-L196)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L315-L346)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L393-L453)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L500-L636)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L637-L702)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L12-L18)