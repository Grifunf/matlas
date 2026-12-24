# Matlas roadmap

Matlas helps readers explore the history of mathematics through a synchronized map, timeline, and sourced catalogue. This roadmap sets outcomes and priorities. The [task board](TASKS.md) owns execution status, dependencies, and acceptance evidence.

## M0 — Local atlas baseline

The local app implements search, filters, map clusters and featured markers, timeline navigation with playback speed and seeking, and profiles with sources and selected portraits. The browser builds its views from bundled data and assets. The Windows ZIP was smoke-tested at an earlier revision. The Dockerfile and Compose configuration are implemented, with a full image smoke run still pending. See [Project history](docs/project-history.md) for what was verified and on which target.

[Executive UI roadmap brief](docs/ui-roadmap-brief.md)

## P0 public beta

Release a read-only atlas with one reviewed catalogue on an HTTPS origin. Use a static host for `dist/` or the existing container on a host that expects an application process. Keep the Windows ZIP as an offline delivery channel.

| Outcome | Release gate |
| --- | --- |
| A supported deployment | A named owner can identify the deployed revision, confirm HTTPS, caching, response headers, and critical assets, and restore the previous build in staging |
| Repeatable releases | A clean runner builds from the lockfile, runs browser and dependency checks, and records the revision, runtime, artifact checksum, and rollout decision. Smoke-test the ZIP or container if distributed in the release |
| Security, privacy, and operations | The target serves only intended files with the expected protections. Owners and procedures are documented for vulnerability reports, patching, logs and retention, uptime alerts, and incident response. Exercise alert routing and rollback |
| Accessible browsing and browser coverage | Keyboard and screen-reader users can reach a profile from search and date navigation, and records and locations can be browsed with WebGL unavailable. Audit focus, contrast, zoom, touch targets, motion, and announcements against WCAG 2.2 AA goals. Record core-path results in Chromium, Firefox, and Safari/WebKit |
| Performance and reliability | Measure cold load, map startup, search, timeline gestures, and playback on representative desktop and mobile targets. Use measured baselines and budgets. For public field data where available, use the standard good thresholds at the 75th percentile |
| Editorial quality and rights | Review coverage, source and relationship evidence, precision, alt text, media rights and credits. Publish a correction contact and document who reviews and applies corrections |

Make the rollout decision after collecting staging evidence. Record the deployment choice, test date, build revision, remaining limitations, and rollback procedure in the release note. Use the existing [release runbook](docs/development-release.md).

