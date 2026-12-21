# Backup Export and Restore

**Referenced Files in This Document**
- src/scripts/app.js
- README.md
- tests/reliability.test.mjs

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

Acta Diurna supports two separate writing-persistence copy routes under the My pile screen. Both are local, browser-based operations with no automatic upload: one produces human-readable text for quick copying, and the other produces a structured backup envelope that can later be restored into stones and checkpoints.

Understanding the difference is essential before any export or restore work:

| Copy route | Produced artifact | Can it restore stones or checkpoints? | Primary audience |
|---|---|---|---|
| Plaintext My pile copy | Unstructured HTML-derived paragraph text inside a page element | No | Readers who want to paste attribution and words elsewhere |
| Versioned writing backup | UTF-8 JSON object matching `acta-diurna-writing` version 1 | Yes, through preview and separate stone and checkpoint restore buttons | Users who want an importable archive of stones and optionally their draft checkpoint |

The plaintext copy remains available for reference and reading, but it cannot reconstruct the application’s internal `stones`, checkpoint, storage locks, or original metadata. Only the structured `.json` backup can be imported back into Acta Diurna.

## Project Structure

The persistence logic for both copy routes lives inside the single-page application script. The relevant functions are declared together near the top-middle portion of that file and are invoked from event handlers in the pile area and the general action dispatcher.

```mermaid
graph TB
    Readme["README.md<br/>Backup summary and recovery wording"]
    App["src/scripts/app.js<br/>Stateful UI and persistence functions"]
    Tests["tests/reliability.test.mjs<br/>Isolated function validation"]

    Readme --> App
    Tests --> App
    App --> ExportButton["My pile export controls<br/>download button and JSON file input"]
    App --> Preview["readWritingBackup(file)<br/>Parsing preview state"]
    App --> StoneRestore["restoreWritingStones()"]
    App --> CheckpointRestore["restoreWritingCheckpoint()"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L890-L909)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1728-L1759)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L390)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L158-L189)

## Core Components

### Plaintext My pile copy

The plain-text copy begins at the My pile UI controls. It renders the current `state.stones` as human-readable paragraphs inside a visible page element. Its job is to preserve readable words and source attribution so a user can inspect or share them directly in a browser window.

Important characteristics:

- The copied text derives from the current pile contents rather than from the strict persistence schema.
- It does not include `format`, `version`, `exportedAt`, normalized stone envelopes, the explicit checkpoint envelope, or validated `sources`.
- It has no version gate and therefore cannot be validated by `parseWritingBackup`.
- There is no import path attached to this plaintext output.
- It is explicitly documented as read-only and recoverable only as prose, not as a valid archive.

The practical consequence is that the plaintext copy should be treated as documentation and temporary export convenience. If a user wants restoration into stones or checkpoints, they must use **Download writing backup**, which runs through `createWritingBackup`.

### Structured writing backup

`createWritingBackup()` builds the actual restore-capable envelope. It reads stored stones, checks for a checkpoint, collects referenced source identifiers, and returns a deterministic object with six top-level members:

| Field | Type | Behaviour |
|---|---|---|
| `format` | string | Always `"acta-diurna-writing"` |
| `version` | number | Always `1` |
| `exportedAt` | ISO string | `new Date().toISOString()` value produced at backup creation time |
| `stones` | array | Every saved stone normalised through `normalizeWritingStone({ id, kind, sourceId, text, createdAt })` |
| `checkpoint` | object or `null` | First draft checkpoint from storage wrapped through the validation helper, or `null` when absent |
| `sources` | array | Landing entries whose `id` matches a stone’s `sourceId`, mapped to `{ id, title, author, url }` |

Normalization preserves all five required stone fields unchanged, while the envelope adds format identity, structural validation data, and source references. Source entries are filtered against the running landing list, so source records without a corresponding stone never appear in the backup.

### Import preview: `readWritingBackup(file)`

When a user selects a JSON backup file, the handler passes `control.files?.[0]` to `readWritingBackup`. The function protects against duplicate reads by returning early when the selected file is missing or when `state.backupReading` is still true. It then resets the previous import result and clears prior warnings and notices before requesting a fresh render.

Asynchronous reading happens inside a try block:

- `fileName` comes from `file.name`.
- `await file.text()` loads the entire payload before parsing.
- `parseWritingBackup` validates and transforms the parsed envelope.
- `stonesRestored` and `checkpointRestored` start as `false`.

On failure, the error message is mapped to a localized notice: `backup-invalid` becomes `backup.invalid`; every other error, including an unsuccessful file read, becomes `backup.fileReadFailed`. Because the whole operation is inside one try/catch, the preview distinguishes structural invalidity from general reading problems only through these two keys.

The final promise state is always released in `finally`, setting `state.backupReading` back to `false`. If the active screen is still `pile`, rendering and focus move to `#writing-backup-heading`. Until preview succeeds, the two restore buttons remain inert because `restoreWritingStones` requires `preview.backup.stones` and `restoreWritingCheckpoint` requires `preview.backup.checkpoint`.

