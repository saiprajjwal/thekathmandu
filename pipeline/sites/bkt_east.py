"""Bhaktapur: Dattatreya Square (Tachupal Tole) and Pottery Square (Talako Tole).

Bhaktapur's oldest square and the potters' square had nothing in the model. Built from OpenStreetMap
(osm_bhaktapur_east.json) with the Durbar Square builders (ktm_squares.py, loaded as a text block):
  - Dattatreya Square: the long brick-paved square of Tachupal Tole; at its east end the three-tiered
    Dattatreya temple (1427) on its high brick plinth, the stair guarded by the two legendary wrestlers, a kneeling
    Garuda before it; at the west end the two-storey rectangular Bhimsen temple with its open ground floor, the
    Bhimsen conduit behind it; Salan Ganesh by the Ganesh pond (Yatachhen Pukhu) north of the square; the Pujari
    Math (now the woodcarving museum) with the 15th-century peacock window on its lane, and the math of the brass
    and bronze museum, both built from their OSM outlines;
  - Pottery Square: the open square of the potters with Jeth Ganesh and a small Vishnu shrine, rows of pots,
    jars and water pitchers drying, straw-and-ash kilns, potters' wheels under awnings, piles of clay and straw.
Run in the master.
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix

src = bpy.data.texts['ktm_squares.py'].as_string()
lib = src.split('# ================================================================ Patan')[0]
K = {}; exec(lib, K)
court, new_pagoda, ground_at, Mk = K['court'], K['new_pagoda'], K['ground_at'], K['M']
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3, inside_v = P['Builder'], P['mat'], P['M'], P['v3'], P['inside']
random.seed(83)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
coll = bpy.data.collections.get('KTM_BhaktapurEast')
if not coll: coll = bpy.data.collections.new('KTM_BhaktapurEast'); bpy.data.collections['KTM_Temples3'].children.link(coll)
NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
NS['ktm_lib']['C2'] = 'KTM_BhaktapurEast'
_dead = [q.name for q in coll.all_objects]
for nm in _dead:
    q = bpy.data.objects.get(nm)
    if q: bpy.data.objects.remove(q)
for nm in ('BKT_Dattatreya', 'BKT_Bhimsen', 'BKT_PujariMath', 'BKT_BrassMath', 'BKT_SalanGanesh'):
    o = bpy.data.objects.get(nm)
    if o:
        for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
def adopt(name):
    o = bpy.data.objects.get(name)
    if not o: return
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        coll.objects.link(q)

E = json.load(open(BASE + 'web_export/osm_bhaktapur_east.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
def ccw(Pl):
    a = sum(Pl[i].x * Pl[(i + 1) % len(Pl)].y - Pl[(i + 1) % len(Pl)].x * Pl[i].y for i in range(len(Pl)))
    return Pl if a > 0 else list(reversed(Pl))

GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick'); ROOF = M('Knit_TempleRoof')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); SIND = M('Knit_Sindoor'); SLATED = M('Knit_SlateDoor'); PAVE = M('Knit_DurbarPave')
WATER = M('Knit_RiverWater'); DARKS = mat('GOK_DarkStone', (0.3, 0.29, 0.27), rough=0.7)
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9)
CLAY = mat('THM_Clay', (0.62, 0.32, 0.18), rough=0.85); CLAYD = mat('THM_ClayDark', (0.42, 0.2, 0.11), rough=0.85)
CLAYW = mat('THM_ClayWet', (0.5, 0.36, 0.28), rough=0.9); ASH = mat('THM_Ash', (0.55, 0.53, 0.5), rough=1.0)
STRAW = mat('THM_Straw', (0.72, 0.6, 0.32), rough=1.0); TARP = mat('THM_Tarp', (0.15, 0.35, 0.7), rough=0.8)
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))

# ================================================================ Dattatreya Square
TACH = way(1192828078)[:-1]
A = math.atan2(-0.12, 3.82)                                   # along the square (south edge)
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))
DT = Vector((1061.07, -282.02)) + U * 0.25
z0 = ground_at(*DT)
B = Builder('BKT_TachupalSquare', coll)
t_ = bmesh.new()                                              # the brick paving of the square, the Dattatreya court beyond
poly = [TACH[0], Vector((1061.85, -281.0)), Vector((1061.9, -283.0)), TACH[1], TACH[2], TACH[3], TACH[4], TACH[5]]
vs = [t_.verts.new((p.x, p.y, ground_at(p.x, p.y) + 0.07)) for p in poly]   # above the road meshes and the web terrain
try:
    t_.faces.new(vs); bmesh.ops.triangulate(t_, faces=t_.faces[:])
except Exception as ex: LOG.append(('paving', str(ex)))
B._add(t_, PAVE, Matrix.Identity(4))
B.done()
# the Dattatreya temple: three tiers on its high plinth, the door to the west
new_pagoda('BKT_Dattatreya', [DT.x, DT.y, 1.25, 1.25], A + math.pi, 4, 3, step_h=0.16, tall=1.25)
adopt('BKT_Dattatreya')
B = Builder('BKT_DattatreyaOrn', coll)
zt = z0 + 4 * 0.16
for s in (-1, 1):   # the two wrestlers on the stair, then lions
    for k, (off, h) in enumerate(((0.78, 0.26), (0.92, 0.2))):
        q = DT - U * off + V * 0.21 * s; zq = z0 + (3 - k) * 0.16
        B.box(0.1, 0.1, 0.05, v3(q, zq + 0.025), STONE, rz=A)
        B.sphere(0.04, v3(q, zq + 0.05 + h * 0.45), DARKS, sub=2, scale=(0.8, 1.0, 1.6), rz=A)
        B.sphere(0.024, v3(q, zq + 0.05 + h * 0.92), DARKS, sub=1)
        if k == 0: B.box(0.016, 0.016, 0.12, v3(q - U * 0.03 + V * 0.03 * s, zq + 0.05 + h * 0.6), DARKS, rz=A, rx=0.5 * s)   # the club raised
for k in range(4): B.box(0.56, 0.13, 0.16 * (4 - k), v3(DT - U * (0.7 + k * 0.13), z0 + 0.08 * (4 - k)), STONE, rz=A + math.pi / 2)
gd = DT - U * 1.55                                             # kneeling Garuda facing the door
B.box(0.2, 0.18, 0.12, v3(gd, z0 + 0.06), STONE, rz=A)
B.sphere(0.05, v3(gd, z0 + 0.19), DARKS, sub=2, scale=(0.9, 1.0, 1.4), rz=A); B.sphere(0.03, v3(gd + U * 0.01, z0 + 0.28), DARKS, sub=1)
for s in (-1, 1): B.box(0.012, 0.08, 0.06, v3(gd - U * 0.03 + V * 0.06 * s, z0 + 0.21), DARKS, rz=A + 0.3 * s)
for s in (-1, 1):                                              # pillars with the conch and discus
    q = DT - U * 1.3 + V * 0.42 * s
    B.box(0.12, 0.12, 0.08, v3(q, z0 + 0.04), STONE); B.cyl(0.025, 0.03, 0.55, v3(q, z0 + 0.35), DARKS, seg=10)
    if s < 0: B.cyl(0.055, 0.055, 0.012, v3(q, z0 + 0.69), GOLD, seg=16, rx=math.pi / 2, rz=A)
    else: B.sphere(0.04, v3(q, z0 + 0.68), WST, sub=2, scale=(1.5, 0.9, 0.9), rz=A)
for k in range(4):                                             # brass lamps along the plinth
    q = DT - U * 0.62 + V * (-0.45 + k * 0.3); B.cyl(0.012, 0.018, 0.2, v3(q, z0 + 0.1), BRASS, seg=6)
B.done()
occ(DT, 0.85); occ(DT - U * 1.3, 0.5)

# the Bhimsen temple at the west end: two storeys, rectangular, the ground floor open
BH = way(1154580059)[:-1]
bc = sum(BH, Vector((0.0, 0.0))) / len(BH); ab = math.atan2((BH[1] - BH[0]).y, (BH[1] - BH[0]).x)
zb = ground_at(*bc)
B = Builder('BKT_Bhimsen', coll)
ub = Vector((math.cos(ab), math.sin(ab))); vb = Vector((-ub.y, ub.x))
lb, wb = (BH[1] - BH[0]).length, (BH[2] - BH[1]).length
B.box(lb + 0.12, wb + 0.12, 0.12, v3(bc, zb + 0.06), BRICK, rz=ab)
for i in range(4):                                             # the open ground floor: columns
    for s in (-1, 1): B.box(0.05, 0.05, 0.38, v3(bc + ub * (-lb / 2 + 0.06 + i * (lb - 0.12) / 3) + vb * (wb / 2 - 0.05) * s, zb + 0.31), DARKW)
B.box(lb * 0.6, wb * 0.5, 0.36, v3(bc, zb + 0.3), REDW, rz=ab)
B.box(lb + 0.06, wb + 0.06, 0.05, v3(bc, zb + 0.52), DARKW, rz=ab)
B.box(lb, wb, 0.38, v3(bc, zb + 0.73), BRICK, rz=ab)
nwin = max(2, int(lb / 0.22))
for j in range(nwin):
    for s in (-1, 1): B.box(0.12, 0.02, 0.16, v3(bc + ub * (-lb / 2 + (j + 0.5) * lb / nwin) + vb * (wb / 2 + 0.005) * s, zb + 0.74), DARKW, rz=ab)
tb = bmesh.new(); a_, b_ = lb / 2 + 0.16, wb / 2 + 0.16
base = [tb.verts.new((sx * a_, sy * b_, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
top = [tb.verts.new((-a_ + b_, 0, 0.3)), tb.verts.new((a_ - b_, 0, 0.3))]
tb.faces.new((base[0], base[1], top[1], top[0])); tb.faces.new((base[2], base[3], top[0], top[1]))
tb.faces.new((base[1], base[2], top[1])); tb.faces.new((base[3], base[0], top[0])); bmesh.ops.recalc_face_normals(tb, faces=tb.faces)
B._add(tb, ROOF, Matrix.Translation((bc.x, bc.y, zb + 0.92)) @ Matrix.Rotation(ab, 4, 'Z'))
for s in (-1, 0, 1): B.cyl(0.02, 0.0, 0.12, v3(bc + ub * (lb / 3) * s, zb + 1.27), GOLD, seg=8)
lp = bc + (DT - bc).normalized() * (wb / 2 + 0.45)               # a lion on a pillar facing the square
B.box(0.12, 0.12, 0.08, v3(lp, zb + 0.04), STONE); B.cyl(0.025, 0.03, 0.5, v3(lp, zb + 0.33), DARKS, seg=8)
B.sphere(0.04, v3(lp, zb + 0.63), GOLD, sub=2, scale=(0.9, 1.2, 1.1))
cd = bc - (DT - bc).normalized() * (wb / 2 + 0.45)              # the Bhimsen conduit behind: a sunken spout court
B.box(0.7, 0.5, 0.05, v3(cd, ground_at(*cd) + 0.025), STONE, rz=ab)
B.box(0.7, 0.08, 0.3, v3(cd - vb * 0.22, ground_at(*cd) + 0.15), BRICK, rz=ab)
B.box(0.4, 0.22, 0.01, v3(cd + vb * 0.02, ground_at(*cd) + 0.055), WATER, rz=ab)
B.cyl(0.015, 0.01, 0.1, v3(cd - vb * 0.16, ground_at(*cd) + 0.2), DARKS, seg=6, rx=1.2, rz=ab)
B.done()
occ(bc, max(lb, wb) / 2 + 0.2); occ(cd, 0.4)

# Salan Ganesh and the Ganesh pond north of the square
PD = way(208031761)[:-1]
B = Builder('BKT_SalanGanesh', coll)
pc = sum(PD, Vector((0.0, 0.0))) / len(PD); zp = min(ground_at(*q) for q in PD)
t_ = bmesh.new()
for k, (sh, dz) in enumerate(((1.08, 0.0), (1.08, 0.07), (0.97, 0.07), (0.9, 0.045), (0.84, 0.02))):
    ring = [t_.verts.new((pc.x + (q.x - pc.x) * sh, pc.y + (q.y - pc.y) * sh, zp + 0.03 + dz)) for q in PD]
    if k:
        for i in range(len(PD)): t_.faces.new((prev[i], prev[(i + 1) % len(PD)], ring[(i + 1) % len(PD)], ring[i]))
    prev = ring
bmesh.ops.recalc_face_normals(t_, faces=t_.faces); B._add(t_, STONE, Matrix.Identity(4))
w = bmesh.new(); w.faces.new([w.verts.new((pc.x + (q.x - pc.x) * 0.86, pc.y + (q.y - pc.y) * 0.86, zp + 0.035)) for q in PD]); B._add(w, WATER, Matrix.Identity(4))
sg = Vector((1058.75, -279.55)); zs = ground_at(*sg)
B.box(0.5, 0.5, 0.1, v3(sg, zs + 0.05), STONE, rz=A); B.box(0.38, 0.38, 0.32, v3(sg, zs + 0.26), BRICK, rz=A)
B.box(0.2, 0.02, 0.22, v3(sg - V * 0.192, zs + 0.22), GOLD, rz=A)
for k in range(2): hb = 0.36 - k * 0.1; B.pyramid(hb, hb * 0.35, zs + 0.42 + k * 0.2, zs + 0.56 + k * 0.2, v3(sg, 0), GOLD if k else ROOF, rz=A)
B.cyl(0.03, 0.0, 0.12, v3(sg, zs + 0.84), GOLD, seg=8); B.sphere(0.04, v3(sg - V * 0.28, zs + 0.12), SIND, sub=1)
B.done()
occ(pc, 1.9); occ(sg, 0.35)

# the Pujari Math (woodcarving museum) and the brass and bronze math, from their outlines
for nm, wid, fl in (('BKT_PujariMath', 1154516435, 3), ('BKT_BrassMath', 1150443376, 3)):
    outer = ccw(way(wid)[:-1]); cxy = sum(outer, Vector((0.0, 0.0))) / len(outer)
    court({'name': nm, 'outer': [[round(p.x, 3), round(p.y, 3)] for p in outer], 'inner': [], 'floors': fl, 'style': 'newar'}, z0=ground_at(*cxy))
    adopt(nm)
    for p in outer: occ(p, 0.05)
    occ(cxy, 0.6)
# the peacock window: on the Pujari Math's lane (east) wall, first floor
B = Builder('BKT_PeacockWindow', coll)
pw = Vector((1063.31, -283.55)); zw = ground_at(*pw) + 0.42 + 0.22; nrm = Vector((1.0, 0.0))
B.box(0.03, 0.34, 0.3, v3(pw + nrm * 0.015, zw), DARKW, rz=0)
B.cyl(0.11, 0.11, 0.02, v3(pw + nrm * 0.035, zw), DARKW, seg=24, ry=math.pi / 2)
for k in range(13):                                            # the fanned tail
    a = -math.pi / 2 + k * math.pi / 12
    q = pw + nrm * 0.05; B.box(0.006, 0.012, 0.095, v3(q + Vector((0, math.cos(a) * 0.05)), zw + math.sin(a) * 0.05), mat('BKT_WoodLight', (0.42, 0.28, 0.16), rough=0.7), rz=0, rx=-a + math.pi / 2)
B.sphere(0.025, v3(pw + nrm * 0.06, zw - 0.02), mat('BKT_WoodLight', (0.42, 0.28, 0.16), rough=0.7), sub=1, scale=(0.8, 1, 1.4))
B.done()

# ================================================================ Pottery Square (Talako Tole)
PS = Vector((998.4, -315.75)); zq = ground_at(*PS)
B = Builder('BKT_PotterySquare', coll)
B.box(2.6, 2.1, 0.02, v3(PS + Vector((0.2, 0.0)), zq + 0.045), mat('BKT_PotteryGround', (0.46, 0.38, 0.3), rough=1.0), rz=0.1)
jg = PS + Vector((0.95, 0.55))                                # Jeth Ganesh
B.box(0.46, 0.46, 0.1, v3(jg, zq + 0.05), STONE, rz=0.1); B.box(0.34, 0.34, 0.3, v3(jg, zq + 0.25), BRICK, rz=0.1)
B.box(0.18, 0.02, 0.2, v3(jg - Vector((0.0, 0.172)), zq + 0.2), GOLD, rz=0.1)
for k in range(2): hb = 0.34 - k * 0.1; B.pyramid(hb, hb * 0.35, zq + 0.4 + k * 0.2, zq + 0.54 + k * 0.2, v3(jg, 0), ROOF, rz=0.1)
B.cyl(0.03, 0.0, 0.12, v3(jg, zq + 0.82), GOLD, seg=8)
vs_ = PS + Vector((-1.0, 0.75))                               # a small Vishnu shrine
B.box(0.3, 0.3, 0.08, v3(vs_, zq + 0.04), STONE); B.box(0.2, 0.2, 0.24, v3(vs_, zq + 0.2), WST)
B.pyramid(0.14, 0.04, zq + 0.32, zq + 0.44, v3(vs_, 0), WST); B.cyl(0.02, 0.0, 0.08, v3(vs_, zq + 0.48), GOLD, seg=6)
def pot(c, z, kind, m):
    if kind == 0: B.sphere(0.035, v3(c, z + 0.035), m, sub=1, scale=(1, 1, 0.95)); B.cyl(0.014, 0.018, 0.02, v3(c, z + 0.075), m, seg=8)
    elif kind == 1: B.cyl(0.025, 0.035, 0.08, v3(c, z + 0.04), m, seg=8); B.cyl(0.02, 0.025, 0.015, v3(c, z + 0.085), m, seg=8)
    elif kind == 2: B.cyl(0.03, 0.022, 0.035, v3(c, z + 0.0175), m, seg=8)
    else:
        for j in range(3): B.cyl(0.018, 0.012, 0.01, v3(c, z + 0.006 + j * 0.01), m, seg=8)
for r in range(9):                                             # the square covered in rows of drying pots
    for k in range(16):
        q = PS + Vector((-0.9 + k * 0.12 + random.uniform(-0.01, 0.01), -0.75 + r * 0.13))
        if (q - jg).length < 0.38 or (q - vs_).length < 0.3 or abs(q.y - PS.y) < 0.12 or random.random() < 0.12: continue
        pot(q, zq + 0.055, (r + k // 4) % 4, random.choice((CLAY, CLAY, CLAYW, CLAYD)))
for kc in (PS + Vector((-1.25, -0.55)), PS + Vector((1.25, -0.6))):   # kilns of straw and ash
    B.sphere(0.24, v3(kc, zq), ASH, sub=2, scale=(1.4, 1.0, 0.55), rz=0.3)
    B.sphere(0.22, v3(kc, zq + 0.02), STRAW, sub=2, scale=(1.35, 0.95, 0.45), rz=0.6)
for wc in (PS + Vector((-0.3, 0.95)), PS + Vector((0.35, 0.98))):    # potters' wheels under awnings
    B.cyl(0.07, 0.07, 0.03, v3(wc, zq + 0.02), DARKS, seg=14); B.cyl(0.025, 0.02, 0.04, v3(wc, zq + 0.05), CLAYW, seg=10)
    for sx in (-1, 1):
        for sy in (-1, 1): B.box(0.015, 0.015, 0.3, v3(wc + Vector((0.18 * sx, 0.12 * sy)), zq + 0.15), DARKW)
    B.box(0.42, 0.3, 0.01, v3(wc, zq + 0.31), TARP, rz=0, rx=0.12)
B.sphere(0.12, v3(PS + Vector((1.3, 0.2)), zq), CLAYW, sub=1, scale=(1.3, 1, 0.6))
B.sphere(0.15, v3(PS + Vector((-1.35, 0.25)), zq), STRAW, sub=1, scale=(1.2, 1, 0.7))
B.done()
occ(jg, 0.3); occ(vs_, 0.22)
OCC.append((PS.x - 1.1, PS.y - 1.05, PS.x + 1.5, PS.y + 1.05))   # the whole square stays open

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_BhaktapurEast'] for a, b, c, d in OCC]
json.dump({'dattatreya': [DT.x, DT.y], 'angle': A, 'bhimsen': [bc.x, bc.y], 'square': [[round(p.x, 3), round(p.y, 3)] for p in poly],
           'pottery': [PS.x, PS.y], 'mask': mask}, open(BASE + 'web_export/bkt_east.json', 'w'), indent=1)
result_log = LOG
