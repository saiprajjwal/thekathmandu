"""Valley-wide Kathmandu houses (the city layer), from the Blender scene's own houses plus OpenStreetMap.

  python3 pipeline/build_city_lod.py <out_dir> --blender blender_houses.json --roads blender_roadpts.npy \
      --mask landmark_mask.json --tiles blender_tiles.json [--osm-roads r1.json ...] <osm_buildings.json> [more.json ...]

Every house is one record: centre, front width, depth, angle, floors and style. The angle turns the house so
its local +z axis faces the street (the nearest road; failing that, the narrow end facing the more open side),
because a Kathmandu house is all about its street front: painted face, shop shutters, balconies.
  - Inside the Blender scene's OSM tiles, the Blender houses are used as they are (same footprints and heights),
    so the web matches the master scene. Their Blender materials pick the style: tiled roof -> Newar house,
    brick facade -> unplastered brick-and-concrete house, the rest -> painted concrete house.
  - Elsewhere OSM footprints are used, minus anything on top of a landmark (temples, palaces, hand-built
    buildings) and anything that is a temple itself.
Styles: 0 painted RCC house, 1 traditional Newar brick house, 2 unplastered brick/RCC frame, 3 institutional
(school, hospital, office, hotel: plain plastered block).
Record (Int16 x8): x*16, z*16, width*1000, depth*1000, angle*10000, height*1000, style | colour << 4,
ground*500 (-32768: take the terrain height at runtime).
"""
import json, sys, math, hashlib, os, argparse
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("out_dir")
ap.add_argument("osm", nargs="*")
ap.add_argument("--blender")
ap.add_argument("--roads")
ap.add_argument("--mask")
ap.add_argument("--tiles")
ap.add_argument("--extra", nargs="*", default=[], help="hand-placed street-front houses: {houses: [[x, y, frontage, depth, front_angle, floors, style], ...]}")
ap.add_argument("--prefer-osm", action="store_true", help="OSM footprints everywhere; Blender houses only fill gaps")
ap.add_argument("--osm-roads", nargs="*", default=[])
A = ap.parse_args()

O = {"lat": 27.70426, "lon": 85.30617, "y": 1.9}
POS, SIZE, ANG = 16, 1000, 10000
CHUNK = 50.0
FLOOR = 0.42
INSTITUTION = {"school", "college", "university", "hospital", "government", "office", "hotel", "public",
               "kindergarten", "educational", "clinic", "health", "bank", "commercial", "industrial", "stadium"}
SKIP = {"temple", "religious", "shrine", "monastery", "stupa", "church", "mosque", "chapel", "cathedral",
        "roof", "greenhouse", "bridge", "ruins", "construction", "shed", "carport", "hut", "garage", "garages"}


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y"])


def hsh(s):
    return int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16)


def rect(P):
    c = P.mean(axis=0); Q = P - c
    w_, v_ = np.linalg.eigh(Q.T @ Q)
    ax = v_[:, 1]; ang = math.atan2(ax[1], ax[0])
    R = np.array([[math.cos(ang), math.sin(ang)], [-math.sin(ang), math.cos(ang)]])
    L = Q @ R.T; lo, hi = L.min(axis=0), L.max(axis=0)
    return c + R.T @ ((lo + hi) / 2), hi[0] - lo[0], hi[1] - lo[1], ang


# ---------------------------------------------------------------- road points (for street fronts)
road = [np.load(A.roads)] if A.roads else []
for f in A.osm_roads:
    try:
        for el in json.load(open(f))["elements"]:
            hw = el.get("tags", {}).get("highway", "")
            if el.get("type") != "way" or not hw or hw in ("footway", "path", "steps", "cycleway", "track"): continue
            g = el.get("geometry") or []
            pts = [geo(p["lat"], p["lon"]) for p in g]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                n = max(1, int(math.hypot(bx - ax, by - ay) / 0.08))
                road.append(np.array([[ax + (bx - ax) * t / n, ay + (by - ay) * t / n] for t in range(n + 1)], np.float32))
    except (OSError, ValueError) as e:
        print("skip", f, e)
road = np.concatenate(road) if road else np.zeros((0, 2), np.float32)
RG = 0.5   # grid cell for road lookup
rgrid = {}
for i, (x, y) in enumerate(road):
    rgrid.setdefault((int(math.floor(x / RG)), int(math.floor(y / RG))), []).append(i)
print("road points", len(road))


def road_dist(x, y, rmax=0.9):
    cx, cy = int(math.floor(x / RG)), int(math.floor(y / RG)); best = rmax
    k = int(math.ceil(rmax / RG))
    for i in range(cx - k, cx + k + 1):
        for j in range(cy - k, cy + k + 1):
            for p in rgrid.get((i, j), ()):
                d = math.hypot(road[p][0] - x, road[p][1] - y)
                if d < best: best = d
    return best


