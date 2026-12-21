# Domain Model & Data Shapes

**Referenced Files in This Document**
- src/scripts/domain.js
- src/scripts/app.js
- src/scripts/locale.js
- README.md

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
This document describes the training-plan domain model exported from `src/scripts/domain.js`. It focuses on sample activity definitions, derived arrays and maps, language-independent tie ordering, label maps, validation sets, context-match weights, weekly slot definitions, date helpers, weekly-awareness wording, and recommendation scoring. It explains how sample data is kept decoupled from persistence and how a future Cairns archive connection can be layered over these primitives without changing their contract.

## Project Structure
The relevant source lives under the scripts directory alongside application code and localization:

```mermaid
graph TB
  App["Application layer<br/>src/scripts/app.js"] --> Domain["Training planner domain<br/>src/scripts/domain.js"]
  Domain --> Locale["Interface messages and locales<br/>src/scripts/locale.js"]
  App --> WeeklySummary["Weekly summary rendering<br/>src/scripts/weekly-summary.js"]
  README["Repository entrypoint and notes<br/>README.md"] --> App
  README --> Domain
```

The domain module holds all domain constants, lookup maps, weekday slots, date helpers, and the public API frozen behind `trainingPlannerDomain`. The application layer imports this API and manages browser storage while remaining separate from the pure domain functions.

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L254-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L254-L295)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L33-L43)

## Core Components
The module exports the following shape through `trainingPlannerDomain`:

| Export | Shape | Purpose |
|---|---|---|
| `activityGroups` | Array of group objects | Organizes activities by group name and contains each group’s activities |
| `activities` | Flat array of activity objects | Convenience view for iteration and recommendation filtering |
| `activityById` | Lookup map keyed by activity `id` | Used internally to support retrieval semantics |
| `energyLabels` | Object mapping energy values to message keys | Supplies normalized energy text identifiers |
| `locationLabels` | Object mapping location values to message keys | Supplies normalized location text identifiers |
| `equipmentLabels` | Object mapping required equipment names to message keys | Supplies normalized equipment text identifiers |
| `energyLevels`, `locations`, `equipmentTypes` | `Set` values derived from the label maps | Validation sets used by matching logic |
| `contextMatchBonuses` | Object with numeric weights | Scoring contribution per matched context factor |
| `slotDefinitions` | Array of weekday-offset and time entries | Seed data for generated weekly time slots |
| `localDateKey`, `dateFromKey`, `startOfWeek` | Date helper functions | Monday-week semantics and string/date conversion |
| `getWeeklyAwarenessLabel`, `getWeeklyAwareness` | Week-awareness decision tree | Maps booked activities into Open Horizon labels |
| `getWeeklyGuidance` | Guidance formatter | Validates and formats weekly count messaging |
| `createTimeSlots` | Slot factory | Produces upcoming half-hour samples across weeks |
| `compareMatch`, `getEquipmentMatch`, `getMatchFactors`, `getContextMatchBonus` | Matching helpers | Compute match status and bonus score |
| `getRecommendations` | Recommendation engine | Filters, scores, validates, sorts, and returns recommended activities |
| `getActivity` | Activity getter | Returns an activity by ID or `null` when unknown |

The active export boundary freezes configuration and public functions so consumers cannot mutate sample data at runtime.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L253)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L254-L295)

## Architecture Overview
The planning domain forms a small immutable dataset plus deterministic processing functions:

```mermaid
flowchart TD
  Groups["activityGroups"] --> Flat["activities flat array"]
  Flat --> Map["activityById map"]
  Flat --> Recommendations["getRecommendations"]
  Map --> Getter["getActivity(id)"]
  Labels["energyLabels / locationLabels / equipmentLabels"] --> Sets["Validation sets"]
  Sets --> Matching["compareMatch / getEquipmentMatch / getMatchFactors"]
  Matching --> Bonus["getContextMatchBonus"]
  Slots["slotDefinitions + startOfWeek"] --> SlotsGenerated["createTimeSlots"]
  Bookings["bookings array"] --> Awareness["getWeeklyAwareness"]
  Awareness --> LabelTree["getWeeklyAwarenessLabel"]
  Score["score + recommendationTieOrder"] --> Sorted["Sorted recommendations"]
```

The recommendation pipeline is deterministic and language independent: filtering depends only on duration, scoring uses duration delta and matching bonuses, invalid-required-equipment entries are removed, and ties use the explicit `recommendationTieOrder` rather than insertion order.

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L81)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L82-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L201-L253)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L254-L295)

