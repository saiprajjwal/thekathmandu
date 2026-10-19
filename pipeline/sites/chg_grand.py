"""Changu Narayan on its hill (new zone).

The oldest temple of the valley (4th century; Manadeva's inscription pillar of 464 AD), a UNESCO World Heritage
monument, on the hilltop of Changu above the Manohara, north of Bhaktapur. Built from OpenStreetMap:
  - the hill as a relief patch: the ridge of Changu running east-west, the village along its crest, the temple
    at its western top, wooded slopes falling north and south;
  - the two-tiered pagoda on its high plinth (about 1.2 m), gilded doors with toranas on all four sides, each
    door guarded by its pair of lions, sarabhas, griffins or elephants, carved struts, golden pinnacle;
  - the courtyard ringed by two-storey rest houses, gates west and east; in front of the west door the kneeling
    Garuda, the pillar topped by the discus, conch and lotus, Manadeva's inscription pillar, the king and queen
    praying on their column; the shrines of Kileshwor (Shiva), Chhinnamasta and Krishna, the stone Vishnus
    (Vishwarup, Vishnu Vikranta, Narasimha, Garuda Narayan) round the court;
  - the stone stair down the west side to the village gate, the brick-paved street east through the village to
    the ticket gate (the village houses come from OSM in the house layer), forest on the slopes.
Run in the master.
"""
import bpy, bmesh, math, random, json, os, base64, struct
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3, smooth, seg_d, inside_v = P['Builder'], P['mat'], P['M'], P['v3'], P['smooth'], P['seg_d'], P['inside']
L = NS['ktm_lib']
random.seed(53)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Changu', 'KTM_Temples3'); L['C2'] = 'KTM_Changu'
def tag(o):
    for q in [o] + list(o.children_recursive): q['chg_grand'] = 1
    return o
_dead = [q.name for c in (coll, bpy.data.collections['KTM_CityGround']) for q in c.objects if q.get('chg_grand')]
for nm in _dead:
    q = bpy.data.objects.get(nm)
    if q: bpy.data.objects.remove(q)
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

E = json.load(open(BASE + 'web_export/osm_changunarayan.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
TP = way(186264410)[:-1]
T = sum(TP, Vector((0.0, 0.0))) / 4
A = math.atan2((TP[1] - TP[0]).y, (TP[1] - TP[0]).x)          # about -14.5 degrees
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))
def W(u, v): return T + U * u + V * v
def UV(p): d = p - T; return d.dot(U), d.dot(V)
CU0, CU1, CV0, CV1, DEP = -1.75, 1.6, -1.6, 1.9, 0.55
GATE_V = -0.25
STREET = way(186264411)[::-1][:-1] + way(341776831)[::-1] + way(205039534)[:5][::-1]   # east gate -> village -> ticket gate
STREET = [p for p in STREET]
WSTAIR = way(1164838446)                                        # village gate (west) -> west court gate
WOODS = [way(e['id']) for e in E if e['type'] == 'way' and e.get('geometry') and (e['tags'].get('natural') == 'wood' or e['tags'].get('landuse') == 'forest')]

# ------------------------------------------------------------------ the hill
t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
RECT = (T.x - 45.0, T.y - 38.0, T.x + 55.0, T.y + 40.0)
CREST = [Vector((984.0, 113.2)), Vector((990.0, 113.6)), W(0, 0), Vector((1006.0, 114.0)), Vector((1013.0, 114.6)), Vector((1022.0, 113.8)), Vector((1032.0, 113.0))]
CREST_H = [4.2, 5.2, 7.0, 6.6, 6.2, 5.4, 4.2]
def crest(p):
    best = (1e9, 0.0)
    for i in range(len(CREST) - 1):
        a, b = CREST[i], CREST[i + 1]; dv = b - a; L2 = dv.length_squared
        t_ = max(0.0, min(1.0, (p - a).dot(dv) / L2)); q = a + dv * t_; d = (p - q).length
        if d < best[0]: best = (d, CREST_H[i] * (1 - t_) + CREST_H[i + 1] * t_)
    return best
def border(p):
    x0, y0, x1, y1 = RECT
    return smooth(0.3, 7.0, min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y))
G_T = ground_at(T.x, T.y)
ZC = G_T + 7.0                                                    # the court level at the top
def hill(p):
    d, h = crest(p)
    top = 2.4 if p.x < 1004 else 3.0
    f = 1.0 if d < top else 1.0 - smooth(0.0, 1.0, (d - top) / 13.0)
    return h * f
