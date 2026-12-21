# Application Screens & Navigation

**Referenced Files in This Document**
- src/scripts/app.js
- src/index.html
- docs/screen-contracts.md
- src/scripts/domain.js
- src/scripts/weekly-summary.js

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

Acta Diurna is a single-page application whose visible surfaces are called *screens*. The application does not load separate pages when the user moves between screens; instead, it updates the URL hash and redraws only the relevant content inside the shared `#app` element.

The documented routes are:

| Route identifier | Screen name | Primary responsibility |
|---|---|---|
| `home` | Home | Display one attributed excerpt, offer Keep to pile, browse another excerpt, resume or start writing, show the current planned activity hint, and link to planning or the private pile. |
| `pile` | My pile | List saved stones and private notes, confirm per-stone removal, export plain-text copies, and inspect and restore writing backups that may contain checkpoints. |
| `write` | Write | Edit an uncheckpointed draft, optionally keep a checkpoint against the persistent draft store, submit the stone to the pile, and warn about storage failures. |
| `planner` | Planning | Show the week calendar, next scheduled activity, weekly awareness summary, available-time entry flow, saved bookings, and booking removal. |
| `times` | Times | Choose from generated future time slots. |
| `activities` | Activities | Filter activities by time and user preferences, show ranking details for the top recommendation, and confirm the choice. |
| `confirmation` | Confirmation | Review the chosen time and activity before persisting the booking. |
| `fire` | Fire log | Leave a dated note in a seven-day window, append new entries, confirm-clear the log, and recover with its native JSON format. |

Main navigation uses `home`, `pile`, `paths`, `planner`, and `fire`. The three planning sub-screens `times`, `activities`, and `confirmation` share planning state but have their own route identity. When the current page lacks a recognised hash, or an incomplete planning flow is loaded, the router redirects to a sensible parent screen rather than rendering an unknown surface.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L30)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L15)

## Project Structure

```mermaid
graph TB
  Entry["index.html<br/>Shared app root and live region"] --> AppScript["app.js<br/>State, routing, stores and renderers"]
  AppScript --> Domain["domain.js<br/>Activities, time slots and local date helpers"]
  AppScript --> WeeklySummary["weekly-summary.js<br/>Weekly guidance presentation"]
  AppScript --> HTML["Rendered screen markup<br/>Home, Pile, Write, Planner, Times, Activities, Confirmation, Fire"]
  Storage["localStorage"] --> StorePlanner["training-planner.scheduled-activities.v1"]
  Storage --> StorePreferences["training-planner.user-preferences.v1"]
  Storage --> StoreStones["acta-diurna.stones.v1"]
  Storage --> StoreLocale["acta-diurna.locale.v1"]
  Storage --> StoreDraft["acta-diurna.draft.v1"]
  Storage --> StoreFire["acta-diurna.fire.v1"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)

Every rendered screen is injected into the single `.screen-shell` container with ID `app`. The script reads locale strings through a translation function keyed on the current `state.locale`, and both main and planning screens share the header, language picker and `#app-status` announcement region.

Because each renderer rebuilds the screen container's inner HTML and sets a matching `data-screen` value, focus management and DOM queries depend on predictable heading and control identifiers such as `#stone-text`, `#interface-language`, `#writing-backup-heading`, `#fire-log-text` and `section h2`.

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L16-L27)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)

## Core Components

### Shared UI contract

| Element or field | Purpose | Updated by |
|---|---|---|
| `#app` | Root shell receiving `aria-busy="true"` and `inert` during guarded writes | Global save operations |
| `#app-status` | Polite, atomic live region for announcements | Locale changes, successful saves and restores, status transitions |
| `#interface-language` | Selects English or Swedish | Change event routed through `changeLocale` |
| `mainScreens` | Hashes allowed in global navigation | Click handlers calling `navigate` |
| `planningScreens` | Hashes belonging to the planner flow | Router, back handler and selection invalidation |
| `state.screen` | Currently selected visual surface | `navigate`, back handling, router and validation guards |
| `state.saving` | Prevents concurrent actions while exclusive locks run | `updateStoredItems` |

