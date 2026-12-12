# Package Delivery Status — Implementation Plan (5 tickets)

This plan will be saved as `docs/implementation-plan.md` and raised as a pull request once a Git integration is connected.

## Scope

### In scope
- **Client-side tracking number validation** with explicit format `PKG-####` (case-insensitive) and clear inline guidance; prevent service calls on invalid input. (GAP-01, EPMCDMETST-76465, EPMCDMETST-76471)
- **Make `TrackerService.getPackageStatus()` asynchronous** (Promise-based mock async now; API-ready later) and **update UI to await it**. (GAP-02, EPMCDMETST-76466, EPMCDMETST-76474)
- **Loading/disabled UI state** during lookup to prevent double submits and show progress. (GAP-03; implemented under the epic scope even though no dedicated ticket exists)
- **Error taxonomy/message alignment** across UI + service: empty, invalid format, not found, service unavailable/unexpected. (GAP-04; implemented under the epic scope even though no dedicated ticket exists)
- **UI-level automated tests** with **Playwright for .NET (C#)**, derived from acceptance criteria as Gherkin scenarios; plus any required unit test updates for async contract. (GAP-05)

### Out of scope
- Real backend/API integration, auth, retries, telemetry/analytics.
- New Jira tickets or workflow transitions (explicitly **TEST mode**; reuse existing five tickets only).
- Major UI redesign beyond adding inline messages/loading/disabled state.

---

## Tickets overview (traceable)

### Epic: **pds-epic-01 — EPMCDMETST-76464**
**Summary:** Improve Package Delivery Status experience, resilience, and integration readiness  
**Acceptance criteria (condensed):**
- App shows a validated result or a specific validation/error state without broken UI.
- UI continues to render correctly when service contract becomes async.
- Errors are actionable and do not expose internal details.

**Size:** L (umbrella; delivered via stories/tasks below)

---

### Story: **pds-story-01 — EPMCDMETST-76465**
**Summary:** Add tracking number format validation with user-friendly guidance  
**Acceptance criteria (condensed):**
- Empty input ⇒ show “Please enter a tracking number.” and do not call service.
- Invalid format ⇒ show format guidance and do not call service.
- Valid format ⇒ proceeds to call service.

**Size:** M

---

### Story: **pds-story-02 — EPMCDMETST-76466**
**Summary:** Refactor tracking service contract to support asynchronous lookups (mock async; API-ready)  
**Acceptance criteria (condensed):**
- Existing known number ⇒ resolves `{success:true,data:{trackingNumber,status}}`.
- Unknown number ⇒ resolves `{success:false,error:"Package not found. Please check the tracking number."}`.
- Invalid input ⇒ resolves `{success:false,error:<validation message>}` without throwing.

**Size:** M

---

### Task: **pds-task-01-2 — EPMCDMETST-76471**
**Summary:** Implement UI-side format validation before lookup  
**Acceptance criteria (from task definition):**
- In `src/app.js` validate `trim()` then `/^PKG-\d{4}$/i`; show guidance; do not call `TrackerService` when invalid.

**Size:** S

---

### Task: **pds-task-02-2 — EPMCDMETST-76474**
**Summary:** Implement async `getPackageStatus()` in TrackerService (mock async)  
**Acceptance criteria (from story/task definition):**
- In `src/trackerService.js` return a Promise (optionally `setTimeout(0)`); tests updated to `await` Promise.

**Size:** S–M

---

## Order of work & dependencies

1. **EPMCDMETST-76466 / EPMCDMETST-76474**: Refactor service to Promise-based contract first (UI depends on it).  
2. **EPMCDMETST-76465 / EPMCDMETST-76471**: Add UI validation (empty + format) that blocks service calls.  
3. Implement **UI async awaiting + loading/disabled state** (GAP-02 + GAP-03) in `src/app.js`.  
4. Implement **error taxonomy/message alignment** (GAP-04) across service and UI rendering.  
5. Add/extend **tests**: unit tests for service async + **Playwright C# UI tests** for validation, loading behavior, and DOM updates (GAP-05).

Dependencies:
- UI changes must follow the service contract update (Promise).
- Playwright tests depend on stable selectors in the UI (add `data-testid` if needed).

---

## Technical approach (app-specific)

### Tracking number validation rules
- Normalize with `const input = trackingInput.value.trim();`
- Validation:
  - Empty: show **“Please enter a tracking number.”**
  - Non-empty invalid: show guidance like **“Tracking number format must be PKG-1234.”**
  - Valid: `/^PKG-\d{4}$/i`

### Service contract (`src/trackerService.js`)
- Change `getPackageStatus(trackingNumber)` to always return `Promise.resolve(result)` (or `new Promise(r => setTimeout(() => r(result), 0))`).
- No throws; always resolve `{ success: boolean, data?: {...}, error?: string }`.
- Add a “service unavailable” pathway:
  - If later API integration fails, resolve `{success:false,error:"Service is temporarily unavailable. Please try again."}`.
  - For now, keep mock logic but structure it so a `catch` maps to this message.

### UI contract (`src/app.js`)
- Update click/submit handler to be `async`.
- Flow:
  1. Clear prior messages/results.
  2. Validate input (empty, format). If invalid: render error; return early.
  3. Set loading state:
     - Disable Track button + input
     - Show “Looking up…” or spinner placeholder
  4. `const result = await trackerService.getPackageStatus(input);`
  5. Render:
     - `success:true` => show status
     - `success:false` => show error text (from taxonomy)
  6. Always clear loading state in `finally`.

### Error taxonomy & wording alignment
- UI-only validation messages:
  - Empty: “Please enter a tracking number.”
  - Invalid format: “Tracking number format must be PKG-1234.”
- Service-level errors:
  - Not found: “Package not found. Please check the tracking number.”
  - Service unavailable: “Service is temporarily unavailable. Please try again.”
- Ensure UI doesn’t expose stack traces or raw exceptions; it displays only the mapped messages.

### Testability hooks
- Add stable selectors if absent:
  - `data-testid="tracking-input"`
  - `data-testid="track-button"`
  - `data-testid="status-result"`
  - `data-testid="error-message"`
  - `data-testid="loading-indicator"`

---

## Risks
- **Breaking UI due to async change** if any code still assumes sync return; mitigate by updating all call sites and adding tests.
- **Flaky UI tests** around loading state if the mock resolves too quickly; mitigate by using a small deterministic delay in mock async in test mode (or by asserting disabled state immediately after click).
- **Selector brittleness**; mitigate by `data-testid` attributes.

---

## Testing

### Gherkin scenarios (derived from acceptance criteria)

#### EPMCDMETST-76465 / EPMCDMETST-76471 — validation
```gherkin
Feature: Tracking number validation

Scenario: Empty tracking number shows required message and does not call service
  Given the user is on the Package Delivery Status page
  When they click Track with an empty tracking number
  Then the app shows "Please enter a tracking number."
  And no lookup is performed

Scenario: Invalid format shows guidance and does not call service
  Given the user is on the Package Delivery Status page
  When they enter "ABC-12" and click Track
  Then the app shows "Tracking number format must be PKG-1234."
  And no lookup is performed

Scenario: Valid format proceeds to lookup
  Given the user is on the Package Delivery Status page
  When they enter "PKG-1234" and click Track
  Then the app performs a lookup
```

#### EPMCDMETST-76466 / EPMCDMETST-76474 — async contract & results
```gherkin
Feature: Asynchronous tracking lookup

Scenario: Known tracking number returns success with status
  Given a valid tracking number "PKG-1234" exists
  When the tracking service is called
  Then it resolves success true with trackingNumber and status

Scenario: Unknown tracking number returns not found message
  Given a valid tracking number "PKG-9999" does not exist
  When the tracking service is called
  Then it resolves success false with error "Package not found. Please check the tracking number."

Scenario: Invalid input returns validation error without throwing
  Given an invalid tracking number "PKG-12"
  When the tracking service is called
  Then it resolves success false with a validation error
  And no exception is thrown
```

#### GAP-03 / GAP-04 under epic EPMCDMETST-76464
```gherkin
Feature: UI loading state and error taxonomy

Scenario: Lookup disables controls while in progress
  Given the user entered "PKG-1234"
  When they click Track
  Then the Track button is disabled
  And the tracking input is disabled
  And a loading indicator is visible
  When the lookup completes
  Then the Track button is enabled
  And the tracking input is enabled

Scenario: Service unavailable shows actionable message
  Given the tracking service is unavailable
  When the user enters "PKG-1234" and clicks Track
  Then the app shows "Service is temporarily unavailable. Please try again."
```

### Automated UI tests — Playwright for .NET (C#)
- Project: `tests/PackageDeliveryStatus.UiTests` (or existing tests folder if present)
- Key tests:
  - Empty input shows required message; button remains enabled (and service not invoked—validated indirectly by absence of loading/result).
  - Invalid format shows guidance; no loading indicator.
  - Valid format triggers loading disabled state immediately after click; then result/error appears.
  - Unknown tracking shows not found error.
- Strategy for determinism:
  - If app uses a mock `setTimeout`, use a small delay (e.g., 100ms) in test environment to reliably observe loading state.
  - Use `page.GetByTestId(...)` for stable selection.

### Unit tests (if present)
- Update service tests to `await trackerService.getPackageStatus(...)`.
- Add coverage for “invalid input resolves error and does not throw”.

---

## Local build & run

Assumptions based on typical repo layout (adjust to actual scripts in `package.json` / solution files):
1. Install dependencies:
   - `npm ci` (or `npm install`)
2. Run the app locally:
   - `npm run dev` (or `npm start`)
3. Run unit tests:
   - `npm test`
4. Run Playwright .NET tests:
   - Install .NET SDK (matching repo, e.g., 8.0)
   - `dotnet test`
   - Ensure Playwright browsers installed:
     - `pwsh tests/PackageDeliveryStatus.UiTests/bin/Debug/net8.0/playwright.ps1 install` (or `playwright install` via the Playwright .NET tooling)

(Exact commands will be aligned to the repository’s existing tooling as part of implementation.)

---

## Definition of Done
- All five Jira items **EPMCDMETST-76464, EPMCDMETST-76465, EPMCDMETST-76466, EPMCDMETST-76471, EPMCDMETST-76474** are implemented per acceptance criteria.
- UI validation prevents service calls for empty/invalid inputs and shows correct messages.
- `TrackerService.getPackageStatus()` is Promise-based; UI awaits it; no broken UI.
- Loading/disabled state prevents double submit and clearly indicates progress.
- Error messaging is consistent and actionable (invalid vs not found vs unavailable).
- Automated tests pass:
  - Updated unit tests for async service contract
  - Playwright C# UI tests covering validation + async DOM updates
- Code is linted/formatted per repo standards; no console errors in normal flows.
- Documentation: this plan stored at `docs/implementation-plan.md` and raised as a PR once Git integration is connected.
- 
- Approved. Proceed with a simple design covering the agreed two stories. Include architecture diagram, HLD, LLD and wireframes. Keep the design concise and demo friendly.
- 