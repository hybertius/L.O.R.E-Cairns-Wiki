# Archive Build Pipeline and Synchronization

**Referenced Files in This Document**
- sync-archive.mjs
- config.ts
- .gitignore
- package.json

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Maintenance and Migration Notes](#maintenance-and-maintenance-notes)
10. [Conclusion](#conclusion)

## Introduction

This document explains the **Archive Build Pipeline and Synchronization** system used to publish a static documentation site with VitePress from an authoritative root archive containing Markdown notes, reflections, diagrams, and experimental entries. The repository is organized as a literary/observational site rather than a traditional product website: the top-level directory contains source collections, while the `site/` subdirectory contains the VitePress application, build scripts, configuration, and generated output.

The synchronization script converts all Markdown files from the repository root into the generated `site/docs/archive/` directory. VitePress then treats that directory as its documentation source, rendering each collection and note as a navigable static page.

The central design principle is clear separation between:
- **Authoritative source archive**: the repository root containing Markdown collections.
- **Generated archive mirror**: `site/docs/archive/`, produced by the sync script and ignored by Git so it stays out of version control but remains available locally and during builds.

This architecture keeps the static-site pipeline repeatable, deterministic, and safe to re-run.

## Project Structure

At a high level, two spaces work together:

| Area | Responsibility |
| --- | --- |
| Repository root | Authoritative collection of Markdown and text-based notes |
| `site/` | VitePress application, configuration, scripts, typechecking, and generated cache/dist directories |
| `site/docs/` | Documentation source consumed by VitePress; includes manually authored pages plus generated `archive/` content |
| `site/scripts/` | Node-based sync and build helpers |
| `site/.vitepress/` | VitePress configuration, cache, build artifact staging, and theme assets |

```mermaid
graph TB
  RepoRoot["Repository Root<br/>Authoritative Markdown collections"]
  Script["sync-archive.mjs<br/>Synchronization script"]
  ArchiveOutput["site/docs/archive/<br/>Generated archive mirror"]
  SiteDocs["site/docs/<br/>VitePress documentation source"]
  Config[".vitepress/config.ts<br/>Navigation, search, base path"]
  Package["package.json<br/>Build and development scripts"]
  GitIgnore[".gitignore<br/>Ignores generated output and caches"]
  VitePress["VitePress Static Site Builder"]

  RepoRoot --> Script
  Script --> ArchiveOutput
  ArchiveOutput --> SiteDocs
  SiteDocs --> Config
  SiteDocs --> VitePress
  Package --> Script
  Package --> VitePress
  GitIgnore -.-> ArchiveOutput
  GitIgnore -.-> VitePress
```

**Diagram sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

### What Is Generated vs Authoritative

| Path | Managed By | Version-Controlled? | Purpose |
| --- | --- | --- | --- |
| Repository root Markdown files | Authors or maintainers directly | Yes | Authoritative archive |
| `site/docs/index.md` | Manual documentation | Yes | Entry page outside generated archive |
| `site/docs/leave-a-stone.md` | Manual documentation | Yes | Contributor instruction page |
| `site/docs/archive/*` | Sync script | No (ignored) | Transformed copy of the root archive for VitePress |
| `site/.vitepress/cache` and `site/.vitepress/dist` | VitePress internals | No (ignored) | Build artifacts and search/index caches |

**Section sources**
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)

## Core Components

There are two main components in this pipeline:

1. **Sync Script (`site/scripts/sync-archive.mjs`)**  
   Traverses the repository root, filters Markdown-only files, normalizes filenames, replaces internal hash-like fragments with dashes, and writes the result under `site/docs/archive/`.

2. **VitePress Configuration (`site/.vitepress/config.ts`)**  
   Declares site metadata, navigation links pointing into `/archive/`, local search, outline labels, footer message, and the published base path.

Additional supporting concerns come from:
- `package.json`: npm scripts coordinating sync + typecheck + VitePress development and production builds.
- `.gitignore`: Keeps generated cache and build output out of version control.

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)

## Architecture Overview

The pipeline is synchronous and stateless at runtime. It does not preserve timestamps, comments outside Markdown, non-Markdown attachments, or original capitalization for special names like `INDEX.md`. Instead, it produces a normalized, searchable snapshot suitable for a static site builder.

