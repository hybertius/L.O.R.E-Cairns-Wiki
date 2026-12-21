# Planning Flow & Activity Recommendation

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/domain.js
- src/scripts/weekly-summary.js
- docs/screen-contracts.md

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
This document explains Acta Diurna’s current planning flow inside the `planner` screen: compose a plan → review it among the saved plans → keep it as a reusable activity template → navigate out and observe the calendar reflect the saved plan. Plans are persisted as arbitrary words plus an optional date and time under `acta-diurna.plans.v1`; reusable activity templates live separately under `acta-diurna.activities.v1`. Legacy `training-planner.scheduled-activities.v1` bookings still survive migration and display readable titles instead of raw activity identifiers.

The guide documents the concrete implementation paths in `app.js`, `domain.js`, and `weekly-summary.js` while remaining accessible to readers who are new to the project.

## Project Structure
The planner surface is composed by one application module that reads `domain.js` facts and renders HTML directly:

- `src/index.html` loads the application entry script.
- `src/scripts/app.js` holds every screen renderer, event dispatching, persistence helpers, backup restore logic, and the state object driving both `state.plans` and `state.savedActivities`.
- `src/scripts/domain.js` exposes immutable scheduling facts (`localDateKey`, `dateFromKey`, `startOfWeek`, `getWeeklyPlanCount`, `comparePlans`, `isUpcomingPlan`) and the legacy-title mapper used when imported plans arrive without human-readable titles.
- `src/scripts/weekly-summary.js` renders the single-line weekly guidance block consumed by the planner screen.

```mermaid
graph TB
  Index["index.html<br/>Script entry"] --> App["app.js<br/>State + Renderers + Events"]
  App --> Domain["domain.js<br/>Scheduling facts + Legacy title mapping"]
  App --> Weekly["weekly-summary.js<br/>Weekly Summary Renderer"]
  App --> Storage["localStorage / navigator.locks"]
  Storage --> PlannerScreen["planner screen"]
  PlannerScreen --> SavedActivities["saved activities section"]
  PlannerScreen --> SavedPlans["saved plans section"]
  SavedPlans --> Calendar["week-calendar markers"]
  SavedPlans --> WeeklySummary["weekly summary"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L200)

## Core Components
- **Planner overview renderer** (`renderPlannerScreen`) composes the week calendar, upcoming-card, the localized weekly count, add-plan form, saved-activities section, saved-plans list, and backup controls.
- **Saved activities renderer** (`renderSavedActivities`) shows each reusable template with its title, optional notes, Use and Remove buttons, and replacement confirmation when current draft text does not match.
- **Saved plans renderer** (`renderSavedPlans` + `renderSavedPlan`) sorts plans earliest-first, separates upcoming from earlier, and offers concurrency-safe removal.
- **Backup restore helpers** merge incoming plans and activities while guarding duplicate IDs, surfacing `backup.planConflict`, `backup.activityConflict`, and counting added records.
- **Domain helper set** provides ISO date keys, weekday start-of-week calculation, weekly count, plan comparison and ordering, upcoming check, and the language-dependent lookup for legacy `activityId` values.
- **Persistence layer** wraps `localStorage` and `navigator.locks.request(...)` so concurrent edits throw typed errors such as `storage-lock-unavailable`, `storage-read-unavailable`, `plan-changed`, `activity-changed`, and `backup-*` conflicts.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1259)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L673)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

## Architecture Overview
Planning is a guarded stateful pipeline. User interactions modify `state.plans` or `state.savedActivities`; `render()` switches on `state.screen` and returns fresh DOM; domain functions compute dates, counts, and comparisons. Every mutation goes through `updateStoredItems`, which serializes a `{ version: 1, items }` payload under `navigator.locks.request(key, { mode: "exclusive" }, ...)`.

```mermaid
sequenceDiagram
    participant User as "User"
    participant UI as "app.js Event Handlers"
    participant Screen as "Planner Screens"
    participant Domain as "domain.js"
    participant Store as "localStorage + Locks"
    participant Logger as "fire-log (cross-reference)"

    User->>UI: Navigate to #planner
    UI->>Screen: renderPlannerScreen()
    Screen->>Domain: getWeeklyPlanCount(state.plans)
    Screen->>Domain: localDateKey(date) for calendar markers
    Screen->>Store: readPlans() or migrateLegacyPlans()
    Store-->>Screen: normalized plans + optional legacy migration

    User->>UI: submit plan-form
    UI->>Store: savePlans([].concat(existing, {id,title,date,time,notes}))
    Store-->>UI: new state.plans or storage warning
    UI->>Screen: clear draft fields and re-render

    User->>UI: keep-activity
    UI->>Store: saveSavedActivities([].concat(existing, candidate))
    Store-->>UI: notice.activityKept or notice.activityAlreadyKept

    User->>UI: remove-plan | cancel-plan-removal | confirm-plan-removal
    UI->>Store: samePlan(current, expected) guard inside savePlans()
    Store-->>UI: success, plan-changed, or activity already missing

    User->>UI: use-activity
    UI->>Store: readExpectedActivity(expected) with ID+title+notes identity
    UI->>Screen: fill planDraft.title + planDraft.notes only
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1259)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L282-L345)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L105)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L612-L673)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L8-L54)