After navigating, every successful route focuses a level-two heading so keyboard users do not lose their place. After saving, focus moves to the element closest to the success path: `#writing-backup-heading` after backup import decisions, `#stone-text` when a kept checkpoint succeeds, `#fire-log-text` when fire submission fails, and the pile or planning heading after successful persistence.

Language changes also reset `#interface-language` focus. Language-only navigation shares stones, plans and checkpoints because those values live outside the transient route object.

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L24-L26)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L28-L31)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L115-L133)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L559-L574)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L2005)

### Persistence and storage shapes

All writable collections except user preferences follow the same version-one envelope:

| Key | Type | Identity | Validation |
|---|---|---|---|
| `training-planner.scheduled-activities.v1` | Array of bookings | `slotId` | ISO date, verified local week date, `HH:MM`, matching slot compound key, valid activity |
| `acta-diurna.stones.v1` | Array of stones | `id` | Non-empty text, up to 4000 characters, valid timestamp; private stones have no source; kept excerpts reference known landing IDs |
| `acta-diurna.draft.v1` | Array containing one checkpoint | `draft` | Draft text, length bounds and parseable timestamp |
| `acta-diurna.fire.v1` | Array of fire logs | `id` | Text with bounds and timestamp; warm items appear in the seven-day window |
| `acta-diurna.locale.v1` | Single string | — | Must exist in the loaded locale dictionary; defaults to English on failure |

Read-write access is wrapped by an exclusive Web Lock guard. When locks are unavailable, the interface keeps the application interactive but records a warning instead of performing an unsafe write. A quiet prune operation used for expired fire logs releases the busy indicator immediately after attempting cleanup.

Backup files use the `acta-diurna-writing` format with version one, a publication timestamp, validated stones, an optional draft checkpoint and listed sources preserved from the home landings. Merge restores add only stones whose identifiers do not already exist; conflicting originals are rejected. A draft checkpoint can be restored only if there is no existing nonidentical checkpoint.

```mermaid
flowchart TD
  Read["Read raw collection"] --> Validate{"Version, array shape<br/>and item identity valid?"}
  Validate -->|"No"| Error["Fail read and record warning"]
  Validate -->|"Yes"| Transform["Validate items and identities"]
  Transform --> Locked{"Exclusive lock granted?"}
  Locked -->|"No"| Warn["Set storage-lock warning"]
  Locked -->|"Yes"| FreshRead["Read fresh data under lock"]
  FreshRead --> Update["Apply update"]
  Update --> Changed{"Collection changed?"}
  Changed -->|"No"| Return["Return without rewrites"]
  Changed -->|"Yes"| Write["Persist version-one envelope"]
  Write --> Release["Release lock"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L115-L133)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L290-L385)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L387-L416)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L115-L133)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L290-L385)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L416-L460)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L694-L780)

## Architecture Overview

```mermaid
sequenceDiagram
  participant User as "User"
  participant Route as "Hash router"
  participant State as "Application state"
  participant Render as "Screen renderer"
  participant Store as "Storage and Web Lock"
  participant Status as "Live region"
  participant Focus as "Focus manager"

  User->>Route: "Navigate with hash"
  Route->>State: "Update selected screen"
  Route->>Render: "Redraw matching screen"
  Render->>Status: "Clear previous announcement"
  Render->>Focus: "Move focus to section heading"
  User->>Store: "Save action"
  Store->>State: "Report read, lock or write failure"
  Store-->>Render: "Updated data set"
  Render->>Status: "Announce outcome"
  Render->>Focus: "Move focus to next logical target"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L2005)

The application follows this pattern on every screen:

1. The route reader validates the requested hash against known main and planning screens.
2. `render` chooses the correct renderer for the stored screen identifier.
3. Each renderer builds accessible markup, registers event listeners on the `#app` root, and calls `focusTarget("section h2")`.
4. Save flows go through `updateStoredItems`, which sets `aria-busy`, enters `inert` mode and wraps a read-modify-write operation under an exclusive lock.
5. Success and failure states update `statusRegion.textContent`; errors that must interrupt reading are announced with `role="alert"` elements produced by the individual warning helpers.

Tabs remain consistent across all main screens because `refreshStoredState` rereads stones, bookings and fire logs whenever the route changes, focus returns, the tab becomes visible again, or a foreign `localStorage` change occurs. Editing buffers are deliberately excluded from this automatic refresh, so unfinished text survives navigation and recovery.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L2005)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L510-L574)

## Detailed Component Analysis

### Home screen (`home`)

The home screen displays:

- The current date label in English formatting.
- The first part and last part of the title sentence.
- Two-line introductory copy ending at the page break.
- One excerpt card showing an `<article>` labelled by `landing-heading`, an English `<blockquote lang="en">` excerpt, author credit, linked title, the `(excerpt)` marker and its original-language tag.
- Keep button and Browse another button.
- A prototype explanation note.
- Per-collection stone and draft warnings.
- Your Day information naming either the upcoming activity or a planning hint.
- Links to Planning and My pile.

#### Visual appearance

The card structure contains the excerpt, attribution, Keep prompt and browsing control beneath it. A landscape image precedes the cards, followed by an aside listing Today's activity, the planning path and the invitation to My pile. The footer renders branding alongside the localized footer text.

#### Interaction pattern

| Action | Effect | Focus behaviour |
|---|---|---|
| Keep | Create a stone with the current excerpt's source ID unless already kept or stones storage is unreadable | Keeps focus on the Keep button when unchanged; otherwise refreshes and returns focus to Next excerpt |
| Browse another | Cycle to the next excerpt | Returns focus to the newly revealed Browse button |
| Resume or Write | Navigate to `write` | Heading of `write` |
| Visit planning | Navigate to `planner` | Planning heading |
| Visit pile | Navigate to `pile` | Pile heading |
| Open external excerpt | Open attributed link with `target="_blank"` and `rel="noopener noreferrer"` | Browser default; visually hidden until focused |

#### State fields

| Field | Reads | Updates |
|---|---|---|
| `state.landingIndex` | Selects one entry from the `landings` array | Increments and wraps around on next excerpt |
| `state.stones` | Detects whether the current excerpt has been kept | Shares with other main screens |
| `state.draftCheckpoint` | Changes the label between resume and Write | None directly here |
| `stoppable stonesReadable` | Disables Keep when unusable | None directly here |

#### ARIA and fallback attributes

The excerpt is an article with an explicit heading. The day introduction labels its headline `home-heading`. The Other paths section receives an aria-label derived from the translated label. Stone and draft warnings carry `role="alert"`. Stones and excerpt credits are escaped, while the excerpt remains marked as English.

#### Responsive layout

The introduction section presents the intro paragraph, write action and image on desktop. On small viewports, the CSS collapses the layout according to embedded viewport checks at 320px, 375px and 1280px in both locales. Because responsive breakpoints live in stylesheets, documentation should treat them as layout rules rather than hard minimum resolutions.

