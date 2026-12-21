# Write Screen & Draft Checkpoint

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/domain.js
- src/styles/screens.css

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
This document describes the `write` screen — produced by `renderWriteScreen` — and the draft-checkpoint subsystem shared by write and pile screens. It explains the form markup, the draft model stored in state and in `acta-diurna.draft.v1`, the checkpoint lifecycle (`keepDraftCheckpoint`, `sameDraftCheckpoint`, `clearDraftCheckpoint`, `hasUncheckpointedDraft`), the warning keys that map onto user-facing messages, and the submit path that appends a new stone and navigates back to the pile. It also documents the related planning form in `renderPlannerScreen`, where saving a plan no longer depends on an assigned legacy activity: a plan may contain arbitrary title text plus optional time and notes fields (free-form), while "Keep Activity" stores only `title` + `notes` as a reusable template without scheduling anything. The Keep / Use Activity buttons live next to Save plan inside the same form region, and the saved-activities list is rendered immediately below them.

## Project Structure
The write screen, its draft-checkpoint logic, and the planner form all live inside the application script. The relevant pieces are:

- Constants for storage keys, including `DRAFT_STORAGE_KEY`.
- The `state` object holding `draft` (in-memory editor text), `draftCheckpoint` (persisted snapshot), `planDraft`, `savedActivities`, and the various `*Readable` flags (`stonesReadable`, `draftReadable`, `plansReadable`, `activitiesReadable`).
- Validation helpers: `isValidPlan`, `isValidSavedActivity`, `samePlan`, `sameSavedActivity`, `isValidDraftCheckpoint`, `sameDraftCheckpoint`, `isActivityKept`, `readExpectedActivity`, `applySavedActivity`.
- Mutators: `keepDraftCheckpoint`, `clearDraftCheckpoint`, `savePlans`, `saveSavedActivities`.
- Query helper: `hasUncheckpointedDraft`.
- Rendering: `renderWriteScreen`, `renderPlannerScreen`, `renderSavedActivities`, `renderSavedPlan(s)`.
- Event wiring: input listeners on `#stone-text` and the four `data-plan-field` controls, click listener dispatching `keep-draft` / `keep-activity` / `use-activity` / `confirm-use-activity` / `cancel-use-activity`, global submit handlers on `#stone-form` and `#plan-form`, and `refreshVisibleState` updates.