## Detailed Component Analysis

### Activity groups and group structure
`activityGroups` contains two groups:

| Group name | Activities | Intended meaning |
|---|---|---|
| `group.outdoors` | `cycle`, `walk` | Outdoor options where walking needs no machine and cycling needs a bike |
| `group.low` | `cross-trainer`, `bodyweight` | Low-energy indoor options, one using a machine and one requiring none |

Each group has a display-name message key and an activities array. An activity includes:

| Field | Type | Example value | Notes |
|---|---|---|---|
| `id` | String | `"cycle"`, `"walk"`, `"cross-trainer"`, `"bodyweight"` | Stable lookup identifier |
| `name` | String | `"activity.cycle.name"` | Localization key; not displayed directly |
| `durationMinutes` | Number | `20` for cycle/walk/bodyweight; `25` for cross-trainer | Duration gating in `getRecommendations` |
| `environment` | String | `"location.outdoors"` or `"location.indoors"` | Message key distinguishing outdoor or indoor environment |
| `equipment` | String | `"equipment.bike"`, `"equipment.machine"`, `"equipment.none"` | Generic equipment category message key |
| `requiredEquipment` | String or `null` | `"bike"`, `"cross-trainer"`, or `null` | Presence indicates whether availability must be checked |
| `location` | String | `"outdoors"` or `"indoors"` | Validated against `locations` during matching |
| `energyLevel` | String or `null` | `"low"`, or `null` | Validated against `energyLevels` during matching |
| `description` | String | `"activity.cycle.description"` | Localization key |
| `equipmentReason` | String | Activity-specific reason or `"equipment.notNeeded"` | Display metadata describing why equipment matters |
| `icon` | String | `"../assets/activity-option.svg"` | Static asset path used by UI layers |

The outdoor group contains:

- `cycle`: 20 minutes outdoors with a bike as required equipment. Its environment and equipment fields point to corresponding label keys.
- `walk`: 20 minutes outdoors with no required equipment and `equipment.notNeeded`.

The low-energy group contains:

- `cross-trainer`: 25 minutes indoors with a required machine and `low` energy level.
- `bodyweight`: 20 minutes indoors with no required equipment and `low` energy level.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L78)

### Derived activities array
`activities` is computed once with `flatMap` across all groups. It flattens every nested activity into a single ordered list while preserving group traversal order. Because derivation happens at load time, iteration paths remain stable.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L79-L81)

### Activity lookup map
`activityById` is constructed with `new Map(activities.map(...))`, associating each activity `id` with its object. The exported `getActivity(activityId)` returns that object or `null` when the identifier is unknown, giving callers a null-safe accessor without exposing the internal map.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L80-L81)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L286-L287)

### Language-independent recommendation tie order
Recommendation ordering deliberately does not depend on locale. The fixed sequence is:

1. `cross-trainer`
2. `cycle`
3. `bodyweight`
4. `walk`

When two candidates have equal scores, the earlier item wins because `sort` compares index positions within this array. This keeps results predictable regardless of interface language changes.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L82-L83)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L235-L248)

### Label maps and validation sets
Three label maps translate machine-readable domain values into message keys.

| Map | Keys | Values | Validation set |
|---|---|---|---|
| `energyLabels` | `low`, `normal`, `high` | `energy.low`, `energy.normal`, `energy.high` | `energyLevels` |
| `locationLabels` | `indoors`, `outdoors` | `location.indoors`, `location.outdoors` | `locations` |
| `equipmentLabels` | `bike`, `cross-trainer` | `equipment.bike`, `equipment.cross-trainer` | `equipmentTypes` |

Each validation set is created from `Object.keys` of the corresponding label map. This pairing means adding a new value to a label map automatically expands both its user-facing label and its accepted input vocabulary.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L84-L101)

### Context-match bonus weights
| Factor | Weight | Match trigger |
|---|---:|---|
| Energy | `2` | `activity.energyLevel === userState.energy` |
| Location | `1` | `activity.location === userState.location` |
| Equipment | `1` | Required equipment is absent or present in `userState.equipment` |

A known-but-mismatched factor contributes zero. If either side of an energy or location comparison is outside its allowed set, `compareMatch` returns `"unknown"`, which also contributes zero bonus. Required-equipment checks return `"match"` when nothing is required and `"unknown"` when the required equipment name or provided equipment list contains unrecognized items.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L102-L104)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L202-L234)

