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

## Phase 3a, 2026-10-11: the three missing temples (built in Blender)

New collection `KTM_Temples3` in the master scene. The earlier placeholder pieces (`BN_*` and the `DK_*` shrine parts) were moved to the excluded `KTM_ReplacedGeneric` collection rather than deleted.
- **Budhanilkantha** (`BNK_*`, about 400 objects): a walled compound with a south gateway, and a stone-rimmed pond with a bronze railing. In the pond, Vishnu reclines on Shesha's coils with the eleven-hooded canopy. Also an offering platform with lamps and marigolds, two corner shrines, a bell frame, trees and stalls along the approach.
- **Gokarna Mahadev** (`GKM_*`): kept the existing three-roofed pagoda and added a paved, walled courtyard with a ring of stone sculptures on pedestals (the temple is known for them). Also three small shrines, a sattal, lingams, ghats with two pavilions, and the Bagmati placed on the downhill side of the real terrain.
- **Dakshinkali** (`DKK_*`): moved to the verified OSM position (it was about 150 m off). It has a sunken court with a gilded railing and a red dais under a gilded four-post canopy. Also a bell row, a Ganesh shrine, a stair climbing the slope lined with stalls, a stream with a footbridge, and forest on both slopes.
- Everything that follows the ground is placed by ray-casting the actual `Valley_Terrain` mesh. `terrain_h()` uses flattened city "flats" and had buried trees by up to 6 units in the gorge.
- `blender_export.py` no longer calls `select_all` (it failed in background mode with the current file).
- The streamer clears the city layer only around a small rural zone's temple compound, not across its whole 2 km box.
- The city layer was rebuilt from 57 of 81 OSM tiles: **161,791 buildings**, 2.27 MB.
- `?q=mobile|balanced|high` forces a quality profile (useful for testing).

| Zone | Web size |
|---|---|
| Budhanilkantha | 0.12 MB |
| Gokarna | 0.16 MB |
| Dakshinkali | 0.14 MB |

All ten landmarks now have a detailed zone, and all three tours are live.

## Phase 3b, 2026-10-11: Dashain + crowd fixes

- **Jumping people:** the prayer-flag vertex flutter was being applied to the `Cloth*` materials, which are the clothes of the Blender-modelled people and bike riders, so their bodies bobbed. Flutter now applies to `Knit_Flag*` only. This was verified on the live site.
- **Crowds:** nine Nepali figure types (daura-suruwal with dhaka topi, Newar men in black topi, sari, haku patasi, kurta-suruwal, modern clothes, monks near the stupas, porters with doko). Walkers continue along the footway graph, and the crowd pool follows the camera instead of being rebuilt on every zone load.
- **Dashain** (`src/festivals/Dashain.js`, experience `dashain`, `?festival=dashain`):
  - Kites flown from roof terraces around the camera, on strings and swaying (80 on mobile, 200 on desktop).
  - Linge ping bamboo swings with a swinging rider, at Tundikhel (2), Jawalakhel and Bhaktapur.
  - Bazaar stalls lining the footways of Asan, Indra Chowk, New Road and Khichapokhari (260 stalls).
  - A goat market by Tundikhel.
  - Part of the crowd gathers at the bazaars, swings and goat market.
  - Everything eases in and out, and is removed when the festival is switched off.

## Phase 3c, 2026-10-11: Tihar + fixes

- **Flying-roof shards:** the prayer-flag flutter offset was in quantized local units, which the node scale (×28) blew up. The offset is now defined in world space.
- **Time bar:** redesigned as a compact pill (icon, clock, phase, gradient slider with ticks). It ignores the mouse wheel and releases focus so arrow keys and scrolling can't change the time. The header nav now sits on a translucent pill.
- **Caching:** data and 3D assets are revalidated on every load (`max-age=0, must-revalidate`), so updates appear immediately.
- **Tihar** (`src/festivals/Tihar.js`, `?festival=tihar`), regenerated around the camera:
  - Fairy lights along the rooflines of OSM buildings, using the city-layer boxes, with hanging corner strands. Themes are warm white, gold, multicolour chasing, or white with marigold.
  - Marigold strands over ground-floor fronts.
  - Flickering diyas on both sides of every footway.
  - Rangoli mandalas (procedural shader) at doorsteps.
  - Rings of diyas around the temples and discovery sites.
  - Around Basantapur this comes to about 14 k roof lights, 18 k diyas and 940 rangoli on the mobile profile.
  - Everything fades with night and with the festival level.

