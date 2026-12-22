# Project Overview & Design Intent

**Referenced Files in This Document**
- README.md
- src/index.html
- src/scripts/app.js
- src/scripts/domain.js
- src/scripts/locale.js
- docs/Acta-Diurna.md
- docs/Milestones.md
- docs/state-2026-12-16.md
- docs/screen-contracts.md
- Older Builds/Older Docs/user-flow.md
- docs/reader-routes.md
- docs/A few paths through Acta Diurna.md
- AGENTS.md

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

Acta Diurna is a static, build-free prototype shaped as one public surface around the L.O.R.E. Cairns archive — distinct from the archive itself, its wiki, and its gallery. It offers a quiet place in the day where a visitor can encounter a small excerpt, fetch another, keep it privately in that browser, or write a stone of their own. The training planner remains an optional neighbouring path, not the entrance or a measure of participation. English is the default interface; Swedish is selectable from the shared header. Source excerpts and personal notes stay in their original words.

The product deliberately rejects urgency: there is no daily obligation, no designed expiry on landings, no catch-up queue, no participation rewards, no streaks and no contribution-based standing. The journey is the reward. Planning sits beside the encounter rather than defining it. The current day-oriented labels do not establish a required cadence, even though they use today-like wording.

It also establishes a clear boundary around privacy. Nothing a visitor keeps is ever submitted anywhere. The private pile lives under separate `localStorage` keys in that browser's origin. There is no account, no server, no upload, no analytics, no notification service, no live content feed and no connected public mountain. A "mountain nearby" link points only toward a possible shared cousin of the archive and is explicitly marked **not connected**.

Four public surfaces were settled between the reader routes, with cross-links from the archive footer, the wiki and the gallery back into this place. Those boundaries matter because the screen contracts describe behaviour for this specific app alone — and several of them were added after the core contract was frozen, which is why the README and `state-2026-12-16.md` record them instead.

The intended shape comes from the landing philosophy and the four-surface reading map; the dated shape comes from `state-2026-12-16.md`, written 2026-12-16 from source, tests and a day's walk — not a specification, backlog or promise.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L40)
- [Acta Diurna — Cairns front → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Acta-Diurna.md#L1-L40)
- [Reader routes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/reader-routes.md#L1-L30)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L20)

## Project Structure

At the repository root, the split is simple by design: `docs/` holds product and design decisions; `src/` holds the static application markup, styles and scripts; `assets/` holds images, icons and other static assets. The `tools/` folder contains local preparation logic for the first GitHub Pages marker, and `tests/` holds the reliability suite. There is no dependency installation step, no server and no build step — plain HTML, CSS and ES modules.

```mermaid
graph TB
    Root["Repository root"] --> Docs["docs/<br/>product and design decisions"]
    Root --> Src["src/<br/>static application shell"]
    Root --> Assets["assets/<br/>images and icons"]
    Root --> Tools["tools/<br/>prepare-static.mjs"]
    Root --> Tests["tests/<br/>reliability, drift and gone-source suites"]

    Src --> Index["index.html<br/>app shell and module load"]
    Src --> AppJS["scripts/app.js<br/>routing, state, screens, storage, shape guard"]
    Src --> Domain["scripts/domain.js<br/>activities, slots, scoring"]
    Src --> Locale["scripts/locale.js<br/>catalogue and translate"]
    Src --> Weekly["scripts/weekly-summary.js"]

    Docs --> Contracts["screen-contracts.md"]
    Docs --> Milestones["Milestones.md"]
    Docs --> StateSnapshot["state-2026-12-16.md"]
    Docs --> ReaderRoutes["reader-routes.md"]
    Docs --> UserFlow["user-flow.md"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L20)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L10)

The entry point loads four stylesheets, registers a `<script type="module">` against `src/scripts/app.js`, exposes a single `#app` main element as the route target and a visually hidden `#app-status` live region for announcements. The `noscript` block inside the same shell shows bilingual explanatory copy explaining that JavaScript is needed for reading, writing and planning, and that saved writing stays in this browser.

The shell deliberately stays empty until script execution resolves: it holds nothing but the mount point, the status region and the failure message. Everything else is driven from the route state maintained in `app.js`.

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L40-L130)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L130-L180)