```mermaid
sequenceDiagram
  participant Dev as "Developer"
  participant NPM as "npm scripts"
  participant Script as "sync-archive.mjs"
  participant FS as "Filesystem"
  participant VP as "VitePress"

  Dev->>NPM: Run "dev" or "build"
  NPM->>Script: Execute Node script
  Script->>FS: Delete existing archive output
  Script->>FS: Create empty archive output directory
  loop Recursive traversal of repository root
    Script->>FS: Read entry
    alt Directory
      Script->>Script: Recurse
    else Non-Markdown file
      Script->>Script: Skip
    else Markdown file
      Script->>FS: Resolve relative path
      Script->>Script: Normalize filename and replace hashes
      Script->>FS: Write transformed Markdown
    end
  end
  Script-->>NPM: Completed synchronization
  alt Development mode
    NPM->>VP: Start dev server
  else Production mode
    NPM->>VP: Type-check and build
  end
  VP-->>Dev: Local site preview or built artifact
```

**Diagram sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [package.json:6-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L6-L13)

## Detailed Component Analysis

### Synchronization Script

The sync script performs five key responsibilities:

| Step | Behavior | Reason |
| --- | --- | --- |
| Resolve paths | Calculates script directory, site directory, repository root, and archive output location | Keeps inputs consistent regardless of working directory |
| Clean output | Removes `site/docs/archive/` recursively before rebuilding | Prevents stale content, deleted files remaining, and old fragments surviving renames |
| Traverse recursively | Walks every directory starting at the repository root | Preserves the author’s collection structure |
| Filter files | Ignores `.git`, `site`, and `node_modules`; skips non-files and non-`.md` files | Avoids building generated directories, dependencies, or binary/non-document content |
| Normalize and write | Converts `INDEX.md` to lowercase, replaces `#` and `%23` with dashes, then writes UTF-8 Markdown | Prevents fragment interpretation issues and URL-safe filenames |

#### File Processing Rules

| Source Rule | Output Rule | Explanation |
| --- | --- | --- |
| `INDEX.md` | `index.md` | Ensures canonical index naming instead of treating uppercase forms inconsistently |
| Any `#` in relative path | Dashed replacement | Prevents URLs with hashes being treated as HTML fragments |
| `%23` inside file content | Replaced with `-` | Normalizes percent-encoded hash fragments present in text content |
| Directories | Preserved exactly | Maintains collection grouping and browsing hierarchy |
| File contents | UTF-8 text, processed only as described | Leaves Markdown formatting intact except for the explicit transformation |

#### Error Boundaries and Assumptions

| Area | Current Behavior | Practical Impact |
| --- | --- | --- |
| Missing output directory | Created automatically | Safe re-runs |
| Existing output directory | Deleted and recreated | Can remove unintended leftover files; requires write permission |
| Invalid file read | Unhandled rejection by `readFile` | Stops synchronization on corrupted or unreadable files |
| Invalid write path | Unhandled error | Stops pipeline when permissions or filesystem limits prevent writing |

```mermaid
flowchart TD
  Start["Start sync-archive.mjs"] --> Resolve["Resolve repository root and archive output"]
  Resolve --> Clean["Delete existing archive output"]
  Clean --> InitDir["Create empty archive output"]
  InitDir --> Traverse["Read repository-root entries"]
  Traverse --> Select{"Entry is allowed?"}
  Select -->|.git / site / node_modules| Traverse
  Select -->|Directory| Recurse["Recurse into directory"]
  Recurse --> Traverse
  Select -->|Not file| Traverse
  Select -->|Not .md| Traverse
  Select -->|Markdown file| Prepare["Compute output-relative path"]
  Prepare --> Normalize["Convert INDEX.md and replace hash fragments"]
  Normalize --> EnsurePath["Ensure destination directory exists"]
  EnsurePath --> Transform["Read file, replace %23 with dash"]
  Transform --> Write["Write destination file"]
  Write --> Traverse
  Traverse --> Done["Sync complete"]
```

**Diagram sources**
- [sync-archive.mjs:8-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L8-L42)

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### VitePress Configuration

The configuration defines how VitePress presents the generated archive alongside manual pages under `site/docs/`.

