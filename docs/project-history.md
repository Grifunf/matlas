# Project history and verified baseline

This history covers the local Git implementation through the playback and portraits release. Use `git log --oneline` for the latest changes. The implementation and local release were developed in the Windows workspace under `D:\Coding\matlas`.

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

## Decisions that shape the current system

| Decision | Consequence |
| --- | --- |
| Bundle a reviewed catalogue and required assets | Exploration works offline and publishing a revised catalogue currently requires a new build |
| Model dates and places as assertions | Lifespans, dated work locations, uncertain dates, and representative coordinates remain distinguishable |
| Use an editorial featured list | Key people can stand out by name, contribution, and significance while other records remain accessible through search, filters, clusters, and chart groups |
| Keep the chart viewport, date filter, and playback distinct | The user can explore an interval, apply constraints, and start or stop playback without conflating those actions |
| Stage imported candidates in a local artifact | A curator reviews external claims and provenance before altering the published catalogue |
| Verify the packaged Windows app in addition to the source build | Local delivery is checked against the actual ZIP and its bundled runtime |

## Evidence and limits

For commit `71aae83`, the production build, desktop and mobile browser suite, and extracted ZIP smoke test passed on Windows using Edge for browser coverage. The extracted ZIP exercised playback, contribution bubbles, and a credited portrait. The same milestone’s history scan reported no supported credential indicators in 78 reachable blobs. Those results describe the tested revision and machine. A previous dependency audit reported zero known advisories at the time it ran.

The Docker recipe awaits a container smoke run. The Wikidata importer was tested with a fixture and requires a maintainer contact for live execution. Accessibility, field performance, public hosting, release provenance, operational monitoring, and rollback are separate from the verified localhost workflow. See [the production roadmap](production-roadmap.md) for proposed public-release criteria.

## Further context

- [Current user behavior](user-guide.md)
- [Code and state boundaries](architecture.md)
- [Catalogue maintenance](catalogue.md)
- [Release and test instructions](development-release.md)
