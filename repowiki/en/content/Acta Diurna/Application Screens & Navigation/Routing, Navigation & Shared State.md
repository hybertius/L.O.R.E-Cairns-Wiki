# Routing, Navigation & Shared State

**Referenced Files in This Document**
- src/scripts/app.js
- src/index.html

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
This document explains the application’s routing and navigation layer. It separates top-level screens from planning sub-steps, decodes browser history routes into a single-screen state, enforces valid planning state, dispatches DOM events into screen actions, and synchronizes shared storage across browser tabs while keeping editor drafts and the current route isolated per tab.

The navigation contract is centered around two screen lists:
- Top-level screens: `home`, `pile`, `write`, `paths`, `planner`, `fire`.
- Planning sub-steps: `times`, `activities`, `confirmation`.

The guard behavior guarantees that direct URLs such as `#confirmation` or `#activities` never render incomplete planning state.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L40-L42)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L17-L26)

## Project Structure
The routing layer lives entirely inside the client-side entry script. The HTML shell provides the root element and the live status region used by screen rendering and focus management.

```mermaid
graph TB
  HTML["index.html<br/>Root main element and status region"] --> APP["app.js<br/>Router, store, event dispatch, render"]
  APP --> DOMAIN["domain.js<br/>Planning domain data"]
  APP --> WEEKLY["weekly-summary.js<br/>Weekly summary renderer"]
  APP --> LOCALE["locale.js<br/>Translations and locale"]
  APP --> STORAGE["localStorage<br/>Stones, activities, fire logs,<br/>preferences, draft checkpoint"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L17-L26)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L5)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L6-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2026-L2033)

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L13)

## Core Components

### Screen Sets
| Concept | Values | Responsibility |
|---|---|---|
| Top-level screens | `home`, `pile`, `write`, `paths`, `planner`, `fire` | Independent destinations with their own stored resources and editing workflows. |
| Planning sub-steps | `times`, `activities`, `confirmation` | Dependent steps inside the planner workflow that require a selected time slot and activity. |
| Current screen state | `state.screen` | Single source of truth driving which screen function renders. |
| Header link set | `home`, `pile`, `planner`, `paths`, `fire` | Top-navigation links computed during header rendering. |

Top-level values control whether normal navigation is accepted, while planning values are validated by route guards before any screen content is rendered.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L40-L42)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1013-L1035)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1765-L1832)

### Navigation Function
The `navigate(screen, { replace })` function performs ordered UI-state preparation, history mutation, rendering, focus handling, and scrolling:

1. Calls `refreshStoredState()`.
2. Clears `state.removingStoneId`.
3. Clears `state.removingBooking`.
4. Assigns `state.screen = screen`.
5. Writes `{ screen }` to browser history using `pushState` or `replaceState`.
6. Updates the hash through the generated URL.
7. Calls `render()`.
8. Focuses `section h2`.
9. Scrolls the viewport to zero with `behavior: "instant"`.

Using `replace` produces an in-place history update instead of creating another back/forward entry.

```mermaid
flowchart TD
  Start(["navigate(screen, options)"]) --> Refresh["refreshStoredState()"]
  Refresh --> ClearIds["Clear removingStoneId and removingBooking"]
  ClearIds --> SetScreen["Assign state.screen"]
  SetScreen --> History["Write replaceState or pushState with { screen }"]
  History --> Render["render()"]
  Render --> Focus["focusTarget('section h2')"]
  Focus --> Scroll["Scroll to zero with instant behavior"]
  Scroll --> End(["Navigation complete"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L555-L567)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1568-L1598)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L555-L567)

### Route Decoder
`readRoute()` decodes the active fragment and normalizes it into the public screen set:

- Decodes `window.location.hash.slice(1)` as the candidate screen.
- Accepts the value only when present in both `mainScreens` and `planningScreens`.
- Rejects unknown fragments by assigning `home`.
- Forces non-planner screens to clear `removingBooking`.
- Forces `activities`/`confirmation` without a selected time slot to `planner`.
- Forces `confirmation` without a selected activity to `activities`.
- Normalizes `history.replaceState({ screen }, "", "#screen")` without appending additional entries.

These rules exist so that bookmarks, back-button jumps, direct pasted URLs, or malformed hashes cannot place the application in an invalid planning state.

