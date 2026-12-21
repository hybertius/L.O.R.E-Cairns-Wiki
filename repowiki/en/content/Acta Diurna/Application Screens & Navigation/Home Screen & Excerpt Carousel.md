# Home Screen & Excerpt Carousel

**Referenced Files in This Document**
- src/scripts/app.js
- src/styles/screens.css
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
This document explains the `renderHomeScreen` implementation behind the `home` screen identifier. The home screen presents a small Cairns excerpt carousel, offers a way to keep an excerpt into the user's private pile, and shows a planning hint for today's day. It is one of several main screens driven by the shared router and render pipeline.

The home screen is deliberately simple: it owns no storage of its own, only reads `state.landingIndex`, `state.stones`, `state.plans`, `state.screen` and related flags, and writes HTML into `#app`. Accessibility, ARIA markup, focus discipline and HTML sanitization are handled explicitly inside this function rather than delegated to a framework.

## Project Structure
The home screen lives entirely in the single-page application script and the shared stylesheet layer:

- Application entry point and DOM root container (`<main id="app" class="screen-shell">`) live in `src/index.html`.
- All screen renderers, including `renderHomeScreen`, live in `src/scripts/app.js`.
- Layout grid rules for `.day-content` and `.day-introduction` sit in `src/styles/screens.css`.
- Shared base styling (e.g., quiet/solid/text action button shapes) sits in `src/styles/components.css`.
- Copy strings used by the home screen come from `src/scripts/locale.js`.

```mermaid
graph TB
  subgraph "Markup"
    Index["index.html<br/>#app shell"]
  end
  subgraph "Logic"
    App["app.js<br/>renderHomeScreen, state handlers"]
    Domain["domain.js<br/>localDateKey, comparePlans"]
    Locale["locale.js<br/>en and sv copy"]
  end
  subgraph "Styles"
    Screens["screens.css<br/>.day-content grid"]
  end
  Index --> App
  App --> Domain
  App --> Locale
  App --> Screens
```

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1-L6)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L120-L160)

## Core Components
The following pieces cooperate to render the home screen.

| Piece | Location | Responsibility |
| --- | --- | --- |
| `landings` array | `src/scripts/app.js` | Three excerpt entries carrying `id`, `text`, `title`, `author`, `url` |
| `state.landingIndex` | `src/scripts/app.js` | Cursor index selecting which excerpt is currently visible |
| `renderHomeScreen()` | `src/scripts/app.js` | Builds the whole `.day-screen` fragment, sets `appRoot.dataset.screen = "home"` |
| `getUpcomingPlan()` | `src/scripts/app.js` | Returns the next qualifying plan or `null` |
| `formatPlanDate()` | `src/scripts/app.js` | Formats the chosen plan date into a human label |
| `renderStonesWarning()` | `src/scripts/app.js` | Emits the stones storage warning with `role="alert"` |
| `renderDraftWarning()` | `src/scripts/app.js` | Emits the draft storage warning with `role="alert"` |
| `escapeHtml()` | `src/scripts/app.js` | Sanitizes every interpolated value before insertion |
| `.day-content` grid | `src/styles/screens.css` | Two-column layout at wide viewports, collapsing to one column |
| Responsive breakpoints | `src/styles/screens.css` | 850px, 540px and 359px adjustments |

The home screen itself does not own stone persistence. Determining whether an excerpt has already been kept uses a direct scan over `state.stones` comparing each stone's `sourceId` against the current landing's `id`.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L9-L33)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L893-L894)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L124-L128)

## Architecture Overview
The home screen participates in a small but central loop: routing decides the target screen, the corresponding renderer injects fresh markup into `#app`, and a global event dispatcher routes clicks back into handler branches.

