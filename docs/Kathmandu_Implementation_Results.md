> Latest continuation, 25 October 2026: ambient pedestrian spacing and varied flying paths, Pashupatinath proportion/collision correction, guarded compressed exports and exercised WebGL recovery are installed. Current verification: 46 passing tests, 109 release files. See `Kathmandu_Next_Work_Plan.md` for the completed batch and ordered remaining work.

> Latest update, 25 October 2026: the Basantapur finish pass adds filtered plaza paving, refined Gaddi surface normals, a historical photo-derived Maju finial adjustment and collision coverage for visible generic houses inside loaded districts. Installed verification: 33 tests pass. See `Basantapur_Completion_Report.md` for scope, evidence and remaining audit work.

# Kathmandu Valley 3D — implementation results

23 October 2026. Local development release; the architectural reconstruction is **not finished or survey-verified**.

The technical implementation below is installed in `Kathmandu_Valley_3D/web_app` and served at http://127.0.0.1:8000/. The static release is also mirrored to `web_export/proof_site`. Earlier releases are retained in `backups_release` outside the public directory.

## Implemented

| Area | Change | Verification and limits |
|---|---|---|
| Maintainable source | Recovered the running compiled application into readable application source and 15 maintained support modules; added dependency-free Node build/check/test/serve commands | Repeated builds produce identical manifests. This is recovered source, not recovery of the lost original authoring history. |
| Release hygiene | One current app entry; SHA-256 inventory; fingerprinted JavaScript, CSS and 28 GLB/binary models | 109 release files; approximately 66.10 MB on disk. Historical bundles are outside the public release. Disk size does not equal initial download size. |
| Blender export | Idempotent pre-export heritage rules, retired-object and baked-pigeon exclusions, source IDs, GLB extras and per-export source/triangle sidecars | Background data export succeeded and excluded 1,994 objects. Vehicle GLB export succeeded for 15 prototypes with unique source IDs. Large raw exports were **not** substituted for optimized release assets. Master was not saved by these jobs. |
| Units | Centralized 12 metres per world unit and geographic coordinate conversion | Round-trip/origin tests pass. No unsupported global rescaling of the scene. |
| Road routing | Split same-grade intersections, preserve one-way/layer/bridge/access/width metadata, reject pedestrian/private/no-motor routes | 1,109 of 3,265 road records matched back to source OSM segments. Remaining classifications retain their inherited uncertainty. |
| Vehicle safety | Measure model bounds; test body interiors and swept motion; junction reservations; separate nearby unconnected endpoints; road-width constraints; vehicle-to-vehicle clearance | Deterministic tests include simultaneous spawns, thin walls and ten simulated minutes. This is not certification of every junction in the valley. |
| Route completion | Park/wait at unresolved endpoints; recycle only away from the camera focus instead of visibly teleporting or permanently deleting vehicles | Synthetic soak verifies recycling and clearance. Queues can still form on imperfect/disconnected source roads. |
| Shared collision | Indexed generic building footprints, 1,699 conservative source-mesh envelopes, and legacy walk masks | Pedestrians, traffic and walking camera use the shared world. Source envelopes are conservative bounds, not exact architectural solids. |
| Ground view | Walking entry finds open space outside landmark bounds; source-derived platform/step surfaces; close camera clipping; safe movement; return to aerial view | Basantapur spawn and keyboard movement visually checked. 3,326 modeled surface triangles are supplied. A complete accessible pedestrian route network remains unfinished. |
| Pigeons | Keep flying 3D pigeons; remove baked ground birds; whole-circuit roof clearance, including narrow roofs between sampled angles | Math tests cover narrow roofs and source envelopes. Flight remains a stylized circular flock system, not naturalistic animal simulation. |
| People | Shared collision and grounding, keep detailed characters closer to the camera, correct opaque clothing handling, withhold one visibly clipping legacy shirt variant | Better rendering safeguards; remaining rigs, garments, groups and cultural variation still require art review. No claim that all characters are photorealistic. |
| Rendering | Preserve all city footprints and near replacements inside loaded districts; reduce unnecessary preloading; repair Balanced-profile selection; tune quality budgets | On-device frame telemetry added. Hidden tabs stop rendering. Adaptive quality respects explicit user choices and allows warm-up before stepping down. |
| Accessibility | Hide completed loader from accessibility tree; time slider speaks clock time and retains native keyboard behavior; focus panel entry/return; visible focus styling | Keyboard slider and native Comfort dialog tested in the in-app browser. Full independent screen-reader/device audit remains open. |
| Comfort/layout | Reduced camera motion, calmer activity, explicit quality control, walking controls, reconstruction notes, responsive header | Corrected the offscreen Comfort control at the actual 1,075-pixel window width. Mobile CSS is present; physical phone validation was not performed. |
| Recovery/diagnostics | Context-loss recovery notice and reload control, failed-zone messages, bounded error records, downloadable local diagnostics | No telemetry sent to an external service. Forced GPU-loss recovery was exercised in staging; a fixed-quality run retained camera and lighting settings. Cross-device validation remains open. |
| Serving | Loopback Node server, Brotli text compression, immutable hashed assets, ETags, missing-file and unsupported-method handling | HTTP checks confirm expected 200/304/404/405 responses and compression/cache headers. No public hosting/CDN deployment was requested. |
| Accuracy/content | Fifteen-landmark reference register, measurement plan, provenance inventory and reconstruction notes; remove unsupported “surveyed”/current-price verification wording | All unmeasured/unreviewed statuses remain honest. Visitor prices/hours are explicitly provisional. |

