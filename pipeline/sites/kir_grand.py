"""Kirtipur on its hill (new zone).

The old Newar town on a saddle-shaped hill south-west of Kathmandu, about 100 m above the valley floor. Built
from OpenStreetMap:
  - the hill as a relief patch: the western knoll (Uma Maheshwar, Bagh Bhairab), the eastern knoll (Chilancho
    stupa) and the saddle between them, the town's dense brick houses climbing the slopes (house layer, OSM);
  - Bagh Bhairab: the three-tiered temple of the tiger Bhairav in its walled court, its walls hung with the
    swords and shields of the 1767 siege, brass lamps, the open pati along the court;
  - Uma Maheshwar on the top of the western knoll: the tiered temple on a high stepped plinth reached by a
    stone stair guarded by a pair of stone elephants;
  - Chilancho (Chilandeo) stupa (1515) on the eastern knoll with its four corner chaityas and Vajra shrines;
  - the Nagar Mandap Kirti Vihar, the Thai-style monastery below the town with its gilded tiered roofs;
  - the Saraswati shrine and the many chaityas and small shrines of the town at their OSM places.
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
random.seed(61)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Kirtipur', 'KTM_Temples3'); L['C2'] = 'KTM_Kirtipur'
def tag(o):
    for q in [o] + list(o.children_recursive): q['kir_grand'] = 1
    return o
_dead = [q.name for c in (coll, bpy.data.collections['KTM_CityGround']) for q in c.objects if q.get('kir_grand')]
for nm in _dead:
    q = bpy.data.objects.get(nm)
    if q: bpy.data.objects.remove(q)
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

E = json.load(open(BASE + 'web_export/osm_kirtipur.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
def centre(pts): return sum(pts[:-1], Vector((0.0, 0.0))) / (len(pts) - 1)
def edge_angle(pts):
    best = max(range(len(pts) - 1), key=lambda i: (pts[i + 1] - pts[i]).length); d = pts[best + 1] - pts[best]
    return math.atan2(d.y, d.x)
BB = way(317754743); BBT = way(317754748)            # Bagh Bhairab court and temple
UM = way(323644532); UMT = way(323644534)            # Uma Maheshwar compound and temple
CH = way(1074769018)                                  # Chilancho stupa
KV = way(322201559)                                   # Kirti Vihar
SW = way(323987249)                                   # Saraswati
BLDS = [way(e['id']) for e in E if e['type'] == 'way' and e.get('geometry') and e['tags'].get('building')]
KW = centre(UMT); KE = centre(CH)

# ------------------------------------------------------------------ the hill
t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
RECT = (-300.0, -305.0, -178.0, -180.0)
def fall(t_): return 1.0 - smooth(0.0, 1.0, t_)
def border(p):
    x0, y0, x1, y1 = RECT
    return smooth(0.3, 9.0, min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y))
def hill(p):
    w = 9.0 * (1.0 if (p - KW).length < 2.0 else fall(((p - KW).length - 2.0) / 30.0))
    e = 7.8 * (1.0 if (p - KE).length < 1.8 else fall(((p - KE).length - 1.8) / 26.0))
    r = 7.2 * fall(seg_d(p, KW, KE) / 24.0)
    return max(w, e, r)
G_KW = ground_at(KW.x, KW.y)
def H(x, y):
    p = Vector((x, y)); return ground_at(x, y) + hill(p) * border(p)
S = 0.5
x0, y0, x1, y1 = RECT
nx = int(round((x1 - x0) / S)) + 1; ny = int(round((y1 - y0) / S)) + 1
Z = [[H(x0 + i * S, y0 + j * S) for i in range(nx)] for j in range(ny)]
def Zat(x, y):
    fx = (x - x0) / S; fy = (y - y0) / S; i = min(max(int(fx), 0), nx - 2); j = min(max(int(fy), 0), ny - 2); tx = fx - i; ty = fy - j
    return (Z[j][i] * (1 - tx) + Z[j][i + 1] * tx) * (1 - ty) + (Z[j + 1][i] * (1 - tx) + Z[j + 1][i + 1] * tx) * ty
def gz(p): return Zat(p.x, p.y)
LOG.append(('relief', nx, ny, 'top', round(max(max(r) for r in Z), 2)))
FOREST = M('Knit_Forest'); CITYG = M('Knit_CityGround'); GRASS = M('Knit_Grass'); PAVE = M('Knit_DurbarPave')
TOWN = set()   # paved town ground only where the houses stand; fields and grass beyond
for P_ in BLDS:
    c_ = centre(P_) if len(P_) > 2 else P_[0]
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1): TOWN.add((int(math.floor(c_.x)) + di, int(math.floor(c_.y)) + dj))
bm = bmesh.new(); vid = {}
def VV(i, j):
    if (i, j) not in vid: vid[(i, j)] = bm.verts.new((x0 + i * S, y0 + j * S, Z[j][i]))
    return vid[(i, j)]
for j in range(ny - 1):
    for i in range(nx - 1):
        f = bm.faces.new((VV(i, j), VV(i + 1, j), VV(i + 1, j + 1), VV(i, j + 1)))
        sl = max(abs(Z[j][i] - Z[j + 1][i + 1]), abs(Z[j][i + 1] - Z[j + 1][i])) / (S * 1.414)
        cx_, cy_ = int(math.floor(x0 + (i + 0.5) * S)), int(math.floor(y0 + (j + 0.5) * S))
        f.material_index = 0 if sl > 0.32 or (cx_, cy_) not in TOWN else 1
me = bpy.data.meshes.new('KIR_Ground'); bm.to_mesh(me); bm.free()
for m_ in (GRASS, CITYG): me.materials.append(m_)
for pz in me.polygons: pz.use_smooth = True
go = bpy.data.objects.new('KIR_Ground', me); bpy.data.collections['KTM_CityGround'].objects.link(go); tag(go)
arr = bytearray()
for j in range(ny):
    for i in range(nx): arr += struct.pack('<h', int(round(Z[j][i] * 100)))
json.dump({'zone': 'kirtipur', 'rect_blender': [x0, y0, x1, y1], 'step': S, 'nx': nx, 'ny': ny, 'scale': 0.01,
           'h': base64.b64encode(bytes(arr)).decode()}, open(BASE + 'web_export/relief-kirtipur.json', 'w'))

GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick'); ROOF = M('Knit_TempleRoof')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); SIND = M('Knit_Sindoor'); SLATED = M('Knit_SlateDoor')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); DARKS = mat('GOK_DarkStone', (0.3, 0.29, 0.27), rough=0.7)
IRON = mat('KIR_Iron', (0.35, 0.35, 0.37), rough=0.4, metal=0.8); RED = mat('KIR_ThaiRed', (0.62, 0.08, 0.06), rough=0.6)
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))
def plinth(B, c, size, steps, step_h, rz, z0, m=BRICK):
    z = z0
    for k in range(steps):
        s = size - k * 0.12; B.box(s, s, step_h, v3(c, z + step_h / 2), m, rz=rz); z += step_h
    return z
def temple(name, c, rz, z0, tiers, base, wall_h=0.4):
    e = L['pagoda'](name, (c.x, c.y, z0), rz, 2, 0.08, base, 0.1, tiers, wallm=REDW)
    for o in e.children_recursive:
        if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
        if '_Roof' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(ROOF)
        if '_Step' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(BRICK)
    e.scale = (1.0, 1.0, 1.35); tag(e)
    return e

# ------------------------------------------------------------------ Bagh Bhairab
B = Builder('KIR_BaghBhairab', coll)
cB = centre(BB); aB = edge_angle(BB); zB = max(gz(q) for q in BB[:-1]) + 0.02
uB = Vector((math.cos(aB), math.sin(aB))); vB = Vector((-uB.y, uB.x))
B.box(2.75, 2.75, 0.5, v3(cB, zB - 0.24), STONE, rz=aB); B.box(2.7, 2.7, 0.02, v3(cB, zB + 0.02), PAVE, rz=aB)
for k in range(4):   # the court wall with the swords and shields of the siege
    a = aB + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); tt = Vector((-n.y, n.x))
    for s0, s1 in ((-1.35, -0.25), (0.25, 1.35)) if k == 0 else ((-1.35, 1.35),):
        m0 = cB + n * 1.33 + tt * ((s0 + s1) / 2)
        B.box(s1 - s0, 0.1, 0.34, v3(m0, zB + 0.17), BRICK, rz=math.atan2(tt.y, tt.x))
        B.box(s1 - s0 + 0.02, 0.15, 0.04, v3(m0, zB + 0.35), ROOF, rz=math.atan2(tt.y, tt.x))
cT = centre(BBT)
temple('KIR_BaghBhairab_T', cT, aB, zB, [(0.38, 0.4, 0.74, 0.24, 0.5), (0.29, 0.28, 0.58, 0.22, 0.5), (0.2, 0.24, 0.42, 0.22, 0.12)], 1.2)
for k in range(4):   # weapons hung on the temple walls
    a = aB + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); tt = Vector((-n.y, n.x))
    for j in range(5):
        q = cT + n * 0.395 + tt * (-0.28 + j * 0.14); z = zB + 0.16 + 0.35 * 1.35
        if j == 2: continue
        B.cyl(0.035, 0.035, 0.01, v3(q, z), IRON, seg=12, rz=a, ry=math.pi / 2)                  # shield
        B.box(0.01, 0.006, 0.16, v3(q + tt * 0.05, z - 0.02), IRON, rz=a + math.pi / 2, ry=0.4)  # sword
    B.box(0.24, 0.03, 0.34, v3(cT + n * 0.405, zB + 0.16 + 0.19), GOLD if k == 0 else SLATED, rz=a + math.pi / 2)
pt = cB - vB * 0.9   # the pati along the court
for sx in range(-2, 3): B.box(0.04, 0.04, 0.32, v3(pt + uB * 0.3 * sx, zB + 0.16), DARKW)
B.box(1.4, 0.4, 0.06, v3(pt - vB * 0.12, zB + 0.03), STONE, rz=aB)
B.box(1.5, 0.5, 0.04, v3(pt - vB * 0.1, zB + 0.34), ROOF, rz=aB, rx=0.2)
for k in range(4): B.cyl(0.015, 0.022, 0.22, v3(cT + uB * (-0.75 + k * 0.5) + vB * 0.75, zB + 0.13), BRASS, seg=6)
B.done(); occ(cB, 1.5)

# ------------------------------------------------------------------ Uma Maheshwar on the western top
B = Builder('KIR_UmaMaheshwar', coll)
cU = centre(UMT); aU = edge_angle(UMT); zU0 = gz(cU)
uU = Vector((math.cos(aU), math.sin(aU))); vU = Vector((-uU.y, uU.x))
B.box(2.2, 2.2, 0.5, v3(centre(UM), zU0 - 0.24), STONE, rz=aU); B.box(2.15, 2.15, 0.02, v3(centre(UM), zU0 + 0.02), PAVE, rz=aU)
zt = plinth(B, cU, 1.55, 4, 0.12, aU, zU0)                                        # the high stepped plinth
temple('KIR_UmaMaheshwar_T', cU, aU, zt, [(0.42, 0.44, 0.8, 0.26, 0.5), (0.31, 0.3, 0.62, 0.24, 0.5), (0.21, 0.26, 0.45, 0.22, 0.12)], 1.0)
d = -vU   # the stair and its stone elephants, on the side away from Bagh Bhairab
if (cU + vU - cB).length < (cU - vU - cB).length: d = vU
for k in range(5): B.box(0.36, 0.14, 0.1, v3(cU + d * (0.82 + k * 0.14), zt - 0.1 - k * 0.1), STONE, rz=aU)
for s in (-1, 1):
    q = cU + d * 1.15 + Vector((-d.y, d.x)) * 0.32 * s; zq = gz(q) + 0.02
    B.box(0.18, 0.28, 0.1, v3(q, zq + 0.05), STONE, rz=math.atan2(d.y, d.x) + math.pi / 2)
    B.sphere(0.1, v3(q, zq + 0.22), DARKS, sub=2, scale=(0.9, 1.4, 1.0), rz=math.atan2(d.y, d.x) + math.pi / 2)
    B.sphere(0.06, v3(q + d * 0.14, zq + 0.27), DARKS, sub=2, rz=math.atan2(d.y, d.x))
    B.cyl(0.018, 0.01, 0.16, v3(q + d * 0.2, zq + 0.18), DARKS, seg=6)
    for lx, ly in ((-1, -1), (1, -1), (1, 1), (-1, 1)): B.cyl(0.025, 0.025, 0.12, v3(q + d * (0.07 * lx) + Vector((-d.y, d.x)) * (0.05 * ly), zq + 0.16), DARKS, seg=6)
B.done(); occ(centre(UM), 1.25)

# ------------------------------------------------------------------ Chilancho stupa on the eastern knoll
B = Builder('KIR_Chilancho', coll)
cC = centre(CH); aC = edge_angle(CH); zC = gz(cC)
B.box(2.0, 2.0, 0.5, v3(cC, zC - 0.22), STONE, rz=aC); B.box(1.95, 1.95, 0.02, v3(cC, zC + 0.04), PAVE, rz=aC)
z = zC + 0.04
for k, s in enumerate((1.05, 0.95, 0.85)): B.box(s, s, 0.08, v3(cC, z + 0.04), WST2, rz=aC); z += 0.08
B.sphere(0.42, v3(cC, z), WST, sub=3, scale=(1, 1, 0.85))
B.box(0.26, 0.26, 0.2, v3(cC, z + 0.43), GOLD, rz=aC)
for k in range(4):   # the eyes on the harmika
    a = aC + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    B.box(0.14, 0.01, 0.04, v3(cC + n * 0.132, z + 0.46), mat('KIR_Eyes', (0.05, 0.05, 0.1), rough=0.6), rz=a + math.pi / 2)
zz = z + 0.53
for k in range(13): r_ = 0.12 - k * 0.0075; B.cyl(r_, r_ - 0.006, 0.035, v3(cC, zz + 0.0175), GOLD, seg=14); zz += 0.035
B.cyl(0.12, 0.0, 0.06, v3(cC, zz + 0.03), GOLD, seg=14); B.cyl(0.015, 0.0, 0.14, v3(cC, zz + 0.12), GOLD, seg=8)
for sx in (-1, 1):   # the four corner chaityas
    for sy in (-1, 1):
        q = cC + Vector((math.cos(aC), math.sin(aC))) * (0.78 * sx) + Vector((-math.sin(aC), math.cos(aC))) * (0.78 * sy)
        B.box(0.26, 0.26, 0.12, v3(q, zC + 0.1), WST2, rz=aC); B.sphere(0.12, v3(q, zC + 0.2), WST, sub=2, scale=(1, 1, 0.8))
        B.box(0.08, 0.08, 0.06, v3(q, zC + 0.32), GOLD, rz=aC); B.cyl(0.04, 0.0, 0.14, v3(q, zC + 0.42), GOLD, seg=8)
for s in range(16):   # strings of prayer flags from the spire
    a = s / 16 * 2 * math.pi
    for k in range(9):
        t_ = (k + 1) / 10; q = cC + Vector((math.cos(a), math.sin(a))) * (1.0 * t_)
        B.box(0.03, 0.004, 0.035, v3(q, zz + 0.05 + (zC + 0.4 - zz) * t_ - math.sin(t_ * math.pi) * 0.12), [GOLD, mat('BDH_FlagB', (0.1, 0.3, 0.8)), WST, RED, mat('BDH_FlagG', (0.1, 0.6, 0.2))][k % 5], rz=a + math.pi / 2)
B.done(); occ(cC, 1.05)

# ------------------------------------------------------------------ Kirti Vihar: a Thai-style monastery
B = Builder('KIR_KirtiVihar', coll)
cK = centre(KV); aK = edge_angle(KV); zK = min(gz(q) for q in KV[:-1]) + 0.02
B.box(2.6, 1.6, 0.4, v3(cK, zK - 0.18), STONE, rz=aK)
B.box(1.6, 0.9, 0.5, v3(cK, zK + 0.27), WST, rz=aK)
for k in range(3):   # stacked gilded roofs with red, the Thai way
    s = 1.0 - k * 0.18
    t_ = bmesh.new(); a_, b_ = 0.95 * s, 0.6 * s
    base = [t_.verts.new((sx * a_, sy * b_, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = [t_.verts.new((-a_ * 0.8, 0, 0.35 * s)), t_.verts.new((a_ * 0.8, 0, 0.35 * s))]
    t_.faces.new((base[0], base[1], top[1], top[0])); t_.faces.new((base[2], base[3], top[0], top[1]))
    t_.faces.new((base[1], base[2], top[1])); t_.faces.new((base[3], base[0], top[0]))
    bmesh.ops.recalc_face_normals(t_, faces=t_.faces)
    B._add(t_, RED if k % 2 else GOLD, Matrix.Translation((cK.x, cK.y, zK + 0.52 + k * 0.17)) @ Matrix.Rotation(aK, 4, 'Z'))
for s in (-1, 1): B.cyl(0.015, 0.0, 0.22, v3(cK + Vector((math.cos(aK), math.sin(aK))) * 0.78 * s, zK + 1.0), GOLD, seg=6)
B.done(); occ(cK, 1.3)

# ------------------------------------------------------------------ Saraswati, chaityas and shrines of the town
B = Builder('KIR_Shrines', coll)
cS = centre(SW); zS = gz(cS)
B.box(0.6, 0.6, 0.08, v3(cS, zS + 0.04), STONE); B.box(0.42, 0.42, 0.34, v3(cS, zS + 0.25), BRICK)
B.pyramid(0.38, 0.12, zS + 0.42, zS + 0.6, v3(cS, 0), ROOF); B.cyl(0.03, 0.0, 0.12, v3(cS, zS + 0.66), GOLD, seg=8)
def in_building(q):
    for P_ in BLDS:
        if abs(P_[0].x - q.x) < 1.5 and abs(P_[0].y - q.y) < 1.5 and inside_v(q, P_[:-1]): return True
    return False
n = 0
for e in E:
    t_ = e.get('tags', {})
    if e['type'] != 'node' or not (t_.get('amenity') == 'place_of_worship' or t_.get('man_made') == 'stupa'): continue
    q = geo(e['lat'], e['lon'])
    if not (x0 + 2 < q.x < x1 - 2 and y0 + 2 < q.y < y1 - 2) or in_building(q): continue
    if any((q - c).length < 1.4 for c in (cB, cU, cC, cK, cS)): continue
    z = gz(q); s = random.uniform(0.9, 1.2)
    if t_.get('religion', '').startswith('buddhist') or t_.get('man_made') == 'stupa':
        B.box(0.2 * s, 0.2 * s, 0.07, v3(q, z + 0.035), STONE); B.box(0.14 * s, 0.14 * s, 0.14 * s, v3(q, z + 0.07 + 0.07 * s), WST2)
        B.sphere(0.08 * s, v3(q, z + 0.21 * s + 0.04), WST, sub=1, scale=(1, 1, 0.8)); B.cyl(0.02 * s, 0.0, 0.1 * s, v3(q, z + 0.33 * s), GOLD, seg=6)
    else:
        B.box(0.22 * s, 0.22 * s, 0.06, v3(q, z + 0.03), STONE); B.box(0.16 * s, 0.16 * s, 0.18 * s, v3(q, z + 0.06 + 0.09 * s), BRICK)
        B.pyramid(0.15 * s, 0.03, z + 0.24 * s, z + 0.34 * s, v3(q, 0), BRASS); B.sphere(0.03, v3(q, z + 0.12 * s), SIND, sub=1)
    occ(q, 0.15); n += 1
B.done()
LOG.append(('shrines', n))

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_Kirtipur'] for a, b, c, d in OCC]
json.dump({'landmark': [cT.x, cT.y], 'bagh': [cB.x, cB.y], 'bagh_angle': aB, 'uma': [cU.x, cU.y], 'chilancho': [cC.x, cC.y], 'vihar': [cK.x, cK.y],
           'rect': RECT, 'mask': mask}, open(BASE + 'web_export/kir_grand.json', 'w'), indent=1)
result_log = LOG
