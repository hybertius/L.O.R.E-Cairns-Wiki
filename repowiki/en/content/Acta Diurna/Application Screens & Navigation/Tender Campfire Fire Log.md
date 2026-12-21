# Tender Campfire Fire Log

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/locale.js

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
The fire log screen renders the campfire note-taking surface behind the `#fire` route. It persists entries under a dedicated persistent key, displays only recent logs inside a seven-day window, validates every stored entry, performs save and clear operations through a shared Web Lock, and uses ARIA attributes plus status-region announcements for assistive technology. The screen is driven by shared state: read/write availability (`fireReadable`), draft text (`state.fireDraft`), warnings (`state.fireWarning` or startup warning keys), and an in-progress clearing confirmation (`state.clearingFire`).

## Project Structure
The fire screen lives entirely within the application script rather than as a separate module. Its responsibilities are organized around one rendering function, four persistence functions, two validation helpers, two form listeners, and several route and refresh helpers.

```mermaid
flowchart TB
    App["Application Script"]
    Validation["isValidFireLog<br/>isWarmFireLog"]
    Storage["readStoredItems<br/>updateStoredItems<br/>navigator.locks"]
    Persist["LocalStorage Key: acta-diurna.fire.v1"]
    Render["renderFireScreen"]
    Routes["Route #fire"]
    Listeners["input listener<br/>submit listener<br/>action handler"]

    Routes --> Render
    Render --> Listeners
    Listeners --> Validation
    Listeners --> Storage
    Storage --> Validate
    Storage --> Persist
    Render --> Persist
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1921-L1938)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1947-L2003)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)

## Core Components

| Responsibility | Implementation | Persistence or State Impact |
|---|---|---|
| Persistent key | `FIRE_STORAGE_KEY = "acta-diurna.fire.v1"` | All reads and writes use this local-storage key. |
| Seven-day window | `FIRE_WINDOW_DAYS = 7` | Warm logs must be younger than `FIRE_WINDOW_DAYS * 86400000` milliseconds. |
| Valid-entry shape | `isValidFireLog` | Requires non-empty id, trimmed and capped `text`, and a parseable ISO-like `createdAt`. |
| Warm check | `isWarmFireLog(log, now)` | Filters loaded and persisted logs; also evaluates on initial load and during pruning. |
| Load pipeline | `loadFireLogs()` | Reads, validates, filters cooled entries, sets `fireReadable` and `startupFireWarning`. |
| Save operation | `saveFireLog(text)` | Prepends `{ id, text, createdAt }` under the shared lock. |
| Clear operation | `clearFireLogs()` | Replaces stored items with an empty array under the same lock. |
| Warm pruning | `pruneCooledFireLogs({ quiet: true })` | Removes cooled entries without blocking or changing UI flags. |
| Screen render | `renderFireScreen()` | Builds the textarea, submit button, log list, privacy note, and seven-day window caption. |
| Input binding | Textarea `input` listener | Mirrors `value` into `state.fireDraft` and recalculates disabled state. |
| Submission binding | Form `submit` listener | Validates length, readiness, drafts the log, announces success, or refocuses the textarea. |
| Clear workflow | `clear-fire`, `cancel-fire-clear`, `confirm-fire-clear` | Manages `state.clearingFire`, focus, success notice, and mid-confirmation navigation safety. |
| Refresh behavior | `refreshStoredState()` | Refilters cooled logs, resets `clearingFire` on error, and stabilizes `fireReadable`. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L10-L11)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L49)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L73-L78)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L685-L703)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1921-L1938)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1947-L2003)

## Architecture Overview
The fire screen is one renderer among several main screens, but it shares the central persistence layer that all Acta Diurna data collections use.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Form as "fire-log-form"
    participant Renderer as "renderFireScreen"
    participant Domain as "isValidFireLog / updateStoredItems"
    participant Lock as "navigator.locks"
    participant Store as "LocalStorage: acta-diurna.fire.v1"

    User->>Form: Type into fire-log-text
    Form->>Renderer: input event updates state.fireDraft
    User->>Form: Submit
    Form->>Domain: saveFireLog(trimmed text)
    Domain->>Lock: request exclusive access
    Lock-->>Domain: lock callback
    Domain->>Store: Read current items
    Domain->>Domain: Validate each item with isValidFireLog
    Domain->>Domain: Prepend { id, text, createdAt }
    Domain->>Store: Write updated versioned items
    Store-->>Domain: Written items
    Domain-->>Form: Updated fireLogs
    Form->>Renderer: Clear draft, announce notice.fireLeft, focus heading
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L452-L477)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2003)

### Data model contract

| Field | Requirement | Reason |
|---|---|---|
| `id` | Non-empty string | Used as the identity value for `readStoredItems`; uniqueness prevents duplicate merged arrays. |
| `text` | String whose trimmed length is greater than zero and whose full length does not exceed 4000 characters | Prevents blank submissions, enforces the documented input cap, and matches `maxlength`/submission checks. |
| `createdAt` | String successfully parsed by `Date.parse` | Keeps timestamps stable even though `new Date().toISOString()` produces ISO-like values. |

The warm predicate further requires a timestamp older than seven days to be excluded from display and kept out of newly written batches.

```mermaid
flowchart TD
    Entry["Stored log object"] --> CheckId["id is non-empty string?"]
    CheckId -->|No| Reject["Reject entry"]
    CheckId -->|Yes| CheckText["text is a valid string?"]
    CheckText -->|No| Reject
    CheckText -->|Yes| CheckLength["trimmed length > 0 and length ≤ 4000?"]
    CheckLength -->|No| Reject
    CheckLength -->|Yes| CheckCreated["createdAt parses to a finite time?"]
    CheckCreated -->|No| Reject
    CheckCreated -->|Yes| Accept["Entry is valid"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L434)

