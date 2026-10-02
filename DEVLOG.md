# Explore Kathmandu: development log

## Phase 1, 2026-10-02: architecture and first zone

### Protecting the master
- The master scene `kathmandu_valley.blend` was **not modified or re-saved** for this work.
- A copy was written with `save_as_mainfile(copy=True)` to `web_export/kathmandu_web_source.blend`. All web exports run in a **separate background Blender process** on that copy (`pipeline/blender_export.py`), so nothing in the open session changes.

### Audit of the Blender project (Wool Hollow scene)
| | |
|---|---|
| Objects / meshes / materials | 13,496 / 12,845 / 216 |
| Heaviest collections (tris) | KTM_OldCityDetail 5.85 M (shop-sign **text** alone 4.34 M), KTM_Rooftops 0.96 M, KTM_OSM_Buildings 0.46 M, KTM_Greenery 0.34 M, KTM_StreetLife 0.19 M |
| Textures | 4 images; nearly everything is procedural node colour, so the web uses flat PBR colours and **shader-generated** windows, lights and terrain detail instead of textures |
| Animation | Driver/follow-path based (traffic rigs, flags, planes). These don't export cleanly to glTF, so they are **re-implemented at runtime** from exported route data |
| Excluded from web | Shop-sign text meshes (4.3 M tris, unreadable at web distances), labels, hidden/replaced generic pieces, cameras, atmosphere volume |

### Zones (geographic chunks)
Defined in `pipeline/zones.json` as lat/lon boxes. There are ten: Kathmandu Core, Thamel, Swayambhu, Patan, Pashupatinath, Boudha, Bhaktapur, Budhanilkantha, Gokarna and Dakshinkali/Pharping. Each zone is split into an N×N cell grid per category (`buildings`, `landmarks`, `ground`, `detail`) so frustum culling works inside a zone.

### Export / optimisation pipeline
1. `blender_export.py zone <id>` walks the evaluated depsgraph (instances, curves, modifiers), clips faces to the zone box, merges by category, replaces the node materials with simple PBR materials (colour taken from each material's RGB node), splits the result into cells and writes the GLB.
2. `optimize.mjs` keeps one scene, drops UVs (untextured), welds and dedups, reorders and quantizes vertices, and applies Meshopt compression.
3. `build_streets.py` turns cached OSM ways into street and footway graphs for traffic, pedestrians and street lamps.
4. `build_manifest.py` writes the runtime streaming manifest `public/data/zones.json`.

### Measurements
| Asset | Raw export | Web (Meshopt) | Triangles |
|---|---|---|---|
| `valley/kathmandu-core.glb` | 34.46 MB | **5.96 MB** | 676,572 (buildings 358 k · detail 269 k · landmarks 49 k · ground 21 k) |
| `valley/valley-terrain.glb` | 1.16 MB | **0.26 MB** | 85,200 → 60,000 |
| `props/vehicles.glb` | 0.21 MB | **0.05 MB** | 15 vehicle meshes |
| JS bundle | | 177 kB app + 542 kB three (54 + 138 kB gzip) | |
| Street data (core) | | 97 kB | 200 road ways, 423 walk ways |

Runtime on the default "Balanced" profile: 150 instanced vehicles, 700 pedestrians, 80 pigeons, 1 aircraft, 16 cloud sprites, a 2048 shadow map and bloom.

**Not yet measured:** real FPS on actual desktops and phones. The build was verified in headless Chromium with a *software* GPU, where it renders correctly but slowly. A live counter is available with `?stats`. Measure FPS on a real device next.

### Runtime systems (src/)
- `core/`: state store and event bus, quality profiles with auto-detect and an automatic step-down below about 32 fps, coordinate mapping, and asset loading through `VITE_ASSET_BASE` (lets the assets move to a CDN).
- `world/`: time-of-day environment (sky, sun, moon, fog, stars, PMREM env), terrain with a height grid, zone streamer with movement prediction, patched materials, and street lights.
- `camera/`: orbit, pan, zoom and touch controls, WASD/QE flight, cinematic fly-to arcs, and a terrain clamp.
- `landmarks/`, `discovery/`, `tours/` and `experiences/` are all data-driven from `public/data/*.json`.
- `traffic/` and `life/`: instanced vehicles on OSM streets plus the Blender routes, crowds, pigeons, TIA aircraft and clouds.
- `audio/`: procedural Web Audio ambience (city, night, wind, birds, temple bells, horns). It only starts on user action and has a visible toggle.
- `ui/`: panels, cards, labels and toasts. It is responsive, and on phones the nav becomes a bottom bar and panels become sheets.

### What works in Phase 1
- Loading screen → aerial descent → "Explore Kathmandu / Enter the Valley" (with or without sound)
- Day ⇄ night with gradual transitions and a Sunrise → Night time control. Night adds lit windows, shopfront glow, street lamps, headlights, temple up-lighting and stars, and reduces traffic and crowds.
- Ten landmarks with fly-to and info cards (facts are kept conservative and list their sources, with `verified: false` until reviewed)
- 12 discovery points in the old city, with progress saved in localStorage
- Tours: "Old City Walk" (live); "Heritage" and "Sacred Valley" (preview, flying over terrain)
- Deep links: `?t=0.93`, `?skipintro&d=40&el=30&az=200`, `?landmark=nyatapola`, `?stats`

### Known limits / next
- Only Kathmandu Core is detailed. Other areas show the terrain with a procedural "urban fabric" tint as a placeholder.
- The edges of the core zone are hard; a low-poly valley-wide city LOD built from OSM footprints is planned.
- Coordinates marked `approximate` (Bhaktapur, Nyatapola, Budhanilkantha, Dakshinkali, TIA runway) need checking against OSM.
- Festivals, monsoon and RUDRA are defined in data (`status: planned`) but not built yet.
- The whole-city OSM tile rebuild in the master Blender file is still running (3/81 tiles at the time of this export). Zones should be re-exported after it finishes.