## Detailed Component Analysis

### Planner overview and saved sections
`renderPlannerScreen` derives `upcoming = getUpcomingPlan()` and `weeklyCount = domain.getWeeklyPlanCount(state.plans)`. It then mounts:

- `renderHeader()` showing the shared navigation including `nav.planner`.
- A `planner-screen` section containing the localized eyebrow, heading, and intro paragraph.
- When `plansReadable` is true: `renderCalendar()`, an upcoming card built from `formatPlanDate(upcoming)`, and a weekly message produced with `t("week.one", { count })` or `t("week.many", { count })` passed through `renderWeeklySummary(t("week.heading"), message)`.
- A storage-warning block when `state.removingPlan` is unset.
- Either `plan.migrating` status or a `retry-plan-migration` button when `legacyMigrationPending` is pending.
- A `<form id="plan-form">` whose four inputs are bound to `state.planDraft.{title,date,time,notes}` and disabled while `!plansReadable`, `legacyMigrationPending`, `state.plansMigrating`, `draft.title` is blank, or `draft.date` is missing.
- Submit triggers `savePlans(items => [...items, { id: crypto.randomUUID(), ...isValidPlan(normalization) }])`. Success clears `state.storageWarning` and resets the draft fields to empty strings except `date`, which keeps the selected value.
- An **keep** button wired to `keep-activity`, gated by `activitiesReadable` and `isActivityKept()`, which emits either `notice.activityKept` or `notice.activityAlreadyKept`.
- Finally, `renderSavedActivities()` followed by `renderSavedPlans()`.

The week grid in `renderCalendar()` begins at `domain.startOfWeek(new Date())`, iterates `[0..6]`, advances each Monday copy by index, maps it with `domain.localDateKey`, formats short/long labels through `formatWeekday`, and marks any day present in `state.plans`. Marked days receive `aria-label="${t('week.dayLabel', { date })}"` plus the `is-active` marker class; unmarked days display their full-date label instead. This means calendar markers now correspond to saved **plans**, not scheduled activities, matching the two-plan-model where every saved plan contributes to the visual week.

`renderWeeklySummary(heading, message)` returns a `section.weekly-summary` containing `h3.weekly-summary__heading` and `p.weekly-summary__guidance`. No extra validation or fallback guidance map remains; the caller decides whether the message is singular or plural.

