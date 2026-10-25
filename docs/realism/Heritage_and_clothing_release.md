# Heritage, clothing and route review — 25 October 2026

## 1. People and clothing

The prior body-only test missed intersections between the shirt hem and cargo trousers. The revised standalone Blender pipeline tests against both meshes, adds 25 mm of eased clearance and up to 18 mm of length at the hem, and evaluates 17 walk poses with evaluated armature geometry. The sampled test reports no remaining penetration. Front and back renders at frames 0, 12 and 24 were inspected: the formerly jagged waist now has a clean hem. The existing rig, animations, shoes and texture resolution remain intact. This is sampled pose coverage, not a guarantee for every blend or viewing angle.

## 2. Sculptures and small shrine geometry

22 existing guardian placeholders receive seated carved-lion forms with paws, muzzle, mane, ears, recessed eyes and curved tail: two at Pashupatinath's west gate, eighteen beside Swayambhu stairs and two near its vajra. These are artistic refinements inside the inherited source footprints. They are not scan replicas. Plinths remain intact. Geometry is instanced per site.

79 coarse spherical shrine parts receive smooth ellipsoid geometry inside their original bounds: 72 at Swayambhu and seven at Pashupatinath. Selection checks the original 20-triangle/12-position connected component so nearby stems, roofs and plinths remain unchanged. The eastern Swayambhu vajra receives curved closed prongs and collar rings, replacing 260 source triangles while retaining its drum and source location.

## 3. Surroundings

Stone paving, stair risers, courtyard plinths and ghat walls use world-scale masonry courses. The overly corrugated legacy normal texture is suppressed only on near-horizontal and near-vertical masonry faces. Sloped temple roofs keep their original finish. Lower stonework receives subtle darkening; no river course, shrine footprint, stair rise or building height is relocated.

References checked: [Nepal Tourism Board Swayambhunath](https://ntb.gov.np/en/swayambhunath) describes the steep eastern stair and gilded vajra. [Pashupati Area Development Trust](https://www.pashupati.gov.np/pasupatinath-temple/) describes gilded roofs, silver/gilded doors and carved struts. [NTB main temple complex](https://ntb.gov.np/main-temple-complex) supplies context for courtyard sculpture. No reference imagery is redistributed as a texture. Exact guardian carving and shrine dimensions remain inferred.

## 4. District and collision checks

All 15 landmark destinations were requested through the desktop app. The completed session loaded their districts and drained the streaming queue with no recorded runtime failures or console warnings/errors. Some individual screenshots were taken before the hero queue completed; they are loading snapshots rather than architectural acceptance images. Pashupatinath and Swayambhu replacement counts were verified in browser diagnostics. Near zoom at Pashupatinath retained surrounding houses.

The route review exposed a background-traffic defect: a vehicle relocated to a new district retained its old last-safe position, causing repeated long-distance collision sweeps and stalls. Relocation now resets collision history, yaw, stopped state and old reservations, and respects vehicle road width. Retained roads preserve their safe state. An additional maximum sweep distance rejects impossible per-frame jumps immediately. Regression tests cover this exact transition, alongside the existing ten-minute traffic clearance simulation. The Patan-to-Bhaktapur transition was repeated successfully after the fix.

Validation: 78 passing tests, syntax checks across 26 source modules, integrity verification of 122 release files. Frame times include startup compilation and district streaming; they are not a physical-device benchmark. Physical phone testing remains deferred by the user. Other districts retain stylized buildings and approximate terrain transitions, and complete survey/provenance approval remains open.

## Reproduction

- Read-only inventory: background Blender opens the master with `pipeline/inspect-heritage-components.py -- inventory.json`; it never saves the master.
- Placement manifest: `python3 pipeline/guardian-placements.py inventory.json src/modules/guardian-placements.js`.
- Clothing: background factory Blender runs `pipeline/repair-character-fit.py -- original-people.glb output.glb report.json standalone.blend`. The original project character source is required.
- Geometry replacement tests decode the actual compressed release GLBs and confirm complete guardian and spherical-cap replacement while retaining adjacent geometry.
