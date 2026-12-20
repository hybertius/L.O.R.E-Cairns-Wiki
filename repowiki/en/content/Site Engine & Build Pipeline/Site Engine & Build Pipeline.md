# Site Engine & Build Pipeline

**Referenced Files in This Document **
- package.json
- sync-archive.mjs
- config.ts
- tsconfig.json
- env.d.ts
- index.ts
- index.md
- leave-a-stone.md
- .gitignore

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction
L.O.R.E. — The Cairns is an informal, narrative archive of observations, reflections, and related material organized as Markdown files across the repository root and several nested directories. The site engine wraps this archive using VitePress so visitors can explore it through navigation, a local page search, and an introductory home page.

At build time, the project runs a synchronization script that mirrors selected Markdown content from the repository into the generated `docs/archive` directory while applying small but important filename and content normalizations. VitePress then compiles those Markdown pages into a static site whose deployment base path points to GitHub Pages under the `lore-cairns` subpath.

This document explains:
- How VitePress configures navigation, search, outline labeling, footer text, clean URLs, and the GitHub Pages base URL.
- What the Node.js archive synchronizer does when copying source Markdown into the VitePress docs layer.
- The Node.js runtime, TypeScript toolchain, and npm scripts involved.
- The full pipeline from source files through the archive generation step to the final published output.
- Platform-specific troubleshooting advice for Windows and other environments.

## Project Structure
The site lives under the `site` directory and follows a conventional layout:

Repository Markdown is synchronized into the archive; the docs, theme, and configuration feed VitePress, whose build produces the published site.

```mermaid
graph TB
  Repo["Repository Root<br/>Markdown source cairns"] --> Script["scripts/sync-archive.mjs"]
  Script --> Archive["site/docs/archive<br/>Generated copy of .md files"]
  Docs["site/docs<br/>Static site pages and frontmatter"] --> VitePress[".vitepress/config.ts<br/>VitePress site configuration"]
  VitePress --> Output[".vitepress/dist<br/>Built static site"]
  Theme[".vitepress/theme/index.ts<br/>Theme entry + custom CSS"] --> VitePress
  Env[".env.d.ts<br/>Node/VitePress environment types"] --> VitePress
  TS["tsconfig.json<br/>TypeScript checking"] --> VitePress
  NPM["package.json<br/>npm scripts and dependencies"] --> Script
```