```mermaid
flowchart TD
  Start["renderPlannerScreen()"] --> Upcoming["getUpcomingPlan()"]
  Upcoming --> Count["domain.getWeeklyPlanCount(state.plans)"]
  Count --> Header["renderHeader()"]
  Header --> Calendar["renderCalendar()<br/>startOfWeek(now) + [0..6]"]
  Calendar --> Check{"plansReadable?"}
  Check -->|Yes| Summary["renderWeeklySummary(heading, week.count message)"]
  Summary --> Form["plan-form + keep-activity"]
  Check -->|No| Warning["renderStorageWarning() only"]
  Warning --> Sections["renderSavedActivities() + renderSavedPlans()"]
  Summary --> Form
  Form --> Sections
  Sections --> End["Render footer and dataset.screen = planner"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1259)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L927-L972)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1259)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L927-L972)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

### Saved activities — Keep, Use, and safe deletion
Reusable templates are plain entries holding `id`, `title`, and `notes`:

- `isValidSavedActivity(activity)` requires `id` to be a non-empty string, `title` to be a trimmed non-empty string shorter than 160 characters, and `notes` to be a non-empty string shorter than 4000 characters.
- `normalizeSavedActivity({ id, title, notes })` drops unknown fields before persistence.
- `sameSavedActivity(left, right)` compares exactly `id`, `title`, and `notes`.
- `loadSavedActivities()` reads `ACTIVITIES_STORAGE_KEY = "acta-diurna.activities.v1"` and caches `startupActivitiesWarning` on read failure.
- `saveSavedActivities(update)` writes through `updateStoredItems` and converts `activity-changed`, `storage-lock-unavailable`, and `storage-read-unavailable` into `warning.activityChanged`, `warning.activitiesLock`, `warning.activitiesRead`, or `warning.activitiesSave`.
- `isActivityKept()` returns true when a saved activity has the same `title` and `notes` as `state.planDraft`.
- `readExpectedActivity(expected)` refreshes `state.savedActivities`, checks `sameSavedActivity(current, expected)`, stores `warning.activityChanged` and nulls `pendingUseActivity` on mismatch, and returns the current entry otherwise.
- `applySavedActivity(activity)` copies only `title` and `notes` back into `state.planDraft`, clears `pendingUseActivity`, rerenders, announces `notice.activityUsed`, and focuses `#plan-title`. Note that this deliberately does **not** overwrite `date` or `time`; the Use action augments the free-form plan draft but never touches its schedule.

Behavior flows are:

1. **keep-activity** validates the candidate with `isValidSavedActivity`; if a matching `{ title, notes }` pair already exists it sets `notice.activityAlreadyKept`; otherwise it appends via `saveSavedActivities`.
2. **use-activity** captures the expected activity, calls `readExpectedActivity`, and opens `activity.replacePrompt` when the current draft differs. If they already match, `applySavedActivity` replaces the draft immediately.
3. **cancel-use-activity** clears `pendingUseActivity` and returns focus to the original Use button.
4. **confirm-use-activity** re-resolves through `readExpectedActivity` and applies the activity only while identity holds.
5. **remove-activity / cancel-activity-removal / confirm-activity-removal** mirror the three-step removal pattern used for plans: capture `{ ...activity }` as `state.removingActivity`, show cancellation controls, and on confirmation run `saveSavedActivities` that throws `activity-changed` when the live entry no longer satisfies `sameSavedActivity`. Missing entries become `notice.activityAlreadyRemoved`.

