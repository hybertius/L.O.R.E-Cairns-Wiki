# Styles, Tokens & Responsive Layout

**Referenced Files in This Document**
- src/index.html
- src/styles/tokens.css
- src/styles/base.css
- src/styles/components.css
- src/styles/screens.css
- src/scripts/app.js
- src/scripts/locale.js
- tests/reliability.test.mjs
- README.md
- docs/screen-contracts.md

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

The Acta Diurna prototype renders a single-page application from one HTML document — `src/index.html` — that loads four stylesheet layers in strict dependency order: tokens first, then base, then components, then screen-specific composition. Because CSS cascade order matters, the file ordering is part of the contract: later sheets may reference the variables declared earlier without conflict.

This page documents how those four layers relate to each other, what each is responsible for, and how they combine to produce a responsive layout that has been verified not to overflow horizontally at small viewports. It also explains the accessibility surface exposed through the markup — language attribute handling, live regions and busy state — and the recommended way to extend the theme through tokens rather than ad hoc overrides.

A note on scope: this documentation focuses exclusively on the presentation layer. Behavioural contracts for the individual screens (home / *Dagen*, planner / *Planera*, available times, choose activity, confirm activity) are maintained in `docs/screen-contracts.md`, and the runtime storage behaviour that drives saving states lives in `src/scripts/app.js`. The style rules documented here describe how the corresponding elements look, how they respond to viewport changes and how they communicate state to assistive technology.

## Project Structure

The stylesheets are placed alongside their script counterparts under `src/`. The HTML entry declares exactly four stylesheet links, in descending precedence, followed by the module entry point. There is no build step that merges or reorders them; the loader ordering is the source of truth for specificity resolution.

