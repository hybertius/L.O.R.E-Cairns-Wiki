# VitePress Configuration & Site Setup

**Referenced Files in This Document**
- site/.vitepress/config.ts
- site/.vitepress/theme/index.ts
- site/.vitepress/theme/custom.css
- site/.vitepress/theme/StoneForm.vue
- site/docs/index.md
- site/docs/leave-a-stone.md
- site/package.json
- site/scripts/sync-archive.mjs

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
This document explains how The Cairns VitePress site is configured and themed, focusing on `site/.vitepress/config.ts` and its surrounding files. It covers site metadata, navigation entries, local search, footer messaging, GitHub Pages base path behavior, theme extension, component registration for the stone submission form, and the build-time archive synchronization that keeps content up to date.

The site is intentionally simple: one configuration file drives title, description, source directory, base URL behavior, navigation, search provider, outline label, and footer text. A small theme layer extends VitePress's default theme with styling and exports it as the site theme. Content lives under `site/docs`, with most material copied into `site/docs/archive` by a Node script so visitors can read the repository’s markdown files as VitePress pages.

## Project Structure
The relevant VitePress setup lives inside the `site/` folder:

| Area | Responsibility |
|---|---|
| `site/.vitepress/config.ts` | Site metadata, navigation, search, footer, and theme configuration |
| `site/.vitepress/theme/index.ts` | Exports an extended version of VitePress’s default theme |
| `site/.vitepress/theme/custom.css` | Light and dark color variables and custom layout styles |
| `site/.vitepress/theme/StoneForm.vue` | Vue component used to submit stones through an optional backend endpoint |
| `site/docs/` | Source pages recognized by VitePress |
| `site/docs/archive/` | Archive pages generated at build time from repository markdown |
| `site/scripts/sync-archive.mjs` | Copies root-level markdown files into `site/docs/archive` |
| `site/package.json` | Scripts for development, build, preview, and type checking |

```mermaid
graph TB
  Config["VitePress config<br/>config.ts"]
  ThemeIndex["Theme entry<br/>theme/index.ts"]
  Styles["Custom theme CSS<br/>custom.css"]
  StoneForm["Stone form component<br/>StoneForm.vue"]
  DocsIndex["Home page<br/>docs/index.md"]
  LeavePage["Leave a Stone page<br/>docs/leave-a-stone.md"]
  ArchiveScript["Archive synchronizer<br/>scripts/sync-archive.mjs"]
  Package["Package scripts<br/>package.json"]

  Package --> ArchiveScript
  ArchiveScript -->|"Writes to docs/archive"| ArchiveDir["Generated archive pages"]
  Config --> ThemeIndex
  ThemeIndex --> Styles
  DocsIndex --> Config
  LeavePage --> Config
  StoneForm -->|"Consumed on leave-a-stone.md"| LeavePage
```