### Weekly slot definitions
The five seed rows define weekday offsets and times used by `createTimeSlots`:

| Row | `weekdayOffset` | `time` |
|---|---:|:---|
| 1 | `0` | `"10:30"` |
| 2 | `1` | `"10:30"` |
| 3 | `2` | `"10:30"` |
| 4 | `3` | `"16:30"` |
| 5 | `4` | `"15:30"` |

The slot factory walks `slotDefinitions` repeatedly, advancing a weekly offset every full pass, and produces up to 10 slots ahead of the current moment. Each slot receives an identifier built from the local date key and time, plus a fixed 30-minute `durationMinutes`. Outdated slots older than `now` are skipped rather than returned.

```mermaid
flowchart TD
  Start(["createTimeSlots(now)"]) --> Monday["Compute monday = startOfWeek(now)"]
  Monday --> Loop{"slots.length < 10"}
  Loop -->|"Yes"| NextDef["Read next slotDefinition"]
  NextDef --> SkipCheck{"slots already full?"}
  SkipCheck -->|"Yes"| AdvanceWeek["weekOffset += 7"]
  AdvanceWeek --> Loop
  SkipCheck -->|"No"| BuildDate["Build date from monday + weekOffset + weekdayOffset"]
  BuildDate --> Past{"date <= now?"}
  Past -->|"Yes"| AdvanceWeek
  Past -->|"No"| PushSlot["Push { id, date, time, durationMinutes: 30 }"]
  PushSlot --> AdvanceWeek
  AdvanceWeek --> Loop
  Loop -->|"No"| End(["Return slots array"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L105-L112)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L201-L217)

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L105-L112)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L201-L217)

### Date helpers with Monday-week semantics
| Function | Behavior |
|---|---|
| `localDateKey(date)` | Formats `YYYY-MM-DD` with zero-padded month and day |
| `dateFromKey(dateKey)` | Parses `YYYY-MM-DD` into a JavaScript date; month is already zero-based after subtracting one during parsing |
| `startOfWeek(date)` | Returns the Monday belonging to the same ISO week as `date` |

`startOfWeek` computes the difference using `(day + 6) % 7`, treating Sunday (`0`) as six days before Monday. This makes “this week” span Monday through Sunday consistently across the planner and awareness calculations.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L114-L132)

### Weekly awareness label decision tree
`getWeeklyAwareness` counts bookings whose date falls in `[startOfWeek(referenceDate), startOfWeek(referenceDate) + 7 days)` and then delegates to `getWeeklyAwarenessLabel`:

- `0` → `"Open Horizon"`
- `1` or `2` → `"Light Activity"`
- `3` or `4` → `"Steady Activity"`
- `5` or `6` → `"High Activity"`
- More than `6` → `"Full Week"`

The counting function is defensive: it treats non-arrays as zero, rejects non-object bookings, ensures `booking.date` is a string, and compares lexicographically inside the half-open weekly interval. Invalid or missing booking records do not crash the computation.

```mermaid
flowchart TD
  Input(["bookings, referenceDate"]) --> Start["start = startOfWeek(referenceDate)"]
  Start --> End["end = start + 7 days"]
  End --> Keys["startKey = localDateKey(start)<br/>endKey = localDateKey(end)"]
  Keys --> CheckArray{"bookings is Array?"}
  CheckArray -->|"No"| Zero["activitiesThisWeek = 0"]
  CheckArray -->|"Yes"| Filter["Filter valid bookings with date in [startKey, endKey)"]
  Filter --> Count["Count matching bookings"]
  Count --> Decision["Branch by activitiesThisWeek"]
  Zero --> Decision
  Decision -->|"0"| Open["Label = Open Horizon"]
  Decision -->|"≤ 2"| Light["Label = Light Activity"]
  Decision -->|"≤ 4"| Steady["Label = Steady Activity"]
  Decision -->|"≤ 6"| High["Label = High Activity"]
  Decision -->|"> 6"| Full["Label = Full Week"]
  Open --> Return(["{ activitiesThisWeek, label }"])
  Light --> Return
  Steady --> Return
  High --> Return
  Full --> Return
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L134-L180)

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L134-L180)

### Weekly guidance formatting
`getWeeklyGuidance` requires:

- A non-null object
- An integer `activitiesThisWeek` ≥ 0
- A `label` equal to what `getWeeklyAwarenessLabel` would produce for that count

