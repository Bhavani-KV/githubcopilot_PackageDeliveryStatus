Title: Package Delivery Status Tracker - Architecture Overview
Space: set when publishing

# Architecture overview

Source: `docs/phase1-design.md` section 1, plus the build and deploy scripts in the repo.

The application is a static vanilla JavaScript site. A UI controller validates the input, calls an in-memory tracker service through a Promise, and renders the result, error or loading state in the DOM. There is no backend. Sample data is kept in memory.

## Diagram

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

## Parts

| Part | Location | Role |
|---|---|---|
| Page | `src/index.html`, `src/styles.css` | Form, loading indicator, error and result regions |
| UI controller | `src/app.js` | Events, validation, loading state, rendering |
| Service | `src/trackerService.js` | Promise-based lookup against in-memory data. Works in the browser (`window.TrackerService`) and in Node (CommonJS export) |
| Unit tests | `tests/trackerService.test.js` | Node built-in test runner |
| UI tests | `tests-ui/` | Playwright for .NET (C#, NUnit) with Gherkin scenarios, run against `src/index.html` |
| Build | `build.ps1` | Runs unit tests, builds `dist/`, zips to `artifacts/` |
| Local deployment | `deploy.ps1`, `scripts/serve.js` | Expands the newest ZIP into `deploy/site/` and serves it on `http://localhost:8080` |

## Build and deploy flow

1. `build.ps1` runs the unit tests. If any fail, no ZIP is created.
2. It copies `src/` to `dist/` and checks that exactly four files are present.
3. It writes `artifacts/package-delivery-status-<short-hash>.zip` and `artifacts/BUILD-INFO.txt`.
4. `deploy.ps1` expands the newest ZIP into `deploy/site/` and starts `scripts/serve.js`.
5. `deploy.ps1 -SmokeTest` runs HTTP checks against the served site and stops the server.

Details are on the build and deployment page.