### Stone restoration: `restoreWritingStones()`

This method performs one independent restore unit. It guards on the presence of a successful preview, on `stonesRestored` already being false, and on a non-empty incoming stone list. It also clears prior warnings and notices before attempting the save.

Inside the persistence write:

1. A local `count` variable starts at `0`.
2. `updateStoredItems` invokes a merge callback for the current stone collection.
3. `mergeWritingStones(current, preview.backup.stones)` builds a Map keyed by existing stone `id`.
4. Incoming stones are examined:
   - Stones with a new `id` are pushed into the additions list.
   - Stones with an existing `id` and equal `kind`, `sourceId`, `text`, and `createdAt` are silently ignored.
   - Stones with an existing `id` but any differing field throw `backup-stone-conflict`.
5. When additions exist, the return value is `[...additions, ...current]`; otherwise the unchanged `current` array is returned.

Because `count = merged.length - current.length`, the count reflects only newly appended stones. Exact duplicates do not increment it. After a successful store:

- `stonesReadable` is set to `true`.
- Any existing `state.stonesWarning` is cleared.
- `preview.stonesRestored` becomes `true`.
- The localized notice uses `backup.oneStoneRestored` for one new stone and `backup.stonesRestored` for several.

After the write completes, status display chooses either the warning key or the localized notice key, then focuses the writing-import heading region.

### Checkpoint restoration: `restoreWritingCheckpoint()`

Checkpoint import is the second independent restore unit. It refuses to run when no preview exists, when no checkpoint is present in the preview, or when `checkpointRestored` is already true.

The stored-item callback enforces strict preservation:

- If the existing draft list is empty, the imported checkpoint is inserted.
- If a checkpoint already exists, `sameDraftCheckpoint(current[0], preview.backup.checkpoint)` must match; otherwise `backup-draft-conflict` is thrown.
- On identical content, the callback simply returns the unchanged current checkpoint instead of replacing it.

Only after `updateStoredItems` resolves successfully is the visual draft updated. Restoration updates `state.draftCheckpoint` and `state.draft` only when `preservedDraft` is false — that is, when there was no local draft worth preserving. When a local draft exists, it is kept even though the persisted checkpoint may have been accepted into storage.

The outcome is either `backup.checkpointRestoredWithDraft` or `backup.checkpointRestored`, followed by the same warning-to-notice mapping used by stone restoration.

### Validation rules exercised by `parseWritingBackup`

All structured validation failures surface as a generic `Error("backup-invalid")`, which `readWritingBackup` maps to `backup.invalid`. The individual rules applied during parse are:

| Rule | Condition | Consequence when violated |
|---|---|---|
| Format identity | `backup.format === "acta-diurna-writing"` | `backup-invalid` |
| Version identity | `backup.version === 1` | `backup-invalid` |
| Export date type | `typeof backup.exportedAt === "string"` | `backup-invalid` |
| Export date validity | `Date.parse(backup.exportedAt)` produces a finite number | `backup-invalid` |
| Stone container | `Array.isArray(backup.stones)` | `backup-invalid` |
| Stone structure | Every entry passes `isValidStoredStone` | `backup-invalid` |
| Stone ID uniqueness | `Set(stones.map(s => s.id)).size === stones.length` | `backup-invalid` |
| Checkpoint optionality | `null` is allowed | `backup-invalid` if non-null and not `isValidDraftCheckpoint` |
| Sources container | `Array.isArray(backup.sources)` | `backup-invalid` |
| Source shape | Every element is truthy and has string-valued `id`, `title`, `author`, and `url` | `backup-invalid` |

