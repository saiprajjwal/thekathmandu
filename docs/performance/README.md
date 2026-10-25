# Kathmandu performance optimization — 2026-10-25

The runtime repeatedly scanned broad building chunks for each sample of each vehicle footprint. Cache refreshes every 750 ms amplified the stutter. A lazy 2-world-unit spatial index now selects nearby rotated building footprints, retaining the original narrow-phase checks and margins. Indexed neighborhoods are reused; changing the decoded city array invalidates the index. Exact numeric packing replaces string cache keys within a bounded coordinate range, with the original string format as fallback outside it. Cache resolution and capacity are unchanged.

Models, textures, public data, quality profiles, render settings, population limits, animation update frequency and collision sampling density are unchanged. No feature was removed. Detailed landmarks, walk masks, vertical clearance and swept vehicle checks remain active. The previous city visibility fix remains intact.

## Local browser observations

Same 1280×720 Basantapur view, `d=14&el=42&t=.42`, Balanced quality, same camera and environment lighting:

| Measurement | Before | Installed optimization |
|---|---:|---:|
| Median frame | 25.2 ms | 11.8 ms |
| 95th percentile frame | 320.5 ms | 13.6 ms |
| Mean CPU traffic section | 45.58 ms | 2.12 ms |
| Mean CPU pedestrian section | 10.02 ms | 3.13 ms |

The before capture covers 70 seconds / 1154 frames; the installed capture covers 14 seconds / 1088 frames. These are observations from this machine, not a controlled cross-device FPS guarantee. Crowd routes are randomized and renderer counters vary as animation proceeds. First-load shader compilation still produced a roughly 387 ms render outlier. Web performance tracing through Chrome DevTools MCP was unavailable; opt-in in-app CPU instrumentation was used instead.

A decoded-city microbenchmark using all 447,679 records and 12,000 deterministic queries near Kathmandu returned zero differences: 271.95 ms before versus 7.40 ms after warming the index (36.74× faster for these queries). Terrain bases were flattened for this comparison; full runtime terrain was tested in the browser. Separate repeated cache-hit measurements improved from about 76 ms to 38 ms for one million lookups.

High quality Pashupatinath: median 18.6 ms, 95th percentile 25.9 ms, 1000 ambient pedestrians, no reported errors. Walking entry succeeded with High quality and surface grounding active. Indra Jatra at night also loaded without warnings/errors; no before/after festival speed claim is made.

## Validation

- 49 passing tests, including an exhaustive rotated-footprint oracle over 3002 synthetic buildings and 1818 query points, chunk/cell boundaries, clearance heights, city-array replacement, erased buildings and numeric cache boundaries/fallbacks.
- Existing ten-minute vehicle soak, wall/vehicle clearance, pedestrian spacing, flight clearance, city visibility and heritage asset checks pass.
- Syntax checks pass for the application and 15 support modules.
- Release verification passes for all 109 files and 28 fingerprinted models.
- No changes under `public/`, presentation CSS or quality settings in this commit.
- Installed entry: `assets/application.9ca5465b09bd9b42.js`.
- Local release rollback: `backups_release/performance-20261025-135817/`.

Append `&diagnostics` to an exploration URL to see local CPU section means/maxima. This instrumentation is disabled on ordinary visits and sends no telemetry.
