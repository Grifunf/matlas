# Matlas design review

## Direction

Keep the planet and the large serif dates. They give Matlas a recognizable silhouette even at thumbnail size. Carry that identity through the entire journey. A reader should be able to follow a person from a point on Earth to a century, a contribution and a source without switching into a second dashboard.

Build around three visible landmarks. Put the wordmark and search at the top, the selected site on the globe, and a single time control along the bottom. Make the time control a usable scale, with a bright moving tick and distinct ends. On narrow screens bring Explore and People together beside it. Use one dark, high-contrast reading surface for secondary content. Reserve amber for time and selection, mint for actions and warm white for names. Keep the existing bundled fonts.

Two contemporary references informed this direction. [Webflow's 2026 design survey](https://webflow.com/blog/web-design-trends-2026) suggests expressive type and bespoke animation. Here, animate the date scale into the timeline. [Apple's adaptable controls](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) suggest reducing visual weight around the content. Use a fine illuminated edge and an opaque text area so a bright coastline cannot compromise reading. Preserve a static reduced-motion path.

## What was reviewed

Baseline 6ffce34. Reviewed the opening view, selected person, density, playback and flat workspace in browser captures. Exercised the production build in headless Edge with touch emulation and keyboard at 1440 by 900, 390 by 844, 320 by 640 and 844 by 390. Checked a marker, expansion, source access, search for Al Jabr, a long title and dismissal. The application's regression suite also covers WebGL failure. These are expert observations and browser checks. Physical-device ergonomics, assistive technology and task completion by first-time readers still need separate evaluation.

## Findings and delivery order

| Priority and task | Evidence | Change to test |
| --- | --- | --- |
| P0 UI-05e, reading | At 390 px the old sheet used 464 of 844 px. The manuscript occupied more room than the explanation. The selected site lost its visual identity. | Start with a short summary and an amber ring. Keep credits with the image on expansion. Return focus to the opener on keyboard dismissal. |
| P0 UI-05f, marker access | The CSS gives featured sites 18 px targets and clusters 12 px. Near Europe, tap areas compete even before zooming. | Group competing targets into a single chooser. Show names and places, support keyboard and touch, and preserve access to each member. |
| P0 UI-05b, navigation | Explore changes projection, opens the original multi-panel dashboard and fits a new camera. Filters are hidden behind this transition. The orbit icon alone gives little clue how to return. | Open a compact tool menu in place. Offer Flat map explicitly. Keep active filter count, Clear and a visible route to Places including unmapped records. Preserve camera on dismissal. |
| P0 UI-05g, time | At 320 px the chart covers roughly half the screen. Close floats near the People control. The slider, century and speed fight for the same row. The folded date looks like a caption. | Move Close into the chart header. Put Play, dates and one expansion control in the same strip at every width. Separate seeking from settings. Protect attribution and the keyboard focus indicator. |
| P1 UI-05h, discovery | On phones search expands over the header. Arrow-key users get names but no persistent orientation after navigating to a distant result. Density groups change as nearby places separate. Initials alone can be ambiguous. | Show place and period in search results where known. Distinguish source-only records. Let readers reveal a count explanation and identify arrivals on pause. Keep empty-result recovery one action away. |
| P1 UI-05c, visual consistency | The chart and workspace retain violet, lime, small all-caps labels and nested borders. Profile and chart entrances currently use similar short reveals despite different origins. | Consolidate color and type tokens. Remove redundant containers. Expand the chart from the date line and let a second selection interrupt camera travel. Check focus, contrast and reduced motion. |
| P1 UI-06, readiness | Software rendering and screenshots establish layout only. Rotation, the date line and the edge of the globe can change hit testing. | Test real touch hardware, 200% zoom, keyboard and screen-reader access, occlusion, offline recovery and frame times. Keep source links and attribution reachable. |

## Marker measurements

At the home view, count visible featured and cluster buttons with another button center less than 24 CSS pixels away. The sample found 13 of 22 at desktop width, 13 of 16 at 390, 7 of 10 at 320 and 13 of 15 in landscape. The DOM measurement excludes canvas-only points. It identifies crowded areas for testing. It does not by itself establish conformance. Check the size, spacing and exceptions in [WCAG 2.2 target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum). Simply enlarging every hit area would introduce overlaps.

## UI-05f follow-up

The default globe uses 34 px circular controls separated by at least 36 px between centers. Opening a group lists its record and place pairs, including multiple associations for one person. People mode still deduplicates by person. Inspect .artifacts/chooser-{width}.png alongside opening captures for the four review sizes. Keep the historical measurements above as the baseline.

## UI-05e evidence

The Al-Khwarizmi preview measured about 202 px high at both phone widths and 239 px at 1440. At 390 this leaves about 262 additional vertical pixels for geography. The full story keeps imagery, attribution, evidence and links inside a scrollable body. The close and expansion controls are 44 px high. The selected location is ringed only while the profile is open and the location is visible.

Run npm.cmd test to regenerate .artifacts/site-{width}.png and .artifacts/story-{width}.png. Compare summary height, site visibility, focus return and source access. Also check a long title, a record without a portrait and a record without a mapped place. Recheck the [interaction brief](map-first.md) and [task board](../TASKS.md) before the next change.