## Detailed Component Analysis

### Persistence and validation core
The fire collection shares the generic read/update machinery used by other screens. Every stored batch carries `version: 1` and an `items` array, and every write path passes `isValidFireLog` as the validator and `"id"` as the identity field.

- `loadFireLogs()` wraps `readStoredItems` and immediately filters out cooled entries. On failure it sets `fireReadable = false` and records `startupFireWarning = "warning.fireRead"`, then returns an empty array.
- `pruneCooledFireLogs()` requests an exclusive lock with `{ quiet: true }`. Because `quiet` is enabled, the global saving overlay stays off and the `state.saving` flag is preserved. Inside the lock it filters items through `isWarmFireLog`; if nothing changes, the stored payload remains untouched. If the write completes successfully, `fireReadable` becomes `true`. Errors are logged but do not crash the flow.
- `saveFireLog()` prepends a freshly created entry containing `crypto.randomUUID()`, the provided text, and `new Date().toISOString()`. Success clears any previous `state.fireWarning` and sets `fireReadable = true`. A lock-unavailable error maps to `"warning.fireLock"`; any other failure maps to `"warning.fireSave"`.
- `clearFireLogs()` replaces the entire stored batch with an empty array and applies the same lock-to-warning mapping.

```mermaid
classDiagram
    class FirePersistence {
        +string FIRE_STORAGE_KEY
        +number FIRE_WINDOW_DAYS
        +isValidFireLog(log) boolean
        +isWarmFireLog(log, now) boolean
        +loadFireLogs() Array
        +pruneCooledFireLogs() Promise
        +saveFireLog(text) Promise~boolean~
        +clearFireLogs() Promise~boolean~
    }

    class StoredBatch {
        +number version
        +Array items
    }

    class FireLog {
        +string id
        +string text
        +string createdAt
    }

    FirePersistence --> FireLog : "reads, validates, saves"
    FirePersistence --> StoredBatch : "reads from localStorage"
    FireLog --> FirePersistence : "filtered by isWarmFireLog"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)

### `renderFireScreen` structure
The renderer creates the complete section markup when the `#fire` route is reached.

