"""Valley-wide road network from OpenStreetMap highway ways, for the low-detail layer between zones.

  python3 pipeline/build_road_lod.py <out_dir> <osm_highways.json> [more.json ...]

Writes road-lod.bin: a stream of Int16 records  [class, n, x0, z0, x1, z1, ...]  in three.js space
(x, z = -y, scaled by 16), and road-lod.json with counts. Classes: 0 trunk/primary, 1 secondary,
2 tertiary, 3 residential/unclassified/living street. Footways, paths, steps, service and tracks are skipped.
"""
import json, sys, os
import numpy as np

out_dir, srcs = sys.argv[1], sys.argv[2:]
O = {"lat": 27.70426, "lon": 85.30617, "y": 1.9}
POS = 16
CLASS = {"motorway": 0, "trunk": 0, "primary": 0, "secondary": 1, "tertiary": 2,
         "unclassified": 3, "residential": 3, "living_street": 3}


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y"])


seen, out, counts, npts = set(), [], [0, 0, 0, 0], 0
for f in srcs:
    try:
        els = json.load(open(f))["elements"]
    except (OSError, ValueError) as e:
        print("skip", f, e); continue
    for el in els:
        if el.get("type") != "way" or el["id"] in seen: continue
        hw = el.get("tags", {}).get("highway", "").replace("_link", "")
        if hw not in CLASS: continue
        g = el.get("geometry") or []
        if len(g) < 2: continue
        seen.add(el["id"])
        pts = [geo(p["lat"], p["lon"]) for p in g]
        # drop near-duplicate points
        keep = [pts[0]]
        for p in pts[1:]:
            if (p[0] - keep[-1][0]) ** 2 + (p[1] - keep[-1][1]) ** 2 > 0.01: keep.append(p)
        if len(keep) < 2: continue
        c = CLASS[hw]; counts[c] += 1; npts += len(keep)
        out += [c, len(keep)]
        for x, y in keep: out += [round(x * POS), round(-y * POS)]

arr = np.array(out, dtype=np.int16)
os.makedirs(out_dir, exist_ok=True)
arr.tofile(os.path.join(out_dir, "road-lod.bin"))
json.dump({"scale": POS, "ways": sum(counts), "points": npts, "byClass": counts, "values": int(arr.size)},
          open(os.path.join(out_dir, "road-lod.json"), "w"))
print(f"{sum(counts)} ways, {npts} points, {arr.nbytes / 1e6:.2f} MB", counts)