Successful validation normalizes each stone again and converts a real checkpoint into a local draft form containing `id`, `text`, and `savedAt`. A null checkpoint remains null. The returned preview never exposes the raw backup envelope; only normalized stones and the transformed checkpoint are presented to the restore actions.

### Conflict and storage-error mapping

Both restore paths convert internal errors into localized user-facing keys:

| Internal rejection | Stone path notice | Checkpoint path notice |
|---|---|---|
| `backup-stone-conflict` | `backup.stoneConflict` | Not possible |
| `storage-lock-unavailable` | `backup.lock` | `backup.lock` |
| `storage-read-unavailable` | `backup.unreadable` | `backup.unreadable` |
| Any other storage error | `backup.restoreFailed` | `backup.restoreFailed` |
| `backup-draft-conflict` | Not possible | `backup.draftConflict` |

The distinction matters because users receive different messages depending on whether a duplicate stone mismatch blocked stones, whether the browser lock could not be acquired, whether storage itself failed, or whether an existing checkpoint refused replacement.

```mermaid
flowchart TD
    Start(["Parse or restore request"]) --> Load["Attempt structured JSON load"]
    Load --> ParseOk{"Valid format,<br/>version 1,<br/>finite exportedAt,<br/>unique stone IDs,<br/>valid checkpoint,<br/>typed sources?"}
    ParseOk -->|No| InvalidNotice["Set backup.invalid"]
    ParseOk -->|Yes| Preview["Populate fileName,<br/>normalized stones,<br/>normalized checkpoint,<br/>both restore flags false"]
    Preview --> StoneRestore["restoreWritingStones()"]
    Preview --> CheckpointRestore["restoreWritingCheckpoint()"]
    StoneRestore --> Merge["Build Map by id and compare fields"]
    Merge --> StoneConflict{"Existing id with<br/>different kind/sourceId/text/createdAt?"}
    StoneConflict -->|Yes| StoneWarning["backup.stoneConflict"]
    StoneConflict -->|No| WriteStones["append new stones only"]
    WriteStones --> Count["count equals added length"]
    Count --> StoneNotice["One or more stones restored"]
    CheckpointRestore --> DraftCheck{"Current draft present?"}
    DraftCheck -->|No| Insert["Insert imported checkpoint"]
    DraftCheck -->|Yes| Compare{"sameDraftCheckpoint?"}
    Compare -->|No| DraftConflict["backup.draftConflict"]
    Compare -->|Yes| KeepLocal["Preserve local state.draft<br/>and unchanged checkpoint"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L272-L390)

## Architecture Overview

```mermaid
sequenceDiagram
    participant User as "User"
    participant Controls as "Pile export controls"
    participant Reader as "readWritingBackup"
    participant Parser as "parseWritingBackup"
    participant Normalizer as "normalizeWritingStone"
    participant StoneRestore as "restoreWritingStones"
    participant Checker as "mergeWritingStones"
    participant Storage as "updateStoredItems(STONES)"
    participant CheckpointRestore as "restoreWritingCheckpoint"

    User->>Controls: Select .json backup file
    Controls->>Reader: readWritingBackup(file)
    Reader->>Parser: parseWritingBackup(file.text())
    Parser->>Parser: validate format, version, exportedAt, stones, checkpoint, sources
    Parser->>Normalizer: normalize every stone
    Normalizer-->>Parser: { id, kind, sourceId, text, createdAt }
    Parser-->>Reader: { stones, checkpoint }
    Reader-->>Controls: state.writingImport preview
    User->>StoneRestore: Restore stones only
    StoneRestore->>Storage: current stones via update callback
    Storage->>Checker: mergeWritableStones(current, incoming)
    Checker-->>Storage: additions + current or conflict error
    Storage-->>StoneRestore: updated stones
    StoneRestore-->>User: one or more stones restored notice
    User->>CheckpointRestore: Restore checkpoint only
    CheckpointRestore->>Storage: current draft via update callback
    Storage-->>CheckpointRestore: accepted checkpoint or draft conflict
    CheckpointRestore-->>User: restored notice or draftConflict warning
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L890-L909)

