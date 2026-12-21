# Testing & Reliability Checks

**Referenced Files in This Document**
- tests/reliability.test.mjs
- src/scripts/app.js
- src/scripts/domain.js
- src/scripts/locale.js
- src/scripts/weekly-summary.js
- src/index.html
- tools/prepare-static.mjs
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
The `tests/reliability.test.mjs` suite performs Node-only reliability checks for the Acta Diurna application. It executes the app's JavaScript without a build step, isolated inside `node:vm` contexts that share a fake `localStorage`, queue-based lock simulation, minimal DOM elements, and selected global APIs. The suite validates data safety, cross-tab-like behaviour, language switching, draft persistence, writing backup import and restore, booking flows, static-package packaging, and URL-link resolution.

It is intended as a regression and contract surface rather than a full browser emulation: rendering, keyboard focus, and native cross-tab messages still require real browser checks.

Run the suite with:

```bash
node --test tests/reliability.test.mjs
```

The README states that it requires Node.js 24 and no dependency installation.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L1-L209)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L30)

## Project Structure
The test suite sits under `tests/`. It loads the application scripts directly from `src/scripts/`:

| File | Role |
|---|---|
| `tests/reliability.test.mjs` | VM bootstrap, shared storage, event helpers, scenario definitions, static-package assertions. |
| `src/scripts/locale.js` | English and Swedish messages loaded by the bundled tab context. |
| `src/scripts/domain.js` | Training planner domain used by the bundled app entry. |
| `src/scripts/weekly-summary.js` | Weekly summary renderer included without its module export. |
| `src/scripts/app.js` | Main state machine, routes, storage handling, backup logic, render coordination. |
| `src/index.html` | Entry document referenced during static-package validation and noscript fallback inspection. |
| `tools/prepare-static.mjs` | Static package generator exercised by the packaging tests. |

```mermaid
graph TB
    Test["reliability.test.mjs"] --> AppSource["Bundled app source"]
    AppSource --> Locale["locale.js"]
    AppSource --> Domain["domain.js"]
    AppSource --> Weekly["weekly-summary.js"]
    AppSource --> App["app.js"]
    Test --> Static["prepare-static.mjs"]
    Test --> HTML["src/index.html"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L30)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2150-L2240)
- [Static packaging script → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tools/prepare-static.mjs)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L30)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2150-L2240)

## Core Components
The suite is built around several bootstrap helpers. They create and expose an isolated browser-like execution environment and application handle.

| Helper | Responsibility |
|---|---|
| `createBrowser()` | Creates a shared in-memory `localStorage` map, a write log, optional write failure mode, and a promise queue simulating `navigator.locks.request`. |
| `openTab(browser, initialTime)` | Builds `window`, `document`, `Blob`, `URL.createObjectURL`, `crypto.randomUUID`, a synthetic `Date` clock, and evaluates the app sources in `runInNewContext`. Returns a tab plus interaction methods. |
| `storeCheckpoint(browser, text, savedAt)` | Seeds the draft envelope using `acta-diurna.draft.v1`. |
| `storeFireLogs(browser, logs)` | Seeds fire-log storage using `acta-diurna.fire.v1`. |
| `assertUnloadWarning(tab, expected)` | Fakes the `beforeunload` event and checks prevention behavior. |
| `chooseBooking(tab, index)` | Selects a time slot, activity, and confirmation screen for booking flow tests. |

The tab return value exposes:

| Method | Purpose |
|---|---|
| `click(action, dataset)` | Dispatches an app click on a synthetic action element. |
| `submit(text)` | Submits an ordinary note form. |
| `submitFire(text)` | Submits a fire-log form. |
| `input(text)` | Simulates textarea input. |
| `chooseBackup(textOrError, name)` | Feeds a file control, optionally with an asynchronous reader or error. |
| `show(screen)` | Sets the screen and invokes render. |
| `setTime(value)` | Advances the synthetic `Date.now()`. |
| `getAvailableTimeSlots()` | Reads current sample slots through the domain. |
| `fire(name, event)` | Emits a named window event such as `storage` or `beforeunload`. |

```mermaid
flowchart TD
    Create["createBrowser()"] --> SharedStorage["Shared Map localStorage"]
    Create --> LockQueue["Promise queue locks"]
    Open["openTab()"] --> Globals["window / document / Blob / URL / crypto"]
    Open --> Eval["runInNewContext(appSource)"]
    Eval --> Tab["Tab handle + state"]
    Tab --> Methods["click / submit / input / show / fire"]
    StoreCheckpoint["storeCheckpoint()"] --> DraftKey["acta-diurna.draft.v1"]
    StoreFire["storeFireLogs()"] --> FireKey["acta-diurna.fire.v1"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L160)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L160-L200)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L200)

