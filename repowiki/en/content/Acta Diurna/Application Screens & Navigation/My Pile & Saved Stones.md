# My Pile & Saved Stones

**Referenced Files in This Document**
- src/scripts/app.js
- src/scripts/locale.js
- src/scripts/domain.js
- src/styles/screens.css
- src/styles/components.css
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

## Introduction

The pile screen is Acta Diurna’s private, browser-only collection of saved stones. A stone can be a visitor’s own words or an excerpt kept from the locally selected Cairns landings. The screen also exposes a plain-text export, a JSON writing backup export, and a preview-and-restore flow for previously exported writing backups. It deliberately does not submit anything to a server; storage is confined to `localStorage` under `acta-diurna.stones.v1`.

This document explains how `renderPileScreen`, per-stone rendering, removal confirmation, writing backup creation, parsing, validation, merging, restoration, cancellation, file input handling, announcements, styling behavior, warning messages, and interactions are implemented across the current application scripts and styles.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L544-L592)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L589)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L150-L200)

## Project Structure

The pile user experience is assembled from three cooperating layers:

| Layer | Responsibility | Key files |
|---|---|---|
| Application script | State, storage, backup, validation, rendering, event handling, focus management, live-region announcements | [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js) |
| Locale catalog | Translation keys used by every UI label, message, warning, and export caption | [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js) |
| Domain constants | Shared landing reference data used when resolving saved excerpts and creating backups | [domain.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/domain.js) |
| Styles | Reading screens, stone list layout, empty state, privacy row, and responsive fallback behavior | [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css) |
| General components | Shared component surfaces such as the week calendar, cards, buttons, and form controls | [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css) |
| Project README | High-level scope boundaries, supported features, static packaging, manual verification notes | [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md) |

The `.reading-screen.pile-empty` state appears only while `state.stones` has no entries. Once one or more stones exist, the `.stone-list` replaces it and contains `.kept-stone` articles. The backup subpanel always appears below the list through `renderWritingBackup()`.

```mermaid
flowchart TD
  Start["User opens My pile"] --> ReadStones["Read acta-diurna.stones.v1<br/>with readStoredItems"]
  ReadStones --> Validate{"Valid array,<br/>unique ids,<br/>valid stones?"}
  Validate -->|No| Warning["Store startupStonesWarning<br/>and show []"]
  Validate -->|Yes| Decide{"stones.length > 0?"}
  DecisionBranches["Decision branches"]
  DecisionBranches -->|Yes| StoneList["Render .stone-list with kept-stone articles"]
  DecisionBranches -->|No| EmptyState["Render .reading-screen.pile-empty"]
  StoneList --> RowMeta["Decide own kind vs sourceId"]
  SourceLookup["Landings lookup decides source link or muted note"]
  RowMeta --> SourceLookup
  ExportPath["Plain-text export handler"]
  BackupExport["JSON writing backup export"]
  RestorePreview["File input triggers parseWritingBackup"]
  PreviewBranches["preview.stonesRestored and preview.checkpointRestored"]
  StoneList --> ExportPath
  StoneList --> BackupExport
  BackupExport --> RestorePreview
  RestorePreview --> PreviewBranches
```

[No sources needed since this diagram shows conceptual structure rather than exact code mappings]

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L504-L541)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L544-L592)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L165-L196)

## Core Components

### Screen state and shared helpers

The application keeps pile-related values directly on its root `state` object:

| State property | Purpose |
|---|---|
| `screen` | Routes the render switch to the pile entry |
| `stones` | Validated stones loaded from `STONES_STORAGE_KEY` |
| `removingStoneId` | Drives the per-row confirmation group |
| `writingImport` | Holds parsed backup preview data |
| `backupReading` | Disables backup actions while reading a file |
| `writingBackupWarning` | Surfaces failure notices for backup operations |
| `writingBackupNotice` | Surfaces success messages for successful backup operations |

The common `t(key, values)` helper translates locale keys, so pile labels do not require English hardcoding. `escapeHtml` prevents raw text from escaping into markup, and `formatDate` applies `en-GB` or `sv-SE` formatting depending on the active language.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L16-L46)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L88-L104)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L594-L598)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)

### Storage contract for stones

A stored stone must satisfy `isValidStoredStone`:

| Field | Rule |
|---|---|
| `id` | Nonempty unique string created by `crypto.randomUUID()` |
| `kind` | `own` or `saved` |
| `text` | Nonempty trimmed string at most 4000 characters |
| `createdAt` | ISO date string successfully parsed by `Date.parse` |
| `sourceId` | Required for `saved`; validated against the `landings` catalogue |
| `sourceId` | Must be `null` for `own` stones |

Stones are read through `readStoredItems`, which rejects items whose version is not `1`, non-array items, invalid stones, or duplicates detected by comparing `Set(saved.items.map(...).length)` with the original array length.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L127-L135)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L583-L592)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L594-L607)

### Writing backup format

The JSON writing backup uses `acta-diurna-writing` version `1` and includes exactly three top-level contents after normalization:

| Backup field | Shape after parsing |
|---|---|
| `stones` | Normalized valid stored stones with unique `id` values |
| `checkpoint` | Either `null` or `{ id: "draft", text, savedAt }` |
| `sources` | Matching landings projected to `id`, `title`, `author`, `url` |

Exported metadata contains the original `exportedAt` timestamp, but `parseWritingBackup` returns only `stones`, `checkpoint`, and the normalized `sources` projection. Importing never uploads content.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L216-L232)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L235-L256)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L46-L66)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L132-L145)

## Architecture Overview

The pile screen is rendered declaratively by one main function and handled imperatively by delegated click and change listeners.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Render as "renderPileScreen"
    participant DOM as "Document element tree"
    participant Action as "click listener"
    participant Store as "updateStoredItems"
    participant Status as "statusRegion"

    User->>Render: Navigate to pile
    Render->>DOM: Create reading-screen, stone-list or pile-empty
    Render->>DOM: Attach remove, cancel, confirm, export, backup controls
    User->>Action: Click remove-stone
    Action->>Render: Set removingStoneId and re-render
    Render->>Status: Clear previous action status
    User->>Action: Click cancel-removal
    Action->>Render: Restore null removingStoneId
    Render->>DOM: Focus original remove button
    User->>Action: Click confirm-removal
    Action->>Store: saveStones(items => items.filter)
    Store-->>Action: Updated stones
    Action->>Render: Clear removal id
    Action->>Status: Announce notice.removed
    Action->>DOM: Focus #pile-heading
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1699-L1762)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L609-L622)

The same click listener switches between navigation, stone removal, export, writing backup export, restore, checkpoint restore, and import cancellation. The change listener separately handles the backup file input and interface language selection.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1651-L1762)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1865-L1881)

## Detailed Component Analysis

### Pile screen rendering

`renderPileScreen` builds the full section element:

1. Header.
2. `.reading-screen` with `aria-labelledby="pile-heading"`.
3. `.eyebrow` showing `pile.private`.
4. Page title row containing `#pile-heading` and the write button.
5. `.intro-copy` from `pile.intro`.
6. Both `renderStonesWarning()` and `renderDraftWarning()`.
7. Either the `.stone-list` iteration or the `.pile-empty` fallback.
8. `.privacy-note` storing the pile storage policy and the export button.
9. `renderWritingBackup()`.

When no stones exist, the empty region shows a cairn mark, `pile.emptyTitle`, two paragraphs built from `pile.emptyFirst` and `pile.emptyLast`, and a home navigation button. The `.pile-empty` style gives it dashed borders, centered alignment, extra vertical spacing, and a scaled cairn illustration.