```mermaid
graph TB
    Index["index.html<br/>HTML shell"]
    T["styles/tokens.css<br/>Design variables"]
    B["styles/base.css<br/>Reset, global rules, layout base"]
    C["styles/components.css<br/>Reusable building blocks"]
    S["styles/screens.css<br/>Screen composition & breakpoints"]
    App["scripts/app.js<br/>Runtime state & rendering"]

    Index --> T
    Index --> B
    Index --> C
    Index --> S
    App --> Index
    T --> C
    T --> S
    C --> S
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L16)
- [tokens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/tokens.css#L1-L47)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L1-L609)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L1-L315)

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L27)

## Core Components

The four stylesheets form a layered system where each sheet assumes the previous one has already run. The following table summarises responsibilities so that a reader can quickly decide which file to inspect when a visual detail is unclear.

| Layer | File | Responsibility | What it does NOT do |
| --- | --- | --- | --- |
| Tokens | `tokens.css` | Declares the complete design vocabulary as CSS custom properties on `:root` | No element selectors, no layout rules |
| Base | `base.css` | Global reset, root layout, semantic defaults for `html`, `body`, links, buttons, focus and hidden images | No component classes beyond `button`/`input`/`select`/`textarea` defaults |
| Components | `components.css` | Reusable building blocks: calendar, weekly summary, cards, time slots, activity options, form controls, primary actions, confirmation headings, storage warnings and empty states | Does not define screen-level structure or viewport breakpoints |
| Screens | `screens.css` | Screen containers (`planner-screen`, `time-screen`, `activity-screen`, `confirmation-screen`), header, navigation, reading/writing/plans layouts, media queries | Does not declare tokens and does not override component logic |

### Tokens — the single source of truth

`tokens.css` contains nothing but a `:root` block. Every colour, spacing unit, border radius and screen dimension used anywhere else is pulled from there. The variable families are grouped into four sections: colour, spacing, shape and layout.

The palette is deliberately forest-and-paper. Page background, canvas, surface and selected surface all sit in a warm off-white family derived from natural fibres, while text and borders are drawn from muted greens. Selections use a green tint rather than the browser default blue, which keeps the whole interface inside one tonal family instead of mixing a neutral palette with a high-saturation UI accent. Primary box and primary action are two distinct dark greens chosen to remain distinguishable from one another under different lighting conditions, and an accent-warm tone exists for supplementary emphasis without introducing a third colour family. Error is a desaturated reddish-brown rather than a pure red, because a full-spectrum red competes with selection colours on some displays and would push contrast ratios below reliable thresholds against the paper tones.

Spacing is a linear scale from 4px up to 32px in 4px increments. Spacing tokens are preferred over magic constants everywhere except where a pixel value is deliberately structural, such as the 7% left/right offsets used by the week-calendar legend line. Shape uses three radii sized to intent: control-radius for interactive surfaces, card-radius for tile-like containers and panel-radius for larger panels.

Layout tokens express the narrow-screen authoring assumption: 600px maximum content width, 720px height, 8px inline padding. These are referenced by components but overridden by screen rules at wider breakpoints, which is the intended direction of flow — narrow-first defaults with deliberate widening above the breakpoints.

The `font-family` declaration sets `system-ui, sans-serif` as the fallback stack, while a separate `--font-reading` variable carries `Georgia, "Times New Roman", serif` for body-scale prose. This split lets prose stay legible on long reads while keeping labels, captions and buttons on the platform default font, avoiding the heavy weight of a serif at headline sizes.

**Related Trails**

*(Section Sources)*

- [tokens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/tokens.css#L1-L47)

### Base — reset, layout foundation and semantic defaults

`base.css` begins with a universal `box-sizing: border-box`, then pins `min-width: 0` on both `html` and `body` so that long unbreakable content cannot force horizontal overflow. It establishes the flex column centering strategy for the body, pulls in the page background colour and reading colour from tokens, and sets a 16px base font size with a 1.6 line-height tuned for mixed-language copy.

Semantic element styling covers only what cannot be safely inherited:

- `button`, `input`, `select` and `textarea` inherit the body font, so component classes only need to set size and weighting.
- Buttons inherit button text colour so the `color` token can be reused as an ink colour.
- Disabled buttons receive `cursor: not-allowed` and 0.55 opacity to communicate non-interactivity.
- Links take the primary-action colour, apply a 4px underline offset and a 1px thickness so underlines do not clash with descenders.
- A `-webkit-tap-highlight-color: transparent` rule is applied to tap targets across browsers.
- A `:focus-visible` rule draws a 3px selection-colour outline with a 4px offset; this is the sole keyboard-focus indicator in the app.
- `[hidden]` is forced off-screen visually.
- Images clamp to 100% width.
- `.visually-hidden` implements the standard visually-hidden pattern using clip-path and clipping rectangle, so content is available to assistive technology without occupying layout space.

Note that the screen status region (`#app-status`) is present in the markup and given `role="status"`, `aria-live="polite"` and `aria-atomic="true"`, but it has no explicit dimensions in `base.css` — its dimensions are defined by whichever screen inserts content into it. That is deliberate: the live region must not affect layout, and relying on native `role=status` semantics means no additional sizing is required for screen-reader compatibility.

**Related Trails**

*(Section Sources)*

- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L24-L25)

### Components — reusable building blocks

`components.css` is the largest stylesheet and holds everything that describes discrete UI shapes rather than whole pages. Its class names follow a consistent block–element convention (`screen-title-pill`, `upcoming-card`, `time-slot-card`, `activity-option-card`, `selection-indicator`, `primary-action`, `storage-warning`, `empty-state`, `confirmation-screen__heading`).

Representative groups include:

- **Calendar and weekly summary** — a fixed-height calendar grid with a dashed guide line, per-day cells containing a marker whose active state is a rotated organic-shape pill with an inset highlight, plus a separate weekly summary tile showing counts and guidance text.
- **Cards** — `upcoming-card`, `confirmed-activity`, `time-slot-card` and `activity-option-card` share baseline surface, border, radius and spacing; differentiation comes from inner content layout, icon sizing and whether the card participates in a list. Cards whose cards have an associated icon reserve a fixed 38px icon slot, while activity-option icons are a tighter 32px square.
- **Selection state** — selection is expressed through both an `aria-pressed="true"` attribute on the owning card and an `.is-selected` modifier on the `selection-indicator`, which swaps the embedded image for a rotated CSS checkmark built from a zero-width border element. The active selection fill uses the selection-active colour and the selection border uses the primary-action colour, giving colour-independent confirmation for users who cannot rely on tint alone.
- **Form controls** — fieldset/legend pairs carry readable headings; choice chips wrap inputs in pill-shaped buttons; selects get minimum height, tokenised border radius and canvas background; focus outlines match the site-wide focus ring. Help and note copies use the text-muted colour and a compact 11px type scale.
- **Primary action** — a full-width button capped at the screen width token, 48px minimum height, rounded corners, primary-action background and on-primary text. Non-disabled hover switches to the darker primary-box colour, and the disabled variant drops to a bordered, surface-muted appearance with muted text.
- **Confirmation overlays** — heading, note and matching-factor grids that together make up the booking confirmation surface.