## Architecture Overview
Each scenario obtains one or more tabs from the same `browser`. That gives them the same storage map and lock queue while keeping their own global objects, event listeners, errors, and `state` separate. The app's top-level imports are removed before evaluation, and the domain is wrapped so its exports can be consumed by the app bundle in each isolated context.

```mermaid
sequenceDiagram
    participant Test as "Test Scenario"
    participant Browser as "createBrowser()"
    participant Tab1 as "openTab A"
    participant Tab2 as "openTab B"
    participant Storage as "Shared values Map"
    participant Locks as "Queue-based locks"

    Test->>Browser: Create browser
    Browser-->>Test: Shared storage + locks
    Test->>Tab1: openTab(browser)
    Test->>Tab2: openTab(browser)
    Test->>Tab1: click("keep-landing")
    Tab1->>Locks: request(books or stones key)
    Locks->>Storage: setItem(STONES_KEY)
    Test->>Tab2: click("keep-landing")
    Tab2->>Locks: request(books or stones key)
    Locks->>Storage: setItem(STONES_KEY)
    Locks-->>Tab1: Complete save
    Locks-->>Tab2: Complete save
    Test->>Storage: Read saved items
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L30-L160)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L80-L160)

## Detailed Component Analysis

### Bootstrapped Application Environment
`openTab` constructs a realistic but limited browser surface. It supplies:

- `localStorage` backed by `browser.values`.
- `history.pushState`/`replaceState` as hash updates.
- A `document` with `querySelector`, `activeElement`, and click-driven download tracking.
- Object URLs mapped to a temporary blob map.
- A synthetic `Date` controlled by `tab.setTime`.
- `navigator.locks` driven by a per-key promise queue.
- `console.error` collected into `tab.errors`.

The exported script bundle combines locale, domain, weekly summary, and stripped app code. Each call receives new globals so concurrent tests do not share mutable globals across tabs.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L30-L160)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L20)

### Concurrency, Lock Simulation, and Data Safety
The `locks.request` helper chains calls on a queued promise per key. This mimics exclusive acquisition enough to validate ordering, race avoidance, stale reads, retry paths, and whether operations complete or fail safely.

Scenarios cover:

- Two tabs saving different stones keep both entries.
- Two tabs saving the same excerpt store only one entry.
- A stale deletion does not resurrect another tab's stone.
- Stale tab submission preserves a newer saved stone.
- Concurrent bookings produce either two safe entries or one conflict warning.
- Time validation runs after queued locks obtain their lock.
- An open tab recalculates sample time slots when the synthetic clock advances.
- Storage events refresh collections while preserving drafts.
- A clear event empties both collections and avoids resurrection.
- Malformed storage and lock failures keep state consistent.
- Double submissions deduplicate notes.
- Reset refuses to erase unseen concurrent plans.

```mermaid
flowchart TD
    Start([Concurrent Operation]) --> Request["Request storage lock"]
    Request --> HasLock{"Lock acquired?"}
    HasLock -->|No| Fail["Keep draft or plan<br/>and show warning"]
    HasLock -->|Yes| Read["Read stored items"]
    Read --> ReadOK{"Valid format?"}
    ReadOK -->|No| Fail
    ReadOK -->|Yes| Apply["Apply update"]
    Apply --> Same{"Data changed?"}
    Same -->|No| Finish[Return unchanged]
    Same -->|Yes| Write["setItem under lock"]
    Write --> Release["Release lock queue"]
    Release --> Success([Consistent Result])
    Fail --> End([Safe Failure])
    Success --> End
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L200-L370)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L80-L160)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L200-L370)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L80-L160)

