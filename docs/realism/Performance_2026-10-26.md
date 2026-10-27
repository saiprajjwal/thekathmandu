# Interactive rendering and collision optimization

The Basantapur camera (`?skipintro&d=14&el=42&q=balanced&diagnostics&stats`) exposed high triangle submission and repeated collision/surface work. All comparisons keep the balanced profile, all 500 pedestrians and the existing models/materials. These are local browser session measurements, not a Chrome performance trace or a promise for other devices.

Changes retained:

- Far city instances use smaller spatial batches, keeping all building transforms and geometry while allowing tighter camera culling.
- Proven-empty collision cells bypass detailed lookups. The proof conservatively includes generic buildings, detailed collider bounds and all intersecting walk-mask pixels; uncertain cells retain the original checks. New colliders, masks and streamed coverage invalidate proofs.
- Pedestrian repeated queries share exact-coordinate answers within a frame. Foot and stair triangles use finer lookup buckets with the same interpolation and ceilings.
- Traffic reuses an identical footprint result within one vehicle update. Swept collision, body clearance and intersection reservations remain enabled.
- Pedestrian spacing uses numeric cell keys to avoid repeated string allocation.
- Detailed characters outside a generously padded camera view skip animation and drawing, then resume with accumulated animation time on return. Population, model detail and all on-screen animation remain enabled.

Tests compare indexed floor and stair heights against brute-force exported geometry, check rotated buildings/wall/mask clearance and cache invalidation, preserve every far-building instance, and check character animation resumption. Full suite: 103 tests passing.

Experiments splitting near-house instances and merged landmark meshes were removed because additional draw calls outweighed their culling savings. No quality profiles, texture sizes, mesh detail, collision sampling density or population limits were reduced.

Recorded snapshots (separate sessions, same camera/detail; random actors and warm-up introduce variance):

| Metric | Before | After |
| --- | ---: | ---: |
| Median frame | 28.2 ms | 25.8 ms |
| p95 frame | 46.8 ms | 36.3 ms |
| Submitted triangles | 8.14 million | 6.66 million |
| Traffic CPU mean | 6.84 ms | 4.87 ms |
| Pedestrian CPU mean | 9.21 ms | 7.43 ms |

The improvement is measurable but modest; this does not establish sustained 60 fps on every device. No real-phone performance claim is made. Raw browser-visible snapshots are summarized in `Performance_measurements.json`.