```mermaid
flowchart TD
  Start(["Home loads"]) --> Excerpt["Select excerpt by index"]
  Excerpt --> Kept{"Already kept?"}
  Kept -->|"Yes"| DisableKeep["Disable Keep button"]
  Kept -->|"No"| EnableKeep["Enable Keep button"]
  DisableKeep --> Plan["Show activity or planning hint"]
  EnableKeep --> Plan
  Plan --> Actions["Wire Keep, Browse, Write and Path buttons"]
  Actions --> Announce["Announce next excerpt title after Browse"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L604-L670)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L1906)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L11-L31)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L604-L670)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L15)

### My pile screen (`pile`)

The pile lists each saved stone with:

- An eyebrow indicating the private-note context.
- Own Words or Source Author for excerpt stones.
- Created date.
- Stone text in English when a source exists.
- Either the original title link or the Private note label.
- Remove button for each stone.
- A confirmation group with Keep and Confirm removal.
- Empty-state copy when there are no stones.
- A privacy note and Export button.
- Embedded writing-backup inspection and restoration controls.

#### Storage warning placement

Warnings appear once above the list with a `data-stones-warning` wrapper. That wrapper is refreshed without full re-rendering while the Write screen is active, so stale notices do not force unwanted redraws.

#### Per-stone removal flow

1. The user opens Removal for a specific stone.
2. The confirmation group replaces the standalone Remove button.
3. Focus moves to Cancel removal.
4. Keeping cancels removal and returns focus to the original Remove control.
5. Confirming filters the matching stone out of the collection.
6. Successful deletion clears the identifier, announces removal and returns focus to `#pile-heading`.
7. Failure keeps the warning and leaves the user in the same edited position.

#### Plain-text export

Export converts every stone into two-line text blocks separated by horizontal-rule separators, then creates a temporary download named with the current locale and today's local date. External URL objects are revoked shortly after clicking the generated link.

#### Backup picker

The file input accepts `.json` and `application/json`. Import parses, validates and previews stones and the optional draft checkpoint. Restore actions are disabled until their contents allow the intended merge. Cancel resets preview, warning and notice flags and returns focus to the file chooser.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Review : "Open Remove"
  Review --> Idle : "Cancel"
  Review --> Saving : "Confirm removal"
  Saving --> Saved : "Success"
  Saving --> Warning : "Storage error"
  Saved --> Idle : "Render updated list"
  Warning --> Warning : "Retry remove"
  Warning --> Idle : "Storage recovers"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L920-L965)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L1906)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L920-L965)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1906-L1939)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L385-L416)

### Write screen (`write`)

The editor contains:

- Back arrow to the pile.
- Eyebrow and editable-area heading.
- Label for the stone textarea.
- A four-thousand-character textarea pre-filled from the in-memory draft.
- Help text id `stone-help`.
- Per-collection stone and draft warnings.
- Keep Draft for later.
- Optional checkpoint metadata including the checkpoint timestamp.
- Submit Save and Go back to Home.

#### Uncheckpointed draft state

| Condition | Checkpoint button state |
|---|---|
| Empty draft | Disabled |
| No draft store readability | Disabled |
| Draft equals stored checkpoint | Shows “kept” form and stays disabled |
| Valid dirty draft | Enabled |
| Draft exceeds safe bounds during explicit keep | Blocked before the write call |

Saving the stone always appends a new private stone. If storage succeeds, the old checkpoint is cleared, the text area is reset, the route navigates to the pile and `notice.written` is announced. If storage fails, the editor remains focused so the user can retry or keep the draft.

#### Keep mechanism

Keeping calls the same locked read-modify-write helper used by stones. It compares the currently expected draft object with the stored checkpoint; if another tab replaced it, the application rejects the write as a changed draft and shows the draft-changed warning. On success, the checkpoint object is replaced with the current draft and timestamp.

#### Warning and error paths

| Failure mode | Stored flag or message | Focus after retry |
|---|---|---|
| Draft store unreadable | `draftReadable = false` and draft read warning | Editor |
| Exclusive lock unavailable | Localized draft lock warning | Editor |
| Draft store changed elsewhere | `warning.draftChanged` | Editor |
| General checkpoint save failure | `warning.draftSave` | Editor |
| Submit blocked because stones storage is down | Form disable and `data-stones-warning` | Editor |

#### Cross-screen draft sharing

Navigation does not reset the draft buffer. However, `refreshStoredState` intentionally excludes the draft field from comparison snapshots, so a user may move between Home, Pile and Write without losing their uncommitted text. A draft survives browser reload and can be explicitly persisted only when it differs from the stored checkpoint.