### Excerpt Cycling, Saving, and Shared Piles
The suite verifies:

- Multiple excerpts can be cycled manually and kept independently.
- Saved stones appear across newly opened tabs.
- Importing duplicate source IDs produces a single saved item.
- Unchanged recommendation order survives language changes.

These behaviors rely on `readStoredItems`, `updateStoredItems`, `isValidStoredStone`, deduplication by identity, and render guards that avoid unnecessary redraws.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L200-L260)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L80-L200)

### Literal Multilingual Writing
The suite asserts that original words are preserved verbatim. Input and saved values contain Latin letters, accented characters, CJK characters, emoji, whitespace, and markup-safe strings. Text copy never becomes translated UI output.

A dedicated test submits literal Unicode content and confirms storage stability, draft retention on failure, and escaped rendering.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L560-L620)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L250)

### Checkpoints and Reload
`storeCheckpoint` seeds the draft envelope. The suite exercises:

- Existing checkpoints restored on reload.
- Quirks of empty, whitespace, normalized, and unchanged inputs.
- Beforeunload protection during uncheckpointed edits.
- A newer checkpoint from another tab preventing silent overwrite.
- Queued saves retaining their snapshot even while other tabs modify storage.
- Partial success when stone save succeeds but checkpoint clear fails.
- An ordinary stone without a prior checkpoint leaving draft storage untouched.
- Corrupt or unavailable checkpoints warning beforeunload without repairing storage.
- Checkpoint controls and warnings rendered in both locales.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L160-L200)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1600-L1890)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L200-L320)

### Language Switching
Tests confirm that:

- English is the default and unknown or prototype-key locale values are rejected.
- Swedish restores the interface and localized weekly summary while leaving excerpt words intact.
- Changing language keeps drafts, stored stones, landings, route, and preferences.
- Message keys and interpolation fields are identical between English and Swedish.
- Invalid locale read and preference-save failures leave the previous language active and display appropriate warnings.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L700-L820)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1500-L1580)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L60-L120)

### Backup Export and Separate Restoration
Export creates a JSON payload containing stones, matching source references, export metadata, and the explicitly saved draft checkpoint. It deliberately excludes user preferences, scheduled activities, locale choice, and unfinished draft words.

Scenarios verify:

- Correct filename and MIME type.
- Fresh stone and checkpoint state are read from storage.
- Unreadable storage yields an unreadable error without modifying files.
- Preview stores a temporary import without restoring anything.
- Cancel clears preview and keeps the current draft.
- Invalid formats, malformed dates, duplicate IDs, unknown source references, oversized text, invalid checkpoints, and file read failures do not change storage.
- Stones are added by ID; matching stones and dates stay intact.
- Conflicting identities stop the collection without partial additions.
- Read, lock, and write failures report specific warnings and preserve existing data.
- Conflict detection can run after a lock has been released.
- Checkpoint restoration sets exact text, preserves existing unfinished words, and skips replacement when an older checkpoint conflicts.
- Empty backups make no writes.
- Backup filenames remain escaped text while notices translate correctly.
- Leaving during reading retains the current route.

