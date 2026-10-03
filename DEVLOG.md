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

## Phase 2, 2026-10-02: more of the valley

### Pedestrians
- Removed the bouncing "hop". Figures now have separate legs and arms, which swing in a vertex-shader walk cycle (one InstancedMesh, per-instance phase, gait and step rate). The step rate matches walking speed, and the gait fades out when someone stops. Turns are smoothed instead of snapping. Speeds are now 1.0–1.6 m/s.

### Six new detailed zones
| Zone | Raw | Web | Triangles (buildings · detail · landmarks · ground) |
|---|---|---|---|
| Thamel | 10.18 MB | 1.91 MB | 169 k · 41 k · 2 k · 7 k |
| Swayambhu | 7.63 MB | 1.56 MB | 120 k · 53 k · 10 k · 5 k |
| Patan | 17.66 MB | 3.35 MB | 291 k · 70 k · 20 k · 9 k |
| Pashupatinath | 10.26 MB | 2.04 MB | 160 k · 87 k · 5 k · 6 k |
| Boudha | 14.13 MB | 2.62 MB | 255 k · 46 k · 4 k · 6 k |
| Bhaktapur | 10.07 MB | 2.02 MB | 150 k · 54 k · 17 k · 5 k |

Budhanilkantha, Gokarna and Dakshinkali were exported too, but the Blender scene has no temple models there yet (only 4–9 k triangles of generic buildings). They are marked `needs-blender-model` and are not shipped.

Street graphs for every zone are now merged from the core, ring-2 and tile OSM caches (`build_streets.py` takes several files).

### Orphaned rooftop props
Water tanks, rails, solar panels and sheds were floating over squares and stupas, where the Blender builder had removed the buildings under them. `optimize.mjs` now splits rooftop props into islands and keeps only those with a building roof directly beneath. This removed 2 k–16 k floating triangles per zone (Boudha was the worst).

### Valley-wide city layer
- `pipeline/build_city_lod.py` turns OSM footprints into oriented boxes. Heights use the same 0.42-units-per-floor rule as Blender. The output is a 1.03 MB binary covering **73,402 buildings** in 19 chunks.
- At runtime (`world/CityLOD.js`) the boxes are drawn with one InstancedMesh per chunk, using the same window and night-light shader as the detailed buildings. A fragment discard hides them inside zones that are streamed in detail, so there is no doubled geometry or hard edge.
- Coverage depends on the OSM tiles downloaded so far: core, ring-2 and 18 of the 81 city tiles. Overpass has been slow and timing out. A new 4-server parallel downloader (`fetch_tiles2.py`) is running on the Mac. Re-run `build_city_lod.py` as tiles arrive.
- Mobile draws 45 % of the boxes. The altitude-based load boost is capped per profile (mobile 60, balanced 240, high 400 units).

### Coordinates verified (Nominatim / OSM)
Nyatapola, Bhaktapur Durbar Square, Dakshinkali (27.60526, 85.26349), Gokarna, Swayambhu, Boudha, Pashupati, Patan and Kathmandu Durbar Square are now `osm`. Budhanilkantha is still approximate because Nominatim had no match. The TIA runway is now centred on the OSM aerodrome on a 022° heading.

### Total streamed asset size
21 MB for all seven zones, the terrain and the city layer. Only the zones near the camera are loaded at any time.