```mermaid
sequenceDiagram
  participant Router as "navigate()"
  participant Render as "render()"
  participant Home as "renderHomeScreen()"
  participant Header as "renderHeader()"
  participant Plans as "getUpcomingPlan()"
  participant Store as "localStorage"

  Router->>Render: set state.screen to "home"
  Render->>Home: call renderHomeScreen()
  Home->>Store: read landings, stones, plans (already in state)
  Home->>Plans: resolve upcoming plan
  Plans-->>Home: plan or null
  Home->>Header: build header with #screen-title brand button
  Header-->>Home: markup string
  Home->>Home: escape all values via escapeHtml()
  Home->>Render: appRoot.innerHTML = result
  Render->>Render: appRoot.dataset.screen = "home"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L773-L784)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)

## Detailed Component Analysis

### Excerpt carousel driven by `state.landingIndex`
`renderHomeScreen` opens by looking up `landings[state.landingIndex]`. The `landings` constant defines exactly three entries, each holding `id`, `text`, `title`, `author` and `url`. Clicking **Find another** advances the index with modular arithmetic `(state.landingIndex + 1) % landings.length` and re-renders. This guarantees cycling back to the first excerpt after the third.

The modulo boundary is important: because it uses `landings.length` directly, the index can never run out of bounds even without a guard inside the click handler.

```mermaid
flowchart TD
  Start(["Click text-action<br/>data-action=next-landing"]) --> Advance["state.landingIndex = (index + 1) % landings.length"]
  Advance --> Render["render() rebuilds #app"]
  Render --> Status["announce notice.another via statusRegion"]
  Status --> Focus["focusTarget('[data-action=next-landing]')"]
  Focus --> End(["Carousel refreshed"])
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1258-L1265)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L9-L33)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L953)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1258-L1265)

### Keep-gating through `stones.some(...)`
The keep button starts in one of two states:

- **Kept-disabled state**: when `state.stones.some(stone => stone.sourceId === landing.id)` returns true, the button is marked `disabled` and its label switches to `home.kept` ("In your pile").
- **Save state**: otherwise the button is enabled and reads `home.keep` ("Keep in my pile").

If reading the stones collection has failed (`!stonesReadable`), the button is disabled regardless of retention — saving is always blocked when storage is unavailable. The actual save operation builds a new item with `id: crypto.randomUUID()`, `kind: "saved"`, `sourceId: landing.id`, the excerpt `text`, and an ISO creation timestamp, prepending it to the existing items.

After a successful save, focus moves to `[data-action="next-landing"]`; on failure, focus moves to the disabled keep button so the same control remains reachable.

