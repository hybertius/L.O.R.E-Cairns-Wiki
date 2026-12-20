# Visitor Interface Components

**Referenced Files in This Document **
- StoneForm.vue
- custom.css
- index.ts
- leave-a-stone.md
- index.md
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
10. [Appendices](#appendices)

## Introduction
This document explains the visitor-facing interaction layer in L.O.R.E. — The Cairns: the “Leave a Stone” experience built as a VitePress site using Vue 3 components. The centerpiece is the `StoneForm` component, which guides visitors from passive reading to active contribution by offering a conversational, low-pressure way to submit a thought, observation, question, or small encounter for private review.

The design emphasizes approachability: optional title and byline fields, a prominent text area, permission checkboxes, clear status feedback, graceful handling of missing endpoints, and no requirement for accounts or email addresses. Styling leans on earthy, readable colors and responsive layouts so submissions feel safe whether accessed on desktop or mobile.

## Project Structure
At runtime, visitors interact with VitePress-generated pages. `StoneForm.vue` is imported by the dedicated “Leave a Stone” page and styled through a custom VitePress theme entry point that loads global CSS.

Visitors can open the archive, home, or Leave a Stone page. The Leave a Stone page loads StoneForm, which uses the theme styling and configured submission endpoint.

```mermaid
graph TB
  Visitor["Visitor Browser"] --> ArchivePage["Archive Entry Page<br/>docs/archive/*"]
  Visitor --> HomePage["Home Page<br/>docs/index.md"]
  Visitor --> LeavePage["Leave a Stone Page<br/>docs/leave-a-stone.md"]
  LeavePage --> StoneForm["StoneForm.vue"]
  StoneForm --> ThemeEntry[".vitepress/theme/index.ts"]
  ThemeEntry --> CustomCSS["custom.css"]
  StoneForm --> Endpoint["External Submission Endpoint<br/>VITE_STONE_SUBMISSION_ENDPOINT"]
```

**Diagram sources**
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

**Section sources**
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)

## Core Components
- **StoneForm**: A Vue `<script setup lang="ts">` component that renders an accessible form, manages submission state, validates input readiness, posts data to an external endpoint when configured, and exposes fallback behavior when no endpoint is available.
- **custom.css**: Theme-level CSS implementing the stone-color palette, form layout, focus states, dark mode tokens, spacing, border radius, and responsive grid behavior.
- **VitePress theme entry (`index.ts`)**: Imports the default VitePress theme and registers `custom.css` so all pages receive consistent styles.
- **User-facing Markdown pages**:
  - `docs/index.md`: Home page introducing wandering, browsing, and contributing.
  - `docs/leave-a-stone.md`: Dedicated invitation page importing and mounting the `<StoneForm />` component inline.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Architecture Overview
The visitor interface has three interaction tiers:
1. **Discovery and orientation** on home and archive pages.
2. **Invitation to contribute** via the dedicated “Leave a Stone” page.
3. **Submission lifecycle** managed entirely in `StoneForm`, including validation, posting, success messaging, error handling, and inbox-disabled fallback.

Visitors choose Wandering, Browsing, or Contributing; the contribution path checks readiness and consent, then reports submission success or failure.

```mermaid
flowchart TD
  Start(["Visitor Arrives"]) --> Mode{"Mode of participation"}
  Mode -->|Wandering| Archive["Read archive entries"]
  Mode -->|Browsing Map| Index["Browse curated navigation"]
  Mode -->|Contributing| StonePage["Open 'Leave a Stone' page"]
  StonePage --> Form["Render StoneForm"]
  Form --> Ready{"Private inbox ready?"}
  Ready -->|No| Disabled["Show disabled notice"]
  Ready -->|Yes| Enter["Fill fields and permissions"]
  Enter --> Validate{"Text present and consent given?"}
  Validate -->|No| Idle["Remain idle"]
  Validate -->|Yes| Submit["POST JSON to configured endpoint"]
  Submit --> Response{"HTTP response ok?"}
  Response -->|Yes| Sent["Success message, reset fields"]
  Response -->|No| Failed["Error message logged and displayed"]
  Archive --> End(["Interaction ends"])
  Index --> End
  Disabled --> End
  Idle --> End
  Sent --> End
  Failed --> End
```