The [clean release command](docs/development-release.md#clean-release-verification) produces revision and checksum evidence for a tested static build. Keyboard search and timeline selection have browser coverage for focus transfer into and out of a profile. If WebGL fails, readers can browse filtered places and records from the map panel. Hosting ownership, staging, and the remaining accessibility and device checks are release gates.

### Next production batch

A polished Matlas should feel immediate under direct interaction and make it easy to follow a record across the map, timeline, and profile. Start on the local production build while staging and device checks are pending. Use the same scripted journeys on staging when it becomes available.

1. **Measure how exploration feels today.** Record desktop and phone-width journeys for search to profile, map pan and zoom, timeline brushing and seeking, and switching between records. Capture the slow or visually disruptive moments, including delayed feedback, dropped frames, and layout shifts. Set improvement targets from that baseline and record the browser, viewport, and build.
2. **Make interactions feel connected.** Give immediate feedback when a record, filter, or date changes. Keep the map, timeline, and profile aligned. Use short transitions for deliberate navigation and keep drag, wheel, and seek responsive throughout the gesture. Preserve focus, reduced motion, and the place list when WebGL is unavailable. Re-run the baseline and compare before and after.
3. **Polish the desktop and phone layouts.** Make the active record, date filter, and next available action obvious. Improve panel hierarchy, spacing, and typography, including long names and source credits. Keep browsing and playback controls easy to reach at narrow widths. Review recordings and screenshots of the actual journeys with the existing catalogue before moving on to new content.

UI-05 implements the opening view of the [globe-first redesign](docs/map-first.md). Replace the dashboard grid with a full-window blue-hour globe, luminous coastlines and a typographic date line that unfolds into the timeline. Open with no panels. UI-05d adds people counts and calendar-century playback ahead of the tool redesign by request. UI-05e introduces compact profiles. The [UI review](docs/ui-review.md) prioritizes the next changes.

1. UI-05f groups crowded markers into a named list. UI-05i adds the first mapped non-birth place to curated search results.
2. UI-05b keeps tools on the globe and makes Flat map an explicit choice.
3. UI-05g turns the date line into playback controls that expand into the chart.
4. UI-05h explains density and identifies arrivals during pauses. UI-05c unifies color, typography and motion.

UI-06 checks globe performance, accessibility and flat-map recovery before rollout. The earlier dashboard preview stays experimental. Staging and device checks remain public beta gates.

## P1 features with immediate value

### Richer descriptions (CAT-29)

Audit short descriptions across biographies, works and ideas. Start with profiles that only name a topic or repeat a headline. Explain the problem, how the person or work approached it and why it mattered. Add a concrete example when useful. Cite claims, preserve uncertainty and distinguish later interpretations from contemporary evidence. Keep the globe summary brief and put the depth in the full record. Review a first cohort before expanding catalogue-wide.

The [first cohort](docs/catalogue.md#first-description-enrichment-cohort) covers Ajima, the Moscow Mathematical Papyrus and Brahmagupta’s arithmetic of zero.

### Production catalogue sequence

1. **Clean the workspace first.** Remove verified redundant local output, preserve release evidence and source inputs, and give older diagnostics and test installations clear homes. Track the cleanup under WORK-01.
2. **Pilot a free bulk intake.** Extend the existing Wikidata importer using small cohorts, Wikipedia article revisions, and repeatable field-level review. Keep fetches out of the shipped application. CAT-05 documents the source options, CAT-01 builds the candidate diffs, and CAT-06 covers the first approved bulk-sourced batch.
3. **Pilot sourced connections and importance.** CAT-07 reviewed two student relationships from a Wikidata batch. CAT-08 reviewed eleven records across three importance tiers. MAP-02 can test those tiers on the map after the performance baseline. [Connections](docs/relationship-pilot.md) · [Importance](docs/importance-pilot.md)

The [bulk catalogue plan](docs/bulk-catalogue.md) records the API and dump choices, claim gates, and initial importance rubric.

### Mathematician coverage

P1 starts with CAT-31, which traces fresh collection data through offline search and profile previews. Measure staged identities, bundled identities and reviewed profiles separately so each refresh shows what the app can display.

CAT-32 begins publishing eligible downloads as full Atlas people. Validate identity,
biography provenance and lifespan evidence automatically. Verify promoted people through
search and offline timeline browsing. Address incomplete evidence, map locations and
portrait rights in later increments.

The long-term goal is to cover every documented mathematician, starting with biographies on Wikipedia. Measure progress against versioned sets of articles discovered through categories, curated lists, and Wikidata occupation queries. Record coverage per source and language edition. Reconcile people across editions by verified identity and give articles without an external identifier a separate resolution queue. Historical sources can extend coverage beyond the Wikipedia baseline and correct its gaps.

Start with bounded English Wikipedia categories and a review ledger. Add resumable category traversal and curated lists, then compare the results with Wikidata and sample other language editions. Keep discovery, claim review, and catalogue inclusion separately measurable. The same intake can later support other sciences, with subject-specific inclusion criteria and a shared evidence model.

The five-category pilot has exact-ID matches for 104 of 108 inventoried people. CAT-17 reviewed the full backlog and recorded four evidence gaps. CAT-14 added a pinned list and a bounded occupation sample, establishing a second baseline of 104 matches across 255 identities. CAT-21 reached 164 of 255 exact matches. The [agent download](docs/catalogue.md#on-demand-worldwide-biography-download) staged 3,357 MacTutor URLs. Reconcile overlaps before combining counts. Every documented mathematician remains eligible regardless of prominence. [Category decisions](docs/mathematician-cohort-06.md) · [Expanded baseline](docs/mathematician-coverage-sources.md) · [CAT-20 review](docs/mathematician-cohort-09.md)

### Additional product work

1. **Accessible catalogue browsing and shareable views.** Start catalogue browsing in P0 where it is necessary for access without WebGL. Add browse counts and sorting as needed. Define versioned links that restore record, dates, map camera, and filters and keep browser history usable.
2. **Playback and learning.** Speed and scrubbing already ship locally. Add cited tours with readable captions, record links, and predictable restoration of manual filters.
3. **Catalogue maintenance and coverage.** Make candidate changes reviewable, detect duplicate IDs and aliases, and use external identifiers where evidence supports them. Expand underrepresented regions and traditions with claim-level sources.
4. **Canonical record routes.** Open stable direct record URLs, show appropriate metadata, and give invalid routes a recovery path. Consider prebuilt previews when needed.

### Portrait coverage and playback bubbles

Find a verified, reusable portrait for every person in the catalogue, including new biographies as they are added. Start with a coverage inventory and a reviewed cohort. Track people who still need research and record cases where no verified likeness or reusable image is available. Credit creators, label later or disputed depictions, and bundle approved assets locally. Use an initials avatar while a portrait is unavailable.

During globe People playback, show a small bubble near each displayed arrival with the person's avatar and name. Keep bubbles legible on phones, bound their number in dense frames, and make names available through the existing place list when bubbles overlap and when playback is paused. Preserve reduced motion and keyboard access. UI-08 investigates the reported animation regression and restores a brief, playful fade-in using portraits where available and initials otherwise.

### Globe cleanup and visual refinement

- **UI-13** puts historical presets inside Select dates and gives full records more space for reading. Keep the opening globe clear and preserve the compact preview.
- **UI-14** will let readers move from a full record to its dates, places and connections with a direct route back to the same reading position. Check long records, keyboard navigation and narrow screens before adding more controls.

- **Retire the legacy Flat map workspace.** Inventory the old view, its routes and data, and identify shared dependencies before review. Remove the approved legacy code and data after verifying equivalent globe journeys and accessible recovery when WebGL is unavailable.
- **Improve globe People density.** Use portrait thumbnails and initials for individuals. Use count, color and opacity to show density at broader zoom levels. Keep counts and names accessible and define how the display behaves as people arrive during playback.
- **Modernize timeline typography.** Use a contemporary, readable type treatment for years, eras and timeline controls. Check legibility and spacing across screen sizes, zoom levels and BCE/CE labels.
- **Warm up the visual design.** Explore warmer surfaces, map accents and selection colors across the globe, timeline and profiles. Check text contrast, focus visibility and map label readability before adopting the palette.

Track the inventory and pilot in [the task board](TASKS.md#open-work) under CAT-30 and UI-07.

### Wikimedia sourcing, map images, and visual importance

- **Source and ship a real Wikipedia-backed batch.** After the first UI interaction pass, browse live Wikipedia articles for one person, one work, and one institution. Save each article’s permanent revision link and follow its citations to scholarly, institutional, or primary sources. Use Wikidata for stable IDs and structured candidate claims where available. Record what the evidence supports, where sources disagree, and which claims to leave out. Stage the results in CAT-03, then ship the accepted records through CAT-02 with claim-level citations and local assets. Verify them in search, timelines, place browsing, and profiles. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) · [Wikimedia API access policy](https://www.mediawiki.org/wiki/Wikimedia_APIs/Access_policy)
- **Put selected images on the map.** Pilot portraits and manuscript or object thumbnails beside selected and featured markers. Verify each Commons file for reuse, credit its creator, document edits such as cropping, and bundle small local derivatives. Use the existing collision handling and keep named keyboard controls. Compare readability at phone width and with clustered points. [Wikimedia Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)
- **Use historical significance to size markers.** Define a small set of curator-reviewed tiers with a short, cited explanation for each elevated record. Consider documented influence, enduring use, and significance within a mathematical tradition. Use pageviews or article coverage as discovery signals and check for language, period, and geography bias. Test a bounded size range by zoom level, with distinct treatments for evidence precision, clusters, and current selection. Ensure that equally important records remain discoverable without size cues. Start with a pilot before changing the full catalogue.

Use reviewed aliases to improve search, dated place assertions to trace where work happened, and sourced relationships to support comparisons, influence trails, and guided tours.

## P2 expansion with explicit triggers

- **Historical maps and influence journeys.** Proceed when sources, licenses, and uncertainty can be represented clearly.
- **Relationship exploration.** Start with one-record neighborhoods. Evaluate path finding as the curated graph becomes dense enough.
- **Localization and additional disciplines.** For an all-sciences atlas, first pilot one additional discipline alongside mathematics. Keep record identity, citations, dates, places and relationships shared across disciplines. Use the pilot to test discipline-scoped branches, multi-discipline records, cross-discipline links and map and timeline density before expanding the catalogue or reworking the application’s identity. Track this under SCI-01.
- **Personal collections or institutional editing.** Define the audience and access needs first. Evaluate local bookmarks and Git-based editorial review.
- **Database, search indexing, or an API.** Revisit when measured catalogue size, release frequency, or multiple editing roles exceed the static workflow.
