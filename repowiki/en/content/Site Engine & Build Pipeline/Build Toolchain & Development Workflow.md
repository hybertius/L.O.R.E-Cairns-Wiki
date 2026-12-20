# Build Toolchain & Development Workflow

**Referenced Files in This Document**   
- site/package.json
- site/package-lock.json
- site/tsconfig.json
- site/.vitepress/config.ts
- site/scripts/sync-archive.mjs
- .github/workflows/deploy-site.yml
- .github/copilot-instructions.md

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Development Workflow](#development-workflow)
8. [Environment Setup](#environment-setup)
9. [Performance Considerations](#performance-considerations)
10. [Troubleshooting Guide](#troubleshooting-guide)
11. [CI/CD and GitHub Workflows](#cicd-and-github-workflows)
12. [Conclusion](#conclusion)

## Introduction
This document describes the Node.js build toolchain for the L.O.R.E. Cairns website. The project is a static VitePress site whose content source is curated Markdown at the repository root, with generated documentation under `site/docs/archive`. Type checking uses TypeScript and Vue compiler integration via `vue-tsc`. Development consists of synchronizing Markdown into the archive directory, then building or previewing with VitePress. Production builds are deployed to GitHub Pages by GitHub Actions.

The workflow treats root-level Markdown as the canonical archive. The generated archive under `site/docs/archive` should not be edited by hand; it is regenerated before development and production builds by an ESM Node.js synchronization script.

## Project Structure
At a high level, the build toolchain lives under `site/`:

| Area | Responsibility |
| --- | --- |
| `site/package.json` | Defines scripts, dependencies, and dependency overrides for the VitePress toolchain. |
| `site/tsconfig.json` | Configures TypeScript compilation options for VitePress sources and Vue types. |
| `site/.vitepress/config.ts` | Defines site title, description, navigation, base path, URL format, and theme configuration consumed by VitePress. |
| `site/scripts/sync-archive.mjs` | Synchronizes root Markdown into `site/docs/archive`, handling directories, file filtering, path normalization, and link cleanup. |
| `.github/workflows/deploy-site.yml` | Builds the site on the `main` branch using Node.js 22 and publishes the generated VitePress output to GitHub Pages. |
| `.github/copilot-instructions.md` | Provides maintainability guidance, command summaries, deployment behavior, and safety rules for contributors and AI assistants. |

Root Markdown flows through synchronization into the archive. Site pages and configuration feed VitePress, and CI publishes the resulting output.

```mermaid
graph TB
    RootArchive["Repository-root Markdown<br/>Canonical archive"] --> SyncScript["scripts/sync-archive.mjs<br/>Generates docs/archive"]
    SyncScript --> GeneratedArchive["site/docs/archive/<br/>Regenerated files"]
    DocsPages["site/docs/*.md<br/>Handwritten pages"] --> VPConfig[".vitepress/config.ts<br/>VitePress configuration"]
    VPConfig --> VitePress["VitePress build/dev"]
    TSCfg["tsconfig.json<br/>TypeScript/Vue compiler config"] --> TSCheck["vue-tsc type-check"]
    VPConfig --> Dist[".vitepress/dist<br/>Static site output"]
    GHActions[".github/workflows/deploy-site.yml"] --> VitePress
    Copilot[".github/copilot-instructions.md"] --> RootArchive
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [.github/workflows/deploy-site.yml:1-59](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L1-L59)
- [.github/copilot-instructions.md:1-31](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L1-L31)

## Core Components
The toolchain has four core pieces:

1. **Package definition and scripts** in [`site/package.json`](https://github.com/hybertius/lore-cairns/blob/main/site/package.json):
   - `dev`: runs archive synchronization and starts the VitePress development server.
   - `build`: synchronizes the archive, performs Vue and TypeScript type checking without emitting JavaScript, and builds the production site.
   - `preview`: serves the built site locally for final inspection.
   - `typecheck`: performs standalone type checking with `vue-tsc`.

2. **Synchronization script** [`scripts/sync-archive.mjs`](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs):
   - Removes and recreates `site/docs/archive`.
   - Recursively walks the repository root.
   - Copies Markdown files while skipping `node_modules`, `.git`, and `site`.
   - Normalizes paths and sanitizes `%23` sequences so VitePress can handle them reliably.

3. **TypeScript and Vue compiler configuration** [`tsconfig.json`](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json):
   - Targets ES2022 and uses the Bundler module resolution strategy suitable for modern build tools.
   - Enables strict checks, disables emission, and includes VitePress client types, Node types, and Vue types.
   - Allows importing TypeScript extensions from VitePress configuration and enforces verbatim module syntax.

4. **VitePress configuration** [`site/.vitepress/config.ts`](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts):
   - Sets the site name, description, source directory, base path, clean URLs flag, navigation links, search provider, outline label, and footer text.

**Section sources**
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

## Architecture Overview
The complete processing model integrates content synchronization, type checking, documentation building, and CI-based publishing.

The command sequence synchronizes the archive, runs type checks, builds or previews the site, and deploys it through CI.

```mermaid
sequenceDiagram
    participant Author as "Author"
    participant NPM as "npm scripts"
    participant Sync as "sync-archive.mjs"
    participant TS as "vue-tsc"
    participant VP as "VitePress"
    participant Dist as ".vitepress/dist"
    participant CI as "GitHub Actions"

    Author->>NPM: Run dev / build / preview / typecheck
    alt development or full build
        NPM->>Sync: Execute archive synchronization
        Sync-->>NPM: Generate site/docs/archive
    end
    alt build or typecheck
        NPM->>TS: Run vue-tsc type check
        TS-->>NPM: Type-check result
    end
    alt build or preview
        NPM->>VP: Start build or local preview
        VP-->>Dist: Generate static assets
    end
    CI->>NPM: Install dependencies from package-lock.json
    CI->>NPM: Run full build
    CI->>Dist: Upload artifacts and deploy to GitHub Pages
```

**Diagram sources**
- [site/package.json:5-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L20)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [.github/workflows/deploy-site.yml:1-59](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L1-L59)

## Detailed Component Analysis

### Script Pipeline
The scripts form a consistent pipeline:

| Script | Archive sync | Type checking | VitePress operation | Typical use |
| --- | ---: | ---: | --- | --- |
| `dev` | Yes | No | Start development server | Local interactive development |
| `build` | Yes | Yes | Build production site | Full validation and artifact creation |
| `preview` | No | No | Serve built output | Inspect a completed build |
| `typecheck` | No | Yes | None | Incremental type validation |

A typical author flow adds root Markdown and runs either `dev` or `typecheck`; a maintainer preparing for release should run the full `build` because it validates both generated content and VitePress/Vue types before creating the deployment artifact.

The dev, typecheck, preview, and full-build paths run different combinations of synchronization, type checking, and VitePress tasks.

```mermaid
flowchart TD
    Start([npm script]) --> DevOrBuild{"Script is dev?"}
    DevOrBuild -->|Yes| RunDev["Run sync-archive.mjs<br/>Start vitepress dev"]
    DevOrBuild -->|No| CheckType{"Script is typecheck?"}
    CheckType -->|Yes| TypeCheck["Run vue-tsc"]
    CheckType -->|No| CheckPreview{"Script is preview?"}
    CheckPreview -->|Yes| Preview["Run vitepress preview"]
    CheckPreview -->|No| FullBuild["Run sync-archive.mjs<br/>Run vue-tsc<br/>Run vitepress build"]
    RunDev --> End([Exit or watch])
    TypeCheck --> End
    Preview --> End
    FullBuild --> End
```

**Diagram sources**
- [site/package.json:5-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L13)

**Section sources**
- [site/package.json:5-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L13)
- [.github/copilot-instructions.md:19-31](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L19-L31)

### Archive Synchronization Algorithm
`snap-archive.mjs` follows this logic:

The synchronizer creates the archive, walks repository files while skipping excluded directories, filters Markdown, normalizes paths, and writes the output.

```mermaid
flowchart TD
    Entry(["Import filesystem/path/url helpers"]) --> ComputePaths["Compute script directory,<br/>site directory,<br/>repository root,<br/>archive output directory"]
    ComputePaths --> CleanArchive["Remove existing docs/archive"]
    CleanArchive --> CreateDir["Create empty docs/archive"]
    CreateDir --> CopyMarkdown["Start recursive copyMarkdown(root)"]
    CopyMarkdown --> ReadEntries["Read directory entries"]
    ReadEntries --> FilterSkip{"Name is .git, site, node_modules?"}
    FilterSkip -->|Yes| NextEntry["Continue to next entry"]
    FilterSkip -->|No| CheckIsDir{"Entry is directory?"}
    CheckIsDir -->|Yes| Recursive["Recurse into subdirectory"]
    CheckIsDir -->|No| CheckFile{"Entry is regular file?"}
    CheckFile -->|No| NextEntry
    CheckFile -->|No| LowerName{"Lowercased name ends with .md?"}
    LowerName -->|No| NextEntry
    LowerName -->|Yes| ResolveRelative["Resolve relative path from repository root"]
    ResolveRelative --> NormalizePath{"Is original path INDEX.md?"}
    NormalizePath -->|Yes| ToIndex["Map to index.md"]
    NormalizePath -->|No| ReplaceHash["Replace # with - in path"]
    ToIndex --> Sanitize["Sanitize %23 links by replacing with -"]
    ReplaceHash --> Sanitize
    Sanitize --> CreateDir2["Create destination parent directory"]
    CreateDir2 --> WriteFile["Write normalized markdown content"]
    WriteFile --> NextEntry
    NextEntry --> ReadEntries
    ReadEntries --> Done(["All Markdown copied"])
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

Key behaviors to notice:

- The archive is cleared before regeneration, which makes the script idempotent.
- Only Markdown files are copied, making non-document data safe from accidental inclusion.
- Path normalization prevents hash fragments from interfering with routes.
- Link hygiene replaces encoded hashes so downstream navigation remains stable.
- Excluded directories prevent accidentally copying the generated site and package manager artifacts.

**Section sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### VitePress Site Configuration
The VitePress configuration defines:

- **Site identity**: Title and description.
- **Source layout**: Content is read from `docs/`, aligning with VitePress conventions.
- **Routing baseline**: Uses `/lore-cairns/` as the base route.
- **URL shape**: Disables clean URLs, which produces `.html` routes that match existing navigation links.
- **Navigation**: Includes links such as “Start Here,” “Index,” and “Leave a Stone.”
- **Search**: Enables local search within the static site.
- **Outline**: Labels page headings.
- **Footer**: Displays a navigation-friendly message.

These settings determine how generated archive pages appear after VitePress processes them and how users navigate between curated pages and the synchronized cairns.

**Section sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

### TypeScript and Vue Compiler Integration
The TypeScript configuration targets a modern runtime module system while remaining aligned with VitePress expectations:

| Option | Meaning |
| --- | --- |
| `target: "ES2022"` | Selects output compatibility compatible with contemporary browsers and Node.js environments used by VitePress. |
| `module: "ESNext"` | Keeps dynamic and advanced module behavior appropriate for bundler-driven toolchains. |
| `moduleResolution: "Bundler"` | Chooses bundler-style resolution instead of classic Node.js resolution. |
| `strict: true` | Enables comprehensive type checking for safer documentation tooling. |
| `skipLibCheck: true` | Avoids excessive type validation across third-party library declaration files. |
| `noEmit: true` | Uses TypeScript as a checker rather than a code generator. |
| `types` array | Brings in Node, VitePress client, and Vue type definitions needed for site scripts and configuration. |
| `allowImportingTsExtensions` | Supports `.ts` imports commonly used in VitePress configuration. |
| `verbatimModuleSyntax` | Enforces precise import/export usage preferred by modern tooling. |
| `include` pattern | Restricts type checking to VitePress configuration files, Vue component types expected by the toolchain, and environment declarations. |

Because `noEmit` is enabled, the build does not produce TypeScript outputs directly. Type checking acts as a quality gate before VitePress generates the static site.

**Section sources**
- [site/tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)

## Dependency Analysis
The project declares its toolchain through npm metadata. All documented build packages are listed as development dependencies.

| Dependency | Role | Notes |
| --- | --- | --- |
| `typescript` | TypeScript compiler integration | Version pinned in `package.json`; lockfile pins exact installed resolution during builds. |
| `vue-tsc` | Vue-aware TypeScript compiler driver | Invoked explicitly for type checking in development and production pipelines. |
| `vitepress` | Static documentation framework and builder | Used as both a development dependency here and the effective production build framework. |
| `@types/node` | Node.js type definitions | Required by the ESM synchronization script’s runtime types. |
| `overrides.vite` | Dependency override | Forces VitePress’ internal Vite dependency to a compatible version. |

The presence of `package-lock.json` means installs and CI builds should use lockfile-based operations rather than ad hoc updates, preserving deterministic dependency resolution.

package.json declares TypeScript, vue-tsc, VitePress, Node types, and a Vite override as the project's build dependencies.

```mermaid
graph LR
    PackageJson["site/package.json"] --> TS["typescript"]
    PackageJson --> VueTSC["vue-tsc"]
    PackageJson --> VP["vitepress"]
    PackageJson --> NodeTypes["@types/node"]
    PackageJson --> Override["overrides > vite"]
```

**Diagram sources**
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [site/package-lock.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package-lock.json#L1-L20)

**Section sources**
- [site/package.json:5-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L20)
- [site/package-lock.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package-lock.json#L1-L20)

## Development Workflow
This section explains how to work with new cairns and iterate locally.

### Adding a New Cairn
1. Add the Markdown file under the appropriate location in the repository-root archive.
2. Update the root navigation map where discoverability requires it.
3. Run the development workflow to verify both synchronization and VitePress behavior.
4. If only type correctness matters, run the typecheck script separately.
5. Before publishing, run the full build and inspect the preview.

Important rule: do not make lasting edits under `site/docs/archive`. Those files exist because the synchronization script regenerates them, and manual changes will be overwritten.

### Local Command Summary

| Task | Command | Effect |
| --- | --- | --- |
| Install dependencies | `npm ci` | Reinstalls dependencies using `package-lock.json`. |
| Start development | `npm run dev` | Generates the archive and starts VitePress with hot reloading. |
| Type-check site sources | `npm run typecheck` | Runs `vue-tsc` without building or writing output. |
| Build production site | `npm run build` | Generates archive, type-checks, and builds VitePress output. |
| Preview published output | `npm run preview` | Serves `.vitepress/dist` locally. |

### Route and Base Path Awareness
The VitePress configuration uses a non-clean URL style and sets a project-scoped base path. Existing navigation therefore uses explicit `.html` routes under the configured base. When adding new archived content, treat source-relative links as authoritative; after synchronization, the resulting routes depend on the normalized archive layout and the configured base.

Editing root Markdown leads to archive synchronization and VitePress development; preview displays the built site.

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant Repo as "Root Markdown"
    participant Sync as "sync-archive.mjs"
    participant VPDev as "VitePress dev"
    participant Preview as "Local preview"

    Dev->>Repo: Add or edit cairn Markdown
    Dev->>VPDev: npm run dev
    VPDev->>Sync: Regenerate archive before start
    Sync-->>VPDev: Fresh site/docs/archive
    VPDev-->>Dev: Interactive development experience
    Dev->>Preview: npm run preview
    Preview-->>Dev: Static build result
```

**Diagram sources**
- [site/package.json:5-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L13)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

**Section sources**
- [site/package.json:5-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L13)
- [site/.vitepress/config.ts:4-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L4-L25)
- [.github/copilot-instructions.md:6-27](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L6-L27)

## Environment Setup
### Node.js
Use the Node.js version compatible with the toolchain. The public automation explicitly runs with Node.js 22. For best results locally, install a Node.js version close to that supported by the dependency tree.

### Package Manager
Always install using the lockfile to match CI behavior. Prefer `npm ci` for deterministic installation, especially when preparing builds or troubleshooting dependency mismatches.

### Windows Considerations
Contributor instructions note that PowerShell may require `npm.cmd` if the plain shell wrapper is unavailable. This affects running any of the documented scripts.

### Local vs Public Environment
Site submission behavior is controlled by an external endpoint value exposed to the browser. `.env.local` exists for local experimentation but must not contain credentials or private inbox information. Never place secrets in `VITE_*` variables, repository files, or public documentation.

**Section sources**
- [site/package-lock.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package-lock.json#L1-L20)
- [.github/workflows/deploy-site.yml:17-46](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L17-L46)
- [.github/copilot-instructions.md:19-31](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L19-L31)

## Performance Considerations
- The synchronization script removes and recreates the archive directory before every operation, guaranteeing accuracy at the cost of repeated filesystem work.
- Running the development server first executes archive synchronization before starting VitePress, which avoids stale archive state but adds startup latency.
- Type checking adds additional validation time because `vue-tsc` parses Vue components and checks against multiple type definitions.
- Using `typecheck` alone avoids a full build when only type correctness needs verification.
- A locked dependency tree reduces reinstall time and avoids unexpected dependency changes across environments.

## Troubleshooting Guide

### Dependency Conflicts or Installation Failures
**Symptoms:** `npm ci` fails, dependencies resolve incorrectly, or Vite-related modules report incompatibility.

**Likely causes:**
- Installing without the lockfile.
- A newer or incompatible Node.js version.
- A corrupted or missing `node_modules`.

**Remediation:**
1. Delete `node_modules` and `package-lock.json` state only if necessary; normally keep the lockfile committed.
2. Run `npm ci` from `site/`.
3. Confirm Node.js matches the CI configuration closely.
4. If Vite is involved indirectly, verify that the declared override for Vite resolves consistently with the rest of the dependency graph.

**Section sources**
- [site/package.json:5-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L20)
- [site/package-lock.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package-lock.json#L1-L20)
- [.github/workflows/deploy-site.yml:22-34](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L22-L34)

### Stale or Missing Archived Cairns
**Symptoms:** A newly added root Markdown file is not visible under the archive, or an old removed file persists.

**Likely causes:**
- Editing or committing the generated `site/docs/archive` manually.
- Rerunning commands from the wrong directory.
- Unexpected file names that are not Markdown.
- Hash fragments inside filenames causing unexpected routing after generation.

**Remediation:**
1. Ensure the file exists under the repository-root archive.
2. Use the proper npm script so synchronization runs automatically.
3. Remove any accidental permanent edits under `site/docs/archive`; regenerate it using the development or build script.
4. Avoid filenames containing character sequences that become problematic after the synchronization script’s normalization step.
5. Update the repository-root navigation map when the cairn needs to be discoverable.

**Section sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [.github/copilot-instructions.md:6-17](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L6-L17)

### TypeScript Compilation Errors
**Symptoms:** `vue-tsc` reports errors even though the site renders correctly in the browser.

**Likely causes:**
- Invalid VitePress configuration types.
- Incorrect references to Vue APIs.
- Missing or incompatible Node.js type definitions.
- Import patterns not allowed by `verbatimModuleSyntax`.

**Remediation:**
1. Run `npm run typecheck` to isolate type issues without a full build.
2. Verify imports in `.vitepress/config.ts` and other included sources conform to the configured TypeScript options.
3. Keep `@types/node`, `typescript`, `vitepress`, and `vue-tsc` versions consistent with those in the lockfile.
4. Avoid assumptions about untyped third-party exports unless you control their types or intentionally enable less strict behavior.

**Section sources**
- [site/tsconfig.json:1-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L1-L14)
- [site/package.json:9-19](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L9-L19)

### Vue Template Type Checking Failures
**Symptoms:** Errors related to Vue templates, props, bindings, or imported components during type checking.

**Likely causes:**
- Mismatch between template usage and declared component or prop shapes.
- Missing Vue types due to misconfigured include patterns.
- Changes that break inferred prop typing in custom components.

**Remediation:**
1. Run `npm run typecheck` so failures highlight whether they originate from TypeScript/Vue type checking.
2. Confirm the project’s include paths still capture expected `.vue` and `.ts` files through the VitePress configuration tree.
3. Inspect component definitions and template usage together rather than assuming a rendering problem.
4. If a third-party library lacks accurate types, decide explicitly whether to suppress library-wide checks (already enabled via `skipLibCheck`) or provide targeted fixes.

**Section sources**
- [site/tsconfig.json:3-14](https://github.com/hybertius/lore-cairns/blob/main/site/tsconfig.json#L3-L14)
- [site/package.json:9-19](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L9-L19)

### Preview Shows Old Routes or Broken Links
**Symptoms:** Navigation links do not resolve as expected after synchronization or route changes.

**Likely causes:**
- Changed VitePress base path or URL formatting.
- Updated archive path normalization.
- Relative links pointing to deprecated or remapped archive locations.

**Remediation:**
1. Run the full build to validate generated routes.
2. Compare navigation links to the configured base path and `.html` routing behavior.
3. Test archive links through both the generated preview and the final published URL.
4. Remember that archive paths are derived from the repository-root structure after normalization.

**Section sources**
- [site/.vitepress/config.ts:4-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L4-L25)
- [site/scripts/sync-archive.mjs:6-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L6-L42)

## CI/CD and GitHub Workflows
GitHub Actions performs automated site deployment on pushes to `main` and supports manual trigger execution.

### Deployment Flow
A push or manual trigger checks out the repo, configures Pages and Node, installs dependencies, builds the site, uploads the artifact, and deploys it.

```mermaid
flowchart TD
    Push["Push to main or manual workflow"] --> Checkout["Checkout repository"]
    Checkout --> PagesConfig["Configure GitHub Pages"]
    PagesConfig --> SetNode["Set up Node.js 22"]
    SetNode --> Install["Install dependencies with npm ci"]
    Install --> Build["Run full build"]
    Build --> Artifact["Upload VitePress dist"]
    Artifact --> Deploy["Deploy to GitHub Pages"]
```

**Diagram sources**
- [.github/workflows/deploy-site.yml:1-59](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L1-L59)

### Key CI Behavior
- **Trigger branches**: `main`.
- **Manual trigger**: Supported through workflow dispatch.
- **Node.js version**: 22.
- **Dependency cache**: npm cache is used with the lockfile path scoped to `site/package-lock.json`.
- **Working directory**: Dependencies are installed and built inside `site/`.
- **Full validation**: The CI step calls the same `npm run build` script used by developers, which includes archive synchronization and type checking.
- **Deployment target**: The `site/.vitepress/dist` directory is uploaded as the Pages artifact.
- **Environment scope**: The deployment job attaches to the `github-pages` environment and uses a deployment ID token.

**Section sources**
- [.github/workflows/deploy-site.yml:1-59](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L1-L59)
- [.github/copilot-instructions.md:24-31](https://github.com/hybertius/lore-cairns/blob/main/.github/copilot-instructions.md#L24-L31)

## Conclusion
The L.O.R.E. Cairns toolchain combines a straightforward content model with predictable build and type-checking steps. Root Markdown is authoritative; `site/docs/archive` is generated; VitePress formats and publishes the site; TypeScript and Vue type checking enforce correctness before production builds. Maintainers should follow the documented scripts, preserve the configured base path and URL behavior, and rely on `npm run build` as the primary validation command for both local previews and CI-driven deployments.