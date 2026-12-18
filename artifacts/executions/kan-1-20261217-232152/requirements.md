# Requirements — KAN-1: Build a simple package delivery tracker

| Field | Value |
|---|---|
| Execution | `kan-1-20261217-232152` |
| Stage | 1 — Requirements |
| Status | Draft — **pending user approval** |
| Author | Requirements Agent |
| Date | 2026-12-18 |

## 1. Source

| Field | Value |
|---|---|
| Jira key | [KAN-1](https://testcaseenhancer.atlassian.net/browse/KAN-1) |
| Title | Build a simple package delivery tracker |
| Type / Priority / Status | Story / Medium / To Do |
| Project | KAN — GithubCopilot_CapstoneJira |
| Reporter | Bhavani K V |
| Retrieved via | `atlassian` MCP server, `jira_get_issue`, 2026-12-18 00:25 IST |

**Jira description (verbatim, complete):**

> As a customer, I want to enter a tracking number and see the current delivery status so that I know where my package is.

**Jira acceptance criteria:** none present. The issue has no acceptance-criteria field, comments, attachments, or linked issues.

### Provenance legend

Because the Jira issue contains only the sentence above, most details below are **proposed defaults**. Each statement is tagged:

- **[JIRA]** — stated directly in the Jira issue.
- **[PROPOSED]** — default proposed by the Requirements Agent at the user's request ("your call for all open questions; keep the application simple"). Becomes binding only on user approval of this document.

## 2. Finalized user story

**[JIRA]** As a **customer**, I want to **enter a tracking number** and **see the current delivery status** so that **I know where my package is**.

## 3. Scope summary

**[PROPOSED]** A single-page, client-side web application with one input (tracking number), one action (Track), and one result area that shows either the package's current status or a clear error message. Status data comes from a small, fixed in-memory sample dataset. No backend, no authentication, no persistence.

## 4. Functional requirements

| ID | Requirement | Provenance |
|---|---|---|
| FR-1 | The application SHALL provide a text input where the customer can enter a tracking number. | [JIRA] |
| FR-2 | The application SHALL provide a "Track" action (button and Enter key) that submits the entered tracking number for lookup. | [PROPOSED] |
| FR-3 | On lookup of a known tracking number, the application SHALL display the tracking number and its current delivery status. | [JIRA] |
| FR-4 | Delivery status SHALL be one of exactly four values: `Order Received`, `In Transit`, `Out for Delivery`, `Delivered`. | [PROPOSED] |
| FR-5 | Status data SHALL come from a fixed in-memory sample dataset bundled with the application, containing at least one tracking number per status value in FR-4. No external/carrier API is called. | [PROPOSED] |
| FR-6 | Tracking-number input SHALL be normalized before lookup: leading/trailing whitespace trimmed and letters upper-cased, so `pkg-1001` and ` PKG-1001 ` resolve the same as `PKG-1001`. | [PROPOSED] |
| FR-7 | If the normalized input is empty, the application SHALL show the message "Please enter a tracking number." and SHALL NOT perform a lookup. | [PROPOSED] |
| FR-8 | If the normalized input is non-empty but matches no record, the application SHALL show the message "Package not found. Please check the tracking number." | [PROPOSED] |
| FR-9 | Only one of the result area or the error message SHALL be visible at a time; a new lookup replaces any previous result or error. | [PROPOSED] |
| FR-10 | The application SHALL display the list of available sample tracking numbers as a hint so the customer can try the feature. | [PROPOSED] |
| FR-11 | The application SHALL be usable anonymously; no login or account is required. | [PROPOSED] |

## 5. Non-functional requirements

| ID | Requirement | Provenance |
|---|---|---|
| NFR-1 | The application SHALL run as static files (HTML/CSS/JS) opened directly in a browser or served by any static file server; no build step or server runtime is required. | [PROPOSED] |
| NFR-2 | The application SHALL work in current versions of Chrome, Edge, and Firefox. | [PROPOSED] |
| NFR-3 | Lookup results SHALL appear without a visible delay (data is local; target < 100 ms). | [PROPOSED] |
| NFR-4 | Basic accessibility: the input SHALL have a visible label; result and error areas SHALL be announced to assistive technology (ARIA live regions); all controls SHALL be keyboard-operable. | [PROPOSED] |
| NFR-5 | The lookup logic SHALL be separated from DOM code so it can be unit-tested without a browser. | [PROPOSED] |
| NFR-6 | English only; no localisation. | [PROPOSED] |

## 6. Acceptance criteria

Given/When/Then; each traces to the requirement(s) in brackets.

| ID | Scenario | Traces |
|---|---|---|
| AC-1 | **Given** the page is loaded, **when** the customer looks at it, **then** a labelled tracking-number input, a Track button, and a hint listing sample tracking numbers are visible, and no result or error is shown. | FR-1, FR-2, FR-10 |
| AC-2 | **Given** the customer enters a known tracking number (e.g. `PKG-1002`), **when** they press Track or Enter, **then** the result area shows `PKG-1002` and its status `In Transit`, and no error is shown. | FR-2, FR-3, FR-4, FR-9 |
| AC-3 | **Given** the customer enters a known tracking number with different casing and surrounding spaces (e.g. ` pkg-1003 `), **when** they press Track, **then** the result shown is identical to entering `PKG-1003`. | FR-6 |
| AC-4 | **Given** the input is empty or whitespace only, **when** the customer presses Track, **then** the message "Please enter a tracking number." is shown and no result is shown. | FR-7, FR-9 |
| AC-5 | **Given** the customer enters a well-formed but unknown tracking number (e.g. `PKG-9999`), **when** they press Track, **then** the message "Package not found. Please check the tracking number." is shown and no result is shown. | FR-8, FR-9 |
| AC-6 | **Given** an error is currently shown, **when** the customer enters a known tracking number and presses Track, **then** the error disappears and the result is shown (and vice-versa). | FR-9 |
| AC-7 | **Given** each of the four status values, **when** the corresponding sample tracking number is looked up, **then** that exact status string is displayed. | FR-4, FR-5 |
| AC-8 | **Given** a screen reader is active, **when** a result or error appears, **then** it is announced without the user moving focus. | NFR-4 |
| AC-9 | **Given** the lookup module, **when** it is loaded in Node.js without a DOM, **then** its lookup function can be called and returns the success/error outcomes above. | NFR-5 |

## 7. Clarifications captured

The user delegated all open questions to the Requirements Agent ("Option A — your call for all open questions. Propose reasonable defaults, keep the application simple."). The resolutions below are therefore all **[PROPOSED]** and are approved only together with this document.

| # | Question | Resolution |
|---|---|---|
| 1 | Delivery platform? | Single-page static web app (HTML/CSS/JS), no framework, no backend. Consistent with the existing `src/` prototype in the repository, which is informational only and not a requirements source. |
| 2 | Data source for status? | Fixed in-memory sample dataset bundled in the client. No file I/O, no network, no carrier API. |
| 3 | Status values? | Fixed enumeration of four: Order Received, In Transit, Out for Delivery, Delivered. |
| 4 | Tracking-number format / validation? | No format rule enforced. Input is trimmed and upper-cased; only emptiness is validated before lookup. Keeps the app simple and avoids inventing a carrier format. |
| 5 | Unknown tracking number? | Show "Package not found. Please check the tracking number." |
| 6 | Displayed information? | Tracking number and current status only. No timestamps, location, ETA, or history. |
| 7 | Users & authentication? | Anonymous; no login. |
| 8 | Non-functional expectations? | Static hosting, modern evergreen browsers, instant local lookup, basic ARIA accessibility, testable lookup module, English only. |
| 9 | Explicit out-of-scope? | See section 8. |

## 8. Out of scope

All **[PROPOSED]**:

- Creating, updating, or deleting shipments/packages.
- Real carrier integrations or any network calls.
- Status history, timestamps, current location, estimated delivery date, maps.
- Notifications (email/SMS/push).
- Looking up multiple tracking numbers at once.
- User accounts, login, or saved packages.
- Persistence of any kind (localStorage, database).
- Admin or operations screens.
- Localisation / multiple languages.
- Mobile native apps.

## 9. Open questions

None. All gaps were resolved by proposed defaults above, pending user approval.

## 10. Approval

| Item | Value |
|---|---|
| Approval status | **Pending** — awaiting explicit user approval |
| Approved by | — |
| Approval evidence | — |
| Next stage (after approval) | 2 — Architecture (`architecture.md`, Architecture Agent) |