## Core Components

Acta Diurna is organised around three cooperating modules rather than layered services:

| Module | Role | Where it belongs |
| --- | --- | --- |
| `app.js` | State management, routing, storage helpers, validation, shape guards, screen rendering, event listeners and templates | Shell driver |
| `domain.js` | Activity data, sample time slots, weekly awareness, guidance text and recommendation scoring | Planner data layer |
| `locale.js` | Locale table, per-language message catalogue and `translate` lookup | Interface text |
| `weekly-summary.js` | Standalone renderer consuming 4A facts and 4B guidance | Planera composition unit |

`app.js` imports the planner domain, the standalone weekly summary renderer and the locale layer at the top, then declares the persistent storage keys it touches: scheduled activities, user preferences, stones, locale, draft checkpoint and fire logs, plus the constants for the five main screens, the planning sub-screens and the seven-day visibility window for the campfire route.

The state object centres around `locale`, `screen`, `draft`, `stones`, `scheduledActivities`, `userPreferences`, `energyLevel`, `selectedTimeId`, `selectedActivityId`, and per-key boolean flags tracking whether each collection is readable. Startup warnings are captured before render so failures surface without blocking the page.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L120)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L180-L220)

## Architecture Overview

The runtime architecture is intentionally thin: the HTML shell mounts `app.js` as the single module, and that module owns navigation, rendering and storage. Data for the planner is pulled from `domain.js`; every user-facing string passes through `locale.translate`. Rendering writes into `#app`; announcements go to `#app-status`; persistence goes to `localStorage`. Cross-tab coordination uses Web Locks for stones, draft checkpoints and bookings, and `storage` events plus periodic refresh hooks for observations.

```mermaid
graph LR
    HTML["index.html<br/>#app shell and #app-status"] --> APP["scripts/app.js<br/>routing + state + storage + shape guard"]
    APP --> DOMAIN["scripts/domain.js<br/>activities, slots, scoring"]
    APP --> WEEKLY["scripts/weekly-summary.js<br/>component renderer"]
    APP --> LOCALE["scripts/locale.js<br/>messages + translate"]
    APP --> STORAGE["localStorage<br/>stones, draft, locale,<br/>bookings, preferences"]
    APP --> SCREENS["Routed screens:<br/>home, pile, write,<br/>paths, planner, times,<br/>activities, confirmation"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L80)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)

There is no network client, no request queue, no authentication token and no cache-invalidation protocol. The only outbound touch is the explicit archive, wiki and gallery links rendered from the Paths surface.

## Detailed Component Analysis

### Home / Dagen (the landing)

Home is the initial page load or the shared home navigation. Its purpose is to offer one attributed excerpt alongside nearby paths for writing, the private pile, planning and the archive. Reading alone completes a visit.

The `landings` array in `app.js` holds the three attributed archive excerpts with `id`, `text`, `title`, `author` and `url` — New Traveler's *A Note On Size*, Luna's *A Visitor's First Cairn* and Tera's *From the Keeper of the Concession Stand*. Each links outward to the Cairns archive. The primary control is **Find another**, which cycles the index through the three entries; **Keep in my pile** saves a private copy once, and the label then becomes "In your pile" rather than offering a duplicate. A side card shows the next planned activity, or "The day is still yours."

The screen has three documented states — excerpt available, already kept, and storage warning — and deliberately renders no weekly total, submission count or catch-up queue. That absence is the feature.

```mermaid
flowchart TD
    Start(["Visit begins"]) --> LoadLandings["Load landings from<br/>app.js landings array"]
    LoadLandings --> ShowExcerpt["Show one attributed excerpt"]
    ShowExcerpt --> Choice{"Visitor action"}
    Choice -->|Find another| Cycle["Advance landingIndex mod 3"]
    Cycle --> ShowExcerpt
    Choice -->|Keep in my pile| CheckStored{"Already stored?"}
    CheckStored -->|Yes| AlreadyKept["Label becomes<br/>In your pile"]
    CheckStored -->|No| SaveStone["Save under acta-diurna.stones.v1"]
    SaveStone --> AlreadyKept
    Choice -->|Write a stone| NavigateWrite["Navigate to #write"]
    Choice -->|Continue draft| RestoreDraft["Restore kept checkpoint"]
    Choice -->|Other path| RouteChoice["Navigate planner, pile or paths"]
    RouteChoice --> End(["Visit complete without submitting anything"])
    AlreadyKept --> End
    NavigateWrite --> End
    RestoreDraft --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L40)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L20)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L22-L45)