### Screens — composition and breakpoints

`screens.css` owns the macro layout. It defines `.app` as a centered column capped at 1120px with generous side padding at desktop widths, the shared `.screen-header` with brand mark, navigation and locale picker, and every top-level screen container (`reading-screen`, `writing-screen`, `planner-screen`, `time-screen`, `activity-screen`, `confirmation-screen`, `paths-layout`).

The shared header builds on the same tokens as every other surface: the brand link uses `--font-reading`, the locale picker select uses `--colour-border-default` and `--colour-canvas`, and the top navigation is a bare flex row whose gap is set by token-style shorthand values elsewhere in the file. The top navigation itself declares `display: flex; gap: 8px` at the top level, giving the five nav buttons a comfortable spaced row above the narrow viewport threshold, with each individual button sized to 44px minimum height and 10px/13px padding. Active state is shown through `aria-current="page"`, toggling a `--colour-surface-muted` background and `--colour-text` ink with increased weight.

Breakpoints are progressive, narrowing from the desktop default down through three media queries:

- At 850px, header items wrap and centre, day introduction and content columns collapse toward a single column, the aside becomes a two-column grid, landscape images shrink and navigation centres via `justify-content: center`.
- At 540px, headerspacing tightens, brand and headline scales drop, the day-aside collapses to a single column, landscape figures hide their figcaption and become shorter images, the privacy note stacks vertically, path layouts stack, textarea padding reduces and activity-match factor rows reflow into two columns with the detail spanning the full row. Crucially at this breakpoint, `.top-navigation` acquires `width: 100%; flex-wrap: wrap; justify-content: center; gap: 6px 4px`, allowing the five navigation buttons to distribute themselves across two centered rows instead of overflowing beneath about 540px. Each navigation button also shrinks its inline padding to 12px while retaining its 14px font size, keeping tappable hit areas well above the mobile minimum even when wrapped.
- At 359px, inline padding shrinks further, headline and landscape heights tighten and navigation button padding narrows again to 10px inline.

There is no breakpoint above 1120px for the `.app` container, which caps at 1120px via the direct `width` property. This means the large-screen contract is a fixed-width column rather than fluidly expanding, consistent with a hand-held planning aid that should feel focused even on wide displays.

**Related Trails**

*(Section Sources)*

- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L1-L120)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L230-L298)

## Architecture Overview