```mermaid
flowchart TD
  Edit["Edit stone-text"] --> Dirty{"Has nonempty draft?"}
  Dirty -->|"No"| KeepDisabled["Disable Keep"]
  Dirty -->|"Yes"| Ready{"Readable draft store and not identical?"}
  Ready -->|"No"| KeepDisabled
  Ready -->|"Yes"| KeepEnabled["Enable Keep and keep-draft handler"]
  KeepEnabled --> Submit["Submit saves stone"]
  Submit --> Success{"Stone saved?"}
  Success -->|"Yes"| ClearCheckpoint["Clear old checkpoint"]
  ClearCheckpoint --> ClearEditor["Reset draft and navigate to pile"]
  Success -->|"No"| Revisit["Re-render and return focus to stone-text"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L235)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L966-L1000)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2006-L2033)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L235)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L966-L1000)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2006-L2033)

### Planning flow: `planner`, `times`, `activities`, `confirmation`

Planning is split into four screens driven by the same planner domain helpers. The flow is:

1. Planning lists the calendar, upcoming activity and weekly summary.
2. Choosing times generates available sample slots from the domain.
3. Confirming a slot selects it and clears any unrelated activity choice.
4. Activities groups recommendations by category, applies duration score and optional environment bonuses, and highlights exactly the top eligible candidate.
5. Confirmation reviews the validated slot and activity before reserving it.
6. Successful booking resets in-flow selection, announces the result and navigates to Planning.

#### Time-slot generation

The planner obtains sample slots from the domain rather than connecting to a real calendar. A booked-slot cache excludes already reserved combinations. Only five visible choices are shown, but the currently selected slot remains visible even if it falls outside the initial slice. If the pool shrinks to zero, the planning surface informs the user instead of offering impossible continuation.

Activity filtering depends on three pieces of user context:

| Field | Origin | Role |
|---|---|---|
| Selected slot | Time step | Supplies weekday and clock window for duration and scheduling eligibility |
| Energy level | In-flow energy select | Not persisted; influences Milestone 3D bonus scoring |
| Location preference | Preferences panel or saved profile | Adds or removes the location match bonus |
| Equipment preferences | Checked equipment controls or “none” checkbox | Removes equipment-dependent candidates unless the required gear matches |

Recommendation ranking uses the activity's duration score plus the defined bonuses. Tie-breaking is deterministic by returning to earlier original index first, then sorting ascending by rank. The ranking itself is computed independently of the chosen interface language; only display labels such as names, environments and durations pass through translation after selection.

#### Confirmation validity

Before rendering the Confirmation screen, the code verifies that both the selected time slot and activity still exist. If either disappeared or became booked elsewhere, the application navigates back to the Activities screen instead of presenting an incomplete review.

```mermaid
sequenceDiagram
  participant Planner as "Planner"
  participant Times as "Times"
  participant Activities as "Activities"
  participant Domain as "domain.js"
  participant Store as "Scheduled-activity store"
  participant Status as "Live region"

  Planner->>Times: "Show available times"
  Times->>Domain: "Create and filter time slots"
  Times-->>Planner: "Selected slot"
  Planner->>Activities: "Choose activity"
  Activities->>Domain: "Filter and rank activities"
  Activities-->>Planner: "Confirmed activity"
  Planner->>Store: "Reserve inside exclusive lock"
  Store-->>Planner: "Slot unavailable or saved"
  Planner->>Status: "Announce availability or booking"
  Planner-->>Planner: "Navigate to Planning"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L637-L670)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1450-L1510)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1512-L1542)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L637-L670)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L780-L890)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1450-L1542)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L17-L90)

### Fire log screen (`fire`)

The fire surface provides:

- Eyebrow and editable-area heading.
- Tagline and short introduction explaining this is a meeting place.
- Three suggested prompts.
- A five-row, four-thousand-character textarea bound to `fireDraft`.
- Submit Append button enabled only while text is nonempty and fire storage is readable.
- Seven-day log window headed by a logged list.
- Clear-with-confirmation group.
- Privacy note summarising storage behaviour.

#### Seven-day window

Logs older than seven days are filtered out when loaded and pruned quietly after each successful save. The window size is held by `FIRE_WINDOW_DAYS`, formatted in the user-visible window explanation. Pruning never exposes a storage warning to the user when the store cannot be read; it simply records the failure log and allows the user to see what is currently warm.

#### Append path

Submitting adds a freshly generated unique ID, the trimmed text and an ISO creation timestamp at the front of the array. On success, the draft is cleared, the list re-renders and `fireLeft` is announced with focus moved to the `#fire-heading`. If writing fails, focus returns to `#fire-log-text`.

#### Clear-with-confirmation path

1. Clear toggles `clearingFire` and re-renders.
2. Confirmation hides the ordinary Clear control and opens a confirmation group labelled by the clear question translation.
3. Cancellation restores the ordinary Clear button and refocuses it.
4. Confirmed clear calls the same locked update path, announces success and closes the confirmation.
5. Failed clearing keeps the confirmation open so the user can try again.

#### Recovery format

The native recovery file is stored under `acta-diurna.fire.v1`. Its structure is a version-one envelope holding an array of log objects containing a non-empty identifier, text of up to 4000 characters and an ISO creation timestamp. Only warm items remain visible by default; recovery is done through the built-in backup controls on the Write screen rather than manual editing of the internal store.

```mermaid
flowchart TD
  Open(["Open fire screen"]) --> WarmList["Load warm logs under seven days"]
  WarmList --> Draft["Edit fire draft"]
  Draft --> Append{"Append submitted?"}
  Append -->|"Yes"| SaveLog["Write new log under exclusive lock"]
  SaveLog --> LogOk{"Save succeeded?"}
  LogOk -->|"Yes"| ClearDraft["Clear draft, refresh list, announce"]
  LogOk -->|"No"| KeepDraft["Keep draft and focus textarea"]
  Append -->|"No"| ClearRequest{"Clear requested?"}
  ClearRequest -->|"Yes"| ConfirmClear["Ask confirm or cancel"]
  ConfirmClear -->|"Confirm"| EmptyLog["Replace collection with empty list"]
  ConfirmClear -->|"Cancel"| KeepWarm["Keep warm list"]
  ClearRequest -->|"No"| ShowNote["Show storage note"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L694-L780)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1002-L1050)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L694-L780)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1002-L1050)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L2006-L2033)

## Dependency Analysis

```mermaid
graph LR
  App["app.js"] --> Domain["domain.js"]
  App --> Weekly["weekly-summary.js"]
  App --> Index["index.html"]
  App --> Stones["acta-diurna.stones.v1"]
  App --> Draft["acta-diurna.draft.v1"]
  App --> Fire["acta-diurna.fire.v1"]
  App --> Planner["scheduled-activities.v1"]
  App --> Pref["user-preferences.v1"]
  App --> Locale["acta-diurna.locale.v1"]
  Routes["Hash navigation"] --> Main["home, pile, write, paths, planner, fire"]
  Routes --> Planning["times, activities, confirmation"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)

Key dependency characteristics:

- The application depends on `document.querySelector("#app")` and `document.querySelector("#app-status")` before loading any route. Missing references abort initialization with an explicit error rather than continuing in a broken partial state.
- Routing treats unknown hashes as `home`; planning steps validate forward requirements such as an available time slot or activity before advancing.
- Storage keys are centralized in constants so writers, readers and storage-event listeners agree.
- Every save flow revalidates inputs inside the lock. A confirmed plan reset additionally captures the serialized schedule before requesting replacement so remote changes can detect conflicts.
- Live tabs receive updates from `storage` events targeting the same origin for planner, stones and fire keys, plus periodic refresh every thirty seconds. Visibility and focus events reduce redundant work when the tab is hidden.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L18)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L510-L574)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1978-L2005)