## Phase 3d — Tihar, the full festival
- `src/festivals/TiharLife.js`: Tihar bazaars (Asan, Indra Chowk, New Road, Khichapokhari) with garland/diya/sel-roti stalls and crowds; gamala (potted marigolds) and Laxmi paila at doors; deusi-bhailo groups; garlanded dogs (Kukur Tihar) and cows (Gai Tihar); crows on rooftops (Kaag Tihar); at night jhirjhire sparklers, charkhi spinners and GPU fireworks.
- `AudioSystem.firework()` / `cracker()` — rocket whistle, boom, crackle and firecracker strings.

## Phase 3e — Indra Jatra
- `src/festivals/IndraJatra.js`: Yosin pole with Indradhwaja at Hanuman Dhoka; Swet Bhairav's gilded mask with flowing jand; Indra displayed (arms outstretched, bound); dabali stage with Dasavatar dancers; Lakhey dancers and Pulu Kisi roaming Basantapur; Ganesh, Bhairav and Kumari chariots hauled with rope pullers and a dhime band along Basantapur → Makhan → Indra Chowk → Kel Tole → Asan (street-snapped), with crowds that follow; bunting across the route by day, dagin butter lamps at night.
- `AudioSystem.dhime()` / `bhusya()` — drum and cymbal rhythm near the procession.

## Phase 4a — Pashupatinath rebuilt
- Master Blender scene: new `KTM_Pashupati` collection built from OpenStreetMap footprints (scripts kept as text blocks `psp_*.py`, copy in `pipeline/pashupati/`): two-tier gilded main temple with silver doors, golden Nandi, Vasuki/Bhairav/Unmatta Bhairav shrines, Mukti Mandap, Budhanilkantha tank, bell, trishul, ~90 lingas, priests' houses, main west gate (two-storey facade with Shiva mural, lions), deep Bagmati gorge with ghat stairs and cremation platforms (Arya / Bhasmeshwar), riverside cream building, red balcony pavilion, river gate, 3 bridges, the 15 Shivalayas, stairway through Mrigasthali to Shiva temple and Gorakhnath, Panch Dewal, Bishwarup, Guhyeshwari (golden serpent canopy), Kailash shrines, Naropa/Tilopa caves, forest.
- Zone relief: a zone can ship a height grid (`relief`) — the terrain is cut out in that rect and `heightAt()` follows the zone's ground, so people walk down the ghats.
- `src/life/PashupatiLife.js`: burning pyres with flames and smoke (pyres take turns), evening Bagmati aarati at dusk (priests swinging brass lamps, drums and bells, seated crowd on the east-bank steps), sadhus by the Shivalayas, pilgrims queueing at the west gate, puja stalls on the approach, monkeys, Mrigasthali deer, incense smoke, temple bells.

## Phase 3f — Holi
- `src/festivals/Holi.js`: the Chir at Basantapur (cloth strips on three rings, burns on the full-moon night), abir powder clouds in Basantapur / Thamel / Patan / Bhaktapur / New Road (GPU burst pool), lola water balloons from the rooftops with splashes, colour stains on the squares, extra crowds, dhol rhythm.
- Crowd shader: `uHoli` splashes people with powder colours while Holi is on.

## Phase 5a — Old Blender people replaced
- The baked static crowds (Asan, Basantapur, Durbar Square, Indra Chowk, Patan, Taumadhi) and the Boudha kora rings were moved to `KTM_ReplacedGeneric` in the master scene; kathmandu-core, patan, bhaktapur and boudha re-exported.
- Their positions (`public/data/static-people.json`) now hold the new Nepali crowd: standing groups turned towards each other (`src/life/StaticPeople.js`, `Pedestrians.makeGroup`), and pilgrims walking the kora clockwise around Boudha.

## Phase 5b — Visual quality
- Procedural surface detail for exported materials (`CityMaterials.js` DETAIL): brick courses with mortar, roof tiles, wood grain, paving joints, weathered plaster/stone with rain streaks, textured grass/earth; fades with distance.
- Ambient occlusion (GTAOPass) on desktop profiles (`quality.json` `ao`).

## Phase 5c — Connecting the valley
- `pipeline/build_road_lod.py` + `src/world/RoadLOD.js`: valley-wide OSM road network (trunk → residential) as terrain-following ribbons between the zones, hidden inside streamed zones; mobile draws trunk–tertiary only.
- City layer density raised (balanced 1.0, mobile 0.55); +29.6k buildings so far from the ongoing tile fetch (Thimi/Bhaktapur east and gaps).

