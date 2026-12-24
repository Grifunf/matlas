# Matlas

Matlas is a local interactive atlas of the history of mathematics. A world map and a zoomable timeline share record selection, filters, and dates. The catalogue contains 299 records and 59 sourced relationships, from early Mesopotamian numerals to contemporary mathematics.

## Documentation

The [documentation index](docs/README.md) links the user guide, architecture, catalogue workflow, release runbook, and project history. See the [roadmap](ROADMAP.md) for milestone priorities and [task board](TASKS.md) for work in progress. [AGENTS.md](AGENTS.md) defines the development workflow.

## Open on localhost

### Windows portable ZIP

Extract `Matlas-windows-x64.zip` and double-click `Start-Matlas.cmd`. Open [http://127.0.0.1:4173](http://127.0.0.1:4173) in a browser with WebGL enabled. Close the command window to stop the server. The package includes its own Node.js runtime and all map assets.

### From source

Use Node.js 22 LTS from the Matlas directory. Windows agents with the portable runtime should [set PATH for each PowerShell call](docs/development-release.md#setup-and-checkout) and use `npm.cmd`. For a fresh checkout run the following commands.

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

- Turn the globe and select a marker, or open the dates to reveal the timeline. **Explore** opens the full flat workspace. The orbit icon returns to the globe.
- In Explore, start with **Featured figures** for an editorial selection of mathematicians and their contributions. Their named map pins and brighter timeline entries make them easy to follow across views.
- Choose **Play** to watch the map reveal records from the start of the visible timeline through the current year. Era or date selections bound playback. **Pause** holds the current year, **Replay** starts a finished run again, and **Stop** returns to the manual view.
- The map’s **Significance bubbles** control toggles short contribution labels. Open a featured record for a longer **Why it matters** note and an image credit where a portrait is available.
- Drag or scroll over the map to pan or zoom. Select a marker to open its record and highlight its timeline entry. Click a cluster to zoom or show a list of colocated records.
- Drag the timeline to pan and scroll to zoom. The controls also support incremental pan and zoom. At year scale, tick spacing follows the visible range. The eras provide broad navigation bands and open that period when clicked.
- Choose **Select dates** and click a year or drag an interval. You can also enter dates directly. Use a minus sign for BCE years. **In period** uses interval overlap. **Up to date** includes developments through the selected endpoint.
- Search names, alternative names, cities, and branches. Press **Ctrl K** or **⌘ K** to focus search. In the timeline, use arrow keys to pan and plus or minus to zoom. Tab to a record and use Enter to open it.
- Switch map layers or turn on **Related places** to draw geographic links for the selected record when its related records are visible. A record with multiple localities lists each place with its role or historical context.

## Architecture and data schema

Read [Architecture](ARCHITECTURE.md) for runtime boundaries and state flow, and [Catalogue and curation](docs/catalogue.md#record-anatomy) for the evidence model.

## Extend the catalogue

1. Add people in [src/people.ts](src/people.ts) and works, events, discoveries, and institutions in [src/works.ts](src/works.ts). Use [src/catalog.ts](src/catalog.ts) for entries requiring multiple dates or locations and for graph relationships.
2. Add verified coordinates and an associated source in [src/places.json](src/places.json). Use `[longitude, latitude]` and explain approximate locations. Record biographical places according to their actual historical role.
3. Attach reputable sources for dates, locations, and connections. Preserve conflicting interpretations in the assertion or relationship note and label uncertain dates with the appropriate precision.
4. Run `npm test` and check new records through search, selection, and filters.

### Download mathematician data

#### Continuous download

Run these commands from the Matlas checkout with Node 22. In WSL, use a separate Linux
checkout with Linux Node and npm. Run the install command once for a fresh checkout.

| Action | WSL | Windows PowerShell |
| --- | --- | --- |
| Install dependencies | `npm ci` | `npm.cmd ci` |
| Download and open the Atlas | `npm run download -- atlas` | `npm.cmd run download -- atlas` |
| Download and open the Atlas with live progress | `npm run download -- atlas --verbose` | `npm.cmd run download -- atlas --verbose` |
| Start with per-person progress | `npm run --silent collect -- --verbose` | `npm.cmd run --silent collect -- --verbose` |
| Start with totals and errors | `npm run --silent collect` | `npm.cmd run --silent collect` |
| Check saved totals from another terminal | `npm run --silent collect -- --status` | `npm.cmd run --silent collect -- --status` |
| Build the app with current downloads | `npm run build` | `npm.cmd run build` |
| Serve the app and pick up new downloads locally | `npm start` | `npm.cmd start` |
| Save the optional offline snapshot to source | `npm run --silent collect:bundle` | `npm.cmd run --silent collect:bundle` |
| Download the MacTutor index once | `npm run --silent download -- mathematicians` | `npm.cmd run --silent download -- mathematicians` |
| Validate the cached MacTutor index offline | `npm run --silent download -- mathematicians --offline` | `npm.cmd run --silent download -- mathematicians --offline` |

With the portable Windows runtime, run this from the checkout root in each new PowerShell
terminal before using the commands above.

```powershell
$env:Path = "$PWD\.tools\node-v22.24.0-win-x64;$env:Path"
```

The Atlas command builds a separate local site, opens the browser and starts collecting. Use the printed URL if the browser does not open. A second collector cannot start while the first is running. Press Ctrl+C to stop the collector. Rerun either start command from the same checkout to
resume. The collector stages biographies and images under `.artifacts/collection/`.
Keep the collector and the local app in the same checkout. Open search to pick up completed
downloads automatically. A running search refreshes every 30 seconds. Search by name or
Wikidata ID and choose **Read full record** to see the biography, dates and available
page image. Eligible people appear on the timeline. Local images link to their Commons
file and reviewed portraits take precedence.

**Atlas ready** counts saved people with an automatic profile or an existing reviewed
match. **READY** means the download qualifies for a profile, **MATCHED** means it links
to a reviewed profile, and **REVIEW** means more evidence is needed. The count covers
local biographies and timelines. Pictures and map locations have separate checks.

Verbose mode updates the current line in an interactive terminal. Redirected output
uses plain lines. Use `npm.cmd run --silent collect -- --status` for JSON totals during
a running download. The fields are `atlasReady`, `automatic`, `reviewed` and `needsReview`.

[Operating instructions and moving a cache to WSL](docs/catalogue.md#continuous-collection)

#### One-time MacTutor download

Run `npm run --silent download -- mathematicians` or ask an agent to “Download mathematicians following AGENTS.md”. The job stages MacTutor names, dates and source links locally. [Agent instructions and offline replay](docs/catalogue.md#on-demand-worldwide-biography-download)

### Optional Wikidata refresh

The import command reads structured Wikidata records for a list of item IDs, pins linked English Wikipedia revisions and compares candidates with the local catalogue. It writes the review manifest to `.artifacts/wikidata-candidates.json`. It uses Wikimedia’s public Action APIs and respects their contact and retry guidance.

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

Dates and sites for some early material are approximate. Records with uncertain locations can be explored on the timeline and through search. The default geographic view and optional modern borders use present-day Natural Earth geography. Eras are global navigation aids with approximate boundaries. The seed collection represents each requested historical tradition and is weighted toward Europe and the Mediterranean. If WebGL is unavailable, the atlas shows a filtered list of places and records in the map panel.

See the [roadmap](ROADMAP.md) for proposed coverage and features.

## Sources and assets

- Plato’s image is a Roman copy of a portrait attributed to Silanion, photographed by Marie-Lan Nguyen. Charles Galton Darwin’s portrait comes from the Bain News Service collection at the Library of Congress. [Plato photograph and CC BY 2.5 license](https://commons.wikimedia.org/wiki/File:Plato_Silanion_Musei_Capitolini_MC1377.png) · [Darwin photograph](https://www.loc.gov/pictures/resource/ggbain.39219/) · [Bain collection rights](https://wwws.loc.gov/rr/print/res/274_bain.html)
- The public-domain portraits of William Herschel, John Herschel and Galileo are bundled as Wikimedia Commons thumbnails. [William Herschel](https://commons.wikimedia.org/wiki/File:William_Herschel01.jpg) · [John Herschel](https://commons.wikimedia.org/wiki/File:Sir_John_Frederick_William_Herschel._Mezzotint_by_W._Ward%2C_1_Wellcome_V0002717_(cropped)-34-(brightness).jpg) · [Galileo](https://commons.wikimedia.org/wiki/File:Galileo_Galilei_(1564-1642)_RMG_BHC2700.tiff)

- Historical records include individual links to MacTutor, primary publications, university sources, and archival collections in the record panel. [MacTutor History of Mathematics](https://mathshistory.st-andrews.ac.uk/)
- The vector basemap and shaded relief are public-domain Natural Earth data. Matlas reprojects and tints the relief. [Natural Earth](https://www.naturalearthdata.com/) · [Shaded relief dataset](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/)
- Gazetteer coordinates are derived from GeoNames, with individual entries linked from the relevant records. [GeoNames and attribution](https://www.geonames.org/about.html)
- The Al-Khwarizmi manuscript image is a public-domain reproduction of Bodleian Libraries MS. Huntington 214. [Wikimedia Commons source](https://commons.wikimedia.org/wiki/File:Bodleian_MS._Huntington_214_roll332_frame36.jpg)
- The public-domain Newton and Noether portraits are resized local copies. [Godfrey Kneller’s Newton portrait](https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg) · [Emmy Noether photograph](https://commons.wikimedia.org/wiki/File:Noether.jpg)
- The Gauss and Riemann portraits are resized local copies. Christian Albrecht Jensen painted Gauss in 1840. The Smithsonian Libraries holds the 1863 Riemann portrait by an unidentified photographer and reports no known copyright restrictions. [Gauss](https://commons.wikimedia.org/wiki/File:Carl_Friedrich_Gauss_1840_by_Jensen.jpg) · [Riemann](https://commons.wikimedia.org/wiki/File:Portrait_of_Bernhard_Riemann_%281826-1866%29%2C_Mathematician_%282551069295%29.jpg)
- Euclid’s image is a later depiction from Raphael’s fresco. The Euler and Lovelace portraits are resized public-domain reproductions. [Euclid](https://commons.wikimedia.org/wiki/File:Euclid.jpg) · [Leonhard Euler](https://commons.wikimedia.org/wiki/File:Leonhard_Euler_by_Handmann.png) · [Ada Lovelace](https://commons.wikimedia.org/wiki/File:Ada_Lovelace_Chalon_portrait.jpg)
- Maryam Mirzakhani’s image is Florian Caullery’s cropped 2014 video still, distributed under CC BY-SA 3.0. [Source image](https://commons.wikimedia.org/wiki/File:Maryam_Mirzakhani_(cropped).jpg) · [License](https://creativecommons.org/licenses/by-sa/3.0/)
- Srinivasa Ramanujan’s portrait is a resized copy of the retouched Oberwolfach Photo Collection image. [Source image](https://commons.wikimedia.org/wiki/File:Srinivasa_Ramanujan_Cleanup.jpg)
- DM Sans and Instrument Serif are distributed under their SIL Open Font Licenses in [public/](public/).