The loading order of the four stylesheet layers determines which declarations win when conflicts arise. Each later layer inherits everything declared in earlier ones, so tokens must come first, base second, components third and screens last. The HTML loader enforces this explicitly, and the CSS itself contains no import statements — the ordering is entirely structural.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant HTML as "index.html"
    participant Tokens as "tokens.css"
    participant Base as "base.css"
    participant Components as "components.css"
    participant Screens as "screens.css"
    participant Script as "app.js"

    Browser->>HTML: Load document
    HTML->>Tokens: Link stylesheet 1
    HTML->>Base: Link stylesheet 2
    HTML->>Components: Link stylesheet 3
    HTML->>Screens: Link stylesheet 4
    HTML->>Script: Load module
    Script->>Script: Read stored locale & initial state
    Script->>Screens: Set documentElement.lang
    Note over Script,Screens: Saving paths temporarily set inert<br/>and aria-busy on #app
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L1-L16)
- [tokens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/tokens.css#L1-L47)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L176)

## Detailed Component Analysis

### Token → Component → Screen chain

The clearest example of the intended token usage is the card group. A `time-slot-card` references `--colour-border-default`, `--radius-card`, `--colour-text`, `--space-2`, `--space-3` and `--colour-surface` directly. Screens do not redefine any of those variables; they override padding, border-radius and icon visibility. This separation means a token change immediately affects every card instance, while screen-level tweaks affect only placement. When a developer needs a new shade, the correct extension point is the token file, not a second rule targeting the same element.

```mermaid
flowchart TD
    TokenColour["--colour-primary-action<br/>in :root"]
    TokenRadius["--radius-card<br/>in :root"]
    TokenSpace["--space-2, --space-3<br/>in :root"]
    CardBase["time-slot-card<br/>components.css"]
    CardState["[aria-pressed='true']<br/>components.css"]
    CardScreen["time-slot-card<br/>screens.css overrides"]

    TokenColour --> CardBase
    TokenRadius --> CardBase
    TokenSpace --> CardBase
    CardBase --> CardState
    CardBase --> CardScreen
    CardState --> CardScreen
```

**Adjacent Cairns**

*(Diagram Sources)*

- [tokens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/tokens.css#L1-L47)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L215-L260)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L290-L330)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L215-L235)

### Storage operation state machine

Saving operations modify the DOM directly: `appRoot.inert` is set to `true`, `aria-busy` is set to `"true"`, and `state.saving` flips to true. On completion — successful write, failed write or lock failure — all three are cleared in the `finally` block. This guarantees the interface returns to an interactive, non-busy state even if an asynchronous error short-circuits early.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Saving : "updateStoredItems() called"
    Saving --> Busy : "#app inert = true,<br/>aria-busy = true"
    Busy --> Saved : "write completes"
    Busy --> Saved : "write fails"
    Saved --> Idle : "flags cleared in finally"
    Idle --> Idle : "no-op during save"
```

**Adjacent Cairns**

*(Diagram Sources)*

- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L176)

No `.loading` or `.saving` CSS classes exist in the stylesheet layer — the visual manifestation of a storage operation is currently driven purely by the `inert` attribute and `aria-busy` attribute on the root element, plus the `state.saving` flag consumed by JavaScript guards. If a visible dimming overlay were needed, the appropriate place to add it is inside `components.css`, scoped to an attribute selector on `#app`, rather than introducing a parallel class hierarchy.

### Responsive strategy and the narrow-nav behaviour

Responsive behaviour is verified by a local acceptance check recorded in the project README: 42 embedded-viewport tests across 320, 375 and 1280 pixels, in both locales, including populated piles, with no horizontal overflow detected. The CSS basis for that guarantee is three-fold:

1. **Overflow prevention at the root** — `base.css` sets `min-width: 0` on both `html` and `body`, and images clamp to `max-width: 100%`. This stops long words, URLs and images from pushing the viewport past 100%.
2. **Shrinking content, not expanding containers** — the `.app` container has `width: min(100%, 1120px)` and margins auto, so it never exceeds either the viewport or its hard cap. Inner components use `min-width: 0` on flexible cells and `overflow-wrap: anywhere` on long-copy blocks like stone text and fire-log text.
3. **Progressive breakpoint transitions** — the three media queries at 850px, 540px and 359px progressively replace multi-column grids with single-column stacks, hide decorative imagery, reduce headline sizes and bring icon slots below the critical minimum. The smallest tested viewport, 320px, sits below the 359px breakpoint so it inherits the tightest padding and column rules.

Because breakpoints are expressed as `max-width`, the narrowest screen receives the smallest-style rules and larger screens receive increasingly relaxed rules as the viewport grows — the opposite of the older "mobile-first mobile-only" pattern, and intentional here because the authoring assumption is a phone-sized card.

The top navigation received a dedicated narrow-viewport treatment at the 540px breakpoint. Above 540px, `.top-navigation` uses its own `display: flex` with a fixed `gap: 8px`, leaving the five buttons in a single row. Below 540px, the same selector is restated with `flex-wrap: wrap`, `justify-content: center` and a tightened `gap: 6px 4px`, so the buttons redistribute onto two centred rows rather than extending beyond the viewport edge. Button padding shrinks to `10px 12px` at 540px and again to `10px` inline at 359px, while the font size stays at 14px, preserving tappable area as the row count doubles. The 540px query also sets `width: 100%` on the navigation so wrapping distributes evenly across the full header width.

| Breakpoint range | Effective rules | Effect on layout |
| --- | --- | --- |
| 0 – 359px | 359px query | Tightest inline padding, headline scaled to 36px, two-column activity match factors reflowed to stacked, landscape image height reduced, nav button inline padding 10px |
| 360 – 540px | 540px query adds | Single-column content grid, vertical privacy note, single-column paths, reduced textarea padding, `.top-navigation` wrapped centred on two rows (`gap: 6px 4px`), inline padding 12px |
| 541 – 850px | 850px query adds | Day aside becomes two columns, landscape image taller, main content returns to a narrow two-column layout, navigation centred but unwrapped |
| 851px + | None | Desktop defaults: `.app` 1120px-wide, header side-by-side, day introduction two columns, aside two columns, nav buttons in a single row (`gap: 8px`) |

```mermaid
flowchart LR
    Wide["Default<br/>.top-navigation<br/>display:flex; gap:8px"]
    Narrow540["@media(max-width: 540px)<br/>width:100%; flex-wrap:wrap;<br/>justify-content:center;<br/>gap: 6px 4px"]
    Narrow359["@media(max-width: 359px)<br/>padding-inline: 10px"]
    NavFive["Five navigation buttons"]

    NavFive --> Wide
    NavFive --> Narrow540
    Narrow540 --> Narrow359
    Wide -->|"Single row"| ResultWide["Header fits within<br/>1120px column"]
    Narrow540 -->|"Two centred rows"| ResultNarrow["No horizontal overflow"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L70-L120)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L250-L298)

**Related Trails**

*(Section Sources)*

- [README → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/README.md#L80-L115)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L1-L120)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L230-L298)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L530-L609)

### Accessibility surface

Accessibility concerns addressed in the markup and stylesheet layer are shallow but deliberate:

- **`lang` attribute management** — `index.html` opens with `<html lang="en">`, and `app.js` updates `document.documentElement.lang` whenever the locale setting changes. Copy written in English (landing excerpts, source link titles, stone text shown with a known external source) carries a dedicated `lang="en"` attribute, while Swedish copy carries `lang="sv"`. The locale switcher option elements also carry a `lang` attribute matching their value, so a screen reader can announce the correct pronunciation of the language name.
- **`aria-labelledby`** — the root `<main>` element points to the h1 within the `noscript` section as its label source, giving the entire app a persistent accessible name even before scripts render.
- **`role="status"`, `aria-live="polite"` and `aria-atomic="true"`** — the `#app-status` paragraph outside the app shell provides a polite, atomic live region for transient notifications. Nothing is added to its visual styles in `base.css`, so announcements do not shift layout.
- **`aria-busy`** — set and removed in sync with the `inert` attribute during storage operations, telling assistive technology that the user's whole interface is currently unavailable.
- **`inert`** — prevents pointer and keyboard interaction with the app while a write is in flight. Combined with `aria-busy`, this is the complete feedback signal for a frozen-but-not-crashed interface.
- **`noscript` fallback** — the noscript block renders a fully bilingual explanation that tells the user what is missing (JavaScript is required for reading, writing and planning), what to do about it (enable JavaScript and reload), and reassures that saved content is preserved locally. Crucially, the Swedish copy inside it is wrapped in `<p lang="sv">` so it is announced correctly rather than being read letter-by-letter in English.
- **Focus-visible outlines** — a consistent 3px selection-colour outline with a 4px offset appears on focusable elements, including primary actions, title pills, confirmation headings and form controls inside the activity context. Selectors intentionally group common patterns rather than repeating the rule.
- **Selection indicators are not colour-only** — the selection state on time and activity cards is signalled by border colour plus a filled background, and the selection indicator swaps its child image for a CSS-drawn checkmark, so a user who sees only monochrome output still gets unambiguous feedback.

#### Language attribute and notification flow

```mermaid
sequenceDiagram
    participant User as "User"
    participant Select as "Locale select"
    participant Locale as "locale.js"
    participant Store as "localStorage"
    participant Dom as "document.documentElement"
    participant Status as "#app-status"

    User->>Select: Change option
    Select->>Locale: change handler fires
    Locale->>Store: persist chosen locale
    Store-->>Locale: preference stored
    Locale->>Dom: setAttribute("lang", locale)
    Locale->>Status: append announcement string
    Note over Locale,Status: Announcement is polite and atomic<br/>so it is queued after paint
```

**Adjacent Cairns**

*(Diagram Sources)*

- [locale.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/locale.js#L776-L780)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L1500-L1510)
- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L24-L25)

### Cross-links to related documents

The `theme-color` meta element in `index.html` declares `#f4f1e8`, which matches the `--colour-canvas` token. Because the two values are identical by construction, changing the canvas colour requires updating one location. Keep the meta value in sync manually whenever the canvas token changes; there is no build-time validator for this pairing. See the `theme-color` entry in the screen contracts document for the expected relationship between the operating-system chrome colour and the application canvas.

The screen contracts document (`docs/screen-contracts.md`) records every screen's purpose, entry point, actions, states and transition rules. Refer to it when deciding whether a new visual concern belongs in a component style sheet or in a screen-composition style sheet: screen-specific arrangement belongs in `screens.css`, while a reusable card shape belongs in `components.css`.

### Guidance for extending the theme

Recommendations for future work, derived directly from the current code:

1. **Declare colours, spacing and radii in `tokens.css`, never inline.** A new tone should be added next to its peers inside the existing `--colour-*` groups, and used via the variable name. Adding a new CSS variable with a bare hex value inside a component rule defeats the consistency guarantee the test suite depends on.
2. **Add a new breakpoint by appending a `@media (max-width: ...)` block in `screens.css`**, keeping the naming convention of descending max-width thresholds. Do not add ad-hoc conditional blocks inside component rules.
3. **Prefer component scoping over global element selectors.** Existing element selectors (`button`, `a`, `img`) in `base.css` are intentionally limited to resets; component-specific behaviour goes in `components.css`.
4. **Do not introduce a second selection channel.** Selection is currently conveyed through `aria-pressed`, the `is-selected` modifier and the visual indicator simultaneously. Any new selection state must update all three, or leave selection entirely to the existing mechanism.
5. **Keep the token-to-meta pair deliberate.** Changing `--colour-canvas` without updating the `theme-color` meta will misalign the OS chrome colour with the content area and break the established consistency.
6. **When adding a storage-backed feature, mirror the inert/busy/saving trio.** The `updateStoredItems` helper is the established pattern for making the interface uninteractive during writes; replicating the attribute toggles outside it risks leaving the app stuck in a busy state after an error.
7. **Respect the narrow-nav breakpoint when adjusting header spacing.** Any tweak to `.top-navigation` spacing, padding or font size must account for the fact that the same selector is restated at the 540px breakpoint with `flex-wrap: wrap`. Adjusting only the default rule without considering the wrapped form will cause the wrapped rows to retain their original gaps.

**Related Trails**

*(Section Sources)*

- [tokens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/tokens.css#L1-L47)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L215-L340)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L70-L120)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L250-L298)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L176)
- [Screen contracts → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/docs/screen-contracts.md#L1-L153)

## Dependency Analysis

The dependency graph is strictly layered with no cycles. Tokens depend on nothing. Base depends on tokens (for colours). Components depend on tokens and base (for font inheritance and focus defaults). Screens depend on all three (for variables, reset rules and component classes).

```mermaid
graph LR
    Tokens["tokens.css"]
    Base["base.css"]
    Components["components.css"]
    Screens["screens.css"]
    HTML["index.html"]

    HTML --> Tokens
    HTML --> Base
    HTML --> Components
    HTML --> Screens
    Base --> Tokens
    Components --> Tokens
    Components --> Base
    Screens --> Tokens
    Screens --> Base
    Screens --> Components
```

**Adjacent Cairns**

*(Diagram Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L10-L14)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L7-L12)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L250-L260)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L1-L5)

**Related Trails**

*(Section Sources)*

- [App entry page → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/index.html#L10-L14)
- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L1-L79)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L1-L609)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L1-L315)