## Phase 5d — Blender materials in the browser
- Instead of baking, the master scene's procedural materials are ported to GLSL: the KnitPattern triplanar chevron (world space) and the Brick Texture (bricks, stone paving, roof tiles) with each material's exact scale/mortar/colour parameters (`public/data/blender-materials.json`, `setBlenderMaterials`). Includes bump from the pattern height and distance anti-aliasing. No extra download beyond a 7 KB JSON.

## Phase 5e — Phone controls
- `src/ui/Joystick.js`: thumb joystick (forward/back/sideways, analog speed), rise/descend buttons, double-tap to glide to a spot; touch screens only.

## Phase 6a — People
- `src/life/Pedestrians.js`: figures rebuilt with real proportions (lathe torso, tapered limbs, hands, egg-shaped head with eyes, nose, ears, brows), hair styles (short, bun, braid, ponytail, long, beard), dhaka topi, draped sari pallu / haku patasi shawl / dupatta / monk's robe, porter's doko with namlo; the walk cycle now bends knees and elbows and sways.

## Phase 6b — Kathmandu houses
- `pipeline/build_city_lod.py` (v2 records, 8 x Int16): the Blender scene's own houses (same footprints, heights and ground) inside its OSM tiles, OSM elsewhere; every house turned to face its street (nearest road; else the open narrow end); styles: painted RCC, unplastered brick/RCC frame, Newar, institutional; duplicates dropped; houses on landmarks dropped; old-city houses near the squares mostly Newar.
- `src/world/CityLOD.js`: modelled prototypes near the visitor (balconies with railings, parapet, stair room, water tanks, rebar, shop awning, Newar tiled roofs with eaves) and boxes further out, one facade shader for both (painted street front, raw cement/brick party walls, RC frame, aluminium windows with grilles/curtains, rolling-shutter shops with signboards, carved Newar windows and sanjhya, lit windows/shops at night).
- Zone exports skip KTM_OSM_Buildings / KTM_CityFill / KTM_Rooftops (the runtime also drops them from older GLBs): kathmandu-core 5.6 MB -> 2.4 MB.

## Phase 6c — Kathmandu Durbar Square to its real layout
- `pipeline/durbar/ktm_durbar.py` (text block in the master): existing monuments moved/rescaled to their OpenStreetMap footprints and turned to the square's grid (-12.5°); missing monuments built (Trailokya Mohan, Narayan, Gopinath, Kageshwor, Mahendreshwar, Tarani Devi, two Shiva temples, Maru Ganesh, Saraswati, Laxmi Narayan and Simha Sattal, Ashok Ganesh Dyochhen); Hanuman Dhoka palace courtyards (Nasal, Lohan, Mul, Mohan chowk and the east wings), Kumari Ghar and the L-shaped Gaddi Baithak built from their OSM outlines with courtyards, windows and tiled eaves; Lohan Chowk corner towers around the Basantapur tower. Old Gaddi Baithak / Kumari Ghar kept in KTM_ReplacedGeneric; backup `backups/kathmandu_valley_pre_durbar_2026-10-17.blend`.

## Phase 6d — Patan and Bhaktapur Durbar Squares
- `pipeline/durbar/osm_square.py`: footprints and a labelled map of a square from an Overpass dump; `pipeline/durbar/ktm_squares.py` (text block in the master; scripts now reach the Mac as files): Patan temples (were ~2.5x too big and up to 130 m off) moved to their footprints, Hari Shankar, Degu Taleju, Narsingha, Yog Narendra Malla column, Taleju bell, Chyasin Deval, Bhai Dega, Taleju Bhawani tower, palace courtyards (Mani Keshar, Mul, Sundari chowk), Bhandarkhal tank. Bhaktapur: Nyatapola and Bhairavnath moved ~75 m to Taumadhi and stood on the terrain (they were 20 m under it), Vatsala, Pashupati, Golden Gate set into the 55-window front, Fasidega, Chyasilin Mandap, Siddhi Laxmi, Krishna, Rameshwar, Badrinath, Kedarnath, palace with Mul Chowk. Trees standing in palace wings removed. Backup `backups/kathmandu_valley_pre_squares_2026-10-17.blend`.
- City layer `--prefer-osm`: full OSM footprints everywhere (Blender houses only fill gaps outside old towns); old towns (Kathmandu, Patan, Bhaktapur, Thimi) mostly Newar and unplastered brick; small footprints 1–2 storeys; houses touching a landmark dropped.
- Old-town streets drawn as brick paving instead of asphalt; Patan/Bhaktapur no longer treated as rural zones.

