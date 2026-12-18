# Working on Matlas

Matlas is the standalone repository in `D:\Coding\matlas` in the current Windows workspace. Run Git, build, and test commands from this repository. The other project directories in `D:\Coding` are outside Matlas.

## Start here

- Read [the documentation index](docs/README.md) for user and maintainer guides.
- For UI and state work, read [Architecture](docs/architecture.md) and inspect the relevant components and store actions. For dataset work, read [Catalogue and curation](docs/catalogue.md) and use the schema and builders already in the repository.
- For build, release, or security work, read [Development and release](docs/development-release.md). [Production roadmap](docs/production-roadmap.md) tracks proposed work and its acceptance criteria.

## Entry points

| Task | Files |
| --- | --- |
| App shell, search, filters, profile, featured figures | [src/App.tsx](src/App.tsx), [src/styles.css](src/styles.css) |
| State and navigation | [src/store.ts](src/store.ts), [src/catalog.ts](src/catalog.ts), [src/schema.ts](src/schema.ts) |
| Map, clustering, labels, and geographic links | [src/WorldMap.tsx](src/WorldMap.tsx), [src/places.json](src/places.json), [public/](public/) |
| Timeline interactions and playback | [src/Timeline.tsx](src/Timeline.tsx), [src/store.ts](src/store.ts) |
| Historical data and asset credits | [src/people.ts](src/people.ts), [src/works.ts](src/works.ts), [src/catalog-builders.ts](src/catalog-builders.ts), [src/portraits.ts](src/portraits.ts), [src/spotlights.ts](src/spotlights.ts) |
| Wikidata staging | [scripts/import-wikidata.mjs](scripts/import-wikidata.mjs) |
| Tests, release scanning, and packaging | [scripts/verify.mjs](scripts/verify.mjs), [scripts/check-release.mjs](scripts/check-release.mjs), [scripts/serve.mjs](scripts/serve.mjs), [scripts/package-windows.mjs](scripts/package-windows.mjs), [Dockerfile](Dockerfile) |

## Preserve these contracts

- Keep the timeline viewport, applied date filter, record selection, and playback state distinct. Use the existing store actions for cross-view updates. Keep the D3 programmatic transform guard when changing zoom or pan synchronization.
- Enter signed historical years through `range()`. Internal year `0` means 1 BCE. Coordinates are WGS84 in `[longitude, latitude]` order.
- Use stable record and place IDs, cite primary or reliable secondary sources, and explain approximate dates or places where the sources warrant it. A birth place by itself is insufficient to imply historic work at that location.
- Treat `public/` and `dist/` as distributable. Bundle required UI, map, and image assets locally, keep KaTeX trust disabled, and keep credential values out of source, assets, examples, and logs. Review imported external data before it enters the catalogue.
- Keep keyboard access, reduced motion, and the WebGL fallback in scope when touching the corresponding parts of the UI.

## Verify and hand off

Run `npm test` for changes to application behavior, catalogue data, build or release code. The suite builds the app and exercises the production server with Playwright. Confirm the affected behavior in the map, timeline, and profile. Run `npm run check:history` for release or credential work. For a documentation-only change, verify local links and command names against the repository and run `git diff --check`.

Use focused Git commits when the task calls for commits. Keep `dist/`, `node_modules/`, `.tools/`, and `.artifacts/` untracked. Preserve unrelated work and keep publication or pushes within the scope authorized by the user. Report what passed, what was unverified, and where the resulting files or local app can be opened.
