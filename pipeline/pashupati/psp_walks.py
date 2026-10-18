"""Pashupatinath walks and standing places after the grand pass (psp_grand.py).

- Footways that ran through what now stands there (the courtyard ring, the gatehouse, the temple, Nandi, the
  Pancha Devalaya and Guhyeshwari courts) are cut where they cross it.
- New walks: the pradakshina path round the temple, links through the west, north and south gates out to
  the lanes, and walks into the Pancha Devalaya and Guhyeshwari courts.
- Standing places (pedestrian "squares") for the three courts, with keep-out circles for the temples,
  Nandi and the shrines, written into relief-pashupatinath.json.

usage: python3 pipeline/pashupati/psp_walks.py <psp_grand.json> <streets-in.json>
       (writes public/data/streets-pashupatinath.json and updates public/data/relief-pashupatinath.json)
"""
import json, math, sys

G = json.load(open(sys.argv[1]))
S = json.load(open(sys.argv[2]))
C = G['courtyard']
T = C['T']; U = C['U']; V = C['V']
CU0, CU1, CV, DEP = C['CU0'], C['CU1'], C['CV'], C['DEP']
NG, SG, WG = C['NG'], C['SG'], C['WG']


def W(u, v): return (T[0] + U[0] * u + V[0] * v, T[1] + U[1] * u + V[1] * v)
def UV(p): d = (p[0] - T[0], p[1] - T[1]); return (d[0] * U[0] + d[1] * U[1], d[0] * V[0] + d[1] * V[1])


# obstacles: rectangles in a local frame (origin, angle, u0, u1, v0, v1)
OBS = []
def rect(o, ang, u0, u1, v0, v1, pad=0.06): OBS.append((o, math.cos(ang), math.sin(ang), u0 - pad, u1 + pad, v0 - pad, v1 + pad))
ROT = math.atan2(U[1], U[0])
for a, b in ((CU0 - DEP, NG[0]), (NG[1], 0.55)): rect(T, ROT, a, b, CV, CV + DEP)
for a, b in ((CU0 - DEP, SG[0]), (SG[1], CU1)): rect(T, ROT, a, b, -CV - DEP, -CV)
gv = (WG[0] + WG[1]) / 2
for a, b in ((-CV, WG[0]), (WG[1], CV)): rect(T, ROT, CU0 - DEP, CU0, a, b)
rect(T, ROT, CU0 - DEP - 0.25, CU0 + 0.15, WG[0] - 0.05, gv - 0.2)           # gatehouse, either side of its door
rect(T, ROT, CU0 - DEP - 0.25, CU0 + 0.15, gv + 0.2, WG[1] + 0.05)
rect(T, ROT, -1.2, 1.2, -1.2, 1.2)                                            # temple plinth
rect(T, ROT, -2.38, -1.72, -0.24, 0.24)                                       # Nandi
for x, y in G['shrines']:
    u, v = UV((x, y)); rect(T, ROT, u - 0.22, u + 0.22, v - 0.22, v + 0.22, 0.0)


def court_obs(c, ang, half, gate_k, gap):
    for k in range(4):
        a = ang + k * math.pi / 2
        segs = [(-half - DEP, -gap), (gap, half + DEP)] if k == gate_k else [(-half - DEP, half + DEP)]
        for s0, s1 in segs:
            rect(c, a, half, half + DEP, s0, s1)
PC = G['pancha']; PROT = -0.25; court_obs(PC, PROT, 2.45, 0, 0.35)
GQ = G['guhyeshwari']; GROT = 0.15; court_obs(GQ, GROT, 1.9, 3, 0.3)
rect(PC, PROT, -0.5, 0.5, -0.5, 0.5)
for sx in (-1, 1):
    for sy in (-1, 1): rect(PC, PROT, 1.15 * sx - 0.32, 1.15 * sx + 0.32, 1.15 * sy - 0.32, 1.15 * sy + 0.32)
rect(GQ, GROT, -0.62, 0.62, -0.62, 0.62)


def blocked(p):
    for o, c, s, u0, u1, v0, v1 in OBS:
        dx, dy = p[0] - o[0], p[1] - o[1]
        u = dx * c + dy * s; v = -dx * s + dy * c
        if u0 < u < u1 and v0 < v < v1: return True
    return False


def resample(pts, step=0.08):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); n = max(1, int(L / step))
        for i in range(1, n + 1): out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out


def simplify(pts, tol=0.03):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; L = math.dist(a, b) or 1e-9
    def d(p): return abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L
    i = max(range(1, len(pts) - 1), key=lambda k: d(pts[k]))
    if d(pts[i]) < tol: return [a, b]
    return simplify(pts[:i + 1], tol)[:-1] + simplify(pts[i:], tol)


def plen(p): return sum(math.dist(a, b) for a, b in zip(p, p[1:]))


walks = []; cut = 0
for w in S['walks']:
    pts = [tuple(p) for p in w['pts']]
    rs = resample(pts)
    if not any(blocked(p) for p in rs): walks.append(w); continue
    cut += 1
    run = []
    for p in rs + [None]:
        if p is not None and not blocked(p): run.append(p); continue
        if len(run) > 1 and plen(run) > 0.25:
            nw = dict(w); nw['pts'] = [[round(x, 3), round(y, 3)] for x, y in simplify(run)]
            if 'len' in nw: nw['len'] = round(plen(run) * 12 / 1000 * 1000 / 12, 1)
            walks.append(nw)
        run = []