```mermaid
flowchart TD
    Choose["Choose Backup"] --> Parse{"Valid envelope?"}
    Parse -->|No| ShowInvalid["Set unreadable or invalid warning"]
    Parse -->|Yes| Preview["Show preview and actions"]
    Preview --> Cancel{"Cancel?"}
    Cancel -->|Yes| Clear["Clear import"]
    Cancel -->|No| RestoreStones{"Restore stones?"}
    RestoreStones -->|Yes| ValidateIds["Validate against current stones"]
    ValidateIds --> AddOrConflict["Add unmatched stones<br/>or report conflict"]
    RestoreStones -->|No| RestoreCheckpoint{"Restore checkpoint?"}
    RestoreCheckpoint -->|Yes| KeepDraft{"Existing draft differs?"}
    KeepDraft -->|Yes| Conflict["Report draft conflict"]
    KeepDraft -->|No| SaveDraft["Save exact checkpoint text"]
    RestoreCheckpoint -->|No| Finish(["Leave current state"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1890-L2100)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L300-L420)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1890-L2130)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L300-L420)

### Booking Flow and Back Navigation
The suite uses `chooseBooking` to simulate selecting a time slot, choosing an activity, moving to confirmation, then confirming or cancelling. It also tests:

- Different bookings surviving concurrent save.
- Conflicting bookings producing a warning and returning to the times screen.
- Expired start time rejection.
- Lock queuing delaying time validation until the lock is acquired.
- Sample pool recalculation as time passes.
- Back navigation preserving earlier choices while clearing downstream choices.
- Expired selection correction on re-focus.
- Independent tab bookings keeping valid selections visible.
- Unchanged refreshed surfaces not redrawing unnecessarily.
- Invalid, duplicate, future-duplicate, or otherwise invalid booked slots remaining untouched.
- Reset returning available slots when the plan did not change.
- Removal cancellation during navigation or history back.
- Removed-booking visibility limited to Planning.
- Removal conflict detection when the target changes or another tab deletes it.
- Storage-clear cancellation that removes pending removal without resurrecting plans.
- Blocked reads, unavailable locks, and write failures leaving pending confirmation and allowing retries.
- Language switching during review translating headings and labels while keeping selections.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L260-L460)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L900-L1229)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L120-L300)

### Source and Path Link Responses
The static-package assertion verifies:

- The prepared directory contains the app modules, styles, assets, and root HTML.
- HTML is an exact copy of the original markup.
- Every `href` and `src` exists in the packaged tree.
- References resolve under a project subpath rather than the site root.
- Source and archive links remain reachable; the suite relies on this property when validating packaged URL behavior.
- The README lists five source/path link responses returning HTTP 200 as part of the accepted baseline check.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2150-L2240)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L60-L110)

### Coverage Gaps and Horizontal-Overflow Matrix
The README documents coverage gaps that should be verified in real browsers:

| Missing automation | Reason |
|---|---|
| Rendering verification | Layout depends on CSS, fonts, images, and layout engines. |
| Keyboard focus verification | No real caret, focus trap, or tab order emulation. |
| Native cross-tab events | Real tabs must be observed for `storage` propagation and synchronization timing. |

Horizontal overflow is covered conceptually by a baseline check noted in the README: 42 embedded viewport checks at 320, 375, and 1280 pixels in both English and Swedish, including populated piles. The automated suite focuses on storage and interaction contracts; visual overflow must still be confirmed by browser assertions or manual checks.

The sandboxed frame baseline checks that a fresh page with script execution disabled displays explanatory information rather than an empty application screen. This is described as a manual or browser-frame check because the Node VM alone cannot represent native extension sandboxing.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L90-L150)

## Dependency Analysis
The test layer depends on these application and tooling modules:

```mermaid
graph LR
    Test["tests/reliability.test.mjs"] --> Local["node:test and node:fs"]
    Test --> VM["node:vm"]
    Test --> Child["node:child_process"]
    Test --> Locale["src/scripts/locale.js"]
    Test --> Domain["src/scripts/domain.js"]
    Test --> Weekly["src/scripts/weekly-summary.js"]
    Test --> App["src/scripts/app.js"]
    Test --> Static["tools/prepare-static.mjs"]
    Test --> Index["src/index.html"]
    App --> Domain
    App --> Locale
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L30)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2150-L2240)

The test maintains low coupling to implementation details by calling logical actions through tab methods, asserting storage contents, screen state, warnings, and rendered text where needed. It avoids importing production ESM exports directly except through `readFileSync`, which reduces version drift between the running and tested script bundle.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L30)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2150-L2240)