```mermaid
flowchart TD
  HasStones{"state.stones.length > 0"} -->|Yes| List["Create .stone-list"]
  HasStones -->|No| Empty["Create .reading-screen.pile-empty"]
  List --> ForEach["Iterate state.stones"]
  ForEach --> KindCheck{"stone.kind === 'own'?"}
  KindCheck -->|Yes| OwnMeta["Own words + createdAt"]
  KindCheck -->|No| SourceMatch["Find landing by sourceId"]
  SourceMatch --> Found{"landing found?"}
  Found -->|Yes| SourceLink["Author + source url + title"]
  Found -->|No| PrivateNote["Muted pile.privateNote"]
  OwnMeta --> Article["kept-stone article"]
  SourceLink --> Article
  PrivateNote --> Article
  Article --> RemovalGroup{"state.removingStoneId === stone.id"}
  RemovalGroup -->|Yes| Confirmation["Confirm/remove group"]
  RemovalGroup -->|No| RemoveButton["Remove action button"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L936-L967)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L165-L196)

#### Per-row metadata

Every `.kept-stone` article receives:

| Condition | Result |
|---|---|
| `kind === "own"` | Eyebrow displays `pile.ownWords` followed by the formatted `createdAt` |
| `kind === "saved"` | Eyebrow displays `home.from`, then the matching `source.author` and the formatted `createdAt` |
| `source.url` present | Shows `source.title` as an external link with `lang="en"` |
| No source | Shows `pile.privateNote` in the `.muted` class |
| `removingStoneId !== stone.id` | Adds the remove button |
| `removingStoneId === stone.id` | Adds the toggleable confirmation group |

The source link uses `target="_blank"` with `rel="noopener noreferrer"`, while personal notes use a non-interactive `<span>` and receive only the muted color class.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L952-L965)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L172-L191)

#### Removal confirmation group

Clicking `.remove-stone` sets `removingStoneId` to that stone’s `id` and immediately re-renders the pile. The newly inserted confirmation group then receives focus through `focusTarget('[data-action="cancel-removal"]')`. Cancelation resets `removingStoneId` to `null`, re-renders, and focuses the matching `[data-action="remove-stone"]` using `stone.id`.

Confirmation finds the matching stone by `id` and calls `saveStones(items => items.filter(item => item.id !== stone.id))`. On success it clears `removingStoneId`, announces `notice.removed`, and focuses `#pile-heading`. If the stone cannot be located in memory, the handler returns early without changing state.

```mermaid
sequenceDiagram
    participant User as "User"
    participant View as "Removed stone row"
    participant Handler as "click handler"
    participant Store as "saveStones"
    participant Target as "Focus target"

    User->>View: Click remove-stone
    View->>Handler: Remove id set from dataset
    Handler->>View: Re-render confirmation group
    Handler->>Target: Focus cancel-removal
    User->>Target: Confirm removal
    Target->>Handler: Find stone by id
    Handler->>Store: Filter out stone id
    Store-->>Handler: Updated stones
    Handler->>View: Clear removingStoneId
    Handler->>Target: Focus #pile-heading
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L960-L965)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1699-L1762)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L960-L965)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1699-L1762)

#### Plain-text export handler

The `export-stones` handler transforms each stone into block text and joins blocks with a horizontal-rule separator. Each block contains:

1. The stone text.
2. A blank line.
3. Either author, title, `home.excerpt`, and URL for a saved source or the translated `export.ownWords` label.
4. A blank line.
5. The literal `export.saved` label followed by the original `createdAt` value.

It creates a UTF-8 `text/plain;charset=utf-8` blob, builds an object URL, sets `link.download = "acta-diurna-${locale}-${date}.txt"`, clicks the link, revokes the URL after 1000 milliseconds, and announces `notice.exported`. The `${date}` segment comes from `domain.localDateKey(new Date())`, producing a year-month-day filename independent of time-of-day or timezone display.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1763-L1780)

#### Full writing backup sub-flow

```mermaid
flowchart TD
  Download["Write backup click"] --> Read["createWritingBackup"]
  Read --> Success{"Storage readable?"}
  Success -->|No| Unreadable["Set backup.unreadable and focus download control"]
  Success -->|Yes| Json["Serialize acta-diurna-writing v1"]
  Json --> DownloadFile["Download acta-diurna-writing-date.json"]
  DownloadFile --> Notice["Announce backup.downloaded"]
  Choose["Choose writing backup"] --> FileInput["Change event on #writing-backup-file"]
  FileInput --> ReadFile["readWritingBackup"]
  ReadFile --> Parse["parseWritingBackup"]
  Parse --> Preview{"Parsed preview?"}
  Preview -->|No| Invalid["Set backup.invalid or backup.fileReadFailed"]
  Preview -->|Yes| Review["Show backup.preview group"]
  Review --> Stones["Restore stones"]
  Review --> Draft["Restore checkpoint"]
  Review --> Cancel["Cancel preview"]
  Stones --> Conflict{"Duplicate conflicting contents?"}
  Conflict -->|Yes| StoneConflict["Set backup.stoneConflict"]
  Conflict -->|No| AppendOnly["Append additions only"]
  Draft --> DraftConflict{"Different existing checkpoint?"}
  DraftConflict -->|Yes| DraftConflictMessage["Set backup.draftConflict"]
  DraftConflict -->|No| CheckpointRestore["Mark preview.checkpointRestored"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L460-L541)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1782-L1854)

##### `createWritingBackup`

