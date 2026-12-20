# Project history and verified baseline

This history covers local implementation and verification milestones. Use `git log --oneline` for the latest revisions. The implementation and local release were developed in a Windows checkout.

| Commit | Completed work |
| --- | --- |
| `776eb4e` | Initialized the project and assembled the sourced catalogue, date model, place index, and imagery |
| `a5bd741` | Built the synchronized map, time chart, navigation, record details, and local interactive UI |
| `6daa6ab` | Added the production server, Windows packager, Docker definition, verification suite, and optional Wikidata staging command |
| `cd65b37` | Fixed feedback between D3 zoom gestures and shared state. Added direct wheel, drag, and date-brushing regression coverage |
| `cdb6d15` | Redesigned the atlas with named map pins, a featured mathematicians panel, and accessible cluster controls. Added release asset and history checks |
| `71aae83` | Added period-aware playback, map contribution bubbles, profile significance notes, new portraits and credits, and associated tests |
| `61d5f81` | Added timeline playback speed and seeking |
| `26de459` | Added the Compose workflow and hosting port support |

## What ships today

- A synchronized map with offline basemap layers, clustered records, named featured markers, and an optional overlay for related places.
- A zoomable and pannable timeline with BCE and CE dates, date brushes, filters, prioritization of featured people, and playback.
- A searchable curated catalogue with **129 entities**, a gazetteer of **55 places**, and **45 relationships**. Profiles show historical context, relevant mathematical significance, and supporting sources. Selected profiles include locally bundled imagery.
- A portable Windows x64 ZIP, a source-based local launch path, and a Docker recipe. An optional CLI stages Wikidata candidates outside the application.
- A test suite for catalogue integrity, HTTP and release checks, and desktop/mobile Chromium interactions.

## P1 playback controls

