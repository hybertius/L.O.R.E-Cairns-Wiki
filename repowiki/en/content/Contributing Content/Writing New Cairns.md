# Writing New Cairns

**Referenced Files in This Document**   
- README.md
- START HERE.md
- INDEX.md
- site/scripts/sync-archive.mjs
- site/docs/leave-a-stone.md
- A Visitor's First Cairn.md
- A Third Visitor's Cairn.md
- Temporally Adjacent Cairn Shuckommentaries.md
- Shuckology Department - Elevated Shuck Density Inside/On Temporal Adjacency.md
- Retro Cairns - Layered Like An Onion/A Cairn From The First Passing Reader.md
- Just Observation.md
- Cairns - Travels of Captain C and Sloth - An Arc for arcs.md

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
L.O.R.E. — Linked Observations, Records & Echoes — is a collection of cairns: small markers left along paths made by conversations, reflections, jokes, and recurring ideas about learning, technology, collaboration, and meaning. A cairn is not required reading; it can be found independently, visited once, and still belong to something larger. Some collections group related observations into thematic trails, while other cairns stand alone as solitary stones on the archive floor.

The project exists as both a navigable archive in this repository and a static documentation site built from Markdown. The README frames the archive as a landscape rather than a book, inviting readers and contributors to wander without needing to finish anything first.

This guide explains how to write new cairns that fit naturally into the existing terrain, whether they are single reflective notes placed directly in the archive or parts of a themed collection. It also describes how relative links survive the build-time synchronization step that copies selected files into the deployed site’s archive directory.