The export reads valid stones, the draft checkpoint if present, and projects all referenced landings into minimal source snapshots. The resulting object records `format`, `version`, `exportedAt`, normalized `stones`, the optional checkpoint, and `sources`. Only explicitly kept checkpoints are included; unfinished edits remain excluded.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L216-L232)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1782-L1814)

##### `parseWritingBackup`

Validation enforces:

| Requirement | Consequence when failed |
|---|---|
| Valid JSON | Throws `backup-invalid` |
| `format === "acta-diurna-writing"` | Rejects unknown formats |
| `version === 1` | Rejects unsupported versions |
| `exportedAt` as a valid ISO date string | Rejects invalid timestamps |
| `stones` as an array of valid stones | Uses `isValidStoredStone` and unique IDs |
| Optional `checkpoint` | Must be `null` or valid draft checkpoint shape |
| `sources` as arrays | Must have only strings `id`, `title`, `author`, `url` |

After validation the result normalizes stones and converts any provided checkpoint into `{ id: "draft", text, savedAt }`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L235-L256)

##### `mergeWritingStones`

Merging is append-only:

- A `Map` indexes current stones by `id`.
- Unknown incoming IDs become additions.
- An existing ID with differing `kind`, `sourceId`, `text`, or `createdAt` throws `"backup-stone-conflict"`.
- The merged result adds new stones before existing ones; identical matches produce no change.

Because stones are prepended during addition, restored stones appear before previously existing stones in the updated list.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L259-L271)

##### `readWritingBackup`

A file change on `#writing-backup-file` invokes `readWritingBackup(control.files?.[0])`. If the file is missing or reading is already underway, the operation returns. During parsing the preview holds `fileName`, the parsed backup, and two distinct flags:

| Preview flag | Meaning |
|---|---|
| `stonesRestored` | Whether stones were already appended from this preview |
| `checkpointRestored` | Whether the checkpoint was already restored from this preview |

If parsing fails, the warning becomes `backup.invalid` or `backup.fileReadFailed`. The preview always starts restored as false. After either outcome, `backupReading` is cleared, re-render happens while on the pile screen, and focus moves to `#writing-backup-heading`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L273-L303)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1865-L1875)

##### `restoreWritingStones`

Restore stones only runs when a preview exists, stones have not yet been restored, and at least one stone is present. Inside the lock:

1. `mergeWritingStones(current, preview.backup.stones)` computes the difference.
2. The resulting count becomes the added quantity.
3. On success, `preview.stonesRestored = true`, the stones warning is cleared, and the notice chooses either `backup.oneStoneRestored` or `backup.stonesRestored`.
4. On failure, the error maps to `backup.stoneConflict`, `backup.lock`, `backup.unreadable`, or `backup.restoreFailed`.
5. Re-render and announcement happen before focusing `#writing-backup-heading`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L305-L331)

##### `restoreWritingCheckpoint`

Checkpoint restore only runs when the preview contains a checkpoint and `checkpointRestored` is false. Its logic is:

1. Save into the draft key under its own lock.
2. If no checkpoint existed, insert the imported checkpoint.
3. If one checkpoint exists and differs from the imported one, throw `backup-draft-conflict`.
4. When there are no pending local words, adopt the restored checkpoint text into `state.draft`.
5. Mark `preview.checkpointRestored = true`.
6. Announce either `backup.checkpointRestoredWithDraft` or `backup.checkpointRestored`.
7. On failure, map conflict, lock, unreadable, and generic restore errors to the documented warning keys.

The distinction matters: `preview.checkpointRestored` reports whether the checkpoint part of this preview finished, while the written draft is preserved unless the current edit field is empty.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L333-L359)

##### `cancel-writing-import`

`cancel-writing-import` sets `writingImport` to `null`, clears both warning and notice state, re-renders, and focuses `#writing-backup-file`. Because the preview is removed entirely, the entire preview group disappears together with restore buttons.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1847-L1854)

#### Writing backup UI attributes

| Attribute | Element | Behavior or meaning |
|---|---|---|
| `accept=".json,application/json"` | Hidden file input | Restricts picker to JSON-formatted selections |
| `class="visually-hidden"` | Hidden file input | Hides it visually while keeping keyboard and assistive access |
| `id="writing-backup-file"` | Hidden file input | Matches change-event filtering |
| `for="writing-backup-file"` | Label | Associates clicking the label with the hidden input |
| `id="writing-backup-scope"` | Descriptor paragraph | Explains that only stones and kept checkpoint are affected |
| `role="alert"` | Warning notice | Announces failure notices immediately |
| `role="status"` | Reading and success notices | Announces neutral progress or completion messages |
| `aria-label` | Preview group | Labels the interactive restoration area |