| Setting | Value or Effect | Importance |
| --- | --- | --- |
| `title` | `L.O.R.E. — The Cairns` | Site identity shown in browser titles and metadata |
| `description` | Human-readable description of the site | Useful for SEO and previews |
| `srcDir` | `docs` | Tells VitePress to treat `site/docs/` as documentation source |
| `base` | `/lore-cairns/` | Prepends this path to all URLs for deployment under a subpath |
| `cleanUrls` | `false` | Uses explicit `.html` extensions in URLs; matches navigation links |
| Navigation | Links to archive entries and static docs | Guides visitors to top-level guidance and index |
| Search provider | `local` | Builds client-side search indexes using the rendered documents |
| Outline label | `On this page` | Controls section headings sidebar labeling |
| Footer message | Encourages exploration | Adds site branding and tone |

#### Navigation Behavior

The navigation array points readers to:
- An archive start guide
- A generated archive index
- A manually authored contributor page outside the generated archive

Because `cleanUrls` is false and the base is `/lore-cairns/`, these become:
- `/lore-cairns/archive/Start%20Here.html`
- `/lore-cairns/archive/index.html`
- `/lore-cairns/leave-a-stone.html`

```mermaid
graph LR
  Start["Start Here Link"] --> StartPage["/archive/Start%20Here.html"]
  IndexLink["Index Link"] --> IndexPage["/archive/index.html"]
  Stone["Leave a Stone Link"] --> NotePage["/leave-a-stone.html"]
  Base["Published base: /lore-cairns/"] --> Start
  Base --> IndexLink
  Base --> Stone
```

**Diagram sources**
- [config.ts:4-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L4-L25)

**Section sources**
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

### Build Lifecycle Scripts

The npm scripts define how developers start development versus create production output.

| Script | Command Sequence | Purpose |
| --- | --- | --- |
| `dev` | Runs the sync script, then starts VitePress development server | Enables fast feedback while editing Markdown |
| `build` | Runs sync, runs `vue-tsc --noEmit -p tsconfig.json`, then runs VitePress build | Typechecks TypeScript/Vue configuration without producing JS, then generates static site |
| `preview` | Starts VitePress preview server on build output | Validates built output locally |
| `typecheck` | Runs Vue TypeScript checker in no-emission mode | Catches configuration/type errors without building |

The important distinction is that the sync script runs **before both development and production builds**. This keeps the generated archive fresh even though `docs/archive/` is ignored by Git.

```mermaid
flowchart TD
  Developer["Developer"] --> DevCommand["npm run dev"]
  Developer --> BuildCommand["npm run build"]
  DevCommand --> Sync["Run sync-archive.mjs"]
  BuildCommand --> Sync
  Sync --> DevServer["vitepress dev"]
  Sync --> TypeCheck["vue-tsc --noEmit typecheck"]
  TypeCheck --> ProdBuild["vitepress build"]
  DevServer --> Preview["Local development site"]
  ProdBuild --> Artifact["Static site artifact"]
```

**Diagram sources**
- [package.json:6-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L6-L13)
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)

### Git Ignore Strategy

The `.gitignore` file ensures that generated artifacts do not pollute version control:

| Ignored Path | Reason |
| --- | --- |
| `node_modules/` | Third-party dependencies must be installed via package manager |
| `docs/archive/` | Generated archive mirror, synchronized by script |
| `.vitepress/cache/` | VitePress cached transforms/search data |
| `.vitepress/dist/` | Built static-site output |
| `.vitepress/.temp/` | Internal temporary data |
| `.env` and `.env.*` | Secrets and environment configuration |
| `!.env.example` | Preserves example environment template if one exists |

This pattern supports static-site deployments where only source Markdown and configuration need to be committed, while caches and build artifacts are rebuilt per environment.

**Section sources**
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)

## Dependency Analysis

The pipeline has minimal external dependencies and strong cohesion around Markdown archival and static generation.

```mermaid
graph TB
  PackageJSON["package.json"]
  SyncScript["sync-archive.mjs"]
  VitePressConfig["config.ts"]
  GitIgnore[".gitignore"]
  NodeRuntime["Node Runtime"]

  PackageJSON --> SyncScript
  PackageJSON --> VitePressConfig
  SyncScript --> NodeRuntime
  VitePressConfig --> NodeRuntime
  GitIgnore --> SyncScript
```

**Diagram sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [.gitignore:1-8](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L1-L8)

### External Dependencies

