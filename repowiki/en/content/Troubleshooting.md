# Troubleshooting

**Referenced Files in This Document**
- package.json
- sync-archive.mjs
- config.ts
- deploy-site.yml
- StoneForm.vue
- index.md
- leave-a-stone.md

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Common Problems at a Glance](#common-problems-at-a-glance)
4. [Archive Synchronization Failures](#archive-synchronization-failures)
5. [VitePress Build and Development Errors](#vitepress-build-and-development-errors)
6. [Leave a Stone Form Troubles](#leave-a-stone-form-troubles)
7. [Windows-Specific Permission Issues](#windows-specific-permission-issues)
8. [Version Compatibility Notes](#version-compatibility-notes)
9. [Clean Reproduction Procedure](#clean-reproduction-procedure)
10. [Diagnostic Checklists](#diagnostic-checklists)
11. [Conclusion](#conclusion)

## Introduction
This guide helps contributors, maintainers, and local developers diagnose the most common problems in L.O.R.E. — The Cairns site. It focuses on practical steps rather than general theory. The site is built with VitePress, synchronizes archive content from Markdown files into `site/docs/archive`, and optionally collects private “stone” submissions through an external endpoint such as Formspree.

The central workflow has three parts:
- Archive synchronization runs before every build to copy Markdown from the repository root into `site/docs/archive`.
- VitePress reads `site/docs` for routes and the generated archive.
- A form component can submit stones privately when an endpoint is configured.

Repository content is synchronized into the archive; docs and archive feed VitePress pages and builds. GitHub Actions and the local server use the build, while the form sends submissions to an external endpoint.

```mermaid
flowchart TD
    Root["Repository Root"] --> SyncScript["Sync Script<br/>site/scripts/sync-archive.mjs"]
    SyncScript --> Archive["site/docs/archive"]
    Docs["site/docs"] --> SiteFiles["VitePress Source Pages"]
    Archive --> SiteFiles
    SiteFiles --> Build["VitePress Build"]
    Build --> Dist[".vitepress/dist"]
    Deploy["GitHub Actions"] --> Build
    DevServer["Local Dev Server"] --> Archive
    DevServer --> SiteFiles
    SubmitForm["StoneForm.vue"] --> Endpoint["External Submission Endpoint"]
```

**Diagram sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [README.md:1-24](https://hybertius.github.io/lore-cairns/archive/README.html)

## Common Problems at a Glance
- New Markdown files do not appear under `site/docs/archive`.
- A file with a hash character, capitalization differences, or `INDEX.md` appears differently on the site.
- Local build fails with missing dependency errors.
- Node.js or npm is too old or incompatible with the project’s declared versions.
- Built assets work locally but fail on GitHub Pages because of a base path mismatch.
- Generated cache or dist files are stale and cause misleading failures.
- The stone form does nothing, shows an empty endpoint warning, or returns CORS errors.
- Permissions fail when deleting or writing inside `site/docs/archive` on Windows.

Most issues have a short checklist below. If multiple symptoms appear together, follow the Clean Reproduction Procedure before changing configuration values.

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [deploy-site.yml:24-44](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L24-L44)
- [StoneForm.vue:5-12](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L5-L12)

## Archive Synchronization Failures

### Problem: New Files Are Missing Under `site/docs/archive`
The sync script deletes the entire `site/docs/archive` directory and rebuilds it from files in the repository root. If this step fails, partially built output remains behind and may confuse later builds.

#### Diagnostic Checklist
1. Run the full development script in the `site` directory, not only `vitepress dev`.
   - Command: `npm run dev`
2. Confirm that the terminal prints normal filesystem operations from Node’s asynchronous filesystem API.
3. Verify that the new Markdown file exists in the repository root.
4. Verify that it also exists under `site/docs/archive` after the build.
5. If it is still missing, open the terminal output and look for stack traces before VitePress starts its dev server.
6. If no meaningful log appears, run the sync script directly and inspect its standard error and standard output.
7. If permissions or deletion failures occur, proceed to the Windows-specific permission section.

#### Likely Causes
- The file is not in the repository root or one of its subdirectories.
- The file extension is uppercase `.MD` without a lowercase fallback in practice (the current code uses a case-insensitive check using `.toLowerCase()`, so uppercase extensions are intended to be copied).
- The file is not Markdown (does not end with `.md`).
- Directory traversal failed due to symlink rules, locked files, or insufficient permissions.
- A previous build produced partial output that interfered with re-initialization.

The sync flow reads root entries, skips filtered files, normalizes valid Markdown paths, writes them to the archive, and repeats until synchronization is complete.

```mermaid
flowchart TD
    Start(["Run sync step"]) --> ReadRoot["Read repository root entries"]
    ReadRoot --> EntryValid{"Entry is Markdown<br/>and not skipped?"}
    EntryValid -->|No| Skip["Skip non-Markdown<br/>or filtered entry"]
    EntryValid -->|Yes| NormalizePath["Normalize relative path<br/>and destination path"]
    NormalizePath --> EnsureDirectory["Create destination directory"]
    EnsureDirectory --> CopyFile["Read source, normalize encoded hashes,<br/>write to archive"]
    CopyFile --> MoreEntries{"More entries?"}
    MoreEntries -->|Yes| ReadRoot
    MoreEntries -->|No| End(["Sync complete"])
    Skip --> MoreEntries
```

**Diagram sources**
- [sync-archive.mjs:10-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L42)

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)

### Problem: Filename Normalization Surprises

#### Hash Characters
A literal URL-encoded hash `%23` in a Markdown file’s content is replaced with a hyphen during synchronization. The comment in the sync script explains this avoids VitePress treating filename hashes as fragments. However, the replacement also applies to content-level hash encodings.

##### Checklist
1. Search the generated file under `site/docs/archive` for `-` where you expected `%23`.
2. Search the source Markdown file for literal `%23`.
3. Decide whether the normalization is acceptable; avoid `%23` in content if it matters.
4. Inspect links in surrounding documents because they may reference paths that change.

**Relevant behavior location:** [sync-archive.mjs:35-41](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L35-L41)

#### Capitalization
On macOS or Linux, filenames can differ by case while Git tracks them. On Windows, `INDEX.md` and `index.md` may be treated as the same file even though Git compares exact names. The script preserves most path capitalization from the repository root, except for one explicit case.

Checklist:
- Confirm the source filename exactly matches its Git tracking state.
- Do not rely on automatic case folding unless both the filesystem and Git case-sensitivity agree.
- After syncing, compare the exact path in `site/docs/archive` against how you expect the link to resolve.

#### `INDEX.md` Conversion
The script converts the exact top-level filename `INDEX.md` into lowercase `index.md` in the archive. Other capitalizations are preserved.

##### Checklist
1. Look for an `index.html` page under `site/docs/archive` after sync, not an `INDEX.html` page.
2. Check navigation entries in the VitePress config to see whether links point to the capitalized or lowercase version.
3. Update any hard-coded references to the canonical lowercase form used by VitePress.

**Relevant behavior location:** [sync-archive.mjs:27-31](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L27-L31), [config.ts:5-16](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L5-L16)

**Section sources**
- [sync-archive.mjs:25-41](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L25-L41)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

## VitePress Build and Development Errors

### Problem: Missing Dependencies
The site declares Node tooling in `site/package.json`. Running commands outside the `site` directory, or installing dependencies globally, can make modules unavailable to the project’s scripts.

#### Fix Steps
1. Open a shell in the `site` directory.
2. Delete the existing lock file and installed dependencies only when necessary:
   - Remove `node_modules` and `package-lock.json`.
   - Install cleanly: `npm install` or `npm ci`.
3. Run the site’s script explicitly:
   - Development: `npm run dev`
   - Build: `npm run build`
4. For GitHub Actions failures, verify that the action runs in the `site` directory and installs from `site/package-lock.json`.

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [deploy-site.yml:24-35](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L24-L35)

### Problem: Outdated Node.js or npm
The deployment workflow sets up Node.js 22 and caches the `site/package-lock.json`. Your local Node version should be compatible with the tools declared in `package.json`, especially VitePress 1.x, TypeScript 6.x, and Vue language tooling.

#### Compatibility Notes
- **Node.js**: Use a modern LTS release compatible with npm and Node module features used by VitePress 1.6.x. The CI environment uses Node.js 22.
- **npm**: Recent npm versions work with the lockfile in `site/package-lock.json`.
- **VitePress**: Version ^1.6.4 in `site/package.json`; ensure you install dependencies from the repository lockfile rather than independently updating major tooling.
- **TypeScript and Vue tooling**: Declared dependencies include TypeScript ^6.0.3 and vue-tsc ^3.3.14.

If the Node runtime cannot execute the async script or load ESM modules, downgrade to a supported active version or upgrade to a newer LTS consistent with the project’s toolchain.

**Section sources**
- [package.json:5-19](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L5-L19)
- [deploy-site.yml:27-35](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L27-L35)

### Problem: Incorrect Base URL for GitHub Pages
The VitePress configuration sets the base URL to `/lore-cairns/`. That matches a GitHub Pages deployment under a repository named `lore-cairns`. If your pages are deployed at the user or organization root instead, static asset and internal route URLs will resolve incorrectly.

#### Checklist
1. Find the published GitHub Pages URL.
2. Compare its path prefix with `base` in `.vitepress/config.ts`.
3. If deploying to `https://USERNAME.github.io/lore-cairns/`, keep `/lore-cairns/`.
4. If deploying to the repository root, change `base` to `/`.
5. Rebuild and check network requests for correct paths.
6. Clear browser cache if already loaded incorrect resources.

**Section sources**
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)

### Problem: Cache Corruption
Stale Vite cache, type-checker artifacts, or archived Markdown can produce inconsistent results after upgrading dependencies or changing sync behavior.

#### Cleanup Procedure
1. Stop the local dev server completely, including background processes.
2. Remove the following directories when needed:
   - `site/node_modules` (reinstall dependencies)
   - `site/.vitepress/cache`
   - `site/.vitepress/dist`
   - `site/docs/archive`
3. Reinstall dependencies using the repository lockfile.
4. Run the full build script again: `npm run build`.

A full build is followed by verification. Success resolves the issue; failure leads to inspecting generated files and logs.

```mermaid
flowchart TD
    Start(["Detected stale or corrupt build"]) --> Stop["Stop local dev server"]
    Stop --> Cleanup["Delete cache, dist, and generated archive"]
    Cleanup --> ResetDeps["Delete node_modules and reinstall"]
    ResetDeps --> FullBuild["Run npm run build"]
    FullBuild --> Verify{"New pages visible<br/>and links working?"}
    Verify -->|Yes| Done(["Issue resolved"])
    Verify -->|No| Investigate["Inspect generated files<br/>and terminal logs"]
```

[No diagram sources since this cleanup flow is procedural guidance]

**Section sources**
- [sync-archive.mjs:10-12](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L12)
- [package.json:3-9](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L3-L9)

## Leave a Stone Form Troubles

### Symptom: The Form Is Disabled or Shows a Notice Instead of Fields
The form disables itself when the submission endpoint is not available. In production builds, the endpoint is provided through the environment variable `VITE_STONE_SUBMISSION_ENDPOINT`. During local development, the variable may not be set, causing graceful degradation.

#### What Happens in Code
- The component reads `import.meta.env.VITE_STONE_SUBMISSION_ENDPOINT`.
- If the value is missing or only whitespace, the form marks itself unavailable.
- The template displays a notice explaining that the private inbox is being prepared.

#### Checklist
1. Open browser developer tools and reload the form page.
2. Look for the disabled message near the form.
3. Check the browser console for initialization logs or fetch errors.
4. For local testing, configure the environment variable before starting the dev server.
5. For production, check the deployment workflow’s `env` block.
6. Remember that unconfigured endpoints intentionally prevent submission.

**Relevant behavior locations:**
- Environment read and readiness flag: [StoneForm.vue:5-9](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L5-L9)
- Conditional notice: [StoneForm.vue:66-75](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L66-L75)

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [deploy-site.yml:38-43](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L38-L43)

### Symptom: Invalid Form Endpoint
If the endpoint URL is empty, whitespace-only, malformed, or points to an unauthorized resource, the form either remains disabled or reports failure.

#### Diagnostic Checklist
1. Verify that `VITE_STONE_SUBMISSION_ENDPOINT` contains a valid absolute URL.
2. Test the URL manually from another browser tab or curl request.
3. Check whether the form sends the correct JSON structure: `title`, `text`, `byline`, `privateReviewConfirmed`, `publicationPermission`.
4. Watch the Network panel for the exact URL, headers, status code, and response body.
5. If the remote service rejects credentials or plan limitations, treat it as a backend provisioning issue, not a client-side bug.

**Section sources**
- [StoneForm.vue:23-58](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L23-L58)
- [deploy-site.yml:38-43](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L38-L43)

### Symptom: CORS Error When Submitting
The form uses `fetch` with JSON headers and submits directly from the browser. If the external endpoint does not allow cross-origin requests or the wrong protocol/host is configured, the browser may block the response even when the server accepts the POST.

#### Checklist
1. Confirm the endpoint uses HTTPS if the site is served over HTTPS.
2. Check whether the endpoint allows `application/json`.
3. Verify whether the server responds to OPTIONS preflight requests, if applicable.
4. Try accessing the endpoint directly in a command-line tool first to rule out network issues.
5. If CORS cannot be resolved immediately, keep the form in graceful degradation mode until the endpoint configuration is fixed.

The user submits the form, which reads its endpoint setting and sends a request. The response leads either to success confirmation or a logged and reported failure.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Form as "StoneForm.vue"
    participant Env as "Environment Variable"
    participant Endpoint as "External Submission Service"
    participant Console as "Browser Console"

    User->>Form: Submit stone
    Form->>Env: Read VITE_STONE_SUBMISSION_ENDPOINT
    Env-->>Form: Endpoint URL or empty
    Form->>Endpoint: POST JSON payload
    Endpoint-->>Form: Response or network error
    alt Success
        Form-->>User: Sent confirmation message
    else Failure
        Form->>Console: Log submission failure
        Form-->>User: Failed status message
    end
```

**Diagram sources**
- [StoneForm.vue:23-58](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L23-L58)
- [StoneForm.vue:14-19](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L14-L19)

**Section sources**
- [StoneForm.vue:14-58](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L14-L58)

## Windows-Specific Permission Issues

### Problem: Cannot Delete or Rewrite `site/docs/archive`
The sync script removes the generated archive before rebuilding it:

```javascript
await rm(archiveOutput, { recursive: true, force: true });
```

This can fail if:
- A process is locking files under `site/docs/archive`.
- Antivirus software blocks rapid delete/write operations.
- File Explorer or a terminal session has the folder open.
- Git or another tool has checked out conflicting files.
- A previous failed sync left the folder in a partially created state.

#### Resolution Steps
1. Stop the local dev server and all Node processes.
2. Close File Explorer windows that navigate inside `site/docs/archive`.
3. Temporarily disable antivirus scanning for `site/docs/archive` only if you trust the operation.
4. Retry the build or sync script.
5. If deletion still fails, restart your terminal or system.
6. After success, inspect the generated archive for completeness rather than assuming partial output is acceptable.

### Problem: Write Permissions for `mkdir` and `writeFile`
After removing the archive, the script recreates the output directory and writes normalized Markdown files. Permission errors here usually mean the current user lacks write access to `site/docs`.

#### Resolution Steps
1. Run your terminal or editor with appropriate filesystem access.
2. Avoid running as an elevated administrator unless necessary; prefer fixing the repository ownership.
3. Delete the archive only after confirming no process holds a lock.
4. Re-run the build from the `site` directory so paths resolve correctly.
5. If Git reports conflicts after rebuilding, restore the tracked state and retry the script.

**Section sources**
- [sync-archive.mjs:10-12](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L12)
- [sync-archive.mjs:33-39](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L33-L39)

## Version Compatibility Notes

| Area | Current Project State | Guidance |
|---|---:|---|
| Node.js | CI uses Node.js 22. | Use a modern, supported LTS release. |
| npm | Uses `npm ci` with `site/package-lock.json` in CI. | Install dependencies with the repository lockfile. |
| VitePress | `^1.6.4` | Do not upgrade independently; let the lockfile control installation. |
| TypeScript | `^6.0.3` | Requires a sufficiently new Node.js for its syntax and APIs. |
| Vue language tooling | `vue-tsc ^3.3.14` | Installed through the project’s local dependencies. |
| Vite override | `^6.4.5` pinned via `overrides` | Do not remove this override unless you validate compatibility. |
| GitHub Actions | `actions/setup-node@v4`, `node-version: 22` | Local environments should approximate this when reproducing CI failures. |

Key configuration locations:
- Dependency declaration and scripts: [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- CI Node setup: [deploy-site.yml:27-31](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L27-L31)

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [deploy-site.yml:27-31](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L27-L31)

## Clean Reproduction Procedure
Use this procedure when diagnosing any build, sync, routing, or form problem.

1. **Prepare the environment**
   - Use Node.js compatible with the CI setup.
   - Work inside the `site` directory.
2. **Reset dependencies**
   - Remove `node_modules` if dependency resolution is suspected.
   - Run `npm ci` or `npm install`.
3. **Remove generated state**
   - Remove `node_modules`, `.vitepress/cache`, `.vitepress/dist`, and `docs/archive` when necessary.
4. **Run the full build**
   - `npm run build`
5. **Inspect output**
   - Confirm `site/docs/archive` was regenerated.
   - Check whether the new markdown file appears under the normalized path.
6. **Test the site**
   - `npm run preview` to serve the built output without development-time assumptions.
7. **Test the form separately**
   - Set `VITE_STONE_SUBMISSION_ENDPOINT` for testing if needed.
   - Check browser developer tools console and network panels.
8. **Repeat without cleaning state**
   - Only add more cleanup steps if the earlier ones do not reproduce the failure.

**Section sources**
- [package.json:3-9](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L3-L9)
- [sync-archive.mjs:10-12](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L10-L12)
- [StoneForm.vue:5-9](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L5-L9)

## Diagnostic Checklists

### New Markdown Not Visible on Site
- [ ] File exists in the repository root or under a tracked subdirectory.
- [ ] File has an extension ending with `.md`.
- [ ] Full site sync ran (`npm run dev` or `npm run build`).
- [ ] `site/docs/archive` shows the normalized path.
- [ ] No filesystem lock prevents deletion or creation of directories.
- [ ] Browser is not caching an old archive index.
- [ ] VitePress source pages and navigation still expect the old path.

### Filename Mismatch After Synchronization
- [ ] Check exact capitalization in Git.
- [ ] Check exact capitalization in the generated `site/docs/archive` path.
- [ ] Remember `INDEX.md` becomes `index.md`.
- [ ] Check for `%23` replacements in content that became hyphens.
- [ ] Update VitePress navigation or other links accordingly.

### Build Fails Locally
- [ ] Terminal is opened in the `site` directory.
- [ ] `node_modules` were installed with the repository lockfile.
- [ ] Node.js and npm versions are reasonably recent.
- [ ] VitePress cache and dist folders can be deleted safely.
- [ ] No stale background dev processes remain.

### GitHub Pages Build Fails
- [ ] Workflow runs on `main`.
- [ ] Node version in workflow is respected.
- [ ] `working-directory: site` is used for install and build.
- [ ] `VITE_STONE_SUBMISSION_ENDPOINT` is present in the workflow environment.
- [ ] Output path `site/.vitepress/dist` exists after build.
- [ ] `base` in VitePress config matches the published path prefix.

### Form Does Nothing or Fails
- [ ] `VITE_STONE_SUBMISSION_ENDPOINT` is set.
- [ ] The fieldset is enabled and the Submit button is clickable.
- [ ] Text input is non-empty.
- [ ] Private review checkbox is checked.
- [ ] Network panel shows the actual request URL and method.
- [ ] Response status and body are inspected.
- [ ] CORS settings are addressed if the server rejects cross-origin JSON requests.
- [ ] Graceful degradation is accepted when the endpoint is unavailable.

**Section sources**
- [sync-archive.mjs:1-42](https://github.com/hybertius/lore-cairns/blob/main/site/scripts/sync-archive.mjs#L1-L42)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [deploy-site.yml:24-44](https://github.com/hybertius/lore-cairns/blob/main/.github/workflows/deploy-site.yml#L24-L44)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Conclusion
Most issues in L.O.R.E. — The Cairns reduce to one of three areas:
- Generated archive state needs regeneration or cleanup.
- Environment variables or VitePress configuration do not match the deployed environment.
- The stone submission endpoint is missing, misconfigured, or restricted by CORS.

Start with the clean reproduction procedure and the relevant diagnostic checklist. Preserve the repository’s normalized path expectations, respect the intentional graceful degradation of the stone form, and always reproduce CI behavior using the same Node.js and dependency setup shown in the deployment workflow.