## Phase 6e — Pashupatinath, the street in front and the aarati
- `pipeline/pashupati/psp_houses.py`: the priests' houses / dharmashalas round the temple rebuilt from their OSM outlines (courtyard builder) instead of one lean-to block each.
- `pipeline/pashupati/approach.py` + `build_city_lod --extra`: ~120 narrow shop-houses lining the lane from Pashupati Sadak to the west gate and the north lane; puja stalls in front of them (awnings sloping to the lane); the lanes are pedestrian walks; the pilgrims' queue runs back from the gate along the lane.
- Aarati moved to the east bank opposite the temple (where it is held): three priests on platforms at the aarati ghat facing the temple, five-tier lamps, the crowd seated on the steps behind them (clear of the Shivalayas) and on the temple terrace across.
- Landmark mask per piece for merged meshes (Deopatan's houses were hidden by the Pashupati merged meshes' boxes); houses re-stand on a zone's relief when it streams in.
- Crowds: seated cross-legged pose for the shared figures (`aGait < 0`) and a saffron sadhu figure; aarati audience, sadhus and the gate queue use them.

## Phase 7 — people on open ground, Shivaratri, the three great sites (Oct 18)
- **Walk masks** (`pipeline/walkmask/`): per zone, a 0.06-unit raster of what stands on the ground (house layer, zone buildings, the walls of landmarks). Footways are cut where they run into walls; walkers never step sideways into a wall; people standing about in squares pick open spots and only walk there in a straight open line; static figures inside walls step out.
- **Maha Shivaratri** (`src/festivals/Shivaratri.js`): sadhu camps round dhuni fires, the packed courtyard and terraces, a double queue up the lanes, butter lamps and the temple strung with lights; flies to Pashupatinath at night.
- **Swayambhu** on its hill (relief patch, ~8 units high), the great east stairway with flags and statues, the stupa at its real size, Vajra, shikharas, monasteries, chaityas, forest (`pipeline/sites/swy_grand.py`).
- **Boudhanath** at its real size: mandala platform, prayer-wheel wall, plaza ringed by houses (`bdh_grand.py`); the kora rings moved onto the real kora.
- **Budhanilkantha** moved to its OSM position: compound on a level terrace, the sunken tank with the reclining Vishnu on Ananta (`bnk_grand.py`); houses filled round it.
- **Life round the sites** (`src/life/SitesLife.js`): monkeys at Swayambhu, pigeons that wheel round the stupas, butter lamps at night.

### Kirtipur (new zone)
- `pipeline/sites/kir_grand.py`: the hill as a relief patch (western knoll, eastern knoll, saddle; about +9 units), Bagh Bhairab (three-tiered temple in its walled court, siege weapons on the walls, pati, lamps), Uma Maheshwar on a high stepped plinth with its stair and stone elephants, Chilancho stupa with four corner chaityas and prayer flags, Kirti Vihar (Thai-style roofs), Saraswati and 61 OSM shrines and chaityas.
- Zone `kirtipur` (relief, streets, walk mask), landmark entry, `OLD_TOWNS` Newar style for the town, OSM houses added to the house layer, SitesLife: people in the Bagh Bhairab court and round Chilancho, pigeons, lamps, light strings from the stupa.

### Madhyapur Thimi (new zone) and Sindoor Jatra
- `pipeline/sites/thm_grand.py`: Balkumari, the three-tiered temple on its brick plinth in the brick-paved square at the junction of Purano Thimi, gilded struts, doors and banner, the peacock column, Digu Bhairav, lamp pillars and bell; Balkumari Pokhari and Wammune Pukhu as stone-stepped ponds; the dhunge dhara; six potters' yards (rows of pots, jars and pitchers drying, straw-and-ash kilns, wheels under awnings); 29 OSM shrines. The old generic Balkumari and square retired.
- Zone `thimi` (streets, walk mask), landmark entry, Thimi as an old town in the house layer (OSM houses), SitesLife: people in the square, potters at the yards, pigeons, lamps.
- `src/festivals/SindoorJatra.js` (experience "Sindoor Jatra"): khats carried, swung and spun round Balkumari by teams of bearers, vermilion clouds, everyone and the paving turning red (`uSindoor` in the crowd shader), dhime drums.
- House layer rebuilt with the OSM tiles fetched since (259k houses); landmark mask regenerated from the master; all walk masks rebuilt.
- Fix: festival layers (Holi, Dashain, Indra Jatra, Tihar) pushed plain `{c, r}` squares that the rectangle squares code could not read; `Pedestrians.prepSquare` converts them.

