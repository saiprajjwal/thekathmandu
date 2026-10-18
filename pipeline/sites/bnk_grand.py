"""Budhanilkantha where it really is.

The first model stood about 1.4 km south-east of the real temple (its coordinates were approximate) and sank a
little into the ground. This rebuilds it at the OpenStreetMap position (27.77806 N, 85.36222 E), from the
outlines of the compound, the tank and the statue:
  - the walled compound on the slope at the foot of Shivapuri, paved and draped on the ground, with the gate
    towards the main road;
  - the sunken tank with its stone walls and steps, and in the water the great reclining Vishnu (about 5 m)
    on the coils of the serpent Ananta, whose eleven hooded heads rise behind his head; marigold garlands;
  - the railing round the tank, the bell frames, brass lamp stands, small shrines, rest shelters (pati) and a
    pipal tree with its platform, and puja stalls on the lane from the main road.
The old objects go to KTM_ReplacedGeneric (renamed *_old1). Run in the master.
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3, inside_v = P['Builder'], P['mat'], P['M'], P['v3'], P['inside']
random.seed(23)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
LM = geo(27.77806, 85.36222)
def R(x, y): return LM + Vector((x, y))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Budhanilkantha', 'KTM_Temples3')
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
def tag(o):
    for q in [o] + list(o.children_recursive): q['bnk_grand'] = 1
    return o
for o in list(coll.objects) + list(bpy.data.collections['KTM_CityGround'].objects):
    if o.parent is None and o.get('bnk_grand'):
        for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
for nm in [o.name for o in bpy.data.objects if o.parent is None and o.name.startswith('BNK_') and o.users_collection
           and o.users_collection[0].name != 'KTM_ReplacedGeneric' and not o.get('bnk_grand')]:
    retire(bpy.data.objects[nm]); LOG.append(('retired', nm))
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def gz(p):
    o = tinv @ Vector((p.x, p.y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0

STONE = M('Knit_StoneGrey'); PAVE = M('Knit_DurbarPave'); WATER = M('Knit_RiverWater'); BRICK = M('Knit_NewarBrick'); PLASTER = M('Knit_Plaster')
DARKW = M('Knit_DarkWood'); ROOF = M('Knit_TempleRoof'); GOLD = M('Gold'); SIND = M('Knit_Sindoor'); WST = M('Knit_StoneWhite2')
BLACK = mat('BNK_BlackStone', (0.06, 0.07, 0.08), rough=0.35); IRON = mat('BNK_Iron', (0.12, 0.2, 0.15), rough=0.5, metal=0.4)
MARI = mat('BNK_Marigold', (0.98, 0.55, 0.05), rough=0.8); REDC = mat('BNK_RedCloth', (0.75, 0.06, 0.05), rough=0.8)
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9)
LEAF = M('Knit_Pipal1'); BARK = M('Knit_Bark')

COMP = [R(*p) for p in [(-0.01, 3.08), (-0.81, 1.49), (-1.57, -0.14), (2.02, -1.86), (3.57, 1.36)]]
A = math.atan2(-1.86 - (-0.14), 2.02 - (-1.57))        # the compound's long south side, about -26 degrees
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))
TC = R(1.05, 1.05)                                      # centre of the tank
z0 = gz(TC)
LOG.append(('ground', round(z0, 3), 'angle', round(math.degrees(A), 1), 'corners', [round(gz(p) - z0, 2) for p in COMP]))
def W(u, v): return TC + U * u + V * v

# a level terrace for the compound on the slope: a relief patch (the terrain is replaced there in the web too),
# flat at the tank's level inside the compound and blending back into the hillside over two units
import base64, struct
gz_t = gz
xs = [p.x for p in COMP]; ys = [p.y for p in COMP]
RECTB = (min(xs) - 3.0, min(ys) - 3.0, max(xs) + 3.0, max(ys) + 3.0)
psd = P['poly_sd']; smooth = P['smooth']
TL, TW, TD = 1.32, 0.78, 0.22          # tank length, width, depth below the floor
def in_tank(p, m=0.0):
    d = p - TC; return abs(d.dot(U)) < TL / 2 + m and abs(d.dot(V)) < TW / 2 + m
def gz(p):
    w = smooth(-2.0, 0.25, psd(p, COMP))
    return gz_t(p) * (1 - w) + z0 * w
def gz_r(p):   # the terrain patch: as gz, but the ground drops away under the sunken tank (its walls hide the edge)
    return z0 - TD - 0.05 if in_tank(p, 0.3) else gz(p)
S_ = 0.25; bx0, by0, bx1, by1 = RECTB
rnx = int(round((bx1 - bx0) / S_)) + 1; rny = int(round((by1 - by0) / S_)) + 1
RZ = [[gz_r(Vector((bx0 + i * S_, by0 + j * S_))) for i in range(rnx)] for j in range(rny)]
arr = bytearray()
for j in range(rny):
    for i in range(rnx): arr += struct.pack('<h', int(round(RZ[j][i] * 100)))
json.dump({'zone': 'budhanilkantha', 'rect_blender': [bx0, by0, bx1, by1], 'step': S_, 'nx': rnx, 'ny': rny, 'scale': 0.01,
           'h': base64.b64encode(bytes(arr)).decode()}, open(BASE + 'web_export/relief-budhanilkantha.json', 'w'))
gb = bmesh.new(); gv = {}
def GV(i, j):
    if (i, j) not in gv: gv[(i, j)] = gb.verts.new((bx0 + i * S_, by0 + j * S_, RZ[j][i]))
    return gv[(i, j)]
for j in range(rny - 1):
    for i in range(rnx - 1): gb.faces.new((GV(i, j), GV(i + 1, j), GV(i + 1, j + 1), GV(i, j + 1)))
gme = bpy.data.meshes.new('BNK_Ground'); gb.to_mesh(gme); gb.free(); gme.materials.append(M('Knit_CityGround'))
for pz in gme.polygons: pz.use_smooth = True
old = bpy.data.objects.get('BNK_Ground')
if old: bpy.data.objects.remove(old)
go = bpy.data.objects.new('BNK_Ground', gme); bpy.data.collections['KTM_CityGround'].objects.link(go); tag(go)

# ------------------------------------------------------------------ the compound floor (draped) and wall
B = Builder('BNK_Compound', coll)
xs = [p.x for p in COMP]; ys = [p.y for p in COMP]
tb = bmesh.new(); S = 0.2; vid = {}
nx = int((max(xs) - min(xs)) / S) + 2; ny = int((max(ys) - min(ys)) / S) + 2
def VV(i, j):
    if (i, j) not in vid:
        p = Vector((min(xs) + i * S, min(ys) + j * S)); vid[(i, j)] = tb.verts.new((p.x, p.y, gz(p) + 0.03))
    return vid[(i, j)]
for j in range(ny):
    for i in range(nx):
        c = Vector((min(xs) + (i + 0.5) * S, min(ys) + (j + 0.5) * S))
        if inside_v(c, COMP) and not in_tank(c, 0.02): tb.faces.new((VV(i, j), VV(i + 1, j), VV(i + 1, j + 1), VV(i, j + 1)))
B._add(tb, PAVE, Matrix.Identity(4))
n = len(COMP); gate_mid = None
for i in range(n):
    a, b = COMP[i], COMP[(i + 1) % n]; dv = b - a; ln = dv.length; ang = math.atan2(dv.y, dv.x)
    k = max(1, int(ln / 0.3))
    for j in range(k):
        q = a + dv * ((j + 0.5) / k)
        if i == 3 and abs((j + 0.5) / k - 0.35) < 0.08: gate_mid = q; continue    # the gate, on the side towards the road
        zq = gz(q)
        B.box(ln / k + 0.01, 0.1, 0.32, v3(q, zq + 0.16), BRICK, rz=ang)
        B.box(ln / k + 0.02, 0.16, 0.04, v3(q, zq + 0.34), ROOF, rz=ang)
if gate_mid is not None:   # gate with a small tiled roof and the Garuda-topped pillars
    dv = COMP[4] - COMP[3]; ang = math.atan2(dv.y, dv.x); zg = gz(gate_mid)
    for s in (-1, 1):
        q = gate_mid + dv.normalized() * 0.3 * s; B.box(0.12, 0.14, 0.55, v3(q, zg + 0.275), WST, rz=ang); B.sphere(0.05, v3(q, zg + 0.6), GOLD, sub=1)
    B.box(0.75, 0.2, 0.05, v3(gate_mid, zg + 0.57), DARKW, rz=ang)
    B.pyramid(0.36, 0.08, zg + 0.6, zg + 0.74, v3(gate_mid, 0), ROOF, rz=ang)
B.done()

# ------------------------------------------------------------------ the tank and the sleeping Vishnu
B = Builder('BNK_Tank', coll)
zw = z0 - 0.12
for s in (-1, 1):   # coping: a stone rim round the tank (the water stays open)
    B.box(TL + 0.16, 0.08, 0.06, v3(W(0, s * (TW / 2 + 0.04)), z0 + 0.03), STONE, rz=A)
    B.box(0.08, TW, 0.06, v3(W(s * (TL / 2 + 0.04), 0), z0 + 0.03), STONE, rz=A)
for s in (-1, 1):
    B.box(TL + 0.16, 0.08, TD + 0.06, v3(W(0, s * (TW / 2 + 0.04)), z0 - TD / 2 + 0.03), STONE, rz=A)
    B.box(0.08, TW, TD + 0.06, v3(W(s * (TL / 2 + 0.04), 0), z0 - TD / 2 + 0.03), STONE, rz=A)
B.box(TL, TW, 0.02, v3(TC, z0 - TD), STONE, rz=A)
B.box(TL, TW, 0.01, v3(TC, zw), WATER, rz=A)
for k in range(3):   # steps down at the foot end, where the priests go in
    B.box(0.1, 0.36, 0.04, v3(W(TL / 2 - 0.06 - k * 0.1, 0), z0 - 0.04 - k * 0.05), STONE, rz=A)
# Ananta's coils: a bed of stacked rings, the eleven hooded heads rising behind Vishnu's head (west end)
sl = 0.62
for k in range(9):
    u = -sl / 2 + (k + 0.5) * sl / 9
    for layer in range(2):
        B.cyl(0.09, 0.09, 0.05, v3(W(u, 0), zw + 0.03 + layer * 0.05), BLACK, seg=12, rx=math.pi / 2, rz=A + math.pi / 2)
hc = W(-sl / 2 - 0.02, 0)
for k in range(11):   # the hood fan
    a = -math.pi / 2 + k * math.pi / 10
    q = hc + V * (math.sin(a) * 0.17) - U * 0.03; z = zw + 0.2 + math.cos(a) * 0.14
    B.sphere(0.035, v3(q, z), BLACK, sub=1, scale=(0.7, 1.2, 1.0), rz=A)
    B.cyl(0.018, 0.022, 0.12, v3(hc + V * (math.sin(a) * 0.1), zw + 0.14 + math.cos(a) * 0.06), BLACK, seg=6)
# Vishnu lying on his back, head west, four arms, crown
zb = zw + 0.15
B.sphere(0.08, v3(W(-0.02, 0), zb + 0.04), BLACK, sub=2, scale=(2.2, 1.0, 0.65), rz=A)      # body
B.sphere(0.055, v3(W(0.22, 0), zb + 0.03), BLACK, sub=2, scale=(1.6, 0.9, 0.6), rz=A)       # legs
for s in (-1, 1): B.sphere(0.022, v3(W(0.31, 0.035 * s), zb + 0.05), BLACK, sub=1, scale=(0.6, 0.8, 1.4), rz=A)   # feet
B.sphere(0.05, v3(W(-0.22, 0), zb + 0.06), BLACK, sub=2, rz=A)                                # head
B.cyl(0.035, 0.02, 0.07, v3(W(-0.27, 0), zb + 0.08), GOLD, seg=10, rz=A, ry=-math.pi / 2)    # crown
for s in (-1, 1):
    B.sphere(0.02, v3(W(-0.08, 0.075 * s), zb + 0.06), BLACK, sub=1, scale=(2.2, 0.7, 0.7), rz=A)   # upper arms
    B.sphere(0.02, v3(W(0.04, 0.06 * s), zb + 0.08), BLACK, sub=1, scale=(2.0, 0.7, 0.7), rz=A)     # lower arms with the conch and the disc
    B.sphere(0.022, v3(W(0.1, 0.07 * s), zb + 0.1), GOLD if s > 0 else WST, sub=1)
B.box(0.05, 0.2, 0.012, v3(W(-0.13, 0), zb + 0.1), MARI, rz=A)                                # garlands
for k in range(5): B.sphere(0.015, v3(W(-0.05 + k * 0.06, 0), zb + 0.1), MARI if k % 2 else REDC, sub=1)
B.box(0.22, 0.13, 0.008, v3(W(0.1, 0), zb + 0.085), REDC, rz=A)                               # red cloth over the legs
# the railing round the tank, bells and lamp stands
for s in (-1, 1):
    for along, half, nrm in ((U, TL / 2 + 0.2, V * (TW / 2 + 0.2) * s), (V, TW / 2 + 0.2, U * (TL / 2 + 0.2) * s)):
        k = int(half * 2 / 0.12)
        for j in range(k + 1):
            q = TC + nrm + along * (-half + j * 2 * half / k)
            if along is U and s > 0 and abs(-half + j * 2 * half / k) < 0.15: continue
            B.box(0.02, 0.02, 0.3, v3(q, z0 + 0.15), IRON)
        B.box(half * 2 if along is U else 0.02, 0.02 if along is U else half * 2, 0.02, v3(TC + nrm, z0 + 0.29), IRON, rz=A)
for s in (-1, 1):
    bp = W(-TL / 2 - 0.55, 0.45 * s)
    for k in (-1, 1): B.box(0.05, 0.05, 0.5, v3(bp + U * 0.15 * k, gz(bp) + 0.25), DARKW)
    B.box(0.38, 0.05, 0.05, v3(bp, gz(bp) + 0.5), DARKW, rz=A); B.cyl(0.07, 0.045, 0.12, v3(bp, gz(bp) + 0.39), BRASS, seg=12)
    lp = W(TL / 2 + 0.45, 0.35 * s); B.cyl(0.02, 0.035, 0.36, v3(lp, gz(lp) + 0.18), BRASS, seg=8)
    for k in range(3): B.cyl(0.06 - k * 0.012, 0.05 - k * 0.012, 0.01, v3(lp, gz(lp) + 0.2 + k * 0.08), BRASS, seg=12)
B.done()
LOG.append(('tank', round(zw, 3)))

# ------------------------------------------------------------------ shrines, shelters, pipal tree, stalls
Bs = Builder('BNK_Shrines', coll)
def linga(c):
    zc = gz(c); Bs.box(0.22, 0.22, 0.06, v3(c, zc + 0.03), STONE); Bs.cyl(0.03, 0.03, 0.07, v3(c, zc + 0.1), BLACK, seg=8); Bs.sphere(0.03, v3(c, zc + 0.14), BLACK, sub=1)
def mini_pagoda(c, s, rz):
    zc = gz(c); Bs.box(0.5 * s, 0.5 * s, 0.08 * s, v3(c, zc + 0.04 * s), STONE, rz=rz); Bs.box(0.36 * s, 0.36 * s, 0.36 * s, v3(c, zc + 0.26 * s), BRICK, rz=rz)
    Bs.pyramid(0.36 * s, 0.12 * s, zc + 0.44 * s, zc + 0.6 * s, v3(c, 0), ROOF, rz=rz); Bs.cyl(0.035 * s, 0.0, 0.14 * s, v3(c, zc + 0.68 * s), GOLD, seg=8)
def pati(c, ln, rz):
    zc = gz(c); u = Vector((math.cos(rz), math.sin(rz))); v = Vector((-u.y, u.x))
    Bs.box(ln, 0.5, 0.1, v3(c, zc + 0.05), BRICK, rz=rz)
    for k in range(int(ln / 0.35) + 1):
        q = c + u * (-ln / 2 + 0.05 + k * (ln - 0.1) / int(ln / 0.35)) + v * 0.2; Bs.box(0.05, 0.05, 0.36, v3(q, zc + 0.28), DARKW)
    Bs.box(ln, 0.12, 0.5, v3(c - v * 0.2, zc + 0.35), BRICK, rz=rz)
    Bs.box(ln + 0.12, 0.66, 0.05, v3(c, zc + 0.48), ROOF, rz=rz, rx=0.18)
mini_pagoda(W(-1.6, -0.75), 0.9, A); mini_pagoda(W(-1.6, 0.75), 0.8, A)
for k in range(6): linga(W(-0.6 + k * 0.32, 1.05))
for k in range(5): linga(W(-0.4 + k * 0.32, -1.05))
pati(W(0.3, 1.45), 1.6, A); pati(W(-2.2, 0.0), 1.3, A + math.pi / 2)
pp = W(1.85, 0.95); zp = gz(pp)   # the pipal tree on its round platform
Bs.cyl(0.42, 0.42, 0.16, v3(pp, zp + 0.08), BRICK, seg=20); Bs.cyl(0.07, 0.05, 0.6, v3(pp, zp + 0.45), BARK, seg=7)
for k in range(5): Bs.sphere(0.3, v3(pp + Vector((math.cos(k * 1.26), math.sin(k * 1.26))) * 0.2, zp + 0.85 + (k % 2) * 0.12), LEAF, sub=1, scale=(1, 1, 0.8))
Bs.done()
# puja and flower stalls along the lane from the main road to the gate
Bk = Builder('BNK_Stalls', coll)
road = R(4.12, -3.02); gm = gate_mid or W(1.5, -1.6)
d = (gm - road); ln = d.length; d.normalize(); nn = Vector((-d.y, d.x)); ang = math.atan2(d.y, d.x)
TARP = [mat('BNK_Tarp' + str(i), c, rough=0.8) for i, c in enumerate(((0.78, 0.15, 0.12), (0.95, 0.7, 0.1), (0.15, 0.35, 0.75), (0.9, 0.45, 0.1)))]
GOODS = [MARI, REDC, mat('BNK_Goods', (0.95, 0.9, 0.8), rough=0.8), BRASS]
s = 0.2; k = 0
while s < ln - 0.35:
    for sg in (-1, 1):
        q = road + d * s + nn * 0.32 * sg; zq = gz(q)
        Bk.box(0.26, 0.18, 0.12, v3(q, zq + 0.06), DARKW, rz=ang)
        Bk.sphere(0.07, v3(q, zq + 0.13), GOODS[k % 4], sub=1, scale=(1.4, 0.9, 0.45), rz=ang)
        Bk.box(0.3, 0.22, 0.012, v3(q + nn * 0.03 * sg, zq + 0.34), TARP[(k + (sg > 0)) % 4], rz=ang, rx=0.25 * sg)
        for e_ in (-1, 1): Bk.box(0.015, 0.015, 0.34, v3(q + d * 0.13 * e_ - nn * 0.08 * sg, zq + 0.17), DARKW)
        k += 1
    s += 0.32
Bk.done()
Builder.done = _done
MASK = []
for i in range(int((max(xs) - min(xs)) / 0.4) + 1):
    for j in range(int((max(ys) - min(ys)) / 0.4) + 1):
        c = Vector((min(xs) + (i + 0.5) * 0.4, min(ys) + (j + 0.5) * 0.4))
        if inside_v(c, COMP): MASK.append([round(c.x - 0.2, 3), round(c.y - 0.2, 3), round(c.x + 0.2, 3), round(c.y + 0.2, 3), 'KTM_Budhanilkantha'])
q = road
while (q - gm).length > 0.2:   # the stall lane
    MASK.append([round(q.x - 0.45, 3), round(q.y - 0.45, 3), round(q.x + 0.45, 3), round(q.y + 0.45, 3), 'KTM_Budhanilkantha']); q = q + d * 0.3
json.dump({'landmark': [LM.x, LM.y], 'tank': [TC.x, TC.y], 'angle': A, 'z0': z0, 'compound': [[round(p.x, 3), round(p.y, 3)] for p in COMP],
           'gate': [gm.x, gm.y], 'road': [road.x, road.y],
           'mask': MASK},
          open(BASE + 'web_export/bnk_grand.json', 'w'), indent=1)
result_log = LOG
