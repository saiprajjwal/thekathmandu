"""Madhyapur Thimi (new zone).

The old Newar town of potters between Kathmandu and Bhaktapur. Built from OpenStreetMap:
  - Balkumari: the three-tiered temple of the town's mother goddess at the junction where the old road from
    Kathmandu meets the lanes of Purano Thimi, on its brick plinth in the brick-paved square, gilded struts,
    pinnacle and the gilded banner (pataa) hanging from the top roof, the door turned to the square with the
    peacock column of Kumari's mount before it; the small Digu Bhairav shrine in the square, lamp pillars, a bell;
  - Balkumari Pokhari, the stone-lined pond beside the temple with its steps, and the Wammune pond;
  - the sunken stone water spout (dhunge dhara) south of the square;
  - potters' yards in the open courts round the square: rows of pots, jars and water pitchers drying in the sun,
    a straw-and-ash kiln, the potter's wheel under its awning;
  - the many small shrines and chaityas of the town at their OSM places.
The old generic Balkumari and square are retired to KTM_ReplacedGeneric. Run in the master.
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3, inside_v = P['Builder'], P['mat'], P['M'], P['v3'], P['inside']
L = NS['ktm_lib']
random.seed(71)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Thimi', 'KTM_Temples3'); L['C2'] = 'KTM_Thimi'
def tag(o):
    for q in [o] + list(o.children_recursive): q['thm_grand'] = 1
    return o
_dead = [q.name for q in coll.all_objects if q.get('thm_grand')]
for nm in _dead:
    q = bpy.data.objects.get(nm)
    if q: bpy.data.objects.remove(q)
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
for nm in ('Thimi_Balkumari', 'Offerings_Thimi_Balkumari', 'Thimi_Square'):
    o = bpy.data.objects.get(nm)
    if o and o.users_collection and o.users_collection[0] != dst: retire(o); LOG.append(('retired', nm))

E = json.load(open(BASE + 'web_export/osm_thimi.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
def centre(pts): return sum(pts[:-1], Vector((0.0, 0.0))) / (len(pts) - 1)
POND = way(202774148)[:-1]; POND2 = way(509808070)[:-1]
T = Vector((650.12, -260.02))
A = math.atan2(-0.38, 4.25) + 0.12                     # the square's grid, along the Ajima Nani lane
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))
def W(u, v): return T + U * u + V * v
BLDS = [way(e['id']) for e in E if e['type'] == 'way' and e.get('geometry') and e['tags'].get('building')]

t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
def gz(p): return ground_at(p.x, p.y)
Z0 = max(gz(W(u, v)) for u in (-1, 0, 1) for v in (-1.5, 0, 1.5)) + 0.02

GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick')
ROOF = M('Knit_TempleRoof'); DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); SIND = M('Knit_Sindoor'); SLATED = M('Knit_SlateDoor')
PAVE = M('Knit_DurbarPave'); WATER = M('Knit_RiverWater')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); DARKS = mat('GOK_DarkStone', (0.3, 0.29, 0.27), rough=0.7)
CLAY = mat('THM_Clay', (0.62, 0.32, 0.18), rough=0.85); CLAYD = mat('THM_ClayDark', (0.42, 0.2, 0.11), rough=0.85)
CLAYW = mat('THM_ClayWet', (0.5, 0.36, 0.28), rough=0.9); ASH = mat('THM_Ash', (0.55, 0.53, 0.5), rough=1.0)
STRAW = mat('THM_Straw', (0.72, 0.6, 0.32), rough=1.0); TARP = mat('THM_Tarp', (0.15, 0.35, 0.7), rough=0.8)
PEA = mat('THM_Peacock', (0.05, 0.35, 0.4), rough=0.4, metal=0.3)
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))

# ------------------------------------------------------------------ the square and Balkumari
B = Builder('THM_Square', coll)
B.box(3.0, 4.2, 0.3, v3(W(0.1, 0.1), Z0 - 0.14), BRICK, rz=A)                 # the brick-paved square
B.box(2.96, 4.16, 0.02, v3(W(0.1, 0.1), Z0 + 0.02), PAVE, rz=A)
z = Z0 + 0.02
for k, s in enumerate((1.3, 1.16, 1.02)):                                     # the stepped brick plinth
    B.box(s, s, 0.1, v3(T, z + 0.05), BRICK, rz=A); z += 0.1
for k in range(3): B.box(0.36, 0.12, 0.1, v3(W(0.71 + k * 0.08 * 0, 0) + U * (0.06 * (2 - k)), Z0 + 0.07 + k * 0.1), STONE, rz=A + math.pi / 2)
ZT = z
e = L['pagoda']('THM_Balkumari', (T.x, T.y, ZT), A, 2, 0.08, 0.92, 0.1,
                [(0.36, 0.4, 0.7, 0.24, 0.5), (0.27, 0.28, 0.54, 0.22, 0.5), (0.19, 0.24, 0.4, 0.22, 0.12)], wallm=REDW)
for o in e.children_recursive:
    if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
    if '_Roof' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(ROOF)
    if '_Step' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(BRICK)
e.scale = (1.0, 1.0, 1.35); tag(e)
# the gilded door to the square (east), toranas, the banner down the roofs, bells along the eaves
for k in range(4):
    a = A + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    B.box(0.22, 0.03, 0.32, v3(T + n * 0.37, ZT + 0.2), GOLD if k == 0 else SLATED, rz=a + math.pi / 2)
    B.cyl(0.12, 0.12, 0.02, v3(T + n * 0.38, ZT + 0.4), GOLD, seg=16, rz=a, ry=math.pi / 2)
for i in range(7):
    t_ = i / 6; q = T + U * (0.12 + 0.62 * t_)
    B.box(0.1, 0.07, 0.012, v3(q, ZT + 1.55 - 1.1 * t_), GOLD, rz=A, ry=-0.55)
for s in (-1, 1):   # stone lions on the plinth steps
    q = W(0.6, 0.3 * s); B.box(0.08, 0.08, 0.05, v3(q, ZT - 0.08), STONE, rz=A)
    B.sphere(0.04, v3(q, ZT - 0.01), DARKS, sub=2, scale=(0.9, 1.1, 1.35), rz=A); B.sphere(0.028, v3(q + U * 0.02, ZT + 0.06), DARKS, sub=1)
# the peacock column of Kumari's mount before the door
pc = W(1.05, 0.0)
B.box(0.16, 0.16, 0.1, v3(pc, Z0 + 0.07), STONE, rz=A); B.cyl(0.03, 0.035, 0.75, v3(pc, Z0 + 0.5), DARKS, seg=10)
B.cyl(0.06, 0.04, 0.04, v3(pc, Z0 + 0.89), DARKS, seg=12)
B.sphere(0.04, v3(pc, Z0 + 0.95), PEA, sub=2, scale=(1.3, 0.8, 0.9), rz=A)
B.sphere(0.018, v3(pc + U * 0.04, Z0 + 1.0), PEA, sub=1)
B.cyl(0.0, 0.07, 0.015, v3(pc - U * 0.07, Z0 + 0.97), GOLD, seg=12, ry=1.1, rz=A)       # the fanned tail
# Digu Bhairav: a small one-roofed shrine in the square, lamp pillars, the bell
db = W(0.75, 1.35)
B.box(0.42, 0.42, 0.08, v3(db, Z0 + 0.06), STONE, rz=A); B.box(0.3, 0.3, 0.3, v3(db, Z0 + 0.25), BRICK, rz=A)
B.box(0.16, 0.02, 0.22, v3(db + U * 0.152, Z0 + 0.21), SLATED, rz=A + math.pi / 2)
B.pyramid(0.3, 0.08, Z0 + 0.4, Z0 + 0.55, v3(db, 0), ROOF, rz=A); B.cyl(0.025, 0.0, 0.1, v3(db, Z0 + 0.6), GOLD, seg=8)
B.sphere(0.03, v3(db + U * 0.17, Z0 + 0.14), SIND, sub=1)
for u, v in ((0.95, -0.9), (0.95, 0.75), (-0.75, -1.25), (-0.75, 1.25)):
    q = W(u, v); B.box(0.1, 0.1, 0.05, v3(q, Z0 + 0.04), STONE); B.cyl(0.02, 0.025, 0.5, v3(q, Z0 + 0.3), BRASS, seg=8)
    for j in range(3): B.cyl(0.055 - j * 0.012, 0.045 - j * 0.012, 0.01, v3(q, Z0 + 0.2 + j * 0.1), BRASS, seg=10)
bq = W(0.85, -1.55)
for s in (-1, 1): B.box(0.04, 0.04, 0.42, v3(bq + V * 0.15 * s, Z0 + 0.23), DARKW)
B.box(0.04, 0.36, 0.04, v3(bq, Z0 + 0.44), DARKW, rz=A); B.cyl(0.06, 0.035, 0.1, v3(bq, Z0 + 0.36), BRASS, seg=12)
B.done()
occ(T, 0.75)
for u in (-1.3, 0.1, 1.4):
    for v in (-2.0, 0.1, 2.1): occ(W(u, v), 0.75)

# ------------------------------------------------------------------ the ponds and the stone spout
B = Builder('THM_Ponds', coll)
def pond(poly, name):
    c = sum(poly, Vector((0.0, 0.0))) / len(poly); zc = min(gz(q) for q in poly)
    t_ = bmesh.new()
    for k, (sh, dz) in enumerate(((1.14, 0.0), (1.14, 0.07), (1.02, 0.07), (0.95, 0.045), (0.88, 0.02))):   # coping, steps down to the water
        ring = [t_.verts.new((c.x + (q.x - c.x) * sh, c.y + (q.y - c.y) * sh, zc + 0.03 + dz)) for q in poly]
        if k == 0: first = ring
        else:
            for i in range(len(poly)): t_.faces.new((prev[i], prev[(i + 1) % len(poly)], ring[(i + 1) % len(poly)], ring[i]))
        prev = ring
    bmesh.ops.recalc_face_normals(t_, faces=t_.faces)
    B._add(t_, STONE, Matrix.Identity(4))
    w = bmesh.new(); wv = [w.verts.new((c.x + (q.x - c.x) * 0.9, c.y + (q.y - c.y) * 0.9, zc + 0.035)) for q in poly]; w.faces.new(wv)
    B._add(w, WATER, Matrix.Identity(4))
    occ(c, max((q - c).length for q in poly) * 1.1)
    return c
pond(POND, 'Balkumari Pokhari'); pond(POND2, 'Wammune Pukhu')
dh = Vector((647.68, -271.15)); zd = gz(dh)                 # the sunken stone spout
B.box(1.0, 0.7, 0.06, v3(dh, zd + 0.03), STONE, rz=A)                       # the stone court of the spout
B.box(1.0, 0.1, 0.36, v3(dh + V * 0.3, zd + 0.18), BRICK, rz=A)               # back wall with the spout
for s_ in (-1, 1): B.box(0.1, 0.6, 0.2, v3(dh + U * 0.45 * s_, zd + 0.1), BRICK, rz=A)
B.box(0.6, 0.3, 0.01, v3(dh + V * 0.05, zd + 0.065), WATER, rz=A)
B.cyl(0.02, 0.012, 0.14, v3(dh + V * 0.2, zd + 0.24), DARKS, seg=6, rx=1.2, rz=A)
B.sphere(0.035, v3(dh + V * 0.255, zd + 0.27), DARKS, sub=1, scale=(1, 1.2, 1))
occ(dh, 0.55)
B.done()

# ------------------------------------------------------------------ potters' yards
YARDS = [Vector(p) for p in ((648.29, -262.67), (653.67, -265.59), (657.52, -260.16), (643.12, -256.77), (648.19, -253.85), (651.78, -256.66))]
B = Builder('THM_Pottery', coll)
def pot(c, z, kind, m):
    if kind == 0:    # round water pitcher (ghaito)
        B.sphere(0.035, v3(c, z + 0.035), m, sub=1, scale=(1, 1, 0.95)); B.cyl(0.014, 0.018, 0.02, v3(c, z + 0.075), m, seg=8)
    elif kind == 1:  # tall jar
        B.cyl(0.025, 0.035, 0.08, v3(c, z + 0.04), m, seg=8); B.cyl(0.02, 0.025, 0.015, v3(c, z + 0.085), m, seg=8)
    elif kind == 2:  # flower pot / bowl
        B.cyl(0.03, 0.022, 0.035, v3(c, z + 0.0175), m, seg=8)
    else:            # small lamps (diyo), stacked
        for j in range(3): B.cyl(0.018, 0.012, 0.01, v3(c, z + 0.006 + j * 0.01), m, seg=8)
for yi, yc in enumerate(YARDS):
    z = gz(yc) + 0.01; ang = A + random.uniform(-0.2, 0.2)
    u = Vector((math.cos(ang), math.sin(ang))); v = Vector((-u.y, u.x))
    for r in range(4):                                  # rows of pots drying on the ground
        for k in range(9):
            q = yc + u * (-0.55 + k * 0.13 + random.uniform(-0.01, 0.01)) + v * (-0.3 + r * 0.12)
            pot(q, z, (r + yi) % 4, random.choice((CLAY, CLAY, CLAYW, CLAYD)))
    if yi % 2 == 0:   # a kiln: a mound of pots under straw and ash
        kc = yc + u * 0.25 + v * 0.42
        B.sphere(0.22, v3(kc, z), ASH, sub=2, scale=(1.4, 1.0, 0.55), rz=ang)
        B.sphere(0.2, v3(kc, z + 0.02), STRAW, sub=2, scale=(1.35, 0.95, 0.45), rz=ang + 0.3)
    else:             # the potter's wheel under its awning, a pile of clay
        wc = yc - u * 0.35 + v * 0.42
        B.cyl(0.07, 0.07, 0.03, v3(wc, z + 0.02), DARKS, seg=14); B.cyl(0.025, 0.02, 0.04, v3(wc, z + 0.05), CLAYW, seg=10)
        for sx in (-1, 1):
            for sy in (-1, 1): B.box(0.015, 0.015, 0.3, v3(wc + u * 0.18 * sx + v * 0.12 * sy, z + 0.15), DARKW)
        B.box(0.42, 0.3, 0.01, v3(wc, z + 0.31), TARP, rz=ang, rx=0.12)
        B.sphere(0.08, v3(wc + u * 0.28, z), CLAYW, sub=1, scale=(1.2, 1, 0.6))
    occ(yc, 0.65)
B.done()

# ------------------------------------------------------------------ shrines and chaityas of the town
B = Builder('THM_Shrines', coll)
def in_building(q):
    for P_ in BLDS:
        if abs(P_[0].x - q.x) < 1.5 and abs(P_[0].y - q.y) < 1.5 and inside_v(q, P_[:-1]): return True
    return False
n = 0
for e in E:
    t_ = e.get('tags', {})
    if e['type'] != 'node' or not (t_.get('amenity') == 'place_of_worship' or t_.get('historic') in ('monument', 'memorial')): continue
    q = geo(e['lat'], e['lon'])
    if (q - T).length < 1.3 or (q - T).length > 45 or in_building(q): continue
    if any(x0 - 0.1 < q.x < x1 + 0.1 and y0 - 0.1 < q.y < y1 + 0.1 for x0, y0, x1, y1 in OCC): continue
    z = gz(q) + 0.01; s = random.uniform(0.9, 1.2)
    if t_.get('religion', '').startswith('buddhist'):
        B.box(0.2 * s, 0.2 * s, 0.07, v3(q, z + 0.035), STONE); B.box(0.14 * s, 0.14 * s, 0.14 * s, v3(q, z + 0.07 + 0.07 * s), WST2)
        B.sphere(0.08 * s, v3(q, z + 0.21 * s + 0.04), WST, sub=1, scale=(1, 1, 0.8)); B.cyl(0.02 * s, 0.0, 0.1 * s, v3(q, z + 0.33 * s), GOLD, seg=6)
    else:
        B.box(0.22 * s, 0.22 * s, 0.06, v3(q, z + 0.03), STONE); B.box(0.16 * s, 0.16 * s, 0.18 * s, v3(q, z + 0.06 + 0.09 * s), BRICK)
        B.pyramid(0.15 * s, 0.03, z + 0.24 * s, z + 0.34 * s, v3(q, 0), BRASS); B.sphere(0.03, v3(q, z + 0.12 * s), SIND, sub=1)
    occ(q, 0.15); n += 1
B.done()
LOG.append(('shrines', n, 'ground', round(Z0, 3)))

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_Thimi'] for a, b, c, d in OCC]
json.dump({'landmark': [T.x, T.y], 'angle': A, 'z0': Z0, 'yards': [[round(p.x, 3), round(p.y, 3)] for p in YARDS],
           'square': [[round(W(u, v).x, 3), round(W(u, v).y, 3)] for u, v in ((-1.4, -2.0), (1.6, -2.0), (1.6, 2.2), (-1.4, 2.2))],
           'mask': mask}, open(BASE + 'web_export/thm_grand.json', 'w'), indent=1)
result_log = LOG
