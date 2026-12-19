# Production roadmap

Matlas currently has a verified localhost workflow and a portable Windows release. This roadmap proposes the work needed for a **public, read-only beta** and subsequent product development. See [Project history](project-history.md) for implementation and verification progress. Public beta criteria apply to the intended release target.

## Recommended first release

Publish one reviewed catalogue with the existing search, map, timeline, playback, profiles, and sources. Use a static HTTPS origin such as a managed hosting service or CDN. Use the existing container recipe if the deployment platform expects an application process. Keep the Windows ZIP as a separate offline channel. The current build and in-browser catalogue already support this scope. Accounts, collaboration, and a database can be evaluated when specific use cases need them.

## P0 public beta

| Area | Work | Evidence of completion |
| --- | --- | --- |
| Hosting and rollback | Choose the host, staging URL, deployment owner, and public URL. Deploy from a tagged revision. Apply HTTPS and confirm the intended cache and response headers at the CDN or origin. Preserve a previous release | A fresh browser reaches the landing page and assets at the staging URL. The deployed revision is identifiable and an operator has restored the prior build in staging |
| Reproducible releases | Create CI jobs for `npm ci`, `npm test`, dependency review, and artifact validation. Record the runtime version, commit ID, artifact checksum, and rollout decision. Verify the ZIP and run the Docker smoke test if the container is distributed or used in production | A clean runner produces the intended artifacts from a commit. Browser tests and published-artifact checks pass. The release manifest identifies exactly what was tested. [SLSA build provenance](https://slsa.dev/spec/v1.2/tracks) |
| Security and privacy | Review the actual public hosting configuration, CSP, file serving, software versions, and dependency updates. Scan build artifacts and release manifests. Document who receives vulnerability reports and how releases get patched. Review what the host logs and decide retention and access | Header and served-file checks pass against the public-equivalent deployment. The owner has recorded the scope of the security review, alert ownership, and patch procedure. [OWASP ASVS](https://asvs.owasp.org/) |
| Accessibility | Test keyboard and screen-reader access to search, selection, the timeline, and profile sources. Provide a usable list for records and locations represented on the map, including a way to browse when WebGL is unavailable. Audit focus visibility, contrast, zoom, touch targets, motion, and status announcements | A complete search-to-profile and date-to-record journey passes keyboard and screen-reader checks. Run automated checks alongside manual review. Aim for WCAG 2.2 AA and record tested results. [WCAG 2.2](https://www.w3.org/TR/wcag/) |
| Browser and device quality | Adopt a support matrix and run the core paths in current Chromium, Firefox, and Safari/WebKit. Cover a narrow phone with touch input, long names and sources, browser zoom, and maps with and without working WebGL | Each supported combination has a recorded smoke result. Known platform limits are described in the user guide and any issue that blocks core navigation has an explicit release decision |
| Performance and reliability | Measure a staged cold load, WebGL initialization, search input, timeline gestures, and playback on representative desktop and mobile hardware. Improve oversize assets or long main-thread tasks where measurement warrants it | Record a baseline and budgets in CI or staging. For a public field target, use the standard good thresholds at the 75th percentile where enough measurement is available. Suggested starting goals are LCP ≤ 2.5 s, INP ≤ 200 ms, and CLS ≤ 0.1. [Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds) |
| Editorial quality and rights | Run a catalogue review for coverage, date/coordinate precision, broken links, relationship evidence, accessible alt text, and media credits. Decide who reviews corrections and what license applies to the source and catalogue distribution | Each released record and asset has documented source evidence. Reviewers can trace representative claims through the profile. A public correction contact and a withdrawal/correction workflow are in place |
| Operations and user support | Configure uptime checks for public reachability and a critical asset. Monitor startup errors and WebGL failures using a privacy-conscious approach. Document contact, alert routing, incident triage, and rollback | An alert reaches a named owner during a drill. The runbook covers restoring the previous release, identifying the deployed version, and investigating client failures without collecting unnecessary user data |

Make the public release decision after recording the results in a short release note. Keep the deployment choice, test date, build revision, remaining limitations, and rollback procedure in that note. See the [local release runbook](development-release.md) for the controls already available.

## P1 features with immediate value

| Feature | Suggested work | Acceptance criteria |
| --- | --- | --- |
| Shareable views | Define a versioned URL representation for record ID, map camera, time range, and filters. Restore it on load after checking parsed values against the catalogue and supported range | A copied URL restores the same place and date view. Unknown IDs and invalid values recover to a sensible default. Browser back and forward keep logical navigation |
| Search and catalogue browser | Add a browsable results panel with counts by type or region, keyboard-accessible sort, and explanations for records with approximate or missing geography. Support larger result sets as evidence and coverage grow | Users can find records with exact, approximate, or unavailable locations from the same entry point, including without WebGL |
| Playback and learning | Playback speed controls and scrubbing are implemented locally. Add curated tours with cited records and readable captions | Keyboard and touch users can seek or change speed. A tour step always links to its record and keeps manual filters in a predictable state when it ends. [Implementation handoff](project-history.md#p1-playback-controls) |
| Catalogue maintenance | Add a reviewable diff from an imported candidate to a curated record, identifiers such as Wikidata QIDs where reliable, and duplicate detection for IDs and aliases. Keep assertions and citations visible during review | A maintainer can approve, reject, or cite every proposed correction. Approved changes still go through tests and a versioned build. Repeated imports preserve existing reviewed data |
| Coverage and source quality | Expand underrepresented regions, traditions, people, and institutions. Add supported images and stronger source notes for approximate dates, places, or contested influence | Each new batch includes claim-level citations and an editorial note describing its coverage. Entrants with incomplete geography can be explored via search and timeline |
| Real record routes | Add canonical record URLs, useful titles and descriptions, and optionally prebuilt record summaries for link previews and indexing | Linked records open directly and retain a consistent canonical address across releases. Unknown URLs have a friendly recovery path |

A practical first product iteration combines accessible record browsing and shareable views. Both use the current catalogue and reduce reliance on map gestures. Add tours and focused editorial enrichment when these navigation paths are stable.

## P2 expansion with explicit triggers

- **Historical maps and influence journeys.** Introduce sourced boundaries, regions, or routes for specific eras when the data licenses, precision, and intended interpretation are clear. Validate how uncertainty is shown on both the map and profile.
- **Relationship exploration.** Build a directional relationship explorer for influence, authorship, and concept dependencies. Start with one-record neighborhoods and add path finding as the curated graph becomes dense enough to support it.
- **Localization and additional disciplines.** Expose translations and separate taxonomy where the source material supports them. Add physics, astronomy, or another field as a reviewed pilot using the same evidence model.
- **Personal collections or institutional editing.** Define the audience and access requirements before adding accounts, synchronization, user data storage, or a curator service. Evaluate simpler local bookmarks and Git-based editorial review first.
- **Database, search indexing, or a catalogue API.** Introduce persistence or a server-side index when measured catalogue size, release frequency, or multiple editing roles exceed the static build workflow. Keep date, place, source, and provenance semantics through any migration.

## Track progress

Use issue-sized tasks with an owner, priority, acceptance criteria, and links to the affected docs or tests. Keep proposed features and verified milestones distinct. Move a task into [Project history](project-history.md) when implementation and its acceptance evidence are available.
