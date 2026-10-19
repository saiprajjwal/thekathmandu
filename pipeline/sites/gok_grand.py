"""Gokarna Mahadev (Gokarneshwor) on the Bagmati.

The first model stood about 70 m from the real temple, in an empty field. This rebuilds it at its OSM position
on the inside of the Bagmati's bend at Gokarna village:
  - the three-tiered pagoda (built 1582) on its plinth, gilded struts, the gilded top roof and pinnacle, four
    doors with toranas;
  - the stone-paved courtyard with the famous gallery of stone sculptures of the gods on pedestals round the
    temple, small shrines and lingas, the Nandi facing the temple, a trident, bell frames, brass lamps;
  - the rest houses (sattals) with open arcades closing the courtyard on three sides, the gate towards the
    village;
  - the Gokarna ghat: stone steps down to the river along the courtyard's river side, cremation platforms at
    either end, chaityas and a pati;
  - the oversized forest blobs standing among the village houses are retired (the house layer fills the
    village from OSM).
Old objects go to KTM_ReplacedGeneric (renamed *_old1). Run in the master.
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3 = P['Builder'], P['mat'], P['M'], P['v3']
L = NS['ktm_lib']
random.seed(41)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Gokarna', 'KTM_Temples3'); L['C2'] = 'KTM_Gokarna'
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
def tag(o):
    for q in [o] + list(o.children_recursive): q['gok_grand'] = 1
    return o
for o in list(coll.objects):
    if o.parent is None and o.get('gok_grand'):
        for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

T = Vector((670.81, 326.24))                      # the temple (OSM outline centre)
A = math.atan2(325.45 - 323.65, 672.42 - 670.36)  # along the river here (north-east)
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))   # V away from the river (north-west)
def W(u, v): return T + U * u + V * v
CU0, CU1, CV0, CV1 = -2.3, 2.3, -0.85, 2.9
DEP = 0.5

t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
Z0 = max(ground_at(*W(u, v)) for u in (CU0, 0, CU1) for v in (0, CV1)) + 0.02
ZR = ground_at(*W(0, CV0 - 0.45))
LOG.append(('ground', round(Z0, 3), 'river side', round(ZR, 3)))

# retire the first model and the forest blobs standing among the village houses
for nm in [o.name for o in bpy.data.objects if o.parent is None and o.users_collection and o.users_collection[0].name not in ('KTM_ReplacedGeneric',)
           and not o.get('gok_grand') and (o.name.startswith(('GKM_', 'GK_Ghat')) or o.name in ('GokarnaMahadev', 'Offerings_GokarnaMahadev'))]:
    retire(bpy.data.objects[nm]); LOG.append(('retired', nm))
for o in list(bpy.data.objects):
    if o.parent is None and o.name.startswith('GK_Forest') and o.users_collection and o.users_collection[0].name != 'KTM_ReplacedGeneric':
        bb = [o.matrix_world @ Vector(k) for k in o.bound_box]; c = sum(bb, Vector()) / 8
        if (c.x < 686 and c.y > 329) or (c.xy - T).length < 6: retire(o); LOG.append(('retired forest', o.name))

GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick'); ROOF = M('Knit_TempleRoof')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); PLASTER = M('Knit_Plaster'); SIND = M('Knit_Sindoor'); PAVE = M('Knit_DurbarPave')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); STELE = M('Knit_SteleStone') if 'Knit_SteleStone' in bpy.data.materials else STONE
DARKS = mat('GOK_DarkStone', (0.3, 0.29, 0.27), rough=0.7); CREAM = mat('PSP_Cream', (0.86, 0.80, 0.64), rough=0.8)
LINGA = mat('PSP_LingaStone', (0.12, 0.12, 0.13), rough=0.4); WIN = M('Glass_Window'); SLATED = M('Knit_SlateDoor')
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))

# ------------------------------------------------------------------ the temple
SXY, SZ = 1.0, 1.35
e = L['pagoda']('GOK_Temple', (T.x, T.y, Z0), A, 3, 0.07, 1.62, 0.1,
                [(0.46, 0.42, 0.84, 0.26, 0.5), (0.35, 0.3, 0.66, 0.24, 0.5), (0.25, 0.26, 0.49, 0.24, 0.12)], wallm=REDW)
L['gild'](e)
for o in e.children_recursive:
    if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
    if o.name.startswith(('GOK_Temple_Roof0', 'GOK_Temple_Roof1')) and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(ROOF)   # tiled lower roofs, the top one stays gilded
e.scale = (SXY, SXY, SZ); tag(e)
B = Builder('GOK_TempleOrn', coll)
z0 = Z0 + 0.21 * SZ
for k in range(4):
    a = A + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    B.box(0.3, 0.04, 0.4 * SZ, v3(T + n * 0.465, z0 + 0.2 * SZ), GOLD, rz=a + math.pi / 2)
    B.box(0.22, 0.03, 0.34 * SZ, v3(T + n * 0.485, z0 + 0.17 * SZ), M('Knit_SlateDoor'), rz=a + math.pi / 2)
    B.cyl(0.14, 0.14, 0.025, v3(T + n * 0.49, z0 + 0.42 * SZ), GOLD, seg=18, rz=a, ry=math.pi / 2)
    for s in (-1, 1):   # stone lions guarding the doors
        q = T + n * 0.72 + Vector((-n.y, n.x)) * 0.2 * s
        B.box(0.08, 0.08, 0.05, v3(q, Z0 + 0.235), STONE); B.sphere(0.04, v3(q, Z0 + 0.3), STONE, sub=1, scale=(0.9, 1.1, 1.3), rz=a)
B.done()
occ(T, 0.95)

# ------------------------------------------------------------------ courtyard paving
B = Builder('GOK_Court', coll)
cc = W((CU0 + CU1) / 2, (CV0 + CV1) / 2)
B.box(CU1 - CU0, CV1 - CV0, 0.4, v3(cc, Z0 - 0.19), STONE, rz=A)
B.box(CU1 - CU0 - 0.04, CV1 - CV0 - 0.04, 0.02, v3(cc, Z0 + 0.02), PAVE, rz=A)
# the gallery of stone gods round the temple: stelae on pedestals, facing the temple
SPOTS = []
for ring, n_ in ((1.25, 22), (1.6, 26)):
    for k in range(n_):
        a = k / n_ * 2 * math.pi; q = T + Vector((math.cos(a), math.sin(a))) * ring
        d = q - T; u, v = d.dot(U), d.dot(V)
        if not (CU0 + 0.25 < u < CU1 - 0.25 and CV0 + 0.2 < v < CV1 - 0.6): continue
        if abs(v - 1.4) < 0.25 and abs(u) < 0.35: continue          # the walk from the gate to the west door
        face = math.atan2(-d.y, -d.x)
        B.box(0.12, 0.12, 0.08, v3(q, Z0 + 0.06), STONE, rz=face)
        h = random.uniform(0.18, 0.26)
        B.box(0.1, 0.035, h, v3(q, Z0 + 0.1 + h / 2), DARKS if random.random() < 0.6 else STELE, rz=face + math.pi / 2)
        B.cyl(0.05, 0.05, 0.03, v3(q, Z0 + 0.1 + h), DARKS, seg=10, rx=math.pi / 2, rz=face)
        SPOTS.append(q)
# Nandi facing the temple's north-west door, trident, bells, lamps, linga shrines
nd = W(0, 1.25)
B.box(0.32, 0.22, 0.08, v3(nd + V * 0.05, Z0 + 0.06), STONE, rz=A + math.pi / 2)
B.sphere(0.08, v3(nd + V * 0.05, Z0 + 0.16), DARKS, sub=2, scale=(1.5, 0.75, 0.7), rz=A + math.pi / 2)
B.sphere(0.045, v3(nd - V * 0.07, Z0 + 0.2), DARKS, sub=2, rz=A + math.pi / 2)
tr = W(0.55, 1.3)
B.box(0.12, 0.12, 0.06, v3(tr, Z0 + 0.05), STONE); B.cyl(0.012, 0.012, 0.7, v3(tr, Z0 + 0.42), GOLD, seg=8)
for s in (-1, 0, 1): B.cyl(0.009, 0.0, 0.1 if s else 0.13, v3(tr + U * 0.05 * s, Z0 + 0.8), GOLD, seg=6)
B.box(0.13, 0.012, 0.012, v3(tr, Z0 + 0.74), GOLD, rz=A)
for u in (-0.55, 0.9):
    bq = W(u, 2.05)
    for s in (-1, 1): B.box(0.04, 0.04, 0.42, v3(bq + U * 0.15 * s, Z0 + 0.23), DARKW)
    B.box(0.36, 0.04, 0.04, v3(bq, Z0 + 0.44), DARKW, rz=A); B.cyl(0.06, 0.035, 0.1, v3(bq, Z0 + 0.36), BRASS, seg=12)
for k in range(7):
    q = W(-1.8 + k * 0.6, 2.4)
    if abs(q.x - W(0, 2.4).x) < 0.01: continue
    B.box(0.18, 0.18, 0.04, v3(q, Z0 + 0.04), STONE); B.cyl(0.02, 0.02, 0.06, v3(q, Z0 + 0.09), LINGA, seg=8)
    B.pyramid(0.12, 0.02, Z0 + 0.26, Z0 + 0.34, v3(q, 0), BRASS, rz=A)
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)): B.box(0.015, 0.015, 0.2, v3(q + U * 0.08 * sx + V * 0.08 * sy, Z0 + 0.15), DARKW)
B.done()

# ------------------------------------------------------------------ rest houses round three sides, the gate
B = Builder('GOK_Sattals', coll)
def hip(c, ln, dp, za, zb, ang, m, over=0.1):
    t_ = bmesh.new(); a_, b_ = ln / 2 + over, dp / 2 + over; r = max(0.0, a_ - b_)
    base = [t_.verts.new((sx * a_, sy * b_, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = [t_.verts.new((-r, 0, zb - za)), t_.verts.new((r, 0, zb - za))]
    t_.faces.new((base[0], base[1], top[1], top[0])); t_.faces.new((base[2], base[3], top[0], top[1]))
    t_.faces.new((base[1], base[2], top[1])); t_.faces.new((base[3], base[0], top[0])); t_.faces.new(list(reversed(base)))
    bmesh.ops.remove_doubles(t_, verts=t_.verts, dist=1e-5); bmesh.ops.recalc_face_normals(t_, faces=t_.faces)
    B._add(t_, m, Matrix.Translation((c.x, c.y, za)) @ Matrix.Rotation(ang, 4, 'Z'))
def wing(a2, b2, inner_n, floors=1):
    dv = b2 - a2; ln = dv.length
    if ln < 0.3: return
    d = dv.normalized(); ang = math.atan2(d.y, d.x); c = (a2 + b2) / 2 - inner_n * (DEP / 2)
    Fh = 0.42; zt = Z0 + Fh * floors
    B.box(ln, DEP, Fh * floors, v3(c, Z0 + Fh * floors / 2), CREAM, rz=ang)
    nw = max(1, int(ln / 0.3))
    for j in range(nw):
        p = a2 + d * ((j + 0.5) * ln / nw)
        B.box(0.2, 0.02, 0.3, v3(p + inner_n * 0.006, Z0 + 0.17), SLATED, rz=ang)          # open arcade
        B.box(0.035, 0.03, 0.34, v3(p + inner_n * 0.01 + d * (ln / nw / 2), Z0 + 0.19), DARKW, rz=ang)
        B.box(0.1, 0.02, 0.15, v3(p - inner_n * (DEP + 0.006), Z0 + 0.22), DARKW, rz=ang)
    hip(c, ln, DEP, zt, zt + 0.22, ang, ROOF, over=0.12)
GV = (-0.3, 0.3)
for a_, b_ in ((CU0 - DEP, GV[0]), (GV[1], CU1 + DEP)): wing(W(a_, CV1), W(b_, CV1), -V)    # north-west, gate in the middle
for s in (-1, 1):
    u = CU1 if s > 0 else CU0
    wing(W(u, CV0 + 0.4), W(u, CV1), -U * s)
gt = W(0, CV1 + DEP / 2)
B.box(0.7, DEP + 0.1, 0.62, v3(gt, Z0 + 0.31), WST, rz=A); B.box(0.3, DEP + 0.12, 0.42, v3(gt, Z0 + 0.21), SLATED, rz=A)
B.cyl(0.18, 0.18, 0.025, v3(gt + V * (DEP / 2 + 0.06), Z0 + 0.48), GOLD, seg=18, rx=math.pi / 2, rz=A)
hip(gt, 0.7, DEP + 0.1, Z0 + 0.62, Z0 + 0.86, A, ROOF, over=0.14)
B.cyl(0.02, 0.0, 0.1, v3(gt, Z0 + 0.9), GOLD, seg=8)
B.done()
for u in (CU0 - DEP, 0, CU1 + DEP):
    for v in (CV0, 1.0, CV1 + DEP): occ(W(u, v), 0.6)

# ------------------------------------------------------------------ the ghat down to the Bagmati
B = Builder('GOK_Ghat', coll)
zs = Z0; zr = min(ZR, Z0 - 0.3)
for k in range(6):
    v = CV0 - 0.06 - k * 0.09; z = zs - (k + 1) * (zs - zr) / 6
    B.box(CU1 - CU0 + 0.2, 0.1, 0.2, v3(W(0, v), z - 0.08), STONE if k % 2 else WST, rz=A)
for s in (-1, 1):   # cremation platforms at either end, chaityas between
    q = W(s * (CU1 + 0.55), CV0 - 0.3)
    B.box(0.5, 0.42, 0.12, v3(q, zr + 0.04), STONE, rz=A)
    for k in range(3): B.box(0.3, 0.04, 0.04, v3(q + V * (-0.05 + k * 0.05), zr + 0.12 + k * 0.035), DARKW, rz=A)
for u in (-1.6, -0.8, 0.8, 1.6):
    q = W(u, CV0 - 0.1)
    B.box(0.14, 0.14, 0.14, v3(q, Z0 + 0.07), WST, rz=A); B.pyramid(0.08, 0.02, Z0 + 0.14, Z0 + 0.26, v3(q, 0), WST, rz=A)
    B.cyl(0.008, 0.0, 0.05, v3(q, Z0 + 0.29), GOLD, seg=6)
pt = W(CU1 + 0.55, CV0 + 0.5)
for sx in (-1, 1):
    for sy in (-1, 1): B.box(0.04, 0.04, 0.34, v3(pt + U * 0.25 * sx + V * 0.18 * sy, Z0 + 0.17), DARKW)
B.box(0.6, 0.45, 0.06, v3(pt, Z0 + 0.03), STONE, rz=A)
B.pyramid(0.36, 0.06, Z0 + 0.34, Z0 + 0.5, v3(pt, 0), ROOF, rz=A)
B.done()
for u in (CU0 - 0.8, 0, CU1 + 0.8): occ(W(u, CV0 - 0.35), 0.55)

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_Gokarna'] for a, b, c, d in OCC]
json.dump({'landmark': [T.x, T.y], 'angle': A, 'z0': Z0, 'court': [[round(p.x, 3), round(p.y, 3)] for p in (W(CU0, CV0), W(CU1, CV0), W(CU1, CV1), W(CU0, CV1))],
           'gate': [gt.x, gt.y], 'mask': mask, 'statues': [[round(p.x, 3), round(p.y, 3)] for p in SPOTS]},
          open(BASE + 'web_export/gok_grand.json', 'w'), indent=1)
result_log = LOG