def nearest(p, skip=()):
    best = None
    for wi, w in enumerate(walks):
        if wi in skip: continue
        P = w['pts']
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]; dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1e-9
            t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2))
            q = (a[0] + dx * t, a[1] + dy * t); d = math.dist(p, q)
            if best is None or d < best[0]: best = (d, wi, i, q)
    return best


def attach(p, maxd=2.5):
    """split the nearest walk at its closest point to p and return that point (so walks join there)"""
    hit = nearest(p)
    if not hit or hit[0] > maxd: return None
    d, wi, i, q = hit
    w = walks[wi]; P = w['pts']; q = [round(q[0], 3), round(q[1], 3)]
    A = P[:i + 1] + [q]; B = [q] + P[i + 1:]
    walks.pop(wi)
    for part in (A, B):
        if plen(part) > 0.05: nw = dict(w); nw['pts'] = part; walks.append(nw)
    return q


def add(pts, w=3):
    walks.append({'w': w, 'len': round(plen(pts), 2), 'pts': [[round(x, 3), round(y, 3)] for x, y in pts], 'psp': 1})


R = 1.5
loop = [W(-R, -0.6), W(-R, R), W(R, R), W(R, -R), W(-R, -R), W(-R, -0.6)]
# west gate: from the lane outside, through the door, round Nandi, onto the circuit
out_w = W(CU0 - DEP - 0.55, gv)
q = attach(out_w)
add(([tuple(q)] if q else []) + [out_w, W(CU0 + 0.25, gv), W(-2.45, -0.62), W(-R, -0.6)])
add(loop, 4)
for gu, sgn in (((NG[0] + NG[1]) / 2, 1), ((SG[0] + SG[1]) / 2, -1)):
    o = W(gu, sgn * (CV + DEP + 0.45))
    q = attach(o)
    add([W(gu, sgn * R), o] + ([tuple(q)] if q else []))
# Pancha Devalaya: in through its gate, round the central shikhara
pu = (math.cos(PROT), math.sin(PROT)); pv = (-pu[1], pu[0])
def PW(u, v): return (PC[0] + pu[0] * u + pv[0] * v, PC[1] + pu[1] * u + pv[1] * v)
o = PW(2.45 + DEP + 0.45, 0); q = attach(o)
add(([tuple(q)] if q else []) + [o, PW(0.75, 0)])
add([PW(0.75, 0), PW(0.75, 0.75), PW(-0.75, 0.75), PW(-0.75, -0.75), PW(0.75, -0.75), PW(0.75, 0)])
# Guhyeshwari: in through the gate on its south side, round the serpent canopy
gu_ = (math.cos(GROT), math.sin(GROT)); gv_ = (-gu_[1], gu_[0])
def GW(u, v): return (GQ[0] + gu_[0] * u + gv_[0] * v, GQ[1] + gu_[1] * u + gv_[1] * v)
o = GW(0, -1.9 - DEP - 0.45); q = attach(o, 4.0)
add(([tuple(q)] if q else []) + [o, GW(0, -0.85)])
add([GW(0, -0.85), GW(0.85, -0.85), GW(0.85, 0.85), GW(-0.85, 0.85), GW(-0.85, -0.85), GW(0, -0.85)])

S['walks'] = walks
json.dump(S, open('public/data/streets-pashupatinath.json', 'w'), separators=(',', ':'))

# standing places, in three.js terms for Pedestrians.addSquare: c (Blender x, y), rot = -angle of u, extents, keep-outs
def three_rot(ang): return -ang
sq = []
ko = [[0, 0, 1.62], [-2.05, 0, 0.42]] + [[round(UV(p)[0], 3), round(UV(p)[1], 3), 0.3] for p in G['shrines']]
sq.append({'c': T, 'rot': three_rot(ROT), 'u0': CU0 + 0.15, 'u1': CU1 - 0.13, 'v0': -CV + 0.2, 'v1': CV - 0.2, 'ko': ko})
sq.append({'c': PC, 'rot': three_rot(PROT), 'u0': -2.2, 'u1': 2.2, 'v0': -2.2, 'v1': 2.2,
           'ko': [[0, 0, 0.6]] + [[1.15 * sx, 1.15 * sy, 0.42] for sx in (-1, 1) for sy in (-1, 1)]})
sq.append({'c': GQ, 'rot': three_rot(GROT), 'u0': -1.65, 'u1': 1.65, 'v0': -1.65, 'v1': 1.65, 'ko': [[0, 0, 0.8]]})
rf = 'public/data/relief-pashupatinath.json'
R_ = json.load(open(rf))
R_['squares'] = sq
R_['gate_w'] = [round(x, 3) for x in W(CU0 - DEP - 0.3, gv)]
R_['courtyard'] = C
# the approach lanes stop at the gatehouse now
for k, line in R_.get('approach', {}).items():
    keep = [q for q in line if not blocked(q)]
    if k == 'west': keep.append(R_['gate_w'])
    R_['approach'][k] = keep
json.dump(R_, open(rf, 'w'), separators=(',', ':'))
print('walks', len(S['walks']), 'cut', cut, 'squares', len(sq), 'gate', R_['gate_w'])