### Bhaktapur: Dattatreya Square and Pottery Square
- `pipeline/sites/bkt_east.py`: Tachupal Tole paved; the three-tiered Dattatreya temple on its high plinth with the wrestlers on the stair, kneeling Garuda, conch and discus pillars; the two-storey Bhimsen temple with its open ground floor, lion pillar and the conduit behind; Salan Ganesh and the Ganesh pond; the Pujari Math and the brass and bronze math from their OSM outlines, the peacock window on the lane; Pottery Square with Jeth Ganesh, a Vishnu shrine, rows of drying pots, kilns, wheels.
- Landmarks "Dattatreya Square" and "Pottery Square"; SitesLife: people and pigeons in Tachupal, potters at work.

### The whole valley connected
- `pipeline/osm_extract.py`: the valley's buildings (449k) and roads (43k ways) from the Geofabrik Nepal extract (Overpass tiles only covered the centre); the house layer now covers the whole valley floor and its edges (448k houses, 7.2 MB), the road layer every road class from trunk to residential (27k ways).
- `pipeline/build_urban_tex.py` + terrain shader: the city ground under and between houses comes from a built-up mask of the real houses and roads (urban.png), instead of circles of painted fake roofs; fields, forest and rock beyond.
- Walk masks rebuilt.

### Film mode (reels and YouTube)
- `src/film/Film.js` + `public/data/film.json`: a cinema camera for promo films. `?film=studio` lists every place's shots with checkboxes (reels 9:16 at 1080×1920, YouTube 16:9 at 1920×1080, one file per shot or each place joined into one film, titles on/off, 30 or 60 fps); `?film=<place>[:<shot>]&aspect=9:16|16:9|both[&reel=1][&preview=1][&ss=1.5]`.
- Shots are camera paths (keys or orbits, points as Blender [x, y, h] or {r, a, h|z} round the place), lens in mm, depth of field on the subject, time of day (with timelapse), festival, settle time.
- Rendering is frame-exact: the whole world steps 1/fps per frame, supersampled, then encoded with WebCodecs (H.264) into MP4 (mp4-muxer) and downloaded; place name in English and Nepali, end card with the site address.
- Depth of field from the frame's own depth buffer (golden-angle gather), a film grade (warm highlights, lifted blacks, vignette, grain, dips to black).
- Every shot checked in the browser frame by frame (house layer and zone meshes tested along each camera path, top-down maps of each site) and reframed where a house, wall or plinth was in the way; cameras snap to the zone's real paving and are lifted out of plinths.
- Films of many places (`films` in film.json, `?film=movie:kathmandu`): "Kathmandu" (98 s, the whole valley, a place caption at each new site) and "Kathmandu Durbar Square". Kathmandu Durbar Square close-ups: Maju Dega, the Shiva-Parvati window, Basantapur tower, Taleju, Kasthamandap; Patan's Krishna Mandir; valley dawn and night.

### Temple close-up detail
- `pipeline_scripts/ktm_detail.py` (in the master .blend): every pagoda in the valley (30 temples from the older builders, the new site builders' Balkumari, Bagh Bhairab, Uma Maheshwar, Changu, Gokarna, Pashupati) gets carved roof struts in place of plain beams (a deity standing on its vahana, raised arms, aureole, gilded crown, bracket and capital, gilded where the temple's struts are gilded), latticed windows (recessed panel, grid of bars, the long Newar lintel and sill), and bells hanging all along the eaves. Nine zones re-exported (Thamel now leaves its generic houses to the house layer like the other zones).
- Rafters under the eaves of 103 temple roofs (common rafters on all four sides, hip rafters to the corners, the wall plate), so the underside of a roof reads as timber from below.
- Shiva-Parvati Dega: the famous upper window, with Shiva (red shawl, matted hair) and Parvati (yellow, gilded crown) leaning out over the sill and watching the square, in a carved frame with lattice panels.
- Temple doors: the middle window of each side of a temple's ground storey is now a doorway (two red leaves with brass studs, jambs, the lintel with its long ears, a stone threshold) under a gilded torana with a red heart; 164 doors on 41 temples.

### The Himalaya
- `pipeline/build_himalaya.py` + `src/world/Himalaya.js`: the range north and east of the valley from real elevation data (AWS terrain tiles, fetched on the Mac): Ganesh Himal, Langtang Lirung, the Jugal range with Dorje Lakpa, Gauri Shankar and the Rolwaling, Everest far to the east, and the green hills between; a 646×251 grid (440 m), true heights with the earth's curvature and refraction, so from the valley floor the peaks stand just over Shivapuri as they do in life. Snow from height and slope with a ragged snow line, rock, alpine meadow and forest below, haze that thins with altitude and leans to the sky's blue on clear days. Film shots: "The Himalaya at sunrise" (rising over Shivapuri) and "Ganesh Himal over the city" (telephoto), in the intro and Kathmandu films.

