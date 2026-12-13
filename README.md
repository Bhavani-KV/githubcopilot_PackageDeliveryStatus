# Package Delivery Status (PR #3)

A small static web app. The user enters a tracking number in the format `PKG-1234` and sees the delivery status of the package. The data is an in-memory mock, so there is no backend.

The repo also holds unit tests (Node built-in test runner), Playwright for .NET UI tests (C#, NUnit), a PowerShell build that produces a deployable ZIP, and a local deployment script with smoke checks.

## What the app does

- Trims the input and checks it against `/^PKG-\d{4}$/i` (case-insensitive) before any lookup.
- Shows "Please enter a tracking number." for empty input and "Tracking number format must be PKG-1234." for a wrong format. Neither calls the service.
- Calls `TrackerService.getPackageStatus()`, which returns a Promise that always resolves (it never rejects) after a mock latency of 300 ms.
- While a lookup runs, the input and the Track button are disabled and "Looking up…" is shown. A second submit during a lookup is ignored.
- Known sample numbers: `PKG-1001` (Order Received), `PKG-1002` (In Transit), `PKG-1003` (Out for Delivery), `PKG-1004` (Delivered).
- A well-formed unknown number shows "Package not found. Please check the tracking number."

## Project layout

```
src/                 static site: index.html, app.js, trackerService.js, styles.css
tests/               unit tests: trackerService.test.js
tests-ui/            Playwright for .NET UI tests
  Features/package-delivery-status.feature   Gherkin scenarios
  PackageDeliveryStatusTests.cs              NUnit tests
  PackageDeliveryStatus.UiTests.csproj
  playwright.runsettings                     selects the installed Chrome
scripts/serve.js     local static server (Node built-in modules only)
build.ps1            build script
deploy.ps1           local deployment script
reports/             ui-test-report.md, ui-tests.trx
docs/                design and plan documents; docs/confluence/ holds the Confluence-ready pages
```

Generated and git-ignored: `dist/`, `artifacts/`, `deploy/`, `bin/`, `obj/`, `TestResults/`.

## Run the app

Open `src/index.html` in a browser. Enter `PKG-1001` and click **Track**. You should see "Looking up…" briefly, then **Order Received**.

## Run the unit tests

```bash
node --test "tests/**/*.test.js"
```

The quotes matter: the directory form fails on Node 24. The last recorded run was 18 tests, 18 passed (`artifacts/BUILD-INFO.txt`).

## Run the Playwright C# UI tests

Needs the .NET 8 SDK and Google Chrome installed. `tests-ui/playwright.runsettings` selects the installed Chrome, so no Playwright browser download is needed.

```bash
dotnet test tests-ui --logger "trx;LogFileName=ui-tests.trx" --results-directory reports
```

Results are written to `reports/ui-tests.trx`. The written summary is `reports/ui-test-report.md` (11 of 11 passed).

## Build

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The script runs the unit tests and stops if any fail. It then recreates `dist/` from `src/`, and zips it to `artifacts/package-delivery-status-<short-hash>.zip`. It also writes `artifacts/BUILD-INFO.txt` with the commit, branch, date, unit test counts, zip name, size and SHA256.

The ZIP holds exactly four files at its root: `index.html`, `app.js`, `trackerService.js`, `styles.css`. The build fails if any is missing or if there are extra files.

## Deploy locally

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
```

This expands the newest `artifacts/*.zip` into `deploy/site/` and serves it at `http://localhost:8080` through `scripts/serve.js`. Use `-Port <n>` to change the port. Run the build first, otherwise the script reports that no zip was found.

To check the deployment manually, open `http://localhost:8080`, track `PKG-1001` and expect **Order Received**.

Smoke test mode starts the server in the background, runs the checks and stops the server. It exits 0 on success and 1 on failure.

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -SmokeTest
```

The checks are: `GET /` returns 200, the page title is `Package Delivery Status Tracker`, and `GET /trackerService.js` and `GET /app.js` return 200.

### Stop the local deployment

Press **Ctrl+C** in the PowerShell window that is running `deploy.ps1`. `deploy/site/` is generated and can be deleted.

## Jira and pull request

| Key | Type | Subject |
|---|---|---|
| EPMCDMETST-76464 | Epic | Improve Package Delivery Status experience, resilience and integration readiness |
| EPMCDMETST-76465 | Story | Tracking number format validation with user-friendly guidance |
| EPMCDMETST-76466 | Story | Asynchronous tracking service contract |
| EPMCDMETST-76471 | Task | UI-side format validation before lookup |
| EPMCDMETST-76474 | Task | Promise-based `getPackageStatus()` in `TrackerService` |

Pull request: PR #3. The code review verdict is "Approve with comments" (see `docs/confluence/05-code-review-summary.md`).