```mermaid
flowchart TD
  Use["use-activity"] --> Expected["readExpectedActivity(snapshot)"]
  Expected --> Match{"draft.title/note match?"}
  Match -->|Yes| Apply["applySavedActivity()<br/>only title + notes"]
  Match -->|No| Prompt["Show activity.replacePrompt"]
  Prompt --> CancelOrConfirm{"Cancel?"}
  CancelOrConfirm -->|Yes| Focus["Return focus to Use button"]
  CancelOrConfirm -->|No| Recheck["readExpectedActivity again"]
  Recheck --> Apply
  Apply --> Status["notice.activityUsed + focus #plan-title"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L42-L60)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L105)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L531)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1259)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L42-L105)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L105)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L531)

### Saved plans — sorting, grouping, and removal
`renderSavedPlans` deep-copies `state.plans`, sorts them with `domain.comparePlans` (which orders `YYYY-MM-DD|time|null|id` using `localeCompare`), filters future plans with `domain.isUpcomingPlan(plan)` against `new Date()`, and reverses the remaining entries so the most recent earlier booking comes first. Each nonempty group renders with `plans.upcoming` or `plans.earlier` headings and a locale note for the earlier group; an empty collection shows `plans.empty`.

Every plan item passes through `renderSavedPlan(plan)`, which:

- Uses `samePlan(plan, state.removingPlan)` to detect the active cancellation view.
- Builds `description = { title, date: formatPlanDate(plan) }`.
- Disables the Remove button while `!plansReadable`, `legacyMigrationPending`, or `state.plansMigrating`.
- Shows `plan.notes` inside `plan-notes` when present.
- Emits `data-action="remove-plan"` with `data-plan-id`.
- On removal, shows `plans.removePrompt` plus `renderStorageWarning()` and `confirm-plan-removal`.

Removal handlers:

- **remove-plan** captures `{ ...plan }` as `state.removingPlan`, clears `state.storageWarning`, rerenders, and focuses `[data-action="cancel-plan-removal"]`.
- **cancel-plan-removal** resets `state.removingPlan`, restores focus to the original Remove button, and falls back to `#plans-heading`.
- **confirm-plan-removal** calls `savePlans(items => items.filter(p => p.id !== expected.id))` while throwing `plan-changed` if the live plan no longer satisfies `samePlan(current, expected)`. A missing plan becomes `notice.planAlreadyRemoved`; a changed plan clears `state.removingPlan` without erasing anything else.

Because these writes route through `updateStoredItems`, another tab cannot silently erase a plan captured in the local snapshot. Failure keeps focus on the cancellation view until the user retries or cancels.

```mermaid
flowchart TD
  Remove["remove-plan"] --> Snapshot["Capture { ...plan } as state.removingPlan"]
  Snapshot --> Confirm["confirm-plan-removal"]
  Confirm --> Save["savePlans(filter by id)"]
  Save --> IdentityCheck{"samePlan(current, expected)?"}
  IdentityCheck -->|No| Changed["throw plan-changed"]
  IdentityCheck -->|Yes| Delete["Filter out matching id"]
  Delete --> Result{"saved && plan already missing?"}
  Result -->|Yes| Notice["notice.planAlreadyRemoved"]
  Result -->|No| Notice2["notice.planRemoved"]
  Changed --> Notice3["Keep focus at cancellation view"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1093)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1472-L1510)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L16-L24)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1093)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1472-L1510)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L16-L24)

### Backup import — duplicate protection and per-collection restore
Backup restoration treats plans and activities as independent collections rather than a single booking list:

- `createBackup()` snapshots `state.stones`, `state.draftCheckpoint`, `state.plans`, and `state.savedActivities` into a structure carrying `format: "acta-diurna-backup"`, `version: 2`, `exportedAt`, `plans`, `stones`, `checkpoint`, and `sources`.
- `parseBackup(text)` rejects payloads that lack the required top-level fields, fail type checks, violate array constraints, or contain invalid individual records; failure surfaces `backup.invalid`.
- `mergePlans(current, incoming)` indexes current items by `id` and collects additions only when `id` differs from every existing entry. When an id collides but `samePlan(existing, plan)` is false, it throws `backup-plan-conflict`. Identical duplicates are silently ignored.
- `mergeSavedActivities(current, incoming)` performs the same `id`-first deduplication for activities and throws `backup-activity-conflict` when the conflicting entry differs.
- `restorePlans()` calls `migrateLegacyPlans()` first whenever `legacyMigrationPending` is set; if migration itself fails, it aborts with `backup-migration-failed`. On success, `preview.plansRestored = true` and it reports `backup.onePlanRestored` or `backup.plansRestored`.
- `restoreSavedActivities()` applies `mergeSavedActivities` and reports `backup.oneActivityRestored` or `backup.activitiesRestored`. Its preview flag is `activitiesRestored` rather than `activitiesDone`.
- The backup UI in `renderBackup()` disables `restore-plans` once `preview.plansRestored` is set and disables `restore-activities` once `preview.activitiesRestored` is set; the success copy is therefore drawn from `backup.plansDone` / `backup.activitiesDone` depending on which control was pressed.

All restore helpers catch `storage-lock-unavailable` as `backup.lock` and `storage-read-unavailable` as `backup.unreadable`, falling back to `backup.restoreFailed`.

```mermaid
flowchart TD
  Choose["restore-file input"] --> Parse["parseBackup(file.text())"]
  Parse --> Invalid{"Valid structure?"}
  Invalid -->|No| Error["backupWarning = backup.invalid"]
  Invalid -->|Yes| Preview["Show restore-controls per collection"]
  Preview --> RestoreActivities["restore-activities"]
  RestoreActivities --> Merge["mergeSavedActivities(current, incoming)"]
  Merge --> Conflict{"Duplicate id?"}
  Conflict -->|Different| Fail["throw backup-activity-conflict"]
  Conflict -->|Same or new| Add["Append unmatched ids only"]
  Add --> Notice["backup.oneActivityRestored / backup.activitiesRestored"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L531)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L612-L673)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L531-L571)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L531)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L612-L673)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L531-L571)