**Diagram sources**
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Detailed Component Analysis

### StoneForm Component Behavior
`StoneForm` is intentionally scoped: it does not declare props, emits, slots, or use VitePress plugin injection. Its public surface consists of:
- An embedded `<form>` element bound to local reactive state.
- A computed submission guard based on availability of the external endpoint, non-empty text, and required consent confirmation.
- A single asynchronous submission function that POSTs JSON.
- Localized status messages exposed through `aria-live`.

#### State Lifecycle
The component uses a narrow four-state model:

| State | Meaning | Effect on UI and Controls |
|---|---|---|
| `idle` | Waiting for visitor input | All controls are interactive if the inbox is enabled. |
| `sending` | Submission in progress | The form fieldset is disabled and the button shows progress text. |
| `sent` | Successful receipt | Success message is shown; fields are cleared after receiving an OK response. |
| `failed` | Network or server error | Error message is shown; the form remains available for retry. |

The form moves from idle to sending, then to sent or failed. Failure can return to idle for a retry; incomplete submissions remain idle.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Sending : "Valid submission"
  Sending --> Sent : "Successful HTTP response"
  Sending --> Failed : "Network or HTTP error"
  Failed --> Idle : "Try again"
  Idle --> Idle : "Incomplete fields or missing consent"
```

**Diagram sources**
- [StoneForm.vue:3-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L3-L6)
- [StoneForm.vue:15-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L15-L69)

#### Submission Data Model
On submit, the component sends a JSON object with these properties:

| Field | Type | Required | Default behavior | Notes |
|---|---|---|---|---|
| `title` | String | No | Trimmed empty string | Optional short heading. |
| `text` | String | Yes | Trimmed empty string | Main content, validated client-side before submission. |
| `byline` | String | No | Trimmed empty string | Optional name or alias. |
| `privateReviewConfirmed` | Boolean | Yes | Must be checked by user | Prevents accidental submission without understanding private review. |
| `publicationPermission` | Boolean | No | False when unchecked | Indicates authorization for eventual public inclusion. |

The external endpoint is read at component load time from `VITE_STONE_SUBMISSION_ENDPOINT`. If the value is empty after trimming, the component marks the inbox as unavailable rather than attempting a broken fetch.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

#### Validation and Readiness Logic
The flow checks endpoint readiness and field validation, sends a POST request, then follows either the success or failure response path.

```mermaid
flowchart TD
  CheckReady["Read endpoint and compute inboxReady"] --> CanSubmit["Compute canSubmit"]
  CanSubmit -->|Not ready or incomplete| Disable["Button stays disabled"]
  CanSubmit -->|Ready| ClickSubmit["User clicks submit"]
  ClickSubmit --> SetSending["Set state to 'sending'"]
  SetSending --> Fetch["POST JSON to endpoint"]
  Fetch --> Ok{"response.ok ?"}
  Ok -->|Yes| Success["Set 'sent', show success message, reset fields"]
  Ok -->|No| Fail["Log error, set 'failed', show error message"]
