# Getting Started

**Referenced Files in This Document**
- README.md
- INDEX.md
- Start Here.md
- site/index.md
- site/README.md
- site/CARING-FOR-THE-CAIRNS.md

## Table of Contents
1. [Introduction](#introduction)
2. [What You Are Looking At](#what-you-are-looking-at)
3. [How to Start Without Feeling Lost](#how-to-start-without-feeling-lost)
4. [Navigation Patterns](#navigation-patterns)
5. [Thematic Collections and Grouping](#thematic-collections-and-grouping)
6. [Reading Like a Visitor, Not a Student](#reading-like-a-visitor-not-a-student)
7. [Using the Site and the Archive Together](#using-the-site-and-the-archive-together)
8. [Leaving Your Own Stone](#leaving-your-own-stone)
9. [Key Vocabulary](#key-vocabulary)
10. [Common First-Time Questions](#common-first-time-questions)

## Introduction
L.O.R.E. — The Cairns is an archive-driven documentation site that treats notes, reflections, ideas, jokes, and observations as a landscape you can explore rather than a linear manual you must complete. It is built around Markdown cairns, which are individual notes arranged into thematic collections inside a Git repository and rendered into a small VitePress site.

At its core, this project is not designed to be read from top to bottom. It invites readers to follow suggested routes, pick up threads that interest them, wander between related notes, or leave their own reflection for future visitors. Some entries preserve conversation-like movement; others are compact observations. Both forms belong to the same archive.

This guide explains what the archive is, how it differs from traditional documentation, how first-time visitors can begin without pressure, and what recurring terms mean. No prior knowledge of the internal concepts is required before reading.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns → Explore the archive (README + homepage)](https://hybertius.github.io/lore-cairns/)
- [Site README → View the repository source](https://github.com/hybertius/lore-cairns/blob/main/site/README.md)

## What You Are Looking At
The project has two related layers:

| Layer | Role | What it means for readers |
|---|---|---|
| Repository archive | Source material | Markdown files containing cairns, collections, visitor notes, commentary, and the curated index. |
| VitePress site | Published reading experience | A navigable homepage, links into the archive, and optional stone submission features. |
| Generated archive copy | Build output | Automatically created by the build process from the source files and should not be edited directly. |

The source of truth is the repository’s Markdown outside `site/docs/archive/`. The site copies those files during the build so readers can browse the archive through generated pages, but lasting changes belong in the original archived file or in the map index.

```mermaid
flowchart TD
    Reader["Reader"] --> Site["VitePress site"]
    Site --> ArchivedCopy["Generated archive copy under docs/archive"]
    ArchivedCopy <-- "build sync" --> SourceArchive["Repository Markdown archive"]
    MapIndex["Index page"] --> SourceArchive
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Site README → View the repository source](https://github.com/hybertius/lore-cairns/blob/main/site/README.md)
- [Caring for the Cairns → View the repository source](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md)

### Why “Cairns” and Not Pages?
A cairn is a small marker left along a path. In this project, a cairn is a thought, encounter, joke, or observation worth keeping. Instead of forcing every note into rigid topic trees, the archive keeps its folder structure meaningful enough for navigation while leaving room for meandering connections, layered conversations, and non-linear meaning.

Traditional documentation often assumes one correct entry point, a fixed order, prerequisite knowledge, and a clear endpoint such as “finish chapter five.” L.O.R.E. reverses some of those assumptions: you may stop anywhere, return later, skip parts that do not suit you, and still be participating in the archive’s purpose.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns → Wander the archive (README + homepage)](https://hybertius.github.io/lore-cairns/)

## How to Start Without Feeling Lost
If you have never encountered the archive before, here is the recommended first walk:

1. Begin with **Start Here**.
2. Follow the short suggested route into the opening reflections of the main narrative trail.
3. Pause at the section titled **“The Archive Reveals Its Shape.”**
4. Visit **A Visitor's First Cairn** to see how another reader responded to the terrain.
5. Return to continue only if curiosity remains.

This route is intentionally light. There is no test, no required completion, and no expectation that you must explain yourself. If stopping feels natural, that is allowed. If wandering elsewhere feels better, the Index and theme sections support that choice.

The suggested route moves from Start Here through the main narrative to “The Archive Reveals Its Shape.” From there, readers can continue, visit the visitor note or Index, or pause.

```mermaid
flowchart TD
    StartHere["Start Here"] --> MainNarrative["Main cairn narrative"]
    MainNarrative --> ArchiveShape["Archive reveals its shape"]
    MainNarrative --> ContinueOrWander{"Continue, wander,<br/>or pause?"}
    VisitorNote["A Visitor's First Cairn"] --> ContinueOrWander
    Index["Index"] --> ContinueOrWander
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Start Here → Read the cairn](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

**Related Trails**

*(Section Sources)*

- [Start Here → Read the cairn](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Navigation Patterns
There are three supported navigation models, and readers are free to move between them:

| Mode | When to use it | What it provides |
|---|---|---|
| Suggested path | First visits, uncertainty, or wanting guidance | A short welcome route and early narrative trail. |
| Curated paths | Deeper exploration around familiar themes | Collections such as Retro cairns, Shuckology, The Whats, and other groupings. |
| Free wandering | Curiosity-driven browsing | Clicking links, following themes, reading visitor notes, or returning to the Index. |

Suggested paths help newcomers enter smoothly. Curated paths help readers organize interest. Free wandering matches the archive’s design: ideas repeat across notes, so jumping between related materials is part of how the archive works.

The Index is especially useful for locating major collection areas such as:

- Trailheads
- Visitor cairns
- First trails and adjacent notes
- Meandering Courier Services — Sloth Express
- Retro cairns
- Shuckology
- The Whats
- The cairns archive
- Observations of observations

**Related Trails**

*(Section Sources)*

- [Index → Browse the cairns](https://hybertius.github.io/lore-cairns/archive/index.html)

## Thematic Collections and Grouping
Collections are grouped folders of related notes. They are not strictly ordered curricula. For example, the Retro cairns are described as grouped into collections where numbering gives a rough chronology, not a demanded sequence. Gaps may appear because this edition is a cleaned-up, curated reading copy of a larger archive.

Some groups signal a different kind of content:

- **Retro cairns**: Reflections with narrative elements, dragons, and conceptual layers.
- **Shuckology**: Investigations, reports, observations, and playful technical commentary.
- **The Whats**: Theme-heavy notes about systems, incidents, policies, databases, administration, and metaphors.
- **Visitor cairns**: Notes left by earlier readers after exploring a subset of the archive.
- **Meandering Courier Services — Sloth Express**: Narrative fragments resembling dispatches, receipts, and reports.

The folder names and titles are part of the archive’s shared language. They should not be treated as strict metadata fields unless a file itself defines them. Their main job is to make references easier to follow and to help readers locate similar material.

The Cairns Archive branches into thematic groups: Retro cairns, Sloth Express, Shuckology, The Whats, and visitor notes, with the Index and trailheads helping readers choose a path.

```mermaid
graph TB
    Archive["Cairns Archive"] --> Top["Top-level thematic groupings"]
    Top --> Retro["Retro cairns<br/>Reflections and narrated observations"]
    Top --> Sloth["Meandering Courier Services<br/>Dispatch-style fragments"]
    Top --> Shuckology["Shuckology<br/>Reports and observations"]
    Top --> Whats["The Whats<br/>Theme-heavy explorations"]
    Top --> Visitors["Visitor cairns<br/>Notes from earlier readers"]
```

**Adjacent Cairns**

*(Diagram Sources)*

- [Index → Browse collections and trails](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here → Follow a suggested route](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [L.O.R.E. Cairns → Explore the landscape](https://hybertius.github.io/lore-cairns/)

**Related Trails**

*(Section Sources)*

- [Index → Browse collections and trails](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Start Here → Follow a suggested route](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)
- [L.O.R.E. Cairns → Explore the landscape](https://hybertius.github.io/lore-cairns/)

## Reading Like a Visitor, Not a Student
This is important for first-time readers:

- Do not feel required to read every note.
- Do not need to memorize internal terminology before starting.
- May stop whenever something becomes unclear.
- May return later when context has settled.
- Can treat visitor cairns as companions rather than tests.
- Can let curiosity guide attention instead of forcing completion.

If a thread feels obscure, try another path and return later—or do not. Recurring terms, jokes, and motifs belong to a shared vocabulary, not prerequisites. Many notes deliberately reference things that become clearer through repeated exposure rather than upfront explanation.

The site expresses this philosophy on its homepage: there is no required order, you can follow a path, pick up a thread, or wander elsewhere, and visitors are welcome to read, reflect, and optionally leave a stone.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns → Explore without a fixed order (README + homepage)](https://hybertius.github.io/lore-cairns/)
- [Start Here → Follow a suggested route](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Using the Site and the Archive Together
Choose your entry based on your goal.

| Goal | Recommended start |
|---|---|
| Newcomer welcome and first walk | Homepage hero action **Start wandering**, or **Start Here.md** |
| Browse all collection areas | Homepage action **Browse the map**, or **INDEX.md** |
| See what readers have already experienced | Visitor cairns in the Index |
| Explore a particular theme | Index → relevant thematic group |
| Work on the repository or site | Read the site README and Caring for the Cairns |

The VitePress site uses relative links throughout the Markdown archive, so navigation remains stable even if the archive is browsed directly in a repository viewer. However, edit source files outside `site/docs/archive/`; the generated archive copy is rebuild output.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns homepage → Start wandering or browse the map](https://hybertius.github.io/lore-cairns/)
- [Caring for the Cairns → View the repository source](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md)

## Leaving Your Own Stone
L.O.R.E. is inclusive: readers may simply observe, respond selectively, or participate as much as they wish. For visitors who want to leave a small record, the public site offers a form link from the homepage. The actual publishing path depends on configuration and permission checks, not automatic publication.

In practice:

- Submissions are privately reviewed.
- Publication is not automatic.
- Acceptance by the hosting provider does not guarantee instant email delivery.
- Nothing is published until permission is clear.
- Private submissions, credentials, and personal inbox details must stay out of public files.

For contributors who want to care for existing cairns rather than submit new stones, refer to **Caring for the Cairns**. That file distinguishes editing source archives, changing the welcome page, running the local site, reviewing stones, and troubleshooting deployments.

**Related Trails**

*(Section Sources)*

- [Leave a Stone → See the invitation (README + homepage)](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [Site README → View private-submission and setup notes](https://github.com/hybertius/lore-cairns/blob/main/site/README.md)
- [Caring for the Cairns → View contributor guidance](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md)

## Key Vocabulary
| Term | Meaning in this project |
|---|---|
| Cairn | A small marker in the archive: a thought, encounter, joke, or observation worth keeping. |
| Archive | The curated set of Markdown notes and collections that form L.O.R.E. |
| Collection | A themed group of cairns sharing a folder, topic, or voice. |
| Trailhead | An invitation or starting note intended to help first visitors begin. |
| Visitor cairn | A note left by an earlier reader after navigating part of the archive. |
| Shuck / shuckology | Internal theme vocabulary used across several collections; not a formal system document. |
| The Whats | A thematic area of notes exploring systems, metaphors, administrative situations, and questions. |
| Stone | Informal wording for a submitted note or message that will be reviewed before publication. |

Recurring names such as Captain C, Sloth, Tera, and others are part of the archive’s voice and storytelling environment. Readers should not assume these characters represent a rigid role list before encountering their contexts in the archive.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns → Explore the shared language (README + homepage)](https://hybertius.github.io/lore-cairns/)
- [Start Here → Begin the first walk](https://hybertius.github.io/lore-cairns/archive/Start%20Here.html)

## Common First-Time Questions

**Must I finish any cairn?**  
No. The project explicitly discourages treating this as a book to be read from beginning to end. Stop when the note has served you.

**Do I need background knowledge?**  
No. Concepts appear gradually, and readers can follow another path and return later. Shared vocabulary is part of the archive, not an entrance exam.

**Why is there no single “right” place to begin?**  
Because the archive treats exploration as meaningful. Suggested routes exist, but curiosity-driven wandering is equally supported.

**Is there search functionality built into this guide?**  
This guide does not implement full-text search features. Use the site’s homepage actions, the Index, browser search within the current page, or GitHub’s built-in repository search. If searching becomes difficult, return to the Index and choose a thematic area.

**What happens after I visit?**  
You may read more, return another day, explore visitor cairns, or leave a stone if invited. Nothing is expected.

**Where do permanent changes live?**  
Permanent source edits belong in the repository’s Markdown archive, not the generated `docs/archive` copy. Site layout changes use the VitePress files under `site`, and deployment goes through the configured workflow.

**Related Trails**

*(Section Sources)*

- [L.O.R.E. Cairns → Explore the archive (README)](https://hybertius.github.io/lore-cairns/)
- [Index → Browse the cairns](https://hybertius.github.io/lore-cairns/archive/index.html)
- [Caring for the Cairns → View contributor guidance](https://github.com/hybertius/lore-cairns/blob/main/site/CARING-FOR-THE-CAIRNS.md)

## Conclusion
L.O.R.E. — The Cairns is not a textbook. It is an archive of linked observations, records, and echoes organized into cairns and thematic collections. A cairn is a trail marker, not a mandatory step. As a newcomer, you can begin with **Start Here**, trust that stopping or wandering is valid, and return whenever a thread calls to you again. Use the Index to locate groups, visitor cairns for companionship, and the homepage actions for guided discovery. Above all, bring whatever level of curiosity, patience, or skepticism feels natural—and know that this archive makes room for people who arrive differently each time.