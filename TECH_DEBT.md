# Matlas technical debt and known limits

Keep unresolved engineering issues and verification gaps here. Link an actionable follow-up in [TASKS.md](TASKS.md) when there is enough evidence to schedule it. Record the observed impact and the condition for closing each item. Use the [roadmap](ROADMAP.md) for product ideas.

| ID | Observed limit | Follow-up and close condition |
| --- | --- | --- |
| DEBT-01 | The map needs WebGL. Search and timeline still work when it fails, and there is no dedicated browsable list of mapped places and their records | BETA-04 and BETA-05. Complete the documented keyboard and screen-reader journeys, including a date-to-record path with WebGL unavailable |
| DEBT-02 | Current automated browser evidence is Chromium-family desktop and mobile viewport coverage, including simulated touch for seek. Device and engine support remains unverified outside that scope | BETA-06. Record Firefox, Safari/WebKit, and physical touch results and document remaining platform limits |
| DEBT-03 | Compose configuration and the health command were verified independently. The full image has no recorded build or startup smoke result | BETA-03. Record the image revision, health status, and browser smoke evidence on a Docker-capable target. [Container history](docs/project-history.md#container-deployment) |
| DEBT-04 | Local checks cover the Node server and selected credential indicators. There is no recorded clean-runner release pipeline or staging verification of origin/CDN behavior | BETA-02 and BETA-08. Record artifact validation and verify serving, headers, and log handling on the chosen staging target |
| DEBT-05 | The repository has no recorded staging baseline for asset delivery, map startup, or playback responsiveness | BETA-09. Measure before setting budgets or splitting assets and rendering work |
| DEBT-06 | The Wikidata importer has fixture coverage for request and provenance handling. Live operation requires Wikimedia access and a maintainer contact | Verify a small live staging run when needed for CAT-01. Record the tested QIDs, response handling, and provenance without publishing the contact value. [Import workflow](docs/catalogue.md#optional-wikidata-staging) |