| Dependency | Role | Managed By |
| --- | --- | --- |
| Node.js standard library (`fs/promises`, `path`, `url`) | Filesystem traversal, path joining, URL resolution | Used directly by sync script |
| VitePress | Static site generator and documentation renderer | Declared in package dependencies |
| TypeScript and `vue-tsc` | Configuration and type checking | Used during typecheck/build |
| @types/node | TypeScript definitions for Node APIs | Used by TypeScript tooling |

There are no circular dependencies between script and configuration because the sync script writes files independently of VitePress configuration, and VitePress reads only the resulting archive tree.

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [sync-archive.mjs:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L10)
- [config.ts:1-5](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L5)

## Performance Considerations

The current implementation favors simplicity over incrementalism:

- **Full recursive traversal** runs against the entire repository root. For small to medium archives, this is efficient enough.
- **Full rewrite of `site/docs/archive/`** avoids stale artifacts but can delete unrelated files unintentionally if someone modifies the archive manually.
- **UTF-8 text read/write** avoids binary handling complexity.
- **No caching layer** means regeneration happens every time the script runs.
- **Search index staleness** is mitigated by running the sync script before VitePress builds; however, local VitePress cache may remain until cleaned or regenerated.

Recommended optimization directions:
- Add change detection so only modified or new Markdown files are rewritten.
- Compare destination content length or checksum to avoid unnecessary writes.
- Optionally preserve directories but still skip unchanged files.
- Keep archive cleanup explicit so it deletes only known-generated artifacts rather than blindly recursing everything.

These optimizations would improve performance as the archive grows while preserving the current correctness guarantees.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Permission Errors During Synchronization

**Symptoms:**
- Script fails immediately after creating or deleting `site/docs/archive/`.
- Error mentions inability to remove directories or write files.

**Likely causes:**
- User account lacks permission to delete the existing archive directory.
- Antivirus software locks generated files.
- Windows-style process handles keep files open.

**Resolution steps:**
1. Close editors or terminals that have files open under `site/docs/archive/`.
2. Try running the project with elevated privileges if necessary.
3. Delete `site/docs/archive/` manually if it is corrupted or locked.
4. Run `npm run dev` or `npm run build` again.

**Prevention:**
- Prefer managing generated output through npm scripts rather than manual edits.
- Avoid editing archived files directly; edit source Markdown instead.

**Section sources**
- [sync-archive.mjs:12-17](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L17)

### Filename Conflicts After Hash Replacement

**Symptoms:**
- Different Markdown files appear in the same location.
- A file unexpectedly uses dashed URL fragments.
- Two differently named files collide after normalization.

**Likely causes:**
- A source path contains `#`, which becomes a dash.
- A file previously had `%23` content and now sees replacement behavior.
- An uppercase `INDEX.md` was renamed or changed without a rebuild.

**Resolution steps:**
1. Run `npm run build` or `npm run dev` to regenerate the archive.
2. Check whether any source path deliberately contains `#`.
3. Rename ambiguous source files or collections to avoid dashes colliding.
4. Verify the generated `site/docs/archive/` structure matches expectations.

**Prevention:**
- Avoid embedding raw `#` fragments into collection or note filenames.
- Use descriptive, stable folder names.
- Treat `site/docs/archive/` as reproducible output, not a manual editor workspace.

**Section sources**
- [sync-archive.mjs:26-40](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L26-L40)

### Search Index Staleness

**Symptoms:**
- New Markdown is visible in the site but not found by search.
- Deleted Markdown still appears in search results temporarily.
- Local development behaves unexpectedly after changing VitePress configuration.

**Likely causes:**
- VitePress caches transformed content under `.vitepress/cache`.
- The sync step ran, but a cached search index was reused.

**Resolution steps:**
1. Stop the development server.
2. Remove `.vitepress/cache` if necessary.
3. Restart the development server or rebuild the site.
4. Confirm that the archive was resynchronized by checking `site/docs/archive/`.

**Prevention:**
- Let npm scripts drive the workflow.
- Clear caches when search behavior seems inconsistent.
- Remember that cache is intentionally ignored by Git, so clearing it is safe.

