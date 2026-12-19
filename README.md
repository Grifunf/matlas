# Matlas

Matlas is a local interactive atlas of the history of mathematics. A world map and a zoomable timeline share record selection, filters, and dates. The first catalogue contains 129 records and 45 sourced relationships, from early Mesopotamian numerals to contemporary mathematics.

## Documentation

The [source documentation](docs/README.md) includes the user guide, architecture, catalogue workflow, release runbook, and project history. See the [production roadmap](docs/production-roadmap.md) for a prioritized list of launch requirements and product features. [AGENTS.md](AGENTS.md) gives coding agents and maintainers a repository handoff.

## Open on localhost

### Windows portable ZIP

Extract `Matlas-windows-x64.zip` and double-click `Start-Matlas.cmd`. Open [http://127.0.0.1:4173](http://127.0.0.1:4173) in a browser with WebGL enabled. Close the command window to stop the server. The package includes its own Node.js runtime and all map assets.

### From source

Install Node.js 22 LTS, then run these commands from the Matlas directory.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). For development, run `npm run dev` and open [http://127.0.0.1:5173](http://127.0.0.1:5173). Set `ATLAS_PORT` to choose a different production port. The production server binds to loopback by default and includes a `/healthz` endpoint.

### Docker Compose

Start Docker, then run this from the Matlas directory.

```sh
docker compose up --build -d
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Run `docker compose down` to stop it. The [deployment runbook](docs/development-release.md#container-and-public-serving) covers alternate ports, logs, health checks, and container hosting.

## Explore the atlas

- Start with **Featured figures** for an editorial selection of mathematicians and their contributions. Their named map pins and brighter timeline entries make them easy to follow across views.
- Choose **Play** to watch the map reveal records from the start of the visible timeline through the current year. Era or date selections bound playback. **Pause** holds the current year, **Replay** starts a finished run again, and **Stop** returns to the manual view.
- The map’s **Significance bubbles** control toggles short contribution labels. Open a featured record for a longer **Why it matters** note and an image credit where a portrait is available.
- Drag or scroll over the map to pan or zoom. Select a marker to open its record and highlight its timeline entry. Click a cluster to zoom or show a list of colocated records.
- Drag the timeline to pan and scroll to zoom. The controls also support incremental pan and zoom. At year scale, tick spacing follows the visible range. The eras provide broad navigation bands and open that period when clicked.
- Choose **Select dates** and click a year or drag an interval. You can also enter dates directly. Use a minus sign for BCE years. **In period** uses interval overlap. **Up to date** includes developments through the selected endpoint.
- Search names, alternative names, cities, and branches. Press **Ctrl K** or **⌘ K** to focus search. In the timeline, use arrow keys to pan and plus or minus to zoom. Tab to a record and use Enter to open it.
- Switch map layers or turn on **Related places** to draw geographic links for the selected record when its related records are visible. A record with multiple localities lists each place with its role or historical context.

## Architecture and data schema

Vite builds the React and TypeScript interface. MapLibre renders local Natural Earth assets and clusters dated points. D3 handles timeline scales and zoom gestures. Zustand stores independent timeline viewport and filter intervals, the display mode, entity and place selection, and map layers. KaTeX renders notation from the curated catalogue. The production server serves the build with a content security policy and allows local assets only. The source catalogue can be indexed in a database as the number of records grows.

| Record | Main fields |
| --- | --- |
| `Entity` | Stable ID, name and aliases, kind, disciplines, branches, dates, places, context, significance, attribution, notation, imagery, sources |
| `DateAssertion` | Inclusive start and end, role, precision, source, note |
| `PlaceAssertion` | Place ID, role, precision, optional active range, source, note |
| `Place` | Display name, WGS84 longitude and latitude, coordinate source |
| `Relationship` | Directed source and target IDs, predicate, supporting citation, optional note |
| `Citation` | Title, URL, optional evidence note |

Dates use astronomical numbering internally. Year 0 represents 1 BCE. The `range()` builder accepts historical signed years and `formatDate()` handles display. Place roles distinguish birth, work, publication, event, and region. Unknown locations can be omitted. For an approximate site, use a representative place and record the reason in the place assertion. Dated locations are filtered by their active ranges. Geographic links illustrate documented relationships and use the present-day positions associated with the records.

## Extend the catalogue

1. Add people in [src/people.ts](src/people.ts) and works, events, discoveries, and institutions in [src/works.ts](src/works.ts). Use [src/catalog.ts](src/catalog.ts) for entries requiring multiple dates or locations and for graph relationships.
2. Add verified coordinates and an associated source in [src/places.json](src/places.json). Use `[longitude, latitude]` and explain approximate locations. Record biographical places according to their actual historical role.
3. Attach reputable sources for dates, locations, and connections. Preserve conflicting interpretations in the assertion or relationship note and label uncertain dates with the appropriate precision.
4. Run `npm test` and check new records through search, selection, and filters.

### Optional Wikidata refresh

The import command reads structured, CC0 Wikidata records for a list of item IDs and writes candidates with claim ranks, qualifiers, references, and Wikidata revision IDs to `.artifacts/wikidata-candidates.json`. It can run once or every time a curator wants to review new upstream changes. It uses Wikimedia’s Action API and respects its contact and retry guidance.

```powershell
$env:MATLAS_WIKIMEDIA_CONTACT = '<your project contact URL or email>'
npm run import:wikidata -- Q9038 Q8747
```

Review imported claims against their references before adding them to the published catalogue. Dates and coordinates retain their original Wikidata precision. Birthplaces and work locations remain separate fields. For historical places, resolve the date-specific location and compare it with the atlas’s geographic sources. The app serves its curated catalogue and local assets offline.

[Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) · [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) · [Wikimedia User-Agent policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy)

## Verify

```sh
npm test
npm audit --audit-level=low
npm run check:history
```

The suite checks catalogue references, BCE and CE dates, date filtering, import staging, HTTP restrictions, and desktop and mobile interactions in Chromium. It uses installed Microsoft Edge on Windows when Playwright Chromium is unavailable. On other platforms install Chromium with `npx playwright install chromium`. Set `ATLAS_BROWSER_CHANNEL` to select an installed Playwright-supported channel. Desktop and mobile screenshots are saved to `.artifacts/`.

The build checks public and generated assets for sensitive filenames and common credential signatures. Environment-file loading and client environment injection are disabled in Vite. The history check reports the file and rule for a match without logging the credential. The Windows packager rechecks the generated assets before building the ZIP.

## Coverage and roadmap

Dates and sites for some early material are approximate. Records with uncertain locations can be explored on the timeline and through search. The default geographic view and optional modern borders use present-day Natural Earth geography. Eras are global navigation aids with approximate boundaries. The seed collection represents each requested historical tradition and is weighted toward Europe and the Mediterranean. WebGL is required to draw the map. The timeline and search are available when WebGL is unavailable.

Future work includes adding historical cartographic layers, broadening regional coverage, expanding citation detail, and using curated refreshes to support more institutions and publications. The discipline registry and entity model can be extended to physics, astronomy, computer science, chemistry, biology, philosophy, and engineering. Additional graph work can build on directional relationships and support influence chains, concept dependencies, and paths between records.

## Sources and assets

- Historical records include individual links to MacTutor, primary publications, university sources, and archival collections in the record panel. [MacTutor History of Mathematics](https://mathshistory.st-andrews.ac.uk/)
- The vector basemap and shaded relief are public-domain Natural Earth data. Matlas reprojects and tints the relief. [Natural Earth](https://www.naturalearthdata.com/) · [Shaded relief dataset](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/)
- Gazetteer coordinates are derived from GeoNames, with individual entries linked from the relevant records. [GeoNames and attribution](https://www.geonames.org/about.html)
- The Al-Khwarizmi manuscript image is a public-domain reproduction of Bodleian Libraries MS. Huntington 214. [Wikimedia Commons source](https://commons.wikimedia.org/wiki/File:Bodleian_MS._Huntington_214_roll332_frame36.jpg)
- The public-domain Newton and Noether portraits are resized local copies. [Godfrey Kneller’s Newton portrait](https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg) · [Emmy Noether photograph](https://commons.wikimedia.org/wiki/File:Noether.jpg)
- Euclid’s image is a later depiction from Raphael’s fresco. The Euler and Lovelace portraits are resized public-domain reproductions. [Euclid](https://commons.wikimedia.org/wiki/File:Euclid.jpg) · [Leonhard Euler](https://commons.wikimedia.org/wiki/File:Leonhard_Euler_by_Handmann.png) · [Ada Lovelace](https://commons.wikimedia.org/wiki/File:Ada_Lovelace_Chalon_portrait.jpg)
- Maryam Mirzakhani’s image is Florian Caullery’s cropped 2014 video still, distributed under CC BY-SA 3.0. [Source image](https://commons.wikimedia.org/wiki/File:Maryam_Mirzakhani_(cropped).jpg) · [License](https://creativecommons.org/licenses/by-sa/3.0/)
- Srinivasa Ramanujan’s portrait is a resized copy of the retouched Oberwolfach Photo Collection image. [Source image](https://commons.wikimedia.org/wiki/File:Srinivasa_Ramanujan_Cleanup.jpg)
- DM Sans and Instrument Serif are distributed under their SIL Open Font Licenses in [public/](public/).