**Diagram sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [env.d.ts:1-9](https://github.com/hybertius/lore-cairns/blob/main/site/env.d.ts#L1-L9)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)

The generator archive directory is ignored by Git so its contents are not committed; only the source Markdown and build scripts are tracked.

**Section sources**
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Core Components
- **Archive synchronization script:** Mirrors source Markdown into `site/docs/archive` with structural preservation, index normalization, hash substitution, and exclusion of sensitive or generated paths.
- **VitePress site configuration:** Declares site metadata, the VitePress source directory, the GitHub Pages base path, theme-based navigation, local search, outline labels, and footer text.
- **TypeScript configuration:** Enables strict type checking for `.vitepress` configuration and theme files without emitting build artifacts.
- **Environment type declaration:** Adds typed access to optional environment variables expected by VitePress at import time.
- **Theme entry:** Extends VitePress’s default theme and includes a custom stylesheet.
- **npm scripts:** Coordinate the archive sync step before development, type checking, preview, or production builds.

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [env.d.ts:1-9](https://github.com/hybertius/lore-cairns/blob/main/site/env.d.ts#L1-L9)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

## Architecture Overview
The build architecture separates data preparation from static site compilation:

| Stage | Responsibility | Input | Output |
|---|---|---|---|
| Source Archive | Narrative source material kept directly in the repository root. | Repository Markdown | Markdown source files |
| Archive Sync | Copy selected Markdown into `site/docs/archive`, preserving structure while applying normalizations. | Repository root | `site/docs/archive` |
| Type Check | Ensure VitePress-related TypeScript and Vue types validate cleanly. | `.vitepress/*.ts` and related types | Type-check results |
| Site Build | Compile Markdown into HTML, CSS, and client assets. | `site/docs` and `.vitepress/config.ts` | `.vitepress/dist` |
| Deployment | Publish the built directory to GitHub Pages under `/lore-cairns/`. | Dist output | GitHub Pages site URL |

```mermaid
flowchart TD
  Dev["Developer workspace"] --> Sync["Run sync-archive.mjs"]
  Sync --> Archive["docs/archive normalized Markdown"]
  Archive --> Build["VitePress site build"]
  Build --> Dist[".vitepress/dist output"]
  Dist --> Deploy["GitHub Pages /lore-cairns/"]
```

**Diagram sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)

## Detailed Component Analysis

### Archive Synchronization Script
The script is responsible for preparing the Markdown archive used by VitePress. It performs the following operations:

1. Resolves paths relative to the script file, moving upward to locate both the `site` directory and the repository root.
2. Defines `site/docs/archive` as the destination for normalized Markdown files.
3. Removes any existing archive directory recursively.
4. Recreates the archive directory.
5. Traverses every child of the repository root:
   - Skips `.git`, `site`, and `node_modules`.
   - Descends into directories.
   - Copies only `.md` files.
   - Normalizes one special top-level filename: `INDEX.md` becomes `index.md`.
   - Replaces `#` with `-` to avoid ambiguous fragment-like names.
   - Replaces `%23` occurrences in file content with `-` to prevent accidental literal percent-encoded hashes in body content.
   - Preserves relative directory paths under `archive`.

```mermaid
flowchart TD
  Start(["Start synchronization"]) --> Clean["Delete existing docs/archive"]
  Clean --> Create["Create docs/archive directory"]
  Create --> Traverse["Traverse repository root entries"]
  Traverse --> IsGit{"Is .git, site, or node_modules?"}
  IsGit -->|Yes| NextEntry["Skip entry"]
  IsGit -->|No| IsDir{"Is directory?"}
  IsDir -->|Yes| Traverse
  IsDir -->|No| IsMD{"Is .md file?"}
  IsMD -->|No| NextEntry
  IsMD -->|Yes| Normalize["Normalize path and filename"]
  Normalize --> ReplaceHash["Replace # with - in filename"]
  ReplaceHash --> ReplaceContent["Replace %23 with - in content"]
  ReplaceContent --> Write["Write file to archive"]
  Write --> NextEntry
  NextEntry --> MoreEntries{"More entries?"}
  MoreEntries -->|Yes| Traverse
  MoreEntries -->|No| End(["Sync complete"])
```

**Diagram sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

Key implementation characteristics:
- Uses asynchronous filesystem operations, so failures propagate immediately rather than silently accumulating.
- Normalization occurs only on paths and filenames, while replacement inside content targets encoded hash sequences.
- Destination directories are created recursively when needed.
- The script intentionally avoids touching non-Markdown files, keeping the archive focused on VitePress input.

Common normalization effects:
- `INDEX.md` becomes `index.md`, ensuring consistent lowercase naming.
- Embedded hash characters in original file paths become hyphens.
- Literal `%23` sequences inside Markdown bodies are converted into hyphens during sync, matching how a browser might interpret them if treated as percent-encoding.

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### VitePress Configuration
The site configuration defines how VitePress interprets and presents the archive.

| Setting | Value | Purpose |
|---|---|---|
| `title` | `L.O.R.E. — The Cairns` | Browser title and meta information |
| `description` | Descriptive tagline about notes, reflections, jokes, and recurring ideas | SEO description and thematic context |
| `srcDir` | `docs` | Tells VitePress where the source markdown pages live |
| `base` | `/lore-cairns/` | Sets the deployment prefix for GitHub Pages |
| `cleanUrls` | `false` | Keeps explicit `.html` extensions for routes, simplifying linking and archive URL expectations |
| Navigation | Links to start, archive index, and contributor note | Primary site links through the theme |
| Search | Local provider | Client-side page search |
| Outline | Custom label | Page-outline heading label |
| Footer | Custom message | Site-wide footer text |

Important details:
- The archive uses encoded spaces in URLs such as `Start%20Here.html`, matching how generated filenames preserve directory separators.
- Home and visitor-facing routes reside outside `archive`, under `site/docs`.
- `cleanUrls: false` means URLs retain `.html` suffixes, which matters for navigating automatically generated archive links.

**Section sources**
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

### Theme Configuration
The VitePress theme entry extends the default VitePress theme and adds a custom stylesheet. A component referenced from the site’s documentation imports a Vue component from `../.vitepress/theme`, indicating additional theme-level UI exists alongside the minimal theme export shown here.

```mermaid
graph LR
  Entry[".vitepress/theme/index.ts"] --> Default["VitePress DefaultTheme"]
  Entry --> Styles["custom.css"]
  DocsPage["docs/leave-a-stone.md"] --> Component["StoneForm.vue"]
  Component --> Entry
```

**Diagram sources**
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

### TypeScript Tooling Setup
TypeScript is configured to support modern module syntax and bundler resolution. Relevant settings include:

| Option | Meaning |
|---|---|
| `target` | ES2022 execution target |
| `module` | Modern ESNext modules |
| `moduleResolution` | Bundler-friendly module resolution |
| `strict` | Enable strict type checking |
| `skipLibCheck` | Skip library checks for faster validation |
| `noEmit` | Do not emit compiled output; use only for type checking |
| `types` | Include Node, VitePress client, and Vue types |
| `allowImportingTsExtensions` | Allow importing TypeScript files |
| `verbatimModuleSyntax` | Enforce explicit import/export syntax compatibility |
| `include` | Validate `.vitepress` TypeScript/Vue files and the shared env types file |

This setup ensures site configuration and theme files receive IDE diagnostics and CI-safe validation, even though the actual site rendering remains handled by VitePress and Vite internally.

**Section sources**
- [tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [env.d.ts:1-9](https://github.com/hybertius/lore-cairns/blob/main/site/env.d.ts#L1-L9)

### Node.js Runtime Requirements
From the package configuration, the site depends on:

| Item | Version or Constraint | Role |
|---|---:|---|
| `vitepress` | `^1.6.4` | Static site generator |
| `@types/node` | `^26.6.6` | Node.js API type definitions |
| `typescript` | `^6.0.3` | Type checker |
| `vue-tsc` | `^3.3.14` | Vue-aware TypeScript runner used by scripts |
| Vite override | `^6.4.5` | Forces a specific Vite major version |
| ESM module mode | `"type": "module"` | Allows native ESM imports, including the `.mjs` script |

The synchronous script uses only standard Node.js APIs available in the current LTS ecosystem, so no extra Node.js polyfills are required beyond what Vite and the listed packages provide.

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L10)

## Dependency Analysis
The site has three primary dependency layers:

npm scripts run synchronization, type checking, and VitePress. Synchronization uses Node filesystem and path APIs; docs, theme, and configuration feed VitePress, which produces the output.

```mermaid
graph TB
  Scripts["npm scripts<br/>package.json"] --> Sync["sync-archive.mjs"]
  Scripts --> TSC["vue-tsc<br/>TypeScript/Vue type check"]
  Scripts --> VP["VitePress CLI"]
  Sync --> FS["Node fs/promises"]
  Sync --> PATH["Node path"]
  Config[".vitepress/config.ts"] --> VP
  ThemeIndex["theme/index.ts"] --> VP
  DocusPages["site/docs"] --> VP
  VP --> Output[".vitepress/dist"]
```

**Diagram sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)

Coupling observations:
- The sync script has no external third-party dependency and relies only on Node core modules.
- VitePress depends on Vite under the hood, explicitly overridden to `^6.4.5`.
- The theme layer is intentionally thin: the entry file returns the default theme with a CSS augmentation.
- Documentation files under `site/docs` compose both static pages (`index.md`, `leave-a-stone.md`) and dynamically synced content (`docs/archive`).

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)