```mermaid
flowchart TD
  Decode["Decode window.location.hash slice(1)"] --> Known{"Screen known?"}
  Known -->|No| Home["Assign home"]
  Known -->|Yes| Keep["Keep decoded screen"]
  Home --> GuardNonPlanner["Clear removingBooking for non-planner screens"]
  Keep --> GuardNonPlanner
  GuardNonPlanner --> TimeGuard{"Activities or confirmation without selected time?"}
  TimeGuard -->|Yes| Planner["Force planner screen"]
  TimeGuard -->|No| ActivityGuard{"Confirmation without selected activity?"}
  ActivityGuard -->|Yes| Activities["Force activities screen"]
  ActivityGuard -->|No| Finalize["Keep requested screen"]
  Planner --> Replace["replaceState with normalized screen"]
  Activities --> Replace
  Finalize --> Replace
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)

### Event-Driven Dispatch Layer
All user interactions reach the router through two listeners attached to the application root.

#### Click Dispatch
The click handler:

1. Returns immediately if `state.saving` is true or the event target is not an `Element`.
2. Resolves the nearest ancestor button containing `data-action`.
3. Returns immediately if no action button exists or its `disabled` attribute is set.
4. Branches over every supported action name.
5. Throws `Unknown action` for unrecognized `data-action` values.

Important click paths related to navigation include `navigate`, `back`, `show-times`, `select-time`, `confirm-time`, `select-activity`, `confirm-activity`, `confirm-booking`, booking removal handlers, plan reset, and fire controls. The `navigate` branch accepts only destination values present in `mainScreens`, preserving the separation between top-level screens and planning sub-steps.

```mermaid
flowchart TD
  Click["click(event)"] --> Saving{"state.saving or invalid target?"}
  Saving -->|Yes| Ignore["Ignore event"]
  Saving -->|No| Button{"Nearest [data-action] button enabled?"}
  Button -->|No| Ignore
  Button -->|Yes| Switch{"Supported action name?"}
  Switch -->|navigate| MainCheck{"Destination in mainScreens?"}
  MainCheck -->|Yes| DoNavigate["Call navigate()"]
  MainCheck -->|No| Ignore
  Switch -->|other supported actions| HandleAction["Handle action and render()"]
  Switch -->|unknown| Throw["Throw Unknown action"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1812-L1900)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1901-L1989)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1812-L1900)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1901-L1989)

#### Change Dispatch
The change listener handles three distinct responsibilities:

| Control | Condition | Behavior |
|---|---|---|
| `writing-backup-file` input | Matches file input ID | Reads and validates the imported backup, shows preview actions, and renders relevant warnings. |
| `interface-language` select | Matches interface language ID | Changes the locale, persists preferences when possible, updates rendered text, and focuses the selector. |
| Context field controls | Active screen is `activities`; target is an input or select; control has `data-context-field` | Applies energy, location, or equipment preference, preserves keyboard focus, saves user preferences, and re-renders the activity screen. |

Context-field changes compute new state, reject invalid values early, preserve panel open state, throw when expected focus identifiers are missing, and then call `saveUserPreferences` before re-rendering.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1599-L1763)

### Leave Prevention Guard
A single `beforeunload` handler blocks browser navigation when:

- A storage write is in progress (`state.saving`), or
- There is an unfinished draft that does not match the persisted checkpoint.

The guard uses `event.preventDefault()` and sets `event.returnValue` to trigger standard browser prompts.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2000)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L241-L251)

### Cross-Tab Shared State Synchronization
Shared persistence keys include:

- `STORAGE_KEY`: scheduled activities.
- `STONES_STORAGE_KEY`: private stones.
- `FIRE_STORAGE_KEY`: fire logs.
- Additional preference and draft keys remain per-tab focused after navigation.

The global `storage` listener triggers `refreshVisibleState()` only when:

- The storage area is `window.localStorage`, and
- The changed key is `null`, `STORAGE_KEY`, `STONES_STORAGE_KEY`, or `FIRE_STORAGE_KEY`.

`refreshVisibleState()` also responds to:

- `pageshow` on `window`,
- `focus` on `window`,
- `visibilitychange` on `document`,
- A `setInterval` running every 30 seconds.

Inside the refresh routine:

1. If saving is active or the document is not visible, it returns immediately.
2. It compares a snapshot of `stones`, `scheduledActivities`, warning flags, and `fireLogs`.
3. It recomputes the time context string.
4. For unchanged snapshots and stable time contexts, it skips rendering.
5. On the write screen, it updates inline warning and submit control states.
6. Otherwise, it rerenders, attempts focus recovery, falls back to `section h2`, and stores the latest time context.

Draft text and the last visited route remain isolated per tab because they are mutable in-memory fields and the most recent route is written with `replaceState` rather than pushed onto shared tab history. Only explicitly synchronized stored collections cross tab boundaries.