# ---------------------------------------------------------------- houses
houses = []   # [cx, cy, w (along local x), d (along local y), ang, h, style, colour, key]

# inside the Blender scene's OSM tiles only the Blender houses count (the squares, temple compounds and
# streets there were cleared on purpose); elsewhere OSM fills in
tiles = [t[1:] for t in json.load(open(A.tiles))] if A.tiles else []


def in_tiles(x, y):
    for x0, y0, x1, y1 in tiles:
        if x0 + 0.3 < x < x1 - 0.3 and y0 + 0.3 < y < y1 - 0.3: return True
    return False


mask = {}
if A.mask:
    for x0, y0, x1, y1, _ in json.load(open(A.mask)):
        for i in range(int(math.floor(x0 - 0.05)), int(math.floor(x1 + 0.05)) + 1):
            for j in range(int(math.floor(y0 - 0.05)), int(math.floor(y1 + 0.05)) + 1):
                mask.setdefault((i, j), []).append((x0 - 0.04, y0 - 0.04, x1 + 0.04, y1 + 0.04))


def masked(x, y, grow=0.0):
    for x0, y0, x1, y1 in mask.get((int(math.floor(x)), int(math.floor(y))), ()):
        if x0 - grow < x < x1 + grow and y0 - grow < y < y1 + grow: return True
    return False


def masked_box(x, y, w, d, ang, f=0.7):
    """centre or any (pulled-in) corner of the house on a landmark"""
    if masked(x, y): return True
    ca, sa = math.cos(ang), math.sin(ang)
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        px = x + ca * u * w / 2 * f - sa * v * d / 2 * f; py = y + sa * u * w / 2 * f + ca * v * d / 2 * f
        if masked(px, py, -0.02): return True
    return False


heritage = {}
if A.mask:
    for x0, y0, x1, y1, cn in json.load(open(A.mask)):
        if cn not in ('WH_Landmarks', 'KTM_Temples3', 'WH_Square', 'KTM_Landmarks2', 'KTM_Landmarks3'): continue
        for i in range(int(math.floor(x0 - 1.2)), int(math.floor(x1 + 1.2)) + 1):
            for j in range(int(math.floor(y0 - 1.2)), int(math.floor(y1 + 1.2)) + 1): heritage[(i, j)] = True


def near_heritage(x, y):
    return (int(math.floor(x)), int(math.floor(y))) in heritage


# old towns (Blender units, radius): mostly Newar brick houses and unplastered brick, few painted ones
OLD_TOWNS = [(14, 12, 26), (156, -283, 18), (1005, -298, 30), (1045, -288, 26), (1072, -280, 14), (651, -258, 14), (655, -228, 18), (1010, 114, 15), (668, 330, 9), (-240, -238, 30)]


def old_town(x, y):
    return any((x - cx) ** 2 + (y - cy) ** 2 < r * r for cx, cy, r in OLD_TOWNS)


def oldtown_style(k):
    r = (k >> 11) % 100
    return 1 if r < 55 else 2 if r < 85 else 0


dropped_b = 0


if A.blender:
    for cx, cy, w, d, ang, h, zb, roof, wall in json.load(open(A.blender)):
        if w * d > 40: continue
        if masked_box(cx, cy, w, d, ang, 0.6): dropped_b += 1; continue
        k = hsh(f"{cx:.3f},{cy:.3f}")
        if roof == "Fill_RoofTerra": style = 1
        elif wall == "Fill_Facade5": style = 2
        else: style = 0
        if style != 1 and near_heritage(cx, cy) and (k >> 5) % 100 < 55: style = 1     # old city round the squares
        elif style != 1 and old_town(cx, cy): style = oldtown_style(k)
        houses.append([cx, cy, w, d, ang, h, style, k % 12, k, zb])