## Performance Considerations
- **Archive synchronization speed:** The script processes each entry sequentially with async file reads and writes. Large repositories increase IO-bound work linearly with the number of Markdown files and directories.
- **Full regeneration cost:** Every run removes and recreates `docs/archive`. This is reliable but may be slower on large archives because all content is copied rather than compared incrementally.
- **VitePress dev performance:** The development command first runs sync, then starts VitePress. On large source trees, initial dev startup should account for this upfront cost.
- **Type checking overhead:** Running `vue-tsc --noEmit` before building validates types without generating TypeScript output, but strict mode still parses configuration files extensively.
- **Clean URLs disabled:** Keeping `.html` in URLs avoids server fallback logic and makes generated routes easier to reason about for an archive-heavy site.

Optimization opportunities:
- Add incremental synchronization to skip unchanged files after an initial full copy.
- Parallelize directory traversal and write operations if the repository grows significantly larger than its current size.
- Separate cleanup and recreation of `docs/archive` into a dry-run mode useful for diagnostic logging.
- Cache excluded patterns once instead of testing them per entry, although the current set is very small.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Common Synchronization Failures

| Symptom | Likely Cause | Resolution |
|---|---|---|
| `docs/archive` disappears between steps | Script deletes and recreates the directory on every run. | Treat archive regeneration as expected behavior; never edit it by hand. |
| Some Markdown does not appear in the site | File is not Markdown, is inside a skipped folder, or has encoding errors. | Confirm the file ends with `.md`, is outside `.git`, `site`, and `node_modules`, and has readable UTF-8 content. |
| Top-level index link fails | Original file is named `INDEX.md` and was normalized to lowercase. | Rely on VitePress-generated routing after sync; confirm archive contains `index.md`. |
| Paths containing `#` render unexpectedly | Hash characters are replaced with hyphens. | Update internal links to match the normalized archive paths. |
| Content contains literal `%23` and appears altered | The script replaces `%23` with `-` in file bodies. | If intentional, restore original encoding outside the build pipeline; otherwise treat it as expected normalization. |

