# Local exploration journeys

## Globe opening

UI-05 uses the production server and bundled map. The Edge regression in scripts/verify.mjs checks a full-width map, a folded timeline, no profile or label bubbles and no search popup on focus. It opens a featured site by keyboard, closes with Escape, checks focus return and repeats with the date line. Inspect the generated .artifacts/opening-{width}.png and .artifacts/site-{width}.png at 320 by 640, 390 by 844 and 1440 by 900.

Local review found the globe, dates and top actions clear at all three widths. The phone profile covers part of the globe until dismissed. A separate 390 px simulated touch check opened and closed a site, dragged the map without opening a record and returned from Explore. Physical-device performance, compact previews and more detailed globe comparisons remain open.

## Relationship lines across the antimeridian

MAP-03 opens Maryam Mirzakhani, toggles related places and verifies that the line toward the Seoul Fields Medal record leaves Stanford westward in both globe and flat views. The production browser check compared pixels before and after toggling at 1440 × 900 and 390 × 844. Captures are saved under `.artifacts/map03-*.png`. Geometry tests cover ordinary lines, both crossing directions, a start or end on the seam, two opposite representations of the seam and a 180° tie. `npm.cmd test` and `npm.cmd run verify -- --cross-browser` passed on Edge 159, Firefox 162 and WebKit 27.2.

## Profile reading and place state

Profile titles have more leading, image credits sit on a solid surface below each image, and citation rows are separated. Associated places expose the active choice visually and through `aria-current`.

The desktop regression confirms that choosing Atlanta on Du Bois’s profile marks it current, clears the Paris indicator and shows the Atlanta evidence. At 320 CSS px, the Al-Jabr profile passed the title, credit and overflow checks. The Al-Jabr and Nightingale report captures are `.artifacts/matlas-320-profile.png` and `.artifacts/matlas-nightingale-320.png`. `npm test -- --cross-browser` passed on Edge, Firefox and WebKit.

## Before and after the first interaction pass

The baseline was built from `5d05464` and served by the production Node 22.24.0 server. Edge 159.0.4402.72 ran headlessly on Windows with software WebGL at 1440 × 900 and 390 × 844. The pointer journey chose Emmy Noether and then Maryam Mirzakhani, dragged and wheel-zoomed the map, brushed a custom range and dragged the playback seek control. Raw results, driver, traces and screenshots are in ignored `.artifacts/` under `baseline`, `interaction` and `exploration.mjs`.

| Journey | Desktop elapsed ms, before → after | Phone elapsed ms, before → after |
| --- | ---: | ---: |
| Search to Emmy Noether | 519 → 650 | 358 → 429 |
| Switch to Maryam Mirzakhani | 744 → 487 | 434 → 492 |
| Map drag and wheel | 1854 → 1727 | 2221 → 1431 |
| Timeline brush | 1990 → 2479 | 639 → 627 |
| Playback seek | 1675 → 2226 | 659 → 732 |

Elapsed values include scripted input, browser automation and assertions. The map sample includes a fixed 350 ms observation window. With one run per viewport and software rendering, timing differences are descriptive. Map frames exceeding 33.5 ms changed from 20 to 22 on desktop and 35 to 29 on the phone-width run. The phone brush registered 0.177 total layout shift in both runs, including shifts following input.

The measured UI-02 target was to reveal both headings without a separate scroll on phone widths. Visibility immediately after selection improved from zero of two to two of two at 390 px and stayed two of two at 1440 px. Pointer search uses immediate scrolling in the stacked layout. The production regression suite also exercises keyboard selection and focus restoration, timeline dates and seeking, and place browsing with WebGL disabled.

## Responsive layout

The compact timeline keeps two control rows as dates and playback change. Stop stays in place and becomes available when a playback frame exists. The featured strip keeps its height when filtering removes every featured figure, and compact map attribution has its own space below the legend.

In the UI-03 journey capture at 390 px, the brush layout-shift sum fell from 0.177 to 0.022. The brush still applied a custom date filter and the slider still moved the playback cursor. The capture preceded the final compact map attribution adjustment. Raw results and screenshots are in `.artifacts/polish*`. The 320 px production assertions verify that filtering and seeking leave the chart at the same offset within the panel, that the long Al-Jabr title and image credit are visible, and that map attribution clears the legend. The browser suite writes `matlas-320-profile.png` and `matlas-320-timeline.png` to `.artifacts/`.

`npm test` passed on Edge 159.0.4402.72. `npm run verify -- --cross-browser` passed on the same build with Edge, WebKit 27.2 and Firefox 162.0.1. Firefox could not create even a blank page in the managed shell. The successful cross-browser run used the local shell outside that restriction.