**Related Trails**

*(Section Sources)*

- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L20)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L22-L45)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L40)

### Writing and the Write Screen

The Write screen is reached from the landing's primary button or Continue draft. It presents a textarea with a 4000-character ceiling. Keystrokes are held in memory; nothing crosses into storage until a button is used.

Two destinations exist from the box:

- **Add to my pile** persists an `own` stone under the storage lock, clears an unchanged checkpoint (leaving a newer checkpoint from another tab untouched), empties the box and navigates to My pile. On failure the words remain in the box and focus returns to the textarea.
- **Keep draft for later** writes the explicit checkpoint under `acta-dioura.draft.v1`. Later edits are not saved automatically, and the page says so. The button reads "Draft checkpoint kept" while the box matches the kept checkpoint, and the last-checkpoint date is shown once one exists.

Opening the app restores a kept checkpoint into the box. `beforeunload` warns while a save is pending or when the words differ from the kept checkpoint. Saving the stone clears its unchanged checkpoint; a newer checkpoint from another tab is left alone. Failed checkpoint saves retain the current words and report a warning.

This is the boundary where unjournaled writing becomes durable — and where durability is deliberate and opt-in rather than automatic.

```mermaid
flowchart TD
    EnterWrite(["Open #write"]) --> HasDraft{"Kept checkpoint present?"}
    HasDraft -->|Yes| RestoreBox["Restore draft.text into box"]
    HasDraft -->|No| EmptyBox["Start with an empty box"]
    RestoreBox --> Type["User types up to 4000 characters"]
    EmptyBox --> Type
    Type --> ChooseAction{"Which action?"}
    ChooseAction -->|Add to my pile| TrySave{"Storage lock available?"}
    TrySave -->|Yes| PersistStone["Persist own stone,<br/>clear matching checkpoint,<br/>navigate to pile"]
    TrySave -->|No| WarnAndStay["Show translated alert,<br/>keep focus in textarea"]
    ChooseAction -->|Keep draft for later| TryCheckpoint{"Can write acta-diurna.draft.v1?"}
    TryCheckpoint -->|Yes| PersistCheckpoint["Write checkpoint,<br/>update button label"]
    TryCheckpoint -->|No| WarnAndStay
    ChooseAction -->|Leave| BeforeUnload{"Words differ from<br/>kept checkpoint?"}
    BeforeUnload -->|Yes| WarnUser["Warn before leaving"]
    BeforeUnload -->|No| LeaveQuietly["Leave without prompt"]
    PersistStone --> LeaveQuietly
    PersistCheckpoint --> LeaveQuietly
    WarnAndStay --> Type
```

**Adjacent Cairns**

*(Diagram Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L45-L65)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L120-L140)

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L45-L65)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L120-L140)

### My Pile / Min hög

The Pile lists saved stones newest first, including both own words and kept excerpts with author, title link and excerpt label. Text is inserted escaped so markup stays literal.

Removal is explicit and destructive: **Remove** opens an in-place confirmation reading *Keep the stone* / *Yes, remove*. The removal runs through the locked read-modify-write helper and filters out only that stone's id.

Export comes in two shapes:

- **Download a text copy** writes a locale-prefixed plaintext file named `acta-diurna-<locale>-<YYYY-MM-DD>.txt` containing words, attribution, source links and ISO timestamps. A stone whose source page is no longer in the landings renders `pile.gone` beside its preserved wording rather than blanking itself.
- **Backup and return** offers **Download writing backup** (`acta-diurna-writing-<YYYY-MM-DD>.json`) and **Choose a writing backup**. Choosing a file opens a preview showing the file name, stone count and whether a checkpoint is included; stones and checkpoint are restored separately or cancelled.