def H(x, y):
    p = Vector((x, y)); g = ground_at(x, y)
    z = g + hill(p) * border(p)
    u, v = UV(p)
    w = smooth(0.0, 1.2, max(CU0 - DEP - u, u - CU1 - DEP, CV0 - DEP - v, v - CV1 - DEP, 0.0))   # level court
    if u > CU0 - DEP - 1.2 and u < CU1 + DEP + 1.2 and CV0 - DEP - 1.2 < v < CV1 + DEP + 1.2: z = ZC * (1 - w) + z * w
    return z
S = 0.25
x0, y0, x1, y1 = RECT
nx = int(round((x1 - x0) / S)) + 1; ny = int(round((y1 - y0) / S)) + 1
Z = [[H(x0 + i * S, y0 + j * S) for i in range(nx)] for j in range(ny)]
def Zat(x, y):
    fx = (x - x0) / S; fy = (y - y0) / S; i = min(max(int(fx), 0), nx - 2); j = min(max(int(fy), 0), ny - 2); tx = fx - i; ty = fy - j
    return (Z[j][i] * (1 - tx) + Z[j][i + 1] * tx) * (1 - ty) + (Z[j + 1][i] * (1 - tx) + Z[j + 1][i + 1] * tx) * ty
def gz(p): return Zat(p.x, p.y)
LOG.append(('relief', nx, ny, 'court', round(ZC, 2), 'max', round(max(max(r) for r in Z), 2)))
FOREST = M('Knit_Forest'); CITYG = M('Knit_CityGround'); GRASS = M('Knit_Grass'); PAVE = M('Knit_DurbarPave')
bm = bmesh.new(); vid = {}
def VV(i, j):
    if (i, j) not in vid: vid[(i, j)] = bm.verts.new((x0 + i * S, y0 + j * S, Z[j][i]))
    return vid[(i, j)]
for j in range(ny - 1):
    for i in range(nx - 1):
        f = bm.faces.new((VV(i, j), VV(i + 1, j), VV(i + 1, j + 1), VV(i, j + 1)))
        sl = max(abs(Z[j][i] - Z[j + 1][i + 1]), abs(Z[j][i + 1] - Z[j + 1][i])) / (S * 1.414)
        f.material_index = 0 if sl > 0.28 else (1 if crest(Vector((x0 + (i + 0.5) * S, y0 + (j + 0.5) * S)))[0] < 4 else 2)
me = bpy.data.meshes.new('CHG_Ground'); bm.to_mesh(me); bm.free()
for m_ in (FOREST, CITYG, GRASS): me.materials.append(m_)
for pz in me.polygons: pz.use_smooth = True
go = bpy.data.objects.new('CHG_Ground', me); bpy.data.collections['KTM_CityGround'].objects.link(go); tag(go)
arr = bytearray()
for j in range(ny):
    for i in range(nx): arr += struct.pack('<h', int(round(Z[j][i] * 100)))
json.dump({'zone': 'changunarayan', 'rect_blender': [x0, y0, x1, y1], 'step': S, 'nx': nx, 'ny': ny, 'scale': 0.01,
           'h': base64.b64encode(bytes(arr)).decode()}, open(BASE + 'web_export/relief-changunarayan.json', 'w'))