### Plan your visit
- `public/data/visit.json` + landmark cards: for all 15 landmarks, tickets (foreigners, SAARC, Nepalis), hours, best time and festivals, how long to allow, etiquette and getting there, with the date the prices were checked and their sources (news reports and visitor guides, October 2026).

### What's on in the valley
- `public/data/festivals.json` + the Experiences panel: the festival calendar from today through 2027 (Dashain, Tihar, Chhath, Haribodhini Ekadashi, Yomari Punhi, Losars, Maha Shivaratri, Holi, Ghode Jatra, Bisket Jatra, Sindoor Jatra, Buddha Jayanti, Janai Purnima, Gai Jatra, Janmashtami, Gokarna Aunsi, Teej, Indra Jatra), with "On now" and "In N days", the main day, where it happens, and buttons to switch the festival on in 3D (where one is built) and fly to its place. Dates from Hamro Patro and CalendarLabs; lunar dates worked out by hand are marked approximate.

### Search and minimap
- `src/ui/MapSearch.js`: search ("/" or the magnifier) over the landmarks, detailed areas, coming festivals and found discoveries, in English or Nepali, keyboard friendly; picking a festival switches it on in 3D where it is built and flies to its place. Minimap (on by default on desktop, "Map" button on phones, "M" to toggle): the valley's real built-up area, the detailed areas, the landmarks, the camera and its view; tap to fly there.

## Realism pass — proof at Maju Dega (preview branch `realism-proof`, not live)

- **Hero assets.** Landmarks tagged `hero=<id>` in Blender skip the merged zone export and ship as their own GLB
  (`pipeline/blender_export.py ... hero majudega`) with real UVs and PBR textures; `WorldStreamer` loads them with their
  zone (`zones.json → heroes`). First hero: Maju Dega, Narayan Mandir, Trailokya Mohan and the Basantapur paving (2.5 MB).
- **Materials.** Poly Haven CC0 scans (brick, herringbone paving, clay tile, weathered and carved timber, lime plaster),
  AO baked into colour, each map normalised to a typical real colour; face-aligned UVs at real-world scale
  (`pipeline/realism/ktm_pbr.py`). `optimize.mjs` keeps UVs for textured materials and re-encodes textures as WebP
  (1024 colour / 512 normal+roughness; `--tex 512` for crowds; `--merge` joins hero draws).
- **Maju Dega rebuilt** (`ktm_majudega.py`): nine-stage brick plinth with the east stair; three tiered roofs with
  tiled slopes, timber fascia and soffit, exposed rafters and tiled hips (the old slab roofs floated half a storey high
  and 30 m wide). Sphere lions and white eave bulbs retired to KTM_ReplacedGeneric; OSM street ribbons removed from the
  square so the paving shows.
- **People.** `build_people.py` makes 8 rigged MakeHuman/MPFB characters (CC0 skins, hair, everyday clothes; game-engine
  rig; keyed walk and idle; ~15k tris each; 3.5 MB). `RealPeople` draws the nearest ≤32 crowd members (≤20 on mid
  profiles, none on low) as skinned characters within ~110 m and hands them back beyond; crowd figures now true scale
  (1.70 m, was 2.6 m); nobody is drawn within ~4 m of the camera.
- **Light.** Sun shadow map hugs the camera (≈14 units across at street level, ~8 cm texels) with texel-scaled normal
  bias; a little more sky fill; valley haze raised to a believable ~15% at 5 km.
- **Shiva-Parvati window** (`ktm_shivaparvati.py`, `build_figures.py`): the primitive figures (sphere heads, box
  bodies, twice life size in a 4.8 m window) replaced by life-size MakeHuman figures of Shiva (saffron, topknot) and
  Parvati (red), posed leaning on the rail, in a 1.8 m carved timber window; the house gets the PBR brick and timber.
- **Broken temple check:** a scan of every temple for roofs detached from their tiers found only Maju Dega (its three
  roofs had been replaced by a generic set floating half a storey high); fixed by the rebuild above.
- **Durbar Square rollout:** every landmark in the square (Taleju, Kasthamandap, the Hanuman Dhoka palace courts,
  Nau Talle, Gaddi Baithak, Jagannath, Kaal Bhairav, the towers and shrines; 1,389 parts, 125k tris) moved to a second
  hero file (`hero-durbar.glb`, 5.2 MB) with the PBR library, now including lime plaster for the palace, granite for
  stone shrines, vermilion and Bhairav's paint. Low-sun sky fill keeps shade readable.