```mermaid
flowchart TB
    A["renderWriteScreen()"] --> B["Form markup<br/>id=stone-form, textarea#stone-text"]
    B --> C["Checkpoint button<br/>data-action='keep-draft'"]
    B --> D["Submit button"]
    B --> E["Back to Pile link"]
    B --> F["Back Home link"]
    G["Input event on #stone-text"] --> H["Update state.draft"]
    G --> I["Recompute checkpointKept via hasUncheckpointedDraft()"]
    J["Click 'keep-draft'"] --> K["keepDraftCheckpoint()"]
    L["Submit #stone-form"] --> M["preventDefault() + validate text"]
    M --> N["saveStones() with own stone"]
    N --> O["clearDraftCheckpoint(checkpoint)"]
    O --> P["navigate('pile')"]

    Q["renderPlannerScreen()"] --> R["Form id=plan-form<br/>title/date/time/notes"]
    R --> S["Save plan button"]
    R --> T["Keep activity button<br/>data-action='keep-activity'"]
    U["Saved activities list"] --> V["Use activity<br/>Confirm use<br/>Cancel use"]
    W["Submit #plan-form"] --> X["savePlans() -> append plan"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1178)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1950-L1970)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1972-L1990)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1536-L1544)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L20)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1950-L1990)

## Core Components
- **`state.draft`** — the current in-memory editor value shown in the `<textarea>`.
- **`state.draftCheckpoint`** — the persisted checkpoint snapshot read from `acta-diurna.draft.v1`; validated by `isValidDraftCheckpoint` (requires `id === "draft"`, string `text` between 1 and 4000 characters, and a valid ISO-like `savedAt`).
- **`state.planDraft`** — the in-memory planner form `{ title, date, time, notes }`.
- **`state.savedActivities`** — the list of reusable `(id, title, notes)` templates.
- **`isValidPlan(plan)`** — enforces id/title length, a well-formed local date, optional time matching `HH:MM`, and notes ≤ 4000 chars.
- **`isValidSavedActivity(activity)`** — enforces an id and a non-empty trimmed title, plus an optional notes string ≤ 4000 chars.
- **`sameDraftCheckpoint(left, right)`** — compares two checkpoints structurally by `text` and `savedAt`, short-circuiting when either is nullish.
- **`isActivityKept()`** — returns true when `savedActivities` already contains an entry with the same `title` and `notes` as `state.planDraft`.
- **`keepDraftCheckpoint()`** — writes a new checkpoint under the storage lock; throws `"draft-changed"` when another tab replaced the expected snapshot before the write.
- **`clearDraftCheckpoint(expected)`** — removes the entry only if the current item still matches `expected`.
- **`hasUncheckpointedDraft()`** — decides whether the in-memory draft diverges from the persisted checkpoint or storage is unreliable.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L132-L156)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L249-L265)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L248)

## Architecture Overview
The write screen is rendered on demand and wired through event listeners. State changes propagate to the DOM either by re-rendering or by targeted patches via `refreshVisibleState`. The planner screen extends the same pattern with a multi-field form whose individual controls update the submit and "Keep activity" button states without a full re-render; saving a plan appends an immutable plan record, while keeping an activity appends a lightweight template.

```mermaid
graph TB
    subgraph "DOM"
        FORMWRITE["form#stone-form"]
        TEXTAREA["textarea#stone-text"]
        CHECKBTN["button[data-action='keep-draft']"]
        SUBMITWRITE["button[type='submit']"]
        BACKPILE["button[data-action='navigate', data-screen='pile']"]
        BACKHOME["button[data-action='navigate', data-screen='home']"]

        FORMPLAN["form#plan-form"]
        PLANINPUTS["input[name=title/date] + input[name=time] + textarea#plan-notes"]
        SUBMITPLAN["button[type='submit']"]
        KEEPACT["button[data-action='keep-activity']"]
        USEACTBUTTON["button[data-action='use-activity']"]
        CONFIRMUSE["button[data-action='confirm-use-activity']"]
        CANCELUSE["button[data-action='cancel-use-activity']"]
    end

    subgraph "App Script"
        RENDERWRITE["renderWriteScreen()"]
        RENDERPLAN["renderPlannerScreen()"]
        SAVEPLAN["savePlans()"]
        SAVEACT["saveSavedActivities()"]
        INPUTWR["input handler #stone-text"]
        INPUTPL["input handler data-plan-field"]
        CLICK["click handler dispatching keep-draft/keep-activity/use-activity"]
        SUBMITLISTEN["submit listener on plan/form & stone-form"]
        NAV["navigate()"]
        REFRESH["refreshVisibleState()"]
    end

    FORMWRITE --- RENDERWRITE
    FORMWRITE --- INPUTWR
    FORMWRITE --- SUBMITLISTEN
    CHECKBTN --- CLICK
    SUBMITWRITE --- SUBMITLISTEN
    BACKPILE --- CLICK
    BACKHOME --- CLICK

    FORMPLAN --- RENDERPLAN
    FORMPLAN --- INPUTPL
    FORMPLAN --- SUBMITPLAN
    KEEPACT --- CLICK
    USEACTBUTTON --- CLICK
    CONFIRMUSE --- CLICK
    CANCELUSE --- CLICK
    PLANINPUTS --> SAVEPLAN
    SUBMITPLAN --> SAVEPLAN
    INPUTWR --> REFRESH
    CLICK --> SAVEPLAN
    SUBMITLISTEN --> NAV
    REFRESH --> RENDERWRITE
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1536-L1578)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1251-L1425)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L733)

## Detailed Component Analysis

