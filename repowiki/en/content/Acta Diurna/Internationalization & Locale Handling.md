# Internationalization & Locale Handling

**Referenced Files in This Document**
- src/scripts/locale.js
- src/scripts/app.js
- src/scripts/weekly-summary.js
- src/scripts/domain.js
- tests/reliability.test.mjs
- README.md
- docs/Milestones.md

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
This document describes Acta Diurna's internationalisation system — a deliberately minimal implementation that keeps all user-facing strings in two language catalogues and drives rendering through a single `translate(locale, key, values)` helper. It explains how English (`en`, displayed as `English` with date locale `en-GB`) and Swedish (`sv`, displayed as `Svenska` with date locale `sv-SE`) are declared, what is translated versus what stays fixed in English (landing titles, error messages, internal labels, source excerpts, authors and source links), how the runtime language switch path works end-to-end, and which persisted state survives a language change. It also documents parity testing, the display conventions for headings, ISO timestamps, 24-hour times and Monday-starting weeks, and the catalogue of message keys grouped by feature area.

The project uses no localisation library or build step; every string lives in `src/scripts/locale.js` and is resolved at runtime from `window.localStorage` under the key `acta-diurna.locale.v1`. The planning screen that consumed earlier training-plan data now delegates its domain model to `src/scripts/domain.js`, whose `plannerDomain.startOfWeek(new Date())` call produces the Monday week start used across presentation — including the weekly summary's weekday labels and time slots. This does not affect which strings are localised; it only governs presentational date calculation.

## Project Structure
The internationalisation surface spans four files:

- `src/scripts/locale.js` declares the `locales` catalogue, the full `messages.en` / `messages.sv` catalogue and the `translate` helper.
- `src/scripts/app.js` imports `locales` and `translate`, owns the current locale in `state.locale`, renders the `<select id="interface-language">` control, reads and writes the saved preference, and re-renders on change.
- `src/scripts/weekly-summary.js` accepts the heading and guidance text passed down as already-localised strings, so it never performs translation itself.
- `tests/reliability.test.mjs` asserts that both catalogues contain identical keys and interpolation fields, and exercises the full persistence and multi-tab behaviour.

```mermaid
graph TB
  subgraph "Runtime"
    APP["app.js<br/>state, render, route, storage"]
    LOCALE["locale.js<br/>catalogue + translate()"]
    WEEKLY["weekly-summary.js<br/>renderWeeklySummary()"]
    DOMAIN["domain.js<br/>plannerDomain.startOfWeek(date)"]
  end
  STORAGE["localStorage v1<br/>acta-diurna.locale.v1"]
  TESTS["reliability.test.mjs<br/>parity + behaviour"]
  DOCS["README.md / Milestones.md<br/>rules & future plans"]

  APP --> LOCALE
  APP --> WEEKLY
  APP --> DOMAIN
  APP --> STORAGE
  TESTS --> APP
  TESTS --> LOCALE
  DOCS --> LOCALE
  DOCS --> APP
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L9)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L511)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L10)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L90)
- [Milestones → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Milestones.md#L1-L45)

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L511)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L9)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)

## Core Components
Three runtime building blocks drive everything:

| Component | Responsibility | Key export / location |
|---|---|---|
| `locales` catalogue | Declares supported locales with their display name and native date locale | `locale.js` (lines 1–3) |
| `messages.en` / `messages.sv` catalogue | Source-of-truth translatable strings per locale | `locale.js` (lines 4–511) |
| `translate(locale, key, values)` | Looks up `messages[locale][key]` and interpolates `{name}` placeholders | `locale.js` (line 509) |

App-level helpers that depend on them:

| Helper | Purpose | Location |
|---|---|---|
| `t(key, values)` | Locale-bound wrapper around `translate(state.locale, key, values)` | `app.js` (line 178) |
| `loadLocale()` | Reads `acta-diurna.locale.v1`; returns `en` when unreadable or unknown | `app.js` (line 166) |
| `changeLocale(locale)` | Validates request, saves, re-renders, announces, focuses the language control | `app.js` (line 181) |
| `formatDate(date, options)` | Uses `new Intl.DateTimeFormat(locales[state.locale].dateLocale, options)` so headings follow the locale while raw stored dates remain ISO | `app.js` (line 878) |

The `translate` function itself performs no fallback lookup: if a key is missing for the active locale, the lookup throws. That contract is why the parity test validates that both catalogues expose exactly the same keys and interpolation field names.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L3)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L509-L511)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L194)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L878-L890)

## Architecture Overview
The internationalisation flow is intentionally small. The interface always starts with the locale currently recorded in `state.locale`, initialised by reading the persisted preference. On every render, the header builds the language picker from `locales`, and the weekly summary receives its heading as an already-localised string rather than generating one internally.

```mermaid
sequenceDiagram
  participant User as "User"
  participant DOM as "#interface-language select"
  participant APP as "app.js changeLocale()"
  participant STORE as "localStorage acta-diurna.locale.v1"
  participant RENDER as "render()"
  participant STATUS as "#app-status"

  User->>DOM: Select a locale
  DOM-->>APP: changeLocale(value)
  APP->>APP: reject if saving or key not in locales
  APP->>STORE: setItem(locale)
  STORE-->>APP: ok or throw
  APP->>RENDER: render() with updated state.locale
  APP->>STATUS: announce locale.changed or locale.saveWarning
  APP->>DOM: focus #interface-language
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L194)