| Element or region | Purpose |
|---|---|
| `.reading-screen.fire-screen` | Wraps the whole page content for the screen. |
| `#fire-heading` with `tabindex="-1"` | Focus target after successful submission and after restoring from a cleared confirmation flow. |
| Subtitles, tagline, intro, welcome copy, and suggestion block | Explain the purpose of leaving a campfire-style note. |
| Fire warning region | Renders `role="alert"` markup derived from `state.fireWarning`. |
| `#fire-log-form` | Contains the label, textarea, help paragraph, and submit button. |
| Textarea `#fire-log-text` | Bound by the textarea `input` listener and limited to 4000 characters via `maxlength`. `rows="5"` establishes visible height and `aria-describedby="fire-log-help"` associates descriptive help text. |
| Submit button `#fire-log-submit` | Disabled while the trimmed draft is empty or `fireReadable` is `false`. |
| `.fire-logs` heading and list | Shows formatted `createdAt` timestamps and sanitized `text`; falls back to an empty message when the list is empty. |
| Privacy note and clear controls | Always shows the browser-local privacy statement; only shows the clear button when logs exist. |
| Seven-day caption | Uses the localized `fire.windowNote` value with `FIRE_WINDOW_DAYS`. |

The renderer inserts `${state.fireLogs}` directly into the DOM after formatting dates through the date helper. Because entries are rendered on demand, `loadFireLogs()` must already have filtered cooled entries so stale results never reach the screen.

```mermaid
flowchart TD
    Start["Route reaches 'fire'"] --> BuildMarkup["Build screen markup"]
    BuildMarkup --> Draft["Insert textarea draft"]
    Draft --> Disabled{"Trimmed draft empty<br/>or fireReadable false?"}
    Disabled -->|Yes| SetDisabled["Set submit disabled"]
    Disabled -->|No| KeepEnabled["Enable submit"]
    SetDisabled --> Logs["Render fire-logs list"]
    KeepEnabled --> Logs
    Logs --> ConfirmView{"Is clearingFire active<br/>and logs still present?"}
    ConfirmView -->|Yes| PromptConfirm["Show keep-log and confirm buttons"]
    ConfirmView -->|No| Privacy["Show privacy-note<br/>and optional clear-button"]
    PromptConfirm --> WindowNote["Append seven-day window caption"]
    Privacy --> WindowNote
    WindowNote --> End["Set appRoot dataset.screen to 'fire'"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)

### Form interaction flows

#### Textarea input binding
When the user types into `#fire-log-text`, the shared textarea listener assigns the current value to `state.fireDraft` and immediately recomputes the disabled state of the submit button. This keeps visual feedback in sync with both typing and programmatic changes, including recovery after a failed submission.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1947-L1949)

#### Submit handling
The dedicated submit handler for `#fire-log-form` follows a strict guard sequence:

1. Proceed only when the event originates from `fire-log-form`.
2. Skip when a global save is in progress, when the text is blank, when the text exceeds 4000 characters, or when `fireReadable` is `false`.
3. Record the submitted text in `state.fireDraft`.
4. Call `saveFireLog`.
5. On success, clear the draft, push `notice.fireLeft` into `statusRegion.textContent`, and move focus to `#fire-heading`.
6. On failure, call `focusTarget('#fire-log-text')` so the user can correct or resubmit the content.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Form as "fire-log-form"
    participant Handler as "Submit handler"
    participant Save as "saveFireLog"
    participant Lock as "Web Lock"
    participant Status as "statusRegion"

    User->>Form: Submit
    Handler->>Handler: Guard draft, length, fireReadable
    Handler->>Handler: Update state.fireDraft
    Handler->>Save: saveFireLog(text)
    Save->>Lock: Acquire exclusive lock
    Lock-->>Save: Unlock callback
    Save-->>Handler: Updated logs or warning
    alt Success
        Handler->>Status: Push notice.fireLeft
        Handler->>Handler: Clear draft and focus #fire-heading
    else Failure
        Handler->>Handler: focusTarget '#fire-log-text'
    end
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2003)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L452-L477)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2003)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L452-L477)

