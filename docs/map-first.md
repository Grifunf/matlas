# Map-first design brief

The opening view should feel like an atlas spread across the entire window. A reader can see where mathematics was happening, change the century and open a biography without losing the geographic context.

## UI-05 — A quiet world map

Try warm limestone land, muted blue-green water, faint hillshade, hairline borders and dark ink labels. Reserve burnt orange for the selected site and time cursor. Pair the selection color with a ring and a label. Keep controls on solid ivory surfaces with a fine edge and a small shadow. Use tabular numerals for years so playback feels steady.

| State | Desktop | Phone |
| --- | --- | --- |
| Explore | Float search at top left and a Filters button with an active count beside it. Leave the center open. Keep map controls and attribution clear. | One compact top row. Use a labeled filter button and a bottom date strip above the safe area. |
| Change time | Center a narrow floating strip near the bottom with Play, applied dates and an expand control. Expand upward into the D3 chart, era picker, typed dates and reset. | Expand into a bottom sheet with a visible close button. Keep typed dates and play controls reachable at 320 CSS px. |
| Filter | Open a popover anchored to Filters. Show applied values and a clear action. When closed, retain the count and any zero-result recovery action. | Open one sheet at a time. Preserve applied filters when switching to the chart or profile. |
| Read | Open a slim right panel with name, dates, contribution, places and sources. Keep the chosen point visible in the remaining map area. | Start with a short profile preview. Expand for citations and relationships. Return to the same map position on close. |

Use the existing initial selection to show a map cue. Open the full profile on deliberate selection. Keep Places and records without coordinates reachable from the resting view. When WebGL is unavailable, the place list becomes the main surface.

## First implementation slice

1. In [App.tsx](../src/App.tsx) and [styles.css](../src/styles.css), lift the existing controls above one continuously mounted [WorldMap](../src/WorldMap.tsx). Start with search, filters and a collapsible time strip. Let gestures pass through empty overlay regions.
2. Keep open-panel state local. Preserve [store actions](../src/store.ts) for selection, filters, viewport and playback. Re-measure [Timeline](../src/Timeline.tsx) after expansion and keep its programmatic transform guard. Collapsing the chart preserves the viewport and applied range.
3. Give each disclosure a name and expanded state. Escape closes the topmost surface and restores focus. Support touch and keyboard without hover. Respect reduced motion. Keep controls and attribution clear of the mobile keyboard.

Capture the current and proposed views at 1440 × 900, 390 × 844 and 320 × 640. Repeat the [baseline journeys](exploration-evidence.md) on the same build configuration. Verify search to profile, drag and brush, clear filters after zero results, playback while collapsed, unlocated records and WebGL failure. Record overlap, focus, contrast and interaction timings alongside screenshots.

## UI-06 — Globe experiment

Prototype a projection switch in the existing MapLibre view using bundled assets. Try an unlit globe against a deep blue background with a fine rim. Keep north up and the globe stationary until the reader moves it. Preserve the selected place, date and filters when switching views.

Compare both projections on the same hardware. Check that markers on the far side are hidden, selection brings a site into view, clusters and relationship lines cross the date line correctly, and polar labels remain legible. Test zoom, touch, reduced motion, offline startup and recovery to the flat map or place list. Record startup time, pan responsiveness and dropped frames. Decide the default only after reviewing these results against UI-05.
