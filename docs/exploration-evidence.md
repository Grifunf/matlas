# Local exploration journeys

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
