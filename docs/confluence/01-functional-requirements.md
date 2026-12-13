Title: Package Delivery Status Tracker - Functional Requirements
Space: set when publishing

# Functional requirements

Source: `docs/phase1-plan.md` (approved plan). The scope covers five Jira items: one epic, two stories and two tasks.

## Scope

In scope:
- Client-side tracking number validation with the format `PKG-####` (case-insensitive) and inline guidance. No service call on invalid input. (GAP-01)
- `TrackerService.getPackageStatus()` becomes asynchronous (Promise-based mock, API-ready later). The UI waits for it. (GAP-02)
- Loading and disabled UI state during a lookup, to prevent double submits and show progress. (GAP-03, delivered under the epic scope; no dedicated ticket)
- Error taxonomy and message alignment across UI and service: empty, invalid format, not found, service unavailable or unexpected. (GAP-04, delivered under the epic scope; no dedicated ticket)
- Automated UI tests with Playwright for .NET (C#), derived from the acceptance criteria as Gherkin scenarios, plus unit test updates for the async contract. (GAP-05)

Out of scope:
- Real backend or API integration, authentication, retries, telemetry and analytics.
- New Jira tickets or workflow transitions (TEST mode; only the five existing tickets are used).
- Major UI redesign beyond inline messages, loading and disabled state.

## Tickets

| Key | Type | Summary | Size |
|---|---|---|---|
| EPMCDMETST-76464 | Epic (`pds-epic-01`) | Improve Package Delivery Status experience, resilience, and integration readiness | L |
| EPMCDMETST-76465 | Story (`pds-story-01`) | Add tracking number format validation with user-friendly guidance | M |
| EPMCDMETST-76466 | Story (`pds-story-02`) | Refactor tracking service contract to support asynchronous lookups (mock async; API-ready) | M |
| EPMCDMETST-76471 | Task (`pds-task-01-2`) | Implement UI-side format validation before lookup | S |
| EPMCDMETST-76474 | Task (`pds-task-02-2`) | Implement async `getPackageStatus()` in TrackerService (mock async) | S-M |

## Acceptance criteria

### EPMCDMETST-76464 (epic)
- The app shows a validated result or a specific validation or error state, without broken UI.
- The UI continues to render correctly when the service contract becomes async.
- Errors are actionable and do not expose internal details.

### EPMCDMETST-76465 (story)
- Empty input: show "Please enter a tracking number." and do not call the service.
- Invalid format: show format guidance and do not call the service.
- Valid format: proceed to call the service.

### EPMCDMETST-76466 (story)
- Existing known number: resolves `{success:true, data:{trackingNumber, status}}`.
- Unknown number: resolves `{success:false, error:"Package not found. Please check the tracking number."}`.
- Invalid input: resolves `{success:false, error:<validation message>}` without throwing.

### EPMCDMETST-76471 (task)
- In `src/app.js`, validate the trimmed input against `/^PKG-\d{4}$/i`, show guidance, and do not call `TrackerService` when the input is invalid.

### EPMCDMETST-76474 (task)
- In `src/trackerService.js`, return a Promise (optionally via `setTimeout`); the tests are updated to `await` the Promise.

## Input rules and messages

| Case | Message | Source |
|---|---|---|
| Empty input | Please enter a tracking number. | UI validation |
| Invalid format | Tracking number format must be PKG-1234. | UI validation |
| Not found | Package not found. Please check the tracking number. | Service |
| Service unavailable or unexpected | Service is temporarily unavailable. Please try again. | Planned wording (see the design pages for how the implementation differs) |

## Order of work

1. EPMCDMETST-76466 and EPMCDMETST-76474: Promise-based service contract first, because the UI depends on it.
2. EPMCDMETST-76465 and EPMCDMETST-76471: UI validation for empty and invalid input that blocks service calls.
3. UI awaiting the async result, plus the loading and disabled state.
4. Error taxonomy and message alignment.
5. Unit tests for the async service and Playwright C# UI tests for validation, loading behavior and DOM updates.

## Gherkin scenarios in the plan

The plan lists scenarios for validation (empty, invalid format, valid format), async lookup (known, unknown, invalid input without throwing), the loading state, and the service-unavailable message. The scenarios that were automated are listed on the test report page.

## Definition of Done (from the plan)

- All five Jira items are implemented per their acceptance criteria.
- UI validation prevents service calls for empty or invalid input and shows the correct messages.
- `TrackerService.getPackageStatus()` is Promise-based and the UI awaits it, with no broken UI.
- The loading and disabled state prevents double submit and shows progress.
- Error messaging is consistent and actionable (invalid vs not found vs unavailable).
- Updated unit tests and Playwright C# UI tests pass.
