# Contributing Content

**Referenced Files in This Document **
- README.md
- INDEX.md
- CARING-FOR-THE-CAIRNS.md
- SESSION-HANDOFF.md
- index.md
- leave-a-stone.md
- config.ts
- StoneForm.vue
- sync-archive.mjs
- Start Here.md
- Meandering Courier Services — Sloth Express/Sloth Express Note 1A.md
- Retro Cairns - Layered Like An Onion/Annoyingly Robust Composition 1/Retro Cairn 1st - Setting An Example.md

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure for Contributors](#project-structure-for-contributors)
3. [Thematic Collections and Folder Naming](#thematic-collections-and-folder-naming)
4. [Cairn Markdown Conventions](#cairn-markdown-conventions)
5. [Relative Linking Strategy](#relative-linking-strategy)
6. [Visitor Contributions: Leave a Stone Workflow](#visitor-contributions-leave-a-stone-workflow)
7. [Private Review, Permission, and Publication](#private-review-permission-and-publication)
8. [When to Create or Reuse a Collection](#when-to-create-or-reuse-a-collection)
9. [Cross-Linking Related Cairns](#cross-linking-related-cairns)
10. [Writing in the Cairns' Tone](#writing-in-the-cairns-tone)
11. [Review and Publishing Pipeline](#review-and-publishing-pipeline)
12. [Troubleshooting Contributions](#troubleshooting-contributions)
13. [Conclusion](#conclusion)

## Introduction
L.O.R.E. — The Cairns is a curated collection of notes, reflections, jokes, and recurring observations. A cairn is a small marker left along a path: a thought, encounter, fragment, or conversation worth preserving. The archive supports wandering as much as structure, so contributors should balance clarity with the project's reflective, exploratory voice.

The repository root contains the source cairns. `site/` holds the VitePress site, configuration, the “Leave a Stone” form, and instructions for maintainers. It does not contain the authoritative cairns themselves except as a generated copy.

The repository archive feeds the synchronization script and index. Site pages and configuration connect to the visitor form and generated site.

```mermaid
graph TB
    Archive["Repository Root<br/>Archive Source Cairns"] --> Sync["sync-archive.mjs<br/>Generates site/docs/archive"]
    Archive --> Index["INDEX.md<br/>Browseable Map"]
    SiteDocs["site/docs<br/>Site Pages"] --> FormPage["leave-a-stone.md<br/>Invitation"]
    FormPage --> FormComponent["StoneForm.vue<br/>Submission UI"]
    SiteConfig[".vitepress/config.ts<br/>Navigation & Routes"] --> SiteHome["site/docs/index.md<br/>Welcome Page"]
    Sync --> StaticSite["VitePress Build Output"]
```

**Diagram sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)

**Section sources**
- [README.md:1-24](https://hybertius.github.io/lore-cairns/archive/README.html)

## Project Structure for Contributors
Contributors need to distinguish three spaces:

| Space | Purpose | How to Edit |
|---|---|---|
| Repository root | Actual cairns and thematic collections | Change the original Markdown file directly here |
| `site/docs/` | Site pages such as the welcome page and the “Leave a Stone” invitation | Edit site-facing documentation and navigation content |
| `site/docs/archive/` | Generated copy rebuilt during the build | Do not edit manually; it is recreated from the root archive |

The guidance explicitly says authors should add or edit a cairn by changing its original Markdown file outside `site/`. If a new cairn should appear on the map, update `INDEX.md`. Never edit `site/docs/archive/` by hand because the sync script removes and rebuilds that directory on every run.

The archive includes both top-level cairns and deep thematic collections. The root `README.md` explains that this edition is static, visitor submissions are privately reviewed, and existing folder structure should be retained so references remain navigable.

**Section sources**
- [CARING-FOR-THE-CAIRNS.md:6-16](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L6-L16)
- [README.md:7-18](https://hybertius.github.io/lore-cairns/archive/README.html)

## Thematic Collections and Folder Naming
Existing collections show how folders express theme, tone, ownership, and relationship rather than rigid taxonomy.

Examples include:

| Theme | Folder Example | What It Communicates |
|---|---|---|
| Experimental reflections | `Retro Cairns - Layered Like An Onion/` | Grouped reflections with an intentionally layered structure |
| Playful narrative sequences | `Meandering Courier Services — Sloth Express/` | Notes told through characters and correspondence |
| Technical observation archives | `Shuckology Department - Elevated Shuck Density Inside/` | Reports, diagnoses, and department-style commentary |
| Meta questions and concepts | `The Whats - Temporally Adequate/` | Conceptual pieces exploring ideas framed as “What” |
| Visitor records | Top-level files like `A Second Visitor's Cairn.md` | Responses tied to visitors rather than an internal system |
| Internal procedures | `The Lemonade Treasury Department/` | Procedural, bureaucratic, or administrative reflection |

Folder names use spaces, punctuation, dashes, and em-like separators. They favor expressive human-readable titles over programmatic identifiers. New contributors should choose a name that reflects the spirit of the content while remaining stable enough for cross-reference maintenance.

### Choosing Between a New Folder and an Existing Collection
Use an existing collection when a new cairn:

- Continues an established theme
- Shares characters, terminology, or ongoing narrative
- Responds directly to earlier cairns in the same arc
- Would otherwise duplicate an existing conceptual category

Create a new collection only when:

- The idea is substantially different in scope, vocabulary, or audience
- Existing themes cannot comfortably contain it without confusing readers
- The project’s own language already suggests a distinct place
- The curator agrees that the distinction aids navigation

The project’s index acts as a published map. When adding thematic content, review the existing groupings before proposing a new section.

**Section sources**
- [INDEX.md:37-135](https://hybertius.github.io/lore-cairns/archive/index.html)
- [README.md:16-22](https://hybertius.github.io/lore-cairns/archive/README.html)

## Bairn Markdown Conventions
There are no strict schema requirements documented in this repository, but several conventions emerge naturally from existing cairns.

### Title
Use one top-level heading per cairn. Prefer clear, readable titles that signal what the reader will encounter. Long archival titles exist, especially in older material, but shorter titles help both discovery and cross-referencing.

### Opening
Begin with a reflective, accessible entry point rather than dry procedural description. Visitors can arrive with curiosity instead of prerequisites. The project repeatedly welcomes readers who do not have to read everything.

### Body Organization
Longer cairns often organize thoughts under gentle headings such as:

- Terrain
- Observation
- Importance
- Future Traveller Notes
- Unexpected Findings
- Persistence
- Translation
- Friction

Shorter cairns may rely on short paragraphs, conversational shifts, or informal labels. The guiding principle is intelligibility over uniformity.

### Images and Formatting
The project is built with VitePress and uses Markdown rendering. Avoid relying on complex document types unless they survive Markdown processing. Keep images simple, clearly referenced, and intentionally relevant to the cairn.

### Metadata
The current contributor process does not require YAML front matter for individual cairns. Site pages under `site/docs/` may include Vue/VitePress metadata, but root archive cairns generally do not.

| Convention | Recommendation |
|---|---|
| Heading level | Use `#` once for the cairn title |
| Subheadings | Use meaningful sections only if they improve readability |
| Paragraphs | Short, reflective paragraphs suit the tone well |
| Lists | Acceptable when helpful, not required |
| Head anchors | Allow readers to point to later sections within long cairns |
| Front matter | Not required for standard cairns |

**Section sources**
- [Retro Cairns - Layered Like An Onion/Annoyingly Robust Composition 1/Retro Cairn 1st - Setting An Example.md:1-L200](https://hybertius.github.io/lore-cairns/archive/Retro%20Cairns%20-%20Layered%20Like%20An%20Onion/Annoyingly%20Robust%20Composition%201/Retro%20Cairn%201st%20-%20Setting%20An%20Example.html)
- [Meandering Courier Services — Sloth Express/Sloth Express Note 1A.md:1-23](https://hybertius.github.io/lore-cairns/archive/Meandering%20Courier%20Services%20%E2%80%94%20Sloth%20Express/Sloth%20Express%20Note%201A.html)
- [Start Here.md:1-40](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Relative Linking Strategy
Because cairns live in nested folders, links must be relative so they work whether someone opens the repository in an IDE, browses raw Markdown, or views the rendered site.

### Folder Paths
Use dot-relative segments (`../`) to leave a folder and `/` to enter it. For example:

- Moving sideways across the root: `[Another Cairn](Other File.md)`
- Leaving a subfolder: `[Parent Note](../Some Parent Note.md)`
- Entering another thematic collection: `[Related Cairn](Related Collection/Related Cairn.md)`
- Going down into a deeply nested cairn: `[Deeper Note](Collection/Subfolder/Deep Cairn.md)`

### Anchored Links Within Long Cairns
A long cairn can link to a named section by placing an anchor after `#`. This supports the project’s practice of suggesting partial routes, such as beginning at a particular subsection rather than forcing a full read.

### Cross-Relevance Without Duplication
Cross-link related cairns by explaining briefly why they connect. Good cross-references describe context so the reader understands whether the linked piece is essential reading, optional background, or a playful parallel.

### Avoiding Fragility
Avoid absolute URLs pointing to external sites for ordinary cairn references. Reserve those for genuinely external resources. Internal cairns should preserve the project’s self-contained walking metaphor.

The sync script also normalizes special cases: `INDEX.md` is copied as `index.md`, and certain characters such as `#` are converted to hyphens in output paths. This makes route stability easier when referencing archive locations.

Same-collection links use a local filename or `./`; links to a parent folder use `../`, and deeper paths add segments. The sync process preserves these relative links.

```mermaid
flowchart TD
    A["Author edits cairn in repository root"] --> B["Write relative links<br/>between cairns"]
    B --> C{"File inside same collection?"}
    C -->|Yes| D["Use ./ or local filename"]
    C -->|No| E["Use ../ to move up<br/>then / into target folder"]
    E --> F{"Target has deep nesting?"}
    F -->|Yes| G["Continue / segments"]
    F -->|No| H["Reach final .md file"]
    G --> H
    H --> I["Sync builds site/docs/archive"]
    I --> J["Links preserved as written"]
```

**Diagram sources**
- [sync-archive.mjs:10-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L42)

**Section sources**
- [SYNC-ARCHIVE.MJS:10-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L42)
- [START HERE.MD:12-29](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Visitor Contributions: Leave a Stone Workflow
The “Leave a Stone” page invites people to submit a thought, observation, question, or small encounter. It does not require prior familiarity with the archive, nor does it expect polished prose.

A visitor opens the form and sends a stone to a private endpoint. The visitor sees a status response; maintainers review it privately and manually add accepted submissions to the archive.

```mermaid
sequenceDiagram
    participant Visitor as "Visitor"
    participant Form as "StoneForm.vue"
    participant Endpoint as "Private Review Endpoint"
    participant Curator as "Curator Inbox"
    participant Archive as "Cairn Archive"

    Visitor->>Form: Opens “Leave a Stone”
    Form->>Endpoint: Sends submitted stone (if configured)
    Endpoint-->>Form: Submission status
    Form-->>Visitor: Status message<br/>Not automatically published
    Visitor->>Curator: Submission appears in private inbox
    Curator->>Archive: Adds accepted cairn by hand
```

**Diagram sources**
- [StoneForm.vue:6-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L6-L177)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

The form captures:

| Field | Required? | Purpose |
|---|---:|---|
| Title | No | Helps identify or frame the submission |
| Text | Yes | The stone itself |
| Byline | No | Optional name, alias, or signature |
| Private review confirmation | Yes (checkbox) | Confirms the visitor understands this is not automatic publication |
| Publication permission | No (checkbox) | Indicates whether the author permits public inclusion if accepted |

The form only becomes active when the configured submission endpoint exists. If not, visitors see a status message indicating that the private inbox is being prepared.

**Section sources**
- [STONEFORM.VUE:6-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L6-L177)
- [LEAVE-A-STONE.MD:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Private Review, Permission, and Publication
Submission is not publication. This distinction is central to the project’s stewardship model.

| Process | What Happens | Who Acts |
|---|---|---|
| Submission | Stone enters the private review pipeline | Visitor submits via the website form |
| Private review | A curator reads the stone separately from public archive history | Curator or approved maintainer |
| Permission decision | Publication may require explicit authorization | Author and/or curator |
| Manual publication | Accepted cairn is added by hand to the archive | Curator or maintainer |

The project documentation states explicitly that visitor notes present in the curated edition were reviewed and selected. Automatic publication is disabled; nothing is published unless accepted and manually added.

When submitting a stone, remember:

- A stone does not grant publication rights
- The author must authorize public inclusion where possible
- Sensitive personal information should not be shared in a public-facing or archived channel
- There is no promise of publication or a response
- Absence of an email address means contact may not be possible

Submissions enter review and may be published or rejected. If permission is needed, maintainers request it before publishing; rejected items can be archived with an explanatory note.

```mermaid
stateDiagram-v2
    [*] --> Submitted : "Visitor completes form"
    Submitted --> UnderReview : "Submitted for private review"
    UnderReview --> NeedsPermission : "Publication authorization unclear"
    UnderReview --> Published : "Authorization confirmed"
    UnderReview --> Rejected : "Does not fit archive"
    NeedsPermission --> Published : "Permission obtained"
    NeedsPermission --> ArchivedWithNote : "Limited contextual record"
    Published --> [*]
    Rejected --> [*]
```

**Diagram sources**
- [StoneForm.vue:33-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L33-L124)
- [CARING-FOR-THE-CAIRNS.md:17-26](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L17-L26)

**Section sources**
- [README.md:13-15](https://hybertius.github.io/lore-cairns/archive/README.html)
- [CARING-FOR-THE-CAIRNS.md:17-26](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L17-L26)
- [STONEFORM.VUE:33-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L33-L124)

## When to Create or Reuse a Collection
Use the following decision path:

Contributors check for an existing theme, consult the index and README if unsure, choose an existing or new collection, update the index, and submit changes for review.

```mermaid
flowchart TD
    Start([New contribution]) --> ConsiderTheme["What theme or experience is this cairn about?"]
    ConsiderTheme --> Match["Does an existing collection match this theme?"]
    Match -->|Yes| Contribute["Contribute to the existing collection"]
    Match -->|Maybe| CheckIndex["Check INDEX.md and README guides"]
    CheckIndex --> Decision{"Is a new grouping clearer?"}
    Decision -->|No| Contribute
    Decision -->|Yes| ProposeNew["Propose a carefully named new collection"]
    ProposeNew --> IndexUpdate["Update INDEX.md to place the collection on the map"]
    Contribute --> IndexUpdate
    IndexUpdate --> End([Submit changes for review])
```

Practical signals that a new collection makes sense:

- A new vocabulary dominates the text
- Characters, metaphors, or format differ materially
- Adding it elsewhere would split the reader’s attention
- The project language already hints at a separate space
- The curator has confirmed the need

Signals favoring reuse:

- The cairn extends an existing thread
- Shared terms make the connection clearer
- Creating another collection duplicates an existing organizational idea
- Navigation would become fragmented

**Section sources**
- [INDEX.md:1-20](https://hybertius.github.io/lore-cairns/archive/index.html)
- [INDEX.md:37-135](https://hybertius.github.io/lore-cairns/archive/index.html)

## Cross-Linking Related Cairns
Good cross-linking preserves continuity without requiring the reader to traverse the whole archive.

Recommended practices:

1. Explain relevance in the surrounding sentence or paragraph.
2. Prefer short contextual descriptions over raw links where possible.
3. Use relative paths for all internal cairns.
4. Anchor into meaningful sections of long cairns rather than always linking to the top.
5. Distinguish required reading from suggested context.
6. Update `INDEX.md` when introducing a new landmark, especially near the thematic grouping or collection that belongs there.

The index demonstrates several useful patterns:

- High-level collection titles with indented entries
- Brief descriptions beside some items
- Cross-references across collections when topics overlap
- Explicit separation between visitor cairns, retro cairns, shuckology, “the Whats,” and other themes

A cairn can link to directly related content, optional background, or a playful parallel; related links connect shared concepts across collections.

```mermaid
graph LR
    A["Current Cairn"] --> B["Directly Related Cairn"]
    A --> C["Optional Background"]
    A --> D["Playful Parallel or Running Joke"]
    B --> E["Shared Concept Across Collections"]
```

**Diagram sources**
- [INDEX.md:20-148](https://hybertius.github.io/lore-cairns/archive/index.html)

**Section sources**
- [INDEX.md:1-148](https://hybertius.github.io/lore-cairns/archive/index.html)

## Writing in the Cairns' Tone
The archive values reflection, ambiguity, playfulness, observation, and collaboration over technical rigidity. Effective cairns tend to:

- Treat uncertainty as meaningful rather than a defect
- Use metaphors like terrain, paths, cairns, dragons, sloth, and echoes consistently
- Welcome readers without demanding prerequisites
- Allow notes to meander where that fits the insight
- Be candid about what was misunderstood, still unresolved, or discovered later
- Preserve humor alongside serious ideas

A strong cairn often begins with something observed—a conversation, environment, artifact, failure, joke, or moment—then moves outward toward meaning, concern, persistence, or invitation. Longer cairns can revisit assumptions, translate ideas, and trace friction without turning the piece into a formal report.

For a visitor submitting a stone, the main expectation is honesty and clarity rather than perfection. The site tells contributors that a small thought or encounter is enough.

**Section sources**
- [SITE/DOCS/INDEX.MD:14-33](https://hybertius.github.io/lore-cairns/index.html)
- [SITE/DOCS/LEAVE-A-STONE.MD:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [RETRO CAIRN 1ST SETTING AN EXAMPLE.MD:1-L200](https://hybertius.github.io/lore-cairns/archive/Retro%20Cairns%20-%20Layered%20Like%20An%20Onion/Annoyingly%20Robust%20Composition%201/Retro%20Cairn%201st%20-%20Setting%20An%20Example.html)

## Review and Publishing Pipeline
Maintainers should treat the root archive as the single source of truth. The build process runs a sync script that copies Markdown from the repository root into `site/docs/archive/`.

The publishing pipeline commits archive changes, runs GitHub Actions and the sync script, generates the archive, builds the VitePress site, and deploys it to GitHub Pages.

```mermaid
flowchart TD
    Commit["Commit archive changes to main"] --> Actions["GitHub Actions build"]
    Actions --> Sync["Run sync-archive.mjs"]
    Sync --> Generate["Generate site/docs/archive"]
    Generate --> Build["VitePress build"]
    Build --> Deploy["Automatic GitHub Pages deploy"]
```

**Diagram sources**
- [README.md:10-18](https://hybertius.github.io/lore-cairns/archive/README.html)
- [PACKAGE.JSON](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L11)
- [SYNC-ARCHIVE.MJS:10-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L42)

Before publishing changes:

1. Verify the intended files live under the repository root, not `site/docs/archive/`.
2. Confirm that any new cairn is linked from `INDEX.md` if it should appear in the map.
3. Test relative links locally.
4. Commit only source and documentation changes; ignore generated output and dependencies.
5. Push to `main` to trigger automated deployment.
6. Inspect the deployed site for routing and link correctness.

The maintainer guide advises using GitHub Actions logs when things fail, treating Formspree acceptance as delivery evidence rather than proof of email receipt, and keeping credentials out of public repositories.

**Section sources**
- [CARING-FOR-THE-CAIRNS.md:17-54](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L17-L54)
- [PACKAGE.JSON:4-11](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L4-L11)

## Troubleshooting Contributions

| Problem | Likely Cause | Resolution |
|---|---|---|
| New cairn does not appear in site index | Not linked from `INDEX.md` | Add it to the appropriate thematic section |
| Local preview shows stale archive | `site/docs/archive/` is generated, not editable | Rely on rebuild; do not hand-edit generated copy |
| Relative link breaks after building | Incorrect `../` path or missing destination file | Recompute from repository root perspective |
| Anchor link points to wrong section | Missing or changed heading | Verify both source heading and anchor |
| Build fails | Dependencies missing, invalid Markdown, or generation error | Install dependencies, rebuild, inspect Action log |
| “Leave a Stone” is unavailable | Submission endpoint not configured | Confirm Formspree endpoint in environment settings |
| Submission succeeds but no email arrives | Provider routing, spam filter, or misconfiguration | Check notifications, inbox, spam folder, and provider settings |
| Private stone appears publicly | Stone was manually committed incorrectly | Follow publication permissions; remove or quarantine sensitive content |

Important reminders:

- Formspree acceptance does not prove that an email reached the curator.
- Acceptance by the form service is not automatic approval to publish.
- Always confirm permission before adding a visitor stone to the archive.
- Protect privacy even when diagnosing failures.

**Section sources**
- [CARING-FOR-THE-CAIRNS.md:17-54](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md#L17-L54)
- [STONEFORM.VUE:14-31](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L14-L31)

## Conclusion
Contributing to L.O.R.E. — The Cairns is less about rigid templates and more about leaving thoughtful markers that others can follow, question, or return to. Authors should create cairns that belong, give them stable descriptive names, organize their reflections in clear but flexible sections, link relatively, and keep the project’s reflective journey at the center. Visitor contributions enter through private review, not automation, and publication remains a deliberate act of stewardship. The result is a living archive that preserves conversation while inviting future readers to wander.