### Legacy migration — human-readable titles instead of raw ids
The old `training-planner.scheduled-activities.v1` shape carries `{ slotId, date, time, activityId }`. Migration preserves these records as modern plans:

- `isValidLegacyPlan(plan)` verifies `date` matches the normalized ISO key, parses `time` with `^(?:[01]\d|2[0-3]):[0-5]\d$`, confirms `slotId === ${date}|${time}`, and rejects the record when `domain.getLegacyActivityTitle(plan.activityId, initialLocale)` returns `null`. A bare numeric id such as `1` or `4` is therefore filtered out because only the four known symbols are accepted.
- `convertLegacyPlan(plan)` assigns `id: \`legacy:${plan.slotId}\`` and `title: domain.getLegacyActivityTitle(plan.activityId, initialLocale)` while copying `date` and `time`.
- `readPlans()` prefers `PLANS_STORAGE_KEY` when it is set; otherwise it migrates from `LEGACY_PLANS_STORAGE_KEY` and sets `legacyMigrationPending = true`.
- `migrateLegacyPlans()` refuses re-entry while `state.plansMigrating`, acquires an exclusive lock on `LEGACY_PLANS_STORAGE_KEY`, then writes migrated records into `acta-diurna.plans.v1` guarded by a second read of `PLANS_STORAGE_KEY` so an already-populated target is never overwritten. Success clears `legacyMigrationPending`; failures set `state.storageWarning = "warning.planMigration"` and expose a `retry-plan-migration` action.
- During migration, `renderPlannerScreen` hides `state.storageWarning`, shows `plan.migrating`, and disables all plan-related controls. `savePlans` refuses to proceed and returns `false` while migration is pending.

The title resolution is fully dependent on the interface locale:

| `activityId` | English | Swedish |
|---|---|---|
| `cycle` | Bike ride | Cykelrunda |
| `walk` | Walk | Promenad |
| `cross-trainer` | Cross-trainer | Crosstrainer |
| `bodyweight` | Bodyweight exercises | kroppsviktsträning |

Missing or unrecognized identifiers yield `null`, causing `isValidLegacyPlan` to reject the row entirely.

