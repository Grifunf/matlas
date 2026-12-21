# Matlas UI roadmap | Executive brief

22 December 2026 | Local product review

## Decision requested

Approve a focused usability and device validation round before public beta. Keep the globe as the primary local experience and retain the flat map and place list as alternatives. Defer a public launch commitment until staging, accessibility and performance evidence is available.

## What changed for readers

Readers can now filter, browse places and start playback without leaving the globe. Explore previously switched the entire workspace. It now leaves the camera in place unless the reader chooses Flat map. Playback previously required opening the chart. The first play action now takes one activation instead of two. This is a reduction in interface steps. Its effect on engagement has not been measured.

The preceding work added compact biographies, grouped markers, people counts, search context and century playback. Together with the two current changes, seven of the ten globe roadmap items from UI-05 through UI-06 have local implementations. That count measures scope delivered. It does not estimate remaining effort or release readiness.

## Where to invest next

| Priority | Proposed lead | Outcome required |
| --- | --- | --- |
| 1. Make map numbers understandable (UI-05h) | Product and design | Readers can explain why nearby entries and unique people differ, then identify a new arrival while paused. |
| 2. Unify typography, color and motion (UI-05c) | Design and engineering | Search, reading and time controls share a visual hierarchy. Rapid selections interrupt travel and reduced motion remains usable. |
| 3. Validate real-world use (UI-06, BETA-04, BETA-09) | Engineering and accessibility | Demonstrate core journeys on physical phones, keyboard and screen readers. Measure startup and interaction on staging. |
| Parallel editorial pilot (CAT-29) | Editorial | Review a small cohort of thin descriptions for concrete contributions, examples and sources. Keep opening summaries short. |

## Evidence and risk

The local test plan covers Explore and marker spacing at four widths from 320 to 1440 CSS pixels, chart and attribution clearance at three widths, and browsing without WebGL. Browser automation cannot establish physical touch comfort, real Safari performance or comprehension. Existing map counts reflect the coverage of 299 catalogue records. They cannot establish historical population or the relative importance of regions.

For the next review, record unaided completion and time to first sourced profile, correct interpretation of each count, successful century navigation and recovery from zero results. Establish a baseline before setting improvement targets. Assign a staging owner and demonstrate rollback before considering public release.

See the [delivery board](../TASKS.md), [design review](ui-review.md) and [public beta gates](../ROADMAP.md#p0-public-beta).