# ------------------------------------------------------------------ materials
GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick'); ROOF = M('Knit_TempleRoof')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); SIND = M('Knit_Sindoor'); SLATED = M('Knit_SlateDoor'); WIN = M('Glass_Window')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); DARKS = mat('GOK_DarkStone', (0.3, 0.29, 0.27), rough=0.7)
CREAM = mat('PSP_Cream', (0.86, 0.80, 0.64), rough=0.8); LINGA = mat('PSP_LingaStone', (0.12, 0.12, 0.13), rough=0.4)
LEAF = [M('Knit_Pipal1'), M('Knit_Pipal2'), M('Knit_Forest')]; BARK = M('Knit_Bark')
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))
def hip(B, c, ln, dp, za, zb, ang, m, over=0.1):
    t_ = bmesh.new(); a_, b_ = ln / 2 + over, dp / 2 + over; r = max(0.0, a_ - b_)
    base = [t_.verts.new((sx * a_, sy * b_, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = [t_.verts.new((-r, 0, zb - za)), t_.verts.new((r, 0, zb - za))]
    t_.faces.new((base[0], base[1], top[1], top[0])); t_.faces.new((base[2], base[3], top[0], top[1]))
    t_.faces.new((base[1], base[2], top[1])); t_.faces.new((base[3], base[0], top[0])); t_.faces.new(list(reversed(base)))
    bmesh.ops.remove_doubles(t_, verts=t_.verts, dist=1e-5); bmesh.ops.recalc_face_normals(t_, faces=t_.faces)
    B._add(t_, m, Matrix.Translation((c.x, c.y, za)) @ Matrix.Rotation(ang, 4, 'Z'))

# ------------------------------------------------------------------ the temple
SZ = 1.35
e = L['pagoda']('CHG_Temple', (T.x, T.y, ZC), A, 3, 0.1, 1.42, 0.08,
                [(0.43, 0.44, 0.82, 0.28, 0.5), (0.31, 0.3, 0.6, 0.26, 0.12)], wallm=REDW)
for o in e.children_recursive:
    if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
    if '_Roof' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(ROOF)
    if '_Step' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(M('Knit_NewarBrick'))   # brick plinth
e.scale = (1.0, 1.0, SZ); tag(e)
B = Builder('CHG_TempleOrn', coll)
zd = ZC + 0.3 * SZ
GUARD = ['lion', 'sarabha', 'griffin', 'elephant']
for k in range(4):
    a = A + math.pi + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); tt = Vector((-n.y, n.x))   # k=0: the west door
    B.box(0.3, 0.04, 0.4 * SZ, v3(T + n * 0.445, zd + 0.2 * SZ), GOLD, rz=a + math.pi / 2)
    B.box(0.22, 0.03, 0.34 * SZ, v3(T + n * 0.465, zd + 0.17 * SZ), GOLD if k == 0 else SLATED, rz=a + math.pi / 2)
    B.cyl(0.15, 0.15, 0.025, v3(T + n * 0.47, zd + 0.43 * SZ), GOLD, seg=18, rz=a, ry=math.pi / 2)
    for s in (-1, 1):   # the guardian pair on the plinth steps
        q = T + n * 0.68 + tt * 0.22 * s; zq = ZC + 0.2
        B.box(0.1, 0.1, 0.06, v3(q, zq + 0.03), STONE, rz=a)
        kind = GUARD[k]
        if kind == 'elephant':
            B.sphere(0.06, v3(q, zq + 0.12), DARKS, sub=2, scale=(1.3, 0.9, 0.9), rz=a)
            B.cyl(0.012, 0.008, 0.08, v3(q + n * 0.08, zq + 0.08), DARKS, seg=6)
        else:
            B.sphere(0.042, v3(q, zq + 0.12), DARKS if kind != 'griffin' else STONE, sub=2, scale=(0.9, 1.1, 1.35), rz=a)
            B.sphere(0.03, v3(q + n * 0.02, zq + 0.19), DARKS if kind != 'griffin' else STONE, sub=1, rz=a)
            if kind == 'griffin':
                for w in (-1, 1): B.box(0.05, 0.01, 0.06, v3(q + tt * 0.04 * w, zq + 0.16), STONE, rz=a)
B.done()
occ(T, 0.95)

# ------------------------------------------------------------------ the court, the rest houses and the gates
B = Builder('CHG_Court', coll)
cc = W((CU0 + CU1) / 2, (CV0 + CV1) / 2)
B.box(CU1 - CU0 + 2 * DEP, CV1 - CV0 + 2 * DEP, 0.5, v3(cc, ZC - 0.24), STONE, rz=A)
B.box(CU1 - CU0 - 0.03, CV1 - CV0 - 0.03, 0.02, v3(cc, ZC + 0.02), PAVE, rz=A)
def wing(a2, b2, inner_n, floors=2):
    dv = b2 - a2; ln = dv.length
    if ln < 0.3: return
    d = dv.normalized(); ang = math.atan2(d.y, d.x); c = (a2 + b2) / 2 - inner_n * (DEP / 2)
    Fh = 0.42
    B.box(ln, DEP, Fh, v3(c, ZC + Fh / 2), BRICK, rz=ang)
    B.box(ln, DEP + 0.02, 0.04, v3(c, ZC + Fh), DARKW, rz=ang)
    B.box(ln, DEP, Fh - 0.02, v3(c, ZC + Fh * 1.5), BRICK, rz=ang)
    nw = max(1, int(ln / 0.3))
    for j in range(nw):
        p = a2 + d * ((j + 0.5) * ln / nw)
        B.box(0.2, 0.02, 0.3, v3(p + inner_n * 0.006, ZC + 0.17), SLATED, rz=ang)
        B.box(0.035, 0.03, 0.34, v3(p + inner_n * 0.012 + d * (ln / nw / 2), ZC + 0.19), DARKW, rz=ang)
        for sg in (1, -1):
            f = p + inner_n * 0.006 if sg > 0 else p - inner_n * (DEP + 0.006)
            B.box(0.13, 0.02, 0.17, v3(f, ZC + Fh + 0.2), DARKW, rz=ang); B.box(0.09, 0.024, 0.12, v3(f, ZC + Fh + 0.2), WIN, rz=ang)
    hip(B, c, ln, DEP, ZC + 2 * Fh, ZC + 2 * Fh + 0.24, ang, ROOF, over=0.13)
GW = (GATE_V - 0.32, GATE_V + 0.32)
for a_, b_ in ((CV0, GW[0]), (GW[1], CV1)):
    wing(W(CU0, a_), W(CU0, b_), U)          # west, gate in it
    wing(W(CU1, a_), W(CU1, b_), -U)         # east, gate in it
wing(W(CU0 - DEP, CV1), W(CU1 + DEP, CV1), -V)
wing(W(CU0 - DEP, CV0), W(CU1 + DEP, CV0), V)
for s, uu in ((-1, CU0), (1, CU1)):   # the gates: carved door frames with a small roof
    g = W(uu + s * DEP / 2, GATE_V)
    for k in (-1, 1): B.box(0.08, 0.08, 0.62, v3(g + V * 0.3 * k, ZC + 0.31), DARKW)
    B.box(0.08 + DEP, 0.7, 0.05, v3(g, ZC + 0.64), DARKW, rz=A)
    hip(B, g, DEP + 0.1, 0.7, ZC + 0.67, ZC + 0.86, A + math.pi / 2, ROOF, over=0.1)
    B.cyl(0.18, 0.18, 0.02, v3(g + U * (s * (DEP / 2 + 0.05)), ZC + 0.5), GOLD, seg=16, rz=A, ry=math.pi / 2)
B.done()
for u in (CU0 - DEP, 0, CU1 + DEP):
    for v in (CV0 - DEP, 0.15, CV1 + DEP): occ(W(u, v), 0.75)

# ------------------------------------------------------------------ before the west door and round the court
B = Builder('CHG_Statues', coll)
def column(c, h, top):
    B.box(0.16, 0.16, 0.1, v3(c, ZC + 0.05), STONE, rz=A)
    B.cyl(0.035, 0.04, h, v3(c, ZC + 0.1 + h / 2), DARKS, seg=10)
    B.cyl(0.06, 0.04, 0.04, v3(c, ZC + 0.12 + h), DARKS, seg=12)
    return ZC + 0.14 + h
# the kneeling Garuda facing the west door, with a human face, hands joined
gd = W(-1.15, 0.0)
B.box(0.24, 0.2, 0.14, v3(gd, ZC + 0.07), STONE, rz=A)
B.sphere(0.06, v3(gd, ZC + 0.22), DARKS, sub=2, scale=(0.9, 1.0, 1.4), rz=A)
B.sphere(0.035, v3(gd + U * 0.01, ZC + 0.32), DARKS, sub=2, rz=A)
for s in (-1, 1): B.box(0.012, 0.09, 0.07, v3(gd - U * 0.03 + V * 0.07 * s, ZC + 0.24), DARKS, rz=A + 0.3 * s)   # folded wings
# the pillar with the discus, the conch, the lotus and the sword
for s, sym in ((-1, 'chakra'), (1, 'shankha')):
    c = W(-1.25, 0.55 * s); zt = column(c, 0.62, sym)
    if sym == 'chakra': B.cyl(0.07, 0.07, 0.015, v3(c, zt + 0.07), GOLD, seg=18, rx=math.pi / 2, rz=A)
    else: B.sphere(0.045, v3(c, zt + 0.05), WST, sub=2, scale=(1.5, 0.9, 0.9), rz=A)
c = W(-1.25, 0.95); zt = column(c, 0.55, 'lotus'); B.sphere(0.05, v3(c, zt + 0.03), mat('BNK_Lotus', (0.9, 0.55, 0.6), rough=0.7), sub=2, scale=(1, 1, 0.55))
# Manadeva's inscription pillar (464 AD), the oldest in Nepal
c = W(-1.25, -0.95); B.box(0.14, 0.14, 0.08, v3(c, ZC + 0.04), STONE, rz=A); B.box(0.07, 0.07, 0.48, v3(c, ZC + 0.32), DARKS, rz=A)
# the king and queen praying on their column under a gilded umbrella
c = W(-0.95, -1.15); zt = column(c, 0.5, 'king')
for s in (-1, 1): B.sphere(0.03, v3(c + V * 0.035 * s, zt + 0.05), GOLD, sub=1, scale=(0.9, 0.9, 1.4)); B.sphere(0.018, v3(c + V * 0.035 * s, zt + 0.1), GOLD, sub=1)
B.cyl(0.002, 0.002, 0.12, v3(c, zt + 0.12), GOLD, seg=4); B.cyl(0.08, 0.0, 0.04, v3(c, zt + 0.19), GOLD, seg=12)
# Kileshwor (Shiva), Chhinnamasta, Krishna and the stone Vishnus round the court
def mini_pagoda(c, s, tiers, roofm=ROOF):
    B.box(0.5 * s, 0.5 * s, 0.08 * s, v3(c, ZC + 0.04 * s), STONE, rz=A)
    B.box(0.36 * s, 0.36 * s, 0.36 * s, v3(c, ZC + 0.26 * s), BRICK, rz=A)
    zz = ZC + 0.44 * s
    for k in range(tiers):
        hb = (0.36 - k * 0.09) * s
        B.pyramid(hb, hb * 0.35, zz, zz + 0.16 * s, v3(c, 0), roofm, rz=A)
        if k < tiers - 1: B.box(hb * 0.85, hb * 0.85, 0.14 * s, v3(c, zz + 0.2 * s), BRICK, rz=A)
        zz += 0.24 * s
    B.cyl(0.035 * s, 0.0, 0.16 * s, v3(c, zz), GOLD, seg=8)
mini_pagoda(W(-0.95, -0.75), 1.0, 2)            # Kileshwor Mahadev
mini_pagoda(W(1.0, 1.25), 1.1, 2)               # Chhinnamasta
kc = W(1.05, -1.0)                              # Krishna: a small stone shikhara
B.box(0.4, 0.4, 0.08, v3(kc, ZC + 0.04), STONE, rz=A); B.box(0.28, 0.28, 0.3, v3(kc, ZC + 0.23), WST, rz=A)
zz = ZC + 0.38
for k in range(4): hb = 0.14 * (1 - k * 0.18); B.pyramid(hb, hb * 0.85, zz, zz + 0.1, v3(kc, 0), WST, rz=A); zz += 0.1
B.cyl(0.02, 0.0, 0.1, v3(kc, zz + 0.05), GOLD, seg=8)
for (u, v) in ((-0.4, -1.3), (0.2, -1.3), (0.7, -1.35), (-1.4, 1.5), (-0.6, 1.6), (0.25, 1.6), (1.35, 0.4), (1.35, -0.4)):
    q = W(u, v); B.box(0.16, 0.16, 0.08, v3(q, ZC + 0.04), STONE, rz=A)
    h = random.uniform(0.22, 0.3); B.box(0.13, 0.04, h, v3(q, ZC + 0.08 + h / 2), DARKS, rz=A + (math.pi / 2 if abs(u) > 1.2 else 0))
for k in range(5):
    q = W(-1.55, -1.3 + k * 0.6)
    if abs(k * 0.6 - 1.3 - GATE_V) < 0.4: continue
    B.cyl(0.013, 0.02, 0.24, v3(q, ZC + 0.14), BRASS, seg=6); B.cyl(0.035, 0.02, 0.015, v3(q, ZC + 0.27), BRASS, seg=8)
bq = W(0.6, 1.5)
for s in (-1, 1): B.box(0.04, 0.04, 0.42, v3(bq + U * 0.15 * s, ZC + 0.23), DARKW)
B.box(0.36, 0.04, 0.04, v3(bq, ZC + 0.44), DARKW, rz=A); B.cyl(0.06, 0.035, 0.1, v3(bq, ZC + 0.36), BRASS, seg=12)
B.done()

# ------------------------------------------------------------------ the west stair and the village street
Bs = Builder('CHG_Paths', coll)
def resample(pts, step):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L_ = (b - a).length; k = max(1, int(L_ / step))
        out += [a + (b - a) * (j / k) for j in range(1, k + 1)]
    return out
wpts = WSTAIR[:-1] + [W(CU0 - DEP - 0.05, GATE_V)]
R_ = resample(wpts, 0.1); zs = [gz(q) for q in R_]; zs[-1] = ZC
for k in range(1, len(zs)): zs[k] = max(zs[k], zs[k - 1])          # always climbing to the temple
for k, q in enumerate(R_[:-1]):
    b = R_[k + 1]; dv = b - q; ang = math.atan2(dv.y, dv.x)
    Bs.box(dv.length + 0.02, 0.4, 0.1, v3((q + b) / 2, zs[k] - 0.03), STONE if k % 2 else WST, rz=ang)
    if k % 3 == 0:
        nn = Vector((-dv.y, dv.x)).normalized()
        for s in (-1, 1): Bs.box(0.06, 0.06, 0.14, v3(q + nn * 0.22 * s, zs[k] + 0.05), STONE)
    occ(q, 0.3)
vg = WSTAIR[0]   # the village gate at the foot of the stair
for s in (-1, 1): Bs.box(0.1, 0.1, 0.6, v3(vg + Vector((0, 0.3 * s)), gz(vg) + 0.3), BRICK)
Bs.box(0.14, 0.75, 0.06, v3(vg, gz(vg) + 0.62), DARKW); hip(Bs, vg, 0.2, 0.75, gz(vg) + 0.65, gz(vg) + 0.82, math.pi / 2, ROOF, over=0.1)
# the brick street east through the village to the ticket gate
spts = [W(CU1 + DEP + 0.05, GATE_V)] + STREET
R_ = resample(spts, 0.12)
for k, q in enumerate(R_[:-1]):
    b = R_[k + 1]; dv = b - q; ang = math.atan2(dv.y, dv.x); z = (gz(q) + gz(b)) / 2
    Bs.box(dv.length + 0.03, 0.46, 0.06, v3((q + b) / 2, z + 0.0), BRICK, rz=ang)
tg = STREET[-1]
for s in (-1, 1): Bs.box(0.1, 0.1, 0.62, v3(tg + Vector((0, 0.34 * s)), gz(tg) + 0.31), WST)
Bs.box(0.16, 0.8, 0.06, v3(tg, gz(tg) + 0.64), DARKW); hip(Bs, tg, 0.22, 0.8, gz(tg) + 0.67, gz(tg) + 0.84, math.pi / 2, ROOF, over=0.1)
Bs.done()

# ------------------------------------------------------------------ forest on the slopes
Bt = Builder('CHG_Forest', coll)
n = 0; tries = 0
while n < 1500 and tries < 40000:
    tries += 1
    q = Vector((random.uniform(x0 + 1, x1 - 1), random.uniform(y0 + 1, y1 - 1)))
    d, _ = crest(q)
    in_wood = any(inside_v(q, w_) for w_ in WOODS)
    if d < (5.0 if q.x > 1003 else 3.5) and not in_wood: continue        # the village on the crest
    if any(a0 - 0.2 < q.x < a1 + 0.2 and b0 - 0.2 < q.y < b1 + 0.2 for a0, b0, a1, b1 in OCC): continue
    if not in_wood and random.random() < 0.55: continue
    h = gz(q); s = random.uniform(0.75, 1.3)
    Bt.cyl(0.022 * s, 0.016 * s, 0.3 * s, v3(q, h + 0.14 * s), BARK, seg=5)
    lm = random.choice(LEAF)
    Bt.sphere(0.17 * s, v3(q, h + 0.4 * s), lm, sub=1, scale=(1, 1, 0.9)); Bt.sphere(0.12 * s, v3(q + Vector((0.07, 0.04)) * s, h + 0.52 * s), lm, sub=1)
    n += 1
Bt.done()
LOG.append(('trees', n))

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_Changu'] for a, b, c, d in OCC]
json.dump({'landmark': [T.x, T.y], 'angle': A, 'zc': ZC, 'court': [CU0, CU1, CV0, CV1], 'gate_v': GATE_V, 'rect': RECT,
           'garuda': [gd.x, gd.y], 'mask': mask}, open(BASE + 'web_export/chg_grand.json', 'w'), indent=1)
result_log = LOG
