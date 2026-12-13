Title: Package Delivery Status Tracker - Test Report
Space: set when publishing

# Test report

Sources: `artifacts/BUILD-INFO.txt`, `tests/trackerService.test.js`, `reports/ui-test-report.md`, `reports/ui-tests.trx`.

## Summary

| Suite | Total | Passed | Failed | Skipped |
|---|--:|--:|--:|--:|
| Unit tests (Node test runner) | 18 | 18 | 0 | 0 |
| UI tests (Playwright for .NET, NUnit) | 11 | 11 | 0 | 0 |

## Unit tests

Command: `node --test "tests/**/*.test.js"`

Result: Total=18, Passed=18, Failed=0, Skipped=0. This is the count `build.ps1` recorded in `artifacts/BUILD-INFO.txt` (build of 2026-12-13, commit `a41363c`).

The 18 tests in `tests/trackerService.test.js` are grouped as follows.

| Group | Tests |
|---|--:|
| Successful lookups (AC-01 and AC-02): PKG-1001 to PKG-1004, lowercase and padded input | 5 |
| Error handling (AC-03 and AC-04): unknown number, UNKNOWN-999 format message, empty string, whitespace only, non-string input | 5 |
| Tracking number format rule: well-formed numbers, lowercase and padded input, wrong formats, empty-input message | 4 |
| Async contract: returns a Promise, same result shape, resolves (does not reject) for bad input | 3 |
| Sample keys helper: lists all 4 sample tracking keys | 1 |

## UI tests

Playwright for .NET (C#, NUnit) tests for the Gherkin scenarios in `tests-ui/Features/package-delivery-status.feature`, run against `src/index.html` through a `file://` URL.

Run on 2026-12-12 from 23:34:55 to 23:35:02 (+05:30), about 6 seconds in total. Result: 11 total, 11 passed, 0 failed, 0 skipped.

| # | Gherkin scenario | NUnit test | Result | Duration |
|--:|---|---|---|---:|
| 1 | PKG-1001 shows Order Received | `PKG_1001_Shows_OrderReceived` | Passed | 0.56 s |
| 2 | PKG-1002 shows In Transit | `PKG_1002_Shows_InTransit` | Passed | 0.59 s |
| 3 | PKG-1003 shows Out for Delivery | `PKG_1003_Shows_OutForDelivery` | Passed | 0.71 s |
| 4 | PKG-1004 shows Delivered | `PKG_1004_Shows_Delivered` | Passed | 0.67 s |
| 5 | Lowercase and padded input is accepted | `Lowercase_And_Padded_Input_Is_Accepted` | Passed | 0.55 s |
| 6 | Empty input shows required message | `Empty_Input_Shows_Required_Message` | Passed | 0.25 s |
| 7 | Wrong format UNKNOWN-999 shows format message | `WrongFormat_UNKNOWN_999_Shows_Format_Message` | Passed | 0.37 s |
| 8 | Wrong format PKG-12 shows format message | `WrongFormat_PKG_12_Shows_Format_Message` | Passed | 0.35 s |
| 9 | Well-formed unknown number shows not found message | `Unknown_WellFormed_PKG_9999_Shows_NotFound` | Passed | 0.67 s |
| 10 | Loading state disables controls and shows Looking up... | `Loading_State_Shows_LookingUp_And_Disables_Controls` | Passed | 0.58 s |
| 11 | Two quick submits cause only one lookup | `Double_Submit_Only_One_Lookup_Runs` | Passed | 1.19 s |

### What scenarios 10 and 11 check

These cover what the unit tests cannot reach, because they depend on the page and the browser.
- **Loading state (10):** while a lookup runs, the loading message is visible and the input and Track button are disabled. Afterwards the message is hidden and the controls are enabled again.
- **Double submit (11):** the test wraps `TrackerService.getPackageStatus` before the page scripts run and counts calls. It fills `PKG-1003`, calls `requestSubmit()` on the form twice in the same task, waits for the result, and asserts that the service was called exactly once. `requestSubmit()` is used because a normal click cannot reach the Track button once it is disabled, so this exercises the in-progress guard in the submit handler itself.

### Environment

| Item | Value |
|---|---|
| OS | Windows 11 Enterprise 10.0.26300 |
| .NET SDK | 8.0.204 (target `net8.0`) |
| Test framework | NUnit 3 with `Microsoft.Playwright.NUnit` 1.66.0 (Playwright for .NET) |
| Browser | Installed Google Chrome 158.0.8127.108, headless, selected with `Channel = chrome` |
| Application under test | `src/index.html` at commit `f5ca1e3` (PR #3), unchanged |

### Browser configuration

Playwright for .NET 1.66.0 expects its own Chromium build (`chromium_headless_shell-1259`), which is not installed on the test machine (builds 1228 and 1234 are). To avoid a download, `tests-ui/playwright.runsettings` selects the installed Chrome, and the project points at that file, so a plain `dotnet test` uses it.

### How to rerun

```
dotnet test tests-ui --logger "trx;LogFileName=ui-tests.trx" --results-directory reports
```

Chrome must be installed. The unit tests run separately with `node --test "tests/**/*.test.js"`.

### Limits

- The tests run on Chrome only.
- The double-submit test passes with the guard in place. It has not been run against a version of the app without the guard to prove that it would fail, because the application code was not to be changed.
- The application code, `src/` and `tests/`, was not modified.

## Related review finding

The code review (finding 5) notes that the unit tests do not assert the default 300 ms mock latency or that `setMockLatency` changes the timing.
