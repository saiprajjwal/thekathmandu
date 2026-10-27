# Central Kathmandu city life expansion — 25 October 2026

Historical release notes. The civic models, mapped precincts and streets were subsequently expanded in [Four-district release](Four_district_release.md).

This release improves central Kathmandu shopping streets and makes mapped businesses discoverable. It is not a survey, a complete valley inventory, or a claim that every storefront has been individually recreated.

## Delivered

- 3,644 named OSM business records: 2,755 shops, 875 restaurants/cafés/fast-food places and 14 cinema/theatre records. Eight overlapping map tiles are deduplicated by OSM element identity; nearby duplicate QFX records retain both source URLs. Other nearby listings are retained because proximity does not establish identity.
- English/Nepali city search, aliases (including Raj Durbar and Mahabauddha), category and neighbourhood filters, pagination, source links, source edit dates, website links and a selected-place pin. The original valley search also finds city entries. City destinations can be shared with `?skipintro&place=jamal-footbridge` (or another directory ID).
- Approximately 199 generic road-facing shopfronts on existing building facades, selected against 59 mapped commercial-road geometries. Shop category signs, stocked interior artwork and shallow overhead awnings add street detail. These textures do not purport to depict the named business at that coordinate. No street photographs, logos or brands were copied.
- Jamal pedestrian bridge: mapped T-shaped alignment, three deck segments, six stair flights, handrails and step geometry. Deck height (5.4 m), width (1.9 m), materials and most step counts are inferred. The model is an exterior display, not a structurally verified or accessible walking route. It adds no ground-level vehicle collision wall or driving surface. Geometry uses two instanced batches.
- One obsolete generic city building (index 171121, centre 69.1875 / -43 renderer units) removed where it intersected the mapped bridge junction. All other city houses and quality-profile population settings are retained.
- Direct visits to New Road, Mahabouddha market, Jamal, Kingsway / Durbar Marg, Narayanhiti Palace Museum, Singha Durbar, Putalisadak and Naxal. Narayanhiti camera framing uses its mapped building footprint and exposes the existing palace model.

## Evidence and scope

The source tiles were retrieved from the official [OpenStreetMap map API](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box:_GET_/api/0.6/map) for central Kathmandu: 85.300–85.340 E, 27.690–27.720 N (eight tiles). Map download date does not establish business operating status: some source edits are old. Individual OSM node/way links and edit dates are preserved, and the UI explicitly says operating status is unchecked. Neighbourhood filters use the nearest navigation centre, not surveyed administrative boundaries. Way locations are vertex averages, not confirmed entrances.

Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The derived database is `public/data/city-places.json`; attribution and licence are included in that database and the UI. No private contacts, reviews, prices or live opening-hour claims are imported. The map tile XML input remains outside the release. Rebuild with `python3 pipeline/city/build-directory.py <tile-folder> public/data/city-places.json YYYY-MM-DD`.

Primary references:

- [Nepal Traffic Police — overhead bridge locations](https://traffic.nepalpolice.gov.np/notices/38/), plus [Jamal mapped deck](https://www.openstreetmap.org/way/112116410) and [junction](https://www.openstreetmap.org/way/112116412).
- [2016 Narayanhiti exterior photograph, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Narayanhiti_Palace_Museum.jpg), used as a visual reference for the peach/pink finish; no image incorporated in the app.
- [Nepal Tourism Board — Narayanhiti Palace Museum](https://ntb.gov.np/en/narayanhiti-palace-museum).
- [Civil Mall official site](https://civilmall.com.np/) and [QFX official site](https://www.qfxcinemas.com/). The imported OSM name “QFX Central” is retained rather than silently renamed to imply a verified current cinema tenancy.
- [ICOMOS Nepal architectural inventory](https://icomosnepal.org.np/storage/download/2025/01/2182-inventory-of-19th-and-20th-architectural-and-industrial-heritage-of-nepal_1st-revision_icomos-nepal_2020.pdf), Singha Durbar page 22 (zero-based), describes its historic neoclassical facade. This 2020 reference does not establish its present condition.

## Still required for exact reconstruction

Singha Durbar has a navigation destination, not a new surveyed palace model. Exact current facade condition, the western gateway, boundaries and surrounding buildings need a dated photographic reference set. A curved anonymous OSM building near its west entrance was deliberately not mistaken for the main palace footprint. Narayanhiti receives a peach/pink colour correction on vertical palace faces, with roof and ground materials retained. It retains the existing approximate architecture; neither palace is claimed photogrammetrically accurate.

The directory does not provide all restaurants or shops in the valley. Exact New Road and Mahabouddha shop-by-shop signage, entrances, shutters, awnings and cinema exteriors require current street imagery with usable rights. More valley districts need the same source collection and verification. These are substantive remaining tasks, not completed features hidden behind the directory count.

## Validation

85 automated tests include bilingual search, aliases, combined filters, source integrity, safe website URLs, road-facing facade placement, preservation of original house data, bridge/stair layout and the exact one-building correction. Existing traffic, walking, character, heritage, asset and complete-city visibility regressions remain covered. Local facade planning on the 447,679-building dataset dropped from about 884 ms to 35 ms after spatial indexing (same host; not a cross-device performance guarantee). Browser review covers the new directory, bridge junction, shopfronts and neighbourhood navigation. Physical-phone testing remains deferred at the user's request.
