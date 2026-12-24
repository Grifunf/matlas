# A globe-first Matlas

A reader opens Matlas and sees the whole Earth against deep blue. Small points of light mark places. Dragging turns the globe. Choosing a point brings up its story. Dismissing the story leaves the reader where they were.

The dashboard preview on `ui/globe` demonstrated projection switching. Its permanent sidebars, expanded chart and automatic biography crowd the globe. Leave that layout behind for this redesign.

Explore opens filters and Places on the globe. Flat map is an explicit choice. Playback sits beside the date range and Close is in the chart header. UI-05e opens a compact preview on marker activation. UI-05f groups crowded sites and UI-05i adds place context in search. The [UI review](ui-review.md) records the baseline findings and remaining work on motion.

## Art direction - Earth at blue hour

Design the first frame from a blank canvas. Remove the dashboard grid, framed map, top bar, boxed logo and rows of pills. Let the planet occupy roughly 85% of the shorter dimension. Light one edge in electric turquoise and let the opposite coast fade into indigo. Use fine relief and a soft atmospheric gradient to suggest depth. Keep the sky clear of decorative particles.

Make time the signature element. Set the applied years in large, finely drawn serif numerals above a single luminous hairline near the bottom. A short amber tick travels along the line during playback. Activating the dates unfolds that line into the chart in place. Keep the digits steady with tabular figures and use a compact sans serif for actions.

On wide screens balance a small, widely spaced MATLAS wordmark at upper left with Search and Explore at upper right. On phones keep the globe above the date line and bring the actions within thumb reach. Give the active place a single bright ring. As the globe settles, draw a short leader from the ring to the name. Let the name become the heading when the reader expands the story. Remove the leader when the card closes.

Review the first frame in grayscale as well as color. The planet should draw the eye first, the date second. If a button or panel wins, simplify the composition before adding effects.

## UI-05 - The opening screen

Fill the window with one [WorldMap](../src/WorldMap.tsx). Fit the sphere between the top controls and the bottom edge, including phone safe areas. Leave empty space around its rim. Start still, with a neutral world overview and no highlighted biography.

Keep a small Matlas wordmark, Search, an Explore button and a compact year range at rest. Retain required attribution. Put Places, filters, map layers, legend, reset and the flat view inside Explore. Give controls accessible names, visible focus and generous touch targets. Keep the WebGL place list usable when the globe cannot load.

**First review.** Capture the untouched screen and the result of choosing one marker at 1440 x 900, 390 x 844 and 320 x 640. Check that the globe remains visible and draggable. No sidebar, label bubbles, profile, tour, tooltip or expanded timeline should appear on load, idle, hover, keyboard focus, pan or zoom.

## UI-05d - People through time

Let readers compare the same area across centuries. Keep counts behind People, pause when a reader opens a count and leave the clock visible when the timeline folds. Use a short rise and settle for initials as people appear. Suppress that motion with reduced motion enabled. Explain catalogue coverage in the [user guide](user-guide.md#compare-people-across-places).

## UI-05b - One surface at a time

| Deliberate action | What appears |
| --- | --- |
| Activate Search | A focused search field. Typing reveals matches. Choosing one moves to its place if known and opens its profile. |
| Activate Explore | A compact menu. Choosing a tool replaces the menu. Keep a filter count and a clear action available when filters hide everything. |
| Choose a marker | A short card with name, dates and one contribution. A shared site opens a chooser first. Expand for evidence and connections. |
| Activate the year range | A floating timeline with playback, date entry and filters. Collapse to the applied range with a pause control during playback. |

Support click, tap and keyboard activation. A drag ending over a point must never select it. Use a small anchored card on desktop and a bottom sheet on phones. Escape or Close returns focus to the trigger. Tapping empty map space dismisses the surface. Keep the camera, selected record, filters and playback intact on dismissal. A date change or a playback tick must never reopen a closed card.

In [App](../src/App.tsx), track the open surface separately from [store](../src/store.ts) selection. Keep the map mounted. Re-measure the [timeline](../src/Timeline.tsx) when opened, preserving the D3 transform guard and viewport. Include unlocated records in Places and search.

## UI-05c - Color and motion

Start with midnight blue space (#070F20), petrol oceans (#103552), muted jade land (#397770) and a fine cyan atmospheric edge. Try warm amber (#FFC36B) for the chosen point and time cursor. Pair color with a ring or shape. Use ivory text on dark solid controls. Check text and focus contrast over both land and sea.

Try a 180 ms fade with 6 px of travel for cards and a 450-700 ms eased turn toward a chosen location. Markers should brighten on activation. Let a drag interrupt a camera move immediately. A second selection redirects the camera from its current position. Avoid idle rotation, looping pulses and delayed input. With reduced motion, place the camera and surfaces immediately.

The globe uses amber for the selected site ring, chart cursor and date range. Playback keeps its cyan cursor. Site focus uses an amber outline against a dark backing. The chart expands from its bottom edge and the profile fades in over 180 ms. If navigation selects a record without a place during a camera move, the globe stops at its current position.

## UI-06 - Rollout evidence

Repeat the [baseline journeys](exploration-evidence.md) on the same hardware in globe and flat views. Record cold startup, frame times during drag and selection, missed frames and input latency. Check far-side markers, polar labels, date-line clusters and relationship lines, offline startup, WebGL failure and recovery to flat view. Verify keyboard and touch, zoom, zero-result recovery, playback while collapsed and profile dismissal at all three widths. Review the opening view before rollout.