- **Temple roofs** (`ktm_roofs.py`): 38 roof slabs across the square rebuilt as Newar roofs: tiled slopes, a timber
  fascia board on the eave, timber soffit underneath (no more tiles on the underside), raised tiled hips. Originals kept
  as `*_slab` in KTM_ReplacedGeneric.
- **Trees** (`build_tree.py`, `ktm_trees.py`, `src/world/Trees.js`): the sphere-canopy trees of the core zone replaced
  by one realistic broadleaf tree from Poly Haven's CC0 Jacaranda: decimated trunk, the 2.4 M-triangle leaf mass
  rebuilt as ~1,000 alpha-cut leaf cards rendered from its real leaves (0.73 MB GLB). 153 trees (canopy clusters
  merged into crowns), sized from the crowns they replace, instanced per 24-unit cell; wood drawn within 70 units only.
- **Kaal Bhairav:** the primitive statue (10 m tall, sphere head, cylinder arms) replaced by a real photogrammetry
  scan of the Kathmandu Durbar Square Kaal Bhairav, "kal bhairav kathmandu" by Raj Bikram Maharjan, CC BY 4.0
  (Sketchfab / Zenodo 10.5281/zenodo.10243127): oriented from its surface normals, scaled to the real ~3.7 m figure,
  decimated 102k -> 36k triangles, unlit scan material made lit, set on a low stone base with a dark stone back so
  the open shell reads as a solid stele. Credited in About.
- **Kaal Bhairav and Seto Bhairav, as they stand** (`ktm_bhairav_setting.py`, `ktm_seto_degu.py`): photographs on
  Wikimedia Commons show the two side by side facing the same way, Seto Bhairav's palace wall looking across to the
  Taleju bell (grid west). Kaal Bhairav's scan and shrine (stone pillars, red valance, three small spires, lamp rail,
  guardian lions) turned to face grid west. Added the missing Degu Taleju palace block between Gaddi Baithak and Nasal
  Chowk (three storeys, carved windows, red valance), Degu Taleju's three roofs rising from it, and Seto Bhairav: the
  gilded mask (a relief from Nirmal Dulal's CC BY-SA 3.0 photograph) in an arched recess with carved posts, opened
  lattice doors and stone steps; credited in About. Two generic city houses that stood in the open square there are
  dropped at load (`data/city-erase.json`).
- **Basantapur** (`ktm_basantapur.py`): the square as it is used: a three-step brick platform (stone-edged top) where the
  generic kiosk stood, souvenir sellers along the south and east sides and under the tower (trestle tables with cloths,
  ground spreads of singing bowls, brass statues, khukuris and beads, thangka racks, shade umbrellas), stone bollards
  along the street edge and cast-iron lamps. The 55 placeholder pigeons were 1.3 m birds; now 0.3 m and grey.
- **True heights.** Taleju stood 67 m (real ~37 m) and Nau Talle, Degu Taleju and Trailokya Mohan were taller than it.
  Scaled about their bases: Taleju 37.7 m, Nau Talle 33 m, Degu Taleju 32 m, Trailokya Mohan 24 m (their offerings and
  the film shots follow). Temple eave bells halved to ~25 cm.
- **Stone lions** (`ktm_lions.py`): the scanned Durbar Square lion (shared mesh) guards the Shiva-Parvati temple steps
  and replaces the placeholder lion pair on Nyatapola's stair.
- **Other sites** (`ktm_sites.py`): Patan (898 parts), Bhaktapur (994), Pashupatinath (196), Boudha and Swayambhu get the
  PBR library and Newar roofs (50 more slabs rebuilt) and ship as hero files per site (1.4–3.9 MB each); stupa domes
  and terraces use a new low-contrast whitewash. Their zone files shrink accordingly.
- **Trees beyond the core** (`ktm_trees_sites.py`): 4,446 more sphere-canopy trees (Swayambhu's forest, Mrigasthali,
  Patan, Bhaktapur, Boudha) become the instanced realistic tree. `Trees.js` draws the nearest cells first within a budget:
  wood for the nearest 90 trees (within 70 units), every leaf card for the nearest 350 (within 170), then a light
  crown (one leaf card in ten, enlarged) to 420 units; loads near any tree. (Swayambhu's forest drew 77 M triangles
  with plain distance ranges.)
- **Standing crowds** (`StaticPeople`, `SitesLife`, Pashupati audience): the nearest standing or walking group members
  (half the rigged-character budget) are drawn as rigged MakeHuman characters too; seated or posed figures stay as is.
- **City houses:** plaster and paint weather (patchy fading, rain streaks from parapets and slab edges, fine grain).
- `optimize.mjs` keeps the "Wool Hollow" scene by name (a 9:16 framing scene made it pick the wrong one).
- **Red eave cloths** (`ktm_valance.py`): every hero roof's eave board (379 across Durbar Square, Patan, Bhaktapur
  and Pashupatinath; 4.2 km of eave) becomes the pleated red cloth valance Newar temples and palaces carry, with a
  ruffled, scalloped hem and a cream binding along the top (~104k triangles in all). Boards kept in
  KTM_ReplacedGeneric. The oversized gilt bells hanging in the temple offerings meshes shrunk to real size too.