## Performance Considerations

The stylesheet layer is static and small enough that rendering cost is negligible relative to DOM construction. The meaningful performance characteristics are:

- **Cascade locality** — because later sheets reference only token variables rather than deep descendant selectors, specificity stays flat and lookup is cheap.
- **No media-query evaluation churn** — the three `max-width` queries are evaluated once at layout, and the rules are simple property assignments with no computed layout triggers.
- **`inert` reduces input dispatch** — setting the root element inert prevents the browser from routing pointer and keyboard events to descendants, which avoids unnecessary event listener callbacks while a storage write is in progress.
- **`inert` paired with `aria-busy`** — this combination lets both hardware-assisted devices and software screen readers know the surface is frozen, avoiding redundant re-reads of stale content.
- **Images use `max-width: 100%` rather than fixed dimensions** — this avoids reflow when a loaded asset exceeds its parent, at the cost of one additional layout pass per image. Given the very low image count in the prototype, the trade-off favours correctness.

[No sources needed since this section provides general guidance grounded in the observed ruleset]

## Troubleshooting Guide

Common issues observed in the style layer and their likely causes:

| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| Header overflows at the left or right edge on small phones | Navigation buttons forced into a single row by a conflicting rule, or the 540px breakpoint missed | `screens.css` `.top-navigation` block and the `@media (max-width: 540px)` block |
| Outline disappears on mobile | Focus outline relies on `:focus-visible`; ensure the element reaches the focused state through tab or tap-focus | `base.css` focus rule and `screens.css` component focus-group selectors |
| Selection indistinguishable by colour | Only the background token changed; verify the border and indicator modifier stayed in place | `components.css` selection modifiers |
| Horizontal scrollbar on 320px | An image, preformatted block or unbreakable string exceeded the clamping boundary | `base.css` `min-width: 0` and `overflow-wrap: anywhere` sites |
| Long link text wraps mid-word unexpectedly | A block has `white-space: pre-line` or `pre-wrap` | `screens.css` stone-text and fire-log-text rules |
| Saved plans unreadable while storage is broken | The screen hides stale controls and shows a warning rather than crashing | `screens.css` storage-warning variants |
| Notification not announced | Content was inserted into an element without `aria-live` | Ensure copy goes into `#app-status` |
| Interface frozen after a write failure | One branch of `updateStoredItems` did not reach the `finally` block | `app.js` storage helper |
| New colour ignored | Variable declared inside a nested scope rather than on `:root` | `tokens.css` root block |