The backup is versioned under `acta-diurna-writing`, version 1, and includes the private stones with their original ids and dates, the kept checkpoint (or null), and source-reference snapshots for saved excerpts. It excludes unkept edits, plans, preferences and interface language. Restoration validates the file first, skips matching stone ids, stops on conflicting contents without overwriting, never replaces a different existing checkpoint, and takes each part under its own storage lock. Invalid files or unreadable storage leave everything untouched.

The important consequence of the design is separation between the readable plaintext export and the recoverable JSON backup. Only the latter carries structure.

The pile tolerates a removed source without failing the whole read. The validation hook checks the stored stone shape — required fields, kind and timestamp — at `:665` rather than requiring the stone's `sourceId` to match a landing currently in the `landings` array. Attribution rendering now guards `source.author` before it is used, so a stone pointing at a vanished archive page no longer throws during attribution and does not blank the rest of the pile (`:1043`). Both conditions landed first in an external free-running copy and were built in here in commit `8e92859` on 2026-12-21.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L65-L130)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L130-L180)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L675)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1050)
- [Agent notes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/AGENTS.md#L33-L39)

### Planning / Planera

Planning is an optional neighbour, not the entrance. The screen shows a Monday-to-Sunday week calendar with markers on days holding planned activities, a next-planned-activity card, the weekly summary (count, one of five planning-volume labels, one guidance sentence) and **Show sample times**.

Saved plans list upcoming entries chronologically and earlier plans newest-first, with the explicit note that the older group is not a record of what you did. Each plan can be removed with an in-page confirmation (*Keep this plan* / *Yes, remove*). If the target changed in another tab, a warning appears and nothing is removed; if the target is already missing, the operation is a no-op with a notice.

The booking flow is `#times` → `#activities` → `#confirmation` → back to `#planner`:

- Times shows up to five unbooked choices from a rolling ten-slot future sample pool. Confirmation is disabled until one slot is selected. Dates appear in the choices and review. The pool refreshes as time passes. Expired or newly booked selections return to the time choices with an explanation. When the pool is exhausted, **Reset sample plan** asks before clearing all plans.
- Activities recommend options grouped by category. The top recommendation carries a visible label and a "Why this suggestion?" explanation. An optional energy check-in applies only to this booking flow and is not persisted. Saved location and equipment preferences are edited here on later bookings. Recommendation score equals 100 − 2 × (slot minutes − activity minutes) plus match bonuses (energy +2, location +1, equipment +1), with ties resolved through a fixed order independent of the interface language. Equipment-dependent activities are recommended only when that equipment is marked available, but remain selectable as alternatives.
- Confirmation reviews the chosen activity and time before saving. Storage failure must be visible and must never be presented as a successful booking. Save happens under the same-origin lock, and availability and start time are re-checked inside it.

Back navigation is milestone 5: a back-arrow button appears in the upper-left corner of the times, choose-activity and confirmation screens, returning one step and preserving valid in-progress choices. Changing the time clears a downstream activity that no longer applies. Going back does not save or modify scheduled activities. Each button's accessible name identifies its destination. Focus returns to the preserved selection when possible, otherwise to the destination heading. Leaving Planning cancels an unconfirmed removal; changing the interface language preserves the removal target.

```mermaid
sequenceDiagram
    participant User as "Visitor"
    participant Planner as "Planera screen"
    participant Times as "#times"
    participant Activities as "#activities"
    participant Confirm as "#confirmation"
    participant Domain as "domain.js"
    participant Storage as "localStorage"

    User->>Planner: Open Planning
    Planner->>Domain: Derive weekly facts from bookings
    Planner-->>User: Week calendar, next activity, summary
    User->>Times: Show sample times
    Times->>Domain: Resolve rolling ten-slot pool
    Domain-->>Times: Up to five unbooked choices
    Times-->>User: Slots with dates
    User->>Confirm: Select a slot and continue
    Confirm->>Domain: Rank eligible activities by score
    Domain-->>Confirm: Grouped recommendations with explanations
    Confirm-->>User: Review chosen activity and time
    User->>Storage: Save the plan under Web Lock
    Storage-->>Planner: Success or visible error
    Planner-->>User: Saved plan, next activity updated
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L20-L115)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L65-L105)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L80)

**Related Trails**

*(Section Sources)*

- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L20-L115)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L65-L105)
- [Milestones → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Milestones.md#L200-L280)

### Paths / Stigarna

Paths exists so visitors who want to follow a thread can reach the archive and the wiki without flattening either into the app. It renders the Cairns archive and wiki links, names the "mountain nearby" as a possible shared cousin of the archive and marks it **not connected**, and makes clear that the private pile is not a publishing queue.

The reader-routes document explains why those routes sit in footers and headers — outside the stones themselves — and why the exit opens a blank page in the same tab rather than overriding the visitor's own close or homepage settings. Traffic across the four surfaces is secondary to orientation, and choosing an exit is not failing.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L105-L115)
- [Reader routes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/reader-routes.md#L1-L52)
- [A Few Paths Through Acta Diurna → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/A%20few%20paths%20through%20Acta%20Diurna.md#L1-L64)

### Language Switching

Language switching lives in the shared header and is the only interface control over locale. `changeLocale` in `app.js` guards against concurrent saves, refuses unknown locales, captures open-panel state, swaps `state.locale`, attempts to persist `acta-diurna.locale.v1`, captures any write failure into `state.localeWarning` and re-renders. The success case reports through the live region using the freshly translated key.

Switching keeps the route, valid booking choices, draft and stored collections. A failed preference write leaves the chosen language active for the visit, with a translated warning. Other open tabs keep their language until changed there or reloaded. The locale map pairs `en` with `en-GB` and `sv` with `sv-SE`; dates render through `Intl.DateTimeFormat` with that date locale, while times remain 24-hour and weeks start Monday in both. Excerpts, titles, authors and personal words are never translated — excerpts carry `lang="en"` — and the text export's headings follow the locale while words and attribution remain original. Simplified Chinese remains a future locale.

The locale catalogue lives in `locale.js` behind `locales` and one message map per language, accessed through `translate(locale, key, values)` with parity coverage from the test suite.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L150)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)
- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L200-L235)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L160-L180)

### Screen and Route Contract Summary

The documented route set is one page with hash routes. Unknown routes fall back to `#home`. The following table summarises the contract shape per surface.

| Surface | Routes | Purpose | Entry | Key actions |
| --- | --- | --- | --- | --- |
| Home / Dagen | `#home` | One attributed excerpt with nearby paths | Initial load or shared home navigation | Browse another excerpt, keep privately, navigate elsewhere |
| Write | `#write` | Own words, optional checkpoint | Landing primary button | Add to pile or keep draft for later |
| My pile | `#pile` | Private local collection | Navigation | Remove with confirmation, export text, import backup |
| Planning | `#planner` | Current week, next activity, weekly summary | Navigation or successful booking | Show sample times, review saved plans |
| Available times | `#times` | Sample slot selection | Planning | Choose one slot and continue |
| Activities | `#activities` | Recommended and alternative activities | Times continuation | Pick activity, adjust energy, edit preferences |
| Confirmation | `#confirmation` | Review before saving | Activities continuation | Save the plan or cancel |
| Paths | `#paths` | Archive, wiki and gallery links | Navigation | Follow reader routes outward |

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L15-L25)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L153)