**Section sources**
- [.gitignore:4-7](https://github.com/hybertius/lore-cairns/blob/main/site/.gitignore#L4-L7)
- [package.json:6-13](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L6-L13)

### Non-Markdown Files Not Appearing

**Symptoms:**
- `.txt`, images, or other formats are not included in the archive.

**Explanation:**
The sync script intentionally filters only files ending in `.md`. This keeps the archive focused on readable documentation for VitePress and reduces noise in search and navigation.

**Resolution steps:**
- Move supporting media into documented pages or a separate asset strategy if required.
- Do not expect the archive sync to export non-Markdown files automatically.

**Section sources**
- [sync-archive.mjs:19-31](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L19-L31)

### Unexpected Changes in the Archive Directory

**Symptoms:**
- Manually added files disappear after running npm scripts.
- Archived files differ from source expectations.

**Explanation:**
The script deletes and recreates the archive output before copying Markdown. This guarantees consistency but removes hand-edited changes.

**Resolution steps:**
1. Edit source Markdown under the repository root.
2. Regenerate using npm scripts.
3. Inspect `site/docs/archive/` to confirm synchronization.

**Prevention:**
- Treat `site/docs/archive/` as generated, not editable source.
- Add or rename collections at the repository root, then rebuild.

**Section sources**
- [sync-archive.mjs:12-17](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L17)
- [sync-archive.mjs:42-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L42-L42)

## Maintenance and Migration Notes

### Adding a New Collection

To add a new collection or note:

1. Place Markdown under the repository root, preserving desired hierarchical organization.
2. Run `npm run dev` for development or `npm run build` for production.
3. Confirm that the file appears under `site/docs/archive/`.
4. If it should be prominently linked, update navigation in `config.ts`.
5. Commit the source Markdown and updated configuration.

Do not edit files directly under `site/docs/archive/`; they will be overwritten on the next sync.

```mermaid
flowchart TD
  AddSource["Add Markdown Under Repository Root"] --> Build["Run npm script"]
  Build --> Sync["Sync script copies markdown to archive"]
  Sync --> Verify["Verify generated path"]
  Verify --> Configure{"Needs navigation link?"}
  Configure -->|Yes| UpdateNav["Update config.ts navigation"]
  Configure -->|No| PublishOrPreview["Preview or deploy site"]
  UpdateNav --> PublishOrPreview
```

**Diagram sources**
- [sync-archive.mjs:34-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L34-L42)
- [config.ts:8-13](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L8-L13)

### Why Separation Between Source Archive and Generated Output Matters

Separating the authoritative root archive from `site/docs/archive/` supports the project’s static-site architecture in several ways:

| Benefit | Explanation |
| --- | --- |
| Deterministic builds | The archive is always regenerated from source Markdown |
| Cleaner commits | Generated output and cache are excluded from version control |
| Safe re-runs | Deleting and recreating the archive avoids partially updated states |
| VitePress compatibility | VitePress consumes well-structured Markdown from a configured source directory |
| Predictable URLs | Normalized filenames and base path produce stable routes |
| Focused search | Only Markdown enters the archive, keeping the search index relevant |
| Maintainability | Authors organize documents intuitively in the source tree without worrying about build output details |

### Handling Special Filenames

| Situation | Recommended Action |
| --- | --- |
| Use `INDEX.md` at collection roots | Allowed; normalized to lowercase `index.md` |
| Filename contains `#` | Consider renaming; content hash fragments are replaced with dashes |
| Percent-encoded content has `#` | `%23` in file content is normalized to a dash; check affected references if semantics matter |
| Case-sensitive filesystems | Prefer lowercase for predictable cross-platform behavior |
| Space-separated names | Keep spaces in Markdown titles but remember URL encoding |
| Deeply nested collections | Preserve them; directory depth mirrors published structure |

**Section sources**
- [sync-archive.mjs:26-40](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L26-L40)

## Conclusion

The Archive Build Pipeline and Synchronization system is intentionally simple and transparent. The sync script walks the authoritative repository root, keeps the collection hierarchy, filters Markdown-only files, normalizes a few filenames, replaces problematic hash fragments, and writes a clean archive under `site/docs/archive/`. VitePress then renders those documents according to configuration, including navigation, search, outlines, footer messaging, and a deployed base path.

The strongest architectural property is separation: authors commit source Markdown, scripts generate deterministic output, and version control ignores build artifacts. This makes the site easier to maintain, faster to iterate locally, and safer to deploy statically. When adding new collections, the safest flow remains straightforward—edit source Markdown, run an npm script, verify generated output, and optionally update navigation.