**Section sources**
- [sync-archive.mjs:12-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L42)

### File Permission Issues

On all platforms, the script requires:
- Read access to source Markdown in the repository root.
- Read/execute access to traverse directories.
- Write access to delete and create `site/docs/archive`.
- Ability to recursively recreate intermediate directories beneath the archive destination.

Typical symptoms include permission-denied errors from `rm`, `mkdir`, or `writeFile`. Fix these by:
- Verifying ownership of `site/docs/archive`.
- Checking for read-only mounts or network drives that reject recursive deletion.
- Ensuring no open handles lock files inside the archive during builds.
- Using a terminal session with sufficient permissions on Windows, macOS, and Linux.

**Section sources**
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)
- [sync-archive.mjs:12-26](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L26)

### Git Workspace Edge Cases

| Scenario | Behavior | Guidance |
|---|---|---|
| Source files are untracked or staged | Sync reads the working tree, not a Git commit snapshot. | Run the script from the same workspace state you want published. |
| Submodules exist | Sync traverses subdirectories unless explicitly skipped. | Avoid placing critical submodule artifacts into paths that could interfere with archive writing, or add ignore rules inside relevant subpaths. |
| Symlinks exist | The script inspects `dirents`; symlink behavior depends on underlying filesystem. | Test symlinks locally and verify they resolve correctly to Markdown files. |
| Case-sensitive vs case-insensitive filesystems | Windows and macOS often mask case differences. | Normalize filenames consistently to avoid duplicate or missing pages across platforms. |
| Special characters in paths | Hashes are normalized; percent-encoded hashes in content are also normalized. | Prefer simple ASCII names for predictable routing. |

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### npm Script Confusion

| Command | What Happens | When to Use |
|---|---|---|
| `npm run dev` | Runs sync, then launches VitePress development server. | Active editing and iterative site previews. |
| `npm run build` | Runs sync, runs TypeScript type checks, then builds the production site. | Release or CI-style builds. |
| `npm run preview` | Starts a local preview server over the existing `.vitepress/dist` output. | Inspect already built static output without rebuilding. |
| `npm run typecheck` | Validates `.vitepress` types without running VitePress. | Fast pre-commit or editor integration checks. |

Important notes:
- `build` and `typecheck` both invoke Vue-aware TypeScript checking through `vue-tsc`, configured via `tsconfig.json`.
- Because `dev` also runs sync, changing source Markdown requires restarting dev if you need fresh regenerated content.
- The archive is intentionally not committed; it is derived output.

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)

## Conclusion
The L.O.R.E. — The Cairns site engine treats the repository’s Markdown archive as source truth and uses a small, robust Node.js synchronization step to prepare that archive for VitePress. VitePress then renders navigation, local search, outlines, and a themed landing experience around that content, publishing it under a GitHub Pages base path.

The design balances simplicity and safety:
- The archive sync is deterministic, isolated from VitePress internals, and focused only on Markdown.
- VitePress configuration stays declarative, declaring title, base path, navigation, search, outline, and footer.
- TypeScript tooling provides compile-time safety for site configuration and theme files without adding build artifacts.
- Ignored generated outputs make the repository easy to share while letting developers regenerate sites reliably.

For most users, the recommended workflow is to edit repository Markdown, run `npm run build` or `npm run dev`, inspect the generated archive under `docs/archive`, and verify VitePress pages navigate correctly through the curated cairn paths.

[No sources needed since this section summarizes without analyzing specific files]