print('blender houses on landmarks dropped', dropped_b)
nb = len(houses)
seen = set(); dropped = {"covered": 0, "mask": 0, "tag": 0, "size": 0}
for f in A.osm:
    try:
        els = json.load(open(f))["elements"]
    except (OSError, ValueError) as e:
        print("skip", f, e); continue
    for el in els:
        g = el.get("geometry")
        if el.get("type") != "way" or not g or len(g) < 4 or el["id"] in seen: continue
        seen.add(el["id"])
        tg = el.get("tags", {})
        if not (tg.get("building") or tg.get("building:part")) or tg.get("building:part"): continue   # only real buildings (the square dumps also hold gardens, tanks, outlines)
        b = tg.get("building", "yes")
        if b in SKIP or tg.get("amenity") == "place_of_worship" or tg.get("historic"):
            dropped["tag"] += 1; continue
        P = np.array([geo(p["lat"], p["lon"]) for p in g[:-1]])
        if len(P) < 3: continue
        c, w, d, ang = rect(P)
        if w * d < 0.012 or w * d > 40 or max(w, d) > 12: dropped["size"] += 1; continue
        if not A.prefer_osm and in_tiles(c[0], c[1]): dropped["covered"] += 1; continue
        if masked_box(c[0], c[1], w, d, ang): dropped["mask"] += 1; continue
        k = hsh(el["id"])
        lv = None
        try: lv = float(tg.get("building:levels", "").split(";")[0])
        except ValueError: pass
        if not lv:
            try: lv = float(tg.get("height", "").replace("m", "")) / 3.0
            except ValueError: lv = None
        if not lv:
            if w * d < 0.15: lv = 1 + k % 2 if not near_heritage(c[0], c[1]) else 1     # kiosks, shrines, sheds
            else: lv = (2, 3, 3, 4, 4, 4, 5, 5, 6)[k % 9] if not old_town(c[0], c[1]) else (2, 3, 3, 3, 4, 4, 4, 5)[k % 8]
        lv = max(1, min(round(lv), 14))
        if b in INSTITUTION or tg.get("amenity") in ("school", "hospital", "college") or (w * d > 2.5 and not old_town(c[0], c[1])): style = 3
        else:
            r = (k >> 8) % 100
            style = 0 if r < 66 else 2 if r < 92 else 1
            if style != 1 and near_heritage(c[0], c[1]) and (k >> 5) % 100 < 55: style = 1
            elif style != 1 and old_town(c[0], c[1]): style = oldtown_style(k)
        houses.append([c[0], c[1], w, d, ang, lv * FLOOR, style, k % 12, k, None])
print("osm houses", len(houses) - nb, dropped)
if A.prefer_osm:
    # the OSM map is denser and newer than the Blender scene's houses: keep a Blender house only where no OSM
    # house stands
    og = {}
    for hh in houses[nb:]:
        og.setdefault((int(math.floor(hh[0] / 0.5)), int(math.floor(hh[1] / 0.5))), []).append(hh)
    def near_osm(x, y, w, d):
        gx, gy = int(math.floor(x / 0.5)), int(math.floor(y / 0.5)); r = max(0.3, min(w, d) / 2)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for o in og.get((gx + i, gy + j), ()):
                    if math.hypot(o[0] - x, o[1] - y) < r + min(o[2], o[3]) / 2: return True
        return False
    kept = [hh for hh in houses[:nb] if not old_town(hh[0], hh[1]) and not near_osm(hh[0], hh[1], hh[2], hh[3])]   # old towns: OSM is complete
    print("blender houses kept to fill gaps", len(kept), "of", nb)
    houses = kept + houses[nb:]; nb = len(kept)

# ---------------------------------------------------------------- hand-placed street fronts
FRONT = {}
for f in A.extra:
    ex = json.load(open(f))['houses']
    pts = [(x, y, max(w, d)) for x, y, w, d, fa, fl, st in ex]
    def under_extra(x, y):
        return any(math.hypot(x - px, y - py) < r * 0.6 + 0.12 for px, py, r in pts if abs(x - px) < 1 and abs(y - py) < 1)
    before = len(houses)
    houses = [hh for hh in houses if not under_extra(hh[0], hh[1])]
    for x, y, w, d, fa, fl, st in ex:
        k = hsh(f"x{x:.3f},{y:.3f}")
        # stored with the long axis along the frontage; the front direction is kept aside
        houses.append([x, y, w, d, fa + math.pi / 2, fl * FLOOR, st, k % 12, k, None])
        FRONT[k] = fa
    print("street-front houses", len(ex), "replacing", before - (len(houses) - len(ex)))


# ---------------------------------------------------------------- overlaps
# a house whose centre falls inside a bigger house is a duplicate (OSM parts, tile seams); drop it. The rest are
# shrunk by a hair (varying per house) so neighbouring walls never share a plane and flicker.
order = sorted(range(len(houses)), key=lambda i: -houses[i][2] * houses[i][3])
grid, keep = {}, []
def inside(hh, x, y):
    ca, sa = math.cos(hh[4]), math.sin(hh[4]); dx, dy = x - hh[0], y - hh[1]
    return abs(dx * ca + dy * sa) < hh[2] / 2 - 0.02 and abs(-dx * sa + dy * ca) < hh[3] / 2 - 0.02