### Form Markup Produced by `renderWriteScreen`
The function builds the following fragment:
- A `<section class="reading-screen writing-screen" aria-labelledby="write-heading">` containing a back link to `pile`, an eyebrow, the title, intro copy, and the form.
- `<form id="stone-form" class="stone-form">` wrapping the editor and actions.
- `<label for="stone-text">` bound to the textarea.
- `<textarea id="stone-text" name="text" maxlength="4000" rows="7" aria-describedby="stone-help" placeholder="${...}">` seeded with `escapeHtml(state.draft)`.
- `<p id="stone-help">` rendered from `t("write.help")`.
- Stones warning and draft-warning paragraphs produced by `renderStonesWarning()` and `renderDraftWarning()`.
- A checkpoint button labelled by `t("write.checkpoint")` / `t("write.checkpointKept")`, gated by `!state.draft.trim() || !draftReadable || checkpointKept`.
- An explanatory note `#draft-help` rendered from `t("write.checkpointHelp")`.
- An optional checkpoint-status paragraph showing the formatted `savedAt` of `state.draftCheckpoint` when present.
- A submit button gated by `!state.draft.trim() || !stonesReadable`, followed by a back/home link.

```mermaid
flowchart LR
    A["renderWriteScreen()"] --> B["<form id='stone-form' class='stone-form'>"]
    B --> C["<label for='stone-text'>"]
    B --> D["<textarea id='stone-text' maxlength='4000' rows='7'>"]
    B --> E["<p id='stone-help'>"]
    B --> F["checkpoint button (data-action='keep-draft')"]
    B --> G["submit button"]
    B --> H["back links: pile, home"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)

### Planning Form Markup in `renderPlannerScreen`
The planner renders a second form inside the same screen section, which shares the top-level `<form>`-like layout but uses distinct identifiers:

- `<h3 id="plan-form-heading">` with label text from `t("plan.add")`.
- `<input id="plan-title" name="title" data-plan-field="title" maxlength="160">` required, seeded from `state.planDraft.title`.
- Two inputs side by side — `<input id="plan-date" name="date" data-plan-field="date" type="date" required>` and `<input id="plan-time" name="time" data-plan-field="time" type="time">` — both seeded from `state.planDraft`.
- `<textarea id="plan-notes" name="notes" data-plan-field="notes" rows="4" maxlength="4000">` seeded from `state.planDraft.notes`.
- An explanatory `#plan-help` paragraph from `t("plan.help")`.
- A `<div class="form-actions">` hosting the **Save plan** submit button (disabled when `plansReadable` is false, migration is pending/migrating, `state.planDraft.title` is empty, or `state.planDraft.date` is blank) and the **Keep activity** button (`data-action="keep-activity"`, disabled when `activitiesReadable` is false, title is empty, or `isActivityKept()` is true).
- `renderSavedActivities()` immediately after the form, and `renderSavedPlans()` followed by `renderBackup()` below those.

Because saving a plan does not depend on assigning a legacy activity, the "Keep activity" action is independent: it snapshots `state.planDraft.title` and `state.planDraft.notes` into a reusable template, whereas saving a plan always persists a schedule record containing `title`, `date`, `time`, and `notes`.

