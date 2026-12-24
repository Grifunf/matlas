# Catalogue and curation guide

## Source of truth

The shipped catalogue is assembled in [catalog.ts](../src/catalog.ts). It contains people, works, events, discoveries, and institutions for mathematical history. Validated types also support concepts, theorems, conjectures, disciplines, places, and periods. A type exposed by the schema can have sparse coverage or no entries in the current catalogue.

| File | Edit it for |
| --- | --- |
| [schema.ts](../src/schema.ts) | Entity, assertion, relationship, place, and citation shapes. Era definitions and date helpers |
| [catalog-builders.ts](../src/catalog-builders.ts) | Builders for common person and work records |
| [people.ts](../src/people.ts), [works.ts](../src/works.ts) | Sourced, structured list of people and dated works or events |
| [people-reviewed.ts](../src/people-reviewed.ts) | Reviewed people with external IDs, independently sourced milestones and dated places |
| [people-wikimedia-cohort.ts](../src/people-wikimedia-cohort.ts) | Biographies reviewed from the completed Wikipedia category inventory |
| [people-polish-cohort.ts](../src/people-polish-cohort.ts) | Biographies reviewed from the English and Polish category inventories |
| [catalog.ts](../src/catalog.ts) | Richer records, per-record overrides, assembled entity index, and relationships |
| [places.json](../src/places.json) | Named places, WGS84 positions, and coordinate sources |
| [spotlights.ts](../src/spotlights.ts) | Ordered editorial highlights with one-line contributions and significance text |
| [portraits.ts](../src/portraits.ts) | Portrait path, alternative text, source attribution, and optional license URL |

## Record anatomy

- **Identity.** An `Entity` has a stable, unique ID, display name, valid kind, discipline and branch arrays, and optional alternate names. Search uses names, aliases, branches, and place names. Preserve existing IDs so relationships and selection continue to resolve.
- **Dates.** Each `DateAssertion` has an inclusive `range`, a role of `lifespan`, `activity`, `publication`, or `event`, and precision of `year`, `circa`, `range`, or `debated`. Put the date intended for default navigation first. Add notes and dates independently when sources make different claims.
- **Places.** A `PlaceAssertion` references the place ID and gives the role, precision, and optionally an active interval, note, and citation. A `Place` gives a display name, coordinate source, and `[longitude, latitude]`.
- **Relationships.** Each directed edge has `from`, `to`, `type`, `source`, and an optional `note`. For example, `al-jabr` **written by** `al-khwarizmi` links the work to its author. Profiles show edges incident on either endpoint. Choose the predicate and direction that the cited evidence supports.
- **Interpretation and media.** Context explains what the record is. Significance explains why it matters. Attribution notes distinguish qualified or contested evidence. Images include meaningful alternate text and a source credit. Curated mathematical notation can be supplied as TeX.

Every published record should have an evidence source. A source on a date or place assertion identifies specific evidence where the claim needs separate support. A coordinate citation establishes the position of a representative modern place. The historical assertion and its source establish the person’s or work’s relationship to it.

### Dates and geography examples

| Input | Internal range | Display |
| --- | --- | --- |
| `range(-300)` | `[-299, -299]` | 300 BCE |
| `range(-1, 1)` | `[0, 1]` | 1 BCE – 1 CE |
| `range(813, 833)` | `[813, 833]` | 813–833 CE |

Store and filter APIs already receive astronomical years. Apply the `range()` conversion at the boundary where signed historical dates are entered. A circa tag adds a display qualifier. Use explicit notes when the source disputes a date or place.

Al-Khwarizmi illustrates the separation of dates and locations. His profile has a circa lifespan, and the Baghdad marker has a narrower active interval for his work there. A region can be anchored to a representative city with `precision: 'region'` and a note describing the approximation. A debated location merits its own citation and an explanation. Leave the places list empty when an appropriate geographic association is unknown.

## Add or revise an entry

1. **Collect the evidence.** Prefer primary publications, archive records, or reputable histories. Record disagreements and identify claims whose dates or places have limited precision. Check that the source supports the specific claim being entered.
2. **Check for an existing ID.** Search alternate spellings and related works before adding an entity. Use the current entry and its aliases for the same historical subject.
3. **Choose the data shape.** Use a `PersonRow` for one lifespan and a work place. Use a `WorkRow` for one dated work, event, or institution. Use an explicit `Entity` for more than one date, multiple places, or detailed assertions the builders cannot express.
4. **Review the geography and relationship.** Resolve place IDs and coordinate order. Include distinct roles for works, activity, and birth. Use an edge when a source supports a connection and specify the direction.
5. **Add presentation selectively.** Use `spotlights.ts` for editorial priority in the featured list and map. `Entity.featured` is a broader timeline-label hint. Maintain the difference between these two mechanisms so the map remains readable.
6. **Verify the shipped record.** Run `npm test` and use search to find the record. Check its dates in period and cumulative mode, its marker when applicable, the profile’s source links, and relationship navigation. Inspect a compact layout for long names and attribution. If new evidence extends beyond the supported years, update `extent` and the relevant era definitions in `schema.ts` together with the affected controls and tests.