### Clearing workflow
Clearing is deliberately split into a prompt and confirmation because deleting all stored logs is irreversible from the user's perspective.

| Step | Action | Effect |
|---|---|---|
| 1 | Click clear action | Sets `state.clearingFire = true`, rerenders the screen, and places focus on the cancel button. |
| 2 | Cancel confirmation | Focuses the original clear control again. The prompt remains until the next interaction. |
| 3 | Confirm clear | Calls `clearFireLogs()`, then pushes `notice.fireCleared` into `statusRegion.textContent`, and focuses either the previously focused clear-control wrapper or `#fire-heading`. |
| 4 | Navigation during prompt | If the user navigates away before confirming, the confirmation branch should not execute blindly; the normal `navigate` behavior avoids assuming the user still intends to clear. |

Because `state.clearingFire` influences which control group the renderer shows, resetting it occurs during refresh failures to prevent a permanently stuck confirmation view.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1921-L1938)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L685-L703)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)

### Refresh and cooldown behavior
`refreshStoredState` runs when the app detects local-storage activity, including changes to the fire key. During its fire block it:

- Rereads the stored batch.
- Applies `isValidFireLog`.
- Filters out cooled entries using the same `isWarmFireLog(now - Date.parse(log.createdAt) < FIRE_WINDOW_DAYS * 86400000)` logic as the initial load.
- Clears a legacy `warning.fireRead` if read is now working.
- Resets `fireReadable = true` on success.
- Catches errors, sets `fireReadable = false`, resets `state.clearingFire`, and records `state.fireWarning = "warning.fireRead"`.

This ensures that tab synchronization and periodic refreshes do not retain cooled logs and do not leave the interface in a confusing partially-cleared state.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L685-L703)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L450)

## Dependency Analysis
The fire screen depends on three shared layers rather than implementing independent storage:

1. **Validation layer**: `isValidFireLog` guarantees that malformed objects can never enter the persistent array.
2. **Persistence layer**: `readStoredItems` and `updateStoredItems` enforce versioned batches, validate identities, and gate mutations behind `navigator.locks`.
3. **Localization layer**: All headings, captions, prompts, notices, and warnings come through `t(...)` with locale-specific entries.