**Diagram sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)
- [site/.vitepress/theme/StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

## Core Components
The current VitePress configuration defines a focused set of behaviors:

| Setting | Current value or effect | Meaning |
|---|---:|---|
| `title` | `L.O.R.E. — The Cairns` | Appears in the browser tab and site header unless overridden by individual pages |
| `description` | Describes notes, reflections, jokes, and recurring ideas | Used for SEO metadata and default page descriptions when not provided per page |
| `srcDir` | `docs` | Tells VitePress where to look for Markdown pages and theme overrides |
| `base` | `/lore-cairns/` | Base path prefix for all routes; intended for deployment under that GitHub Pages subpath |
| `cleanUrls` | `false` | Allows `.html` extensions in links and route paths instead of forcing clean URLs |
| Navigation (`nav`) | Three top-level items: Start Here, Index, Leave a Stone | Points to archive entry, archive index, and the stone submission page |
| Search (`search.provider`) | `local` | Enables VitePress’s built-in local search client |
| Outline (`outline.label`) | `On this page` | Labels the right-side or floating page outline |
| Footer (`footer.message`) | Welcomes unstructured exploration | Displays site-wide footer copy |

```mermaid
flowchart TD
  Start(["Site configuration"]) --> Title["Set site title"]
  Start --> Description["Set site description"]
  Start --> SrcDir["Point source directory to docs"]
  Start --> Base["Set GitHub Pages base path"]
  Start --> CleanUrls["Disable clean URL rewrite"]
  Start --> ThemeConfig["Enter theme configuration block"]
  ThemeConfig --> Nav["Configure three navigation entries"]
  ThemeConfig --> Search["Enable local search provider"]
  ThemeConfig --> Outline["Customize outline label"]
  ThemeConfig --> Footer["Set footer message"]
```

**Diagram sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

## Architecture Overview
At build time, the project first copies repository markdown into the VitePress archive output directory, then runs VitePress. At runtime, VitePress serves HTML pages built from the contents of `site/docs`, including both static pages such as the home page and `leave-a-stone.md`, and generated archive pages.

```mermaid
sequenceDiagram
  participant Dev as "Developer"
  participant Package as "npm run dev/build"
  participant Sync as "sync-archive.mjs"
  participant VP as "VitePress"
  participant Browser as "Browser"

  Dev->>Package: Run development or build script
  Package->>Sync: Execute archive synchronizer before VitePress
  Sync->>Sync: Read repository markdown recursively
  Sync->>Sync: Transform names and write docs/archive
  Sync-->>Package: Archive synchronized
  Package->>VP: Build or develop site from docs/srcDir
  VP-->>Browser: Served pages with title, navigation, search, footer
```

**Diagram sources**
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

**Section sources**
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Detailed Component Analysis

### Site Configuration Entry Point
`site/.vitepress/config.ts` is the single entry point for VitePress settings. It uses `defineConfig` and returns a configuration object containing global metadata plus a `themeConfig` object. There is no custom theme override in the config itself; theming is delegated to the theme module.

Key points:
- Global title and description establish default site identity.
- `srcDir: docs` ensures VitePress reads pages from `site/docs`.
- `base: /lore-cairns/` prepares the site for deployment under a GitHub Pages path segment.
- `cleanUrls: false` keeps generated `.html` filenames consistent with the rest of the archive links.
- Navigation uses explicit `.html` links because clean URL rewriting is disabled.
- Local search is enabled without additional provider options.
- The outline label is humanized from the default.
- Footer provides a short, welcoming message appropriate to the wander-friendly archive.

```mermaid
flowchart TD
  Entry["export default defineConfig(...)"] --> Metadata["title + description"]
  Entry --> Locations["srcDir = docs<br/>base = /lore-cairns/<br/>cleanUrls = false"]
  Entry --> ThemeConfigBlock["themeConfig"]
  ThemeConfigBlock --> Nav["Start Here, Index, Leave a Stone"]
  ThemeConfigBlock --> Search["Local search"]
  ThemeConfigBlock --> Outline["On this page"]
  ThemeConfigBlock --> Footer["Wander message"]
```

**Diagram sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

Practical guidance:
- Change the global site name or default description directly in this configuration object.
- Adjust `base` only when deploying to a different subpath under `user.github.io` or another static hosting service.
- Keep `cleanUrls: false` while navigation links use `.html`; changing it would require updating all internal links.
- Use standard VitePress navigation structures under `themeConfig.nav` to add more top-level items.

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

### Navigation Structure
The current navigation has exactly three visible entries:

| Label | Link | Target purpose |
|---|---|---|
| Start Here | `/archive/Start%20Here.html` | Recommended reading path for visitors |
| Index | `/archive/index.html` | Archive index page listing or summarizing available entries |
| Leave a Stone | `/leave-a-stone.html` | Page that renders the `StoneForm` component |

Important observations:
- Navigation links are explicit `.html` URLs because `cleanUrls` is disabled.
- The archive navigation points into the generated `docs/archive` tree, which matches the output of `scripts/sync-archive.mjs`.
- The home hero actions reuse the same navigation destinations: start here, browse the index, and leave a stone.

Adding new navigation items:
1. Open `site/.vitepress/config.ts`.
2. Add a new object to the `nav` array inside `themeConfig`.
3. Include a `text` property for the visible label.
4. Include a `link` property using `.html` URLs if `cleanUrls` stays false.
5. If adding a new destination for users arriving from the home page, update the `hero.actions` array in `site/docs/index.md`.

For grouped navigation, VitePress supports objects with nested arrays and dropdowns; those patterns can be added under `themeConfig.nav` while keeping the same configuration shape.

**Section sources**
- [site/.vitepress/config.ts:4-22](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L4-L22)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)

