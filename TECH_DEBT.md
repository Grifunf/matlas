# Matlas technical debt and known limits

Keep unresolved engineering issues and verification gaps here. Link an actionable follow-up in [TASKS.md](TASKS.md) when there is enough evidence to schedule it. Record the observed impact and the condition for closing each item. Use the [roadmap](ROADMAP.md) for product ideas.

| ID | Observed limit | Follow-up and close condition |
| --- | --- | --- |
| DEBT-01 | Keyboard and simulated touch can reach a cited profile from the WebGL fallback. Screen-reader announcements and visual accessibility checks still need evidence | BETA-04. Verify search-to-profile and date-to-places-to-profile with a screen reader. Complete contrast, focus visibility, browser zoom, and physical touch checks |
| DEBT-02 | The production build passed headless Edge, Firefox, and WebKit checks on Windows. Browser zoom, Safari, and physical touch still need target evidence | BETA-06. Run the core paths on Safari and a touch device and record zoom, long source labels, and WebGL behavior. [Browser evidence](docs/project-history.md#p0-browser-smoke-matrix) |
| DEBT-03 | Compose configuration and the health command were verified independently. The full image has no recorded build or startup smoke result | BETA-03. Record the image revision, health status, and browser smoke evidence on a Docker-capable target. [Container history](docs/project-history.md#container-deployment) |
| DEBT-04 | A clean Windows run verifies static artifacts and their checksums. The release runner and staging host still need to be selected and exercised | BETA-01 and BETA-08. Run verification on the chosen runner and check hosting, headers, log handling, and rollback on staging |
| DEBT-05 | The repository has no recorded staging baseline for asset delivery, map startup, or playback responsiveness | BETA-09. Measure before setting budgets or splitting assets and rendering work |
| DEBT-06 | The Wikidata importer has fixture coverage for request and provenance handling. Live operation requires Wikimedia access and a maintainer contact | Verify a small live staging run when needed for CAT-01. Record the tested QIDs, response handling, and provenance without publishing the contact value. [Import workflow](docs/catalogue.md#optional-wikidata-staging) |
| DEBT-07 | The Ramanujan portrait’s Commons file record cites a U.S. public-domain basis. Reuse across the planned release territories still needs review | BETA-07. Confirm appropriate reuse or replace or withdraw the image before editorial sign-off. [Review sample](docs/project-history.md#p0-editorial-review-sample) |
