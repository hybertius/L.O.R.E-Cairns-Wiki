## System and Approach

The L.O.R.E. site is a VitePress (1.6.x) documentation site (`vitepress` in `site/package.json`). Visual style is provided almost entirely by VitePress's built-in `DefaultTheme`; no external UI framework, CSS-in-JS library, Tailwind, Sass compiler, or design-token system is installed. The project adds one Vue SFC component (`StoneForm.vue`) for the "Leave a Stone" submission form, and one stylesheet (`custom.css`) that overlays VitePress variables.

## Key Files

- `site/.vitepress/theme/index.ts` — Registers VitePress `DefaultTheme` and imports `custom.css` unconditionally; nothing else is imported from this file.
- `site/.vitepress/theme/custom.css` — The sole authored stylesheet; overrides only `:root` / `.dark` CSS custom properties, VitePress layout selectors (`VPHome`, `VPHero`), and the stone-form BEM classes.
- `site/.vitepress/theme/StoneForm.vue` — Vue SFC providing form fields, validation state (`idle | sending | sent | failed`), and a `POST` submission to `import.meta.env.VITE_STONE_SUBMISSION_ENDPOINT` (Formspree).
- `site/.vitepress/config.ts` — VitePress config declaring `base: "/lore-cairns/"`, local search, an outline labelled "On this page", navigation links, and footer message. No theme configuration object beyond these UX labels.
- `site/package.json` — Declares `vitepress ^1.6.4` plus `vue-tsc`; no styling-related dependencies (`postcss`, `sass`, `tailwindcss`, etc.).

## Architecture and Conventions

**CSS methodology.** All custom styles live in a single flat `custom.css`; there are no scoped stylesheets per section, no CSS modules, no preprocessors, and no utility-class framework. BEM naming is used exclusively inside the stone form (`stone-form`, `stone-form__notice`, `stone-form__field`, `stone-form__legend`, `stone-form__check`, `stone-form__submit`, `stone-form__status`). Layout-level tweaks target VitePress class names directly (`.VPHome .VPHero .name`, etc.).

**Design tokens.** Theming is token-driven via CSS custom properties on `:root` and `.dark`. The light palette uses a parchment background (`--vp-c-bg: #f4f1e8`) and green brand tones (`#47634f`, `#3954a1`, `#2c4535`); the dark palette swaps backgrounds into deep greens/grays and brand colors into pale mint (`#b6cba8`, `#c6d9b8`, `#d7e5cd`). Colors are chosen to keep body text against warm off-white/light-paper surfaces, consistent with the Cairns/moss archive metaphor.

**Light/dark mode.** VitePress injects the `.dark` class; the stylesheet provides a complete parallel set of `--vp-c-*` variables for dark mode so defaults (backgrounds, text, brand, button-text variants) all swap together.

**Typography.** Base font is declared as `"Segoe UI", "Helvetica Neue", sans-serif` via `--vp-font-family-base`; headings and hero copy receive a small letter-spacing correction (`-0.035em`) and taglines are constrained to `max-width: 36rem`.

**Component styling.** The only interactive UI element is a Vue SFC whose template classes map one-to-one onto the BEM classes above. Form state is driven purely by Reactivity primitives (`ref`, `computed` from `vue`); there is no separate form library or CSS framework for feedback visuals beyond disabled state.

## Conventions and Constraints

- Custom styles belong in `site/.vitepress/theme/custom.css`; importing any other stylesheet must go through the theme entry at `index.ts`.
- New CSS is written against VitePress's pre-defined custom properties (`--vp-c-bg`, `--vp-c-text-1`, `--vp-c-brand-1`, `--vp-c-divider`, `--vp-c-bg-soft`, etc.) rather than hard-coded colors; both light (`:root`) and dark (`.dark`) tokens must be kept in sync.
- Brand color family is restricted to the three shades `#47634f` / `#395441` / `#2c4535` (light) and their muted counterparts in dark mode — new brand hues were not added elsewhere in the repository.
- Responsive behavior is delegated to VitePress defaults; no media queries appear in `custom.css`, so page-level responsiveness cannot be customized without adding breakpoints.
- There is no build step for stylesheets (`package.json` scripts run `vitepress dev/build/preview` directly); authoring requires restarting Vite to pick up changes.
- The stone submission endpoint is opt-in via the environment variable `VITE_STONE_SUBMISSION_ENDPOINT`; if unset, the form disables itself (`inboxReady = false`, fieldset disabled) — this is enforced by runtime JS, not by CSS.