# Package Delivery Status — Simple Design (concise, demo-friendly)

Covers the approved scope: **tracking number validation (PKG-####)**, **async service contract (Promise)**, **loading/disabled UI**, **aligned error taxonomy**, and **Playwright C# + Gherkin UI tests**. Sample data stays **in-memory**.

---

## 1) Architecture overview

```mermaid
flowchart LR
  U[User] --> UI[Browser UI<br/>src/app.js]
  UI -->|validate (empty / format)| V[Validation helpers]
  UI -->|await getPackageStatus()| S[TrackerService<br/>src/trackerService.js]
  S --> D[(In-memory sample data)]
  S --> UI
  UI --> R[DOM render<br/>result/error/loading]
  T[Playwright .NET UI tests<br/>C# + Gherkin] --> UI
```

---

## 2) High-Level Design (HLD)

### Modules
- **UI Controller (`src/app.js`)**
  - Owns DOM events (Track click / form submit)
  - Runs UI-side validation (empty + regex format)
  - Manages loading state (disable input/button, show “Looking up…”)
  - Calls service asynchronously and renders result/error

- **Service (`src/trackerService.js`)**
  - `getPackageStatus(trackingNumber)` returns a **Promise**
  - Reads from **in-memory** map/object of known packages
  - Returns **non-throwing** result object (success/data or success/error)

- **Validation helpers (can be inline in `app.js` or small helper module)**
  - `normalizeTrackingNumber()`
  - `validateTrackingNumberFormat()`

- **UI Tests (`tests/...` Playwright .NET)**
  - Gherkin scenarios mapped to step definitions
  - Verifies validation messages, async behavior, loading state, DOM updates

### Data flow (happy path)
1. User enters `PKG-1234` → clicks **Track**
2. UI trims input → passes regex `/^PKG-\d{4}$/i`
3. UI sets loading state → calls `await trackerService.getPackageStatus(input)`
4. Service resolves `{ success:true, data:{ trackingNumber, status } }`
5. UI renders status result; clears loading state

### Data flow (validation failure)
- Empty → show “Please enter a tracking number.” → **do not call service**
- Invalid format → show “Tracking number format must be PKG-1234.” → **do not call service**

### Data flow (service error taxonomy)
- Not found → “Package not found. Please check the tracking number.”
- Service unavailable/unexpected → “Service is temporarily unavailable. Please try again.”

---

## 3) Low-Level Design (LLD)

### Shared data shapes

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

### In-memory sample data (no persistence)
```js
// trackerService.js
const SAMPLE_PACKAGES = {
  "PKG-1234": { status: "In Transit" },
  "PKG-0001": { status: "Delivered" },
  // ...
};
```

### `src/trackerService.js`

#### Functions
- `getPackageStatus(trackingNumber: string): Promise<PackageStatusResult>`
  - **Normalize**: `const t = trackingNumber?.trim() ?? ""`
  - **Optional service-side validation** (to satisfy story AC3): if invalid/empty → resolve `{success:false,error:<validation message>}`
  - Lookup in `SAMPLE_PACKAGES` (case-insensitive normalization recommended)
  - If found → resolve success with `{trackingNumber: normalized, status}`
  - If not found → resolve `{success:false,error:"Package not found. Please check the tracking number."}`
  - Wrap in Promise; optionally `setTimeout(..., 0)` (or small delay in test mode) to ensure async behavior.

#### Error handling contract
- **Never throw**; always resolve `PackageStatusResult`
- For unexpected internal issues:
  - `try/catch` and resolve `{success:false,error:"Service is temporarily unavailable. Please try again."}`

### `src/app.js`

#### DOM elements (recommend stable selectors)
- Input: `data-testid="tracking-input"`
- Button: `data-testid="track-button"`
- Error region: `data-testid="error-message"`
- Result region: `data-testid="status-result"`
- Loading indicator: `data-testid="loading-indicator"`

#### Functions
- `normalizeInput(raw: string): string`
  - returns `raw.trim()`

- `isValidFormat(tracking: string): boolean`
  - regex: `/^PKG-\d{4}$/i`

- `renderError(message: string): void`
  - sets error region text; clears result region

- `renderResult({trackingNumber,status}): void`
  - sets result region; clears error region

- `setLoading(isLoading: boolean): void`
  - disables/enables input + button
  - toggles loading indicator visibility/text
  - prevents double-submit

- `clearMessages(): void`
  - clears error/result

- `onTrackSubmit(evt): Promise<void>`
  - `evt.preventDefault()`
  - `clearMessages()`
  - `const tracking = normalizeInput(input.value)`
  - If empty:
    - `renderError("Please enter a tracking number.")`
    - return
  - If invalid format:
    - `renderError("Tracking number format must be PKG-1234.")`
    - return
  - `setLoading(true)`
  - `try { const res = await trackerService.getPackageStatus(tracking); ... } finally { setLoading(false) }`
  - If `res.success` renderResult else renderError(res.error)

#### UI error taxonomy (single source of wording)
- UI validation (pre-service):
  - Empty: **“Please enter a tracking number.”**
  - Invalid format: **“Tracking number format must be PKG-1234.”**
- Service errors (post-service):
  - Not found: **“Package not found. Please check the tracking number.”**
  - Unavailable: **“Service is temporarily unavailable. Please try again.”**

### Tests (Playwright .NET C# + Gherkin)

#### Feature files (examples)
- `Validation.feature`: empty / invalid format blocks lookup (no loading indicator)
- `AsyncLookup.feature`: valid input shows loading disabled state then updates DOM
- `Errors.feature`: not found and service unavailable messaging

#### Step-level assertions (key points)
- After clicking Track with valid input:
  - Immediately: button disabled, input disabled, loading visible
  - Eventually: result OR error visible; loading hidden; controls enabled

---

## 4) Wireframes (text sketches)

### Screen A — Default / idle
```
+--------------------------------------+
| Package Delivery Status              |
|                                      |
| Tracking number: [______________]    |
| (Format: PKG-1234)                   |
| [ Track ]                            |
|                                      |
| Error:  (hidden)                     |
| Result: (hidden)                     |
+--------------------------------------+
```

### Screen B — Empty input error
```
Tracking number: [______________]
[ Track ]

Error: Please enter a tracking number.
Result: (hidden)
```

### Screen C — Invalid format error
```
Tracking number: [ABC-12_______]
[ Track ]

Error: Tracking number format must be PKG-1234.
Result: (hidden)
```

### Screen D — Loading state (during async lookup)
```
Tracking number: [PKG-1234_____] (disabled)
[ Track ] (disabled)

Loading: Looking up…   (visible)
Error: (hidden)
Result: (hidden)
```

### Screen E — Success result
```
Tracking number: [PKG-1234_____]
[ Track ]

Result:
  Tracking: PKG-1234
  Status: In Transit

Error: (hidden)
```

### Screen F — Not found
```
Tracking number: [PKG-9999_____]
[ Track ]

Error: Package not found. Please check the tracking number.
Result: (hidden)
```

### Screen G — Service unavailable
```
Tracking number: [PKG-1234_____]
[ Track ]

Error: Service is temporarily unavailable. Please try again.
Result: (hidden)
```

---

## 5) Jira coverage mapping

| Jira key | Gap / intent | Design section(s) covering it |
|---|---|---|
| **EPMCDMETST-76464** (Epic) | Overall UX resilience + async readiness + actionable errors | Architecture, HLD flows, LLD error taxonomy, loading state, tests |
| **EPMCDMETST-76465** (Story) | Tracking number format validation + guidance; block service calls | HLD validation flows; LLD `onTrackSubmit`, `isValidFormat`, UI messages; Wireframes B/C |
| **EPMCDMETST-76466** (Story) | Service becomes async Promise-based; resolves success/failure; no throws | LLD `TrackerService.getPackageStatus()` contract + result shapes + error handling |
| **EPMCDMETST-76471** (Task) | Implement UI-side regex validation in `src/app.js` | LLD `isValidFormat` + `onTrackSubmit` early returns; wireframes B/C |
| **EPMCDMETST-76474** (Task) | Implement Promise-based `getPackageStatus()` in `src/trackerService.js` | LLD service implementation details (Promise resolve, no-throw) |

---