```

**Diagram sources**
- [StoneForm.vue:7-13](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L7-L13)
- [StoneForm.vue:15-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L15-L69)

#### Accessibility Features
Key accessibility behaviors include:
- The form root section uses `aria-labelledby` tied to its visible `h2`.
- Every input has a dedicated `for`/`id` label pairing.
- The primary textarea uses `required`, `aria-describedby`, and help text under `stone-text-help`.
- Permission checkboxes are grouped under a `<fieldset>` with a `<legend>`, improving screen reader context.
- Dynamic status messages live inside an element with `role="status"` and `aria-live="polite"`, announcing changes without interrupting keyboard flow.
- When the inbox is unavailable, the fieldset is disabled, preventing focus traversal into inactive controls.
- The disabled state also applies during sending, signaling ongoing work without relying solely on color changes.
- Screen-reader-friendly labels describe the optional nature of title and byline and explain the private-review workflow.
- There is no visual-only dependency on colors alone: borders, backgrounds, spacing, labels, and text messages carry meaning alongside them.

Keyboard navigation follows standard HTML semantics because the component uses native inputs, buttons, and form events rather than custom key handlers.

**Section sources**
- [StoneForm.vue:48-176](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L48-L176)

#### Integration With External Submission Endpoints
The component performs a direct `fetch()` call against the configured endpoint with:
- HTTP method `POST`.
- Accept header set to JSON.
- Content type header set to JSON.
- A serialized JSON body containing the form fields plus the two permission flags.

If `response.ok` is false, it throws an error and transitions to `failed`. On successful responses, it clears the form fields after reporting that acceptance is still manual. Errors are logged to the browser console and surfaced to users through a status message.

Because the component treats an empty endpoint as “inbox not ready,” there is no network attempt when `VITE_STONE_SUBMISSION_ENDPOINT` is missing or blank. Instead, the form displays a notice telling visitors that the inbox is being prepared and that they cannot leave a stone yet.

**Section sources**
- [StoneForm.vue:1-15](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L15)
- [StoneForm.vue:17-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L17-L69)

#### Props, Emits, Slots, and Events
- **Props:** None declared.
- **Emits:** None declared.
- **Slots:** None declared.
- **Custom events:** None emitted externally.

The component is designed as a self-contained UI widget integrated directly by the Markdown page. It communicates outward only through the configured HTTP endpoint and browser-side state updates.

**Section sources**
- [StoneForm.vue:1-11](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L11)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

#### Responsive Design Considerations
The CSS defines:
- A maximum width around 44rem centered on the page.
- Flexible grid-like gaps between fields.
- Full-width inputs and a resizable textarea with a comfortable minimum height.
- Rounded corners and consistent spacing.
- Brand-colored backgrounds and soft accents for notices.
- A pill-shaped submit button with disabled opacity and cursor handling.
- Dark-mode semantic tokens for background, text, brand colors, and contrast adjustments.
- Home hero layout adjustments and tagline constraints.

While no explicit breakpoints are defined, the use of percentage widths, auto margins, max-width, flexible gaps, and relative units allows the form to scale across typical screen sizes within VitePress’s existing responsive framework.

**Section sources**
- [custom.css:22-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L22-L124)

### Pages That Guide Visitors Through Modes of Participation
The visitor journey supports both passive and active participation:

| Page | Role | Contribution Pattern |
|---|---|---|
| Home page | Orientation and navigation | Encourages wandering, browsing the map, or leaving a stone. |
| Archive entry pages | Passive reading | Provide stories, observations, jokes, and recurring ideas without requiring action. |
| “Leave a Stone” page | Active contribution | Presents the conversational invitation and `StoneForm`. |

The home page explicitly offers three actions, framing the cairns as something to explore rather than complete. The archive entry level reinforces that reading is the default, while the “Leave a Stone” page lowers the barrier for first-time contributors by removing performance expectations and account requirements.

The visitor moves from the home page to the archive or contribution path, through the form and endpoint, and receives the result.

```mermaid
sequenceDiagram
  participant Visitor as "Visitor"
  participant HomePage as "Home Page"
  participant Archive as "Archive Entries"
  participant StonePage as "Leave a Stone Page"
  participant Form as "StoneForm"
  participant Endpoint as "Submission Endpoint"

  Visitor->>HomePage: Navigate
  HomePage-->>Visitor: Show exploration options
  Visitor->>Archive: Browse entries
  Archive-->>Visitor: Passively read cairns
  Visitor->>StonePage: Choose to contribute
  StonePage-->>Form: Mount StoneForm
  Form->>Endpoint: POST stone (when inbox ready)
  Endpoint-->>Form: HTTP response
  Form-->>Visitor: Status message and result
