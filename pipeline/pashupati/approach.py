"""The street in front of Pashupatinath: the lane from Pashupati Sadak to the west gate, lined on both sides with
narrow shop-houses selling puja goods (and the north lane to the north stair).

  python3 pipeline/pashupati/approach.py <pashupati_full.json> <out_extra_houses.json>

Writes house slots (x, y, frontage, depth, front direction, floors, style) along the lanes, skipping slots on
top of mapped OSM buildings; build_city_lod.py takes them with --extra. The lane polylines also go into
relief-pashupatinath.json ("approach") for the stalls and pilgrims.
"""
import json, math, sys, hashlib

def geo(la, lo): return ((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9)

src, out = sys.argv[1], sys.argv[2]
E = json.load(open(src))['elements']
WAYS = {253294819: 'west', 185567049: 'west', 1154468931: 'north'}
lanes = {}
blds = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or not e.get('geometry'): continue
    P = [geo(p['lat'], p['lon']) for p in e['geometry']]
    if e['id'] in WAYS: lanes.setdefault(WAYS[e['id']], []).append(P)
    if t.get('building'):
        if P[0] == P[-1]: P = P[:-1]
        blds.append(P)

def inside(px, py, P):
    c = False; n = len(P)
    for i in range(n):
        x1, y1 = P[i]; x2, y2 = P[(i + 1) % n]
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: c = not c
    return c

def on_building(x, y):
    return any(inside(x, y, P) for P in blds)

# west lane: Pashupati Sadak (335.9, 63.7) -> west gate; join its two pieces in order
wa = max(lanes['west'], key=lambda P: abs(P[0][0] - P[-1][0]))   # Pashupati Sadak end ... (343.2, 61.6)
wb = min(lanes['west'], key=lambda P: abs(P[0][0] - P[-1][0]))   # (346.7, 61.5) ... (343.2, 61.6) gate end
if math.hypot(wa[0][0] - 343.2, wa[0][1] - 61.6) < 0.2: wa = wa[::-1]
if math.hypot(wb[-1][0] - 343.2, wb[-1][1] - 61.6) < 0.2: wb = wb[::-1]
west = wa + wb[1:]
# keep the part up to the gate
GATE = (346.42, 60.87)
north = lanes['north'][0][::-1]          # from Pashupati Sadak eastwards
slots, k = [], 0
for name, line, reach in (('west', west, 0.95), ('north', north, 0.9)):
    for i in range(len(line) - 1):
        (ax, ay), (bx, by) = line[i], line[i + 1]
        L = math.hypot(bx - ax, by - ay)
        if L < 0.05: continue
        ux, uy = (bx - ax) / L, (by - ay) / L
        for side in (-1, 1):
            nx, ny = -uy * side, ux * side          # outward from the lane
            s = 0.18
            while s < L - 0.1:
                k += 1
                h = int(hashlib.md5(f'{name}{i}{side}{s:.2f}'.encode()).hexdigest()[:8], 16)
                w = 0.26 + 0.12 * (h % 5) / 4          # 3-5 m frontage
                d = 0.5 + 0.25 * ((h >> 4) % 4) / 3
                off = 0.24 + d / 2                     # lane half width ~3 m
                cx, cy = ax + ux * (s + w / 2) + nx * off, ay + uy * (s + w / 2) + ny * off
                if math.hypot(cx - GATE[0], cy - GATE[1]) < 1.0 or on_building(cx, cy) or on_building(cx - nx * (d / 2 - 0.05), cy - ny * (d / 2 - 0.05)):
                    s += w; continue
                floors = (2, 3, 3, 3, 4, 4, 5)[(h >> 8) % 7]
                style = (1, 1, 2, 0, 1, 2, 0, 1)[(h >> 12) % 8]
                slots.append([round(cx, 3), round(cy, 3), round(w - 0.02, 3), round(d, 3), round(math.atan2(-ny, -nx), 4), floors, style])
                s += w
json.dump({'houses': slots, 'lanes': {'west': [[round(x, 3), round(y, 3)] for x, y in west], 'north': [[round(x, 3), round(y, 3)] for x, y in north]}}, open(out, 'w'))
print(len(slots), 'shop-houses;', 'west lane', len(west), 'pts; north lane', len(north), 'pts')