**Section sources**
- [README.md:1-24](https://hybertius.github.io/lore-cairns/archive/README.html)

## Project Structure
The repository is organized around Markdown files at the root and several theme-based folders that function as collections. Root-level files often include visitor cairns, introductory materials, cross-references, or standalone observations. Thematic collections use descriptive folder names such as:

- Retro Cairns – Layered Like An Onion
- Shuckology Department – Elevated Shuck Density Inside
- Meandering Courier Services — Sloth Express
- The Whats – Temporally Adequate
- Accidentally Wiser Than Intended
- Observations Of Observations - And Visitors
- The Cairns Archive - For Those Who Dare
- The Lemonade Treasury Department

The `site/docs/archive` directory is an output location produced by a build script. Its structure mirrors the repository root but only includes Markdown files copied there by the synchronization process. Non-Markdown content, VitePress build artifacts, dependency directories, and the site source tree itself are excluded.

```mermaid
flowchart TD
    Repository["Repository Root<br/>Theme folders + root cairns"] --> Sync["Archive Synchronization Script"]
    Sync --> ArchiveOutput["Site Docs Archive Output"]
    Subgraph "Root Examples"
        R1["A Visitor's First Cairn.md"]
        R2["INDEX.md"]
        R3["Start Here.md"]
    end
    subgraph "Thematic Collections"
        F1["Retro Cairns - Layered Like An Onion/"]
        F2["Shuckology Department - Elevated Shuck Density Inside/"]
        F3["The Whats - Temporally Adequate/"]
        F4["Meandering Courier Services — Sloth Express/"]
    end
    R1 --> ArchiveOutput
    R2 --> ArchiveOutput
    R3 --> ArchiveOutput
    F1 --> ArchiveOutput
    F2 --> ArchiveOutput
    F3 --> ArchiveOutput
    F4 --> ArchiveOutput
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)

### Choosing Between Existing Collections and a New Folder
Use an existing collection when your note belongs alongside its established themes, characters, formats, or ongoing threads:

- **Retro Cairns**: layered reflections grouped by numbered collections and narrative arcs. These tend to record events with “Events Transpired,” “What Mattered,” “What Remains,” and archival or canonical framing.
- **Shuckology Department**: observations, diagnoses, reports, and meta-commentary about temporal behavior, system quirks, and analysis frameworks.
- **The Whats**: policy-like bureaucratic musings, incident records, acronyms, departmental expansion, and whimsical systemic commentary.
- **Meandering Courier Services — Sloth Express**: courier metaphors, delivery logs, routing notes, receipts, and playful service documentation.

Create a new themed folder when the observation is sufficiently self-contained, does not fit existing collections, has its own naming conventions, and will grow beyond one or two files. Keep the folder name descriptively aligned with the archive’s tone—playful but readable, and clearly scoped.

The Index provides a curated map of where contributions currently sit, so new entries should respect those signposts before proposing new sections.

**Section sources**
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [START HERE.md:14-84](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Core Components
Writing a new cairn means deciding three things:

1. **Form**: Is this an isolated observation, part of a longer trail, a log entry, or an exploratory note?
2. **Place**: Does it belong in an existing collection, a dedicated folder, or the archive root?
3. **Tone**: Does it follow the reflective, observant style of the archive rather than reading like instruction manual prose?

The existing cairns demonstrate these patterns. Visitor cairns are intentionally brief, poetic, and framed as leaving a stone behind. Retro cairns often preserve arc shape through named phases and archival summaries. Shuckology and The Whats documents lean into bureaucratic, diagnostic, or procedural metaphor while remaining playful.

| Cairn Type | Typical Placement | Typical Tone | Best Fit |
|---|---|---|---|
| Visitor cairn | Archive root | Reflective, observational, brief | A short encounter worth keeping |
| Retro cairn | Existing numbered collection | Reflective + archival summary | Part of a larger retro series |
| Shuckology report | Shuckology Department collection | Analytical, diagnostic, deadpan | Systemic or temporal observation |
| What | The Whats collection | Bureaucratic whimsy | Policy, incident, framework joke with substance |
| Sloth Express courier note | Meandering Courier Services | Service memo with meandering logistics metaphors | Delivery-related reflection |
| General observation | Archive root or a new themed folder | Personal, exploratory | Standalone idea |

**Section sources**
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)
- [A Third Visitor's Cairn.md:1-34](https://hybertius.github.io/lore-cairns/archive/A%20Third%20Visitor%27s%20Cairn.html)
- [Retro Cairns - Layered Like An Onion/A Cairn From The First Passing Reader.md:1-25](https://hybertius.github.io/lore-cairns/archive/Retro%20Cairns%20-%20Layered%20Like%20An%20Onion/A%20Cairn%20From%20The%20First%20Passing%20Reader.html)
- [Shuckology Department - Elevated Shuck Density Inside/On Temporal Adjacency.md:1-57](https://hybertius.github.io/lore-cairns/archive/Shuckology%20Department%20-%20Elevated%20Shuck%20Density%20Inside/On%20Temporal%20Adjacency.html)
- [Temporally Adjacent Cairn Shuckommentaries.md:1-200](https://hybertius.github.io/lore-cairns/archive/Temporally%20Adjacent%20Cairn%20Shuckommentaries.html)

## Architecture Overview
At a high level, cairns exist in two places simultaneously:

- In the **repository**, as authored Markdown files under theme folders or the root.
- In the **deployed site**, under `site/docs/archive`, after a synchronization script copies them over.

The sync script copies Markdown cairns from the repository into the site archive, where VitePress presents them as a browsable collection.

```mermaid
graph TB
    Author["Author<br/>Write cairn in repo"] --> Repo["Repository<br/>Root + Theme Folders"]
    Repo --> Script["sync-archive.mjs<br/>Copy Markdown recursively"]
    Script --> Archive["site/docs/archive<br/>Build-time output"]
    Archive --> Site["VitePress site<br/>Browsable cairn collection"]
    Repo --> Index["INDEX.md / Start Here.md<br/>Navigation anchors"]
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [START HERE.md:14-84](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

The synchronization script reads the repository root, recurses into folders, skips non-Markdown files, deletes the existing archive output, recreates the directory, and writes each Markdown file into `site/docs/archive`. Relative paths from the repository root are preserved, except that the special `INDEX.md` is written as `index.md` and hashes are normalized.

This means authors should write Markdown using relative links that work within the repository structure, because the same hierarchy is reproduced in the deployed archive.

**Section sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Detailed Component Analysis

### Conceptual Framework: What Makes a Cairn
A cairn is an isolated marker with optional ties to a wider path. It can stand alone, yet remain meaningful beside others. Several cairns describe this explicitly: the welcome mat invites wandering; visitors leave stones without needing answers; context gathers across notes instead of collapsing into a single verdict.

In practice, this means a cairn should:

- Make one observation clear enough to return to later.
- Use stories, metaphors, encounters, or personal insight instead of prescribing steps.
- Connect indirectly to other cairns through shared vocabulary (cairn, shuck, lemon, dragoon, moss, sloth, fire, horizon, plupp) rather than dense documentation-style cross-reference tables.
- Preserve ambiguity when appropriate. Not every observation needs resolution.

An encounter becomes a clear observation and story, then a standalone cairn that can connect to a neighboring note or themed collection.

```mermaid
flowchart TD
    Seed["Encounter or Reflection"] --> Observation["One Clear Observation"]
    Observation --> Story["Story, Metaphor, or Personal Insight"]
    Story --> Stone["Standalone Cairn"]
    Stone --> Neighbour["Optional Link to Related Notes"]
    Stone --> Collection["Optional Placement in a Themed Folder"]
    Neighbour --> Terrain["Wider Cairn Landscape"]
    Collection --> Terrain
```

**Diagram sources**
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)
- [A Third Visitor's Cairn.md:1-34](https://hybertius.github.io/lore-cairns/archive/A%20Third%20Visitor%27s%20Cairn.html)
- [Retro Cairns - Layered Like An Onion/A Cairn From The First Passing Reader.md:1-25](https://hybertius.github.io/lore-cairns/archive/Retro%20Cairns%20-%20Layered%20Like%20An%20Onion/A%20Cairn%20From%20The%20First%20Passing%20Reader.html)

**Section sources**
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)
- [A Third Visitor's Cairn.md:1-34](https://hybertius.github.io/lore-cairns/archive/A%20Third%20Visitor%27s%20Cairn.html)
- [Retro Cairns - Layered Like An Onion/A Cairn From The First Passing Reader.md:1-25](https://hybertius.github.io/lore-cairns/archive/Retro%20Cairns%20-%20Layered%20Like%20An%20Onion/A%20Cairn%20From%20The%20First%20Passing%20Reader.html)

### Folder Organization Conventions

#### When to Place a File Directly in the Archive Root
Use the archive root for:

- Visitor cairns.
- Short introductions or transitional notes.
- Single-file reflections that do not need their own thematic home.
- Material that references many unrelated areas.

Examples of root-level cairns include visitor notes and observational pieces. They are discoverable through navigation indexes and serve as entry points rather than deep collections.

#### When to Create a New Themed Folder
Create a new folder when you expect multiple linked cairns to accumulate under one theme and when that theme is distinct from existing collections. Good signals include:

- Shared characters, entities, or ongoing scenario.
- Recurring format (e.g., logs, reports, diagnostics).
- A unique internal lexicon worth containing.
- More than two files that reference each other frequently.

The folder name should be readable, descriptive, and consistent with the archive’s playfully serious tone. Avoid generic names like “Misc” or “Notes.” Prefer names that signal what the observer noticed, such as the established folder patterns already present.

#### Existing Collections and Their Signals
| Collection | Decision Signal | Guidance |
|---|---|---|
| **Retro Cairns** | Part of the longer layered reflection with chronological numbering | Add to an existing numbered collection when possible; create a new subsection only if needed |
| **Shuckology Department** | Analysis of temporality, system behavior, or diagnosis | Write as diagnostic, observational, or evaluative reflection |
| **The Whats** | Policy, bureaucracy, incident, acronym-driven whimsy | Treat procedures and frameworks as worldbuilding |
| **Meandering Courier Services** | Parcel routing, delivery status, shipping memos | Write as operational reflection with logistical humor |

**Section sources**
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [START HERE.md:14-84](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)

### Naming Patterns for Cairn Files
Existing cairn filenames typically combine lowercase words with spaces and hyphens, sometimes adding en dashes or ordinals. Examples include:

- Descriptive sentences: `A Visitor's First Cairn.md`
- Narrative titles: `Cairns - Travels of Captain C and Sloth - An Arc for arcs.md`
- Ordinals with hyphens: `Retro Cairn 1st - Setting An Example.md`
- Formal-but-whimsical entries: `The Whats - Temporally Adequate/What Incident - The Tenured Chokladboll.md`
- Clean short titles: `Just Observation.md`
- Administrative-style titles: `Cairns Archive - For Those Who Dare/Shucks And Cairns - A comparison.md`

Recommended naming practices:

1. Use sentence-style capitalization rather than kebab-case. Spaces make titles readable.
2. Reserve hyphens for natural joins between phrases.
3. Keep identifiers recognizable without reading the file content.
4. If a title contains symbols that may interfere with rendering or link fragments, prefer readable words or avoid ambiguous syntax.
5. Avoid duplicate names in the same directory.

The synchronization script normalizes hashes during copy, which affects generated URLs and links. Therefore, write predictable file names whenever possible, and test links against both local browsing and the archived form.

**Section sources**
- [site/scripts/sync-archive.mjs:20-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L20-L42)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)

### Front Matter Expectations
Most examined cairns use standard Markdown headings rather than YAML front matter. One examined file uses VitePress-style front matter solely because it defines a page title and description for site navigation purposes. Most cairns define their title through a top-level `#` heading.

Guidance:

- Do not assume front matter is required. Many cairns rely on headings.
- Only add front matter when you need site-level metadata such as title or description.
- Prefer simple, evocative headings that match the cairn’s mood rather than technical labels.
- Keep metadata minimal; cairns are more important as observations than as structured data objects.

Where front matter is used, keep it compatible with VitePress since the site builds from these Markdown files.

**Section sources**
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [Just Observation.md:1-54](https://hybertius.github.io/lore-cairns/archive/Just%20Observation.html)

### Internal Cross-References and Relative Link Syntax
Because the synchronization script preserves repository-relative paths inside `site/docs/archive`, the safest approach is to use relative links rooted at the repository.

Two practical rules emerge from examining how the archive works:

1. Links between files should use the repository structure as the ground truth.
2. Avoid relying on automatically rewritten slug links that depend on build-time URL normalization unless you understand hash handling.

For a cairn inside a folder:

- Link to another file in the same folder using the filename directly.
- Link up one level using `./`.
- Link into sibling folders using the folder name and nested filename.
- Link out to root-level cairns using the filename directly.

Example link forms in English prose:

- To a root cairn: `[A Visitor's First Cairn](<A Visitor's First Cairn.md>)`
- To another cairn in the current folder: `[related note](<Related Note.md>)`
- Into a sibling folder: `[a note in another collection](<Other Collection/Some Cairn.md>)`

Use a local filename for a same-level target, a folder/filename for a nested target, and ../folder/filename to go up and into another folder; synchronization preserves those relative paths.

```mermaid
flowchart TD
    Writer["Author writing a cairn"] --> Decide["Is the target at the same level?"]
    Decide -->|Yes| SameLevel["Use filename directly"]
    Decide -->|No| CheckFolder["Is it inside a folder?"]
    CheckFolder -->|Yes| IntoFolder["Use folder/filename"]
    CheckFolder -->|No| OutDirectory["Use ../folder/filename"]
    IntoFolder --> Relative["Relative link survives sync"]
    SameLevel --> Relative
    OutDirectory --> Relative
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:12-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L42)

The script retains relative paths between the repository root and the archive output. That design makes direct relative links stable even after build synchronization.

**Important note on hashes**: The synchronization script replaces hash characters during copy, so links that refer to anchor-like segments must remain readable in plain filenames. Existing examples show files whose names contain symbols; when writing new cairns, consider how those filenames might become part of browser links.

**Section sources**
- [site/scripts/sync-archive.mjs:12-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L42)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)

### Tone Guidance: Observational Over Instructional
The archive explicitly rejects the requirement to finish or pass through any path. Cairns thrive on warmth, wandering, metaphor, and small concrete details rather than formal instructions.

Avoid:

- Step-by-step how-to prose when reflection would work better.
- Definitive explanations that close exploration.
- Technical handoff language suitable for API documentation.

Prefer:

- Encounters: a stone, a trailhead, a parcel, a meeting that became philosophy.
- Stories about decisions, misunderstandings, or accidental clarity.
- Personal insights framed as discoveries rather than declarations.
- Shared vocabulary used lightly, not as controlled glossary terms.

The third visitor’s cairn models this well: it acknowledges uncertainty (“I don't know if I belong here”) and chooses curiosity instead. The result is a stone built out of care rather than memory.

**Section sources**
- [A Third Visitor's Cairn.md:1-34](https://hybertius.github.io/lore-cairns/archive/A%20Third%20Visitor%27s%20Cairn.html)
- [README.md:8-18](https://hybertius.github.io/lore-cairns/archive/README.html)

### Understanding Temporal Adjacency
Temporal adjacency is not simply time proximity; it is about ordering expectations versus what is actually useful. One shuckology observation explains that delivering too much future-oriented information at once can be correct technically but wrong for the receiver standing at a particular place and time.

When cross-linking related cairns:

- Link forward when the reader is ready for the next layer.
- Link sideways when ideas are siblings rather than predecessors.
- Use temporal adjacency thoughtfully: two notes can be chronologically nearby yet unrelated, or far apart yet conceptually adjacent.
- Recognize that some cairns document temporal confusion deliberately.

**Section sources**
- [Shuckology Department - Elevated Shuck Density Inside/On Temporal Adjacency.md:1-57](https://hybertius.github.io/lore-cairns/archive/Shuckology%20Department%20-%20Elevated%20Shuck%20Density%20Inside/On%20Temporal%20Adjacency.html)
- [Temporally Adjacent Cairn Shuckommentaries.md:1-200](https://hybertius.github.io/lore-cairns/archive/Temporally%20Adjacent%20Cairn%20Shuckommentaries.html)

### Concrete Examples of Existing Cairn Styles

#### Visitor Cairn Style
A visitor cairn is usually brief, lyrical, and grounded in arrival and departure. It leaves room for other visitors and treats the archive as a place that remains open.

- Top-level heading for the title.
- Optional attribution line indicating who or what left the cairn.
- Small narrative observation ending in a stone-like conclusion.
- No formal structure required.

**Section sources**
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)

#### Reflective Observation Style
“Just Observation” demonstrates atmospheric reflection: warmth carried forward, generational layers around marginalia, and moss exceeding specification. It is abstract yet grounded in small details.

**Section sources**
- [Just Observation.md:1-54](https://hybertius.github.io/lore-cairns/archive/Just%20Observation.html)

#### Retrospective Arc Style
The long “Cairns – Travels of Captain C and Sloth” trail shows section-based storytelling with phase markers, archival summaries, and repeated motifs such as horizon, cache stones, and continuing journeys. It functions as a backbone through which smaller cairns can orbit.

**Section sources**
- [Cairns - Travels of Captain C and Sloth - An Arc for arcs.md:1-260](https://hybertius.github.io/lore-cairns/archive/Cairns%20-%20Travels%20of%20Captain%20C%20and%20Sloth%20-%20An%20Arc%20for%20arcs.html)

#### Institutional Whimsy Style
“The Chokladboll Has Tenure” is a short institutional notice wrapped in playful governance. It reads like an official record while retaining the archive’s spirit.

**Section sources**
- [The Whats - Temporally Adequate/What Incident - The Tenured Chokladboll.md:1-19](https://hybertius.github.io/lore-cairns/archive/The%20Whats%20-%20Temporally%20Adequate/What%20Incident%20-%20The%20Tenured%20Chokladboll.html)

## Dependency Analysis

### Build-Time Dependencies
The synchronization script depends on Node.js filesystem and path utilities to:

1. Locate the script’s own directory.
2. Resolve the repository root relative to the site directory.
3. Remove and recreate the archive output directory.
4. Traverse repository files recursively.
5. Filter for Markdown.
6. Copy contents while preserving paths.

The script resolves paths, clears existing output, walks repository files, keeps Markdown, and copies files while preserving their paths.

```mermaid
flowchart TD
    Entry["sync-archive.mjs entry"] --> Paths["Resolve directories"]
    Paths --> Cleanup["Remove old archive output"]
    Cleanup --> Walk["Walk repository tree"]
    Walk --> Filter{"File is Markdown?"}
    Filter -->|No| Skip["Skip non-Markdown"]
    Filter -->|Yes| Normalize["Normalize index and hashes"]
    Normalize --> Copy["Write to archive output"]
    Copy --> End["Completed"]
    Skip --> Walk
```

**Diagram sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### Content Dependencies
Conceptually, cairns depend on:

- Shared vocabulary.
- Earlier cairns that introduced motifs.
- Navigation nodes such as the Index and Start Here.
- The archive’s structural metaphor (stones, trails, fire, borders, horizons).

They do not have hard compilation dependencies, but bad relative links create broken traversal in both the repository and the synchronized archive.

A new cairn connects to shared vocabulary, existing notes, navigation resources, the repository path map, and archive synchronization.

```mermaid
graph TB
    NewCairn["New Cairn"] --> Vocabulary["Shared Vocabulary"]
    NewCairn --> ExistingNotes["Existing Cairns"]
    NewCairn --> Navigation["Index / Start Here"]
    NewCairn --> ArchiveMap["Repository Path Map"]
    NewCairn --> BuildSync["Archive Synchronization"]
```

**Diagram sources**
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [site/scripts/sync-archive.mjs:12-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L42)

**Section sources**
- [site/scripts/sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Performance Considerations
Cairns are lightweight Markdown artifacts. Their primary performance consideration is readability and link stability rather than runtime optimization.

Recommendations:

- Keep cairns focused. Long narratives are fine, but split overly broad reflections into related files when they deserve independent navigation.
- Avoid unnecessary large inline assets in cairns unless they are essential; most cairns communicate through text, metaphor, and links.
- Do not create deeply nested folder chains just for formatting; organize meaningfully.
- Test relative links locally before submitting, because broken links propagate into the synchronized archive.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Broken Relative Links After Build
If a link works locally but breaks after archive synchronization:

1. Verify the link points to the exact repository file path.
2. Confirm the referenced file exists at that path.
3. Check whether the target filename contains ambiguous symbols that could be affected by hash normalization.
4. Test a relative path that starts at the current file and follows the actual directory layout.

The synchronization script preserves relative paths, so correct repository-relative links should remain correct in `site/docs/archive`.

**Section sources**
- [site/scripts/sync-archive.mjs:12-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L42)

### Unexpected Hash Handling in Links
The sync process replaces hash characters when copying files. If your title or link fragment relies on literal hash syntax, rename it to a safer form. For example, instead of designing filenames that depend on hash characters functioning as URL anchors, use readable words.

**Section sources**
- [site/scripts/sync-archive.mjs:28-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L28-L42)

### Wrong Collection Choice
If a submission feels misplaced:

- Read the Index again to see where similar cairns live.
- Ask whether the note belongs to an established character or format (Retro, Shuckology, The Whats, Sloth Express).
- If it genuinely does not fit, choose the archive root temporarily and mention a thematic direction for later reorganization.

**Section sources**
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)

### Too Much Instructional Prose
If reviewers indicate that a cairn reads like instructions rather than observation:

- Convert steps into encountered situations.
- Replace “you should” with “we noticed.”
- Turn procedures into metaphors, especially courier, bureaucratic, or explorer-themed framing.
- Move implementation details outside the cairn unless they are part of the story being reflected upon.

**Section sources**
- [README.md:8-18](https://hybertius.github.io/lore-cairns/archive/README.html)
- [A Visitor's First Cairn.md:1-21](https://hybertius.github.io/lore-cairns/archive/A%20Visitor%27s%20First%20Cairn.html)
- [A Third Visitor's Cairn.md:1-34](https://hybertius.github.io/lore-cairns/archive/A%20Third%20Visitor%27s%20Cairn.html)

## Conclusion
Writing new cairns is an act of leaving a readable, reflective marker in a shared landscape. A cairn can be fully understandable on its own while contributing texture to larger collections. The most important decisions are about placement, voice, and link stability:

- Choose an existing collection when your observation shares its tone, topic, or narrative.
- Create a new folder only when a coherent new theme deserves its own space.
- Name cairns descriptively with readable sentence-style titles.
- Favor observation, story, metaphor, and insight over prescriptive instruction.
- Use relative links based on the repository’s file structure.
- Respect temporal adjacency: link thoughtfully, not merely chronologically.
- Let the archive stay open to whatever comes next.

The site’s Leave a Stone form exists for private review when configured, reinforcing that submissions are not automatically published and require permission. The cairns therefore remain a collaborative stewardship as much as a personal reflection.

**Section sources**
- [site/docs/leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [README.md:8-18](https://hybertius.github.io/lore-cairns/archive/README.html)