```mermaid
classDiagram
    class WritingBackup {
        +format "acta-diurna-writing"
        +version 1
        +exportedAt ISOString
        +stones Array
        +checkpoint Object|null
        +sources Array~Object~
    }
    class Stone {
        +id String
        +kind String
        +sourceId String
        +text String
        +createdAt ISOString
    }
    class SourceSnapshot {
        +id String
        +title String
        +author String
        +url String
    }
    class CheckpointEnvelope {
        +id "draft"
        +text String
        +savedAt String
    }
    class BackupPreview {
        +fileName String
        +backup WritingBackup
        +stonesRestored Boolean
        +checkpointRestored Boolean
    }
    WritingBackup *-- Stone : contains normalized
    WritingBackup *-- SourceSnapshot : contains filtered landings
    WritingBackup o-- CheckpointEnvelope : optional
    BackupPreview *-- WritingBackup : wraps after parse
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L259-L295)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L326)

## Detailed Component Analysis

### `createWritingBackup()`

Function signature and responsibility: produce the complete versioned envelope without mutating application state.

Processing order:

1. Load stones using `readStoredItems(STONES_STORAGE_KEY, isValidStoredStone, "id")`.
2. Load the first draft checkpoint using `readStoredItems(DRAFT_STORAGE_KEY, isValidDraftCheckpoint, "id")[0] ?? null`.
3. Extract stone source identifiers into a Set.
4. Return the six-field envelope.

Complexity is linear in stone count, since stone normalization and source filtering each iterate once. Space usage is proportional to the number of stones and unique source IDs plus the resulting source snapshot array.

Limitation worth noting: `createWritingBackup` includes a checkpoint only when one exists in persistence. It does not transform it through `normalizeWritingStone`; instead the checkpoint travels as its stored shape and becomes normalized into `{ id: "draft", text, savedAt }` only during `parseWritingBackup`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L271)

### `parseWritingBackup(text)`

Validation pipeline:

```mermaid
flowchart TD
    Input["UTF-8 JSON string"] --> TryParse["JSON.parse"]
    TryParse --> ParseFail{"Throws?"}
    ParseFail -->|Yes| ThrowInvalid["throw Error('backup-invalid')"]
    ParseFail -->|No| CheckStructure["Validate format, version,<br/>exportedAt, stones, checkpoint,<br/>sources"]
    CheckStructure --> StructureOk{"All rules pass?"}
    StructureOk -->|No| ThrowInvalid
    StructureOk -->|Yes| NormalizeStones["Map stones through normalizeWritingStone"]
    NormalizeStones --> BuildCheckpoint["Convert real checkpoint<br/>or keep null"]
    BuildCheckpoint --> ReturnPreview["Return { stones, checkpoint }"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L272-L295)

Key behavioral notes:

- Invalid JSON throws before any rule check.
- A missing `format` or `version` fails comparison against literal values.
- A non-string `exportedAt` fails immediately, even before date finiteness.
- An unparseable or infinite `Date.parse` value also fails.
- Non-array `stones` or stones failing `isValidStoredStone` fail validation.
- Duplicate `id` values in `stones` fail validation before any merge decision occurs.
- A falsy `checkpoint` bypasses checkpoint validation; a non-null checkpoint must pass `isValidDraftCheckpoint`.
- Missing or non-object `sources` entries and non-string-typed fields fail validation.

The returned preview deliberately omits `format`, `version`, `exportedAt`, and the raw source list. Those envelope fields exist for round-trip safety and auditability, not for restoration decisions.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L272-L295)

### `mergeWritingStones(current, incoming)`

This function is the heart of duplicate-safe imports. Its behavior can be summarized as follows:

| Scenario | Action |
|---|---|
| New stone `id` | Added to additions |
| Existing stone `id` with identical `kind`, `sourceId`, `text`, `createdAt` | Silently skipped |
| Existing stone `id` with any differing field | Throws `backup-stone-conflict` |
| Final additions empty | Returns original `current` unchanged |
| Final additions populated | Returns `[...additions, ...current]` |

Space complexity is `O(n)` for the Map and additions buffer, where `n` is the size of the current stone collection. Time complexity is approximately `O(current + incoming)` for the initial Map construction plus a single incoming loop.

The ordering convention preserves existing stones at the end and appends new stones at the beginning. Import order therefore matters only when the caller cares about insertion position relative to existing items.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L296-L308)

### `readWritingBackup(file)`

This function owns the asynchronous lifecycle of preview loading. Its sequence guarantees important safety properties:

1. Guard against null files and recursive reads.
2. Set `state.backupReading` immediately.
3. Reset `state.writingImport` and clear prior warning and notice state.
4. Render once so the interface shows a loading indicator.
5. Populate `state.writingImport` only after successful parse.
6. Map the exact `backup-invalid` message to `backup.invalid`; everything else becomes `backup.fileReadFailed`.
7. Clear `state.backupReading` even on failure.
8. Re-render and refocus only when the active screen is still `pile`.

A subtle but meaningful detail is that the file input accepts `.json,application/json`, while the structured parser rejects anything that is not structurally valid. So a legitimate-looking JSON file can still end up as `backup.invalid`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L328)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1548-L1553)

### `restoreWritingStones()`

This method implements one atomic restore unit with its own lock scope. Its preconditions reject stale previews and empty stone lists. Inside the persistence write, the callback returns `undefined` implicitly when no additions were found, letting the storage layer keep existing state unchanged.

The `count` assignment captures the difference between the merged result and the original input. Because `merged` is reconstructed from `[...additions, ...current]`, subtraction isolates the number of genuinely new stones. It correctly reports zero when nothing changed and `1` for a single new entry.

Post-success state changes include enabling stone readability, clearing any previous pile warning, marking the preview stones as restored, and recording the correct localized notice. Post-failure state only sets a warning; neither the storage nor previously restored stone state is unwound by an exception outside the stored-item callback.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L330-L360)

### `restoreWritingCheckpoint()`

Checkpoint restoration enforces stricter preservation than stone merging:

| Current draft situation | Imported checkpoint state | Result |
|---|---|---|
| None | Matched exactly | Stored, then applied to `state.draftCheckpoint` and `state.draft` |
| None | Mismatched | `backup-draft-conflict` thrown |
| Present | Matched exactly | Stored checkpoint preserved locally without overwriting the draft |
| Present | Mismatched | `backup-draft-conflict` thrown |

The critical preservation rule is that a differing existing checkpoint is never overwritten. Even when the storage call would accept an identical checkpoint, `state.draft` is left alone whenever a local draft already exists. Local unfinished words therefore win over an older or differently formatted imported checkpoint.

Note that the stored-item callback may succeed while `preservedDraft` remains true. In that branch, storage receives the unchanged checkpoint, but the preview’s checkpoint is not considered applied in terms of updating visual state beyond the success notice.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L362-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L179-L188)

### Backup Envelope and Import Preview Model