On failure it throws `TypeError("A valid weekly awareness summary is required.")`. On success it returns `{ key: "weekly-activity-count", message }`, choosing singular “activity is” for exactly one booking and plural “activities are” otherwise.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L182-L200)

### Recommendation pipeline
`getRecommendations(timeSlot, userState)` performs four stages:

1. **Duration filter**: include only activities with `durationMinutes ≤ timeSlot.durationMinutes`.
2. **Score calculation**: base score starts at `100`, subtracts twice the unused duration delta, then adds the energy/location/equipment bonus total.
3. **Availability filter**: exclude activities whose `requiredEquipment` is neither `null` nor included in `userState.equipment`, including cases where equipment names are unknown.
4. **Sorting**: primary score descending; secondary ascending position in `recommendationTieOrder`.

```mermaid
flowchart TD
  Slot(["timeSlot, userState"]) --> Duration["Filter by durationMinutes ≤ slot.durationMinutes"]
  Duration --> Score["Score = 100 − 2 × (slot − activity).duration + bonus"]
  Score --> Available["Remove activities with unmatched required equipment"]
  Available --> Sort["Sort by descending score, then recommendationTieOrder"]
  Sort --> Result(["Ranked recommendation list"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L228-L253)

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L228-L253)

### Sample data remains decoupled from persistence
Sample definitions live entirely in domain constants. Persistence belongs to the application layer, which manages browser storage keys such as scheduled activities, user preferences, draft checkpoints, stones, and fire logs. The domain exposes only pure functions and frozen data. Consequently, a future connection to the Cairns archive can operate on top of this domain by:

- Reading or writing bookings through the application's existing storage contract.
- Passing `userState` containing current energy preference, preferred location, and available equipment into `getRecommendations`.
- Using `activityGroups` for presentation grouping without mutating it.
- Keeping recommendation decisions free of I/O so they stay testable, cache-friendly, and locale independent.
- Reusing the same date and weekly window semantics for archive-backed calendars or historical review.

Nothing in `domain.js` references `localStorage`, network endpoints, archives, or UI elements. The repository’s deployment and reliability notes reinforce that available times and activities are sample data, while stored plans and personal content remain separate.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2-L15)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L36-L78)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L254-L295)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L55-L62)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L146-L153)

## Dependency Analysis
```mermaid
graph LR
  Activities["activities"] --> Map["activityById"]
  Groups["activityGroups"] --> Activities
  Labels["energyLabels / locationLabels / equipmentLabels"] --> Sets["energyLevels / locations / equipmentTypes"]
  Sets --> Matching["compareMatch / getEquipmentMatch / getMatchFactors"]
  Bonuses["contextMatchBonuses"] --> Bonus["getContextMatchBonus"]
  Matching --> Bonus
  Activities --> Recommend["getRecommendations"]
  Bonuses --> Recommend
  SlotsDef["slotDefinitions"] --> SlotsGen["createTimeSlots"]
  WeekStart["startOfWeek"] --> SlotsGen
  DateKey["localDateKey / dateFromKey"] --> Awareness["getWeeklyAwareness"]
  Awareness --> Label["getWeeklyAwarenessLabel"]
  Recommend --> Export["trainingPlannerDomain.getRecommendations"]
  Getter["activityById.get"] --> ExportGetter["trainingPlannerDomain.getActivity"]
