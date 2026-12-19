# Project history and verified baseline

This history covers local implementation and verification milestones. Use `git log --oneline` for the latest revisions. The implementation and local release were developed in the Windows workspace under `D:\Coding\matlas`.

| Commit | Completed work |
| --- | --- |
| `776eb4e` | Initialized the project and assembled the sourced catalogue, date model, place index, and imagery |
| `a5bd741` | Built the synchronized map, time chart, navigation, record details, and local interactive UI |
| `6daa6ab` | Added the production server, Windows packager, Docker definition, verification suite, and optional Wikidata staging command |
| `cd65b37` | Fixed feedback between D3 zoom gestures and shared state. Added direct wheel, drag, and date-brushing regression coverage |
| `cdb6d15` | Redesigned the atlas with named map pins, a featured mathematicians panel, and accessible cluster controls. Added release asset and history checks |
| `71aae83` | Added period-aware playback, map contribution bubbles, profile significance notes, new portraits and credits, and associated tests |

## What ships today

- A synchronized map with offline basemap layers, clustered records, named featured markers, and an optional overlay for related places.
- A zoomable and pannable timeline with BCE and CE dates, date brushes, filters, prioritization of featured people, and playback.
- A searchable curated catalogue with **129 entities**, a gazetteer of **55 places**, and **45 relationships**. Profiles show historical context, relevant mathematical significance, and supporting sources. Selected profiles include locally bundled imagery.
- A portable Windows x64 ZIP, a source-based local launch path, and a Docker recipe. An optional CLI stages Wikidata candidates outside the application.
- A test suite for catalogue integrity, HTTP and release checks, and desktop/mobile Chromium interactions.

## P1 playback controls

The [Playback and learning roadmap item](production-roadmap.md#p1-features-with-immediate-value) now has local speed and seek controls. Seek creates a paused playback frame from the intersection of the viewport and date filter, and both the timeline and map read that frame. The 0.5×, 1×, and 2× settings change the timer interval and persist across playback runs until Reset view.

For follow-up work, keep manual date and category filters in their existing store fields. [The playback architecture](architecture.md#playback) describes the bounds, timer, and shared frame. Curated tours remain open. A tour implementation still needs cited stops, links to records, and a defined filter restoration path.

`npm test` passed on Windows with Node 22.24.0 and headless Edge. The [verification suite](../scripts/verify.mjs) covers store transitions, keyboard seeking across BCE and CE, simulated touch seeking at a 390 px viewport, and map and profile synchronization. Physical touch devices, other browser engines, and screen readers remain unverified for this change.

## Decisions that shape the current system

| Decision | Consequence |
| --- | --- |
| Bundle a reviewed catalogue and required assets | Exploration works offline and publishing a revised catalogue currently requires a new build |
| Model dates and places as assertions | Lifespans, dated work locations, uncertain dates, and representative coordinates remain distinguishable |
| Use an editorial featured list | Key people can stand out by name, contribution, and significance while other records remain accessible through search, filters, clusters, and chart groups |
| Keep the chart viewport, date filter, and playback distinct | The user can explore an interval, apply constraints, and start or stop playback without conflating those actions |
| Stage imported candidates in a local artifact | A curator reviews external claims and provenance before altering the published catalogue |
| Verify the packaged Windows app in addition to the source build | Local delivery is checked against the actual ZIP and its bundled runtime |

## Container deployment

The existing multistage image accepts a hosting platform's `PORT`. The server and image health command both use `ATLAS_PORT`, then `PORT`, then 4173. The health command was exercised against the production server with an assigned port, an explicit override, and an unreachable port.

Local startup uses [Compose](../compose.yaml) with the same Dockerfile and image health check. `docker compose up --build -d` builds and starts the service. `MATLAS_HOST_PORT` changes the loopback port on the host while the service still listens on 4173 inside the container.

`npm test` passed, and the standalone Compose v2.39.4 CLI resolved both the default 4173 and an overridden 4180 loopback mapping. Compose startup reached the Docker connection step, where the Windows Docker Engine pipe was unavailable. Image build and startup, Docker's health status, and browser behavior against the running image still need verification on a Docker-capable machine. Use the [container smoke procedure](development-release.md#container-and-public-serving) to record that evidence.

## Evidence and limits

For commit `71aae83`, the production build, desktop and mobile browser suite, and extracted ZIP smoke test passed on Windows using Edge for browser coverage. The extracted ZIP exercised playback, contribution bubbles, and a credited portrait. The same milestone’s history scan reported no supported credential indicators in 78 reachable blobs. Those results describe the tested revision and machine. A previous dependency audit reported zero known advisories at the time it ran.

The Wikidata importer was tested with a fixture and requires a maintainer contact for live execution. Accessibility, field performance, public hosting, release provenance, operational monitoring, and rollback are separate from the verified localhost workflow. See [the production roadmap](production-roadmap.md) for proposed public-release criteria.

## Further context

- [Current user behavior](user-guide.md)
- [Code and state boundaries](architecture.md)
- [Catalogue maintenance](catalogue.md)
- [Release and test instructions](development-release.md)
