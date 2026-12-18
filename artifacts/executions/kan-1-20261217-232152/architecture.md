# Architecture — Package Delivery Tracker

- **Execution:** `kan-1-20261217-232152`
- **Requirements source:** `requirements.md` in this execution directory
- **Stage:** Architecture
- **Readiness:** Ready for user approval

## Overview and rationale

Recommend a static, client-side application built with HTML, CSS, and vanilla JavaScript. Separate the accessible page, UI event handling, and lookup/data logic. This fits the requirements for direct browser use without a build step or server runtime, anonymous use, local sample data, quick lookup, and a lookup module testable in Node.js without a DOM.

The application accepts one tracking number and shows either its current status or the specified empty-input/not-found message. There is no backend, external carrier API, or persistence.

## Components and responsibilities

1. **Page and accessible view**
   - Provides a visibly labelled tracking-number input, a Track action, and a hint listing available sample tracking numbers.
   - Provides result and error areas, initially with neither displayed. The result area uses a polite status announcement (`role="status"`); the error area uses an assertive alert announcement (`role="alert"`). On every submission, clear and hide stale result/error content before showing the current outcome, so only the current result or error is exposed. Do not move focus when updating either area; controls remain keyboard-operable.
   - Displays the tracking number and current status for a successful lookup.

2. **UI controller**
   - Handles form submission via the Track button and Enter key.
   - Passes the entered value to the lookup module and renders its outcome.
   - Replaces any previous outcome so only the result or error is visible.
   - Keeps lookup and normalization rules out of the presentation layer.

3. **Lookup module and sample data**
   - Owns the fixed, in-memory sample dataset and lookup rules, independently of the DOM.
   - Trims surrounding whitespace and upper-cases letters before lookup.
   - Returns an empty-input outcome for normalized empty input; otherwise returns the matching tracking number and status or a not-found outcome.
   - Uses these architecture sample records: `PKG-1001` → `Order Received`, `PKG-1002` → `In Transit`, `PKG-1003` → `Out for Delivery`, and `PKG-1004` → `Delivered`. This pins sample-data selection for the design; it does not add a product requirement beyond the approved requirement for at least one sample per status and the explicit `PKG-1002` acceptance example.
   - Keeps the visible sample-number hint synchronized with the lookup dataset; preferably derive the hint from that dataset rather than maintaining a second list.
   - Exposes lookup behavior for Node.js unit tests and is usable by the browser without a build step.
   - Implements the lookup module as a dual-environment UMD-style module: a classic browser script exposes a global lookup API, while CommonJS environments export the same API via `module.exports`. Load it as a regular script in the page so direct `file://` use does not depend on ES-module loading, a server, or a build/runtime.

## Data flow

1. The customer enters a tracking number and submits the form.
2. The UI controller passes the input to the lookup module.
3. The module normalizes the value. Empty normalized input returns the specified empty-input outcome without searching; other input is searched in the bundled sample data.
4. The module returns a match with its current status or a not-found outcome.
5. On each submission, the controller clears and hides stale result and error content, then shows exactly one current result or error using the specified live-region semantics without moving focus.

The lookup is entirely local; no network request or persistent storage is involved.

## Key technology and design decisions

| Decision | Recommendation | Rationale and trade-off |
|---|---|---|
| Application form | Static HTML/CSS/vanilla JavaScript, with no framework or build pipeline | Supports opening directly in a browser or static hosting. Keeps the application small, but places responsibility on the module format to work in both browser and Node.js contexts. |
| Data source | Fixed in-memory sample dataset bundled with the application | Meets the local sample-data requirement and avoids external dependencies; it does not provide live carrier information. |
| Separation | Keep lookup/normalization independent of DOM code; keep submission and rendering in the UI controller | Supports Node.js unit testing without a browser and avoids duplicating business rules. |
| Input handling | Trim and upper-case before lookup; do not impose a format rule | Implements the required matching equivalence without assuming a carrier-specific format. |
| Accessible results | Use `role="status"` for polite result announcements and `role="alert"` for assertive error announcements; render user-provided values as text | Supports outcome-appropriate announcements and avoids interpreting entered values as markup. |
| Outcome state | On every submission, clear and hide stale opposite content, then show only the current result or error; do not move focus | Prevents stale content from remaining exposed and preserves the user's interaction context. |
| Cross-environment lookup module | Use a dual-environment UMD-style module: browser global from a classic script and CommonJS export for Node.js | Supports direct `file://` browser use and DOM-free Node.js tests without a build or runtime. |
| Sample data selection | Pin `PKG-1001` → `Order Received`, `PKG-1002` → `In Transit`, `PKG-1003` → `Out for Delivery`, `PKG-1004` → `Delivered`; keep the hint synchronized with the dataset | Covers the four statuses, preserves the explicit `PKG-1002` example, and makes the sample hint accurate. This is architecture sample-data selection, not an added product requirement. |

## Validation remaining for implementation and verification

- Exercise the same lookup API through a directly opened `file://` page and Node.js tests, confirming no build step or server runtime is needed.
- Verify that the displayed hint matches the lookup dataset and each pinned sample returns its specified status.
- Verify polite result and assertive error announcements, stale-content clearing/hiding, and no focus movement with assistive technology; also check keyboard behavior.
- Verify behavior in current Chrome, Edge, and Firefox and confirm the local lookup meets the responsiveness target.
