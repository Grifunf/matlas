# Development and release runbook

## Setup and checkout

The verified environment is Windows PowerShell at `D:\Coding\matlas` with portable Node 22.24.0 and npm 10.9.9. Run these lines from the repository root in one shell. Repeat the PATH line for each agent shell call.

```powershell
$env:Path = "$PWD\.tools\node-v22.24.0-win-x64;$env:Path"
Get-Command node.exe,npm.cmd
node.exe --version
npm.cmd --version
npm.cmd run --silent download -- --help
```

Replace the last line with `npm.cmd test` or the desired job. If the portable directory is absent, use a Windows installation of Node 22 with npm on PATH. For WSL use a separate Linux checkout with Linux Node 22, npm and its own `npm ci` installation. Sharing platform-specific `node_modules` across Windows and WSL can break the build.

Run commands from the Matlas repository root. Node.js 22 LTS, npm, Git, and a Playwright-compatible browser cover the development and test workflow. A WebGL-capable browser is needed for the map. The Windows ZIP builder uses `tar.exe`, a Windows x64 Node executable, and its accompanying `LICENSE` file.

```sh
npm ci
npm run dev
```

Open [the dev server](http://127.0.0.1:5173). Keep the lockfile with dependency changes and use `npm ci` in a fresh checkout. The previous Windows packaging workflow used a portable Node runtime in the ignored `.tools/` directory. That folder is specific to the current workspace. If PowerShell blocks the npm script shim, use `npm.cmd` from the same Node installation.

### Workspace layout

Keep source in `src/`, distributed assets in `public/`, runnable project commands in `scripts/`, and durable evidence in `docs/`. `dist/` and `node_modules/` are generated workspace directories.

Portable runtimes, browser caches and local asset-generation inputs live under ignored `.tools/`. Keep retained Node download archives together in `.tools/downloads/`. Preserve local script inputs at the paths those scripts expect.

Verification and packaging commands write to ignored `.artifacts/`. Keep current screenshots, recorded journeys and packages at their documented paths. Move ad hoc logs to `.artifacts/logs/` and inactive local package extracts worth preserving to `.artifacts/archive/`. Before deleting an extracted package or runtime, verify it is inactive and reproducible from its retained archive or the documented build.

#### Local cleanup evidence

On the workspace based on `649f777`, a per-file comparison against retained ZIP contents found two identical extracts. The superseded `.tools/node-v22.16.0-win-x64/` and inactive `.artifacts/live-playback/` extract were removed, totaling 190,713,343 bytes of file content. The recovery ZIPs are `.tools/downloads/node.zip` and `.artifacts/Matlas-windows-x64.zip`. The two nonidentical historical extracts, `installed-matlas` and `live-matlas`, moved to `.artifacts/archive/`. Twenty diagnostics moved to `.artifacts/logs/` and two Node ZIPs moved to `.tools/downloads/`. The current Node 22.24.0 installation, browser cache, build evidence and asset-generation inputs remain available. `npm test` passed using the retained Node runtime, including desktop, phone-width, and WebGL-disabled production browser checks. The log is `.artifacts/logs/workspace-cleanup-test.log`.

### Command reference

| Command | Result |
| --- | --- |
| `npm run dev` | Vite development server, configured for `127.0.0.1:5173` |
| `npm run build` | Scan `public/`, TypeScript type-check, bundle production files, then scan `dist/` |
| `npm start` | Run the Matlas production HTTP server using an existing `dist/` |
| `npm run preview` | Preview an existing build through Vite. Use `npm start` to check the packaged server’s HTTP behavior |
| `npm test` | Rebuild, then run catalogue, import, release-check, HTTP, and browser validation |
| `npm run verify` | Run the same validation against the existing build |
| `npm run verify:release -- [revision]` | Verify a clean export of a committed revision and write a static archive with release evidence |
| `npm run check:history` | Scan blobs and commit messages reachable from the local Git refs for common credential indicators |
| `npm run package:windows` | Rebuild, scan the release assets, and create the portable ZIP |
| `npm run import:wikidata -- --help` | Show the optional import command and its contact requirement |
| `npm run --silent download -- mathematicians` | [Stage MacTutor data](catalogue.md#on-demand-worldwide-biography-download) with a JSON summary |

### Runtime variables

| Variable | Read by | Behavior |
| --- | --- | --- |
| `ATLAS_HOST` | Production server | Defaults to `127.0.0.1`. The container uses `0.0.0.0` internally |
| `ATLAS_PORT` | Production server and container health check | Explicit Matlas port override |
| `PORT` | Production server and container health check | Hosting platform port. Used when `ATLAS_PORT` is unset. Defaults to `4173` if both are unset |
| `ATLAS_BROWSER_CHANNEL` | Browser verification | Optional installed Playwright-supported channel such as `msedge` |
| `MATLAS_WIKIMEDIA_CONTACT` | Wikidata staging CLI | Maintainer email or project URL sent as part of the relevant Wikimedia User-Agent |

Vite disables environment-file loading and user-defined client environment injection. Keep maintainer contact configuration in the CLI execution environment. Treat anything under `public/` or bundled into `dist/` as distributable.

## Verification

Run the built-in regression suite with `npm test`. On Windows it can fall back to installed Microsoft Edge when Playwright Chromium is unavailable. On other platforms use `npx playwright install chromium` as part of setup. The tests request a Chromium software-rendering path to improve WebGL coverage under headless execution.

[scripts/verify.mjs](../scripts/verify.mjs) checks:

- Unique IDs, general and assertion sources, coordinate bounds, relationship references, bundled record images and portraits, date conversion and boundary behavior, and the playback store.
- The Wikidata request and provenance transformation using a fixture.
- HTTP health, asset content types, expected headers, private-path rejection, and allowed request methods.
- Desktop and mobile exploration, including search, clusters, relationship navigation, notation, map layers, filters, keyboard cluster activation, reduced motion, timeline zoom and pan gestures, date brushing, featured portraits, playback, and significance bubbles.
- Keyboard search and date navigation, including visible focus in search, the timeline, profiles and place browsing, reaching source links, and opening crowded timeline entries.
- Place browsing with WebGL disabled, including dated locations, approximate regions, unlocated records, and keyboard and simulated touch activation.
- At 320 CSS px, timeline target dimensions, reflow with playback and date controls, and simulated zoom and Reset view taps.
- Browser console failures and unexpected external requests during exploration.
- A temporary Git fixture that verifies commit-message credential detection and redacted diagnostics.

The suite saves desktop and mobile screenshots in `.artifacts/` and attempts to capture a failure screenshot. The most useful manual checks after a UI change are the map and timeline at full width and phone width, keyboard navigation, the selected profile, date filters, and a direct wheel/drag gesture. For data changes, check the exact new or edited record in the UI and trace its sources. For a documentation-only change, check internal links, file names, commands, and Git whitespace.

To add the Firefox and WebKit smoke checks to an existing production build, install the Playwright engines and pass the additional flag.

```sh
npx playwright install firefox webkit
npm run verify -- --cross-browser
```

The additional checks cover keyboard search, source links, timeline zoom, and place-to-profile navigation at a narrow viewport with WebGL disabled. The run reports whether each engine rendered the map in its default headless configuration. Record physical touch, browser zoom, and Safari results on the actual targets in the [P0 smoke matrix](project-history.md#p0-browser-smoke-matrix).

```sh
npm run check:history
npm audit --audit-level=low
```

The audit reaches the configured npm registry by default. The release scanner is a local pattern check for selected credential formats and sensitive paths. Its output gives the rule and file without the matched value. A clean scan establishes that its supported indicators found no matches in the scanned scope. Use the [public beta gates](../ROADMAP.md#p0-public-beta) for the broader review.

## Source publication review

Review the exact branch and any other refs intended for publication. Check the file list for local credentials, caches, build output, and review artifacts. Run the built-in history scan. When Gitleaks is available, use it for an independent scan with redacted output. [Gitleaks documentation](https://github.com/gitleaks/gitleaks#commands)

```sh
git status --short --branch
git ls-files
npm run check:history
gitleaks git --log-opts="--all" --redact=100 .
```

Separately review commit author and committer names and emails, tag messages, and any project-specific contact details. If an address should stay private, choose the public commit identity before uploading history. Changing Git’s configured email only affects future commits. If historical credentials are found, rotate or revoke them before arranging any history cleanup. Keep review outputs under ignored `.artifacts/` and record results without copying sensitive values. [GitHub commit email guidance](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)

Confirm the repository license choice and review bundled asset terms before offering reuse. Source publication and the hosted beta have separate release gates.

## Clean release verification

Use Node 22, Git, and a `tar` command with gzip support (`tar.exe` on Windows). The runner needs a supported browser and access to the configured npm registry. On Linux, provision Playwright Chromium and its system libraries before running the check. On Windows, the browser suite can use installed Edge.

```sh
npm run verify:release -- HEAD
```

Pass a commit or tag to verify that candidate. The command exports tracked files from the resolved commit to an isolated build directory. It installs the lockfile with `npm ci`, builds and exercises the production server with `npm test`, scans local Git history including the candidate, and runs an audit of runtime and development dependencies. The source checkout can have local edits because builds use the Git export.

The static archive contains the contents of `dist/`, with `index.html` at its root. The command extracts it and compares every file path and SHA-256 with the tested build. A successful run saves `matlas-static.tar.gz` and `release.json` in the printed `.artifacts/matlas-release-*` directory. The report records the full revision, runtime, platform, successful checks, and archive digest. Retain the command output and report for the candidate. A registry error or advisory makes the command fail. Browser screenshots from the test run are collected under `verification/` when available.

Use this command on a release runner after the runner is selected. Verify headers, cache behavior, and rollback on the chosen staging target. Use the channel-specific smoke procedure below for any Windows ZIP or Compose image included in a release.

## Windows portable package

On Windows x64, run `npm run package:windows`. The build stages an application directory with `dist/`, the server, the README, a Node binary and its license, and `Start-Matlas.cmd`. The generated file is `.artifacts/Matlas-windows-x64.zip`. Only the application files staged by [package-windows.mjs](../scripts/package-windows.mjs) are packaged. Documentation pages with relative links are available from the source checkout.

Verify a candidate ZIP by extracting it to a new directory, running the packaged launcher, checking `/healthz`, and opening the application in a browser. Test a credited portrait, play and stop the timeline, and check that the map loads from packaged assets. A fresh extraction keeps obsolete hashed assets out of the verified installation.

```powershell
(Invoke-WebRequest -UseBasicParsing http://127.0.0.1:4173/healthz).Content
Get-FileHash -Algorithm SHA256 .artifacts/Matlas-windows-x64.zip
```

The expected health body is `ok`. Record a checksum with any release artifact intended for sharing. Keep generated files in the ignored artifacts directory. Stop the foreground launcher by closing its window. When switching an already running local package, identify the prior Matlas process before stopping it.

## Container and public serving

Use Docker with the Compose plugin. Run the following from the repository root to build and start Matlas in the background. Rerun the same command after source changes.

```sh
docker compose up --build -d
docker compose logs -f matlas
```

Open [the running atlas](http://127.0.0.1:4173). Use `docker compose down` to stop the service. [The Compose file](../compose.yaml) publishes the app to loopback. If port 4173 is occupied, set `MATLAS_HOST_PORT` to a free port and use that port in the browser. In PowerShell, for example:

```powershell
$env:MATLAS_HOST_PORT = '4180'
docker compose up --build -d
```

The [Dockerfile](../Dockerfile) builds on Node 22 Alpine and copies the static build and production server into an unprivileged runtime. The image includes the catalogue, map, fonts, and portraits and needs no database or volume. Use a container host that builds the repository's Dockerfile or accepts a built image. Route traffic to port 4173 or the host's assigned `PORT`, set the HTTP health probe to `/healthz`, and terminate HTTPS at the hosting platform or reverse proxy. Tag each release with its Git revision and keep the previous image available for rollback. A static HTTPS host can also serve the built `dist/` directory.

On a Docker-capable machine, smoke-test the default Compose configuration with port 4173 available and `MATLAS_HOST_PORT` unset.

```sh
docker compose config --quiet
docker compose up --build --wait --wait-timeout 60
curl -fsS http://127.0.0.1:4173/healthz
curl -fsSI http://127.0.0.1:4173/land.geojson
docker compose ps matlas
```

Expect the health body `ok`, an HTTP 200 response for the map asset, and container status `healthy`. Use `curl.exe` in Windows PowerShell. Open the atlas, check the map, timeline, and a profile, then run `docker compose down`. See [Project history](project-history.md#container-deployment) for the latest verification.

The server accepts `GET` and `HEAD`, serves known file types from `dist/`, supplies CSP and selected other security headers, and marks hashed assets under `/assets/` as immutable. The main HTML and unhashed assets use cache revalidation. The MapLibre worker uses a blob URL permitted by the CSP. Delivery of a public site should preserve equivalent header and caching behavior with the chosen CDN or origin.

## Troubleshooting

| Symptom | Check or recovery |
| --- | --- |
| npm or Node is missing | Confirm Node 22 and npm are on PATH. On the existing Windows checkout, the ignored workspace runtime may be present |
| `npm start` reports a missing build | Run `npm run build` from the repository root or extract the entire portable ZIP |
| Port 4173 is in use | Check whether Matlas is already running. For Compose set `MATLAS_HOST_PORT`. For a source run set `ATLAS_PORT` |
| The atlas shows Places and records in the map panel | Use the place list, or check browser WebGL and GPU settings if you need the interactive map |
| Browser executable missing in tests | Install Playwright Chromium or select an installed supported channel via `ATLAS_BROWSER_CHANNEL` |
| Browser opens but a local image returns 404 | Check the registry’s case-sensitive file path, the built output, and the extracted ZIP |
| Play is disabled | Use a viewport that overlaps the selected period across multiple integer years, or clear a single-year filter |
| Build rejects an asset | Inspect the reported path and rule. Remove the asset from the public tree or review whether the scanner’s allowlist needs a narrowly scoped change |
| Git rejects workspace ownership under a managed Windows account | Check the repository’s owner. For an expected, verified checkout, scope any safe-directory override to that repository and invocation |
| Wikidata request fails or asks for a retry | Check the ID and project contact, then respect the service’s retry response. A live import can be run separately from local verification |

Record any new failure mode with its verified cause and recovery when the implementation changes.
