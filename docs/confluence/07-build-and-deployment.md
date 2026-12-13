Title: Package Delivery Status Tracker - Build and Deployment
Space: set when publishing

# Build and deployment

Sources: `build.ps1`, `deploy.ps1`, `scripts/serve.js`, `artifacts/BUILD-INFO.txt`, and the build and deployment outputs of the earlier phase 3 steps.

## Build script

Run from the repo root (Windows PowerShell 5.1, Node available):

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

Steps performed by `build.ps1`:

1. Run `node --test "tests/**/*.test.js"`. If Node exits non-zero, the build fails and no ZIP is created. The counts (total, passed, failed, skipped) are parsed from the output.
2. Delete and recreate `dist/`, then copy `src/` into it.
3. Check that `dist/` holds exactly `index.html`, `app.js`, `trackerService.js` and `styles.css`. A missing or extra file fails the build.
4. Read the short git hash (`git rev-parse --short HEAD`) and the branch name. If git fails, the build fails.
5. Create `artifacts/` if needed and zip the contents of `dist/` to `artifacts/package-delivery-status-<hash>.zip`, with the files at the ZIP root.
6. Compute the ZIP size and SHA256 and write `artifacts/BUILD-INFO.txt`.

`dist/` and `artifacts/` are generated and git-ignored. `build.ps1` is committed.

## Artifact

From `artifacts/BUILD-INFO.txt`:

| Field | Value |
|---|---|
| Commit | `a41363c` |
| Branch | `feature/pds-phase3` |
| Date | 2026-12-13T11:26:02+05:30 |
| Unit tests | Total=18, Passed=18, Failed=0, Skipped=0 |
| Zip | `package-delivery-status-a41363c.zip` |
| Zip size (bytes) | 5198 |
| Zip SHA256 | `F57EEDE7666A3BB83D8C91BB05CF66BB4940D655D04F818A612EE4A03CFC9590` |

ZIP contents, at the root: `index.html`, `app.js`, `trackerService.js`, `styles.css`.

## Local deployment

`deploy.ps1` and `scripts/serve.js`:

- `scripts/serve.js` is a small static file server that uses only Node built-in modules. It serves files only from the folder given as its first argument, returns 404 for anything that resolves outside that folder or does not exist, serves `index.html` for `/`, and maps html, js and css content types. It listens on `127.0.0.1`, port 8080 by default.
- `deploy.ps1` takes the newest `artifacts/*.zip`, recreates `deploy/site/`, expands the ZIP into it, and serves it at `http://localhost:8080`. The port can be changed with `-Port`. If no ZIP exists, it asks you to run the build first.

Start (foreground):

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
```

Manual check: open `http://localhost:8080`, enter `PKG-1001` and click Track. Expect "Looking up..." briefly, then **Order Received**.

Stop: press **Ctrl+C** in the PowerShell window running `deploy.ps1`.

Rollback (local procedure from the deployment specification):

1. Stop the server with Ctrl+C.
2. Delete the current deployment: `Remove-Item -Recurse -Force .\deploy\site`.
3. Identify the earlier ZIP in `artifacts\` (by timestamp or the hash in the file name) and make it the newest, then rerun `deploy.ps1`.

## Smoke test

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -SmokeTest
```

The script starts the server in the background, waits up to 10 seconds for `GET /` to answer 200, runs the checks below, stops the server, and exits 0 on success or 1 on failure.

| # | Check |
|--:|---|
| 1 | `GET /` returns 200 |
| 2 | The page title is `Package Delivery Status Tracker` |
| 3 | `GET /trackerService.js` returns 200 |
| 4 | `GET /app.js` returns 200 |

### Recorded result

From the deployment step output: the smoke tests passed and the local deployment was verified at `http://localhost:8080` (commit `c4e5289`). The deployed application was also checked by hand with `PKG-1001`, which showed the expected **Order Received** status, and a screenshot was captured as deployment evidence.

The ZIP that was deployed, `package-delivery-status-a41363c.zip`, was built at commit `a41363c`. The later commits `7ca7c89` (build script) and `c4e5289` (deployment script) did not change `src/`.