```

Primary coupling exists between label maps, validation sets, matching functions, and recommendation scoring. `createTimeSlots` depends on `startOfWeek` and `localDateKey`. `getWeeklyAwareness` depends on those same date helpers and the label-free awareness function. No function reaches into DOM APIs, making domain tests portable across environments.

**Adjacent Cairns**

*(Diagram Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L201-L295)

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L295)

## Performance Considerations
- `activities` and `activityById` are derived once at module load; later calls avoid recalculation.
- Filtering and scoring iterate the flat activities array once per call. With the current four-sample dataset this cost is negligible.
- Ties are resolved through array indexing instead of secondary lookups.
- `getWeeklyAwareness` performs linear scanning of bookings for the current weekly window. Larger booking collections should keep this slice bounded by keeping the collection itself sorted or indexed by date if needed.
- `createTimeSlots` recomputes candidate dates on each call but discards past slots, so long-running tabs still return a finite forward-looking pool.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and how the domain responds:

| Symptom | Likely cause | Domain behavior |
|---|---|---|
| Empty recommendation list | All durations exceed the slot or required equipment is unavailable | `getRecommendations` filters everything out |
| Unknown equipment warnings in UI | `requiredEquipment` or `availableEquipment` contains names outside `equipmentTypes` | Matches become `"unknown"` and contribute no bonus; required equipment with unknown identifiers is treated as unavailable |
| Incorrect weekly label | Dates outside `[monday, monday + 7 days)` or invalid booking format | `getWeeklyAwareness` ignores malformed entries |
| `getWeeklyGuidance` throws | Non-object input, non-integer or negative count, or mismatched label | Throws `TypeError` |
| Recalculations after reloading | Slots derive from `now`; outdated sample times disappear | `createTimeSlots` skips `date <= now` |
| Tie order feels wrong after adding languages | Language affects only message keys, never scores or indices | `recommendationTieOrder` is explicitly hardcoded |

Validating storage contents first helps distinguish user data problems from domain logic problems. The application layer handles storage errors separately; the domain assumes whatever values it receives.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L102-L104)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L134-L200)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L201-L253)

## Conclusion
The training-plan domain separates immutable sample data from all processing. Activities are grouped, flattened, and exposed through a stable lookup map. Labels double as validation keys, bonuses weight energy more heavily than location or equipment, and Monday-starting weeks provide consistent weekly windows. Recommendations combine duration efficiency, context matching, equipment availability, and a fixed tie-breaker to stay predictable across locales. Application-level persistence and future archive connections can build directly on these primitives without modifying their contracts.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Complete field-by-field reference
This table consolidates activity fields and their semantic roles.

| Field | Present in | Allowed or example values | Meaning |
|---|---|---|---|
| `id` | Every activity | `cycle`, `walk`, `cross-trainer`, `bodyweight` | Unique activity identifier |
| `name` | Every activity | Localization keys such as `activity.cycle.name` | Human-readable title key |
| `durationMinutes` | Every activity | `20` or `25` | Suggested activity length in minutes |
| `environment` | Every activity | `location.outdoors` or `location.indoors` | Environment label key |
| `equipment` | Every activity | `equipment.bike`, `equipment.machine`, `equipment.none` | Generic equipment category key |
| `requiredEquipment` | Every activity | `bike`, `cross-trainer`, or `null` | Required physical item, when any |
| `location` | Every activity | `outdoors` or `indoors` | Normalized location |
| `energyLevel` | Every activity | `low` or `null` | Normalized energy class |
| `description` | Every activity | Localization keys such as `activity.cycle.description` | Description key |
| `equipmentReason` | Every activity | Activity-specific reason key or `equipment.notNeeded` | Reason why equipment matters |
| `icon` | Every activity | `"../assets/activity-option.svg"` | Static SVG reference |

### Public API summary
| Function | Inputs | Outputs | Determinism |
|---|---|---|---|
| `getActivity` | `activityId` | Activity object or `null` | Pure |
| `getRecommendations` | `timeSlot`, optional `userState` | Ranked array of `{ activity, score, matchFactors }` | Pure for same inputs |
| `getWeeklyAwareness` | `bookings`, optional `referenceDate` | `{ activitiesThisWeek, label }` | Pure except for default date |
| `getWeeklyGuidance` | `summary` | `{ key, message }` | Pure with strict validation |
| `createTimeSlots` | optional `now` | Up to 10 upcoming slot objects | Depends on current time |
| `localDateKey` | `date` | `YYYY-MM-DD` string | Pure |
| `dateFromKey` | `YYYY-MM-DD` string | JavaScript date | Pure |
| `startOfWeek` | `date` | Monday date | Pure |

### Integration outline for a future Cairns archive
An archive connection could follow this layered approach without touching `domain.js` core logic:

1. Keep `activityGroups`, `activities`, `activityById`, label maps, validation sets, bonus weights, and `slotDefinitions` unchanged.
2. Create a planner service that loads bookings from storage or the archive, then converts them into the plain shapes expected by `getWeeklyAwareness` and `getWeeklyGuidance`.
3. Supply `userState.energy`, `.location`, and `.equipment` from saved user preferences or current session choices.
4. Replace sample-generated slots with calendar-derived slots while retaining `localDateKey`, `dateFromKey`, and `startOfWeek` for interval comparisons.
5. Continue displaying message keys through the locale layer and preserve the hardcoded `recommendationTieOrder`.

**Related Trails**

*(Section Sources)*

- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L295)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L55-L62)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L146-L153)