```mermaid
flowchart TD
  Click(["Click quiet-action<br/>data-action=keep-landing"]) --> Enabled{"Button disabled?"}
  Enabled -->|"Yes"| Ignore["Event ignored by dispatch"]
  Enabled -->|"No"| Lookup["Find current landing"]
  Lookup --> Save["saveStones(items => append if not kept)"]
  Save --> Result{"kept true?"}
  Result -->|"Yes"| ReRender["render(), announce notice.kept"]
  ReRender --> FocusNext["focusTarget('[data-action=next-landing]')"]
  Result -->|"No"| ReRenderFail["render(), announce state.stonesWarning"]
  ReRenderFail --> FocusSelf["focusTarget('[data-action="keep-landing"]')"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1266-L1273)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L975)

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L953)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L975)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1266-L1273)

### Planning hint in `day-aside`
`getUpcomingPlan()` filters `state.plans` through `domain.isUpcomingPlan(plan)` and sorts ascending with `domain.comparePlans`, returning the first element or `null`. When present, `renderHomeScreen` formats it through `formatPlanDate(upcoming)` and renders the plan title plus its formatted date and time. If nothing qualifies, the card falls back to `home.planningHint`, which tells the user that planning lives in the planner path.

`formatPlanDate` resolves the plan date with `{ weekday: "long", day: "numeric", month: "long", year: "numeric" }` through the domain helper and joins it with the 24-hour clock output produced by `formatTime` (or the no-time label when the plan has no time). The entire block lives inside a `<time>` element whose `datetime` is `domain.localDateKey(today)`, keeping machine-readable dates alongside the human label.

A second button, `data-action="navigate"` with `data-screen="planner"`, launches the general planner flow referenced across this repository. When no upcoming plan exists, that same entry point is exactly where the hint directs the user, making the home row a neutral launch pad for the planner rather than only a reminder about it. Because `renderHomeScreen` sets `appRoot.dataset.screen = "home"` after rendering, the marker remains consistent between the two modes.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L893-L894)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L954-L987)

### DOM elements written by `renderHomeScreen`
Every node produced by this function maps to a concrete class or attribute:

| Element | Class / Attribute | Purpose |
| --- | --- | --- |
| Outer section | `class="day-screen"`, `aria-labelledby="home-heading"` | Logical page region bound to the heading below |
| Introduction block | `class="day-introduction"` | Pairs copy with the portrait image grid cell |
| Date line | `<time datetime="${domain.localDateKey(today)}">` | Machine-readable date for assistive technology |
| Heading landmark | `id="home-heading" tabindex="-1"` | Programmatic anchor; `tabindex="-1"` keeps natural tab order intact |
| Intro paragraph | `class="intro-copy"` | First lines of the introductory copy, split with `<br class="desktop-break">` |
| Write shortcut | `data-action="navigate" data-screen="write"` | Switches to the writing screen, choosing resume or write label based on draft content |
| Portrait figure | `class="day-landscape"` | Contains `<img src="../assets/2.png">` and a `<figcaption>` |
| Card article | `class="landing-card"`, `aria-labelledby="landing-heading"` | Self-contained card for the excerpt |
| Section label | `class="section-label"` | Grouping for `#landing-heading` plus the "From Cairns" span |
| Excerpt headline | `id="landing-heading"` | Headline referenced by the card's `aria-labelledby` |
| Quotation | `<blockquote lang="en">` | English source excerpt with literal whitespace preserved |
| Attribution | `class="stone-credit"` | Author, attributed link with `target="_blank" rel="noopener noreferrer" lang="en"`, and the excerpt wordmark |
| Actions row | `class="landing-actions"` | Wraps both buttons |
| Keep button | `class="quiet-action"`, `data-action="keep-landing"` | Retains the excerpt; gated by `kept` and `!stonesReadable` |
| Next button | `class="text-action"`, `data-action="next-landing"` | Cycles to the next excerpt |
| Prototype note | `class="prototype-note"` | States these excerpts are local and not a live connection |
| Stones warning | `role="alert"` paragraph from `renderStonesWarning()` | Non-visual alert shown when storage read fails |
| Draft warning | `role="alert"` paragraph from `renderDraftWarning()` | Non-visual alert shown when the draft checkpoint cannot be read |
| Aside region | `class="day-aside"`, `aria-label` from `home.otherPaths` | Secondary information column |
| Planned-day block | `class="day-plan"` | Today's activity or the planning hint |
| Pile invitation | `class="pile-invitation"` | Invitation to view the private pile |

Two inline warnings are produced conditionally. `renderStonesWarning()` returns empty markup unless `state.stonesWarning` is set, in which case it emits a `<p class="storage-warning" role="alert">` wrapping the translated message. `renderDraftWarning()` follows the identical shape for `state.draftWarning`. Both use `escapeHtml` on the translated text before interpolation.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L957-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L124-L128)

### `appRoot.dataset.screen = "home"` marker
At the very end of `renderHomeScreen`, immediately after the template literal and before closing, the function assigns `appRoot.dataset.screen = "home"`. This marker lets any downstream logic — stylesheets observing `[data-screen="home"]` or future observers — distinguish the current route without relying solely on the active navigation highlight.

It is set unconditionally here because the function only executes once per render while the screen is home; there is no branch inside the renderer that would make this stale.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L997)

### `#screen-title` h1 containing the brand navigation button
The head of the home screen comes from `renderHeader()`, whose output is concatenated at the start of the home template. The header produces an `<h1 id="screen-title">` whose sole child is a `<button class="brand" type="button" data-action="navigate" data-screen="home">`. Its `aria-label` is taken from `t("app.homeLabel")`, and its visible content is the cairn mark plus the brand text "Acta Diurna" and the localized tagline.

Because `renderHeader` is called first, `#screen-title` exists before any other content lands in `#app`, satisfying the `aria-labelledby="screen-title"` established by the static body markup.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L899-L914)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L958)