dups = 0
for i in order:
    hh = houses[i]; gx, gy = int(math.floor(hh[0])), int(math.floor(hh[1]))
    if any(inside(houses[j], hh[0], hh[1]) for a in (-1, 0, 1) for b in (-1, 0, 1) for j in grid.get((gx + a, gy + b), ())):
        dups += 1; continue
    r = int(math.ceil(max(hh[2], hh[3]) / 2))
    for a in range(-r, r + 1):
        for b in range(-r, r + 1): grid.setdefault((gx + a, gy + b), []).append(i)
    s_ = 0.01 + 0.03 * ((hh[8] >> 3) % 5) / 4
    hh[2] = max(0.05, hh[2] - s_); hh[3] = max(0.05, hh[3] - s_ * 1.3)
    keep.append(hh)
houses = keep
print("duplicates dropped", dups)

# ---------------------------------------------------------------- street fronts
cg = {}
for i, hh in enumerate(houses):
    cg.setdefault((int(math.floor(hh[0] / 0.5)), int(math.floor(hh[1] / 0.5))), []).append(i)


def crowd(x, y, r=0.35):
    gx, gy = int(math.floor(x / 0.5)), int(math.floor(y / 0.5)); n = 0
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for k in cg.get((gx + i, gy + j), ()):
                if math.hypot(houses[k][0] - x, houses[k][1] - y) < r: n += 1
    return n


recs, by_road = [], 0
for cx, cy, w, d, ang, h, style, col, k, zb in houses:
    if k in FRONT:
        fa = FRONT[k]; a = math.atan2(math.cos(fa), -math.sin(fa)); a = (a + math.pi) % (2 * math.pi) - math.pi
        recs.append((cx, -cy, w, d, a, h, style | (col << 4), zb)); by_road += 1; continue
    ux, uy = math.cos(ang), math.sin(ang)      # long axis
    vx, vy = -uy, ux                           # short axis
    sides = [((ux, uy), w, d), ((-ux, -uy), w, d), ((vx, vy), d, w), ((-vx, -vy), d, w)]   # (normal, depth, width)
    best, bd = None, 9
    for nrm, dep, wid in sides:
        px, py = cx + nrm[0] * (dep / 2 + 0.08), cy + nrm[1] * (dep / 2 + 0.08)
        rd = road_dist(px, py) + (0.0 if wid < dep else 0.05)   # ties: prefer the narrow end
        if rd < bd: bd, best = rd, (nrm, dep, wid)
    if best is None or bd >= 0.9:
        # no street nearby: the narrow end facing the more open side
        a = crowd(cx + ux * (w / 2 + 0.25), cy + uy * (w / 2 + 0.25)); b = crowd(cx - ux * (w / 2 + 0.25), cy - uy * (w / 2 + 0.25))
        best = (((ux, uy), w, d) if a <= b else ((-ux, -uy), w, d))
    else: by_road += 1
    (fx, fy), dep, wid = best
    a = math.atan2(fx, -fy)      # three.js: local +z faces (fx, fy) in Blender coords
    a = (a + math.pi) % (2 * math.pi) - math.pi
    recs.append((cx, -cy, wid, dep, a, h, style | (col << 4), zb))
print("fronts from roads", by_road, "of", len(recs))

recs.sort(key=lambda r: (math.floor(r[0] / CHUNK), math.floor(r[1] / CHUNK)))
chunks, out = [], []
cur, off = None, 0
for i, (x, z, w, d, a, h, c, zb) in enumerate(recs):
    key = (math.floor(x / CHUNK), math.floor(z / CHUNK))
    if key != cur:
        if cur is not None: chunks.append({"offset": off, "count": i - off, "cx": (cur[0] + 0.5) * CHUNK, "cz": (cur[1] + 0.5) * CHUNK})
        cur, off = key, i
    out.append([round(x * POS), round(z * POS), round(min(w, 32) * SIZE), round(min(d, 32) * SIZE), round(a * ANG), round(min(h, 32) * SIZE), c, -32768 if zb is None else round(max(-60, min(zb, 60)) * 500)])
if cur is not None: chunks.append({"offset": off, "count": len(recs) - off, "cx": (cur[0] + 0.5) * CHUNK, "cz": (cur[1] + 0.5) * CHUNK})
arr = np.array(out, dtype=np.int16)
os.makedirs(A.out_dir, exist_ok=True)
arr.tofile(os.path.join(A.out_dir, "city-lod.bin"))
json.dump({"stride": 8, "baseScale": 500, "version": 2, "scale": {"pos": POS, "size": SIZE, "angle": ANG}, "floor": FLOOR,
           "count": len(recs), "chunk": CHUNK, "chunks": chunks}, open(os.path.join(A.out_dir, "city-lod.json"), "w"))
print(len(recs), "houses,", len(chunks), "chunks,", f"{arr.nbytes / 1e6:.2f} MB")