```mermaid
flowchart LR
    A["renderPlannerScreen()"] --> B["form#plan-form"]
    B --> C["input#plan-title [title]"]
    B --> D["input#plan-date [date]"]
    B --> E["input#plan-time [time]"]
    B --> F["textarea#plan-notes [notes]"]
    B --> G["Save plan submit"]
    B --> H["Keep activity (keep-activity)"]
    H --> I["renderSavedActivities()"]
    I --> J["use-activity / confirm-use-activity / cancel-use-activity"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1195-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1178)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1195-L1209)

### Draft Model and Persistence
- `state.draft` holds the editor value as typed.
- `state.draftCheckpoint` is loaded at startup via `loadDraftCheckpoint()`, which calls `readStoredItems(DRAFT_STORAGE_KEY, isValidDraftCheckpoint, "id")`. If validation fails, `draftReadable = false` and `startupDraftWarning = "warning.draftRead"`.
- `isValidDraftCheckpoint` rejects absence, non-`"draft"` id, non-string `text`, empty-after-trim text, text longer than 4000 characters, non-string `savedAt`, or any `savedAt` that parses to an invalid date.
- `sameDraftCheckpoint` returns `left === right` when either is nullish, otherwise compares `text` and `savedAt`.
- For plans, `isValidPlan` requires a non-empty id, a trimmed title up to 160 characters, a valid local date string that round-trips through `domain.localDateKey(domain.dateFromKey(...))`, optional time matching `/^(?:[01]\d|2[0-3]):[0-5]\d$/`, and notes up to 4000 characters.

```mermaid
classDiagram
    class DraftCheckpoint {
        +string id
        +string text
        +string savedAt
    }
    class PlanDraft {
        +string title
        +string date
        +string time
        +string notes
    }
    class SavedActivity {
        +string id
        +string title
        +string notes
    }
    class State {
        +string draft
        +DraftCheckpoint draftCheckpoint
        +PlanDraft planDraft
        +SavedActivity[] savedActivities
        +boolean stonesReadable
        +boolean draftReadable
        +boolean plansReadable
        +boolean activitiesReadable
        +string draftWarning
        +string storageWarning
        +string savedActivitiesWarning
    }
    class Validators {
        +boolean isValidDraftCheckpoint(DraftCheckpoint) bool
        +boolean isValidPlan(Plan) bool
        +boolean isValidSavedActivity(SavedActivity) bool
        +boolean sameDraftCheckpoint(DraftCheckpoint, DraftCheckpoint) bool
        +boolean samePlan(Plan, Plan) bool
        +boolean sameSavedActivity(SavedActivity, SavedActivity) bool
    }
    State --> DraftCheckpoint : "holds"
    State --> PlanDraft : "holds"
    State --> SavedActivity : "list of"
    Validators ..> DraftCheckpoint : "validates"
    Validators ..> PlanDraft : "validates via normalized Plan"
    Validators ..> SavedActivity : "validates"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L132-L156)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L249-L265)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L249-L265)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L132-L156)

### `hasUncheckpointedDraft()` Short-Circuit Cases
The function returns a boolean describing whether the visible editor differs from the checkpoint and therefore needs checkpointing:
1. **Empty draft plus no checkpoint:** `if (!state.draft.trim() && !state.draftCheckpoint) return false;`
2. **Storage unreadable or cached mismatch:** `if (!draftReadable || state.draft !== state.draftCheckpoint?.text) return true;`
3. **Fallback re-read failure:** the `try` block reads the store again; if it throws, the function returns `true`, signalling that divergence cannot be proven absent so the UI must treat it as unsaved.
4. **Otherwise**, compare against the freshly read checkpoint using `sameDraftCheckpoint`; if they differ, return `true`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L238-L248)

### Warning Keys Mapped by `keepDraftCheckpoint`
`keepDraftCheckpoint` maps error messages to four translation keys, with one additional key emitted by `clearDraftCheckpoint`:

| Trigger | Error message or condition | Warning key |
| --- | --- | --- |
| Storage lock unavailable | `"storage-lock-unavailable"` | `warning.draftLock` |
| Store read failed during update | `"storage-read-unavailable"` | `warning.draftRead` |
| Another tab replaced the snapshot | `"draft-changed"` | `warning.draftChanged` |
| Generic save failure | fallback | `warning.draftSave` |
| Clear failed after saving a stone | catch block in `clearDraftCheckpoint` | `warning.draftClear` |

For the planner, analogous warnings surface through `savePlans` (`warning.planChanged`, `warning.planLock`, `warning.planSave`) and through `saveSavedActivities` / `readExpectedActivity` / `clearDraftCheckpoint` (`warning.activityInvalid`, `warning.activityChanged`, `warning.activitiesRead`, `warning.draftClear`).

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L237)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L329-L343)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L137-L164)