Source and media acknowledgments are listed in the [README](../README.md#sources-and-assets). For new portraits, use a verified reusable image, retain license attribution, and use wording that identifies later depictions, reconstructions, or disputed sitters. Store the file locally. Keep a documented picture source and license in the profile and credits. For a relevant manuscript or artwork associated with an entity, use its `image` field. A portrait associated with that ID takes precedence in the profile.

### Portrait coverage inventory

Run this from the checkout root to generate the current review queue. It reads the local catalogue and portrait registry and emits one row per person, keyed by catalogue ID. Related artwork does not count toward portrait coverage.

```powershell
$env:Path = "$PWD\.tools\node-v22.24.0-win-x64;$env:Path"
npm.cmd run --silent portraits:inventory
```

The CAT-30 baseline has **252 people**, with 8 bundled portraits without an open review note, 1 bundled portrait with a rights review open, 1 unbundled candidate with a review open, and 242 people who still need research. The first cohort added Carl Friedrich Gauss and Bernhard Riemann. Both images were resized to 480 pixels on their longest edge and encoded as WebP without cropping. The two derivatives total 23,864 bytes. Jensen’s 1840 Gauss portrait carries the Public Domain Mark. The Smithsonian Libraries identifies the 1863 Riemann portrait as the work of an unidentified photographer and distributes it with no known copyright restrictions. [Gauss source](https://commons.wikimedia.org/wiki/File:Carl_Friedrich_Gauss_1840_by_Jensen.jpg) · [Riemann source](https://commons.wikimedia.org/wiki/File:Portrait_of_Bernhard_Riemann_%281826-1866%29%2C_Mathematician_%282551069295%29.jpg)

Sophie Germain’s undated candidate remains in review while its creator, provenance and publication date are checked. Ramanujan’s existing portrait still needs a review for the intended release territories under BETA-07. For the next cohort, revisit Germain and take one bounded set of up to five biographies from the research queue. Record evidence gaps per person and keep unresolved identities eligible for later review. [Germain candidate](https://commons.wikimedia.org/wiki/File:Germain.jpeg)

The profile’s **Sources** section lists general sources, date assertion sources, the current place assertion’s historical source, and its coordinate source when available. It displays each link once. Update the assertion itself when correcting its source so the evidence follows the selected place.

### First description-enrichment cohort

CAT-29 screened all 299 entries for historical context of at most 25 whitespace-separated words and no **Why it matters** text, including spotlight text. This flagged 279 records for review, including 234 biographies, 26 publications, two concepts and 17 other entries. The threshold is an editorial triage aid. The first batch covers a biography, a publication and a concept across three mathematical traditions.

| Record | Reviewed claims and scope decision |
| --- | --- |
| `ajima-naonobu` | Describe the chord subdivision and the problem of intersecting cylinders, and identify the methods as comparable to modern integration. Keep the profile unlocated because the biography does not establish a place for those particular calculations. [MacTutor biography](https://mathshistory.st-andrews.ac.uk/Biographies/Ajima/) |
| `moscow-papyrus` | Check the dimensions, operations and 56 cubic cubits against the worked problem. Identify the formula as a modern rendering of the numerical procedure. Keep the regional marker and modern-collection note. [MacTutor papyri study](https://mathshistory.st-andrews.ac.uk/HistTopics/Egyptian_papyri/) |
| `zero-rules` | Use a modern numerical example of subtracting a debt from zero, and distinguish the historical division rule from modern arithmetic. Retain the representative Ujjain marker and explain MacTutor’s attribution of the work’s composition to Bhillamala. [MacTutor biography](https://mathshistory.st-andrews.ac.uk/Biographies/Brahmagupta/) |

Codex reviewed the batch against the existing citations. `npm.cmd test` passed. Production browser checks at 320 × 640, 390 × 844 and 1440 × 900 opened all three records through search and the timeline, checked the map or unlocated state, and verified the compact descriptions, expanded text and source links. Captures are saved under `.artifacts/cat29-*.png`.

## Editorial review and corrections

Record the catalogue revision, stable record or place ID, assertion or image path, upstream link, decision, and reviewer in the release evidence. Check each dated or geographical claim at the precision the app displays. For relationships, check that the source supports the asserted direction, label, and any qualification. For an image, compare the shipped derivative with its file record and retain the creator, reuse terms, modification notes, and accurate alt text. Record open questions so the release owner can decide whether to correct or withdraw the affected material.

Use the release contact once a maintainer has published it. Reports should identify the affected record or image, the suspected issue, and any supporting evidence. The editorial reviewer checks the claim, records the disposition, and proposes a focused catalogue or asset change. Preserve stable IDs for corrected records. If a claim or asset needs withdrawal, remove its appearance from the relevant views and distribution and check any references to it. Run the normal catalogue and browser checks, then record the corrected or withdrawn revision in the release note. Keep the reporter’s contact details out of the public record.

The public contact and named reviewer are release prerequisites in [BETA-07](../TASKS.md#open-work). See the [editorial review sample](project-history.md#p0-editorial-review-sample) for a worked example.

## Continuous collection

Run `npm.cmd run download -- atlas` on Windows or `npm run download -- atlas` on Linux
after installing dependencies. This builds the local Atlas under `.artifacts/atlas-live`,
opens the printed loopback address and starts collection with lifespan candidates first.
Search refreshes as downloads finish. The command keeps serving the Atlas after a bounded
`--limit N` run until Ctrl+C. The existing `collect` command below runs just the collector.

In WSL, use a Linux checkout with Linux Node 22 and npm on PATH. From the Matlas root,
run `npm ci` once after checkout, then start the collector.

```bash
npm run --silent collect -- --verbose
```

In another WSL terminal at the same checkout, run `npm run --silent collect -- --status`.
Each checkout has its own ignored `.artifacts` directory. To resume an existing Windows
collection in WSL, stop the Windows collector and copy `.artifacts/collection/` into
the Linux checkout. Copy `.artifacts/world/` as well to retain the staged discovery batches.

On Windows, run from the Matlas root after [setup](development-release.md#setup-and-checkout).

```powershell
$env:Path = "$PWD\.tools\node-v22.24.0-win-x64;$env:Path"
npm.cmd run --silent collect -- --verbose
```

Press Ctrl+C to stop. Repeat the command to resume. Omit `--verbose` for totals and errors without names.
For a bounded run, add `--limit 120` to stop after up to 120 attempts. Add `--production-first`
to attempt people with a known lifespan lead and an English article first. Publication
still applies the same checks to the saved evidence.
The status command gives an offline snapshot, including while collecting. In PowerShell, use
`npm.cmd run --silent collect -- --status` with the same PATH setup.
The writer reserves loopback TCP port 48763 until exit. A port conflict prevents startup.
Set MATLAS_WIKIMEDIA_CONTACT to your public contact URL or email to identify your requests.

The collector reads cached world search batches and runs its own paginated Wikidata searches for
MacTutor identifiers and mathematician occupations. It keeps human candidates with matching claims,
deduplicates by Wikidata ID and uses the newest staged revision. The separate MacTutor command below
validates the A–Z index. Its unlinked entries remain available for review outside this queue.

Each ignored `.artifacts/collection/people/Q….json` holds normalized names, a Wikidata revision,
available plain English Wikipedia text with a permanent link, and optionally a free Commons page image
as base64 JPEG or PNG with source and file links. Check identity, attribution and licensing before reuse.
Page images can be artwork or diagrams. Missing or ambiguous articles receive a review reason.
Allow space for the growing cache.

The local app served by `npm start` reads completed downloads from this checkout when you
open search, and refreshes the results every 30 seconds while search is open. The live
preview is available on loopback. Static builds include a validated snapshot automatically
when you run `npm run build` and refresh when you distribute the new build.

Use `npm run --silent collect:bundle` when you want to save the snapshot in source control
for fresh checkouts. It atomically replaces `src/collection-index.json` and refuses an
empty cache or a cache missing previously bundled identities. On Windows use `npm.cmd`
with the PowerShell setup above. To verify automatic publication, look up Q1064506 and
open Charles Galton Darwin’s Atlas profile.

The app combines searchable names by Wikidata ID and routes exact matches to existing
atlas profiles. Other matches can show a short plain-text Wikipedia excerpt, its revision
link, and attribution under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The local server reads a single JPEG or PNG on demand for the matching Wikidata ID and article revision. **Read full record** shows the page image and Commons link when the profile has no reviewed image. Source previews can show images while dates are pending. Full articles and unreviewed thumbnails stay out of static builds and exports. Review individual file
rights and attribution before bundling a portrait.

Totals appear at startup, every ten attempts and after discovery rounds. Saved includes review records.
The collector applies the Atlas profile rules to each saved identity. `atlasReady` combines
`automatic` profiles and `reviewed` matches. `needsReview` counts the remaining saved people.
The `--verbose` display refreshes in place on an interactive terminal. Redirected output
preserves each progress line and JSON totals. The regular `--status` command returns JSON.
Pending counts currently due candidates. Attempts and failures reset at startup. Image errors are reported
separately. Failed requests retry after an hour or on restart, saved image errors after an hour.
Completed records become due after 30 days. Discovery advances after at most 50 attempts, waits a day
after exhaustion and polls while idle. Search coverage depends on upstream limits.

### Automatic catalogue publication

The app publishes a normal person record when the collector verifies the Wikipedia
article’s Wikidata identity and supplies a pinned biography excerpt plus a supported
birth and death year. A single exact-ID MacTutor match with a complete lifespan can
supply the dates. Otherwise the collector accepts dated Wikidata claims with references
and year-level or better precision. Conflicting years and qualified or imprecise claims
stay outside automatic publication. Existing reviewed profiles take precedence.

An eligible record is searchable by name or Wikidata ID, opens in the Atlas profile panel,
and gets a lifespan on the timeline. Map locations and portraits require separate evidence.
Plato is a reviewed example with a documented Athens work location.

The CAT-33 snapshot includes **519 production people**, of whom 253 are reviewed
and 266 are source-backed. The local collector holds 296 people, with 294 biographies
and 230 image candidates. Of those downloads, 286 match a production profile by Wikidata
ID. The app bundles 14 credited portraits, including the five added in this refresh.
The search index contains 5,292 source rows, which can include overlapping identities.

## On-demand worldwide biography download

With Node 22 and installed dependencies, ask an agent to “Download mathematicians following AGENTS.md” or run `npm run --silent download -- mathematicians` from the root to download all 26 [MacTutor alphabetical indexes](https://mathshistory.st-andrews.ac.uk/Biographies/). The job spaces requests one second apart and saves each letter under `.artifacts/mactutor/`. It replaces `biographies.json` after processing all letters. After an interrupted refresh, rerun online to refresh all letters together. Use `npm run bulk:mathematicians -- --offline` to rebuild from the cached letters, which may have different retrieval dates.

On Windows use the [PowerShell setup](development-release.md#setup-and-checkout) in the same shell as `npm.cmd run --silent download -- mathematicians`.

Live validation requires outbound HTTPS to `mathshistory.st-andrews.ac.uk`. Offline replay only checks cached data. In Codex, request network access for the live command in a restricted sandbox. If the sandbox denies the connection with `connect EACCES`, wait for the process to exit and retry once with `require_escalated`. If access is denied, report the blocked fetch. An existing JSON file cannot confirm a fresh download.

The original `npm run bulk:mathematicians` also works. Expect exit code zero and a JSON line with the mode, file path, 26 indexes, row count, distinct URLs, citation leads and missing dates. On failure report the error. A previous combined file can still exist. Avoid concurrent refreshes.

The job checks response completeness, parsed counts, index URLs, timestamps, identifiers, names, duplicates, conflicting lifespans and BC ordering. A drop above 10% per letter against the previous snapshot triggers review for possible truncation. Inspect the source before accepting a changed format or smaller inventory. All letters pass validation before cache writes. The combined file is replaced atomically. Historical accuracy still requires source review.

The JSON groups index names, date strings and letters by biography URL and records retrieval times per index. Preserve BC labels, missing endpoints and blank dates during review. A catalogue lead means a person's general citations include the exact URL. Verify identity before linking. Review evidence of mathematical contributions for every documented mathematician. Use influence only to prioritize review. Specialist archive selection is a discovery criterion. Some biographies cover adjacent fields. Keep these counts separate from the Wikidata inventory until identities are reconciled.

## Automated source index

From the checkout root in PowerShell, run one writer at a time.

```powershell
$env:Path = "$PWD\.tools\node-v22.24.0-win-x64;$env:Path"
npm.cmd run --silent source:refresh
```

This refreshes MacTutor, fetches the catalogue's Wikidata identities, advances two searches and bundles the result. For subsequent discovery use `npm.cmd run --silent source -- --rounds 6 --bundle`. Each round requests up to 25 MacTutor identifier hits and 25 human mathematician occupation hits worldwide. The contact defaults to the project repository URL unless MATLAS_WIKIMEDIA_CONTACT is set. Search order can shift and result limits apply.

Run `npm.cmd run --silent source` for local comparison after a complete MacTutor download. It consumes validated letters, optional wikidata-candidates.json and saved discovery pages. See .artifacts/world/report.json for exact identifier overlap, shared citations, conflicts and name leads. Preserve .artifacts/world for pinned claims and cursors. Each page is saved before advancing its offset. Rerun after interruption. A null offset ends that search. Fresh checkouts must repopulate ignored caches before regenerating the bundle. Drops above 10% in rows or linked entries stop replacement.

Optional `--census` attempts two public Wikidata Query Service inventories. A rate limit preserves the previous .artifacts/world.json. Occupation IDs in this snapshot are counted separately from hydrated profiles. A zero without a snapshot means no measurement.

Only `--bundle` writes src/source-index.json. Rebuild and verify before distribution. Search for at least two characters to see indexed names and identifiers. Try Izabela Abramowicz for an unresolved preview with an original source link. Wikidata structured data is CC0. Names and citations alone never merge people. Source entries may overlap. Only eligible people receive an automatic Atlas profile and lifespan.

## Optional Wikidata staging

The [bulk catalogue plan](bulk-catalogue.md) compares Wikimedia retrieval options and defines the staged review for claims, connections and importance.

[import-wikidata.mjs](../scripts/import-wikidata.mjs) accepts explicit QIDs or defaults to `Q9038` and `Q8747`. It deduplicates IDs, fetches Wikidata entities and English Wikipedia revisions in batches of up to 25, and follows Wikimedia’s retry guidance. Each candidate retains raw claims, ranks, references, qualifiers and the Wikidata revision. Its article evidence records the pinned Wikipedia revision or a status for a missing sitelink or revision.

Use repeatable `--category` options to discover articles directly in English Wikipedia categories. `--limit` counts article pages per category, with a default of 12 and a maximum of 50. The manifest preserves the category, page IDs and titles, missing Wikidata IDs and any remaining continuation token. Explicit QIDs can be included alongside the categories.

Use `--resume PATH` to continue a saved manifest. The limit then counts new pages per category. Existing Wikidata and Wikipedia pins are carried forward. The manifest reports exact Wikidata matches over the unique inventoried identities, both overall and per category. Name or alias matches remain review leads. Resuming an exhausted inventory can refresh the catalogue comparison without a Wikimedia request. [Coverage evidence](mathematician-cohort-02.md)

Use `--edition pl` with `--category` to add Polish Wikipedia discovery, including when resuming an existing inventory. Use the canonical `Category:` prefix with the local category name. The manifest preserves the edition and permanent article revision for discovered pages. Known people deduplicate by Wikidata ID, while pages missing a QID stay separate by edition and page ID. [English and Polish coverage](mathematician-cohort-03.md)

Use `--list TITLE --list-revision ID` for Wikipedia lists that use Wikidata person rows. Use `--occupation QID --citizenship QID --limit N` for a bounded Wikidata Action API search sample. The manifest saves the pinned list and the returned search IDs. On resume, the importer reuses both sources and recomputes coverage from the current local catalogue. Check the rank and provenance of indexed occupation and citizenship claims before reviewing any suggested addition. [List and occupation evidence](mathematician-coverage-sources.md)

```powershell
$env:MATLAS_WIKIMEDIA_CONTACT = '<your project contact URL or email>'
npm run import:wikidata -- Q9038 Q8747
```

The command writes `.artifacts/wikidata-candidates.json` after a successful complete fetch. The next successful run replaces the staged file. Archive a copy outside the public asset tree if it is needed for review. The browser uses the reviewed source catalogue. Candidates require evidence review and intentional edits before publication.

When reviewing a candidate, use `catalogueMatches` to compare confirmed QIDs and normalized name or alias matches. Name matches are leads. Each match includes the current assertions and proposed names missing from the record. Read raw date precision and calendar model, retain qualifiers such as uncertain date ranges, and distinguish occupation or birthplace from documented activity. Resolve place IDs against verified coordinates and keep the original revision and evidence links. Record confirmed external identity in the optional `wikidataId` field. Editorial summaries must describe what the cited evidence supports.

Use `relationshipProposals` to review supported Wikidata properties. Each row retains the source item revision, statement, intended edge, target QID and any exact catalogue IDs. `review` rows have compatible endpoints and require a source check. `existing` rows match the same directed edge. `unresolved`, `incompatible` and `deprecated` rows stay in staging until separately reviewed. [Pilot dispositions](relationship-pilot.md)

The current automated suite verifies the request and response transformation with a fixture. A live import needs a project contact and Wikimedia access. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) · [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) · [Wikimedia User-Agent policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy)
