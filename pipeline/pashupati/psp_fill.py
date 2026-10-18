"""Deopatan round Pashupatinath: fill the bare ground along every lane with Newar shop-houses.

OpenStreetMap maps only a fraction of the houses round the temple, so the zone showed wide empty grey ground
where Deopatan is densely built. This puts house slots along both sides of every road and footway inside the
Pashupati relief patch, wherever the ground is free: not on a mapped building, a landmark (Blender mask or the
grand pass), the river and its ghats, the Kailash / Mrigasthali forest, a lane, or another slot.

  python3 pipeline/pashupati/psp_fill.py <streets-pashupatinath.json> <pashupati_full.json> <landmark_mask.json>
         <psp_grand.json> <approach_houses.json> <out.json>
"""
import json, math, sys, hashlib

streets, osm, maskf, grandf, approachf, out = sys.argv[1:7]
S = json.load(open(streets)); G = json.load(open(grandf)); A = json.load(open(approachf))
def geo(la, lo): return ((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9)
RECT = (336.4, 38.4, 391.6, 87.6)

# polygons of mapped buildings (cell-hashed)
CELL = 1.0
grid = {}
def cells(x0, y0, x1, y1):
    for i in range(int(math.floor(x0 / CELL)), int(math.floor(x1 / CELL)) + 1):
        for j in range(int(math.floor(y0 / CELL)), int(math.floor(y1 / CELL)) + 1): yield (i, j)
def add_poly(P, kind):
    xs = [p[0] for p in P]; ys = [p[1] for p in P]; bb = (min(xs), min(ys), max(xs), max(ys))
    for c in cells(*bb): grid.setdefault(c, []).append((kind, bb, P))
for e in json.load(open(osm))['elements']:
    if e['type'] != 'way' or not e.get('tags', {}).get('building') or not e.get('geometry'): continue
    P = [geo(p['lat'], p['lon']) for p in e['geometry']]
    if P[0] == P[-1]: P = P[:-1]
    if len(P) >= 3: add_poly(P, 'b')
for x0, y0, x1, y1, *_ in json.load(open(maskf)) + G['mask']:
    if x1 < RECT[0] - 2 or x0 > RECT[2] + 2 or y1 < RECT[1] - 2 or y0 > RECT[3] + 2: continue
    add_poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 'm')
for x, y, w, d, fa, *_ in A['houses']:
    c, s = math.cos(fa), math.sin(fa)    # front direction (fa) -> house local frame
    hw, hd = w / 2, d / 2; ux, uy = -s, c   # along-street axis
    add_poly([(x + ux * a + c * b, y + uy * a + s * b) for a, b in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd))], 'a')

def inside(px, py, P):
    r = False; n = len(P)
    for i in range(n):
        x1, y1 = P[i]; x2, y2 = P[(i + 1) % n]
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: r = not r
    return r
def hits(pts):
    for px, py in pts:
        for kind, bb, P in grid.get((int(math.floor(px / CELL)), int(math.floor(py / CELL))), ()):
            if bb[0] - 0.02 <= px <= bb[2] + 0.02 and bb[1] - 0.02 <= py <= bb[3] + 0.02 and (kind != 'b' or inside(px, py, P)): return True
    return False

# river (from psp_lib) and the forest hills
RIVER = [(392.5, 77.0), (380.0, 77.5), (374.0, 77.6), (371.18,78.11),(369.72,78.71),(369.22,79.08),(368.85,79.49),(368.62,79.74),(368.25,80.03),(367.44,80.54),(365.57,82.06),(362.3,83.39),(360.39,83.43),(358.97,83.08),(357.47,81.76),(356.15,80.45),(355.53,78.46),(355.13,76.33),(355.37,74.49),(355.81,73.07),(356.32,72.19),(357.77,70.99),(360.17,69.53),(361.08,68.58),(361.73,67.25),(361.74,66.44),(361.32,65.72),(360.57,65.32),(359.38,64.78),(356.99,63.89),(356.19,63.43),(354.03,60.48),(352.01,56.78),(350.34,54.68),(349.23,52.47),(348.53,50.94),(348.04,49.57),(347.57,47.85),(347.37,46.44),(347.17,44.84),(347.18,43.79),(347.37,42.48),(347.71,40.92),(347.77,38.82),(347.84,36.8),(347.92,35.54),(348.22,32.96)]
def seg_d(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1e-9
    t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2))
    return math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)
