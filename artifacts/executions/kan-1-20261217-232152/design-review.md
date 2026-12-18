# Design Review — Package Delivery Tracker

- **Execution:** `kan-1-20261217-232152`
- **Reviewed artifacts:** This execution's `architecture.md` and `requirements.md`
- **Review status:** Completed and approved; all three approved recommendations incorporated
- **Architecture changes:** UMD-style dual-environment module, pinned architecture sample records with synchronized hint, and explicit live-region/state semantics

## Summary

The static, client-side design remains appropriately small for the approved scope. The user approved the three recommendations below on 2026-12-18T10:26:42+05:30, and they are now reflected in `architecture.md`. No unresolved design decision or critical architectural blocker remains. Browser, accessibility, and cross-environment checks remain validation items for implementation/verification.

## Findings

| ID | Severity | Finding and traceability | Recommendation |
|---|---|---|---|
| DR-1 | Medium | **Direct-file browser and Node.js compatibility needed a concrete choice.** Different module loading approaches can fail under `file://` or require a build/runtime. Traces: NFR-1, NFR-5, AC-9. | **Incorporated:** architecture now specifies a UMD-style lookup module exposed as a browser global from a classic script and exported through CommonJS for Node.js, without a build or server runtime. Validate both environments. |
| DR-2 | Medium | **Sample mappings and hint consistency needed clarification.** Requirements set status coverage and acceptance examples but do not define every sample assignment; AC-3 relies on `PKG-1003` being known. Traces: FR-5, FR-10, AC-2, AC-3, AC-7. | **Incorporated:** architecture pins `PKG-1001` → `Order Received`, `PKG-1002` → `In Transit`, `PKG-1003` → `Out for Delivery`, and `PKG-1004` → `Delivered`, and requires the hint to stay synchronized with lookup data. Explicitly identified as architecture sample-data selection, not a new product requirement. |
| DR-3 | Low | **Announcement semantics and stale state needed precision.** Traces: NFR-4, AC-8. | **Incorporated:** results use polite `role="status"` announcements; errors use assertive `role="alert"` announcements. Each submission clears/hides stale opposite content, exposes only the current outcome, and does not move focus. Validate with assistive technology. |
| DR-4 | Low | **Browser compatibility and latency are validation criteria, not unresolved design decisions.** Traces: NFR-2, NFR-3. | **Validation remains:** check current Chrome, Edge, and Firefox and confirm the local lookup meets the responsiveness target; no added infrastructure is recommended. |

## Requirement traceability

| Requirements | Architecture coverage |
|---|---|
| FR-1, FR-2 | Labelled input and Track action; form submission handles button and Enter. |
| FR-3, FR-4, FR-5 | Lookup returns tracking number/status from fixed local data; four permitted statuses and architecture sample mappings are pinned in the architecture. |
| FR-6, FR-7, FR-8 | Lookup module trims and upper-cases input; returns empty-input, match, or not-found outcomes. Architecture refers to specified messages; retain their exact wording from requirements. |
| FR-9 | Controller replaces previous output so only one result or error is shown. |
| FR-10, FR-11 | Sample-number hint is included; no authentication or persistence is designed. |
| NFR-1, NFR-2, NFR-3 | Static HTML/CSS/JavaScript, the specified direct-file-compatible module approach, and local lookup support the intent; file/Node compatibility, browser, and latency checks remain to be verified. |
| NFR-4 | Visible label and keyboard operation are included; polite result and assertive error semantics, stale-content handling, and no focus movement are specified. Assistive-technology behavior remains to be verified. |
| NFR-5, AC-9 | Lookup is separated from DOM code; the UMD-style browser global/CommonJS export is specified. Validate both loading contexts. |
| NFR-6 | English-only scope is consistent with the design. |

## Questions and decisions

### Decisions recorded

- On 2026-12-18T10:26:42+05:30, the user explicitly approved all three recommendations and directed that they be incorporated into this execution's `architecture.md`.
- DR-1 decision: retain a dual-environment UMD-style lookup module (classic-script browser global plus CommonJS export), supporting direct `file://` use and Node.js tests without a build/runtime.
- DR-2 decision: pin the four sample records/statuses listed above and keep the sample hint synchronized with lookup data. This is architecture sample-data selection, not an added product requirement.
- DR-3 decision: result announcements are polite status; errors are assertive alerts; clear/hide stale opposite content on every submission and do not move focus.
- The design remains static, local, and without backend, external network calls, or persistence.

### Unresolved decisions

None. The user has made the requested decisions; remaining work is validation, not a pending design choice.

## Action items

- **Changed in `architecture.md` with user approval:** Added the UMD-style browser-global/CommonJS module choice; pinned all four sample mappings and synchronized hint requirement, explicitly as architecture sample-data selection; specified polite result and assertive error semantics, stale opposite-content clearing/hiding, and no focus movement.
- **Validation remaining for implementation/verification:** Confirm module operation both from `file://` and in Node.js, sample/hint consistency and exact statuses, screen-reader announcements and no-focus behavior, keyboard operation, supported browsers, and responsiveness.
- **Deliberately deferred:** Implementation details and execution of the validation checks. No unresolved design decisions remain.
- **Not started:** Implementation Planning or any later stage, per instruction.

## Readiness

The design review is completed and approved, and its three approved recommendations are incorporated. The architecture-stage status was not changed; the orchestrator will record updated-artifact approval evidence. Implementation Planning has not started.