## Performance Considerations
- Tests create many small VM contexts. This is deliberate isolation rather than optimization.
- The lock queue serializes access per storage key, making concurrent scenarios deterministic.
- Heavy HTML parsing is not performed; visible text is derived from lightweight string transformations over `innerHTML`.
- Dynamic properties override `innerHTML` to count redraws without executing full DOM reconstruction.
- The static-package check spawns a child process once and validates file trees with synchronous filesystem calls.
- Avoid adding large fixed fixtures. Use fixture factories such as `writingStone`, `writingBackup`, and `storeStones` to keep scenario initialization fast and readable.

## Troubleshooting Guide

| Symptom | Likely cause | What to check |
|---|---|---|
| Test reports missing dependencies | Incorrect Node.js version | Run the test with Node.js 24 as required. |
| VM evaluation throws about missing domain or elements | Imported source still contains exports or required nodes were not faked | Keep the app source stripping rules and ensure `root`, `status`, and `HTMLElement` exist. |
| Save silently duplicates or overrides another tab | Lock queue behavior changed | Verify `lock.request` queues by key and that `readStoredItems` runs inside the callback. |
| `beforeunload` does not warn or warns incorrectly | Draft comparison or lock-wait state changed | Compare saved text, `savedAt`, `saving` flag, and `draft` value alongside storage availability. |
| Backup restores nothing | Invalid envelope, checksum mismatch, or read error | Inspect the imported error path and assertion that writes remained zero. |
| Bookings accept expired slots | Time check now runs before lock acquisition | Confirm time is validated inside the exclusive lock callback. |
| Static test fails on unexpected file list | New assets or styles not copied | Regenerate expected paths from the actual directory tree. |
| Route references break under subpath | Packaging normalizes asset paths | Re-run the subpath base test after changing assets or entry HTML. |

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L200-L565)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1600-L2240)

## Conclusion
The reliability suite provides a strong contract for data safety, concurrency, draft recovery, multilingual consistency, backup integrity, booking correctness, and static packaging. Its VM bootstrap and shared fake storage make it possible to detect regressions early without installing dependencies or launching a browser.

Before considering the suite complete for deployment, continue adding browser-checked coverage for:

- Visual rendering and responsive behavior.
- Keyboard focus and accessibility interactions.
- Native cross-tab synchronization.
- Horizontal overflow across viewports in both locales.
- A true sandboxed frame with script disabled.

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L90-L150)

## Appendices

### Scenario Group Summary
- Excerpt cycling, saving, and duplicated imports.
- Literal multilingual writing preservation.
- Checkpoint lifecycle and reload behavior.
- Language switching and message parity.
- Shared saved writing with independent unfinished edits.
- Text and JSON payload downloads.
- Separate backup preview and restoration.
- Invalid or conflicting import files.
- Booking creation, time validity, conflict, reset, and Back behavior.
- Removal cancellation and confirmation resilience.
- Root and project-subpath static loading.
- Five source and path link responses returning 200.

### Adding a New Scenario: Short Guide

1. Decide whether the test needs a fresh `browser` or shares storage with another tab.
2. Use `createBrowser()` unless the existing fixture is intentionally reused.
3. Call `openTab(browser, customTime?)` for every tab you need.
4. Seed existing data with `storeCheckpoint`, `storeFireLogs`, or `storeStones`.
5. Drive behavior with `click`, `submit`, `submitFire`, `input`, `chooseBackup`, `show`, and `fire`.
6. If the operation waits for storage, advance the clock with `setTime` if needed.
7. Read results through `saved(browser, KEY)`, `tab.state`, `tab.status.textContent`, `tab.root.innerHTML`, and `browser.writes`.
8. For failures, add temporary `browser.failWrites = true`, inject malformed storage, or replace `navigator.locks`.
9. When testing written output, use `assert.match` on `innerHtml` and the visible-text helper instead of copying markup.
10. Add translation checks with `tab.messages[locale][key]` and `visibleText(tab.root.innerHTML)` when UI text appears.
11. If locking delays completion, capture the hold promise, release it, and `await Promise.all([hold, result])`.
12. For static changes, regenerate and compare the expected file array from the produced directory.

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L20-L200)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L200-L565)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1600-L2240)