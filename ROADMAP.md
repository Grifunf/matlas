# Matlas roadmap

Matlas helps readers explore the history of mathematics through a synchronized map, timeline, and sourced catalogue. This roadmap sets outcomes and priorities. The [task board](TASKS.md) owns execution status, dependencies, and acceptance evidence.

## M0 — Local atlas baseline

The local app implements search, filters, map clusters and featured markers, timeline navigation with playback speed and seeking, and profiles with sources and selected portraits. The browser builds its views from bundled data and assets. The Windows ZIP was smoke-tested at an earlier revision. The Dockerfile and Compose configuration are implemented, with a full image smoke run still pending. See [Project history](docs/project-history.md) for what was verified and on which target.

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

## P1 features with immediate value

1. **Accessible catalogue browsing and shareable views.** Start catalogue browsing in P0 where it is necessary for access without WebGL. Add browse counts and sorting as needed. Define versioned links that restore record, dates, map camera, and filters and keep browser history usable.
2. **Playback and learning.** Speed and scrubbing already ship locally. Add cited tours with readable captions, record links, and predictable restoration of manual filters.
3. **Catalogue maintenance and coverage.** Make candidate changes reviewable, detect duplicate IDs and aliases, and use external identifiers where evidence supports them. Expand underrepresented regions and traditions with claim-level sources.
4. **Canonical record routes.** Open stable direct record URLs, show appropriate metadata, and give invalid routes a recovery path. Consider prebuilt previews when needed.

### Wikimedia sourcing, map images, and visual importance

- **Pilot no-fee sourcing.** Start with a small mix of people, works, and institutions. Use Wikipedia to find candidate entries and follow their citations, and use Wikidata for structured claims and stable IDs. Record the article revision, any uncertainty, and the sources that actually support each published date, place, or relationship. Stage candidates through the existing curator workflow and bundle accepted data locally. Compare coverage and review effort before expanding the pilot. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) · [Wikimedia API access policy](https://www.mediawiki.org/wiki/Wikimedia_APIs/Access_policy)
- **Put selected images on the map.** Pilot portraits and manuscript or object thumbnails beside selected and featured markers. Verify each Commons file for reuse, credit its creator, document edits such as cropping, and bundle small local derivatives. Use the existing collision handling and keep named keyboard controls. Compare readability at phone width and with clustered points. [Wikimedia Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)
- **Use historical significance to size markers.** Define a small set of curator-reviewed tiers with a short, cited explanation for each elevated record. Consider documented influence, enduring use, and significance within a mathematical tradition. Use pageviews or article coverage as discovery signals and check for language, period, and geography bias. Test a bounded size range by zoom level, with distinct treatments for evidence precision, clusters, and current selection. Ensure that equally important records remain discoverable without size cues. Start with a pilot before changing the full catalogue.

Use reviewed aliases to improve search, dated place assertions to trace where work happened, and sourced relationships to support comparisons, influence trails, and guided tours.

## P2 expansion with explicit triggers

- **Historical maps and influence journeys.** Proceed when sources, licenses, and uncertainty can be represented clearly.
- **Relationship exploration.** Start with one-record neighborhoods. Evaluate path finding as the curated graph becomes dense enough.
- **Localization and additional disciplines.** Pilot one evidence-supported discipline or language before expanding the taxonomy.
- **Personal collections or institutional editing.** Define the audience and access needs first. Evaluate local bookmarks and Git-based editorial review.
- **Database, search indexing, or an API.** Revisit when measured catalogue size, release frequency, or multiple editing roles exceed the static workflow.
