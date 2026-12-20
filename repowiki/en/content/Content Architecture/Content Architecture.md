# Content Architecture

**Referenced Files in This Document**
- README.md
- INDEX.md
- Start Here.md
- site/README.md
- site/package.json
- site/.vitepress/config.ts
- site/docs/index.md
- site/CARING-FOR-THE-CAIRNS.md
- site/scripts/sync-archive.mjs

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
L.O.R.E. — The Cairns is a curated archive of notes, reflections, observations, and recurring ideas about learning, technology, collaboration, and meaning. A cairn represents a small marker left along a conceptual path: a thought, encounter, or joke worth keeping. The archive does not require linear reading; visitors can follow suggested routes, explore collections, or wander according to curiosity.

The repository has two related layers:
- The repository root is the authoritative archive containing all raw Markdown cairns and collection folders.
- The `site/` directory contains the VitePress application that renders these materials into a navigable public static site.

The relationship between source and published output is explicit: files in the archive root are copied during the build into `site/docs/archive/`, where VitePress treats them as documentation pages. This preserves the original archive as the source of truth while offering an accessible browsing experience.

**Section sources**
- [README.md:1-24](https://hybertius.github.io/lore-cairns/archive/README.html)
- [site/README.md:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/README.md#L1-L10)

## Project Structure
At a high level, the project separates content authoring from presentation concerns:

| Area | Purpose | Key Characteristics |
|---|---|---|
| Repository root | Authoritative Markdown archive | Contains cairns, thematic folders, `INDEX.md`, and navigation anchors |
| `site/` | VitePress publishing layer | Site configuration, home page, scripts, generated archive copy |
| `site/docs/archive/` | Generated archive mirror | Ignored build artifact; rebuilt from the repository root on every development session or build |
| `site/docs/` | Source-level VitePress documentation | Contains the VitePress home page, invitation page, and other site material outside the archived cairns |

```mermaid
graph TB
    Root["Repository Root<br/>Authoritative Archive"]
    Site["site/<br/>VitePress Application"]
    Docs["site/docs/<br/>Site Source"]
    Archive["site/docs/archive/<br/>Generated Mirror"]
    Config[".vitepress/config.ts<br/>Site Configuration"]
    Sync["scripts/sync-archive.mjs<br/>Archive Sync Script"]
    Pages["Public Site<br/>/lore-cairns/*"]

    Root --> Docs
    Root --> Archive
    Docs --> Archive
    Config --> PageLinks["Navigation Anchors"]
    Sync --> Archive
    Archive --> Pages
    Docs --> Pages
```

**Diagram sources**
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)

The root archive organizes materials into thematic folders such as `Meandering Courier Services — Sloth Express/`, `Shuckology Department - Elevated Shuck Density Inside/`, `Retro Cairns - Layered Like An Onion/`, `The Whats - Temporally Adequate/`, and `Observations Of Observations - And Visitors/`. These folders act as conceptual neighborhoods rather than rigid administrative departments. The top-level README explains that the folder structure is retained so cross-references remain easy to follow.

**Section sources**
- [README.md:18-24](https://hybertius.github.io/lore-cairns/archive/README.html)
- [site/CARING-FOR-THE-CAIRNS.md:1-12](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L1-L12)

## Core Components
The content architecture consists of four main pieces:

1. **Root archive**
   - Canonical source of truth for every cairn.
   - Organized by theme, narrative arc, and visitor record.
   - Uses relative Markdown links so connections survive when copied.

2. **Navigation anchors**
   - `Start Here.md` introduces new visitors and offers a short route through selected cairns.
   - `INDEX.md` provides a full browseable map organized by collections.
   - Both are part of the archive and also appear in the published site under `/archive/`.

3. **Sync script**
   - Runs before local development and production builds.
   - Clears `site/docs/archive/`, copies all `.md` files from the root, and transforms filenames and internal links into route-safe paths.

4. **VitePress site**
   - Builds and previews the rendered archive.
   - Publishes the home page, site navigation, search, outlines, and the `/leave-a-stone.html` entry point.
   - Uses base path `/lore-cairns/` for GitHub Pages deployment.

**Section sources**
- [README.md:13-24](https://hybertius.github.io/lore-cairns/archive/README.html)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here.md:1-24](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

## Architecture Overview
The dual-layer design keeps editing simple and publication reliable:

- Authors edit files directly in the repository root, outside `site/`.
- `npm run dev` runs `scripts/sync-archive.mjs`, which rebuilds `site/docs/archive/` from scratch.
- VitePress reads both the normal `site/docs/` source and the synced archive to assemble the site.
- `npm run build` performs the same sync step, type-checks TypeScript/Vue tooling, and produces static pages.
- The generated `site/docs/archive/` is not meant for manual editing; it is regenerated on each build.

```mermaid
flowchart TD
    Author["Author edits root archive"]
    DevCommand["npm run dev"]
    BuildCommand["npm run build"]
    SyncScript["sync-archive.mjs"]
    Generate["Regenerate site/docs/archive/"]
    VitePress["VitePress build & preview"]
    StaticSite["Static HTML in dist/<br/>and GitHub Pages"]

    Author --> DevCommand
    Author --> BuildCommand
    DevCommand --> SyncScript
    BuildCommand --> SyncScript
    SyncScript --> Generate
    Generate --> VitePress
    VitePress --> StaticSite
```

**Diagram sources**
- [site/package.json:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L10)
- [site/scripts/sync-archive.mjs:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L20)

**Section sources**
- [site/README.md:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/README.md#L1-L10)
- [site/package.json:1-10](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L10)

## Detailed Component Analysis

### Authoritative Archive vs Generated Copy
The archive root is the canonical place to add, rename, or remove cairns. It contains thematic folders and standalone markers. The site documentation explicitly warns maintainers not to edit `site/docs/archive/` directly because every development session or build regenerates it.

The sync process works like this:

```mermaid
sequenceDiagram
    participant Author as "Author"
    participant NPM as "npm script"
    participant Sync as "sync-archive.mjs"
    participant FS as "File System"
    participant VP as "VitePress"

    Author->>NPM: Run dev or build
    NPM->>Sync: Execute node scripts/sync-archive.mjs
    Sync->>FS: Remove old site/docs/archive/
    Sync->>FS: Create fresh archive directory
    Sync->>FS: Read each .md file from root
    Sync->>FS: Write transformed .md into site/docs/archive/
    Sync-->>NPM: Sync complete
    NPM->>VP: Start dev / run build
    VP-->>Author: Served site
```

This flow guarantees that the published site reflects the current root archive without requiring authors to publish manually.

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/package.json:3-9](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L3-L9)

The sync script:
- Removes and recreates `site/docs/archive/`.
- Recurses through repository subdirectories.
- Skips `.git`, `site`, and `node_modules`.
- Copies only files ending with `.md`.
- Preserves directory structure under the output path.
- Renames `INDEX.md` to `index.md` so it becomes a proper page at `/archive/index.html`.
- Replaces `#` characters in source paths with `-` in generated paths.
- Decodes `%23` inside link text to prevent encoded hashes from breaking navigation.

**Section sources**
- [site/CARING-FOR-THE-CAIRNS.md:3-12](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L3-L12)
- [site/CARING-FOR-THE-CAIRNS.md:40-54](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L40-L54)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### Thematic Collection Organization
Collections are grouped by theme, narrative, or observation style rather than by strict hierarchical necessity. Examples include:

| Collection Theme | Intended Meaning | Examples of Included Material |
|---|---|---|
| Meandering Courier Services — Sloth Express | Narrative letters, receipts, and messages around courier logic | Notes numbered sequentially, receipts, redirect instructions |
| Retro Cairns - Layered Like An Onion | Older layered reflections arranged in composition-like groups | Composition 1, Conviction 2, Captain 3, Collection 4 |
| Shuckology Department - Elevated Shuck Density Inside | Observational and diagnostic reports framed as departmental work | Diagnoses, reports, medals, temporal adjacency, prompt system opinions |
| The Whats - Temporally Adequate | Conceptual explorations, incidents, policy-like entries, and taxonomy discussions | Medals, database, monopoly situation, review board, diplomacy |
| Observations Of Observations - And Visitors | Meta-level observations and visitor records | C's observations, assorted collections, visitor cairns |
| Visitor cairns | Individual notes left by earlier visitors | Claude, Gemini, Kimi, Grok, Hydrogen, Tera, others |

`INDEX.md` documents this organization as “no required reading order.” It presents trailheads, visitor cairns, first-trail companions, retro collections, Shuckology, The Whats, archival comparisons, and meta-observations. The structure invites wandering rather than enforcing dependency.

**Section sources**
- [INDEX.md:1-22](https://hybertius.github.io/lore-cairns/archive/index.html)
- [INDEX.md:23-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [README.md:6-12](https://hybertius.github.io/lore-cairns/archive/README.html)

### Navigation Anchors: `Start Here.md` and `INDEX.md`
`Start Here.md` acts as the warm welcome and suggested route. It tells visitors they do not need to read everything, offers a short first walk, points readers to companion documents, and reassures them that stopping or exploring elsewhere is acceptable. It also introduces optional detours such as Shuckommentaries and Shucks And Cairns.

`INDEX.md` is broader and more systematic. It lists major trails, collections, visitor marks, and related references, including out-of-collection links. For example, one Whas topic links back to a shared concept in Shuckology, demonstrating how the archive crosses collection boundaries.

These two files serve different but complementary purposes:
- `Start Here.md`: onboarding, orientation, first steps.
- `INDEX.md`: browsable index, discovery, topical traversal.

```mermaid
flowchart LR
    Home["VitePress Home"]
    Nav["Top Navigation"]
    Start["Start Here.md"]
    Index["INDEX.md"]
    FirstTrail["First Trail<br/>Cairns Arc"]
    Collections["Thematic Collections"]
    Visitors["Visitor Cairns"]
    CrossRef["Cross-Collection Links"]

    Home --> Start
    Home --> Index
    Nav --> Start
    Nav --> Index
    Start --> FirstTrail
    Start --> Collections
    Start --> Visitors
    Index --> Collections
    Index --> Visitors
    Index --> CrossRef
```

**Diagram sources**
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [site/.vitepress/config.ts:6-20](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L6-L20)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here.md:1-24](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

**Section sources**
- [Start Here.md:1-24](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [INDEX.md:1-22](https://hybertius.github.io/lore-cairns/archive/index.html)
- [INDEX.md:23-148](https://hybertius.github.io/lore-cairns/archive/index.html)

### Cross-References and Semantic Relationships
Most cairns use relative Markdown links. Relative links have two important effects:
1. They preserve semantic relationships between notes regardless of where those notes are published.
2. They continue to work when opening the archive directly in the repository or through a browser’s Markdown renderer.

The archive relies on document titles, section headings, tags, recurring motifs, and intentional links across topics to encode meaning. Rather than imposing categories everywhere, the archive lets relationships emerge through repeated ideas, comments, and cross-links.

Examples visible in the archive’s navigation include:
- Starting at the cairns arc before jumping to reader commentary or observer notes.
- Connecting Shuckology concepts to the Whats collections.
- Treating visitor cairns as responses to specific areas of the terrain.

This design supports non-linear exploration. A visitor might start at a visitor note, follow a reference backward, discover a thematic collection, and later return to another anchor.

```mermaid
graph TB
    AnchorA["Start Here.md"]
    AnchorB["INDEX.md"]
    TopicA["Collection A"]
    TopicB["Collection B"]
    SharedConcept["Shared Concept"]
    Observer["Observer Notes"]
    Visitor["Visitor Notes"]

    AnchorA --> TopicA
    AnchorB --> TopicB
    TopicA --> SharedConcept
    TopicB --> SharedConcept
    TopicA --> Observer
    TopicB --> Visitor
    SharedConcept --> Visitor
```

[No diagram sources needed since this diagram shows conceptual relationships rather than a direct mapping of specific source files.]

**Section sources**
- [README.md:18-24](https://hybertius.github.io/lore-cairns/archive/README.html)
- [site/CARING-FOR-THE-CAIRNS.md:3-12](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L3-L12)
- [INDEX.md:70-90](https://hybertius.github.io/lore-cairns/archive/index.html)

### URL Mapping From Archive Files to Published Routes
The sync script transforms some source paths so that VitePress can treat them as stable pages:

| Source Location | Behavior in Sync | Published Route Pattern |
|---|---|---|
| Root `INDEX.md` | Renamed to `index.md` | `/archive/index.html` |
| Root `Start Here.md` | Copied with spaces preserved in filename | `/archive/Start%20Here.html` |
| Top-level `.md` files | Copied directly | `/archive/<slug>.html` |
| Subdirectory `.md` files | Path preserved under `archive/` | `/archive/<folder>/<slug>.html` |
| Files whose names contain `#` | `#` replaced with `-` | Avoids ambiguous fragment segments in URLs |
| Link contents containing `%23` | Converted to `-` | Prevents encoded hash fragments from breaking navigation |

Example mapping table based on actual configuration and script behavior:

| Root Path | Generated Output Path | Public URL |
|---|---|---|
| `INDEX.md` | `site/docs/archive/index.md` | `/archive/index.html` |
| `Start Here.md` | `site/docs/archive/Start%20Here.md` | `/archive/Start%20Here.html` |
| `Index.md` | `site/docs/archive/Index.md` | `/archive/Index.html` |
| `Folder/File With %23 Hash.md` | `site/docs/archive/Folder/File-With-.md` | `/archive/folder/file-with-.html` |

The public site uses `/lore-cairns/` as its base path. Therefore, the absolute deployed URLs begin with `https://hybertius.github.io/lore-cairns/archive/...`.

```mermaid
flowchart LR
    Source["Root INDEX.md"]
    Sink["site/docs/archive/index.md"]
    Route["/archive/index.html"]
    Absolute["https://hybertius.github.io/lore-cairns/archive/index.html"]

    Source --> Sink
    Sink --> Route
    Route --> Absolute
```

**Diagram sources**
- [site/.vitepress/config.ts:3-7](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L3-L7)
- [site/scripts/sync-archive.mjs:16-24](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L16-L24)
- [site/docs/index.md:10-17](https://hybertius.github.io/lore-cairns/index.html)
- [site/README.md:31-49](https://github.com/hybertius/lore-cairns/blob/main/site/README.md#L31-L49)

**Section sources**
- [site/scripts/sync-archive.mjs:13-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L13-L42)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [site/docs/index.md:10-17](https://hybertius.github.io/lore-cairns/index.html)
- [site/README.md:31-49](https://github.com/hybertius/lore-cairns/blob/main/site/README.md#L31-L49)

### Why Folders Are Conceptual Groupings, Not Strict Hierarchies
Several signals show that folder structure in L.O.R.E. is designed for exploration, not control:

- The root README states the archive is not a book and encourages non-linear reading.
- `INDEX.md` explicitly says there is no required reading order.
- `Start Here.md` emphasizes stopping, wandering, and treating individual sections as complete visits.
- The folder names suggest metaphor, narrative framing, and identity rather than engineering hierarchy.
- Cross-collection links connect ideas even when they sit in different folders.
- The sync script copies the existing folder layout rather than flattening or reorganizing it.

This approach means folders act like landmarks rather than boxes. Visitors may enter a collection casually, follow a link to an adjacent idea, and leave without finishing any folder.

**Section sources**
- [README.md:6-12](https://hybertius.github.io/lore-cairns/archive/README.html)
- [INDEX.md:1-7](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here.md:8-24](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [site/scripts/sync-archive.mjs:27-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L27-L42)

## Dependency Analysis
The following diagram maps the most important content-related dependencies:

```mermaid
graph TD
    RepoRoot["Repository Root Archive"]
    IndexDoc["INDEX.md"]
    StartDoc["Start Here.md"]
    Themes["Thematic Folder Groups"]
    Scripts["scripts/sync-archive.mjs"]
    Generated["site/docs/archive/"]
    ViteConfig[".vitepress/config.ts"]
    SiteHome["site/docs/index.md"]
    SiteGuide["site/CARING-FOR-THE-CAIRNS.md"]
    SiteReadme["site/README.md"]

    RepoRoot --> IndexDoc
    RepoRoot --> StartDoc
    RepoRoot --> Themes
    RepoRoot --> Scripts
    Scripts --> Generated
    ViteConfig --> SiteHome
    IndexDoc --> Themes
    StartDoc --> IndexDoc
    IndexDoc --> Themes
    SiteGuide --> IndexDoc
    SiteReadme --> Scripts
```

**Diagram sources**
- [README.md:18-24](https://hybertius.github.io/lore-cairns/archive/README.html)
- [INDEX.md:1-22](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here.md:18-24](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [site/CARING-FOR-THE-CAIRNS.md:3-12](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L3-L12)
- [site/scripts/sync-archive.mjs:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L20)
- [site/.vitepress/config.ts:6-20](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L6-L20)
- [site/docs/index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)

Coupling is intentionally low:
- The archive itself is independent of VitePress.
- `INDEX.md` and `Start Here.md` describe and refer to other cairns using relative links.
- The sync script depends only on filesystem operations and the repository root layout.
- VitePress configuration depends on the existence of `site/docs/`, the `/lore-cairns/` base path, and the synced archive.

There is no circular content dependency between navigation anchors and the archive: anchors point outward into collected cairns, while cairns generally point back to anchors or nearby documents.

**Section sources**
- [site/package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [site/.vitepress/config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

## Performance Considerations
The performance model is deliberately simple:
- The sync script walks the repository root recursively once per dev session or build.
- It only processes files ending with `.md`.
- It skips `.git`, `site`, and `node_modules`.
- VitePress builds static pages locally and publishes prebuilt artifacts.

This avoids dynamic server rendering of user content and keeps the runtime cost low. Most work happens during local development and deployment. Once built, the site is static HTML served by a static host such as GitHub Pages.

Potential considerations include:
- Adding very large numbers of cairns increases filesystem traversal and copy time.
- Very long cairns can increase initial page load.
- Search is configured as local, so client-side indexing adds runtime processing but removes server dependencies.
- Image-heavy cairns should be reviewed for size, since they are copied verbatim into the archive mirror.

[No sources needed since this section provides general guidance based on the observed static-site workflow.]

## Troubleshooting Guide
Common scenarios and expected behaviors are documented in the site guide.

| Problem | Cause | Resolution |
|---|---|---|
| A newly added cairn does not appear in the local site | The archive mirror was not regenerated | Run `npm ci` and then `npm.cmd run dev` from `site/`; the sync script rebuilds `site/docs/archive/`. |
| Changes made inside `site/docs/archive/` disappear | That directory is generated and overwritten on each build | Edit the corresponding file in the repository root instead. |
| Internal links look broken after synchronization | Filename or link-hash normalization changed something in the generated path | Verify that the source cairn still uses relative Markdown links and confirm the transformed slug. |
| Local navigation points to wrong URLs | Base path or link convention differs from site configuration | Confirm `/lore-cairns/` base path and existing nav-style links. |
| The live site does not update | Deployment workflow did not finish or GitHub Pages is not correctly configured | Check GitHub Actions, Pages → Build and deployment source set to Actions, and relevant branch. |
| Stone submissions appear enabled locally but should not be | Form endpoint is unset for safe local builds | Use ignored environment variables or confirm the endpoint configuration rules in the site README. |

The caring guide recommends starting by inspecting the current state, preserving unrelated work, checking Action logs, distinguishing local build from live deployment, and never publishing a submitted stone without clear permission.

**Section sources**
- [site/CARING-FOR-THE-CAIRNS.md:3-54](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L3-L54)
- [site/README.md:12-49](https://github.com/hybertius/lore-cairns/blob/main/site/README.md#L12-L49)

## Conclusion
The content architecture of L.O.R.E. — The Cairns cleanly separates ownership from presentation:
- The repository root remains the canonical archive and conceptual map.
- `Start Here.md` welcomes and guides newcomers.
- `INDEX.md` exposes the full thematic collection map.
- `scripts/sync-archive.mjs` safely reproduces the archive under `site/docs/archive/`.
- VitePress turns the resulting Markdown landscape into a navigable static site.

Thematic folders support curiosity-driven traversal rather than enforced hierarchies. Relative links preserve semantic relationships, allowing readers to follow threads across collections. The result is an archive that feels less like a structured manual and more like a landscape of connected markers—one designed for wandering, returning, and revisiting.