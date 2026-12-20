# Archive Synchronization Script

**Referenced Files in This Document**
- sync-archive.mjs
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
9. [Conclusion](#conclusion)

## Introduction
The `sync-archive.mjs` script is a Node.js utility that synchronizes Markdown content from the repository root into a generated archive under `site/docs/archive`. Its primary purpose is to produce a stable, published representation of Markdown source files while normalizing filenames and content for safe handling by the VitePress site generator. The script does not alter original repository files; it creates or replaces a dedicated output directory during each run.

This document explains:

- How the script traverses the repository tree.
- How directories are preserved relative to the repository root.
- How filenames are normalized, including the special `INDEX.md` → `index.md` rule and hash-related transformations.
- Which files are included and which are filtered out.
- How filesystem operations and path resolution work across platforms.
- Expected input/output structures.
- Error handling behavior and common troubleshooting scenarios.
- Relationship to the surrounding project configuration.

## Project Structure
The script lives inside the `site` subproject and uses sibling directories as inputs and outputs:

| Role | Location | Purpose |
|---|---|---|
| Source archive root | Repository root | Contains user-contributed Markdown documents and nested thematic folders. |
| Script location | `site/scripts/sync-archive.mjs` | Entry point executed by Node.js. |
| Generated output | `site/docs/archive` | Cleanly regenerated destination containing only selected Markdown files. |
| Site package configuration | `site/package.json` | Declares dependencies and scripts used within this subproject. |

Conceptually, the repository structure looks like this before synchronization:

The script reads Markdown from the repository root and writes a generated copy to site/docs/archive; the site then presents that archive to readers.

```mermaid
graph TB
    RepoRoot["Repository Root<br/>Markdown and folder hierarchy"] --> ArchiveDir["Generated Archive Directory<br/>site/docs/archive"]
    Scripts["Script<br/>site/scripts/sync-archive.mjs"] --> RepoRoot
    Scripts --> ArchiveDir
```

[No sources needed since this diagram shows conceptual layout rather than mapping to specific code structure lines]

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Core Components
The script is compact but performs several important responsibilities:

| Area | Responsibility |
|---|---|
| Module imports | Uses Node.js built-in asynchronous filesystem APIs and path utilities. |
| Path construction | Computes script directory, site directory, repository root, and output archive path. |
| Output initialization | Deletes and recreates the archive directory so output remains clean. |
| Recursive traversal | Walks every descendant of the repository root. |
| Filtering | Skips excluded directories and non-Markdown files. |
| Normalization | Converts index file names and substitutes unsafe characters. |
| File copying | Reads source files as UTF-8 text, applies normalization, and writes destination files. |

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

## Architecture Overview
At runtime, the script executes in this order:

1. Import Node.js modules for asynchronous filesystem I/O, path manipulation, and URL-to-filename conversion.
2. Compute working directories based on where the script was loaded from.
3. Remove any existing archive directory.
4. Create a fresh archive directory.
5. Begin recursive traversal at the repository root.
6. For each filesystem entry:
   - Skip excluded directory names.
   - Recurse into subdirectories.
   - Process only regular files with `.md` extensions.
   - Compute an output-relative path and normalize both filename and content.
   - Create destination directories as needed.
   - Read, normalize, and write the file.

```mermaid
flowchart TD
    Start["Start sync-archive.mjs"] --> Paths["Resolve script path, site path, repository root, archive output"]
    Paths --> CleanArchive["Remove existing archive directory"]
    CleanArchive --> MakeArchive["Create new archive directory"]
    MakeArchive --> Traversal["Begin recursive traversal at repository root"]
    Traversal --> Entries["Read directory entries"]
    Entries --> FilterEntry{"Entry excluded?"}
    FilterEntry -->|Yes| NextEntry["Skip entry"] --> Traversal
    FilterEntry -->|No| IsDir{"Is directory?"}
    IsDir -->|Yes| Recurse["Recurse into subdirectory"] --> Traversal
    IsDir -->|No| IsFile{"Is regular file and ends with .md?"}
    IsFile -->|No| NextEntry
    IsFile -->|Yes| Normalize["Compute normalized relative path and filename"]
    Normalize --> EnsureDir["Ensure destination directory exists"]
    EnsureDir --> ReadFile["Read source file as UTF-8"]
    ReadFile --> ContentNorm["Normalize file content"]
    ContentNorm --> WriteFile["Write destination file"]
    WriteFile --> Traversal
    NextEntry --> Traversal
    Traversal --> End(["Complete"])
```

**Diagram sources**
- [sync-archive.mjs:4-7](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L4-L7)
- [sync-archive.mjs:9-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L9-L10)
- [sync-archive.mjs:12-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L38)
- [sync-archive.mjs:40-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L40-L42)

## Detailed Component Analysis

### Path Resolution and Workspace Layout
The script builds paths using Node.js path helpers:

- `scriptDirectory` resolves the directory containing `sync-archive.mjs`.
- `siteDirectory` points one level above the `scripts` directory, i.e., `site`.
- `repositoryRoot` points one level above `site`, i.e., the Git repository root.
- `archiveOutput` points to `site/docs/archive`.

Path construction uses `resolve` and `join`, which safely combine fragments across operating systems. Windows backslashes are handled through these path utilities rather than hard-coded separators.

Key behavioral implications:

- The script assumes its logical position inside `site/scripts` relative to the site root.
- The repository root is assumed to be one parent above `site`.
- All archive output is placed under `site/docs/archive`.

```mermaid
flowchart LR
    Script["sync-archive.mjs<br/>site/scripts/"] --> SiteDir["site"]
    SiteDir --> RepoRoot["Repository Root"]
    Script --> Archive["site/docs/archive"]
```

**Diagram sources**
- [sync-archive.mjs:4-7](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L4-L7)

**Section sources**
- [sync-archive.mjs:1-7](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L7)

### Archive Cleanup and Initialization
On startup, the script removes the archive directory recursively using `rm` with force semantics. It then immediately re-creates the same archive path with `mkdir`.

Design characteristics:

- Output regeneration is always destructive for the archive directory.
- No incremental diffing or change detection is performed.
- Re-running the script produces a consistent, clean output state assuming the same input tree.

Error considerations:

- If removal fails, subsequent operations can fail until the problem is resolved.
- If creation fails, directory traversal may still start but file writes will fail when attempting to create destination paths.

**Section sources**
- [sync-archive.mjs:9-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L9-L10)

### File Traversal Algorithm
The core traversal is implemented in the async function that walks the repository tree:

1. Calls `readdir` with `withFileTypes: true`.
2. Iterates every entry.
3. Checks three filters:
   - Excluded directory names.
   - Whether the entry is a directory.
   - Whether the entry is a regular Markdown file.
4. Recurses into directories.
5. Normalizes and copies eligible files.

Time complexity is approximately linear in the number of filesystem entries considered by the algorithm. Each matched Markdown file is read once and written once. Space usage depends mainly on concurrent promises and individual file buffers; no in-memory staging of the full repository occurs.

```mermaid
flowchart TD
    ReadDir["read readdir(sourceDirectory)"] --> Loop["For each entry"]
    Loop --> NameFilter{"Name equals excluded set?"}
    NameFilter -->|Yes| Next["continue"]
    NameFilter -->|No| BuildPath["Join source directory and entry name"]
    BuildPath --> TypeCheck{"Directory or file?"}
    TypeCheck -->|Directory| Recur["call copyMarkdown recursively"]
    TypeCheck -->|File| ExtCheck{"Has .md extension?"}
    ExtCheck -->|No| Next
    ExtCheck -->|Yes| Copy["Normalize path and content, then write"]
    Recur --> Next
    Next --> Loop
```

**Diagram sources**
- [sync-archive.mjs:12-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L38)

**Section sources**
- [sync-archive.mjs:12-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L38)

### Exclusion Rules
The following entry names are explicitly skipped anywhere they appear during traversal:

| Excluded Name | Reason |
|---|---|
| `.git` | Prevents copying version-control internals into the public archive. |
| `site` | Prevents recursive inclusion of the site directory itself, especially generated output. |
| `node_modules` | Prevents copying installed dependencies. |

These checks happen early in the loop, avoiding unnecessary recursion and file reads.

Note: This implementation compares entry names literally. Therefore, platform casing differences do not automatically make `.git`, `Site`, or `NODE_MODULES` safe. Consumers should ensure consistent naming or extend filters if necessary.

**Section sources**
- [sync-archive.mjs:13-18](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L13-L18)

### Filename Normalization
Filenames undergo two transformations:

| Rule | Behavior |
|---|---|
| Index fallback | A top-level `INDEX.md` becomes `index.md` in the archive. |
| Hash character substitution | Every `#` in the source-relative path is converted to `-`. |

Examples from repository structure:

- Input path: `INDEX.md` → Output path: `site/docs/archive/index.md`
- Input file: `A Subdir/Some/File With # Tag.md` → Output path: `site/docs/archive/A Subdir/Some/File-With -Tag.md`
- Other Markdown filenames retain their relative structure except for `#` → `-` transformation.

Why `INDEX.md` is treated specially:

- Some archives treat `INDEX.md` as a section index.
- VitePress interprets hash characters in URLs as fragments.
- Converting hashes to dashes avoids unintended routing behavior while preserving readability.

Important distinction:

- The `#` replacement applies to the complete normalized relative path, not just the base filename.
- Existing dashes introduced by the normalization remain untouched; there is no separate consolidation step for duplicate dashes.

```mermaid
flowchart TD
    RelPath["Relative repository path"] --> IndexCheck{"Exactly INDEX.md?"}
    IndexCheck -->|Yes| ToIndex["Use index.md"]
    IndexCheck -->|No| KeepRel["Keep relative path"]
    KeepRel --> ReplaceHash["Replace all # with -"]
    ToIndex --> ReplaceHash
    ReplaceHash --> OutputPath["Destination path under archive"]
```

**Diagram sources**
- [sync-archive.mjs:32-34](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L32-L34)

**Section sources**
- [sync-archive.mjs:31-34](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L31-L34)

### File Extension Filtering
Only files whose lowercase names end with `.md` are copied. This means:

| File Type | Included? |
|---|---:|
| `.md` | Yes |
| `.MD` | Yes |
| `.markdown` | No |
| `.txt` | No |
| `.html` | No |
| Binary file named something ending in `.md` after lowercasing | Technically processed by the algorithm, but expected as text. |

The check combines a regular-file test with case-insensitive extension matching.

**Section sources**
- [sync-archive.mjs:25-30](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L25-L30)

### Content Normalization
After reading each Markdown file, the script replaces encoded hash sequences with hyphens:

- `%23` → `-`

This complements the filename path transformation. It helps avoid VitePress treating content-encoded hash strings as fragment references and keeps content more predictable in browser address bars or external links.

Because `readFile` opens the source as UTF-8, this operation works directly on string content. However, this also implies that non-UTF-8 files can cause encoding errors.

**Section sources**
- [sync-archive.mjs:36-37](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L36-L37)

### Cross-Platform Path Resolution
The script delegates cross-platform concerns to Node.js path utilities:

- `dirname` extracts directory portions.
- `join` concatenates segments without relying on literal OS-specific separators.
- `relative` computes a path relative to another path.
- `resolve` resolves absolute paths consistently.

Expected behavior across platforms:

| Concern | Implementation detail |
|---|---|
| Separator handling | Managed by `path.join` and `path.resolve`. |
| Case sensitivity | Filename extensions are normalized via `toLowerCase`. Directory exclusion names are not case-normalized. |
| Absolute vs relative paths | Relative repository paths are computed against the derived `repositoryRoot`, then joined under `archiveOutput`. |
| Rooted paths on Windows | Node.js handles drive letters and absolute roots transparently. |

**Section sources**
- [sync-archive.mjs:1-2](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L2)
- [sync-archive.mjs:4-7](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L4-L7)

### Filesystem Operations Summary
| Operation | API | Purpose |
|---|---|---|
| Remove directory | `rm` with recursive + force | Clear previous archive contents. |
| Create directory | `mkdir` with recursive | Prepare archive root and destination subfolders. |
| List directory entries | `readdir` with `withFileTypes` | Identify files, directories, and names. |
| Read file content | `readFile` with UTF-8 encoding | Load Markdown as text. |
| Write normalized content | `writeFile` | Produce destination Markdown file. |

All I/O is asynchronous and awaited. Errors are not caught locally, so exceptions propagate through the Promise chain returned by `await`.

**Section sources**
- [sync-archive.mjs:1](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1)
- [sync-archive.mjs:9-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L9-L10)
- [sync-archive.mjs:12-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L12-L38)

### Error Handling Strategy
Current behavior:

- No explicit `try/catch` blocks exist around filesystem calls.
- Any rejected Promise causes the entire script to fail.
- Because the archive deletion happens before recreation, a partial failure can leave the archive missing or incomplete.
- There is no cleanup hook or transactional rollback.

Implications:

- Permission failures on delete, mkdir, readFile, or writeFile terminate execution.
- Encoding problems for non-UTF-8 files raise immediate errors.
- Large binary files masquerading as `.md` can consume memory because the script reads the whole file into a string.
- Concurrent operations are not limited; many directories are traversed concurrently through the default event-loop concurrency model.

Recommended future hardening would include:

- Per-directory or per-file error logging.
- Atomic updates such as writing into a temporary directory and replacing the final archive afterward.
- Explicit catch blocks with meaningful messages.
- Validation for file encodings and sizes.
- Controlled concurrency for large repositories.

**Section sources**
- [sync-archive.mjs:9-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L9-L38)

## Dependency Analysis
The script uses only built-in Node.js modules:

| Import | Meaning |
|---|---|
| `node:fs/promises` | Asynchronous filesystem operations. |
| `node:path` | Cross-platform path manipulation. |
| `node:url` | Converts `import.meta.url` to a filesystem path. |

There are no third-party runtime dependencies for this script itself.

```mermaid
graph TD
    Script["sync-archive.mjs"] --> FSPromises["node:fs/promises"]
    Script --> PathModule["node:path"]
    Script --> UrlModule["node:url"]
```

**Diagram sources**
- [sync-archive.mjs:1-2](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L2)

**Section sources**
- [sync-archive.mjs:1-3](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L3)

## Performance Considerations
- **Linear traversal cost**: Every entry encountered is inspected. The dominant cost is I/O, not computation.
- **Full synchronous-style flow**: Even though operations are asynchronous, the script reads and processes files sequentially per directory due to simple iteration. It does not batch or limit concurrency explicitly.
- **String buffering**: Every Markdown file is fully loaded into memory as a UTF-8 string before being written. This is straightforward but can stress memory with very large files.
- **Destructive rebuild**: The entire archive is deleted and recreated on every run. For very large trees, this adds unnecessary I/O compared to an incremental strategy.
- **Regular expressions**: Replacing `/#$/g` in paths and `%23/g` in content is inexpensive for typical Markdown documents but can become noticeable with massive files.

Optimization opportunities include:

- Streaming large files instead of loading them entirely into memory.
- Limiting concurrent directory reads.
- Comparing source timestamps or checksums before copying.
- Performing write-to-temp-and-replace for atomic updates.
- Reporting progress or statistics for large repositories.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Permission Denied When Deleting or Creating Directories
**Symptoms**:
- Failure when removing `site/docs/archive`.
- Failure when creating destination directories.
- Script exits before copying any files.

**Likely causes**:
- User lacks write permissions in `site/docs`.
- An antivirus tool or deployment process has locked the directory.
- Another instance of the script is running.

**Resolution steps**:
- Verify write access to `site/docs`.
- Stop other processes using `site/docs/archive`.
- Run the script with appropriate privileges.
- Check whether deployment pipelines are locking or publishing the directory simultaneously.

**Section sources**
- [sync-archive.mjs:9-10](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L9-L10)

### Non-UTF-8 Markdown Causes Encoding Errors
**Symptoms**:
- Error thrown when reading a specific file.
- Script stops at a file containing non-UTF-8 bytes.

**Likely causes**:
- A file marked as `.md` contains legacy or binary data.
- Git checked out a file with inconsistent line endings combined with non-UTF-8 content.
- External editor or import tool saved a file with unexpected encoding.

**Resolution steps**:
- Inspect the failing file's encoding.
- Convert it to UTF-8.
- Rename or filter non-Markdown files if they were incorrectly given a `.md` suffix.

**Section sources**
- [sync-archive.mjs:36-37](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L36-L37)

### Unexpected Hash or Fragment Behavior in Published URLs
**Symptoms**:
- URLs contain unexpected fragment-like tokens.
- Named anchors in VitePress behave unexpectedly.

**Likely causes**:
- Filenames or paths contain literal `#`.
- Encoded hash sequences `%23` appear in content.

**Resolution steps**:
- Avoid `#` in repository filenames where possible.
- Understand that normalization converts `#` to `-` in paths.
- Understand that `%23` is replaced by `-` in content.
- Review affected source paths and regenerate the archive.

**Section sources**
- [sync-archive.mjs:32-37](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L32-L37)

### INDEX.md Not Producing index.md
**Symptoms**:
- Archive contains `INDEX.md` instead of `index.md`.

**Likely causes**:
- The path is not exactly `INDEX.md` relative to the repository root.
- The file resides inside a subdirectory and therefore matches a different normalization branch.

**Resolution steps**:
- Confirm the exact repository-relative path.
- Regenerate the archive after renaming or moving the file.

**Section sources**
- [sync-archive.mjs:32-34](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L32-L34)

### Duplicate Dashes After Normalization
**Symptoms**:
- Destination filenames have multiple consecutive dashes.

**Likely causes**:
- Original filenames already contained dashes next to hash-derived dashes.
- Multiple `#` characters were separated by spaces or punctuation.

**Resolution steps**:
- Adjust source filenames to use readable forms.
- Consider extending normalization to collapse repeated dashes in a future version.

**Section sources**
- [sync-archive.mjs:32-34](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L32-L34)

### Large File Memory Pressure
**Symptoms**:
- High memory usage or slow performance with large Markdown files.

**Likely causes**:
- Each file is read completely into memory.
- Very large repositories increase total I/O and memory pressure.

**Resolution steps**:
- Monitor file sizes and memory usage.
- Split extremely large pages into smaller files if feasible.
- Implement streaming or concurrency controls in a future update.

**Section sources**
- [sync-archive.mjs:36-38](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L36-L38)

### Git Workspace Edge Cases
**Symptoms**:
- Unexpected artifacts in the archive.
- Missing files after workspace reset.

**Likely causes**:
- Uncommitted changes affecting which files match `.md`.
- Ignored files or symlinks behaving differently across platforms.
- Case-sensitive or case-insensitive filesystem differences affecting exclusions.

**Resolution steps**:
- Commit or discard intended changes before running the script.
- Confirm working-tree state using the repository tool.
- Inspect actual file casing, especially on mixed-case filesystems.

**Section sources**
- [sync-archive.mjs:13-18](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L13-L18)

## Conclusion
The `sync-archive.mjs` script provides a simple, deterministic method for regenerating a Markdown archive under `site/docs/archive`. It preserves directory structure, excludes version control and dependency directories, filters for Markdown files, and normalizes both filenames and content for safer presentation by VitePress. Its strength is clarity and minimalism; its trade-off is a lack of robust error isolation, incrementality, streaming support, and strict validation.

For consistent published content:

- Treat `site/docs/archive` as generated output.
- Manage Markdown source files under the repository root.
- Avoid ambiguous naming such as `#` unless normalization to `-` is intentional.
- Use exact `INDEX.md` at the repository root when index behavior is desired.
- Re-run the script whenever source content changes.
- Investigate permission, encoding, and workspace issues when the script fails abruptly.

[No sources needed since this section summarizes without analyzing specific files]