Both warnings and notices share the live region via `statusRegion.textContent`, which is reused by other actions rather than replaced by a dedicated `#pile-status` container. The preview group itself wraps the file name, stone/checkpoint summary, rule text, restore-stones button, restore-draft button, and cancel button.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L460-L541)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L45-L46)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L95-L184)

### Responsive breakpoint effects

| Selector | Current behavior in this repository | Breakpoint consequence |
|---|---|---|
| `.stone-list` | Flexbox-free block list with top border and `.kept-stone` rows separated by bottom borders | Existing CSS relies on natural block layout and max-width word wrapping; no explicit media query changes the list arrangement |
| `.privacy-note` | Horizontal flex row with a paragraph and a single action button | Styled with default gap and no media queries; on narrow screens the two inline items remain side-by-side rather than stacking automatically |
| `.pile-empty` | Centered card with dashed border and stacked copy | Layout stays centered on smaller viewports |
| `.writing-backup` | Top-bordered section introduced after the privacy row | Stacks beneath `.privacy-note` without additional styling breakpoints |

Although the project README documents 320, 375, and 1280 pixel visual checks, the repository’s `screens.css` does not contain explicit pile-responsive breakpoints. Accessibility-safe wrapping depends on prose max-width, whitespace pre-wrap behavior, and anchor overflow rules rather than grid or column changes.

**Related Trails**

*(Section Sources)*

- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L165-L196)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L62-L99)

### Cross-reference: fire-log and writing-and-draft

The pile interacts with two neighboring behaviors:

| Feature | Interaction point | Relevant implementation |
|---|---|---|
| Campfire logs | Separate `fire-storage-key`, separate `renderFireWarning`, separate `clear-fire` flow | [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1120-L1178) |
| Writing and draft | Local draft text, draft checkpoint storage, draft warning, checkpoint keep/clear behavior | [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L214), [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L216-L232), [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L969-L997) |

Unlike the pile, fire logs are windowed and pruned based on `FIRE_WINDOW_DAYS`. Unlike public writing backups, draft text that has not been kept is not included in the JSON export.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L47-L54)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L201-L232)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1099-L1178)

## Dependency Analysis

The pile screen’s runtime dependency chain begins with locale and domain imports and flows through storage, validation, translation, event delegation, and focus management.

