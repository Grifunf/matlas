# Matlas user guide

## Open Matlas

Use the [README launch instructions](../README.md#open-on-localhost) to run from source or start the portable Windows package. The default local address is [http://127.0.0.1:4173](http://127.0.0.1:4173). The app bundles the map, catalogue, fonts, and images, so the open atlas can be explored offline. Opening a citation or image credit takes you to its external source. When you select an associated place, the profile’s **Sources** section updates to show the evidence for that location when available.

Matlas opens on a globe when WebGL is available. Drag to turn it, zoom to separate nearby sites or activate a marker to see a short profile. The amber ring marks the selected site. Choose **Read full record** for a larger reading view with images, historical context and sources. On wider screens, portraits sit beside the text. **Show summary** folds the record. Tap empty map space to dismiss the profile. A numbered globe marker groups nearby record and place pairs. Select it to pause playback and browse names, places and dates. Zoom to separate nearby sites. A single dot opens a record directly. Escape closes the list and returns keyboard focus to the marker. In People mode the number instead counts distinct people in each area.

Type in Search for suggestions. Curated results include the first associated non-birth location where available. A profile can have more places than the one displayed in search. Choose the dates at the bottom to unfold the timeline. Escape closes an open profile or timeline. Playback continues with the timeline folded. Play, pause, resume or replay from the round button beside the dates. Choose Close timeline in the chart header to fold it. Reopen the timeline to stop.

Choose **Explore** to filter by branch, period or type on the globe. The count shows active filters. **Clear filters** removes them. **Places and records** includes entries without a mapped location. Escape returns to Explore. Choose **Flat map** for layers and featured figures. The orbit icon beside Matlas returns to the globe. Each switch fits a fresh world overview and keeps the selected record, filters and dates. Without WebGL, the place list opens in the full workspace.

With the local collector, search by name or Wikidata ID. **Read full record** shows the available Wikipedia page image with a Commons link alongside the biography. Reviewed images take priority. People with supported lifespans appear on the timeline, including those without a mapped place.

In Flat map, the desktop layout places featured figures beside the map and the profile. The timeline spans the bottom. On a smaller screen the map and timeline stack. Choosing a search result brings its heading into view, and **View profile** jumps to the selected record from the map.

## Compare people across places

Choose **People** on the globe. Larger, warmer circles show more people. Each number counts distinct people with a visible mapped association in that group. A person with several locations can appear in more than one group. Zoom in to separate nearby locations. During playback, small bubbles show the name and portrait or initials of some people entering the current frame. Choose a count to pause playback and browse names and places. The list identifies everyone who arrived in that area during the current step. Escape closes the list. Choose People again to restore the usual markers.

Counts describe this catalogue and its coverage. A person with several locations can appear in several areas, so adding circles can double-count people. Birth-only and unmapped associations do not contribute. The groups change with zoom and viewing angle.

## Find a person, work, or place

1. Choose a featured figure to jump to the relevant dates and a documented location when available.
2. Use search for a full or alternate name, mathematical branch, or known city. Press **Ctrl K** or **⌘ K** to focus it, then use the arrow keys and **Enter** to choose a result and move focus to its profile heading. **Escape** closes the list, and **Tab** continues to the filters in Flat map.
3. Filter with **Branch**, **Period**, or **Type** to narrow the map and timeline. Selecting a search result or related record can clear incompatible filters so you can see it.
4. Open a record from a map label, an individual marker, a cluster list, or the timeline. Read **Why it matters** when available, and follow the sources or connections in the profile.

A record can have several dates and places. A lifespan is a biographical range, while a publication or discovery is a separate assertion. The profile’s associated dates and places provide more precise navigation for records with multiple entries. The highlighted place is the one shown in the profile’s location and source details.

## Work with the map

- **Move and zoom.** Drag the map to pan. Use the mouse wheel, pinch gesture, or the zoom buttons to change scale. The reset-position button recenters the map.
- **Open clusters.** Buttons with three dots represent nearby points. Activate one to zoom toward its records or open a list when the points remain close. Featured people have dedicated markers. Some names or bubbles are omitted at a given scale to avoid collisions.
- **Show contributions.** The sparkle button toggles significance bubbles on the map. A featured profile can explain the contribution in more detail.
- **Choose a basemap.** The layers menu switches between shaded relief, coastlines, and modern borders. Modern borders are geographic reference only.
- **See connections.** Turn on **Related places** from the layers menu or the profile’s connections section. Lines show currently visible related records in different places and follow the shorter span in longitude. The profile supplies the relationship context.

If the interactive map cannot start, **Places and records** takes its place. Open a place with **Enter**, **Space**, or a tap, then choose a record to open its profile at that location. Entries identify approximate regions and debated locations where the catalogue records them. **No mapped location** lists records without a mappable association. The list responds to the same category, date, and playback filters as the map.

## Work with the timeline

| Control | Effect |
| --- | --- |
| Drag the chart or use the timeline arrows | Pan the visible dates |
| Scroll over the chart or use the zoom buttons | Change the scale, from millennia down to years |
| Select an era band or choose a period | Apply that era and show its date range |
| **Select dates** | Click a year, drag an interval, or type the endpoints. Use `-300` for 300 BCE and `825` for 825 CE |
| **In period** | Show records whose relevant date range overlaps the selected interval |
| **Up to date** | Show records through the selected endpoint |
| Click a record or an overflow group | Open a record or choose from a crowded part of the timeline |
| **Full timeline** | Restore the whole timeline viewport while retaining the current date filter |
| **Reset view** (circular arrow on a narrow screen) | Clear the profile and filters and restore the default map and full timeline |

When the chart itself has focus, use **Left/Right** to pan and **+/-** to zoom. Tab to a chart entry and press **Enter** or **Space** to open it. Dates use BCE and CE with 1 BCE followed by 1 CE.

Open the timeline and choose **Select dates** for presets from Early civilizations to Modern era. Pick a period to filter the atlas and fit the chart to its dates. **All periods** clears the date filter and restores the full timeline. Activate **Select dates** with the keyboard to focus **From**. **Apply** moves focus to the chart. Opening an individual record from the timeline moves focus to its heading, and opening a group focuses its first entry. From a profile heading use **Tab** to continue through the profile to its sources, or **Shift+Tab** to reach **Close record**. Closing with the keyboard returns to search, the chart, or the place-list entry that opened it.

## Play a period

Choose **Continuous** for the usual accumulating view or **Century** to compare one calendar century at a time. Century playback clips the first and last intervals to the playable dates. For example, 100 BCE through 1 BCE is followed by 1 through 100 CE. The slider moves by century in this mode. Changing modes stops playback.

On the globe, initials briefly rise above areas where people enter the displayed interval. Each area previews one arrival at a time. Reduced motion hides these animations.

1. Zoom or pan to the span you want to explore, or choose an era.
2. Press **Play**. The playhead advances from the beginning of the playable span. The map reveals records as their dates or dated locations enter the elapsed interval. Upcoming entries on the chart are dimmed.
3. **Pause** holds the current year, **Play** resumes from it, and **Replay** restarts a completed run. **Stop timeline** restores the manual view. Selecting an individual record or changing the plotted dates also ends playback.
4. Use **Seek** to jump to a year before or during a run. Drag or tap the slider, or focus it and use the arrow keys to move one step and **Home** or **End** to jump to an endpoint. Seeking holds the chosen year. Use **Play** to continue or **Replay** at the final year.
5. Choose **Speed** to play at 0.5×, 1×, or 2×. The speed applies to the current and subsequent runs until you change it or choose **Reset view**.

A single-year or non-overlapping date selection does not provide a playable span. Seeking preserves the applied date filter and open profile. If the year stops advancing when the tab is in the background, return to that tab. Playback intentionally skips updates while the document is hidden.

## Read the historical evidence

Use map positions as references for the associated places. Approximate, regional, and debated locations need supporting notes, and many records represent activity across more than one place. Era boundaries and labels are broad navigation aids across regions.

Portrait captions distinguish a later depiction from an archival photograph where relevant. Some older figures are represented by a related work or have no known image included. Review the [catalogue guide](catalogue.md) for dates, places, and attribution.
