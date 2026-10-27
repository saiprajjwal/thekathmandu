# Four-area architecture and streets release — 25 October 2026

This implements a reference-informed modelling pass across all four requested areas. It does not make every building or individual business a measured, photographically exact replica.

## 1. Singha Durbar

The previous way-only inspection missed OSM relation 1574200 (Office of the Prime Minister), including its inner courtyard. The new model follows that outer footprint and preserves the courtyard as an actual opening. Its western facade includes a projecting centre, colonnade, rounded/fluted shafts, darkened capitals, balustrades, layered cornices and arched openings. Pitched roofs have corrected outward face winding. The mapped curved western gateway, two garden polygons, water feature, precinct boundary and restricted approach drives are distinct features.

The 2020 ICOMOS architectural inventory informs the historic structure; the September 2026 Nepal Views photographs inform the weathered arcade treatment. This is not an exact survey of current damage, temporary protection or repairs. In particular, the architectural roof interpretation should not be taken as evidence that the roof is repaired. Restricted drives are rendered as paving and excluded from public traffic.

## 2. New Road and Mahabouddha

Shop detail expands from 199 to 480 existing road-facing facades, using the mapped district street geometry. Mapped business types inform the display category where a business point falls within the existing building footprint. Most source records have no ground-floor information, so unknown shops are not falsely assigned an exact named ground-floor sign. Apparel, books and electronics receive raised display pieces, layered frames, shallow awnings and category signs. These remain interpreted storefronts rather than individual photo replicas.

Bishal Bazaar now has a dedicated model on its named mapped footprint, with shopping-arcade openings, glazing and storey bands. Its inferred height and facade are not survey-verified. Hukut's primary location page was researched, but its photo endpoint failed; no exact Hukut facade was fabricated from that failed reference.

## 3. Kingsway / Narayanhiti

The old model represented a tall stacked pagoda east of the main palace. Its body, tower, oversized gateway and incorrect rectangular boundary are selectively removed from streamed landmark geometry. The replacement follows the two main government-building outlines around the museum POI (ways 169444000 and 169443994), rather than using the separately named eastern ancillary museum building (206868352).

A dated exterior photo informs the broad low peach wings, central tapering glazed panel, two shallow roof tiers and separate slender tower. The mapped south gate, real compound boundary, private approach alignments, formal hedges, canopy and flagpole rhythm improve the precinct. Heights, ornamental dimensions and hedge/pole placement are inferred. The historic exterior photograph does not establish every detail of the October 2026 condition.

Obsolete palace colliders and walking-mask obstacles are retired together with the old geometry. Late asynchronous loading cannot reintroduce old collider records. The new main-building colliders remain active.

## 4. Jamal, Putalisadak and Naxal

109 mapped public-road ways and 32 pedestrian/living-street ways support the expanded district detail. The scenery adds mapped footway paving, tagged sidewalks, 13 mapped crossings, three mapped bus-stop positions and 59 inferred lamp placements along roads tagged as lit. Furniture dimensions and widths without numeric source tags are inferred. Paving pieces that collide with existing buildings are omitted.

Public traffic receives the uncovered road segments, measured width where present, source one-way direction (including reversed ways), and access filtering. Later streamed zone roads use the same geometric deduplication. Parallel pedestrian alignments suppress illegal vehicle lanes; perpendicular crossings do not erase valid roads. Existing vehicle counts and adaptive quality profiles are retained. The collision-aware traffic controller continues to reject building intersections.

Civil Mall / QFX receives a dedicated mapped-footprint exterior, with blue glazing, red fascia, cladding rhythm and a rounded upper frontage informed by the mall's official image. Building levels come from OSM; storey height is inferred. The NIFF 2026 programme supports the venue name QFX Civil Mall, with “QFX Central” retained as a searchable map alias. Current shows and operating hours are not claimed.

## Preservation, performance and validation

Only four additional generic city proxies are removed: indices 147858, 169677, 172145 and 187745. They correspond to the two palace wings, Civil Mall and Bishal Bazaar. The existing Jamal one-building correction remains. No district-wide house hiding is introduced. Source streamed geometry is selectively filtered in the same replacement volumes, while unrelated geometry remains.

Repeated architecture and street pieces use instancing. Storefronts retain distance-based chunk visibility. New source data adds roughly 0.2 MB rather than another large downloaded model or photo texture set. No external reference photograph is distributed as an app texture. Physical-phone testing remains deferred by the user.

Validation includes source multipolygon/courtyard tests, finite instanced geometry, outward/upward roof normals, precise generic-proxy exclusions, private/pedestrian/bridge traffic filtering, reversed one-way handling, duplicate-road handling, real compressed Thamel geometry replacement, stale collider retirement and the pre-existing traffic/walking/heritage tests. Browser QA covers all four areas, day/night appearance, navigation, error logs and graphics diagnostics. See the final release verification artifact for results.

## Source register

- [OpenStreetMap relation 1574200](https://www.openstreetmap.org/relation/1574200), [western gateway way 111965840](https://www.openstreetmap.org/way/111965840), [Narayanhiti precinct wall](https://www.openstreetmap.org/way/24758025), [main building](https://www.openstreetmap.org/way/169444000), [east wing](https://www.openstreetmap.org/way/169443994), [Civil Mall building](https://www.openstreetmap.org/way/239379146), [Bishal Bazaar](https://www.openstreetmap.org/way/135742439). Data © OpenStreetMap contributors, ODbL 1.0.
- [ICOMOS Nepal inventory, 2020](https://icomosnepal.org.np/storage/download/2025/01/2182-inventory-of-19th-and-20th-architectural-and-industrial-heritage-of-nepal_1st-revision_icomos-nepal_2020.pdf), Singha Durbar entry.
- [Nepal Views, 6 September 2026, photographs credited to Sakshyam Ghimire / Nepal News Bank](https://english.nepalviews.com/2026/09/06/singha-durbar-awaits-for-reconstruction-photos).
- [Suraj Belbase, Narayanhiti exterior, 7 September 2016](https://commons.wikimedia.org/wiki/File:Narayanhiti_Palace_Museum.jpg), visual reference only; no image copied into the release.
- [Nepal Tourism Board — Narayanhiti](https://ntb.gov.np/en/narayanhiti-palace-museum).
- [Civil Mall official site and exterior image](https://civilmall.com.np/), [official description](https://civilmall.com.np/about-us), [NIFF 2026 screening programme](https://niff.org.np/wp-content/uploads/2026/03/NIFF-2026-Screening-Schedule.pdf).
- [Hukut location page](https://staging.hukut.com/store-location), historical source only; photo endpoint unavailable during this review.

Rebuild mapped geometry, proxy exclusions and the derived data with:

```
python3 pipeline/city/build-district-details.py <osm-tile-folder> public/data/district-details.json public/data/city-erase.json
python3 pipeline/city/build-directory.py <osm-tile-folder> public/data/city-places.json 2026-10-25
```