### HTML sanitization through `escapeHtml`
`escapeHtml(value)` coerces its argument to a string and replaces `&`, `<`, `>`, `"` and `'` with `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;` respectively. Every interpolated value from the home screen passes through it before concatenation into the template literal, covering:

- translated UI strings such as titles, intro copy, button labels and notes
- the excerpt `text`, author name and title
- the external source URL (so a maliciously encoded URL cannot terminate the `href` attribute)
- formatting results such as the weekday label

The URL itself is passed through `escapeHtml` twice — once for `href` attribute context and once for link text context — ensuring both contexts stay safe even if the destination embeds angle quotes.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L124-L128)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L962-L978)

### Why `paths-layout` is deliberately absent here
`paths-layout` is defined only for the paths screen, where it lays out a landscape image beside an article list using `grid-template-columns: .85fr 1.4fr`. The home screen instead uses `.day-content` with `1.6fr 1fr` and `.day-introduction` with `1.3fr 1fr`. Mixing `paths-layout` into the home screen would give the home two landscape columns with different ratios, duplicating grid infrastructure under a screen-specific purpose and making responsive edits harder to reason about. Keeping the classes separate means the paths screen can evolve independently without affecting the excerpt carousel.

**Related Trails**

*(Section Sources)*

- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L120-L160)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L225-L227)

### Focus discipline
Focus behaviour is consistent between success and failure paths:

- After navigating to the next excerpt, focus targets `[data-action="next-landing"]` so the carousel control stays reachable.
- After a successful keep, focus also targets `[data-action="next-landing"]` because the keep button may now show the "kept" label and should remain navigable.
- After a failed keep — most commonly when stones storage is unreadable — focus targets `[data-action="keep-landing"]` itself, letting the user inspect the disabled state.

The dispatch helper guards early when the clicked element is not a button or when the button is already disabled, which prevents keyboard users from accidentally re-entering failed-save branches through repeated activation of a stale control.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1256-L1258)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1258-L1273)

### ARIA attributes in detail
| Attribute | Target | Reason |
| --- | --- | --- |
| `aria-labelledby="home-heading"` | `.day-screen` section | Binds the page region to the visible headline |
| `id="home-heading"` `tabindex="-1"` | H2 | Establishes the labelled heading without stealing focus |
| `aria-labelledby="landing-heading"` | `.landing-card` article | Labels the excerpt card so screen readers do not announce only the surrounding paragraph |
| `id="landing-heading"` `tabindex="-1"` | H3 inside the card | Anchor for the card's labelled-by relationship |
| `role="alert"` | Stone-warning paragraphs | Prompts immediate screen reader announcement of storage failures |
| `role="alert"` | Draft-warning paragraphs | Same guarantee for draft-storage problems |
| `lang="en"` | `<blockquote>` and the attribution `<a>` | Declares the excerpt and its title are English, independent of the interface locale |
| `aria-hidden="true"` | Decorative arrow and refresh glyphs | Hides purely visual decorations from the accessibility tree |
| `aria-current="page"` | Active navigation button | Emitted by `renderHeader` for the current screen |
| `aria-label` | Brand button and aside region | Supplies names where visible text is insufficient |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L962-L990)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L899-L914)

### Responsive behaviour of `.day-content` and the landscape image
Responsive rules cascade through three breakpoints:

- At normal width, `.day-content` is `grid-template-columns: 1.6fr 1fr` with a 36px gap, placing the excerpt card first and the `day-aside` second. The introduction row sits above them at `1.3fr 1fr`.
- At `max-width: 850px`, `.day-content` becomes a single-column grid with a 28px gap, and `day-aside` moves to a two-column grid beneath it. The introduction gap shrinks, the heading scales down, and the landscape image height drops to 250px.
- At `max-width: 540px`, the introduction collapses to a narrow right-aligned portrait at `1fr 118px`, the figcaption hides, and the desktop-only break is hidden. The card padding tightens and the quote grows slightly, while the aside stacks to one column.
- At `max-width: 359px`, the portrait narrows further to `1fr 90px`, the heading scales to 36px, the image shrinks to 175px tall and the card padding reduces to 20px.