### Local Search Plugin
Local search is enabled by setting `themeConfig.search.provider` to `local`. No extra plugins are imported or configured in this repository’s VitePress configuration. VitePress’s built-in local search generates searchable content from Markdown titles, headings, paragraph text, and frontmatter where supported.

Implications:
- No external indexing server is needed during development or build.
- Search results come from client-side processing of generated HTML.
- Larger archives increase the size of the local search index but remain usable without backend changes.
- Because `cleanUrls` is false, index behavior should remain compatible with the generated `.html` page structure.

To extend or customize local search later, keep the existing `provider: local` line and add any accepted VitePress local search options around it. Adding advanced search providers outside VitePress defaults would require modifying `vite.config` or VitePress plugin setups rather than `themeConfig.search`.

**Section sources**
- [site/.vitepress/config.ts:13-17](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L13-L17)

### Custom Footer Messaging
The footer string is a simple human-facing notice under `themeConfig.footer.message`. It does not change routing, branding, or build artifacts beyond rendering the provided text in the page footer.

Customization advice:
- Edit the message string to reflect current project tone, legal notices, archival status, or contact information.
- If link-only footers or richer multi-line footers are needed, extend the theme via `themeConfig.customFooter` or through a theme override rather than replacing the message field.
- The current footer complements the site’s open-ended archive model by explicitly inviting readers to continue exploring.

**Section sources**
- [site/.vitepress/config.ts:20-23](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L20-L23)

### GitHub Pages Deployment Base Path
The configuration sets `base: "/lore-cairns/"`. In VitePress, the base path is prepended to public assets, generated routes, and navigation links resolved relative to the site root. Combined with `cleanUrls: false`, this means generated routes retain `.html` paths beneath the configured base.

Operational implications:
- On GitHub Pages, configure the repository’s Pages settings so the site publishes under a custom path, or host the built `dist` output under `/lore-cairns/`.
- Do not remove trailing slashes manually; preserve the VitePress convention for absolute paths.
- If the deployment path changes, update `base` and verify navigation and asset links.
- Verify deployed archive links still resolve correctly because they already include `.html`.

```mermaid
flowchart TD
  Base["base: /lore-cairns/"] --> RelativePaths["Resolved as relative paths"]
  RelativePaths --> Routes["Navigation and generated routes prefixed"]
  Base --> Assets["Static assets referenced from base"]
  Base --> Hosting["GitHub Pages subpath deployment"]
```

**Diagram sources**
- [site/.vitepress/config.ts:5-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L5-L6)

**Section sources**
- [site/.vitepress/config.ts:5-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L5-L6)

### Theme Integration Pattern
Theme integration is minimal and deliberate:

- `site/.vitepress/theme/index.ts` imports VitePress’s default theme and exports it as the site’s default theme.
- It also imports `custom.css`, applying theme-specific CSS variables and component styles globally.
- The configuration itself does not import a custom theme module, so all appearance customization occurs through this theme entry and VitePress’s normal theme resolution mechanism.

```mermaid
classDiagram
  class DefaultTheme {
    <<from "vitepress/theme">>
  }

  class ThemeEntry {
    +exports extended VitePress default theme
    +imports custom.css
  }

  class CustomCSS {
    +light and dark palette variables
    +homepage hero adjustments
    +stone form layout styles
  }

  ThemeEntry --> DefaultTheme : "extends"
  ThemeEntry --> CustomCSS : "styles"
```

