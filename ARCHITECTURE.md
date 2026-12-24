# Architecture

The [continuous collector](scripts/collect.mjs) reads world batches and keeps separate search cursors
and per-person files in ignored `.artifacts/collection/`. Each search batch precedes its cursor update.
Each person file doubles as its completion marker. Same-directory temporary writes and rename keep
partial files out of restart scans. An interrupted request can repeat. This protects process interruption
without guaranteeing durability after power loss. See [operation](docs/catalogue.md#continuous-collection).

## Runtime shape

The [Atlas download](scripts/download.mjs) takes the collector lock before building a separate local site and starting the loopback server. Its live build requests completed downloads from the server at runtime. The [bulk download](scripts/bulk-mathematicians.mjs) stages MacTutor indexes under ignored `.artifacts/mactutor/`, compares catalogue citations through Vite and emits a JSON summary. Editorial review precedes catalogue inclusion.

Matlas is a Vite-built React application using strict TypeScript and CSS. Zustand holds shared navigation state, MapLibre GL renders the map, D3 handles timeline scale and zoom, and KaTeX renders curated notation. The browser builds its search index, map points, and timeline entries from bundled historical data. The Node 22 HTTP server serves the build and exposes `/healthz`. The app uses in-memory state and has no database or authenticated service. An optional CLI performs Wikidata imports outside the application.

```mermaid
flowchart LR
    C["Curated catalogue"] --> A["Entity, place, and relationship index"]
    A --> M["MapLibre world map"]
    A --> T["D3 + SVG timeline"]
    A --> P["Search, featured list, and profile"]
    S["Zustand atlas state"] <--> M
    S <--> T
    S <--> P
    W["Wikidata command"] --> R["Candidate file for curator review"]
```

[main.tsx](src/main.tsx) creates the React root and imports the UI, MapLibre, and KaTeX styles. [App.tsx](src/App.tsx) composes the search, toolbar, featured list, map, profile, and timeline. [styles.css](src/styles.css) owns the palette, responsive grid, focus styles, and reduced-motion behavior.

## State contracts

[store.ts](src/store.ts) owns the state shared between components.

| State | Meaning |
| --- | --- |
| `filters` | Exact branch, kind, and discipline matches. Mathematics is the current discipline |
| `domain` | Visible timeline interval in astronomical years. Pan and zoom change this viewport |
| `selection` | Optional date filter with inclusive endpoints |
| `mode` | `period` tests overlap with the date filter. `cumulative` applies its endpoint from the beginning of the supported extent |
| `selectedId`, `selectedDate`, `selectedPlace` | Open record and its selected date and location |
| `mapRequest` | Incremented for navigation that calls for a camera move or resets the camera |
| `baseLayer`, `connections` | Map appearance and related-place lines |
| `playback` | Temporary `{start, end, year, playing}` frame and controls |
| `playbackSpeed` | Timer multiplier (0.5×, 1×, or 2×). Reset view restores 1× |

State lives in memory. Initially Al-Khwarizmi is selected in the store. The globe keeps the profile closed until activation. **Reset view** clears selection, playback, and filters and returns the camera and date viewport to their defaults. Closing a profile leaves the current navigation context in place. Significance-bubble visibility is local to the map component.

### Navigation and selection

- **From the map.** The action carries the entity and place IDs. It opens the profile and can shift the timeline if the record falls outside the visible domain. The camera stays where the user is exploring.
- **From the chart.** The action includes the selected date assertion index. The store chooses a suitable place, and the map camera moves there when the record has a location.
- **From search, the featured list, or a connection.** The store selects the target, adjusts the date viewport for context, and requests map focus. Incompatible branch, kind, discipline, or date filters can be reset so the target can be revealed.
- **From a date or period filter.** Date selection, display mode, and category filters are evaluated with the catalogue selector functions. Changing the chart viewport alone leaves the applied filter intact. Selecting an era changes both. The period selector, date presets and era bands call the same Zustand action to stop playback, apply the period and fit the chart. All periods resets the date filter and viewport.

Keyboard search keeps focus in the combobox while the active result changes. Applying typed dates moves focus to the chart, and opening a crowded timeline group moves focus to its first entry. Keyboard selection from search or the timeline focuses the profile heading after React renders the result. Closing the profile by keyboard returns to search or the chart. These focus transitions are local to the React views.

Pointer search brings the selected heading into view after rendering on the stacked layout, using an immediate scroll and preserving the pointer activation focus behavior.

For record selection the preferred place is the explicitly chosen place, then a dated place overlapping the selected date assertion, then the first listed place. The selected date cursor is the midpoint of the selected assertion. A dated work location can enter the map later than a person’s lifespan appears on the timeline.

The profile combines general citations, date evidence, the selected place assertion’s historical source, and its coordinate source. Identical URLs appear once, with the first citation title retained.

## Map rendering

[WorldMap.tsx](src/WorldMap.tsx) creates one MapLibre instance, observes its container for size changes, and cleans up the observer, animation frame, and map when unmounted. It uses local GeoJSON for land, borders, water, grid, relationships, and markers, with local raster relief layers.

The map and the places list share the catalogue visibility selector. A dated place uses its own interval. Other places use the entity’s date assertions. Birth-only assertions are omitted as map markers and from place groups. Records without a mappable association use their own dates to enter the list’s **No mapped location** group. A mapped record whose locations fall outside the current dates remains available in search and can appear on the timeline.

If MapLibre fails to initialize, React replaces the map panel with [PlacesFallback](src/PlacesFallback.tsx) and hides the profile’s map-connections toggle. The list groups records by stable place ID and uses native disclosures. Applying category or date filters or seeking playback updates its results. Picking a row selects its associated place through the store, preserves the applied filters, and focuses the profile heading. Keyboard Close returns to the row when it is still visible.

App keeps the active globe surface (tools, Places, timeline, profile or none) separate from store selection. Explore reuses Toolbar and the Places list with the current playback interval. The folded time control and expanded timeline share playback bounds and actions. Details uses local disclosure state on the globe. A different record opens in summary form. WorldMap rings a visible selected site while the profile is open. Choosing Flat map restores the flat workspace with full records. Both projections share the mounted map and timeline. The folded chart remains mounted for playback and its resize observer measures the expanded plot. The globe projects visible anchors and groups filtered record and place pairs within 36 CSS pixels of a group origin. Each 34 px circular control opens a single record or lists the group. Native point layers are hidden in globe mode. The flat map retains its rendered-feature label placement.

Ordinary features use a clustered source. Featured figures use a separate source so they remain visible at broader scales. React projects names, cluster buttons, bubbles, and a selected callout to screen coordinates. Labels try available sides and can fall back to a name when the wider contribution bubble would collide. Map scenes update on map movement and source events, with projection work grouped by animation frame. Keep keyboard activation for cluster buttons and the named-marker controls when changing the overlays.

Related-place lines illustrate catalogue relationships to visible associated locations. The map uses the same filtered records for the line destinations and place markers. Both endpoint profiles list the relationship citation. Both projections use the shorter longitude span. Connections that cross the antimeridian split into two GeoJSON lines with matching seam latitudes. The lines indicate associations between places without modeling historical itineraries.

In People mode WorldMap hides ordinary layers and groups visible person anchors within 46 CSS pixels of a group origin. Each group deduplicates by entity ID. One person can have locations in multiple areas. A single-person marker shows a bundled portrait or initials. Larger groups show a count with a size and halo that increase with density. Playback compares successive sets of mapped person IDs and retains same-frame arrivals across projection and data updates. Up to four non-overlapping avatar-and-name bubbles can appear with the timeline open. The nearby list labels all arrivals in the chosen group, including those whose bubbles were omitted, and explains how area counts work. Reduced motion keeps the bubbles static.

## Timeline rendering

[Timeline.tsx](src/Timeline.tsx) uses a D3 linear scale and an SVG chart. Lifespans become intervals, while other date assertions use their midpoint as a visual marker. Date filters still evaluate the full intervals. The layout packs entries into lanes, prioritizes the selected and featured records, and groups crowded entries for expansion. Tick spacing changes with the viewport width and year span. Brushing and typed date entry converge on the same store date-filter action.

D3 stores a transform on the chart element. User events derive the next view from that transform. React can apply the store’s viewport back to D3 after a control, resizing, or navigation change. The equality check and synchronization guard keep the latter operation from reentering the store as another gesture. Earlier direct-wheel testing caught a feedback loop in this path. Preserve the guard and test gestures themselves when changing this area. For label layout changes, match the SVG hit target to the full visible label bounds, including left-aligned entries.

### Playback

`playbackBounds()` intersects the visible viewport with an applicable date filter and requires at least two playable integer years. Period mode applies both bounds. Cumulative mode caps the endpoint. Continuous playback advances an active run every 750 ms at 1× while the document is visible. Changing speed restarts the timer at the new interval and keeps the current year. The step size is derived from the playable span and targets at most 32 advances. The last update clamps to the endpoint and leaves the completed frame visible.

The native range input uses those same bounds. `seekPlayback()` rounds and clamps the requested astronomical year and sets a paused frame, including before the first run. The slider announces its value in BCE/CE via `formatYear()`. Both seeking and timed advance update the same frame used by the chart and map. Keep this control outside the chart's D3 gesture surface.

In Century mode, the slider uses calendar century indices. The store converts each frame to its clipped final year and frameStart() supplies its lower bound. At normal speed the timer advances every 1.8 seconds. The chart, folded dates, globe and Places fallback share these bounds.

The map adds an extra interval check from the frame start through the current year. Existing filters still apply. The chart moves a playhead and dims entries ahead of it. Explicitly choosing a record or changing the viewport or date filters ends the run. Opening a map cluster pauses it. Pause and Stop preserve the user’s underlying date selection.

## Catalogue and delivery boundaries

The [source workflow](docs/catalogue.md#automated-source-index) generates a separate offline search index. App.tsx opens matching catalogue IDs through normal navigation and shows other source metadata in a native dialog. Raw claims and cursors stay outside the build.

The build validates completed per-person files and emits a collection preview asset. The
loopback server can refresh that asset from the live cache. Search combines the preview with
the checked-in snapshot by Wikidata ID and adds source-only identities. Preview fields include
names, collection timestamps and short excerpts with revision IDs. Only the loopback
preview adds Commons file links. The app requests a thumbnail by Wikidata ID and article
revision from `/collection-images/` under the same loopback checks. The server validates
the image and returns only JPEG or PNG bytes. Full articles, unreviewed images
and raw cache files stay outside the distributable build.

Eligible downloads enter the catalogue through the Zustand publication action. The action
joins verified article identities with compatible lifespan evidence and updates search and
timeline consumers. Source-backed profile IDs derive from the Wikidata ID. Reviewed entities
keep their existing IDs and take precedence. An automatic profile carries no inferred map
location, and editorial import tools continue comparing against reviewed entities.

- [catalog.ts](src/catalog.ts) assembles records, places, relationships, and search terms. [schema.ts](src/schema.ts) owns historical year conversion and shared types. The [curation guide](docs/catalogue.md) owns field and source conventions. [import-wikidata.mjs](scripts/import-wikidata.mjs) loads the catalogue read-only for comparison, fetches Wikimedia evidence and writes review candidates under ignored `.artifacts/`. The staging path accepts QIDs across disciplines and preserves source field-of-work claims for review.
- [vite.config.ts](vite.config.ts) disables environment file loading and client environment injection. [serve.mjs](scripts/serve.mjs) serves files from `dist/`, with security headers, cache policy, and a health route. The Windows packaging script and the [Dockerfile](Dockerfile) package the same build and server. [compose.yaml](compose.yaml) configures local container startup.
- [verify.mjs](scripts/verify.mjs) checks the catalogue, import mapping with a fixture, release scanner, production server, and Chromium browser journeys. The [runbook](docs/development-release.md) covers runtime and artifact checks. See [DECISIONS.md](DECISIONS.md) for rationale and [TECH_DEBT.md](TECH_DEBT.md) for verification limits.
- [verify-release.mjs](scripts/verify-release.mjs) runs the existing checks on an isolated Git export, audits the locked dependencies, and verifies a static archive against the tested build. The resulting evidence identifies the tested commit and archive by SHA-256.