```mermaid
erDiagram
    WRITING_BACKUP {
        string format
        int version
        string exportedAt
        array stones
        object_or_null checkpoint
        array sources
    }
    STONE {
        string id
        string kind
        string sourceId
        string text
        string createdAt
    }
    SOURCE_SNAPSHOT {
        string id
        string title
        string author
        string url
    }
    CHECKPOINT_ENVELOPE {
        string id
        string text
        string savedAt
    }
    IMPORT_PREVIEW {
        string fileName
        object backup
        boolean stonesRestored
        boolean checkpointRestored
    }
    WRITING_BACKUP ||--o{ STONE : contains
    WRITING_BACKUP ||--o{ SOURCE_SNAPSHOT : filters landings by stone sourceId
    WRITING_BACKUP ||--o|| CHECKPOINT_ENVELOPE : optional draft
    IMPORT_PREVIEW ||--|| WRITING_BACKUP : wraps after parse
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L259-L295)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L326)

### Control Flow Between Export, Preview, and Restores

```mermaid
flowchart LR
    Pile["My pile exports"] --> PlainText["Plaintext page element<br/>not importable"]
    Pile --> JsonExport["Download writing backup<br/>createWritingBackup()"]
    JsonExport --> FileSystem[".json file"]
    FileSystem --> FileInput["Choose backup"]
    FileInput --> ReadPreview["readWritingBackup"]
    ReadPreview --> Validate["parseWritingBackup"]
    Validate --> Valid{"Structure valid?"}
    Valid -->|No| NoticeInvalid["backup.invalid"]
    Valid -->|Yes| Ready["Two independent restore buttons"]
    Ready --> StoneAction["restoreWritingStones"]
    Ready --> CheckpointAction["restoreWritingCheckpoint"]
    StoneAction --> OutcomeStone["One or more stones restored,<br/>conflict, lock, unreadable, or failure"]
    CheckpointAction --> OutcomeCheckpoint["Checkpoint restorable,<br/>unchanged, draft conflict,<br/>lock, unreadable, or failure"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L890-L909)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1728-L1759)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L390)

## Dependency Analysis