The most important diagnostic distinction is between a visual bug and a state bug. If the interface looks wrong but also refuses to accept input, check the `inert` and `aria-busy` attributes on the root element first; if they are both present when they should be absent, the problem is in the save pipeline, not the stylesheet. For header-related problems specifically, check whether a rule intended for the normal single-row navigation was applied only above the 540px threshold and therefore leaves the wrapped mode unhandled — this is the typical cause of the narrow-viewport overflow described in the responsive section.

**Related Trails**

*(Section Sources)*

- [base.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/base.css#L45-L79)
- [components.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/components.css#L500-L609)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L70-L120)
- [screens.css → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/styles/screens.css#L250-L298)
- [app.js → View the repository source](https://github.com/hybertius/Acta-Diurna/blob/master/src/scripts/app.js#L140-L176)

## Conclusion

The four stylesheet layers form a clear, dependency-order-enforced contract. `tokens.css` owns the complete design vocabulary; `base.css` owns reset, root layout and semantic defaults; `components.css` owns reusable shapes; `screens.css` owns screen containers and responsive composition. Because tokens are the single source of truth, the palette is easy to audit and the forest-and-paper scheme is consistently applied. Because screens depend on components depend on base depends on tokens, there is no ambiguity about which sheet wins when values conflict.

The responsive strategy is validated end-to-end by viewport tests at 320, 375 and 1280 pixels in both English and Swedish, with populated piles and no horizontal overflow. The narrow top navigation meets that guarantee at its most constrained point: above 540px the five buttons occupy one row with 8px gaps, and at 540px and below the same selector gains `flex-wrap: wrap`, `justify-content: center` and a tighter `6px 4px` gap so the buttons redistribute into two centred rows with reduced spacing instead of extending past the viewport edge. Accessibility is handled at the shallowest effective level — language attributes, a labelled landmark, a polite atomic live region and a busy flag — which is sufficient for the prototype's scope and keeps the markup predictable. Extending the theme should always go through tokens and media queries rather than ad hoc overrides, and any new feature that touches storage should follow the inert/busy/saving trio established in the save helper.