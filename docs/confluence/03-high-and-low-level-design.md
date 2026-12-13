Title: Package Delivery Status Tracker - High-Level and Low-Level Design
Space: set when publishing

# High-level and low-level design

Source: `docs/phase1-design.md` sections 2, 3 and 5. The last section lists where the code differs from the design.

# High-level design (HLD)

## Modules

- **UI controller (`src/app.js`)**: owns DOM events (Track click or form submit), runs UI-side validation (empty and regex format), manages the loading state (disables the input and button, shows "Looking up..."), calls the service asynchronously and renders the result or error.
- **Service (`src/trackerService.js`)**: `getPackageStatus(trackingNumber)` returns a Promise, reads from an in-memory map of known packages, and returns a non-throwing result object (success with data, or failure with an error).
- **Validation helpers**: normalizing the input and checking the format. They can be inline in `app.js` or a small helper module.
- **UI tests (Playwright .NET, C#)**: Gherkin scenarios mapped to steps. They verify validation messages, async behavior, loading state and DOM updates.

## Data flow: happy path

1. The user enters `PKG-1234` and clicks Track.
2. The UI trims the input and checks it against `/^PKG-\d{4}$/i`.
3. The UI sets the loading state and calls `getPackageStatus(input)`.
4. The service resolves `{ success: true, data: { trackingNumber, status } }`.
5. The UI renders the status and clears the loading state.

## Data flow: validation failure

- Empty: show "Please enter a tracking number." and do not call the service.
- Invalid format: show "Tracking number format must be PKG-1234." and do not call the service.

## Data flow: service error taxonomy

- Not found: "Package not found. Please check the tracking number."
- Service unavailable or unexpected: "Service is temporarily unavailable. Please try again."

# Low-level design (LLD)

## Result shapes

```ts
// TrackerService response (always resolves; never throws)
type PackageStatusSuccess = {
  success: true,
  data: { trackingNumber: string, status: string }
}

type PackageStatusFailure = {
  success: false,
  error: string
}

type PackageStatusResult = PackageStatusSuccess | PackageStatusFailure
```

## `src/trackerService.js`

- `getPackageStatus(trackingNumber: string): Promise<PackageStatusResult>`
  - Normalize: trim the input.
  - Service-side validation (to satisfy story AC3): invalid or empty input resolves `{success:false, error:<validation message>}`.
  - Look up the normalized value in the in-memory sample data (case-insensitive).
  - Found: resolve success with `{trackingNumber, status}`.
  - Not found: resolve `{success:false, error:"Package not found. Please check the tracking number."}`.
  - Wrap in a Promise, with a small delay to make the call genuinely asynchronous.
- Error handling contract: never throw and always resolve a `PackageStatusResult`. Unexpected internal issues are caught and resolved as `{success:false, error:"Service is temporarily unavailable. Please try again."}`.

Design sample data (no persistence):

```js
const SAMPLE_PACKAGES = {
  "PKG-1234": { status: "In Transit" },
  "PKG-0001": { status: "Delivered" },
};
```

## `src/app.js`

Functions in the design:

| Function | Behavior |
|---|---|
| `normalizeInput(raw)` | Returns `raw.trim()` |
| `isValidFormat(tracking)` | Tests `/^PKG-\d{4}$/i` |
| `renderError(message)` | Sets the error region text and clears the result region |
| `renderResult({trackingNumber, status})` | Sets the result region and clears the error region |
| `setLoading(isLoading)` | Disables or enables the input and button, toggles the loading indicator, prevents double submit |
| `clearMessages()` | Clears the error and result regions |
| `onTrackSubmit(evt)` | `preventDefault()`, clear messages, normalize, return after an error for empty or invalid input, then set loading, call the service, render the result or error, and always clear loading in `finally` |

Stable selectors recommended by the design: `tracking-input`, `track-button`, `error-message`, `status-result`, `loading-indicator` (as `data-testid` values).

## Error taxonomy (single source of wording)

| Stage | Case | Message |
|---|---|---|
| UI validation | Empty | Please enter a tracking number. |
| UI validation | Invalid format | Tracking number format must be PKG-1234. |
| Service | Not found | Package not found. Please check the tracking number. |
| Service | Unavailable | Service is temporarily unavailable. Please try again. |

## UI test design

Feature files in the design: `Validation.feature` (empty and invalid format block lookup, no loading indicator), `AsyncLookup.feature` (valid input shows the loading disabled state, then updates the DOM) and `Errors.feature` (not found and service unavailable). Key assertions after clicking Track with valid input: immediately the button and input are disabled and the loading indicator is visible; eventually a result or error is visible, loading is hidden and the controls are enabled.

# Jira coverage

| Jira key | Intent | Covered by |
|---|---|---|
| EPMCDMETST-76464 (Epic) | UX resilience, async readiness, actionable errors | Architecture, HLD flows, LLD error taxonomy, loading state, tests |
| EPMCDMETST-76465 (Story) | Format validation and guidance; block service calls | HLD validation flows; LLD `onTrackSubmit` and `isValidFormat`; wireframes B and C |
| EPMCDMETST-76466 (Story) | Async Promise-based service; resolves success or failure; no throws | LLD `getPackageStatus()` contract, result shapes, error handling |
| EPMCDMETST-76471 (Task) | UI-side regex validation in `src/app.js` | LLD `isValidFormat` and `onTrackSubmit` early returns; wireframes B and C |
| EPMCDMETST-76474 (Task) | Promise-based `getPackageStatus()` in `src/trackerService.js` | LLD service details (Promise resolve, no throw) |

# Differences between the design and the code

Checked against `src/app.js`, `src/trackerService.js` and `src/index.html`.

| Topic | Design | Code |
|---|---|---|
| Sample data | `PKG-1234` In Transit, `PKG-0001` Delivered | `PKG-1001` Order Received, `PKG-1002` In Transit, `PKG-1003` Out for Delivery, `PKG-1004` Delivered. A well-formed number such as `PKG-1234` shows "not found" |
| Mock latency | Small delay or `setTimeout(..., 0)` | 300 ms by default, changeable with `setMockLatency(ms)` (tests use 0) |
| Service-side validation | Optional | Implemented in the service: non-string input gives "Invalid input. Please enter a valid tracking number.", empty gives the required message, wrong format gives the format message |
| Service unavailable message | The service resolves "Service is temporarily unavailable. Please try again." | The service has no such path. The UI shows "Tracking service unavailable. Please reload the page." when `TrackerService` is missing or the call rejects |
| UI function names | `onTrackSubmit`, `renderError`, `renderResult`, `clearMessages`, `normalizeInput`, `isValidFormat` | `handleFormSubmit`, `showError`, `showResult`, `clearFeedback`, with the trim and regex check inline in `handleFormSubmit` |
| Async style | `await` in `onTrackSubmit` | A Promise chain; the loading state is cleared in the last `.then` |
| Double-submit guard | Loading state prevents it | A `lookupInProgress` flag plus the disabled controls |
| Selectors | `data-testid` on all five elements | Element ids (`#tracking-input`, `#track-btn`, `#error-message`, `#result-container` and others). Only `#loading-indicator` has a `data-testid` |