- **Nyatapola** (`build_guardians.py`, `ktm_nyatapola.py`): the stair guardians up the west face in carved stone:
  the wrestlers Jayamal and Phatta with clubs and the goddesses Baghini and Singhini (MakeHuman bodies posed and
  frozen into stone), sculpted elephants with saddle cloths, the scanned lions, and horned sardulas; each pair
  mirrored. The temple had no stair: a 74-step brick flight now climbs between them from the square to the door.
- **Nau Talle** (`ktm_nautalle.py`): latticed timber bay windows (sanjhya) with hoods, bracketed sills and corner
  posts on three faces of its upper floors, and the wide gilded royal viewing window halfway up toward Basantapur.
- **Kumari Ghar** (`ktm_kumarighar.py`): all 66 windows carved: moulded frames, the Newar lintel and sill running out
  in wings, crests, fine lattices; the top floor's outer windows project as bays, the central front window is
  gilded, and the entrance has a gilded torana and a pair of white stone lions.
- **Prayer flags** (`ktm_prayerflags.py`): Swayambhu's and Boudha's 0.85 m flag boxes became 8,900 real cotton flags
  (24 x 30 cm) packed along their cords in the five colours, each turned a little by the wind.
- **Stupas** (`ktm_stupa.py`): a painted-eyes texture (brows, heavy lids, irises looking down, third eye and the
  vermilion curl) on all four harmika faces at Boudha and Swayambhu, and thirteen gilded rings up each spire.
- **Red eave cloths beyond the main sites:** 118 more temples (Asan, Indra Chowk, Thamel, Changu Narayan, Gokarna,
  Kirtipur, Thimi).

## 2026-11-13 — Opening film: next step (needs the Mac)
- Phones get `public/media/opening-9x16.mp4` (720×1280, CRF 25), which looks soft on phone screens. Wide screens get `opening-16x9-hd.mp4` (1080p).
- To do: in the pane, re-render film `opening-reel` (clips in this log above / `opening.js` LIVE_CUTS for the matching live version) at `f.ss = 2`, `f.titles = false`, both 16:9 and 9:16;
  encode 1080p H.264 CRF ~21 `-preset veryslow -tune film -movflags +faststart` (no audio); add `opening-9x16-hd.mp4` and have `filmSource()` serve it to phones on fast, non-data-saver connections; keep the 720p files for slow ones.
- Full-quality 9:16 source from 13 Nov is on the Mac in `~/Downloads/_to_delete/` (largest ~34 MB `.Q6L2SF6YDW...qqTrae`).
- Still to check on screen: aarati priests (not visible in a test still), new Laxmi Narayan Sattal, Himalaya shot.
- 13 Nov (later): opening re-rendered at `ss 2`; media now `opening3-*` (phone HD 1080×1920 12 MB, desktop HD 18 MB, 720p fallbacks), all H.264 High level 4.1. `filmSource()` gives phones HD on fast connections. Sources kept on the Mac in `web_opening/v3/`.
- 15 Nov: opening rendered as 4K masters (3840×2160 / 2160×3840, 60 Mbps; kept on the Mac in `web_opening/v4/src4k-*`). Web files `opening4-*`: 1440p for sharp screens (short side ≥ 1100 real px), 1080p standard, 720p for slow/data-saver; each under Cloudflare's 25 MB file limit, falls back one step if a file won't play. Order stays night-first (Boudhanath lamps → dive → daylight → Durbar Square).
- 15 Nov: opening now starts in daylight on Nyatapola (4K masters re-rendered, first valley shot trimmed with a 0.6 s fade-in); Boudhanath's night lamps carry the title at 9.2 s; loop restarts at 0.2 s. Files `opening6-*`, poster `opening6-poster.jpg`.
