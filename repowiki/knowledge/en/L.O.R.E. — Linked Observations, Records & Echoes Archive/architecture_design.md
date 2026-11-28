The root is a documentation-only repository whose children are thematically independent sub-archives (Retro Cairns, Shuckology Department, The Whats, Sloth Express, Lemonade Treasury, Accidentally Wiser, Root Cairns) plus the publishing layer (`site/`) that renders them via VitePress under `/lore-cairns/`.

Cross-child wiring is deliberately narrative rather than code-based:
- Index entries in `INDEX.md` act as the canonical inter-archive link map, referencing child folders by their full filesystem path via relative links; this is how the archives discover one another without build-time assembly.
- Each child contributes Markdown files using the same shared lexicon (cairn, shuck, what, temporal adjacency, Captain C, Sloth) so that prose-level cross-references between unrelated departments remain stable across versions.
- `site/` consumes the flat tree rooted here: its prebuild copies all Markdown from this repo's own content into the VitePress docs source, then exposes it at `/lore-cairns/`. The child archives therefore co-exist only as sibling directories on disk — there is no shared schema, SDK, or runtime boundary between them.
- `.github/workflows/` provides the CI pipeline that builds and deploys the static site; `.github/copilot-instructions.md` supplies LLM-side conventions for navigating the archive.

In short, cohesion comes from the shared index manifest and the shared prose vocabulary; isolation is enforced purely by directory layout and by the static-site consumer.