```mermaid
graph LR
    App["app.js module"]
    Validators["isValidStoredStone, isValidDraftCheckpoint"]
    Storage["updateStoredItems, readStoredItems"]
    Landings["landings array"]
    State["state object"]
    Locale["locale.t() keys"]
    Tests["reliability.test.mjs"]

    App --> Validators
    App --> Storage
    App --> Landings
    App --> State
    App --> Locale
    App --> Tests
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1728-L1759)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs)

Coupling characteristics:

- Export and restore functions depend on shared persistence helpers and validation utilities rather than on specific DOM nodes.
- `createWritingBackup` depends on the running landing set, making source snapshots dependent on the current navigation context.
- `restoreWritingStones` and `restoreWritingCheckpoint` both depend on the active `state.screen` and on shared locale keys for user messaging.
- The preview model bridges asynchronous file access with synchronous parse and restore functions.

There is no circular dependency among the four main functions; each stage flows strictly downward from export or selection to parse, then to restore.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L257-L390)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs)

## Performance Considerations

The backup and restore pipeline is dominated by three linear steps:

| Step | Data size | Complexity |
|---|---|---|
| Reading stored stones | `m` stones | `O(m)` |
| Creating backup | `m` stones, `k` unique source IDs | `O(m + k)` |
| Parsing and normalizing | `s` stones | `O(s)` |
| Building merge Map | `c` current stones | `O(c)` |
| Comparing incoming stones | `s` incoming stones | `O(s)` |
| Source snapshot filter | `n` landings | `O(n + m)` |

For typical user piles, these operations remain fast. The most expensive step for large collections would be rebuilding the Map and scanning `landings` per restore attempt. Since restore actions are manually triggered rather than executed on navigation, that cost is acceptable.

Practical guidance:

- Avoid repeatedly triggering preview while `state.backupReading` is true; the function intentionally short-circuits.
- Use Download writing backup when importing the same archive into the same origin multiple times; the preview state resets automatically on file change.
- Prefer restoring stones first, then checkpoint separately, because each restore runs under its own storage transaction and can independently report lock or read failures.
- Do not assume that `stonesRestored` implies checkpoint restoration; each flag belongs to its own operation.

## Troubleshooting Guide

### Invalid JSON

If `parseWritingBackup` fails to parse the file contents, `readWritingBackup` sets `state.writingBackupWarning` to `backup.invalid`. This path covers malformed JSON as well as any structural rule violation described below. Recover by downloading a fresh backup or correcting the corrupted file manually before re-selecting it.

### Unsupported format versions

`parseWritingBackup` compares `format` against the literal `acta-diurna-writing` and `version` against the literal `1`. Any unknown future format or incompatible major version reaches the same `backup-invalid` branch. Older backups remain valid as long as they continue to satisfy rule v1; newer formats will require a parsing update.

### Mixed `own` and `saved` stone kinds

Validation calls `isValidStoredStone` on every stone regardless of `kind`. Therefore a stone is considered valid when its shape satisfies the persistence validator, not when every stone shares a single kind. During restore, `mergeWritingStones` compares `kind`, `sourceId`, `text`, and `createdAt`. A mixed pile restores normally unless a duplicate ID exists with a conflicting combination of those fields.

### Source ID mismatches against `landings`

A stone with a `sourceId` that does not correspond to any current landing entry simply does not generate a `sources` snapshot. Source matching happens through `landings.filter(landing => sourceIds.has(landing.id))`, so unknown references are silently omitted from the structured backup metadata. This is expected behaviour and not a validation error; the stone’s textual content still survives.

### Quota and storage errors

Quota pressure, offline fallback failure, or unavailable persistent storage surfaces through the storage helper contract rather than through custom backup errors. The stone path maps a storage-read failure to `backup.unreadable`, and any other persistence failure to `backup.restoreFailed`. Checkpoint restore uses the same mapping, except for its own explicit draft conflict.

### Disabled script mode

Script-disabled environments are not covered by backup functionality. The application itself renders an explanatory message when JavaScript is unavailable, according to deployment documentation. The backup controls and state mutations require script execution and `localStorage`.

### Recovery procedures

| Situation | Recommended action |
|---|---|
| Plaintext copy appears incomplete or malformed | Copy prose for reference only; do not expect it to restore stones |
| `.json` backup parses as `backup.invalid` | Treat the file as unimportable; create a fresh backup and verify it survives preview |
| `backup.stoneConflict` appears | A duplicate stone ID has differing `kind`, `sourceId`, `text`, or `createdAt`; resolve conflicts before retrying |
| `backup.lock` appears | Acquire the Web Lock later or switch to a browser/tab environment where same-origin locking is available |
| `backup.unreadable` appears | Retry on reload; persistent storage may be temporarily unavailable |
| `backup.draftConflict` appears | The existing checkpoint differs; leave the local draft untouched and decide whether editing removes it |
| Quota exceeded | Reduce pile size or draft content, then retry the affected restore operation |
| Partial restore succeeded | Confirm the remaining button before repeating; only stones or only the checkpoint can be applied from one preview |

Recoverability rule: a valid `.json` backup created by `createWritingBackup` and accepted by `parseWritingBackup` can be restored. The plaintext My pile copy cannot, because it lacks `format`, `version`, `exportedAt`, normalized stone envelopes, a structured checkpoint, and validated source records.

### Operational safeguards summary

- A duplicate backup file read is prevented while `state.backupReading` is true.
- Preview never mutates stones or checkpoint until an explicit restore button is used.
- Identical duplicate stones are skipped rather than duplicated.
- Differing duplicates stop only the affected part.
- A present checkpoint is never replaced by a different imported checkpoint.
- Local drafts remain intact when `preservedDraft` is true.
- Each restore path keeps its own storage transaction and localized status message.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L272-L390)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L309-L390)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L158-L189)

## Conclusion

Acta Diurna deliberately separates two writing copies because they serve fundamentally different needs. The plaintext My pile export is readable and convenient but permanently non-importable. The structured writing backup is loss-recovery-oriented and designed for precise restoration into stones and, optionally, a compatible draft checkpoint.

`createWritingBackup` emits a six-field envelope with exact format and version identities, an ISO timestamp, normalized stones, an optional checkpoint, and filtered source snapshots. `parseWritingBackup` applies strict rules for format, version, date finiteness, stone validity, stone ID uniqueness, checkpoint correctness, and source field typing. Import preview translates structured success into a reusable `state.writingImport` model with distinct restore flags.

Restoration is intentionally split: `restoreWritingStones` merges safely by id, skipping exact duplicates and throwing on semantic overlap, while `restoreWritingCheckpoint` refuses to overwrite a differing existing checkpoint and preserves the local draft whenever possible. Each operation owns its own lock scope and localized outcome, making partial results explicit rather than silently combined.

For users, the safest workflow is to download the versioned JSON backup, preview it, confirm that it restores successfully, and treat the plain-text copy solely as supplementary reading material.