**Diagram sources**
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

Customization advice:
- To modify colors, typography, spacing, or responsive behavior, edit `custom.css`.
- To replace or wrap the default theme shell (header, sidebar, footer), create additional theme files and re-export an extended theme object in `theme/index.ts`.
- Avoid duplicating global styles unless necessary; keep shared design tokens in CSS variables where possible.

**Section sources**
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

### StoneForm.vue Component Registration and Usage
The stone submission experience is implemented as a Vue Single File Component located at `site/.vitepress/theme/StoneForm.vue`. Its responsibilities include:

- Reading an optional submission endpoint from the environment variable `VITE_STONE_SUBMISSION_ENDPOINT`.
- Disabling interactive submission when no endpoint is configured.
- Collecting title, stone text, byline, private review consent, and publication permission.
- Posting JSON to the configured endpoint.
- Showing success, failure, or pending state through user-visible messages and button labels.

```mermaid
flowchart TD
  Init["Initialize component"] --> EndpointCheck["Read endpoint environment variable"]
  EndpointCheck --> InboxReady{"Endpoint available?"}
  InboxReady -- No --> Disabled["Disable submission controls"]
  InboxReady -- Yes --> EnableForm["Enable submission with validated fields"]
  EnableForm --> UserSubmit["User submits stone"]
  UserSubmit --> ValidateFields["Check required consent and non-empty text"]
  ValidateFields --> SendRequest["POST JSON to configured endpoint"]
  SendRequest --> ResponseOK{"HTTP response ok?"}
  ResponseOK -- No --> FailState["Show failed submission state"]
  ResponseOK -- Yes --> SuccessState["Clear form and show received state"]
```