## Validation evidence

- Automated suite: **46 passing tests**, including a ten-minute simulated traffic run. See `automated-test-results.txt`.
- Syntax and landmark-ID checks pass.
- Local release integrity checks verify every manifest digest and local JavaScript/HTML dependency.
- Repeated deterministic builds compared byte-for-byte.
- HTTP integrity and server-header results are supplied separately in this output folder.
- Background Blender data and vehicle export logs are supplied separately. Vehicle source sidecar lists 15 unique prototype IDs; exported GLB nodes retain source IDs.
- Visual checks covered Basantapur walking, Pashupatinath navigation/material retention, Swayambhu navigation/streaming, the responsive header and Comfort dialog.

Own session telemetry commonly showed a median frame time near 16.6–16.7 ms in inspected desktop views, but streaming and shader compilation caused larger tail latencies and automatic detail reduction. The final recorded Swayambhu session selected Light detail and reported median 19.2 ms, p95 62 ms and p99 198 ms over 1,268 frames, with no recorded JavaScript/asset failures. These are local session observations, **not a controlled benchmark, guaranteed 60 FPS, Lighthouse score, mobile result or measured GPU memory**. The in-app browser shares the computer with Blender and other tasks. See the saved session diagnostics for actual conditions.

## Work still open from the audit

The original audit contains a multi-site reconstruction and art-production program, not just fixable code defects. These items have **not** been silently marked complete:

1. **Basantapur architecture:** finish independent reference validation of the revised Gaddi exterior and Maju finial, plus palace and Kumari Ghar details, temple silhouettes, guardians, struts, stairs and exact paving boundaries. Current geometry remains approximate.
2. **Pashupatinath and Swayambhu:** verify temple/stupa proportions, plinths, enclosure, ghats, bridges, riverfront/hill sections and individual shrines. The main Pashupati enlargement has been reversed using published height/map evidence; the surrounding gate, Nandi, shrines and ghats remain unapproved. Golden roof materials alone do not establish correct architecture.
3. **Other districts:** repeat independent site-specific architectural and material review for Patan, Bhaktapur, Boudha and the remaining sites.
4. **Characters and wildlife:** author and validate better nearby rigs/garments, natural group movement, local avoidance, articulated macaque animation and natural flock interactions beyond the new varied flight paths. Procedural/stylized figures remain in the release.
5. **Materials/light:** finish consistent UV scale, neutral daylight and dusk references, restrained material detail, and asset-level export normals. Runtime heritage polishing remains a compatibility measure until reviewed replacement GLBs are produced.
6. **Real-world evidence:** measured control points/elevations, dated multi-view photography and local heritage review. No verified survey or local reviewer sign-off was supplied; inventing dimensions would make accuracy worse.
7. **Release validation:** actual phone/integrated-GPU tests, longer district walks and busy-junction recordings, full keyboard/screen-reader review, GPU recovery checks on additional devices, exact third-party asset/garment license evidence and final historical/content review.
8. **Editorial features:** curated bilingual narration and photograph comparison still depend on reviewed content and licensed imagery.

The reference register, measurement plan and provenance inventory now make these dependencies explicit. A public “exact Kathmandu” or “all audit items complete” claim would be inaccurate.

## Restart and maintain

From `Kathmandu_Valley_3D/web_app`:

```
npm run check
npm test
npm run build
npm run verify-release
PORT=8000 npm run serve
```

Node.js 22 or newer; no package installation required. The server runs locally and must be restarted after a machine/session shutdown. Build into `dist`; keep raw Blender exports in a separate review folder until geometry, compression, materials, dimensions and appearance are checked.
