"""The whole valley's OSM buildings and roads from a Geofabrik extract (nepal-latest.osm.pbf), written as
Overpass-style JSON in 0.05-degree buckets: v_<i>_<j>_b.json (buildings), v_<i>_<j>_r.json (highways).
  python3 pipeline/osm_extract.py nepal-latest.osm.pbf <out_dir>     (needs: pip install osmium)
"""
import osmium, json, sys, math, collections, time
pbf, out = sys.argv[1], sys.argv[2]
S, W, N, E = 27.575, 85.215, 27.825, 85.485
KEEP_TAGS = ('building', 'building:levels', 'highway', 'name', 'name:en', 'amenity', 'religion', 'historic', 'area', 'surface', 'height', 'roof:shape')
buck = collections.defaultdict(lambda: {'b': [], 'r': []})
t0 = time.time(); n = [0, 0]
fp = osmium.FileProcessor(pbf).with_locations().with_filter(osmium.filter.KeyFilter('building', 'highway'))
for o in fp:
    if not o.is_way(): continue
    t = o.tags
    kind = 'b' if 'building' in t else ('r' if 'highway' in t else None)
    if not kind: continue
    try: g = [(nd.lat, nd.lon) for nd in o.nodes]
    except Exception: continue
    if not g: continue
    la = sum(p[0] for p in g) / len(g); lo = sum(p[1] for p in g) / len(g)
    if not (S < la < N and W < lo < E): continue
    key = (int((la - S) / 0.05), int((lo - W) / 0.05))
    buck[key][kind].append({'type': 'way', 'id': o.id, 'tags': {k: t[k] for k in KEEP_TAGS if k in t},
                            'geometry': [{'lat': round(a, 7), 'lon': round(b, 7)} for a, b in g]})
    n[0 if kind == 'b' else 1] += 1
for (i, j), d in buck.items():
    for k in 'br':
        if d[k]: json.dump({'elements': d[k]}, open(f'{out}/v_{i}_{j}_{k}.json', 'w'), separators=(',', ':'))
print('buildings', n[0], 'roads', n[1], 'files', len(buck), round(time.time() - t0), 's')