def river_d(p): return min(seg_d(p, RIVER[i], RIVER[i + 1]) for i in range(len(RIVER) - 1))
def river_side(p):
    i = min(range(len(RIVER) - 1), key=lambda k: seg_d(p, RIVER[k], RIVER[k + 1])); a, b = RIVER[i], RIVER[i + 1]
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0
TSIDE = None
def east_bank_near(p):
    """the Shivalaya terrace and the Mrigasthali slope opposite the temple stay open"""
    T_ = G['courtyard']['T']
    return math.hypot(p[0] - T_[0], p[1] - T_[1]) < 11 and river_side(p) != river_side(T_)
MRIG = [geo(*p) for p in [(27.710094,85.3494),(27.709952,85.349702),(27.709902,85.349741),(27.709723,85.349757),(27.709662,85.349852),(27.709895,85.350407),(27.710118,85.350636),(27.711065,85.351113),(27.71085,85.351759),(27.710782,85.351795),(27.710947,85.3522),(27.711108,85.352604),(27.711268,85.352947),(27.711354,85.352947),(27.711549,85.352887),(27.711786,85.352246),(27.711982,85.352334),(27.712319,85.351369),(27.712379,85.351138),(27.712426,85.350718),(27.712486,85.350561),(27.712573,85.350481),(27.712649,85.350458),(27.712772,85.35035),(27.712886,85.350125),(27.712893,85.349998),(27.712865,85.349585),(27.712838,85.349442),(27.712823,85.3493),(27.712838,85.349258),(27.712461,85.349064),(27.712211,85.348935),(27.71166,85.349189),(27.711327,85.349634),(27.71096,85.349384),(27.710713,85.349453),(27.710648,85.349614),(27.710601,85.349687)]]
KAI = [geo(*p) for p in [(27.71096,85.349384),(27.711327,85.349634),(27.71166,85.349189),(27.712211,85.348935),(27.712461,85.349064),(27.712838,85.349258),(27.712927,85.349304),(27.712961,85.349371),(27.713221,85.349285),(27.712788,85.348012),(27.712645,85.347833),(27.712491,85.347682),(27.712351,85.347562),(27.712204,85.347472),(27.712013,85.347381),(27.711657,85.347288),(27.711431,85.34728),(27.711395,85.347622),(27.711491,85.347749),(27.711502,85.347785),(27.711501,85.348119),(27.711414,85.348392),(27.711098,85.349062)]]
# the hill bumps (psp_lib BUMPS) and the plateau east of Mrigasthali are wooded too
BUMPS = [(370.5, 59.5, 4.8), (365.0, 58.0, 4.0), (382.0, 46.6, 4.5)]
def wooded(p):
    if inside(p[0], p[1], MRIG) or inside(p[0], p[1], KAI): return True
    return any(math.hypot(p[0] - x, p[1] - y) < r * 0.8 for x, y, r in BUMPS)

# lanes: every road and footway; a slot may not sit on one
LINES = []
for kind, arr in (('road', S['roads']), ('walk', S['walks'])):
    for w in arr:
        pts = [tuple(p) for p in w['pts']]
        if not any(RECT[0] - 1 < x < RECT[2] + 1 and RECT[1] - 1 < y < RECT[3] + 1 for x, y in pts): continue
        half = {1: 0.15, 2: 0.24, 3: 0.34}.get(int(float(w.get('w', 1))), 0.2) if kind == 'road' else 0.13
        LINES.append((pts, half))
LG = {}
for li, (pts, half) in enumerate(LINES):
    for a, b in zip(pts, pts[1:]):
        for c in cells(min(a[0], b[0]) - 0.5, min(a[1], b[1]) - 0.5, max(a[0], b[0]) + 0.5, max(a[1], b[1]) + 0.5):
            LG.setdefault(c, []).append((a, b, half))
def on_lane(p, extra=0.03):
    for a, b, half in LG.get((int(math.floor(p[0] / CELL)), int(math.floor(p[1] / CELL))), ()):
        if seg_d(p, a, b) < half + extra: return True
    return False

