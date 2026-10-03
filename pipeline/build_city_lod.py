"""Valley-wide low-poly city layer from OpenStreetMap building footprints.

  python3 pipeline/build_city_lod.py <out_dir> <osm_buildings.json> [more.json ...]

Each footprint becomes one oriented box (centre, width, depth, angle, height, colour), stored as
Int16 records in city-lod.bin, grouped into ~2.4 km chunks for culling. The runtime draws them with
GPU instancing and hides them inside zones that are streamed in full detail.
Heights follow the Blender builder: building:levels (or height/3.2 m) x 0.42 units, default 2-5 floors.
"""
import json, sys, math, hashlib, os
import numpy as np

out_dir, srcs = sys.argv[1], sys.argv[2:]
O = {"lat": 27.70426, "lon": 85.30617, "y": 1.9}
POS, SIZE, ANG = 16, 1000, 10000
CHUNK = 200.0


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y"])


seen, recs = set(), []
for f in srcs:
    try:
        els = json.load(open(f))["elements"]
    except (OSError, ValueError) as e:
        print("skip", f, e); continue
    for el in els:
        g = el.get("geometry")
        if el.get("type") != "way" or not g or len(g) < 4 or el["id"] in seen:
            continue
        seen.add(el["id"])
        P = np.array([geo(p["lat"], p["lon"]) for p in g[:-1]])
        if len(P) < 3:
            continue
        c = P.mean(axis=0)
        Q = P - c
        cov = Q.T @ Q
        w_, v_ = np.linalg.eigh(cov)
        ax = v_[:, 1]
        ang = math.atan2(ax[1], ax[0])
        R = np.array([[math.cos(ang), math.sin(ang)], [-math.sin(ang), math.cos(ang)]])
        L = Q @ R.T
        lo, hi = L.min(axis=0), L.max(axis=0)
        w, d = hi - lo
        if w * d < 0.15 or w > 32 or d > 32:
            continue
        mid = (lo + hi) / 2
        c = c + R.T @ mid
        tg = el.get("tags", {})
        hsh = int(hashlib.md5(str(el["id"]).encode()).hexdigest()[:8], 16)
        lv = None
        try: lv = float(tg.get("building:levels", "").split(";")[0])
        except ValueError: pass
        if not lv:
            try: lv = float(tg.get("height", "").replace("m", "")) / 3.2
            except ValueError: lv = None
        if not lv: lv = 2 + hsh % 4
        h = max(0.6, min(lv, 14) * 0.42)
        col = (hsh % 6) | ((1 if (hsh >> 3) % 3 == 0 else 0) << 4)
        # three.js space: x, z = -y ; angle around Y
        recs.append((c[0], -c[1], w, d, -ang, h, col))

recs.sort(key=lambda r: (math.floor(r[0] / CHUNK), math.floor(r[1] / CHUNK)))
chunks, buf = [], []
for i, r in enumerate(recs):
    key = (math.floor(r[0] / CHUNK), math.floor(r[1] / CHUNK))
    if not chunks or chunks[-1]["key"] != key:
        chunks.append({"key": key, "offset": i, "count": 0})
    chunks[-1]["count"] += 1
    buf.append([round(r[0] * POS), round(r[1] * POS), round(r[2] * SIZE), round(r[3] * SIZE), round(r[4] * ANG), round(r[5] * SIZE), r[6]])

arr = np.array(buf, dtype=np.int16)
os.makedirs(out_dir, exist_ok=True)
arr.tofile(os.path.join(out_dir, "city-lod.bin"))
json.dump({"stride": 7, "scale": {"pos": POS, "size": SIZE, "angle": ANG}, "count": len(recs),
           "chunks": [{"offset": c["offset"], "count": c["count"], "cx": (c["key"][0] + 0.5) * CHUNK, "cz": (c["key"][1] + 0.5) * CHUNK} for c in chunks]},
          open(os.path.join(out_dir, "city-lod.json"), "w"))
print(f"{len(recs)} buildings in {len(chunks)} chunks, {arr.nbytes/1e6:.2f} MB")
