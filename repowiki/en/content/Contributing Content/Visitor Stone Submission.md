# Visitor Stone Submission

**Referenced Files in This Document **
- leave-a-stone.md
- StoneForm.vue
- config.ts
- index.ts

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Post-Submission and Review Process](#post-submission-and-review-process)
7. [Stones Versus Cairns](#stones-versus-cairns)
8. [Form Fields and Validation Rules](#form-fields-and-validation-rules)
9. [State Management and User Feedback](#state-management-and-user-feedback)
10. [Privacy and Contributor Agreements](#privacy-and-contributor-agreements)
11. [Troubleshooting Guide](#troubleshooting-guide)
12. [Browser Compatibility Considerations](#browser-compatibility-considerations)
13. [Formspree or External Submission Endpoint](#formspree-or-external-submission-endpoint)
14. [Using the Form Instead of Direct GitHub Contributions](#using-the-form-instead-of-direct-github-contributions)
15. [Examples of Well-Formed Stones](#examples-of-well-formed-stones)
16. [Conclusion](#conclusion)

## Introduction
This document explains how visitors submit a “stone” through the “Leave a Stone” form on The Cairns website. A stone is a proposed contribution—a thought, observation, question, encounter, or short note—that enters private review before any decision about publication. Accepted contributions are then added by hand as cairns, which are already curated content appearing in the public archive.

The page itself introduces the visitor-friendly context and embeds the interactive form component. From there, the component manages user input, permission confirmations, submission state, and messaging to the external private-review endpoint that receives submissions when it is configured.

**Section sources**
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Project Structure
The visitor submission flow lives inside the VitePress site under `site`. Two files are central to this feature:

- `site/docs/leave-a-stone.md` — VitePress content page exposing the “Leave a Stone” entry point and linking into the custom theme component.
- `site/.vitepress/theme/StoneForm.vue` — Vue component implementing the full client-side form, validation, permissions, submission request, and success/failure feedback.

The site’s configuration adds “Leave a Stone” to the navigation menu so visitors can find it. The theme index file loads custom styles but does not redefine the application shell for this feature; the page delegates rendering to the embedded form component.

Site configuration exposes the page; the page loads the form, and the form runs in the visitor's browser and sends submissions to the external endpoint.

```mermaid
graph TB
  Config["Site config<br/>Navigation entry"] --> Page["VitePress page<br/>\"Leave a Stone\""]
  Page --> Component["Vue form component<br/>\"StoneForm.vue\""]
  Component --> Browser["Visitor browser"]
  Component --> Endpoint["External submission endpoint<br/>\"VITE_STONE_SUBMISSION_ENDPOINT\""]
```

**Diagram sources**
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

**Section sources**
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Core Components
The “Leave a Stone” feature has two primary responsibilities:

| Responsibility | Owner | Explanation |
|---|---|---|
| Public page entry | `site/docs/leave-a-stone.md` | Declares the route title, describes the purpose of stones, and imports the form component. |
| Interactive form | `site/.vitepress/theme/StoneForm.vue` | Renders fields, enforces permission checks, submits the stone JSON payload, and displays success or error feedback. |
| Navigation link | `site/.vitepress/config.ts` | Exposes “Leave a Stone” in the top navigation. |
| Theme bootstrap | `site/.vitepress/theme/index.ts` | Loads default VitePress theme behavior and custom CSS; does not replace the overall app shell. |

A visitor begins at the page, fills out the form, confirms they understand the private-review workflow, optionally grants publication authorization, and clicks the submit button. If everything is valid, the browser posts a JSON body to the configured endpoint. Success or failure updates the visible status message and resets fields when accepted.

**Section sources**
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [config.ts:1-25](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/config.ts#L1-L25)
- [index.ts:1-4](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/index.ts#L1-L4)

## Architecture Overview
The submission architecture is intentionally lightweight. There is no backend service running in this repository; instead, the VitePress site acts as a controlled client interface that sends structured submission data to an external endpoint. That endpoint may be operated directly by maintainers or implemented through a third-party collection service such as Formspree.

The visitor opens the page, completes and submits the form, then receives either a success message with reset fields or a failure message with entries retained.

```mermaid
sequenceDiagram
  participant Visitor as "Visitor"
  participant Page as "VitePress page"
  participant Form as "StoneForm.vue"
  participant Endpoint as "Private submission endpoint"

  Visitor->>Page: Open "Leave a Stone"
  Page->>Form: Render interactive form
  Visitor->>Form: Enter title, text, byline, and confirm permissions
  Form->>Form: Validate required inputs and readiness state
  Form->>Endpoint: POST JSON with submission data
  Endpoint-->>Form: HTTP response
  alt Success
    Form->>Visitor: Show acceptance received message<br/>and reset form
  else Failure
    Form->>Visitor: Show delivery-failed message<br/>and retain entered values
  end
```

**Diagram sources**
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Detailed Component Analysis

### StoneForm Component Responsibilities
The form component is a single-page Vue component using `<script setup>` with TypeScript semantics. Its responsibilities include:

- Managing form input for title, text/body, and byline.
- Tracking whether the contributor agrees to private review and whether they authorize future publication if accepted.
- Disabling the entire form while a submission is in progress.
- Computing whether the form is currently submit-ready.
- Sending a JSON-formatted stone to the configured endpoint.
- Reporting success or failure to the visitor through live status text.

StoneForm stores the visitor's content and consent, tracks submission status and feedback, checks canSubmit, and exposes submitStone.

```mermaid
classDiagram
  class StoneForm {
    +endpoint string
    +inboxReady boolean
    +title string
    +text string
    +byline string
    +privateReviewConfirmed boolean
    +publicationPermission boolean
    +submissionState string
    +statusMessage string
    +canSubmit boolean
    +submitStone() void
  }
```

**Diagram sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

### Data Flow from Visitor Input to Endpoint
The data flow follows a simple linear pipeline:

The flow checks endpoint availability, form completion, and permission before sending the submission, then follows a success or failure path.

```mermaid
flowchart TD
  Start(["Visitor opens form"]) --> Prepare["Validate endpoint availability"]
  Prepare --> Ready{"Inbox ready?"}
  Ready -->|No| Notice["Show unavailable notice"]
  Ready -->|Yes| Fill["Visitor fills fields"]
  Fill --> Confirm["Check permissions"]
  Confirm --> SubmitEnabled{"Can submit?"}
  SubmitEnabled -->|No| Disabled["Button remains disabled"]
  SubmitEnabled -->|Yes| Send["Send JSON payload"]
  Send --> Response{"HTTP response ok?"}
  Response -->|Yes| Success["Show success message and reset form"]
  Response -->|No| Error["Show failed-delivery message"]
  Notice --> End(["End"])
  Disabled --> Fill
  Success --> End
  Error --> End
```

**Diagram sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Post-Submission and Review Process
After the browser posts the stone, one of three things happens according to the current implementation:

1. The endpoint responds successfully.
   - The form switches to the “sent” state.
   - The status message tells the visitor that the stone was received by the private-review service and is not yet published.
   - The form fields and permission checkboxes are cleared.
2. The endpoint returns a non-successful HTTP status.
   - The form catches the error.
   - The status message says the stone could not be delivered and asks the visitor to try again later.
   - The submitted text is retained rather than silently erased.
3. No endpoint is configured.
   - The inbox readiness check fails.
   - The form disables interaction and informs the visitor that the private inbox is still being prepared.

Important: this client-side logic does not implement maintainer review, acceptance, rejection, revision requests, or author notifications. Those post-submission decisions live with whoever operates or hosts the endpoint.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Stones Versus Cairns
| Attribute | Stone | Cairn |
|---|---|---|
| Definition | A proposed contribution submitted via the form for private review. | An accepted piece of content placed into the public archive. |
| Visibility | Not automatically published. | Already part of the public collection after manual curation. |
| Workflow step | First proposal. | Finalized outcome of successful review. |
| Addition method | Received by the submission endpoint for review. | Added by hand after approval. |
| Author notification | Not implemented by the client component. | Determined by the external endpoint or maintenance process. |

The form explicitly communicates that submissions go to private review, not automatic publication. When accepted, cairns are “added by hand,” which distinguishes curated archival content from proposed visitor stones.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Form Fields and Validation Rules

### Fields
| Field | Type | Required | Maximum length | Behavior |
|---|---|---:|---:|---|
| Title | Text input | No | 100 characters | Optional; trimmed before submission. |
| Text/Body | Textarea | Yes | 10000 characters | Required by HTML attribute; trimmed before submission. |
| Byline | Text input | No | 100 characters | Optional; may be left blank. Trimmed before submission. |

### Permission Confirmations
| Confirmation | Required | Purpose |
|---|---:|---|
| Private review understanding | Yes | Confirms the visitor understands their stone goes to private review, not automatic publication. |
| Publication permission | No | Indicates whether the visitor is authorized to allow public inclusion if the stone is accepted. If unchecked, additional confirmation may be needed before publication. |

The enabled state of the submit button requires that all of the following are true:

- An endpoint URL is configured and available.
- At least some text remains after trimming.
- The private-review consent checkbox is checked.
- The form is not currently sending a submission.

Endpoint availability, non-empty text, consent, and not already sending are all required to enable Submit; any failed check keeps it disabled.

```mermaid
flowchart TD
  Init(["Validation check"]) --> EndpointCheck["Has working endpoint?"]
  EndpointCheck -->|No| Disable["Disable submit"]
  EndpointCheck -->|Yes| BodyCheck["Has body text?"]
  BodyCheck -->|No| Disable
  BodyCheck -->|Yes| ReviewCheck["Agreed to private review?"]
  ReviewCheck -->|No| Disable
  ReviewCheck -->|Yes| SendingCheck["Not already sending?"]
  SendingCheck -->|No| Disable
  SendingCheck -->|Yes| Enable["Enable submit"]
  Disable --> Done(["Result"])
  Enable --> Done
```

**Diagram sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## State Management and User Feedback

### Internal States
The form tracks its submission lifecycle with four states:

| State | Meaning | UI behavior |
|---|---|---|
| Idle | Nothing is happening. | Visitor can fill out the form if conditions allow. |
| Sending | A submission request is in flight. | Button shows transitional wording; entire fieldset is disabled. |
| Sent | Successful endpoint response received. | Success message is shown; fields and checkboxes reset. |
| Failed | Non-successful HTTP response or thrown error. | Failure message is shown; previous errors are logged. |

### Status Messages
- While preparing: the page explains what a stone is and invites low-barrier contributions.
- During send: a status message indicates the stone is being sent privately for review.
- After success: the message explains that receipt means private review, not immediate publication.
- After failure: the message says delivery did not succeed and suggests trying again later.

The form moves from idle to sending, then sent or failed. Failure allows a retry; success resets the fields and returns to idle.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Sending : "Valid form and enabled"
  Sending --> Sent : "Successful HTTP response"
  Sending --> Failed : "Non-ok HTTP response or error"
  Failed --> Idle : "User retries"
  Sent --> Idle : "Fields reset"
```

**Diagram sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Privacy and Contributor Agreements
The form treats the submission as confidential until otherwise decided. Contributors should:

- Use the form only when the private inbox is reported as ready.
- Avoid posting sensitive personal information or confidential details about themselves or others.
- Understand that the stone does not appear in public immediately.
- Acknowledge that third-party collection services may retain copies under their own privacy policies.
- Provide publication authorization when appropriate; if unsure, leave the optional publication permission unchecked.

The page explicitly warns against including sensitive information and points readers to Formspree’s privacy policy when Formspree is involved. It also clarifies that nothing is published unless accepted and manually added.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Troubleshooting Guide

### Symptom: The form is disabled and says the inbox is being prepared
- **Cause:** The configured endpoint is empty or not present.
- **Effect:** The form disables the input fieldset and displays an unavailable notice.
- **Action for visitor:** Wait until the endpoint is configured by site operators, then try again.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

### Symptom: The submit button stays disabled even though text was entered
- **Possible causes:**
  - The title or byline appears optional, but the submit button requires both body text and the private-review confirmation.
  - The private-review checkbox is not checked.
  - A submission is already in progress.
- **Resolution:** Check the private-review consent box and ensure body text is not blank.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

### Symptom: “The stone could not be delivered.”
- **Cause:** The endpoint returned a non-successful HTTP response or the request threw an error.
- **Behavior:** The form logs an error and sets the status to failed without clearing the form.
- **Resolution:** Try again later. Do not assume the submission succeeded. Contact site maintainers if the problem persists.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

### Symptom: Network error, CORS error, or fetch failure
- **Likely cause:** The external endpoint is unreachable, misconfigured, or returning unexpected responses.
- **Notes:** The component uses `fetch`, modern JSON headers, and expects a JSON-compatible endpoint behavior. If a traditional email-only Formspree integration is used instead, its deployment must match what the component expects; otherwise delivery may fail.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Browser Compatibility Considerations
The form relies on standard browser APIs and Vue tooling:

- Vue composition utilities (`computed`, `ref`).
- Native `fetch`.
- Modern JavaScript module features (dynamic environment variable access).
- HTML form elements, attributes, and accessibility features such as `role="status"` and `aria-live`.

If visitors see broken input handling or submit buttons, verify that they are using a reasonably modern browser. Problems may indicate missing browser support for modern modules or network-related failures rather than an issue with the form layout alone.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Formspree or External Submission Endpoint
The endpoint is sourced from the frontend build environment variable named `VITE_STONE_SUBMISSION_ENDPOINT`. The documentation comments explain that Formspree can receive stones and email them into a private-review inbox. However, the code itself expects an endpoint URL built at runtime, not a separate serverless backend.

| Concern | Implementation detail |
|---|---|
| Endpoint source | Frontend environment variable imported at build time. |
| Request method | `POST`. |
| Request headers | Accepts JSON and sends JSON content type. |
| Payload contents | Title, text, byline, private-review confirmation flag, and publication-permission flag. |
| Success criteria | Any HTTP response considered `ok` by the browser. |
| Failure criteria | Non-ok status or thrown exception. |

Before enabling the form, operators must ensure the endpoint supports the shape of the JSON payload. Simply pasting an arbitrary URL into the configuration is not enough; the remote side must handle the request and return an acceptable response.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)

## Using the Form Instead of Direct GitHub Contributions
Contributors should choose the form when they prefer not to make a direct GitHub edit. The form provides:

- A simpler starting place for visitors who do not want to use Git.
- Explicit consent that the contribution goes into private review rather than being published immediately.
- A structured way to suggest a title, body, byline, and publication authorization.

However, the form is not equivalent to pushing changes to the repository:

- A submitted stone becomes a reviewed proposal, not a public cairn.
- Acceptance and placement into the archive happen separately.
- Direct GitHub edits still follow the repository’s normal contribution practices.

Use the form when you trust the private-review process and do not want to contribute code or files directly. Use GitHub workflows when you are comfortable making repository changes yourself.

**Section sources**
- [StoneForm.vue:1-177](https://github.com/hybertius/lore-cairns/blob/main/site/.vitepress/theme/StoneForm.vue#L1-L177)
- [leave-a-stone.md:1-13](https://hybertius.github.io/lore-cairns/leave-a-stone.html)

## Examples of Well-Formed Stones
The following are conceptual examples, written in plain prose, showing stones that match the spirit described on the page—thoughts, observations, questions, or small encounters:

1. Short reflective note  
   “On the walk past the river bend, I noticed how the trees repeat a pattern that never quite copies itself. It reminded me that repetition and variation often live together rather than opposing each other.”

2. Question suitable for review  
   “Why do many systems reward completeness over clarity, and where should we draw the line between thoroughness and noise?”

3. Small story-like encounter  
   “I watched someone fix a failing connection by stepping back and checking the simplest cable first. The solution was unglamorous, but it worked because focus came before speed.”

Guidelines aligned with the page:

- Keep the contribution short and readable.
- Prefer your own words over polished marketing language.
- Focus on ideas, observations, encounters, or reflections relevant to the collection’s tone.
- Avoid sensitive personal details or confidential information.
- Include a byline only if you would like one; otherwise leave it blank.

The actual acceptance criteria used by maintainers are determined externally through the endpoint or maintenance workflow; these examples show reasonable style choices but do not guarantee publication.

[No sources needed since this section provides conceptual guidance without analyzing specific code lines]

## Conclusion
The “Leave a Stone” feature gives visitors a low-friction way to propose contributions without requiring a GitHub account or immediate publication. Stones remain proposals until the private-review process decides otherwise. Accepted contributions become cairns through manual curation. The form handles input, permission confirmations, and submission state, while the external endpoint is responsible for receiving the data and coordinating subsequent review actions.

Visitors should use realistic-length notes, protect sensitive information, agree to private review, and avoid assuming an immediate publication result. Operators should configure the endpoint carefully, ensure compatible hosting for third-party services such as Formspree, and communicate clearly about the review timeline.

[No sources needed since this section summarizes without analyzing specific files]