```mermaid
flowchart LR
  ReadPlans["readPlans()"] --> TargetSet{acta-diurna.plans.v1 set?}
  TargetSet -->|Yes| LoadModern["Load validated modern plans"]
  TargetSet -->|No| LoadLegacy["Read legacy scheduled-activities.v1"]
  LoadLegacy --> Validate["isValidLegacyPlan(slotId/date/time/activityId)"]
  Validate -->|Pass| Convert["convertLegacyPlan -> legacy:id, title, date, time"]
  Convert --> Pending["Set legacyMigrationPending"]
  Pending --> Migrate["migrateLegacyPlans() under exclusive lock"]
  Migrate --> Write["Update acta-diurna.plans.v1"]
  Write --> Clear["Clear legacyMigrationPending"]
  Validate -->|Fail| Filter["Skip invalid legacy rows"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L345)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L345)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)

### Navigation and reset semantics
The planner does not own a dedicated times or activity selection wizard anymore. Its primary navigation options are:

- `navigate("planner")` from Home, Pile, and Paths, which simply replaces history with `#planner` and redraws.
- `navigate("home")` and `navigate("pile")` for exiting.
- No explicit back-arrow chain is rendered inside `renderPlannerScreen`; returning is done through the header links `nav.home` / `nav.pile` / `nav.planner` / `nav.paths` / `nav.fire`.
- Fallback routing lives in `render()`, whose default case throws ``Unknown screen: ${state.screen}``; the visible screens are `home`, `pile`, `write`, `paths`, `fire`, and `planner`.
- A generic screen-level cleanup path clears `state.removingPlan`, `state.removingActivity`, `state.pendingUseActivity`, `state.clearingFire`, `state.backupImport`, `state.backupWarning`, and `state.backupNotice`, along with `statusRegion.textContent`, before navigating elsewhere. This acts as the effective “reset” behavior for in-progress planner states when leaving the screen.

The weekly awareness output is reduced to the integer returned by `domain.getWeeklyPlanCount(state.plans)` and translated locally to `week.one` or `week.many`; there is no longer an `activitiesThisWeek` fact object, no weekly guidance map, and no `getWeeklyAwareness` function in scope.

| Aspect | Original behaviour described in milestone contracts | Current behaviour |
|---|---|---|
| Time selection | Multi-step `renderTimeScreen` with `getAvailableTimeSlots` | Not implemented; planning happens inline |
| Activity recommendation | `domain.getRecommendations` with energy/location/equipment factors | Not implemented; plan text is free-form |
| Confirmation step | Separate `renderConfirmationScreen` with `saveScheduledActivities` | Plan is appended to `state.plans` during form submission |
| Concurrency errors | `slot-unavailable` / `booking-changed` | Typed errors come from `updateStoredItems`, `savePlans`, `saveSavedActivities`, and the merge functions |
| Backup import | Single activity list | Two collections: `plansRestored` and `activitiesRestored` |
| Legacy titles | Raw `activityId` displayed | `domain.getLegacyActivityTitle(id, locale)` or row rejected |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1259-L1270)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L571-L611)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1259)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L153)

## Dependency Analysis
The planner surface depends on pure domain facts rather than constructing activity datasets itself:

- `app.js` imports `plannerDomain as domain` and exports the reactive rendering tree.
- `domain.js` exposes `localDateKey`, `dateFromKey`, `startOfWeek`, `getWeeklyPlanCount`, `comparePlans`, `isUpcomingPlan`, and `getLegacyActivityTitle`. None of them mutate global state.
- `weekly-summary.js` depends only on the `heading` and `message` strings passed by `renderPlannerScreen`.
- Persistence wrappers enforce validation through `isValidStoredItem`, `readStoredItems`, `updateStoredItems`, plus collection-specific validators (`isValidPlan`, `isValidSavedActivity`).