### `keepDraftCheckpoint`, `clearDraftCheckpoint`, and `isActivityKept`
- `keepDraftCheckpoint` captures `state.draft` and `state.draftCheckpoint`, then calls `updateStoredItems` with a callback that throws `"draft-changed"` when the current item does not match the expected snapshot via `sameDraftCheckpoint`. On success it sets `state.draftCheckpoint`, flips `draftReadable = true`, clears `state.draftWarning`, and returns `true`. On failure it computes the correct warning key and returns `false`.
- `clearDraftCheckpoint(expected)` returns early without effect when `expected` is nullish. Otherwise it calls `updateStoredItems` returning `[]` only when `items[0]` still equals `expected`; on success it nukes `state.draftCheckpoint` and `state.draftWarning`, and on failure sets `state.draftWarning = "warning.draftClear"`.
- `isActivityKept()` returns `activitiesReadable && state.savedActivities.some((activity) => activity.title === state.planDraft.title && activity.notes === state.planDraft.notes)`, used to gate the "Keep activity" button label and disabled state.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Click as "Click 'keep-draft'"
    participant Keep as "keepDraftCheckpoint()"
    participant Lock as "updateStoredItems()"
    participant Store as "localStorage (draft.v1)"
    Note over Keep,Store: Optimistic read of current checkpoint<br/>followed by conditional write
    User->>Click: click
    Click->>Keep: call
    Keep->>Lock: request exclusive lock
    Lock->>Store: read Stored Items
    Store-->>Lock: items or exception
    alt Expected snapshot unchanged
        Lock->>Store: write [{id:'draft', text, savedAt}]
        Store-->>Lock: ok
        Lock-->>Keep: items[0]
        Keep->>Keep: set draftCheckpoint, clear warning
    else Snapshot changed
        Lock-->>Keep: throw "draft-changed"
        Keep->>Keep: set warning.draftChanged
    end
    Keep-->>Click: true/false
    Click->>User: status text + render
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L237)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L248)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L132-L156)

### Submit Path: `submit` Listener on `#plan-form` and `#stone-form`
A single `submit` listener covers three forms: `plan-form`, `stone-form`, and `fire-log-form`. It calls `event.preventDefault()` explicitly because this listener is attached directly to `appRoot` rather than to the native `submit` event flow of the element. After the guard on `state.saving`, it reads `FormData` entries for all fields.

For `plan-form`:
- `state.planDraft` is rebuilt from `title`, `date`, `time`, `notes`, coerced to strings with defaults of `""`.
- If `plansReadable` is false, or migration is pending/migrating, the handler returns without saving.
- A plan object `{ id, ...state.planDraft, time: state.planDraft.time || null }` is constructed and validated with `isValidPlan`. On failure, `state.storageWarning = "warning.planInvalid"`, the form is re-rendered, and focus returns to `#plan-title`.
- On success, `blankPlanDate` is advanced to today, `state.planDraft` resets to `{ title: "", date: blankPlanDate, time: "", notes: "" }`, `state.pendingUseActivity` is cleared, a notice is shown, and focus returns to `#plan-title`.

For `stone-form`:
- Text is extracted via `data.get("text")` and guarded against empty or >4000 characters.
- If `stonesReadable` is false, the handler returns early.
- `state.draft` is set to the submitted text, the current checkpoint snapshot is remembered, and `saveStones` prepends a new `{ kind: "own", sourceId: null, text, createdAt }` record. On success, `clearDraftCheckpoint(checkpoint)` is awaited, `state.draft` is cleared, `navigate("pile")` runs, and the written notice is shown. On failure, the form is re-rendered and focus returns to `#stone-text`.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Form as "#stone-form submit"
    participant Guard as "Validation"
    participant Save as "saveStones()"
    participant Clear as "clearDraftCheckpoint()"
    participant Nav as "navigate('pile')"
    User->>Form: submit
    Form->>Form: preventDefault()
    Form->>Guard: trim + length + stonesReadable
    alt invalid
        Form-->>User: no-op
    else valid
        Form->>Save: append stone under lock
        Save-->>Form: true
        Form->>Clear: clear if expected unchanged
        Form->>Nav: navigate to pile
        Form-->>User: status notice
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1578-L1610)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1578-L1610)

### Input Handling for `#stone-text` and Plan Controls
The input listener tracks several controls by id:

- **`stone-text`** — writes `state.draft`, disables the submit button when `!state.draft.trim() || !stonesReadable`, recomputes `kept = state.draft.trim() && !hasUncheckpointedDraft()`, then disables the checkpoint button when `!state.draft.trim() || !draftReadable || kept` and updates its label between `write.checkpoint` and `write.checkpointKept`. No full re-render occurs.
- **Plan controls** — every `HTMLInputElement` / `HTMLTextAreaElement` carrying `data-plan-field` (title, date, time, notes) writes the corresponding field into `state.planDraft`. It then sets the submit button's `disabled` attribute based on `!state.planDraft.title.trim() || !state.planDraft.date || !plansReadable || legacyMigrationPending || state.plansMigrating`. It queries `[data-action="keep-activity"]`, recomputes `isActivityKept()`, and applies `keep.disabled = !state.planDraft.title.trim() || !activitiesReadable || kept; keep.textContent = t(kept ? "activity.kept" : "activity.keep")`. This keeps both buttons in sync with live editing.
- **`fire-log-text`** — mirrors the same pattern for the fire screen.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1546-L1578)

### Why `refreshVisibleState` Special-Cases `state.screen === "write"`
When the active screen is `write`, `refreshVisibleState` takes a fast path:
- It locates `[data-stones-warning]` and swaps its `textContent`, `className`, and `role` to reflect the current stones warning — this is how the stones-alert paragraph is patched.
- It directly sets the submit button's `disabled` attribute based on `!state.draft.trim() || !stonesReadable`.
- It returns early instead of calling `render()`, avoiding a full DOM re-injection while still keeping the page consistent across tabs and storage events.

For other screens, the function performs a diff of serialized state and context; on change it saves scroll/focus context and falls back to a full `render()` plus focus restoration. The write-path fast lane avoids touching the checkpoint button, whose own input listener manages disabled/label state, so cross-tab consistency stays cheap.

```mermaid
flowchart TD
    Start(["refreshVisibleState()"]) --> Visible{"visibility == visible AND saving == false?"}
    Visible -->|No| End(["return"])
    Visible -->|Yes| Serialize["Serialize previous state/context"]
    Serialize --> Diff["Call refreshStoredState() and serialize current"]
    Diff --> Equal{"Equal AND time context equal?"}
    Equal -->|Yes| End
    Equal -->|No| WriteCheck{"state.screen === 'write'?"}
    WriteCheck -->|Yes| Patch["Patch [data-stones-warning]<br/>and submit disabled attr"]
    Patch --> End
    WriteCheck -->|No| Full["render() + restore focus"]
    Full --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L733)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L733)

### Keep / Use Activity Flow Next to Save plan
The planner form embeds the entire activity workflow inline:

1. **Keep activity** — clicking `data-action="keep-activity"` checks `activitiesReadable`, constructs `{ id: crypto.randomUUID(), title: state.planDraft.title, notes: state.planDraft.notes }`, validates it with `isValidSavedActivity`, and appends it via `saveSavedActivities`. Duplicate entries sharing the same `title` and `notes` are collapsed into a single notification (`notice.activityAlreadyKept` vs `notice.activityKept`). Success resets `pendingUseActivity` and `removingActivity`; failures set `savedActivitiesWarning = "warning.activityInvalid"`.
2. **Use activity** — `data-action="use-activity"` looks up the matching `state.savedActivities` entry and reads it through `readExpectedActivity`. If the entry was mutated externally, `state.savedActivitiesWarning = "warning.activityChanged"` is set and focus returns to the activities heading. When the candidate differs from the current draft title/notes, the form shows an inline confirmation group with `cancel-use-activity` and `confirm-use-activity`; otherwise `applySavedActivity` merges `title` and `notes` straight into `state.planDraft`.
3. **Cancel use / Confirm use** — `cancel-use-activity` clears `state.pendingUseActivity` and restores focus to the original activity row; `confirm-use-activity` calls `applySavedActivity` when the expected activity still exists.
4. **Removal** — `remove-activity` / `cancel-activity-removal` / `confirm-activity-removal` manage `state.removingActivity` and call `saveSavedActivities` to delete it.
5. **Rendering** — `renderSavedActivities()` produces the `.saved-activities` section with a `#activities-heading`, a prototype-note help text, optional `storage-warning`, and the list of `.saved-activity` rows. Each row exposes `.saved-activity__actions` with **Use** and **Remove** buttons, plus removable-state groups described by `activity.useLabel`/`activity.removeLabel` and `activity.replacePrompt`. CSS in `screens.css` styles `.saved-plans` and `.saved-activities` together with shared margins and borders.