```mermaid
graph TB
    FireRoute["Route #fire"]
    Render["renderFireScreen"]
    Validator["isValidFireLog"]
    Warm["isWarmFireLog"]
    SharedLoad["readStoredItems"]
    SharedUpdate["updateStoredItems"]
    Lock["navigator.locks"]
    Local["LocalStorage: acta-diurna.fire.v1"]
    Locale["localization.t(...)"]

    FireRoute --> Render
    Render --> Locale
    SharedLoad --> Validator
    SharedUpdate --> Validator
    SharedUpdate --> Lock
    SharedLoad --> Local
    SharedUpdate --> Local
    Warm --> SharedLoad
    Warm --> SharedUpdate
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L147-L157)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L685-L703)

## Performance Considerations
- Each read-and-write cycle parses JSON once and revalidates every existing item. Because the filter compares `now - Date.parse(log.createdAt)` against a fixed threshold derived from `FIRE_WINDOW_DAYS`, the comparison itself is cheap relative to JSON parsing and serialization.
- Pruning is marked quiet, so prune operations do not impose the global saving overlay or toggle `aria-busy`. This matters when the application refreshes visibility across multiple data stores.
- Warm filtering happens at load time, which keeps `state.fireLogs` small and limits DOM work during each render.
- The input listener avoids heavy processing; it only mutates one property and disables or enables one button element.
- Storing `new Date().toISOString()` means no custom serializer is needed, keeping persistence consistent with standard date parsing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

| Symptom | Likely cause | Corrective path |
|---|---|---|
| Warning `warning.fireRead` appears on load | `readStoredItems` threw, indicating missing data, bad structure, or missing unique ids. | `fireReadable` becomes `false`, and `state.fireWarning` becomes `startupFireWarning`. Refresh restores read access when available. |
| `warning.fireLock` appears | The Web Lock acquisition failed before the lock callback entered. | Avoid concurrent tabs/tabs holding the lock indefinitely. The user cannot save until the lock is released. |
| `warning.fireSave` appears | A lock-inflight write, invalid entry, or unexpected format raised an error after lock entry. | Edit or remove corrupted entries locally. Retrying preserves the existing draft. |
| Submit button stays disabled | Either the draft is blank or `fireReadable` is `false`. | Wait for successful read or refresh. The textarea input listener recalculates the disabled attribute on every change. |
| Entered text disappears after a failed submission | The draft is intentionally cleared on failure. | The implementation currently clears `state.fireDraft` unconditionally; users may need to retype the text after a failure. |
| Focus jumps to the wrong place after failure | Submission ran additional actions before focusing. | The expected failure path calls `focusTarget('#fire-log-text')`; verify the handler order remains unchanged. |
| Clear prompt remains after navigating away | Confirmation did not run, but `state.clearingFire` was not reset. | Refresh calls `state.clearingFire = null` when an error occurs during fire refresh. |
| Old logs remain after seven days | The entry failed `isWarmFireLog` and will be removed on the next prune or refresh. | Ensure the user returns so `pruneCooledFireLogs` or `refreshStoredState` can apply the cooldown filter. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L436-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L685-L703)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1947-L2003)

## Conclusion
The fire log screen implements a compact, lock-backed note surface bounded by seven days. Its design favors defensive validation, predictable focus transitions, explicit warnings, and a clear separation between drafting, saving, confirming deletion, and refreshing. Because every mutation goes through `updateStoredItems` with the shared fire key and `isValidFireLog` validator, the screen behaves consistently even across tabs, visibility changes, and storage failures.

## Appendices

### Persistent schema summary

| Concept | Value or rule |
|---|---|
| Storage key | `acta-diurna.fire.v1` |
| Version | `1` |
| Item identity | `id` |
| Valid `text` | Trimmed, non-empty, maximum 4000 characters |
| Valid `createdAt` | Parseable ISO-like timestamp |
| Warm window | `FIRE_WINDOW_DAYS = 7` days |
| Warm boundary | `now - Date.parse(log.createdAt) < FIRE_WINDOW_DAYS * 86400000` |
| Save prepend order | New entry becomes first item; rest follow |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L10-L11)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L430-L477)

### Warning and announcement keys

| Key | Area | Meaning |
|---|---|---|
| `warning.fireRead` | Startup or refresh | Read failure prevents offering interactions until the data is recoverable. |
| `warning.fireLock` | Save or clear | Exclusive lock could not be acquired before attempting to mutate. |
| `warning.fireSave` | Save or clear | Lock was entered but persistence or validation failed. |
| `notice.fireLeft` | Submission success | Announces that the new log has been added. |
| `notice.fireCleared` | Clear confirmation success | Announces that the fire’s logs were removed. |

All of these strings are supplied by the locale layer rather than embedded directly in the UI markup.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L147-L157)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L452-L494)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2003)

### ARIA and accessibility checklist

| Requirement | Location |
|---|---|
| `#fire-heading` has `tabindex="-1"` | Generated by `renderFireScreen`. |
| Section is labeled by `#fire-heading` | The `<section>` includes `aria-labelledby="fire-heading"`. |
| Heading acts as live post-submission focus target | Submit success handler calls `focusTarget("#fire-heading")`. |
| Textarea help association | `aria-describedby="fire-log-help"` matches the help element generated beside the textarea. |
| Warning region announces to assistive technology | `renderFireWarning` outputs a `role="alert"` paragraph. |
| Clear confirmation region groups controls | The removal confirmation container receives `role="group"` and an `aria-label` derived from `fire.clearQuestion`. |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L995-L1027)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L495-L498)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1991-L2003)