```

**Diagram sources**
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:17-176](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L17-L176)

**Section sources**
- [index.md:1-33](https://hybertius.github.io/lore-cairns/index.html)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Dependency Analysis
The site depends on VitePress and Vue tooling. `StoneForm.vue` itself depends only on Vue reactivity APIs and the browser’s `fetch` API. Global styles are provided by a single custom theme entry, and user-facing pages are written as Markdown with minimal script blocks.

```mermaid
graph LR
  PackageJSON["package.json"] --> VitePress["vitepress ^1.6.4"]
  PackageJSON --> VueTsc["vue-tsc ^3.3.14"]
  PackageJSON --> TypeScript["typescript ^6.0.3"]
  ThemeIndex["theme/index.ts"] --> DefaultTheme["VitePress Default Theme"]
  ThemeIndex --> CustomCSS["custom.css"]
  LeavePage["docs/leave-a-stone.md"] --> StoneFormVue["StoneForm.vue"]
  StoneFormVue --> VueReactivity["Vue computed + ref"]
  StoneFormVue --> BrowserFetch["Browser fetch()"]
```

**Diagram sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L6)

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [StoneForm.vue:1-6](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L6)

## Performance Considerations
- The component is lightweight: a few reactive refs, one computed property, and one async submission handler.
- No third-party form library is used, keeping dependencies minimal.
- Rendering cost is low because the component has a focused template and relies on native form behavior rather than virtualized lists.
- Image assets are not part of this component, avoiding heavy media payloads.
- When the endpoint is absent, no request is attempted, avoiding unnecessary network overhead.
- Form clearing occurs only after a successful response, reducing unnecessary reflows during failed submissions.

Future enhancements could preserve draft entries locally when the endpoint is down, but that would require careful storage policies to avoid leaking sensitive personal information.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Private Inbox Not Available
**Symptoms:**
- The “Leave a Stone” page informs visitors that the private inbox is still being prepared.
- The form fieldset is disabled.
- The submit button cannot be activated.

**Likely causes:**
- `VITE_STONE_SUBMISSION_ENDPOINT` is missing, undefined, empty, or whitespace-only.

**Resolution:**
- Configure the environment variable so it resolves to a non-empty URL at build or preview time.
- Rebuild or restart the development server after adding the variable.
- Verify that the value trims correctly and is recognized by the component.

**Section sources**
- [StoneForm.vue:1-13](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L13)
- [StoneForm.vue:48-61](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L48-L61)

### Form Cannot Be Submitted
**Symptoms:**
- The submit button remains disabled even though the page loads.

**Likely causes:**
- The private review checkbox is not checked.
- The text field is empty or contains only whitespace.
- The endpoint is not configured.
- Submission is already in progress.

**Resolution:**
- Ensure the mandatory text area has visible content.
- Confirm the privacy-related consent checkbox is checked.
- Verify that the inbox endpoint is configured.
- Wait until any ongoing submission completes or cancels and retries.

**Section sources**
- [StoneForm.vue:9-15](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L9-L15)
- [StoneForm.vue:62-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L62-L69)
- [StoneForm.vue:114-163](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L114-L163)

### Submission Fails or Returns a Non-OK HTTP Status
**Symptoms:**
- Console reports “Stone submission failed.”
- User sees an error message indicating delivery did not succeed.
- The form resets its “sending” state but does not report success.

**Likely causes:**
- Network failure.
- Server timeout.
- Non-OK HTTP response from the endpoint.
- Missing or misconfigured endpoint causing a fetch error.

**Resolution:**
- Check browser console errors.
- Verify the endpoint URL, CORS policy, authentication, rate limits, and payload schema.
- Test the same JSON payload against the endpoint outside the UI where possible.
- For temporary failures, encourage retry after a delay; for schema issues, confirm accepted fields and required permissions.

**Section sources**
- [StoneForm.vue:31-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L31-L69)

### Customize Appearance
Use the existing CSS variables instead of overriding internal class selectors whenever possible:

| Purpose | Variable | Suggested Use |
|---|---|---|
| Light background | `--vp-c-bg` | Adjust overall site background. |
| Elevated surface | `--vp-c-bg-elv` | Modify card-like surfaces. |
| Brand accent | `--vp-c-brand-1` | Change accent or button color. |
| Secondary text | `--vp-c-text-2` | Tune help and secondary copy contrast. |
| Soft brand tint | `--vp-c-brand-soft` | Tweak notice background transparency. |

Additional recommendations:
- Keep the `.stone-form` container centered and bounded so large screens remain readable.
- Maintain sufficient contrast between `--vp-c-text-1` and background variants.
- Extend dark-mode token values alongside light-mode ones.
- Preserve spacing and border-radius around the form for visual consistency.
- Avoid disabling native focus indicators; enhance them if necessary.

**Section sources**
- [custom.css:1-124](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/custom.css#L1-L124)

### Integrate Alternate Form Handlers
To redirect submissions without rewriting the entire UI:
1. Replace or proxy the configured endpoint URL so requests reach your preferred service.
2. Or create an intermediary backend that transforms the current JSON shape into the target service’s required format.
3. Keep accepting the following keys: `title`, `text`, `byline`, `privateReviewConfirmed`, and `publicationPermission`.
4. If your destination requires additional fields or different naming, add them in middleware rather than immediately changing the component contract.
5. Preserve `accepted stones are added by hand` semantics unless publication is fully automated.

Current integration points:
- Environment variable: `VITE_STONE_SUBMISSION_ENDPOINT`.
- Request headers: `Accept: application/json`, `Content-Type: application/json`.
- Post body: plain JSON object described above.
- Failure handling: logs the error and sets a user-visible failure state.
- Success handling: clears the form and reports that acceptance is manual.

**Section sources**
- [StoneForm.vue:3-15](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L3-L15)
- [StoneForm.vue:31-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L31-L69)
- [StoneForm.vue:132-150](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L132-L150)

### Extend Interaction Patterns While Keeping It Approachable
When extending `StoneForm` or the surrounding pages:
- Preserve conversational tone: avoid bureaucratic phrasing.
- Keep the minimum viable submission visible first; offer advanced options later.
- Treat private review as a real boundary: never imply automatic publication when submission is merely received.
- Retain `aria-live` announcements for dynamic status.
- Continue using native inputs and labels for accessibility before introducing custom widgets.
- Guard sensitive information with privacy prompts similar to existing help text.
- Keep testing modes obvious: distinguish clearly between draft, sending, success, and failure.

[No sources needed since this section provides general guidance]

## Conclusion
The visitor interface is deliberately small and humane. `StoneForm` abstracts away complexity behind a familiar form while preserving important boundaries: private review, optional identification, permission handling, offline-style fallback when no endpoint exists, and accessible feedback for every state. The surrounding pages invite readers to wander first and contribute later, aligning technical implementation with the project’s conversation-driven, approachable identity.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Reference
| Setting | Scope | Behavior |
|---|---|---|
| `VITE_STONE_SUBMISSION_ENDPOINT` | Build/environment | Determines whether the private inbox is considered ready. Empty or whitespace-only values disable the form. |
| `VITE_STONE_SUBMISSION_ENDPOINT` method | Runtime request | Always `POST`. |
| `VITE_STONE_SUBMISSION_ENDPOINT` headers | Runtime request | `Accept: application/json`, `Content-Type: application/json`. |
| `StoneForm` state | Runtime component state | `idle`, `sending`, `sent`, `failed`. |

**Section sources**
- [StoneForm.vue:3-13](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L3-L13)
- [StoneForm.vue:31-69](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L31-L69)

### Building and Previewing the Site
The repository scripts:
- Sync archive content during dev and build.
- Run VitePress development and preview servers.
- Perform TypeScript checks through Vue TypeScript utilities.
- Install VitePress, TypeScript, and Vue tooling as development dependencies.

Developers should run the development script, then open the preview or build output to evaluate Stone form appearance and behavior.

**Section sources**
- [package.json:1-20](https://github.com/hybertius/lore-cairns/blob/main/site/package.json#L1-L20)