Saving a plan never touches these templates; it persists a separate plan record and leaves the activity list untouched.

```mermaid
flowchart TD
    KA["Click 'keep-activity'"] --> VALID{"isValidSavedActivity?"}
    VALID -->|No| WARN["set savedActivitiesWarning = warning.activityInvalid"]
    VALID -->|Yes| SAVE["saveSavedActivities()"]
    SAVE --> DUP{"Duplicate title+notes?"}
    DUP -->|Yes| NOTICE["notice.activityAlreadyKept"]
    DUP -->|No| NOTICE2["notice.activityKept"]
    UA["Click 'use-activity'"] --> READ["readExpectedActivity()"]
    READ --> FOUND{"Entry still exists?"}
    FOUND -->|No| ACTWARN["savedActivitiesWarning = warning.activityChanged"]
    FOUND -->|Yes| DIFF{"Differs from draft title/notes?"}
    DIFF -->|Yes| CHOOSING["Show confirming group:<br/>cancel-use-activity / confirm-use-activity"]
    DIFF -->|No| APPLY["applySavedActivity()"]
    CA["Click 'cancel-use-activity'"] --> CLEAR["pendingUseActivity = null"]
    CU["Click 'confirm-use-activity'"] --> APPLY
    APPLY --> RELOAD["merge title+notes into planDraft"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1251-L1425)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1178)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1251-L1425)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1178)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L198-L199)

### `changeLocale` Focus Restoration
`changeLocale(locale)` persists the preference, toggles `state.localeWarning`, calls `render()`, announces the outcome, and finally calls `focusTarget("#interface-language")`. Restoring focus to the language select is important because selecting a locale triggers `changeLocale`, which itself calls `render()`; returning focus ensures keyboard users remain where they were when navigation occurs elsewhere.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L107-L121)

## Dependency Analysis
- `renderWriteScreen` depends on `t()`, `escapeHtml()`, `formatDate()`, `renderStonesWarning()`, `renderDraftWarning()`, and `state` fields (`draft`, `draftCheckpoint`, `draftWarning`, `stonesReadable`, `draftReadable`).
- `renderPlannerScreen` depends on `getUpcomingPlan()`, `domain.startOfWeek`, `domain.getWeeklyPlanCount`, `domain.isUpcomingPlan`, `domain.comparePlans`, `formatPlanDate`, `renderCalendar()`, `renderSavedActivities()`, `renderSavedPlans()`, and `state.planDraft`, `state.plans`, `state.backupImport`, `plansReadable`, `legacyMigrationPending`, `state.plansMigrating`, `state.removingPlan`.
- `hasUncheckpointedDraft()` depends on `draftReadable`, `sameDraftCheckpoint`, and `readStoredItems`.
- `keepDraftCheckpoint()` and `clearDraftCheckpoint()` depend on `sameDraftCheckpoint`, `updateStoredItems`, and `isValidDraftCheckpoint`.
- The submit listener depends on `savePlans`, `saveStones`, `clearDraftCheckpoint`, `navigate`, and `statusRegion`.
- The input listener depends on `hasUncheckpointedDraft()` and `isActivityKept()`.
- `refreshVisibleState` special-cases write, meaning write-state consistency can be maintained without full re-rendering on cross-tab storage events.

```mermaid
graph LR
    R["renderWriteScreen"] --> T["t / escapeHtml"]
    R --> S["renderStonesWarning / renderDraftWarning"]
    RP["renderPlannerScreen"] --> RSA["renderSavedActivities"]
    RP --> RSP["renderSavedPlans"]
    H["hasUncheckpointedDraft"] --> SD["sameDraftCheckpoint"]
    H --> RS["readStoredItems"]
    K["keepDraftCheckpoint"] --> UD["updateStoredItems"]
    K --> V["isValidDraftCheckpoint"]
    K --> SD
    C["clearDraftCheckpoint"] --> UD
    C --> SD
    SUB["submit listener"] --> STN["saveStones"]
    SUB --> SPL["savePlans"]
    SUB --> CL["clearDraftCheckpoint"]
    SUB --> NAV["navigate"]
    RV["refreshVisibleState"] --> R
    IL["input listener"] --> H
    IL --> AK["isActivityKept"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1077)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1179-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L238-L248)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L237)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1536-L1578)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L733)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1072-L1209)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L248)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L249-L265)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1536-L1578)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L710-L733)