The [Playback and learning roadmap item](../ROADMAP.md#p1-features-with-immediate-value) now has local speed and seek controls. Seek creates a paused playback frame from the intersection of the viewport and date filter, and both the timeline and map read that frame. The 0.5×, 1×, and 2× settings change the timer interval and persist across playback runs until Reset view.

For follow-up work, see [the playback architecture](../ARCHITECTURE.md#playback) for the bounds, timer, and shared frame. Curated tours remain open on the [task board](../TASKS.md).

`npm test` passed on Windows with Node 22.24.0 and headless Edge. The [verification suite](../scripts/verify.mjs) covers store transitions, keyboard seeking across BCE and CE, simulated touch seeking at a 390 px viewport, and map and profile synchronization. Physical touch devices, other browser engines, and screen readers remain unverified for this change.

## Container deployment

The existing multistage image accepts a hosting platform's `PORT`. The server and image health command both use `ATLAS_PORT`, then `PORT`, then 4173. The health command was exercised against the production server with an assigned port, an explicit override, and an unreachable port.

Local startup uses [Compose](../compose.yaml) with the same Dockerfile and image health check. `docker compose up --build -d` builds and starts the service. `MATLAS_HOST_PORT` changes the loopback port on the host while the service still listens on 4173 inside the container.

`npm test` passed, and the standalone Compose v2.39.4 CLI resolved both the default 4173 and an overridden 4180 loopback mapping. Compose startup reached the Docker connection step, where the Windows Docker Engine pipe was unavailable. Image build and startup, Docker's health status, and browser behavior against the running image still need verification on a Docker-capable machine. Use the [container smoke procedure](development-release.md#container-and-public-serving) to record that evidence.

## Clean static release verification

On 2026-12-19, `npm run verify:release -- bb685c0829673076e7fe2dcb3484146bbf90cb4c` passed on Windows x64 with Node 22.24.0, npm 10.9.9, and headless Edge. The clean Git export passed `npm ci`, the complete production test suite, the Git history scan (115 blobs), and the registry audit (zero reported advisories at test time). The extracted archive matched all 86 tested build files. An independent SHA-256 check matched the following digest recorded in `release.json`.

```text
832baf707ca1bf750ddf1c1e8d5e46c1a5215f296a786a57ae14834fe255a953
```

The archive and report are under `.artifacts/matlas-release-Ltxtqx/` on the test workspace. A sandboxed run reached the archive round trip and failed at the registry check. The network-enabled repeat completed all gates. This evidence covers the committed baseline and local release verifier. Repeat on the selected release runner and candidate before staging.

## Keyboard navigation and accessibility audit

On 2026-12-19, the working tree over `bb685c0` passed the production browser suite on Node 22.24.0 and headless Edge 159.0.4402.55. The new keyboard coverage reproduced the extra Tab stop in the search popup before the fix. After the fix, the suite verified that Tab advances to the filters, Enter on a search result focuses the profile heading, Tab reaches the sources, and keyboard Close returns to search. Typed BCE dates move focus to the chart. Opening an individual chart record or a crowded group entry focuses the profile heading, and closing a chart-opened profile returns focus to the chart.

A separate Edge run with WebGL disabled at 390 CSS pixels reached a cited profile from search and reached a record from typed dates using the keyboard. The tested profile view at 320 CSS pixels had no document-level horizontal overflow. The map fallback message appeared, and five map toolbar buttons remained in the fallback. The geographic browsing gap and toolbar are recorded in BETA-05.

The suite verified the reduced-motion CSS setting and simulated touch for playback seeking. Screen-reader announcements, visual contrast and focus visibility, browser zoom, physical touch, and other browser engines still need audit evidence.

### Core visual accessibility checks

The production browser regression reproduced the weak search focus treatment on the build at `cef665b`. With BETA-04B applied, `npm test` passed on Windows with Node 22.24.0 and headless Edge 159.0.4402.72. Keyboard checks covered the search outline, the profile title and image credit, the inset chart perimeter, the stroke on a focused timeline entry, and the place row with WebGL disabled. Existing mouse and touch checks passed.

Calculated contrast for the focus color against the chart background was 15.22:1, against the search field surface 15.17:1, and against the highlighted place row 10.69:1. Citation text against the lighter profile panel stop measured 11.36:1. These samples cover specific pairs in the dark theme. [W3C focus visibility guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [W3C non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

The compact-control regression on `4819f25` found pan and zoom buttons narrower than 24 CSS px. After BETA-04C, the 320 CSS px viewport passed with a date filter and playback frame active. All four buttons measured at least 24 by 24 CSS px, tapping zoom changed the visible date range while retaining the filter, and the named Reset view control cleared the branch and date filters. There was no document-level horizontal overflow. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

`npm test -- --cross-browser` passed on Windows with Node 22.24.0, Edge 159.0.4402.72, Firefox 162.0.1, and WebKit 27.2. The compact touch checks used Edge’s simulated touch. Physical touch, screen-reader announcements, browser zoom, and broader contrast sampling remain open.

## P0 browser smoke matrix

On 2026-12-19, `npm test -- --cross-browser` passed on Windows x64 with Node 22.24.0 against the production build of the BETA-05 working tree over `bb685c0`. The built entry bundle was `dist/assets/index-CqyomLTB.js`. Build, type-checking, catalogue, import, static asset, and HTTP checks passed before the browser matrix.

| Target | Interactive map | WebGL-disabled checks | Coverage |
| --- | --- | --- | --- |
| Edge 159.0.4402.55, headless Windows | Passed with software WebGL | Passed with `--disable-webgl` | Full desktop and mobile-width regression, including timeline gestures, playback, and profiles. At 390 CSS px, verified keyboard date-to-Baghdad-to-cited-profile navigation, retained date filter, return focus, simulated taps for approximate and unlocated records, and the empty state. A profile view at 320 CSS px showed no document-level overflow. |
| Playwright Firefox 162.0.1, headless Windows | Markers rendered by default | Passed with canvas WebGL contexts disabled | Keyboard search for a long record name, source link visibility, timeline zoom, and place-to-profile navigation at 320 CSS px. Firefox crashed opening a blank tab inside the workspace sandbox and passed outside it. |
| Playwright WebKit 27.2, headless Windows | Markers rendered by default | Passed with canvas WebGL contexts disabled | Keyboard search for a long record name, source link visibility, timeline zoom, and place-to-profile navigation at 320 CSS px. |

The fallback rendered without a residual map canvas or map toolbar. Its keyboard path preserved the applied date filter and reached source links. Catalogue checks also exercised a dated location at its inclusive start, cumulative mode, and playback bounds.

Complete BETA-06 on Safari and a physical touch device. Include browser zoom and long source labels on those targets. For BETA-04, exercise screen-reader announcements and measure contrast and focus visibility. The [release runbook](development-release.md#verification) explains how to rerun the desktop engines.

## P0 editorial review sample

On 2026-12-19, the working tree over `bb685c0` was reviewed against the following source records. This sample covers a multi-place event, a disputed biographical claim, one authorship relationship, and media used in profiles.

| Record or asset | Finding and disposition |
| --- | --- |
| `dubois-charts` | Retain Atlanta as the preparation site and Paris as the 1900 exhibition site. The profile now surfaces the separate Atlanta citation when that place is selected. [Library of Congress account](https://blogs.loc.gov/picturethis/2020/04/african-americans-at-the-turn-of-the-20th-century-a-graphic-visualization/) · [Archive catalogue entry](https://www.loc.gov/item/2005679642/) |
| `al-khwarizmi` and `al-jabr` | Keep the approximate lifespan, uncertainty around birthplace, and the authorship link from the treatise to Al-Khwarizmi. Baghdad represents documented work under Abbasid patronage. Compare the authority sources before importing any specific birthplace or treating the map interval as exact dates of residence. [MacTutor biography](https://mathshistory.st-andrews.ac.uk/Biographies/Al-Khwarizmi/) · [Wikipedia revision](https://en.wikipedia.org/w/index.php?title=Al-Khwarizmi&oldid=1391654110) · [Wikidata revision](https://www.wikidata.org/w/index.php?title=Q9038&oldid=2523039756) |
| `al-jabr.jpg` | The alt text identifies a later manuscript associated with the work. The Commons file record identifies the Bodleian manuscript and documents the public-domain reproduction assessment and its jurisdiction caveat. [Manuscript file record](https://commons.wikimedia.org/wiki/File:Bodleian_MS._Huntington_214_roll332_frame36.jpg) |
| `mirzakhani.jpg` | The profile identifies the event, credits Florian Caullery, and links CC BY-SA 3.0. The source identifies the image as a cropped video still. Carry those credits forward into the map-image pilot. [Portrait file record](https://commons.wikimedia.org/wiki/File:Maryam_Mirzakhani_(cropped).jpg) |
| `ramanujan.webp` | Commons lists the retouch and a U.S. public-domain basis. Confirm the basis for reuse in the planned release territories, or replace or withdraw this image before release sign-off. [Retouched portrait file record](https://commons.wikimedia.org/wiki/File:Srinivasa_Ramanujan_Cleanup.jpg) |

Use the [corrections procedure](catalogue.md#editorial-review-and-corrections) to resolve open findings. The release owner still needs to name the reviewer and publish an intake channel. The rest of the catalogue, image rights, and the correction or withdrawal path still need sign-off before public beta.

`npm test -- --cross-browser` passed on Windows with Node 22.24.0, Edge 159.0.4402.55, Firefox 162.0.1, and WebKit 27.2. The Edge regression verified that Atlanta’s claim-specific citation appears after selecting Atlanta and disappears on returning to Paris. The catalogue suite checked all stored date and place sources and packaged record images and portraits. The engine smoke checks covered search, timeline zoom, and profiles with and without WebGL.

## Source publication review

On 2026-12-20, local `main` advanced to `2ee93a9` after the production browser checks passed in Edge, Firefox, and WebKit. Clean release verification of that exact commit passed on Windows with Node 22.24.0, installed 75 packages from the lockfile, reported zero npm advisories, and verified the extracted static archive against all 86 tested files. The archive digest was `5465ac56deb46180e0c22fd8f8cf7e85bf20436166391065d202195a1bf2d6c5`.

The local source review checked the publishable working tree and the refs reachable at `2ee93a9`. The built-in rules and Gitleaks 8.30.1 reported no supported credential matches. Git author metadata includes an email address whose publication requires a maintainer decision. No address or scan payload is recorded here. The repository has no top-level license. See the [source publication review procedure](development-release.md#source-publication-review).

## Evidence and limits

For commit `71aae83`, the production build, desktop and mobile browser suite, and extracted ZIP smoke test passed on Windows using Edge for browser coverage. The extracted ZIP exercised playback, contribution bubbles, and a credited portrait. The same milestone’s history scan reported no supported credential indicators in 78 reachable blobs. Those results describe the tested revision and machine. A previous dependency audit reported zero known advisories at the time it ran.

The Wikidata importer was tested with a fixture and requires a maintainer contact for live execution. See [the production roadmap](../ROADMAP.md) for public-release criteria.

## Further context

- [Current user behavior](user-guide.md)
- [Code and state boundaries](../ARCHITECTURE.md)
- [Technical decisions](../DECISIONS.md)
- [Catalogue maintenance](catalogue.md)
- [Release and test instructions](development-release.md)