slots = []
OCC = {}
def occ_hit(pts):
    for px, py in pts:
        for P in OCC.get((int(math.floor(px / CELL)), int(math.floor(py / CELL))), ()):
            if inside(px, py, P): return True
    return False
def occ_add(P):
    xs = [p[0] for p in P]; ys = [p[1] for p in P]
    for c in cells(min(xs), min(ys), max(xs), max(ys)): OCC.setdefault(c, []).append(P)

T = G['courtyard']['T']
for li, (pts, half) in enumerate(LINES):
    for i in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]
        L = math.hypot(bx - ax, by - ay)
        if L < 0.3: continue
        ux, uy = (bx - ax) / L, (by - ay) / L
        for side in (-1, 1):
            nx, ny = -uy * side, ux * side
            s = 0.12
            while s < L - 0.15:
                h = int(hashlib.md5(f'{li}:{i}:{side}:{s:.2f}'.encode()).hexdigest()[:8], 16)
                w = 0.26 + 0.12 * (h % 5) / 4
                d = 0.5 + 0.25 * ((h >> 4) % 4) / 3
                off = half + 0.05 + d / 2
                cx, cy = ax + ux * (s + w / 2) + nx * off, ay + uy * (s + w / 2) + ny * off
                hw, hd = w / 2 - 0.01, d / 2
                corners = [(cx + ux * a + nx * b, cy + uy * a + ny * b) for a, b in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd))]
                probe = corners + [(cx, cy), (cx + nx * hd * 0.5, cy + ny * hd * 0.5), (cx - nx * hd * 0.5, cy - ny * hd * 0.5)]
                if not (RECT[0] < cx < RECT[2] and RECT[1] < cy < RECT[3]) or river_d((cx, cy)) < 0.85 + 1.0 + 0.35 + d / 2 \
                        or east_bank_near((cx, cy)) or any(wooded(p) for p in probe) or hits(probe) or occ_hit(probe) or any(on_lane(p) for p in corners + [(cx, cy)]):
                    s += 0.1; continue
                occ_add(corners)
                near = math.hypot(cx - T[0], cy - T[1]) < 14
                floors = (2, 3, 3, 3, 4, 4, 5)[(h >> 8) % 7] if near else (2, 3, 3, 4, 4, 5, 5)[(h >> 8) % 7]
                style = (1, 1, 2, 0, 1, 2, 0, 1)[(h >> 12) % 8] if near else (0, 2, 0, 1, 2, 0, 0, 2)[(h >> 12) % 8]
                slots.append([round(cx, 3), round(cy, 3), round(w - 0.02, 3), round(d, 3), round(math.atan2(-ny, -nx), 4), floors, style])
                s += w
# second pass: the blocks between the lanes close round the temple (Newar houses in rows round inner courts)
U_ = G['courtyard']['U']; V_ = G['courtyard']['V']; ang = math.atan2(U_[1], U_[0])
import random
random.seed(7)
gu = -9.0
while gu < 9.0:
    gv = -9.0
    while gv < 9.0:
        w = random.uniform(0.32, 0.46); d = random.uniform(0.5, 0.68)
        cx = T[0] + U_[0] * gu + V_[0] * gv; cy = T[1] + U_[1] * gu + V_[1] * gv
        gv += w + 0.04
        if math.hypot(gu, gv) > 9.5: continue
        hw, hd = w / 2 - 0.01, d / 2
        corners = [(cx + U_[0] * b + V_[0] * a, cy + U_[1] * b + V_[1] * a) for a, b in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd))]
        probe = corners + [(cx, cy)]
        if not (RECT[0] < cx < RECT[2] and RECT[1] < cy < RECT[3]) or river_d((cx, cy)) < 0.85 + 1.0 + 0.35 + d / 2 \
                or east_bank_near((cx, cy)) or any(wooded(p) for p in probe) or hits(probe) or occ_hit(probe) or any(on_lane(p, 0.12) for p in probe):
            continue
        occ_add(corners)
        fa = ang if random.random() < 0.5 else ang + math.pi
        slots.append([round(cx, 3), round(cy, 3), round(w - 0.02, 3), round(d, 3), round(fa, 4), random.choice((2, 3, 3, 4)), random.choice((1, 1, 2, 0))])
    gu += 0.72
json.dump({'houses': slots}, open(out, 'w'))
print(len(slots), 'houses filled in round Pashupatinath')