```mermaid
graph TB
  App["App entry<br/>render() and event listeners"]
  Pile["renderPileScreen"]
  Backup["createWritingBackup<br/>parseWritingBackup<br/>mergeWritingStones<br/>readWritingBackup<br/>restoreWritingStones<br/>restoreWritingCheckpoint<br/>cancel-writing-import"]
  Locale["translate(locale.js)"]
  Domain["landings from domain.js"]
  Storage["readStoredItems<br/>updateStoredItems<br/>saveStones"]
  Style["screens.css<br/>stacking and list behavior"]

  App --> Pile
  Pile --> Locale
  Pile --> Domain
  Pile --> Backup
  Backup --> Storage
  Backup --> Locale
  Backup --> Domain
  Pile --> Style
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L14)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L46-L66)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L460-L541)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L12)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L165-L196)

Coupling is moderate:

- Rendering depends directly on locale keys and `landings`.
- Parsing and restoration depend on `isValidStoredStone`, `isValidDraftCheckpoint`, and `updateStoredItems`.
- Error mapping routes internal `Error` messages to translation keys.
- Focus management does not depend on network state; it depends only on selectors being present after `render()`.

A notable coupling point is that `restoreWritingStones` and `restoreWritingCheckpoint` both call `render()` before updating `statusRegion.textContent`, which means the visible notice text reflects the post-render state during focus resolution. Another coupling point is `formatDate`, which assumes `locales[state.locale].dateLocale` exists.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L127-L176)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L305-L359)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L594-L598)

## Performance Considerations

Several behaviors make the pile suitable for modest local collections:

| Pattern | Benefit |
|---|---|
| `readStoredItems` validates items, version, arrays, identity uniqueness, and individual item shape once | Prevents repeated downstream parsing of corrupted arrays |
| `new Map` by stone ID avoids nested loops when checking conflicts | Conversion and lookup stay close to linear for ordinary piles |
| `mergeWritingStones` throws on differences instead of replacing | Avoids expensive rollback because no mutation is attempted until the lock completes |
| Web Locks guard stones and draft keys | Reduces race conditions when the same user opens multiple tabs |
| `updateStoredItems` writes only when `items !== current` | Limits `localStorage` serialization overhead |
| `beforeunload` cancellation triggers only while saving or when uncheckpointed draft text exists | Avoids blocking exit unnecessarily |

The largest per-operation cost is typically JSON serialization for stones plus draft data and the `Blob`/object URL work for exports. File parsing runs off the critical path, inside a reader closure returned by `navigator.locks.request`, so it still renders a reading state before awaiting the result.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L136-L176)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L259-L271)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1763-L1854)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1993-L2004)

## Troubleshooting Guide

### All pile functions fail

| Symptom | Likely cause | Code path |
|---|---|---|
| No stones, startup warning shown | `readStoredItems` rejected the stored collection | `loadStones` |
| Every backup action shows `backup.unreadable` | `createWritingBackup` caught an exception during stone/draft reads | `export-writing` |
| `Unknown action` thrown | Delegated click matched an unrecognized `data-action` value | Click handler default branch |

### Pile cannot be read

`loadStones` catches exceptions, sets `stonesReadable = false`, sets `startupStonesWarning`, and continues with `[]`. UI elements that depend on `stonesReadable` disable operations accordingly, such as submitting the write form.

### Backup cannot be read

`readWritingBackup` distinguishes `backup.invalid` from `backup.fileReadFailed` after trying `parseWritingBackup` and `file.text()`. It leaves existing stones untouched.

### Restore fails silently

Restore failures set `writingBackupWarning` and announce the chosen warning key. Always inspect the alert in `statusRegion.textContent` and review the disabled restore button state. Each part uses its own lock, so one failure should not overwrite the other.

### Duplicate stone prevents restore

`mergeWritingStones` throws `"backup-stone-conflict"` when a matching ID has different `kind`, `sourceId`, `text`, or `createdAt`. This intentionally preserves the existing record.

### Checkpoint restore is rejected

When a saved checkpoint differs from an existing one, `restoreWritingCheckpoint` throws `"backup-draft-conflict"`. The current tab's unfinished editing remains unchanged unless it is empty.

### Warning keys surfaced through pile handlers

| Source | Keys surfaced when the pile or writing backup flow is involved |
|---|---|
| `renderStonesWarning()` | Any `state.stonesWarning` mapped from `warning.stonesSave` or `warning.stonesLock` |
| `renderDraftWarning()` | Any `state.draftWarning` mapped to draft read, save, lock, changed, or clear warnings |
| Backup alert notices | `backup.invalid`, `backup.fileReadFailed`, `backup.stoneConflict`, `backup.lock`, `backup.unreadable`, `backup.restoreFailed`, `backup.draftConflict` |

Additionally, the following backup messages may appear as positive notices: `backup.downloaded`, `backup.oneStoneRestored`, `backup.stonesRestored`, `backup.checkpointRestored`, and `backup.checkpointRestoredWithDraft`.

The pile does not define its own dedicated warning container beyond `renderStonesWarning()` and `renderDraftWarning()`, so storage warnings are injected above the stone list or draft controls depending on where they are rendered.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L594-L622)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L609-L622)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L273-L359)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1782-L1854)

## Conclusion

The pile screen offers a small, predictable, and reversible boundary between owned writing and kept local excerpts. Its most important design characteristics are:

- Ownership is encoded in `kind`, `sourceId`, and `createdAt`, not in ownership credentials.
- Stones and checkpoints are protected by strict validation, unique-id checks, and same-origin storage locks.
- Textual export preserves human-readable attribution, while JSON export preserves an explicit recoverable schema.
- Restoration is preview-driven, append-only for stones, conservative for checkpoints, and isolated into two independent parts.
- Failure paths favor explicit warnings over silent loss and keep focus near the failing control or nearby heading.
- Styling provides a readable block layout without currently defining explicit responsive pile breakpoints.

For future enhancements, consider adding pile-specific responsive columns, a dedicated accessible status region beside the global `statusRegion`, explicit mobile testing coverage for the privacy-note row, and clearer documentation of what happens when a stone ID collision occurs during multi-tab restoration.

[No sources needed since this section summarizes findings without analyzing additional source files]