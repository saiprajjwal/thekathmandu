> Latest art and route update: [clothing, guardians, shrine caps, surroundings and traffic fixes](realism/Heritage_and_clothing_release.md).

> Latest controls update: [exploration release](realism/Exploration_release.md). Walking, character and paving update: [report](realism/Walking_and_character_release.md). Physical-phone testing is deferred at the user's request.

> Latest release: see [25 October release report](Release_2026-10-25.md) for the completed loading, heritage-detail, character and responsive-control batch. Historical results below describe the earlier local-only batch. Physical-device and measured-survey acceptance remain open.

# Next work and progress — 25 October 2026

The next-work sequence has started. The completed batch below is installed on localhost and mirrored to the static proof site. No public deployment was requested.

## Completed in this batch

1. **Ambient movement:** continuous varied pigeon paths, direction-based banking/pitch and conservative clearance over the entire flight area. Main ambient pedestrians now reserve body space, sidestep/yield, respect stationary groups and walls, and avoid blocking people on separate levels. Scripted festival groups and animal anatomy still need their own art/behavior review.
2. **Pashupatinath main-temple proportions:** reversed the legacy 1.35× horizontal / 1.5× vertical artistic enlargement around the unchanged ground anchor. Model height changed from 36.36 m to 24.24 m; NTB describes approximately 24 m. Restored the earlier map-derived footprint. Doors, eaves and ornaments move together. Updated 24 collision envelopes and six exact stair-surface triangles. This is reference-informed correction, not a field survey.
3. **Export reliability:** active-scene isolation prevents unrelated selected Blender objects entering exports. The Pashupati adapter uses Blender's bundled compression, local batch origins and higher position precision. The browser decoder checks 189,822 positions and 92,449 triangles; checked position-extrema difference is 0.0000305 world units (about 0.4 mm), with valid triangle indices. This is a compression check, not a real-world accuracy claim. Promotion can be repeated without compounding geometry/data transforms.
4. **Recovery:** exercised actual WebGL loss/restoration in staging, including a controlled Balanced-quality run. The interruption notice appeared; rendering resumed after about five seconds, with camera and lighting settings retained and no recorded runtime failures. Generated environment lighting and composer buffers now rebuild after restoration. The explicit test control appears only with the diagnostics URL flag.
5. **Documentation:** corrected the blanket CC0 claim for all character/community assets. Individual garment/hair/texture rights remain under review. Updated site references and preserved rollback copies of app assets/source and the Blender master.

Installed verification: **46 passing tests**, syntax checks across 16 source files, release integrity across 109 files / 28 fingerprinted model-data assets, and a fresh localhost visual check without console warnings/errors in the inspected view. Synthetic tests and local telemetry do not establish performance or correctness on every device and route.

## Next, in priority order

| Priority | Work | Started / next concrete step | Acceptance evidence |
|---|---|---|---|
| 1 | Pashupatinath surroundings | Main-temple correction shipped. Next compare west gate, Nandi, secondary shrines, simplified roof slabs, courtyard, ghats and bridges with dated references. | Independent footprints/sections and fixed pedestrian/aerial reference pairs; no unsupported scaling. |
| 2 | Swayambhu proportions and terrain | **Started:** NTB references and source inventory compared. Generator includes thirteen spire levels, four eye faces and the eastern Vajra. Current modeled stupa height is 46.38 m; no independently supported height correction has been applied. | Establish dome/harmika/spire dimensions, verify hill and stair sections, then make supported geometry changes. |
| 3 | Broader character/wildlife art | Ambient spacing/flight shipped. Next audit near-camera garments, body scale, monkey anatomy/poses and scripted-group overlap. | Fixed close views plus recorded district walks; retain cultural variety without costume stereotypes. |
| 4 | Performance and accessibility | Recovery exercised; desktop header inspected at two widths. Next controlled device runs, physical-phone layout/input checks, longer busy-route walks and a full keyboard/screen-reader walkthrough. | Saved conditions, frame-time tails, streaming failures, input/focus results. No assumed phone or Lighthouse results. |
| 5 | Attribution and content | Provenance register remains open. Enumerate exact scans, image, hair and garment IDs; retain author/license evidence and reconcile credits. | Asset-by-asset records rather than family-wide license assumptions. |
| 6 | Remaining districts | Apply the same reference and acceptance process to Patan, Bhaktapur, Boudha and the other sites after the pilot's principal issues are resolved. | Site-specific source register, geometry/data consistency and visual checks. |

## References and evidence

- [NTB main temple complex](https://ntb.gov.np/main-temple-complex): approximate Pashupatinath height and architectural description.
- [PADT temple description](https://www.pashupati.gov.np/pasupatinath-temple/): roof, doorway and carving materials.
- [OSM temple way](https://www.openstreetmap.org/way/913170315): footprint basis in the bundled source snapshot. Its height tag was not used; it conflicts with the NTB description.
- [NTB Swayambhunath](https://ntb.gov.np/swayambhunath) and [pilgrimage descriptions](https://trade.ntb.gov.np/tourist-destination/pilgrimage-sites-2/): descriptive checks, not dimensioned plans.
- `next-pass-test-results.txt`, `next-pass-deployment.json`, `pashupati-master-update.json`, `pashupati-proportions-review.json` and the saved recovery diagnostics/screenshots accompany this plan.

Architectural approval, a physical survey, complete rights clearance and representative-device testing remain open. The reconstruction register continues to label those statuses honestly.