## Performance Considerations
- `refreshVisibleState` bails out early when `state.saving` or the document is hidden, avoiding unnecessary re-renders and storage reads.
- The write-path fast lane only touches the `[data-stones-warning]` paragraph and the submit button's `disabled` property, skipping full reconstruction of the form tree.
- The input listener edits `state.draft`, the submit button `disabled` attribute, and the checkpoint button `disabled` + `textContent` attributes directly — no `innerHTML` assignment — so typing costs very little.
- Plan input handling mutates each control's sibling submit/button elements in place, reusing the same `querySelector` lookups per keystroke.
- `hasUncheckpointedDraft()` short-circuits on obvious cases (empty draft with no checkpoint, unreadable storage, cached mismatch) before touching the store.
- Checkpoint and stone operations use `navigator.locks` to serialize access across tabs, preventing lost updates without busy polling; `savePlans` and `saveSavedActivities` do the same for their respective stores.

## Troubleshooting Guide
Common symptoms and their likely causes:

- **"Your draft will be lost"** before leaving the page: `beforeunload` fires `preventDefault` when `hasUncheckpointedDraft()` or `hasUnsavedPlan()` is true, indicating divergence from the checkpoint/plan draft or unreadable storage.
- **Checkpoint button disabled but text is present:** caused by `!draftReadable || hasUncheckpointedDraft()`.
- **Submit button disabled on write:** `state.draft.trim()` is empty or `stonesReadable` is false.
- **Submit button disabled on planner:** `state.planDraft.title.trim()` is empty, `state.planDraft.date` is blank, `plansReadable` is false, migration is pending/migrating.
- **`warning.draftChanged`** after clicking keep checkpoint: another tab modified the draft store, triggering the `"draft-changed"` throw.
- **`warning.draftLock`**: storage locking is unavailable (`navigator.locks` missing).
- **`warning.draftRead`**: the draft store could not be read; `draftReadable` is false.
- **`warning.draftSave`**: generic persistence failure while keeping a checkpoint.
- **`warning.draftClear`**: clearing the checkpoint after a successful stone save failed.
- **`warning.activityInvalid`**: the planned title is empty or notes exceed 4000 characters when trying to keep an activity.
- **`warning.activityChanged`**: the expected saved activity was replaced externally before use.
- **`warning.activitiesRead`**: the activities store could not be read; `activitiesReadable` becomes false.
- **Activity list appears empty:** `activitiesReadable` is false, or `savedActivities` is empty; the fallback renders `activities.unavailable` or `activities.empty`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L202-L248)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L329-L343)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L137-L164)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1546-L1578)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1157-L1178)

## Conclusion
The write screen remains intentionally lightweight: it renders a small form whose controls are driven by a compact in-memory draft (`state.draft`) paired with a validated, serializable checkpoint (`state.draftCheckpoint` read from `acta-diurna.draft.v1`). `hasUncheckpointedDraft` implements conservative short-circuits so the UI accurately reflects unsaved changes even when storage is unreliable. The checkpoint flow uses optimistic concurrency guarded by `navigator.locks`, mapping specific failures to clear, localized warning keys. The submit path validates, persists the new stone under a lock, clears the checkpoint only if the snapshot still matches, and navigates back to the pile.

The planner screen adds a parallel free-form scheduling form. Saving a plan no longer depends on an assigned legacy activity; it validates a plan record containing arbitrary `title` plus optional `date`/`time`/`notes` and appends it through `savePlans`. Independently, the Keep Activity button snapshots `title` + `notes` into a reusable template stored alongside the plans, with Use/Cancel Use/Confirm Use controls rendered inline in the saved-activities list beneath the form. `refreshVisibleState` special-cases the write screen to patch the alert paragraph and submit button directly rather than re-rendering, keeping cross-tab synchronization efficient. Finally, `changeLocale` restores focus to `#interface-language` after selecting a locale, ensuring keyboard users stay in place.