## Detailed Component Analysis

### Locale catalogue declaration
The `locales` catalogue maps a locale code to a human-readable name and to the `Intl.DateTimeFormat` locale used exclusively for date and time presentation. Only `en` and `sv` are present today. Both entries include the `dateLocale` value needed by `formatDate`, and the `name` value rendered into each `<option>` element inside the interface-language picker. Unknown codes such as `zh-CN`, `toString` or `__proto__` are rejected by `Object.prototype.hasOwnProperty.call(locales, saved)` during load.

```mermaid
flowchart TD
  Start(["changeLocale(locale)"]) --> Saving{"state.saving?"}
  Saving -->|Yes| Abort(["Reject: still saving"])
  Saving -->|No| Known{"locale known<br/>in locales?"}
  Known -->|No| Abort
  Known -->|Yes| Set["state.locale = locale"]
  Set --> TrySave["localStorage.setItem(acta-diurna.locale.v1, locale)"]
  TrySave --> SaveOK{"Save succeeded?"}
  SaveOK -->|Yes| ClearWarn["state.localeWarning = null"]
  SaveOK -->|No| SetWarn["state.localeWarning = 'locale.saveWarning'"]
  ClearWarn --> Render["render()"]
  SetWarn --> Render
  Render --> Announce["#app-status.textContent = t(...)"]
  Announce --> Focus["focus('#interface-language')"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L181-L194)

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L3)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L181-L194)

### The `translate` helper and its usage pattern
`translate(locale, key, values)` reads `messages[locale][key]` and substitutes any `{word}` placeholder using the corresponding entry from `values`. Every UI string in the app goes through either `t(key)` (no interpolation) or `t(key, values)` (interpolation). A notable example is `write.checkpointStatus`, which passes a formatted `date` value produced by `formatDate`. Message strings use `locale.label`, `locale.changed`, `locale.readWarning` and `locale.saveWarning` to drive the language control label and status announcements.

Usage patterns found across `app.js`:
- Navigation and back links: `nav.home`, `nav.pile`, `nav.planner`, `nav.paths`, `back.*`.
- Pile and writing screens: `pile.*`, `write.*`, `action.*`, `notice.*`.
- Planning, activities and bookings: `planner.*`, `bookings.*`, `activity.*`, `group.*`, `energy.*`, `location.*`, `equipment.*`.
- Weekly and time views: `week.*`, `times.*`.
- Backup, fire and paths: `backup.*`, `fire.*`, `paths.*`.
- Status feedback: `notice.*`, `warning.*`.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L509-L511)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L178-L194)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L878-L890)

### Fixed English strings versus translatable keys
A clear convention separates content that is always shown in English from content intended for translation:

- **Always English (not keyed):** landing tile texts (`title`, `text`), author names and author links attached to each landing entry, and general JavaScript-level error messages.
- **Translatable:** all user-facing labels, headings, help text, confirmation prompts, notices and warnings — every key in `messages.en` and `messages.sv`.

Additionally, the control never translates source excerpts, authors or source URLs belonging to the landing collection. When exporting a pile entry whose kind is not `"own"`, the exporter emits `home.from` followed by the original `source.author` and `source.title` verbatim, so the user's selected language does not alter external attributions. Likewise, exported stone timestamps are written as plain `stone.createdAt` ISO strings rather than being reformatted.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L9-L40)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1040-L1050)

### Runtime persistence and recovery rules
Persistence and recovery behaviour is central to the UX of this project. The following rules apply and are validated by the reliability tests:

| Rule | Behaviour | Where defined |
|---|---|---|
| Preferred locale survives reload | `loadLocale()` restores `state.locale` from `acta-diurna.locale.v1` on startup | `app.js` line 166 |
| Unknown or untrusted saved locale falls back to English | `hasOwnProperty` check gates the read; malformed values are ignored | `app.js` line 166 |
| Unreadable store falls back to English | `try/catch` around `getItem` logs, sets `locale.readWarning` and returns `en` | `app.js` lines 166–176 |
| Failed preference save keeps the chosen language for the visit | `setItem` exception sets `locale.saveWarning`; the language change still proceeds | `app.js` lines 181–194 |
| Other tabs keep their own language | No broadcast mechanism exists; only reloading changes a tab's locale | `README.md` lines 80–90 |
| Route survives a language change | `changeLocale` does not touch `state.screen`; `readRoute` re-runs on next navigation event | `app.js` lines 181–194 |
| Valid booking choices survive a language change | Bookings live under `training-planner.scheduled-activities.v1`, separate from the locale key | `app.js` line 5 |
| Draft survives a language change | Drafts live under `acta-diurna.draft.v1` and are untouched by locale switching | `app.js` line 8 |
| Stored collections survive a language change | Stones live under `acta-diurna.stones.v1` and are untouched by locale switching | `app.js` line 6 |

The reliability tests cover these scenarios explicitly: default-and-unknown-code handling, Swedish restoration, failed-save warning state, multi-tab independence, screen-wide bilingual render checks and backup exclusion of the locale key.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L9)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L194)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L546-L570)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L90)

### Display conventions
Display formatting follows a strict separation between *presentational* formatting and *storage* formats:

- Export headings follow the locale because the title comes from `export.title`.
- ISO timestamps remain ISO when they appear in exported data (`stone.createdAt` / `log.createdAt`), because those are written via `new Date().toISOString()` and surfaced directly.
- Times stay 24-hour through the explicit `hourCycle: "h23"` option passed to `formatDate`.
- Weeks start on Monday because `domain.startOfWeek(new Date())` produces the week start before iterating seven days forward.
- Dates are presented using `Intl.DateTimeFormat` with `locales[state.locale].dateLocale`, so English routes through `en-GB` and Swedish through `sv-SE`.

The planner's weekly view derives its day boundaries from the same `plannerDomain.startOfWeek(new Date())` helper imported in `app.js`, while the weekend label and the hourly slot labels are localised separately through `week.*` keys. This keeps presentational calendar layout under locale control without touching the raw planning records.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L878-L890)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L892-L960)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L928)

### Parity test and Simplified Chinese roadmap
Two aspects of locale completeness are enforced programmatically:

1. **Key parity:** `tests/reliability.test.mjs` asserts `Object.keys(messages.en).sort()` equals `Object.keys(messages.sv).sort()`, so adding a new translatable string requires updating both catalogues. Note that this comparison operates over the complete key set rather than against a fixed list of key prefixes; prefix-based expectations belong to the broader render coverage logic exercised in the same file at line 192, which scans rendered output for remaining untranslated segments.
2. **Interpolation-field parity:** the same test iterates every key, splits each message on `\{\w+\}`, and asserts both locales declare identical placeholder names. This prevents translators or maintainers from accidentally changing placeholder vocabulary.

Because `translate` throws when a key is absent from the active locale, the gap that escapes the equality assertion is a key absent from **both** catalogues. That drift becomes a crash at a drifted stone instead of a silent mismatch, so keeping the two objects perfectly aligned remains a hard requirement alongside the broader render assertions.

Beyond these guarantees, the README states that Simplified Chinese remains a future pass and is not yet an available locale. Adding it therefore requires a third catalogue entry in `locales`, a matching block of `messages.zh` keys, and a corresponding update wherever locales are enumerated. Milestone notes in `docs/Milestones.md` confirm that English and Swedish are the implemented localisations and that Simplified Chinese remains a later locale.

```mermaid
flowchart TD
  Change["Add a translatable string"] --> En["Add key to messages.en"]
  Change --> Sv["Add key to messages.sv"]
  En --> Fields["Ensure {field} names match"]
  Sv --> Fields
  Fields --> RunTests["Run reliability tests"]
  RunTests --> Pass{"Keys & fields equal?"}
  Pass -->|No| Fix["Fix mismatched key or placeholder"]
  Pass -->|Yes| Done["Ready"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L546-L553)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L4-L508)

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L546-L553)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L90)
- [Milestones → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Milestones.md#L38-L45)

## Dependency Analysis
`app.js` depends on `locale.js` for the locale catalogue, the translation function and the current locale. `weekly-summary.js` depends only on its caller passing valid summary and guidance objects; it never touches the locale catalogue. `domain.js` supplies the shared planner domain model (including `startOfWeek`) that governs the presentational week boundary, but it participates in internationalisation only indirectly through how its results are fed into the formatted date output.

```mermaid
graph LR
  LOCALE["locale.js"] --> APP["app.js"]
  DOMAIN["domain.js"] -.-> APP
  APP --> WEEKLY["weekly-summary.js"]
  TESTS["reliability.test.mjs"] --> APP
  TESTS --> LOCALE
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L9)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L509-L511)
- [weekly-summary.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/weekly-summary.js#L1-L35)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1-L10)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L9)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L509-L511)

## Performance Considerations
The internationalisation layer has negligible overhead. Catalogues are single objects held in module scope; `translate` performs one dictionary lookup plus a regular expression substitution per call, with no network, no parsing and no lazy evaluation. The `formatDate` helper calls `Intl.DateTimeFormat` with a newly constructed locale-specific formatter per invocation, which is acceptable at render time but could be cached if a future refactor increases formatting frequency. Because the catalogue is fully synchronous and contains no dynamic behaviour, server-side rendering and offline-first bundling remain straightforward without a bundler or plugin.

## Troubleshooting Guide
Common locale-related symptoms and their meanings:

| Symptom | Likely cause | Where to look |
|---|---|---|
| Interface shows English despite a different preference being saved | Stored value is not a known locale key, or `getItem` threw (e.g. private mode blocked) | `app.js` `loadLocale()` |
| Warning says the preference could not be saved | `setItem` threw (storage quota or policy), but the language still changed for the visit | `app.js` `changeLocale()` |
| Some strings show a raw key like `activity.details` | The key is missing from the active locale's catalogue; add it to both `messages.en` and `messages.sv` | `locale.js` `translate()` |
| Placeholder text appears verbatim (for example `{count}`) | The `values` object supplied to `translate` omitted the matching key | `locale.js` `translate()` |
| A non-English language was reset after reload | Saved value fell through the safety checks and `en` was selected instead | `app.js` `loadLocale()` |
| Two tabs disagree about the language | Each tab reads only its own `localStorage`; there is no cross-tab broadcast | `README.md` |

To reproduce problems, run the reliability tests from the repository root using Node 24, as done by the project's workflow. The tests construct a browser-like context with its own `localStorage` map and `navigator.locks` queue, then assert failure-state transitions including `locale.readWarning` and `locale.saveWarning`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L194)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L509-L511)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L546-L570)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L90)

## Conclusion
Acta Diurna's internationalisation is built around three simple ideas: a small catalogue of named locales, a single dictionary-backed translation function, and a persistent preference that survives reload unless it is unreadable. Keeping every visible string in `messages.en` and `messages.sv` makes the system auditable — a single parity test guarantees that adding or editing a string cannot drift out of sync between languages. The display conventions ensure that what humans see (headings, weekdays, 24-hour clocks, Monday-starting weeks) adapts cleanly, while what is persisted (ISO timestamps, source excerpts, authors, source links and personal words) never changes. The documented constraints on future work — especially the planned addition of Simplified Chinese — provide a clear extension path without requiring any architectural shift.

## Appendices

### Appendix A — Full catalogue of message keys grouped by feature area
Every key below must exist in both `messages.en` and `messages.sv`, with identical `{placeholder}` names. Group prefixes match the logical screen or concern that consumes the string.

**Application shell**
- `app.title`, `app.description`, `app.homeLabel`, `app.tagline`, `app.navigation`, `app.footer`

**Language control**
- `locale.label`, `locale.changed`, `locale.readWarning`, `locale.saveWarning`

**Navigation and back buttons**
- `nav.home`, `nav.pile`, `nav.planner`, `nav.paths`, `nav.fire`
- `back.pile`, `back.home`

**Actions**
- `action.write`, `action.continue`, `action.remove`, `action.export`, `action.resumeDraft`

**Home / landing**
- `home.titleFirst`, `home.titleLast`, `home.introFirst`, `home.introLast`
- `home.imageAlt`, `home.imageCaption`, `home.landing`, `home.from`, `home.excerpt`
- `home.keep`, `home.kept`, `home.another`, `home.selectionNote`
- `home.otherPaths`, `home.yourDay`, `home.dayIsYours`, `home.planningHint`
- `home.toPlanning`, `home.pileTitle`, `home.pileHint`, `home.visitPile`

**Pile**
- `pile.private`, `pile.title`, `pile.intro`, `pile.ownWords`, `pile.privateNote`
- `pile.removeLabel`, `pile.removeQuestion`, `pile.removePrompt`, `pile.keep`, `pile.confirmRemove`
- `pile.emptyTitle`, `pile.emptyFirst`, `pile.emptyLast`, `pile.storageNote`

**Writing**
- `write.eyebrow`, `write.title`, `write.intro`, `write.label`, `write.placeholder`, `write.help`, `write.save`
- `write.checkpoint`, `write.checkpointKept`, `write.checkpointHelp`, `write.checkpointStatus`

**Draft notice and warnings**
- `notice.draftKept`
- `warning.draftRead`, `warning.draftSave`, `warning.draftLock`, `warning.draftChanged`, `warning.draftClear`

**Backup and restore**
- `backup.title`, `backup.scope`, `backup.download`, `backup.choose`
- `backup.reading`, `backup.preview`, `backup.file`, `backup.contents`, `backup.contentsOne`
- `backup.hasCheckpoint`, `backup.noCheckpoint`, `backup.planContents`, `backup.onePlan`
- `backup.writingOnly`, `backup.rule`
- `backup.restoreStones`, `backup.stonesDone`, `backup.restoreDraft`, `backup.draftDone`
- `backup.restorePlans`, `backup.plansDone`, `backup.cancel`, `backup.downloaded`
- `backup.invalid`, `backup.fileReadFailed`, `backup.unreadable`, `backup.lock`
- `backup.restoreFailed`, `backup.stoneConflict`, `backup.draftConflict`, `backup.planConflict`
- `backup.oneStoneRestored`, `backup.stonesRestored`, `backup.checkpointRestored`, `backup.checkpointRestoredWithDraft`
- `backup.onePlanRestored`, `backup.plansRestored`

**Paths / ways in**
- `paths.eyebrow`, `paths.titleFirst`, `paths.titleLast`, `paths.intro`, `paths.imageAlt`
- `paths.archiveEyebrow`, `paths.archiveText`, `paths.archiveLink`
- `paths.guideEyebrow`, `paths.guideTitle`, `paths.guideText`, `paths.guideLink`
- `paths.galleryEyebrow`, `paths.galleryTitle`, `paths.galleryText`, `paths.galleryLink`
- `paths.mountainEyebrow`, `paths.mountainTitle`, `paths.mountainText`, `paths.mountainNote`, `paths.toPile`

**Fire**
- `fire.eyebrow`, `fire.title`, `fire.tagline`, `fire.intro`, `fire.welcome`
- `fire.suggestionEyebrow`, `fire.suggestion1`, `fire.suggestion2`, `fire.suggestion3`
- `fire.label`, `fire.placeholder`, `fire.help`, `fire.save`
- `fire.logsHeading`, `fire.emptyTitle`, `fire.emptyBody`
- `fire.clear`, `fire.clearQuestion`, `fire.clearPrompt`, `fire.keepLog`, `fire.confirmClear`
- `fire.storageNote`, `fire.windowNote`

**Fire notices and warnings**
- `warning.fireRead`, `warning.fireSave`, `warning.fireLock`
- `notice.fireLeft`, `notice.fireCleared`

**Planner and plans**
- `planner.empty`, `planner.emptyHint`, `planner.eyebrow`, `planner.title`, `planner.intro`
- `planner.sampleNote`, `planner.upcoming`, `planner.showTimes`
- `plan.add`, `plan.title`, `plan.placeholder`, `plan.date`, `plan.time`, `plan.notes`, `plan.noTime`, `plan.help`, `plan.save`
- `plan.migrating`, `plan.retryMigration`
- `plans.heading`, `plans.upcoming`, `plans.earlier`, `plans.earlierNote`, `plans.empty`, `plans.unavailable`
- `plans.removeLabel`, `plans.removePrompt`, `plans.keep`, `plans.confirmRemove`
- `notice.planSaved`, `notice.planRemoved`, `notice.planAlreadyRemoved`
- `warning.planRead`, `warning.planSave`, `warning.planLock`, `warning.slotUnavailable`, `warning.planChanged`, `warning.planInvalid`, `warning.planMigration`

**Bookings and saved activities**
- `bookings.heading`, `bookings.upcoming`, `bookings.earlier`, `bookings.earlierNote`
- `bookings.empty`, `bookings.unavailable`
- `bookings.removeLabel`, `bookings.removePrompt`, `bookings.keep`, `bookings.confirmRemove`
- `activity.keep`, `activity.kept`, `activity.use`, `activity.useLabel`, `activity.removeLabel`, `activity.removePrompt`, `activity.keepSaved`, `activity.confirmRemove`, `activity.replacePrompt`, `activity.keepWords`, `activity.confirmUse`
- `activities.title`, `activities.help`, `activities.empty`, `activities.unavailable`
- `notice.activityKept`, `notice.activityAlreadyKept`, `notice.activityUsed`, `notice.activityRemoved`, `notice.activityAlreadyRemoved`
- `warning.activitiesRead`, `warning.activitiesSave`, `warning.activitiesLock`, `warning.activityChanged`, `warning.activityInvalid`
- `backup.activityContents`, `backup.oneActivity`, `backup.noActivities`, `backup.restoreActivities`, `backup.activitiesDone`, `backup.activityConflict`, `backup.oneActivityRestored`, `backup.activitiesRestored`
- `notice.bookingRemoved`, `notice.bookingAlreadyRemoved`
- `warning.bookingChanged`

**Week and time views**
- `week.heading`, `week.planned`, `week.dayLabel`
- `week.Open Horizon`, `week.Light Activity`, `week.Steady Activity`, `week.High Activity`, `week.Full Week`
- `week.one`, `week.many`
- `times.title`, `times.emptyTitle`, `times.hint`, `times.slotLabel`, `times.full`, `times.reset`, `times.resetPrompt`

**Activity metadata, context, energy and matches**
- `activity.title`, `activity.hint`, `activity.minutes`, `activity.details`, `activity.shortDetails`
- `activity.suggested`, `activity.why`, `activity.suggestedLabel`
- `context.label`, `context.energyQuestion`, `context.optional`, `context.preferences`, `context.preferencesHint`
- `context.location`, `context.noPreference`, `context.equipment`, `context.equipmentHint`, `context.note`
- `match.match`, `match.mismatch`, `match.unknown`, `match.time`, `match.energy`, `match.location`, `match.equipment`
- `match.timeDetail`, `match.energyMatch`, `match.energyMismatch`, `match.energyNeither`, `match.energyNotChosen`, `match.energyNotLabelled`
- `match.locationMatch`, `match.locationMismatch`, `match.locationNeither`, `match.locationNotChosen`, `match.locationNotLabelled`
- `match.equipmentMatch`, `match.equipmentNone`, `match.equipmentMissing`, `match.equipmentUnknown`

**Groups, energy levels, locations and equipment**
- `group.outdoors`, `group.low`
- `activity.cycle.name`, `activity.cycle.description`, `activity.cycle.equipmentReason`
- `activity.walk.name`, `activity.walk.description`
- `activity.cross-trainer.name`, `activity.cross-trainer.description`, `activity.cross-trainer.equipmentReason`
- `activity.bodyweight.name`, `activity.bodyweight.description`
- `energy.low`, `energy.normal`, `energy.high`
- `location.indoors`, `location.outdoors`
- `equipment.bike`, `equipment.cross-trainer`, `equipment.machine`, `equipment.none`, `equipment.notNeeded`

**Review, status notifications and exports**
- `review.title`, `review.note`, `review.save`
- `notice.energy`, `notice.preferencesFailed`, `notice.preferencesSaved`, `notice.another`, `notice.kept`, `notice.removed`, `notice.exported`
- `notice.timeSelected`, `notice.chooseActivity`, `notice.activitySelected`, `notice.review`, `notice.booked`, `notice.reset`, `notice.written`
- `export.title`, `export.ownWords`, `export.saved`

**Global stones, plans and preferences warnings**
- `warning.stonesRead`, `warning.stonesLock`, `warning.stonesSave`, `warning.stonesRefresh`
- `warning.planRead`, `warning.planSave`, `warning.planLock`, `warning.slotUnavailable`, `warning.planChanged`
- `warning.preferencesRead`, `warning.preferencesSave`

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L4-L508)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L546-L553)

### Appendix B — Summary of validation tests covering locale behaviour
| Test | What it verifies | File reference |
|---|---|---|
| Matching message keys and interpolation fields | `messages.en` and `messages.sv` expose identical keys and identical `{placeholder}` names | `reliability.test.mjs` lines 546–553 |
| Default and unknown-saved locales | `null`, `zh-CN`, `toString`, `__proto__`, `not-a-locale` all resolve to `en` | `reliability.test.mjs` lines 492–503 |
| Swedish restoration | Saved `sv` sets `document.documentElement.lang`, restores weekly summary and interface | `reliability.test.mjs` lines 505–524 |
| Persistence and independent tabs | `changeLocale` writes only `acta-diurna.locale.v1`; another tab retains `en` | `reliability.test.mjs` lines 526–640 |
| Full bilingual render coverage | Every screen renders under both locales with no `undefined`, raw keys or mixed-language output | `reliability.test.mjs` lines 580–597 |
| Recommendation tie order | Order stays stable across locales | `reliability.test.mjs` lines 598–624 |
| Booking removal prompts | Labels, visibility fragments and visible activity name adapt per locale | `reliability.test.mjs` lines 1064–1095 |
| Checkpoint controls and notices | Both locales show correct labels, notices and no untranslated text | `reliability.test.mjs` lines 1843–1924 |
| Static build includes both locales | HTML contains a `lang="sv"` noscript fragment | `reliability.test.mjs` lines 2203–2219 |

**Related Trails**

*(Section Sources)*

- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L492-L570)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1064-L1095)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L1843-L1924)
- [Reliability suite → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/tests/reliability.test.mjs#L2203-L2219)

### Appendix C — Rules at a glance
- The catalogue in `src/scripts/locale.js` is the source-of-truth for every translatable string currently shipped.
- The `translate(locale, key, values)` helper is the only translation entry point; it performs no fallback.
- Landing titles, lander `text`, author names and source links stay in English — they are never routed through `t`.
- Personal words, stored collections, drafts, routes and valid booking choices survive a language change.
- A saved preferred locale survives reload unless unreadable; a failed preference save leaves the chosen language active for the visit with a warning.
- Other tabs retain their own language until changed or reloaded.
- Export headings follow the locale; stored ISO timestamps remain ISO; times stay 24-hour; weeks start Monday.
- Every added or edited string must be mirrored in both catalogues so the parity test continues to pass.
- A key absent from **both** catalogues bypasses the equality assertion and fails loudly at a drifted stone instead of producing a silent mismatch.
- Simplified Chinese is planned future work and is not yet available.
- The older sample-slot booking flow described in archived assignment guides no longer applies; planning delegates to the domain model provided by `src/scripts/domain.js`.

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L1-L511)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L166-L194)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L878-L890)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L90)
- [Milestones → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/Milestones.md#L1-L45)