```mermaid
sequenceDiagram
  participant TabA as "Browser Tab A"
  participant Storage as "localStorage"
  participant TabB as "Browser Tab B"
  TabA->>Storage: Write stone, activity, or fire log
  Storage-->>TabB: storage event
  TabB->>TabB: Check storageArea and storage key
  TabB->>TabB: refreshVisibleState()
  TabB->>TabB: compare snapshot and time context
  TabB->>TabB: render() if data changed
  TabB->>TabB: Recover focus or section heading
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L635-L695)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2013)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L635-L695)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2013)

## Architecture Overview
The routing system connects HTML, route decoding, in-memory state, guarded transitions, rendering functions, and storage synchronization.

```mermaid
graph TB
  HTML["index.html<br/>#app and #app-status"] --> RootEvents["Root click and change listeners"]
  WindowEvents["popstate, storage,<br/>focus, pageshow,<br/>visibilitychange, interval"] --> ReadRoute["readRoute()"]
  WindowEvents --> Visible["refreshVisibleState()"]
  ReadRoute --> State["state.screen and guard results"]
  Visible --> State
  State --> Render["render() switch"]
  Render --> ScreenRender["Home, Pile, Write, Paths,<br/>Fire, Planner, Times, Activities, Confirmation"]
  Render --> History["window.history.replaceState"]
  RootEvents --> Navigate["navigate()"]
  Navigate --> State
  Navigate --> Render
  ScreenRender --> Storage["localStorage"]
  Storage --> WindowEvents
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L17-L26)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1812-L1837)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1568-L1598)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2033)

## Detailed Component Analysis

### Navigation vs Route Guards
| Operation | Expected Result | Reason |
|---|---|---|
| Navigate to a top-level screen | Valid transition | Destination must belong to `mainScreens`. |
| Navigate to a planning sub-step through `navigate` | Not accepted directly | Sub-steps are entered through `confirm-time` and `confirm-activity`, not generic navigation. |
| Load `#confirmation` directly | Redirects to `activities` | No selected activity is guaranteed. |
| Load `#activities` directly | Redirects to `planner` | No selected time slot is guaranteed. |
| Load `#invalid-hash` | Redirects to `home` | Fragment is not a recognized screen. |
| Back navigation during planning | Normalized by `readRoute` | Keeps `removingBooking` cleared outside the planner context. |
| Direct `#activities` while editing | Renders `planner` because selection is missing | Prevents incomplete flow state. |

The guard order matters: normalization happens first, followed by planner-time validation, followed by activities-confirmation validation, followed by final history normalization.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L555-L567)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1568-L1598)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)

### Render and Focus Contract
After route resolution and before any screen function renders, `render()`:

1. Sets the document language, title, and description from translations.
2. Validates the selected time slot against available slots and existing bookings; invalid selections invoke `invalidateSelectedTime()`.
3. Switches on `state.screen` and delegates to the appropriate screen renderer.
4. Saves the current time context.
5. Replaces the URL hash through `window.history.replaceState`.

Each screen renderer then injects HTML under `#app` and records its own `dataset.screen` identifier. After navigation via `navigate()`, focus moves to `section h2`; after route-driven rendering, popstate handling repeats the same focus pattern.

```mermaid
sequenceDiagram
  participant Popstate as "popstate handler"
  participant Router as "readRoute()"
  participant Store as "refreshStoredState()"
  participant Render as "render()"
  participant Screen as "Screen renderer"
  Popstate->>Store: Load fresh stored collections
  Store-->>Popstate: Stones, activities, fire logs
  Popstate->>Router: Normalize state.screen
  Router-->>Popstate: Guaranteed valid screen
  Popstate->>Render: Build document metadata and call switch
  Render->>Screen: Delegate based on state.screen
  Screen-->>Render: Inject #app content
  Render-->>Popstate: Update history hash
  Popstate->>Popstate: Focus section h2
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1568-L1598)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2005-L2011)

### Planning Sub-Step Transition Flow
```mermaid
flowchart TD
  Planner["Planner screen"] --> ShowTimes["Click show-times"]
  ShowTimes --> Times["Times screen"]
  Times --> SelectTime["Select available time slot"]
  SelectTime --> ConfirmTime["Confirm time"]
  ConfirmTime --> Activities["Activities screen"]
  Activities --> SelectActivity["Select activity"]
  SelectActivity --> ConfirmActivity["Confirm activity"]
  ConfirmActivity --> Confirmation["Confirmation screen"]
  Confirmation --> Save["Confirm booking"]
  Save --> Planner
  Activities -->|Missing time slot| Planner
  Confirmation -->|Missing activity| Activities
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1660-L1685)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1706-L1754)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1756-L1792)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1794-L1801)

### Data Validation Before Rendering
Several validations prevent invalid rendering:

| Check | Location | Effect |
|---|---|---|
| Selected slot unavailable or already booked | `render()` | Invalidates the slot and resets planner context. |
| Selected slot lost before confirming | `confirm-time` handler | Restores times screen. |
| Missing selected activity | `renderActivityScreen()` | Redirects back to the times screen. |
| Missing activity at confirmation | `renderConfirmationScreen()` | Redirects to the activities screen. |
| Unrecognized action name | Click default branch | Throws `Unknown action`. |
| Draft exceeding limits or locked storage | `keep-draft`, save, and unload logic | Disables unsafe buttons and prevents leaving. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1568-L1598)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1706-L1754)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1756-L1792)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1812-L1837)

### Storage-Synchronized Visibility Model
The cross-tab model treats storage as the authoritative collection of stones, activities, and fire logs. In-memory draft text and the currently visible route stay local to one tab. The visibility check avoids unnecessary rendering when a background tab is idle, saving CPU cycles and preventing redundant history writes.

| Trigger | Guard | Behavior |
|---|---|---|
| `storage` | Storage area is `localStorage` and key belongs to allowed set | Re-evaluate collections and warnings. |
| `pageshow` | Always | Re-evaluate collections. |
| `focus` | Always | Re-evaluate collections. |
| `visibilitychange` | Always | Re-evaluate collections. |
| 30-second interval | Always | Periodically catch stale state. |

If the application is saving or not visible, `refreshVisibleState()` exits immediately. This protects ongoing exclusive lock operations from triggering extra work while still allowing eventual consistency.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L635-L695)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2013)

## Dependency Analysis
```mermaid
graph LR
  App["app.js<br/>Routes, state, dispatch"] --> Domain["domain.js<br/>Planning domain"]
  App --> WeeklySummary["weekly-summary.js<br/>Weekly summary component"]
  App --> Locale["locale.js<br/>Translation lookup"]
  App --> LocalStorage["localStorage<br/>Stones, activities,<br/>fire logs, preferences, draft"]
  App --> History["window.history<br/>PushState and replaceState"]
  App --> DOM["DOM elements<br/>#app and #app-status"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L5)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L6-L10)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L555-L567)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2033)

Key coupling points:

- The router depends on `domain.js` only for planning-related queries and time-slot generation.
- The `weekly-summary.js` module is used purely for rendering a presentation block.
- LocalStorage is accessed indirectly through typed `readStoredItems` helpers and `updateStoredItems` wrappers.
- Browser history and focus targets are updated consistently after every navigable state change.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L5)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L118-L133)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L555-L567)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2002-L2033)

## Performance Considerations
- Snapshot comparison inside `refreshVisibleState()` serializes only the necessary arrays and warning flags, avoiding full DOM diffing until data genuinely changes.
- Time context stabilization adds another cheap invariant check so identical scheduling data does not force a re-render solely because the clock advanced.
- Visibility gating prevents background tabs from executing rendering loops.
- The 30-second poll catches scenarios where other events did not fire, but it is deliberately bounded and lightweight.
- `replaceState` keeps the back-stack compact after normal route decoding, while explicit navigation can use `pushState` when user intent warrants a new entry.
- The click handler short-circuits quickly for disabled buttons, inactive saving, or non-button ancestors holding `data-action`.

## Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| Directly opening `#confirmation` jumps elsewhere | Missing required planning selection | `readRoute()` forces `activities` when the activity is absent. |
| Directly opening `#activities` jumps to planner | Missing selected time slot | `readRoute()` forces `planner` when no slot is selected. |
| Clicking a routed element throws `Unknown action` | Unsupported or misspelled `data-action` | Add the intended action case or remove the unsupported attribute. |
| Navigation silently ignored | Target button is `disabled` or nested under an element holding `data-action` | Enable the button and ensure the intended element is the actual clickable control. |
| Leaving page blocked unexpectedly | Draft is unsaved and does not match checkpoint | Complete or persist the draft, or verify `draftReadable` and `hasUncheckpointedDraft()` conditions. |
| Storage warning appears after changing tabs | Another tab changed stored collections | Allow `refreshVisibleState()` to repopulate state; keep the tab focused or visible for faster updates. |
| Planning data differs between tabs briefly | Storage sync runs on event and periodic checks | Wait for `storage`, `focus`, `pageshow`, `visibilitychange`, or the 30-second interval to converge. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L635-L695)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L241-L251)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1812-L1837)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1839-L1852)

## Conclusion
The routing layer defines a clear boundary between independent screens and dependent planning sub-steps. The `navigate` function establishes a deterministic transition sequence, while `readRoute` enforces safety for all programmatic and direct navigation paths. The click dispatcher rejects unknown actions, honors saving state, and enforces disabled-control contracts. Change events isolate backup imports, locale switching, and activity context editing. Finally, the `storage`, focus, visibility, and interval listeners keep persistent collections consistent across tabs without leaking per-tab drafts or routes into shared tab history. Together, these layers keep the visible application always in a validated and recoverable state.