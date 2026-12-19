# Matlas tasks

Work in [roadmap](ROADMAP.md) order within the user's scope. Pick the highest-priority ready task and resolve its dependencies before starting. Order ready tasks in the same milestone by what they unblock. Record the assignee in the task's handoff note when work starts.

Use **Ready** for scoped work with available prerequisites, **Queued** for work waiting on earlier tasks or further scoping, **In progress** for an active task, **Blocked** for work with a concrete missing prerequisite, and **Done** when the acceptance criteria have linked evidence. Add a row or a short section for new work. A task should fit a focused change. Split broad rows before implementation if they need separate deliverables.

## Open work

| ID | Milestone | Task | Status | Depends on | Acceptance evidence |
| --- | --- | --- | --- | --- | --- |
| BETA-01 | P0 | Select hosting and ownership | Ready | Maintainer input for host, URLs, owner, and publication authority | Record the proposed origin, staging URL, deployment owner, delivery channel, and rollback approach. Record the approved decision when available |
| BETA-02 | P0 | Add clean-runner build and artifact checks | Ready | Runner access for the first CI run | From a revision, run `npm ci`, `npm test`, dependency review, and artifact validation. Record the tested revision, Node version, artifact checksum, and results |
| BETA-03 | P0 | Smoke-test the Compose image | Blocked | Docker-capable runner or workstation | Run the [Compose procedure](docs/development-release.md#container-and-public-serving), verify container health, map asset delivery, and map, timeline, and profile in a browser. Record the engine, revision, and results. Required for beta if distributing the image |
| BETA-04 | P0 | Audit core accessibility journeys | Ready | Keyboard and screen-reader test setup | Record issues and pass/fail evidence for search-to-profile and date-to-record, including profile sources, focus, contrast, zoom, touch, motion, and announcements |
| BETA-05 | P0 | Make mapped records browsable without WebGL | Queued | BETA-04 findings | Browse records and their locations with keyboard or touch when WebGL is unavailable. Cover exact, approximate, and unavailable geography and verify that date filters apply |
| BETA-06 | P0 | Record a browser and device smoke matrix | Ready | Test access to Chromium, Firefox, Safari/WebKit, and a touch device | Record core-path results, target versions, and known limits. Include zoom, long names and sources, and maps with and without WebGL. Retest any navigation fixes before beta |
| BETA-07 | P0 | Review catalogue and publish a corrections path | Ready | Editorial reviewer and release owner for final sign-off | Record evidence for source and relationship claims, precision, alt text, and media rights. Identify a correction contact and document the correction or withdrawal path |
| BETA-08 | P0 | Verify staging serving, security, and rollback | Queued | BETA-01, BETA-02, BETA-03 if using a container | A tagged build serves over HTTPS with intended headers and cache behavior. Record patch and vulnerability reporting ownership and log retention. Restore the previous build in staging and record the result |
| BETA-09 | P0 | Measure staging performance | Queued | Running staging deployment from BETA-08 | Record target devices and cold load, WebGL startup, search, timeline, and playback baselines. Document budgets and any follow-up with measured evidence |
| BETA-10 | P0 | Exercise staging alerts and make the rollout decision | Queued | Applicable P0 checks above | A named owner receives a staged uptime or critical-asset alert. Record startup/WebGL triage, deployment details, test date, revision, remaining limitations, rollback, and the rollout decision |
| NAV-01 | P1 | Specify and implement shareable views | Queued | Stable catalogue browsing entry point from BETA-05 | A copied URL restores supported record, camera, time range, and filters. Invalid fields recover safely and browser back/forward preserves logical navigation |
| NAV-02 | P1 | Extend the catalogue browser | Queued | BETA-05 | Users can navigate counts and sort controls by keyboard and find records across location precision levels |
| LEARN-01 | P1 | Add a first curated tour | Queued | Stable browsing and navigation | Each stop includes a cited caption and a resolvable record link. Ending or leaving the tour restores the documented manual filter state |
| CAT-01 | P1 | Show Wikidata candidate diffs for curator review | Queued | Curator review requirements | Show proposed fields, provenance, possible duplicate IDs or aliases, and reliable external IDs. Repeat imports preserve published records |
| CAT-02 | P1 | Curate one underrepresented batch | Queued | BETA-07 priorities and source review | Publish a scoped editorial note and claim-level citations. Confirm records are discoverable through search and timeline even with incomplete geography |
| NAV-03 | P1 | Add canonical record routes | Queued | NAV-01 URL decisions | Stable direct URLs open their intended record with useful metadata. Unknown routes provide a recovery path |

## Completed local work

| ID | Milestone | Task | Status | Evidence |
| --- | --- | --- | --- | --- |
| LOCAL-01 | M0 | Ship the core local atlas and Windows package | Done | [Baseline and Windows package verification](docs/project-history.md#evidence-and-limits) |
| LOCAL-02 | M0 | Add playback speed and scrubbing | Done | Commit `61d5f81`. [Playback verification](docs/project-history.md#p1-playback-controls) |
| LOCAL-03 | M0 | Configure Compose and verify port mapping | Done | Commit `26de459`. [Compose configuration verification](docs/project-history.md#container-deployment). Full image verification is BETA-03 |
| DOC-01 | M0 | Establish the repository development workflow | Done | Root working docs linked from the [documentation index](docs/README.md). Local links, command names, and whitespace checked |

## Session handoff

Keep open handoff notes under the relevant task or in a linked evidence document. Record the current revision or files, the last verified step and its result, the specific blocker if any, and the next concrete action. Keep completed evidence short and link to [Project history](docs/project-history.md) for milestones.

- **BETA-03** — `26de459` passed Compose configuration validation for the default and alternate host ports. Compose startup could not reach Docker Engine in the Windows workspace. Next, run the image smoke test from the release runbook on a Docker-capable environment.