## Performance Considerations

Each screen performs a full container rebuild rather than selective DOM patching. This simplifies consistency but makes it important that repeated saves avoid unnecessary re-renders. Several guards support that goal:

- Visible-refresh avoids rendering while another save is running or when the document is not visible.
- Previous and current state are serialized together before deciding whether to rerender; unchanged collections and unchanged time context skip rendering entirely.
- The Write screen updates only its warning banner and submit disable state on visibility refresh.
- Exclusive locks prevent overlapping write storms from producing interleaved or lost rows.
- Background intervals recheck storage only when something else could have changed the user’s view.
- Large images are assigned fixed dimensions and lazy loading where appropriate.

For responsive work, layout adapts through the CSS layer. The documented viewport breakpoints cover very small 320-pixel widths, common mobile width 375 pixels and the larger 1280-pixel desktop check. Translation strings are also tested at those widths, so localization should continue using the same test ranges.

[No sources needed since this section summarizes general behaviours already referenced above]

## Troubleshooting Guide

| Symptom | Likely cause | Resolution path |
|---|---|---|
| No screen appears | `#app` or `#app-status` missing | Reload the page and confirm `index.html` loads `app.js` before render |
| Unknown screen hash lands on Home | Hash not found in main or planning tables | Use navigation controls or a documented route identifier |
| Draft disappears on reload | Never kept and another tab cleared it | Use Keep Draft; verify the draft store is readable |
| Keep Draft reports conflict | Another process replaced the checkpoint | Review the warning, edit again and retry keeping |
| Save buttons stay disabled | Draft empty or storage flagged unreadable | Check the visible storage alert and retry after storage recovers |
| Booking removed unexpectedly | Target changed or disappeared under lock | Close confirmation and review the updated list |
| Activity recommendation seems wrong | Rank is based on duration and explicit preference bonuses, not colour or locale | Inspect the recommended label and energy-location-equipment factors |
| Backup restore adds nothing | Existing stone ID already present | Verify duplicate ID handling; conflict detection blocks changing existing stones |
| Backup checkpoint rejected | Current nonidentical checkpoint exists | Restore only when no conflicting checkpoint remains |
| Fire log persists beyond seven days | Requires a successful write; expired logs remain offline | Add a new warm entry and allow prune to run |
| Announcements are muted | Status element empty or not yet focused | Wait briefly after navigation; the polite region holds state-only announcements |

All actionable errors either set a localizable warning key or update `statusRegion.textContent`. Alert paragraphs use `storage-warning` styling and `role="alert"`, while operational notices use `prototype-note` and the live region.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L19-L31)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L235)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L385-L416)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1872-L2005)

## Conclusion

Acta Diurna presents eight distinct screens behind a simple hash-based router. The Home, My pile, Write, Planning, Times, Activities, Confirmation and Fire surfaces each own a clearly bounded piece of state, while sharing stones, plans, checkpoints and the saved language preference across main navigation tabs.

Writing, saving and recovery paths depend on the stable version-one storage envelopes. Explicit checkpoints protect drafts without binding them permanently to stones, and writing backups provide independent preview, stone merge and checkpoint restoration. The planning screens derive availability from generated sample slots, filter by time and user context, and apply a deterministic, language-independent ranking before presenting exactly one recommendation.

The fire screen completes the experience with a compact seven-day log, guarded clear confirmation and append submission. Every screen follows the same accessibility and navigation contract: headings are focus targets, status announcements travel through the polished live region, dangerous actions request explicit confirmation, and navigation restores focus without exposing unfinished editing state to sibling screens.

For authoritative expectations on planner bookings, removal safety, keyboard behaviour and concurrency guarantees, consult the screen-contract document. This screen guide complements it by describing the exact HTML contracts, state mutations and visible behaviour implemented by the route handlers in `app.js`.