```mermaid
graph LR
  App["app.js"] --> Domain["domain.js"]
  App --> Weekly["weekly-summary.js"]
  App --> Local["localStorage"]
  App --> Locks["navigator.locks"]
  Domain --> Dates["localDateKey / dateFromKey / startOfWeek"]
  Domain --> Week["getWeeklyPlanCount / comparePlans / isUpcomingPlan"]
  Domain --> Legacy["getLegacyActivityTitle"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L10)

## Performance Considerations
- **Visible week grid**: `renderCalendar` builds exactly seven day cells regardless of stored-plan volume. Daily presence is checked once per cell through `state.plans.some(...)`.
- **Sort-only grouping**: `renderSavedPlans` copies and sorts the whole plan list once, then splits into `upcoming` and `earlier`. Sorting cost is `O(n log n)` on the number of plans rather than on the number of candidate slots.
- **Identity-checked mutations**: `saveSavedActivities`, `savePlans`, and `mergeSavedActivities` / `mergePlans` build Map-backed indices over the loaded items once per write, giving `O(n)` insertion scans with `O(1)` identity lookups.
- **Lock-scope parsing**: JSON serialization occurs exclusively inside the exclusive `navigator.locks` callback, so heavy parse-and-compare work is serialized rather than executed concurrently.
- **Draft-driven controls**: The form submit and keep buttons recalculate only boolean readiness flags (`plansReadable`, `legacyMigrationPending`, `state.plansMigrating`, `isActivityKept()`), avoiding re-renders until a blur or submit fires.

## Troubleshooting Guide
Common planner issues and their corresponding handlers:

| Symptom | Relevant path | Likely cause | Recovery behavior |
|---|---|---|---|
| Saved plan disappears after removal request | `confirm-plan-removal` + `samePlan` | Another tab changed or removed the plan | Throws `plan-changed`; cancellation stays visible for retry |
| Activity removal does nothing | `confirm-activity-removal` | Live entry no longer matches `{ id, title, notes }` | Throws `activity-changed`; removes nothing |
| Use does nothing or changes nothing | `use-activity` / `confirm-use-activity` | Activity changed between prompt and confirmation | Closes prompt and leaves `warning.activityChanged` |
| Keep saves a duplicate | `keep-activity` | Same `{ title, notes }` already exists | Sets `notice.activityAlreadyKept` without adding a new row |
| Planned-day calendar markers stay blank | `renderCalendar` | Saved data resides in `scheduledActivities` or another key | Data is written only to `state.plans`; verify the correct storage key |
| Legacy `activityId` appears as a number | `isValidLegacyPlan` | Identifier is not one of `cycle`, `walk`, `cross-trainer`, `bodyweight` | Row is filtered out during migration |
| Backup restore fails after choosing file | `parseBackup` | Invalid `format`, `version`, `plans`, `activities`, or `stones` | Sets `backup.invalid`; does not touch localStorage |
| Activity restore fails after confirming | `restoreSavedActivities` | Duplicate `id` with differing content | Throws `backup-activity-conflict`; `preview.activitiesRestored` remains false |
| Plan restore fails after confirming | `restorePlans` | Duplicate `id` with differing content | Throws `backup-plan-conflict`; migration may also abort with `backup-migration-failed` |
| All planner controls are disabled | `renderPlannerScreen` submit/keep buttons | `!plansReadable`, `legacyMigrationPending`, or `state.plansMigrating` | Retry migration first; then save normally |
| Navigation crashes the app | `render()` default case | Invalid `state.screen` value | Throws ``Unknown screen: ${state.screen}`` |

Cross-link note: The fire-log subsystem persists logs to `acta-diurna.fire.v1` using `saveFireLog(text)`, prunes warm entries older than `FIRE_WINDOW_DAYS` (seven days) through `pruneCooledFireLogs()`, and surfaces warnings through `state.fireWarning`. Because fire logging, plan saving, and activity-template saving all funnel through the same `updateStoredItems` wrapper, diagnose concurrent-edit problems using the shared `storage-lock-unavailable` and `storage-read-unavailable` codes alongside planner-specific `plan-changed` and activity-specific `activity-changed` messages.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L329-L345)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L42-L105)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L499-L673)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1259)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L54)

## Conclusion
Acta Diurna’s planning flow has moved away from a rigid five-step booking wizard toward free-form plans saved under `acta-diurna.plans.v1` and reusable activity templates under `acta-diurna.activities.v1`. `renderPlannerScreen` brings everything together: the week grid populated from `state.plans`, a localized weekly count passed to `renderWeeklySummary`, inline plan submission, Keep-as-template handling, and saved-list management for both collections. Backward-compatible training bookings survive migration and map their `activityId` back into readable titles via `domain.getLegacyActivityTitle`, rejecting anything that cannot be resolved. Backup import treats plans and activities as separate collections and protects against duplicate-id collisions with distinct `backup-plan-conflict` and `backup-activity-conflict` signals. Together these choices preserve concurrency safety and readable error messages without requiring the multi-stage selection pipeline described in earlier milestone contracts.