Alongside the grid collapse, `.day-landscape img` establishes `height: 300px` normally and shrinks through 250px, 195px and 175px. In all cases the figure's width is constrained by `width: min(100%, 300px)`, so the portrait never overflows narrow viewports while still respecting the 300px natural upper bound at wider widths. The `min()` combination is what makes the image both fully fluid and bounded, answering the requirement that the card shrinks to `min(100%, 300px)` for the landscape image.

The README confirms baseline testing coverage at 320px, 375px and 1280px across both locales, including populated piles, which validates the intent behind the 359px rule's conservative spacing choices.

**Related Trails**

*(Section Sources)*

- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L120-L160)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L252-L315)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L120-L145)

### Cross-link to the planning flow
The side article's navigation button carries `data-action="navigate" data-screen="planner"`, which routes through the shared `navigate` machinery into the planner screen family. The planning hint rendered through `getUpcomingPlan` points directly at the same path. Because the router rejects unknown screen identifiers and throws, the planner path cannot hang the home screen even if a future addition forgets to register the screen.

With the general planner extension added in this version, the home row's sample activity path shifts from presenting the training planner alone to presenting the general planner as the primary destination while the original training planner remains accessible through the Older Builds archive. Keeping either plan path separate means the landing visit itself stays response-free: encountering the excerpt, keeping it privately, or simply moving on is still a complete visit.

For a full walkthrough of the planning flow — slot selection, activity matching, saved-activities management and booking confirmation — follow the cross-reference to the `planning-flow` documentation alongside `planning-flow` references elsewhere in this repository.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L36)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L773-L784)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L986)
- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L10-L28)

## Dependency Analysis
The home screen depends on a narrow surface of the application module and on a few CSS selectors.

```mermaid
graph LR
  Sub["renderHomeScreen()"] --> Landings["landings array"]
  Sub --> State["state object"]
  Sub --> Escape["escapeHtml()"]
  Sub --> T["translate()"]
  Sub --> Up["getUpcomingPlan()"]
  Up --> Domain["domain.isUpcomingPlan, domain.comparePlans"]
  Sub --> Warning["renderStonesWarning() / renderDraftWarning()"]
  Sub --> Header["renderHeader()"]
  Sub --> Footer["renderFooter()"]
  Header --> Nav["top-navigation + #screen-title"]
  Sub --> Grid[".day-content and .day-aside selectors"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L124-L128)

There are no circular dependencies around `renderHomeScreen`: it calls pure helpers and reads flat state properties, never touching the event system or the storage writer directly except through the `saveStones` closure invoked later by the click handler. The closest coupling is `renderHeader()`, which is injected verbatim into the template and therefore must preserve `#screen-title` for the home screen's ARIA contract to hold.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L899-L914)

## Performance Considerations
- Reading `landings[state.landingIndex]` is O(1) and `stones.some(...)` is O(n_stones) against the private pile. Pile sizes expected in this prototype are small enough that scanning on every keep and every navigate is acceptable.
- The entire `#app` subtree is replaced on every navigation, so the cost is proportional to the number of nodes rendered. Because `renderHomeScreen` writes a fixed-size fragment with no inner loops, the cost stays low even on narrow viewports.
- `navigator.locks.request` is not used by the keep branch itself; the lock wrapper applies to higher-level storage mutations. The home screen's own reads remain synchronous and non-blocking.
- `escapeHtml` short-circuits on `String(value)` and avoids regex recompilation since the pattern is created at module load.
- `getUpcomingPlan()` performs one filter and one sort over the plan list; at sample sizes expected here this is negligible compared to the DOM write cost of re-rendering the home screen.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common symptoms and their likely causes inside the home screen:

| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| Keep button always disabled | Storage unreadable or excerpt already saved | `renderHomeScreen` disabled expression and `stones.some` check |
| Announcements of a warning appear unexpectedly | Read error during initialisation | `loadStones()`, `loadDraftCheckpoint()` and `startupStonesWarning` / `startupDraftWarning` |
| No plan listed despite having activities | `getUpcomingPlan()` found no future activity | `domain.isUpcomingPlan` and sort comparator |
| Excerpts never advance | Click ignored because the element was disabled or not a button | Dispatch guard checking `instanceof HTMLButtonElement` and `disabled` |
| Warning appears but nothing announces | Missing `role="alert"` on the paragraph | `renderStonesWarning()` and `renderDraftWarning()` |
| External link not opening safely | Missing `rel="noopener noreferrer"` | Attribution `<a>` markup |
| Layout looks broken below 400px | Custom CSS overriding `.day-content` grid columns | `screens.css` breakpoint blocks |
| Brand button does not return home | `data-screen="home"` missing or routed out of `mainScreens` | `renderHeader()` and `navigate` validation |
| Planning hint always shown | All plans fail `isUpcomingPlan` or none exist | `getUpcomingPlan()` and `domain.isUpcomingPlan` |
| Planner link opens wrong screen | `data-screen` value not registered in the switch statement | `render()` screen switch and `mainScreens` array |

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L842-L844)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L773-L784)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1256-L1258)

## Conclusion
`renderHomeScreen` is a compact, dependency-light renderer: it owns no state mutation of its own, selects an excerpt through modular indexing, gates persistence on a single O(n) check, and produces fully accessible markup guarded by `escapeHtml`. The `day-content` grid, the `#screen-title` landmark and the two warning roles form a coherent contract that pairs the excerpt card with a planning hint and a private-pile invitation. Stylesheet breakpoints provide fluid shrinkage down to roughly 320px–359px without introducing horizontal overflow, and the `paths-layout` class is correctly reserved for the paths screen. For navigation beyond the home screen, consult the planning flow alongside this document's cross-reference to `planning-flow`.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Copy keys used by the home screen
| Key | Context |
| --- | --- |
| `home.titleFirst` / `home.titleLast` | `#home-heading` text split across `<br>` |
| `home.introFirst` / `home.introLast` | `intro-copy` text split across `<br class="desktop-break">` |
| `home.imageAlt` / `home.imageCaption` | Alt text and figure caption |
| `home.landing` / `home.from` | Section label heading and attribution label |
| `home.excerpt` | Wordmark after the cited title |
| `home.keep` / `home.kept` | Kept button text before and after saving |
| `home.another` | Next-excerpt button text |
| `home.selectionNote` | Local-only disclaimer |
| `home.otherPaths` | Aside `aria-label` |
| `home.yourDay` / `home.dayIsYours` | Planned-day eyebrow and default heading |
| `home.planningHint` | Fallback message when nothing is booked |
| `home.toPlanning` | Planner link button text |
| `home.pileTitle` / `home.pileHint` / `home.visitPile` | Pile invitation heading, body and link text |
| `notice.another`, `notice.kept`, `notice.draftKept`, `notice.timeSelected`, `notice.booked` | Screen-reader announcements emitted by handlers |
| `action.write` / `action.resumeDraft` | Write-screen shortcut label |
| `nav.home` / `nav.pile` / `nav.planner` / `nav.paths` / `nav.fire` | Navigation labels built by `renderHeader` |
| `back.home` | Return-from-pile link label |

**Related Trails**

*(Section Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L26-L51)
- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L319-L339)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1258-L1273)

### Element checklist for verification
When reviewing the rendered home screen, confirm that each of the following is present in the generated DOM subtree rooted at `.day-screen`:

1. One `.day-introduction` block pairing `#home-heading` with `../assets/2.png`.
2. Exactly one `.landing-card` article containing `#landing-heading`, an English `<blockquote>`, the attributed link and the `landing-actions` row.
3. A `.quiet-action` button with `data-action="keep-landing"`, either enabled with `home.keep` or disabled with `home.kept`.
4. A `.text-action` button with `data-action="next-landing"`.
5. A `.prototype-note` explaining the local selection.
6. Conditional `role="alert"` paragraphs from the two warning functions.
7. A `.day-aside` region with a `day-plan` article and a `pile-invitation` article.
8. An `#app[data-screen="home"]` attribute on the root container.

**Related Trails**

*(Section Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L951-L997)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L997)