## Dependency Analysis

The codebase has deliberately shallow coupling. `app.js` is the only component importing anything — the planner domain, the weekly summary renderer and the locale translator. `weekly-summary.js` consumes exported facts without touching storage. `domain.js` exposes activity groups, a pre-built `activityById` Map, tie-breaking order, energy and location labels, and derives recommendations and weekly counts without accessing DOM or `localStorage`. `locale.js` exposes `locales` and `translate` and nothing interactive.

```mermaid
graph TD
    AppJS["app.js"] --> DomainJS["domain.js"]
    AppJS --> WeeklySummaryJS["weekly-summary.js"]
    AppJS --> LocaleJS["locale.js"]
    DomainJS --> NoDeps["Pure data functions"]
    WeeklySummaryJS --> DomainJS
    LocaleJS --> NoDeps2["No dependencies"]
    AppJS --> Storage["localStorage"]
    AppJS --> DOM["DOM nodes<br/>#app, #app-status"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L10)
- [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js#L1-L80)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L20)

Storage keys form their own flat dependency graph keyed by purpose. Stones, draft checkpoint and locale are application-scoped; bookings and preferences belong to the planner namespace. There is no foreign schema and no migration step, which matters because the shipped contracts treat these formats as part of the contract.

| Storage key | Shape | Consumer |
| --- | --- | --- |
| `acta-diurna.stones.v1` | `{version, items}` with `id`, `kind`, `sourceId`, `text`, `createdAt` | Home Keep, Pile, backup |
| `acta-diurna.draft.v1` | `{version, items}` with a single `id: "draft"` | Write screen checkpoint |
| `acta-diurna.locale.v1` | `"en"` or `"sv"` plain string | Header language choice |
| `training-planner.scheduled-activities.v1` | `{version, items}` with `slotId`, `date`, `time`, `activityId` | Planner and weekly summary |
| `training-planner.user-preferences.v1` | `{version, items}` with `location` and `equipment` | Activity recommendation eligibility |

The shape validation performed by `isValidStoredStone` at `:665` enforces `kind`, non-empty `text`, finite `createdAt`, and a consistent `sourceId` strategy depending on stone kind — own stones have `null`, saved stones hold a non-empty string. The old requirement that the id must resolve in the current `landings` array was replaced precisely so a removed archive link could degrade gracefully while the stone's own words survived.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L105-L140)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L680)

## Performance Considerations

Because there is no build step, no bundler and no framework, performance considerations collapse into a handful of deliberate trade-offs.

- The whole interface is one module loaded synchronously into one shell; there is no lazy screen bundle to split. The cost paid is a larger initial parse rather than navigation-time latency.
- Routing is hash-based, so the entire app renders on each route change. Selection preservation means the affected screens redraw only after state and template resolution — unchanged state is skipped, which avoids redundant diff work and focus loss.
- The most expensive recurring work is the planner's sample-time recalculation as time passes. It runs on storage events, focus transitions, visibility changes and a 30-second interval. The final availability check happens inside the save lock, so the expensive recomputation is bounded by the lock boundary.
- Recommendation scoring uses a flat list plus an `activityById` Map, making lookups constant time. Ranking itself is linear in the small sample pool, so it scales trivially within the current bounds.
- Textarea input is unthrottled and in-memory only; persistence only happens on explicit buttons. There is no debounced autosave and therefore no hidden disk churn during typing.
- The text export writes directly to a generated filename constructed from the current locale and date. The JSON backup constructs the full v1 shape once and hands it to the download payload without intermediate serialization loops in the hot path.
- LocalStorage writes are serialized through `updateStoredItems`, which acquires an exclusive Web Lock per key, performs a fresh read and validation inside the lock, then writes once. This is deliberately conservative rather than optimised for throughput, because the threat model is accidental overwrite between tabs, not raw write speed.

The three test suites run against Node 24 without installation:

| Suite | Responsibility | Composition |
| --- | --- | --- |
| `tests/reliability.test.mjs` | Storage integrity, lock queues, backups, keystroke escape, locale parity and publish mechanics | Locale, domain, weekly summary and app imported together |
| `tests/stoneDrift.test.mjs` | Kept wording compared against the live landing so rewritten archive text cannot silently rewrite a saved copy | Reads the rendered pile from the composed environment |
| `tests/goneSource.test.mjs` | A stone whose source page is gone degrades the stone, never the pile | Validates the attribution guard, shape validator and `pile.gone` rendering together |

The reliability suite exercises storage and lock constraints without a real browser; DOM exposure is minimal. Automated coverage does not replace browser checks for rendering, keyboard focus and native cross-tab events. The suite stopped at 96 cases after the checkpoints and backup pass; the README records 98 automated tests passing for local acceptance on 2026-12-16. Automated coverage does not replace browser checks for rendering, keyboard focus and native cross-tab events.

*(Dated 2026-12-22: the three suites in the table above are five now — `tests/linkChain.test.mjs` and `tests/publicLogs.test.mjs` joined when the public log surface arrived. The current README counts the reliability suite at 87 cases as of 2026-12-20 and defers exact numbers to running the commands, so the 96-and-98 sentences above stay as the dated record of that week.)*

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L130-L180)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L140-L200)
- [Agent notes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/AGENTS.md#L27-L33)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L680)

## Troubleshooting Guide

Failure handling is uniform across the critical paths: show the warning, keep the visitor's words, never pretend the save succeeded, and never allow a failed preference write to discard the currently active language.

- **Web Lock unavailable.** Saves stop with a translated alert rather than risking another tab's work. Preferences and locale fall back to plain last-write-writes; everything else refuses to mutate. The warning directs the visitor to reload so all writers share the protected implementation.
- **Invalid stored data.** Affected collections are validated on read, reported with a warning and left untouched on further save attempts. No stale data is replaced.
- **Storage quota exhaustion.** Stone and note saves fail open: the draft remains in the box, focus returns to the textarea, and the live region reports the translated condition. The same pattern applies to checkpoint persistence and booking saves.
- **Conflict detection.** Duplicate stones are prevented; competing bookings produce a visible conflict; an already-removed target becomes a no-op with a notice; a target that changed in another tab produces a warning and closes confirmation for fresh review rather than deleting the wrong plan.
- **Expired or newly booked time slots.** These are cleared from the active selection with an explanation, so the confirmation never presents an impossible pair.
- **Failed language preference write.** The chosen language remains active for the visit and a warning appears. The saved value is simply not durable beyond this browser session.
- **Offline restoration.** A backup preview validates before offering restore steps. Matching stone IDs are skipped, differing contents stop that part without overwriting, a different existing checkpoint is never replaced, unfinished words in the current tab stay intact, and each part takes its own storage lock. One part succeeding does not promise the other succeeded.
- **Removed archive source.** A `saved` stone whose `sourceId` no longer resolves in the live `landings` array is rendered with its own `pile.gone` note beneath preserved words, rather than throwing during attribution or invalidating the whole collection. The underlying store remains untouched until the visitor removes it.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L130-L200)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L80-L153)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L160-L200)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L660-L680)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1050)
- [Agent notes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/AGENTS.md#L33-L39)

## Conclusion

Acta Diurna is one of four public surfaces around the L.O.R.E. Cairns archive — distinct from the archive, the wiki and the gallery — and it earns its name by being quiet. It offers temporally adjacent rather than daily encounters, with no expiry, no streaks, no participation rewards and no required cadence. Reading alone completes a visit; keeping is entirely optional; leaving requires nothing.

What works today is bounded and explicit: Home/Dagen with three attributed excerpts, manual browsing and private saving; My pile/Min hög with deletion confirmation, plaintext plus JSON exports and graceful degradation when an archived source vanishes; Planning/Planera with the sample activity flow including back navigation, selection preservation and a saved-plans list; and Paths/Stigarna with explicit links to the original archive and wiki, naming the possible shared mountain as not connected.

What does not exist is equally explicit: no connected public mountain, no publishing flow, no account, no notification service and no live content feed. Keeping a stone never submits it anywhere. The private pile is not a queue. Uncheckpointed writing survives navigation within the open app, not a page reload — but explicit checkpoints and the recoverable JSON backup give visitors a deliberate bridge.

Three test suites keep the shape of that promise verifiable: a reliability suite covering storage, locks, backups and publish mechanics; `stoneDrift.test.mjs`, which asserts that a rewritten landing cannot silently rewrite a kept copy; and `goneSource.test.mjs`, which asserts that a vanished archive page degrades one stone's note instead of breaking the pile. Both degraded behaviours come from the free-running copy `Acta-Diurnas` and were ported into this repository in commit `8e92859` on 2026-12-21 — the attribution guard, the shape-only validator and the `pile.gone` presentation together.

The intended behaviour lives in the screen contracts and the milestones; the dated reality of what actually ships is captured in `state-2026-12-16.md`, written from source, tests and a day's walk. Readers should treat the contract as the agreement about how the thing should behave, and the snapshot as the record of what was built by the 2026-12-16 checkpoint and backup work. Neither one is a promise about the next release.

**Related Trails**

*(Section Sources)*

- [State snapshot, 2026-12-16 → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/state-2026-12-16.md#L1-L20)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L145-L153)
- [Milestones → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Milestones.md#L1-L60)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L40)
- [Agent notes → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/AGENTS.md#L33-L39)