**Diagram sources**
- [site/.vitepress/theme/StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

Component registration pattern:
- The component is not auto-registered globally by this project’s theme entry.
- It is consumed explicitly on `site/docs/leave-a-stone.md` by importing it relative to the docs directory.
- This local import pattern keeps component usage transparent and avoids accidental global exposure.

Recommended approach for similar components:
- Place reusable UI logic under `.vitepress/theme`.
- Import the component from within a doc page when the feature should appear only on specific pages.
- Use clear semantic classes for styling, relying on `custom.css` for shared visuals.
- If global registration becomes necessary later, add the import in `theme/index.ts`, but keep it intentional.

Environment behavior:
- Without `VITE_STONE_SUBMISSION_ENDPOINT`, the form informs visitors that the inbox is being prepared.
- When configured, submissions go directly to the provided HTTP endpoint rather than being published automatically.

Security note:
- The endpoint handles network failures and non-successful HTTP responses separately.
- Frontend validation guards against sending when consent checkboxes are incomplete or when a request is already in progress.

**Section sources**
- [site/.vitepress/theme/StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

### Head Meta and Styling Injection
There is no explicit `head` configuration array in the current VitePress configuration, so no custom `<meta>` tags, analytics snippets, or custom fonts are injected through `config.head`.

Styling injection occurs through the theme:
- `theme/index.ts` imports `custom.css`.
- `custom.css` defines light and dark CSS variables for backgrounds, brand colors, contrast levels, and font stack.
- It also contains page-specific visual rules for the homepage hero text and the stone form layout.

If future head injection is needed:
- Add a `head` array in the top-level configuration where each entry describes a meta tag, script, or style link.
- Prefer CSS variables and lightweight styling under `custom.css` where possible to avoid runtime dependency overhead.

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

### Archive-Driven Content Model
Most narrative content originates as plain Markdown files at the repository root. The build process mirrors selected Markdown files into `site/docs/archive`, preserving directory structure while transforming some filename details.

Behavior of `scripts/sync-archive.mjs`:
- Removes and recreates `docs/archive` before copying.
- Recursively traverses the repository root.
- Skips `.git`, `site`, and `node_modules` directories.
- Copies only Markdown files.
- Maps a root `INDEX.md` file to `index.md`.
- Replaces fragment-like `#` symbols in paths with hyphens to avoid unintended fragment links.
- Writes Markdown content after substituting encoded hashes with hyphens, keeping source files untouched.

```mermaid
flowchart TD
  StartBuild["npm build or dev"] --> SyncScript["Run sync-archive.mjs"]
  SyncScript --> ScanRoot["Scan repository root recursively"]
  ScanRoot --> Filter{"File eligible?"}
  Filter -- ".git, site, node_modules, non-Markdown" --> Skip["Skip entry"]
  Filter -- Yes --> TranslateName["Handle INDEX.md and # replacement"]
  TranslateName --> WriteArchive["Write file under docs/archive"]
  WriteArchive --> VPBuild["Run VitePress"]
  Skip --> Next["Continue scanning"]
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

Compatibility notes:
- New Markdown files added at the repository root will appear in the archive after running `npm run dev` or `npm run build`, assuming they do not match excluded patterns.
- Changing archive output conventions requires editing `sync-archive.mjs`, not VitePress configuration.
- Navigation should reference `docs/archive` paths until the content model changes deliberately.

**Section sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)

## Dependency Analysis
The active dependencies relevant to this configuration are straightforward:

| Dependency | Role |
|---|---|
| `vitepress` | Static site generator and theme framework |
| `@types/node` | TypeScript support for Node APIs in the archive synchronizer |
| `typescript` | Type checking infrastructure |
| `vue-tsc` | Type-checking Vue and TypeScript configurations |
| Overridden `vite` | Uses a controlled Vite version via npm overrides |

```mermaid
graph LR
  App["lore-cairns-site"]
  VP["vitepress"]
  Vite["vite (overridden)"]
  Typescript["typescript"]
  NodeTypes["@types/node"]
  VueTSC["vue-tsc"]

  App --> VP
  VP --> Vite
  App --> Typescript
  App --> NodeTypes
  App --> VueTSC
```

**Diagram sources**
- [site/package.json:11-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L11-L20)

Because the configuration itself does not declare extra VitePress plugins, dependencies stay focused on VitePress, Vite, and TypeScript tooling. Theme extensions, component code, and the archive sync script rely on these core packages rather than introducing unrelated frameworks.

**Section sources**
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

## Performance Considerations
The current site favors simplicity over optimization complexity:

- Local search is built into VitePress and avoids external indexing costs.
- Clean URLs are disabled to match generated archive routes; this reduces mismatch risk but means links always contain `.html`.
- Custom CSS is small and scoped to variables and a few component-specific selectors.
- The archive synchronizer performs a full sync before VitePress builds; this adds a deterministic step before compilation rather than scanning live VitePress content.
- No analytics, heavy fonts, or runtime libraries are injected through the configuration.

Recommendations for scale:
- Monitor archive index size as the number of Markdown files grows.
- Delay heavy third-party scripts until interaction occurs if they are added later.
- Keep the archive sync script efficient; avoid unnecessary file writes.
- Cache generated output in CI where applicable to reduce rebuild time.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Navigation Links Return 404 After Changing Base
Likely cause:
- `base` was changed but deployed paths were not updated.
- Legacy links still expect the old base segment.

Resolution steps:
1. Confirm `base` in `site/.vitepress/config.ts`.
2. Ensure GitHub Pages publishes to the matching subpath.
3. Verify that deployed navigation includes the configured base path.
4. Check that archive links end in `.html` while `cleanUrls` remains false.

Relevant configuration:
- [site/.vitepress/config.ts:5-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L5-L6)
- [site/.vitepress/config.ts:8-11](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L8-L11)

### Navigation Links Still Work Locally But Fail on GitHub Pages
Likely cause:
- The local development URL differs from the hosted URL.
- A manual change removed `cleanUrls: false` or altered archive paths.

Resolution steps:
1. Test the final build URL rather than `localhost`.
2. Review archive generation in `scripts/sync-archive.mjs`.
3. Confirm generated pages exist under the expected archive URL.
4. Check that home page hero actions point to the same routes shown in navigation.

References:
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### Local Search Is Missing or Not Finding Content
Likely cause:
- The page was never rebuilt after adding new Markdown files.
- The file is not reachable from `site/docs`, especially when placed outside the generated archive location.

Resolution steps:
1. Run the development or build script again to execute the archive sync.
2. Verify the file appears under `site/docs/archive`.
3. Keep page titles and headings meaningful because the local search index indexes document content rather than filesystem paths.

Reference:
- [site/.vitepress/config.ts:13-17](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L13-L17)
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)

### Stone Form Does Not Appear or Submit
Likely causes:
- The page does not import `StoneForm.vue`.
- The endpoint environment variable is not set.
- Required consent checkboxes are missing.
- The submission request fails due to HTTP errors or unavailable endpoint.

Resolution steps:
1. Ensure `site/docs/leave-a-stone.md` imports the component.
2. Configure `VITE_STONE_SUBMISSION_ENDPOINT` where the app runs.
3. Require private review confirmation before enabling submission.
4. Inspect browser console for failure messages returned by the submission endpoint.

Reference:
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [site/.vitepress/theme/StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

### Custom Colors or Layout Changes Do Not Render
Likely cause:
- The theme entry is not exporting VitePress’s default theme.
- CSS was edited in the wrong file or is not imported.

Resolution steps:
1. Verify `theme/index.ts` imports and exports the theme.
2. Ensure `custom.css` is imported there.
3. Check browser developer tools for loaded CSS and applied variables.
4. Avoid overriding important VitePress tokens unintentionally; prefer extending defined variables.

References:
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

**Section sources**
- [site/.vitepress/config.ts:5-17](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L5-L17)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)
- [site/.vitepress/theme/StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Conclusion
The VitePress site is intentionally compact. A small configuration file establishes title, description, archive-driven source location, GitHub Pages base path, navigation, search, outline, and footer. A minimal theme extension adds consistent light and dark styling, while the archive sync script keeps the generated archive aligned with the Markdown files at the repository root. The stone submission feature is isolated into a Vue component rendered only where needed and guarded by an optional backend endpoint.

For maintainers, the safest way to evolve the site is to update:
- `site/.vitepress/config.ts` for site identity, navigation, search, and deployment base.
- `site/.vitepress/theme/custom.css` for safe visual customization.
- `site/.vitepress/theme/index.ts` when introducing new theme modules.
- `site/scripts/sync-archive.mjs` when changing how repository Markdown is mirrored into the VitePress archive.
- Page Markdown under `site/docs` for presentation-specific content such as the home page and stone submission instructions.

## Appendices

### Practical How-To Summary

#### Add a New Top-Level Navigation Item
1. Edit `site/.vitepress/config.ts`.
2. Add a navigation object to `themeConfig.nav`.
3. Use a readable `text` and a `.html`-ending `link` while `cleanUrls` is disabled.
4. If visitors should reach the item from the homepage, update `hero.actions` in `site/docs/index.md`.

#### Add a New Archive Page
1. Add Markdown under the repository root in a suitable folder.
2. Run `npm run dev` or `npm run build` so `sync-archive.mjs` copies it into `docs/archive`.
3. Reference it through navigation or other pages using `.html` paths beneath `/archive/`.

#### Configure Search Providers
1. Keep `themeConfig.search.provider` as `local`.
2. Add supported VitePress local search options around that property.
3. For completely different search infrastructure, move outside this VitePress theme configuration.

#### Customize Site Appearance Safely
1. Edit `site/.vitepress/theme/custom.css`.
2. Rework CSS variables for background, brand, and text colors.
3. Keep selectors targeted; avoid global style dumps.
4. Preview both light and dark modes in the development server.

#### Extend the Theme Module Later
1. Create additional theme files under `site/.vitepress/theme`.
2. Modify `theme/index.ts` to import and export a themed VitePress theme object.
3. Register components or override default layouts only if required.

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [site/.vitepress/theme/custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)
- [site/.vitepress/theme/index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [site/package.json:4-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L10)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)