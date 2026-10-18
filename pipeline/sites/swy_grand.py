"""Swayambhunath on its hill.

The first model was a smooth green mound with a stupa three times too big, one straight stair and three
shikharas. This rebuilds the hill and the hilltop from OpenStreetMap:
  - the hill as a relief patch (the terrain is replaced there, so houses and people stand on its slopes):
    the flat hilltop is the OSM religious area, the slopes fall about 8 units (the city's 1.5x vertical for the
    ~77 m hill) to the valley, with the lower western knoll; forest on the upper slopes;
  - the great east stairway (the 365 steps) cut into the slope along its real line, from the gate at the
    foot to the Vajra at the top, with parapets, statues of animals on pedestals, the golden Buddhas and
    prayer flags; the other stairs and paths on the west and north;
  - the stupa at its real size (27 m base): ring of prayer wheels, the gilded shrines of the five Buddhas and
    the Taras round the dome, the harmika with the eyes, thirteen gilded rings, umbrella;
  - the great Vajra on its drum with lions, Pratappur and Anantapur shikharas, the Hariti temple, the
    Karmaraja and Drukpa Kagyu monasteries, the Shantipur and every other OSM building on the hilltop,
    the Pur shrines, dozens of chaityas, strings of prayer flags;
  - masks so the house layer keeps off the forest and the hilltop.
Old objects go to KTM_ReplacedGeneric (renamed *_old1). Run in the master.
"""
import bpy, bmesh, math, random, json, os, base64, struct
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3, smooth, seg_d, inside_v = P['Builder'], P['mat'], P['M'], P['v3'], P['smooth'], P['seg_d'], P['inside']
L_ = NS['ktm_lib']
random.seed(17)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')

def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
LM = geo(27.71494, 85.29039)
def R(x, y): return LM + Vector((x, y))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Swayambhu', 'KTM_Landmarks2')
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
def tag(o):
    for q in [o] + list(o.children_recursive): q['swy_grand'] = 1
    return o
for c in (coll, bpy.data.collections['KTM_CityGround']):
    for o in list(c.objects):
        if o.parent is None and o.get('swy_grand'):
            for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
for nm in [o.name for o in bpy.data.objects if o.parent is None and (o.name == 'Swayambhunath' or o.name.startswith('Swayambhu_'))
           and o.users_collection and o.users_collection[0].name not in ('KTM_ReplacedGeneric',) and not o.get('swy_grand')]:
    retire(bpy.data.objects[nm]); LOG.append(('retired', nm))
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

# ------------------------------------------------------------------ OSM
E = json.load(open(BASE + 'web_export/osm_swayambhu.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
SUM = way(115379177)[:-1]                     # the hilltop (religious area)
EAST = way(24707651)                          # the great east stairway, foot (east) -> Vajra
STAIRS = [way(i) for i in (135461252, 142107919, 24684297, 1437106374, 925755319, 1437108574, 619948102, 1437108573, 113280735, 1367636799) if i in WAYS]
PATHS = [way(e['id']) for e in E if e['type'] == 'way' and e.get('tags', {}).get('highway') in ('path', 'footway') and e.get('geometry')
         and min((geo(p['lat'], p['lon']) - LM).length for p in e['geometry']) < 12]

def poly_sd(p):
    d = min(seg_d(p, SUM[i], SUM[(i + 1) % len(SUM)]) for i in range(len(SUM)))
    return -d if inside_v(p, SUM) else d

# ------------------------------------------------------------------ the hill
t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
ZTOP = 8.0
RECT = (LM.x - 40.0, LM.y - 20.0, LM.x + 27.0, LM.y + 28.0)
KNOLL = R(-14.0, 10.0); RIDGE = (R(-5.0, 3.5), R(-22.0, 11.0))
def fall(t): return 1.0 - smooth(0.0, 1.0, t)
def border(p):
    x0, y0, x1, y1 = RECT
    return smooth(0.3, 4.0, min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y))
def hill(p):
    d = poly_sd(p)
    main = ZTOP if d <= 0 else ZTOP * fall(d / 12.0)
    if d <= 0: main += 0.12 * smooth(2.5, 0.0, (p - R(0.05, -0.1)).length)   # the stupa stands on the crown
    ridge = 0.5 * ZTOP * fall(seg_d(p, *RIDGE) / 9.0)
    knoll = 0.62 * ZTOP * fall((p - KNOLL).length / 9.5)
    return max(main, ridge, knoll) * border(p)
# the east stairway: a monotonic climb cut into the slope
cum = [0.0]
for a, b in zip(EAST, EAST[1:]): cum.append(cum[-1] + (b - a).length)
ES = []   # samples (point, s, z)
s = 0.0
while s <= cum[-1]:
    k = max(i for i in range(len(cum)) if cum[i] <= s) if s < cum[-1] else len(cum) - 2
    k = min(k, len(EAST) - 2); f = (s - cum[k]) / max(1e-6, cum[k + 1] - cum[k])
    q = EAST[k].lerp(EAST[k + 1], f); ES.append([q, s, hill(q)]); s += 0.1
m = 0.0
for e in ES: m = max(m, e[2]); e[2] = m              # never down on the way up
for _ in range(6):
    for i in range(1, len(ES) - 1): ES[i][2] = max(ES[i - 1][2], (ES[i - 1][2] + 2 * ES[i][2] + ES[i + 1][2]) / 4)
def east_near(p):
    best = (9, None)
    for i in range(0, len(ES) - 1, 1):
        d = (ES[i][0] - p).length
        if d < best[0]: best = (d, i)
    return best
def H(x, y):
    p = Vector((x, y)); h = hill(p)
    if abs(x - LM.x - 13) < 13 and abs(y - LM.y + 2.5) < 4:
        d, i = east_near(p)
        if i is not None and d < 0.7: h = h + (ES[i][2] - h) * (1 - smooth(0.32, 0.7, d))
    return h
S = 0.25
x0, y0, x1, y1 = RECT
nx = int(round((x1 - x0) / S)) + 1; ny = int(round((y1 - y0) / S)) + 1
Z = []; G0 = []
for j in range(ny):
    row = []; grow = []
    for i in range(nx):
        x, y = x0 + i * S, y0 + j * S
        g = ground_at(x, y); grow.append(g); row.append(g + H(x, y))
    Z.append(row); G0.append(grow)
def Zat(x, y):
    fx = (x - x0) / S; fy = (y - y0) / S; i = min(max(int(fx), 0), nx - 2); j = min(max(int(fy), 0), ny - 2); tx = fx - i; ty = fy - j
    return (Z[j][i] * (1 - tx) + Z[j][i + 1] * tx) * (1 - ty) + (Z[j + 1][i] * (1 - tx) + Z[j + 1][i + 1] * tx) * ty
LOG.append(('relief', nx, ny, 'top', round(max(max(r) for r in Z), 2)))

# ground mesh
FOREST = M('Knit_Forest'); CITYG = M('Knit_CityGround'); GRASS = M('Knit_Grass'); PAVE = M('Knit_DurbarPave')
EARTH = mat('SWY_Earth', (0.45, 0.38, 0.27), rough=0.95)
bm = bmesh.new(); vid = {}
def VV(i, j):
    k = (i, j)
    if k not in vid: vid[k] = bm.verts.new((x0 + i * S, y0 + j * S, Z[j][i]))
    return vid[k]
for j in range(ny - 1):
    for i in range(nx - 1):
        f = bm.faces.new((VV(i, j), VV(i + 1, j), VV(i + 1, j + 1), VV(i, j + 1)))
        x, y = x0 + (i + 0.5) * S, y0 + (j + 0.5) * S
        h = (Z[j][i] + Z[j + 1][i + 1]) / 2 - (G0[j][i] + G0[j + 1][i + 1]) / 2
        sl = max(abs(Z[j][i] - Z[j + 1][i + 1]), abs(Z[j][i + 1] - Z[j + 1][i])) / (S * 1.414)
        if inside_v(Vector((x, y)), SUM) and h > ZTOP - 0.2: f.material_index = 3
        elif h > 0.8: f.material_index = 4 if sl > 2.2 else 0
        elif h > 0.12: f.material_index = 2
        else: f.material_index = 1
me = bpy.data.meshes.new('SWY_Ground'); bm.to_mesh(me); bm.free()
for m_ in (FOREST, CITYG, GRASS, PAVE, EARTH): me.materials.append(m_)
for pz in me.polygons: pz.use_smooth = True
old = bpy.data.objects.get('SWY_Ground')
if old: bpy.data.objects.remove(old)
go = bpy.data.objects.new('SWY_Ground', me); bpy.data.collections['KTM_CityGround'].objects.link(go); tag(go)

# relief for the web: int16 (mm), row-major from (x0, y0)
arr = bytearray()
for j in range(ny):
    for i in range(nx): arr += struct.pack('<h', int(round(Z[j][i] * 1000)))
json.dump({'zone': 'swayambhu', 'rect_blender': [x0, y0, x1, y1], 'step': S, 'nx': nx, 'ny': ny, 'scale': 0.001,
           'h': base64.b64encode(bytes(arr)).decode()}, open(BASE + 'web_export/relief-swayambhu.json', 'w'))

# ------------------------------------------------------------------ materials
WHITE = M('Knit_StoneWhite'); WHITE2 = M('Knit_StoneWhite2'); GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); BRICK = M('Knit_NewarBrick')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); ROOF = M('Knit_TempleRoof'); WIN = M('Glass_Window'); PLASTER = M('Knit_Plaster')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); SAFF = mat('BDH_Saffron', (0.95, 0.62, 0.12), rough=0.7)
RED = mat('BDH_RedTrim', (0.62, 0.12, 0.08), rough=0.7); MAROON = mat('SWY_Maroon', (0.45, 0.08, 0.07), rough=0.7)
EYEW = mat('BDH_EyeWhite', (0.95, 0.95, 0.93), rough=0.6); EYEB = mat('BDH_EyeBlue', (0.08, 0.16, 0.42), rough=0.5); EYEK = mat('BDH_EyeBlack', (0.03, 0.03, 0.03), rough=0.5)
FLAGC = [mat('BDH_Flag' + n, c, rough=0.8) for n, c in (('B', (0.1, 0.3, 0.8)), ('W', (0.95, 0.95, 0.95)), ('R', (0.8, 0.1, 0.08)), ('G', (0.1, 0.55, 0.2)), ('Y', (0.95, 0.8, 0.1)))]
STAT = mat('SWY_StatueStone', (0.42, 0.42, 0.4), rough=0.8)

def lathe(B, prof, c, m, seg=40):
    t = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([t.verts.new((c.x + r * math.cos(a), c.y + r * math.sin(a), z)) for a in [k * 2 * math.pi / seg for k in range(seg)]] if r > 1e-5 else [t.verts.new((c.x, c.y, z))])
    for A, Bv in zip(rings, rings[1:]):
        for k in range(seg):
            if len(A) == 1: t.faces.new((A[0], Bv[k], Bv[(k + 1) % seg]))
            elif len(Bv) == 1: t.faces.new((A[k], A[(k + 1) % seg], Bv[0]))
            else: t.faces.new((A[k], A[(k + 1) % seg], Bv[(k + 1) % seg], Bv[k]))
    bmesh.ops.recalc_face_normals(t, faces=t.faces); B._add(t, m, Matrix.Identity(4))
def prism(B, poly, za, zb, m):
    t = bmesh.new(); lo = [t.verts.new((p.x, p.y, za)) for p in poly]; hi = [t.verts.new((p.x, p.y, zb)) for p in poly]
    n = len(poly)
    for i in range(n): j = (i + 1) % n; t.faces.new((lo[i], lo[j], hi[j], hi[i]))
    t.faces.new(hi); t.faces.new(list(reversed(lo)))
    bmesh.ops.recalc_face_normals(t, faces=t.faces); B._add(t, m, Matrix.Identity(4))
def hip(B, c, ln, dp, za, zb, ang, m, over=0.08):
    t = bmesh.new(); a, b = ln / 2 + over, dp / 2 + over; r = max(0.0, a - b) if ln >= dp else 0.0; rb = 0.0 if ln >= dp else max(0.0, b - a)
    base = [t.verts.new((sx * a, sy * b, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = [t.verts.new((-r, -rb, zb - za)), t.verts.new((r, -rb, zb - za)), t.verts.new((r, rb, zb - za)), t.verts.new((-r, rb, zb - za))]
    for i in range(4): j = (i + 1) % 4; t.faces.new((base[i], base[j], top[j], top[i]))
    t.faces.new(list(reversed(base))); bmesh.ops.remove_doubles(t, verts=t.verts, dist=1e-5)
    for f in list(t.faces):
        if f.calc_area() < 1e-8: t.faces.remove(f)
    bmesh.ops.recalc_face_normals(t, faces=t.faces); B._add(t, m, Matrix.Translation((c.x, c.y, za)) @ Matrix.Rotation(ang, 4, 'Z'))

OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))
def free(c, r):
    return not any(a - r < c.x < b + r and d - r < c.y < e + r for a, d, b, e in OCC)

# ------------------------------------------------------------------ the stupa
B = Builder('SWY_Stupa', coll)
SC = R(0.05, -0.10); zs = Zat(SC.x, SC.y)
lathe(B, [(0.0, zs), (1.25, zs), (1.25, zs + 0.1), (1.12, zs + 0.1), (1.12, zs + 0.22), (1.02, zs + 0.22)], SC, WHITE2)
nwh = 0
for k in range(72):   # prayer wheels round the base
    a = k * 2 * math.pi / 72; p = SC + Vector((math.cos(a), math.sin(a))) * 1.19
    B.cyl(0.03, 0.03, 0.085, v3(p, zs + 0.15), BRASS, seg=8); nwh += 1
RD, HD = 0.95, 1.05
lathe(B, [(RD * math.cos(a), zs + 0.22 + HD * math.sin(a)) for a in [k * math.pi / 2 / 14 for k in range(15)]], SC, WHITE, seg=56)
for k in range(12):
    a0 = k * 2 * math.pi / 12; t_ = bmesh.new(); vs = []
    for j in range(9):
        aa = math.pi / 2 - j * 0.07; rr = (RD + 0.01) * math.cos(aa); zz = zs + 0.22 + (HD + 0.01) * math.sin(aa)
        for sg in (-1, 1):
            w = 0.1 * (1 - j / 10); vs.append(t_.verts.new((SC.x + rr * math.cos(a0 + sg * w / max(rr, 0.15)), SC.y + rr * math.sin(a0 + sg * w / max(rr, 0.15)), zz)))
    for j in range(8): t_.faces.new((vs[2 * j], vs[2 * j + 1], vs[2 * j + 3], vs[2 * j + 2]))
    B._add(t_, SAFF, Matrix.Identity(4))
zh = zs + 0.22 + HD
B.box(0.6, 0.6, 0.06, v3(SC, zh + 0.03), WHITE)
B.box(0.5, 0.5, 0.48, v3(SC, zh + 0.3), GOLD)
for k in range(4):
    a = k * math.pi / 2; n_ = Vector((math.cos(a), math.sin(a))); t2 = Vector((-n_.y, n_.x)); f = SC + n_ * 0.252
    B.box(0.44, 0.01, 0.32, v3(f, zh + 0.3), EYEW, rz=a + math.pi / 2)
    for sg in (-1, 1):
        e = f + n_ * 0.005 + t2 * 0.1 * sg
        B.box(0.12, 0.01, 0.04, v3(e, zh + 0.35), EYEB, rz=a + math.pi / 2); B.box(0.045, 0.012, 0.04, v3(e, zh + 0.35), EYEK, rz=a + math.pi / 2)
        B.box(0.13, 0.01, 0.012, v3(e, zh + 0.39), EYEK, rz=a + math.pi / 2 + 0.12 * sg)
    B.box(0.022, 0.012, 0.08, v3(f + n_ * 0.006, zh + 0.25), EYEB, rz=a + math.pi / 2)
    B.box(0.04, 0.012, 0.03, v3(f + n_ * 0.006, zh + 0.44), RED, rz=a + math.pi / 2)
    # gilded torana crests on the four sides of the spire base
    B.cyl(0.2, 0.2, 0.02, v3(SC + n_ * 0.27, zh + 0.66), GOLD, seg=16, rz=a, ry=math.pi / 2)
B.box(0.6, 0.6, 0.05, v3(SC, zh + 0.57), GOLD)
z = zh + 0.6
for k in range(13):   # thirteen gilded rings, a tall cone
    r1 = 0.3 - k * 0.017; B.cyl(r1, r1 - 0.012, 0.11, v3(SC, z + 0.055), GOLD, seg=20); z += 0.115
B.cyl(0.1, 0.07, 0.05, v3(SC, z + 0.02), GOLD, seg=14)
B.cyl(0.32, 0.06, 0.13, v3(SC, z + 0.11), GOLD, seg=22); B.cyl(0.33, 0.33, 0.03, v3(SC, z + 0.04), RED, seg=22)
B.cyl(0.05, 0.05, 0.1, v3(SC, z + 0.22), GOLD, seg=10); B.sphere(0.06, v3(SC, z + 0.31), GOLD, sub=2); B.cyl(0.025, 0.0, 0.16, v3(SC, z + 0.42), GOLD, seg=8)
TOP = Vector((SC.x, SC.y, z + 0.18))
# the gilded shrines of the five Buddhas and the Taras round the dome (OSM nodes)
SHR = [(-1.05, -0.09, 1), (0.10, 0.98, 1), (1.03, -0.29, 1), (1.04, 0.08, 1), (-0.20, -1.12, 1), (0.63, -0.90, 0), (-0.74, -0.79, 0), (-0.74, 0.64, 0), (0.82, 0.52, 0), (0.95, -0.51, 0)]
for x, y, big in SHR:
    p = R(x, y); n_ = (p - SC).normalized(); p = SC + n_ * (1.02 if big else 0.98); a = math.atan2(n_.y, n_.x); s_ = 1.0 if big else 0.7
    B.box(0.18 * s_, 0.26 * s_, 0.36 * s_, v3(p, zs + 0.22 + 0.18 * s_), GOLD, rz=a)
    B.box(0.02, 0.16 * s_, 0.2 * s_, v3(p + n_ * 0.09 * s_, zs + 0.22 + 0.15 * s_), DARKW, rz=a)
    B.cyl(0.13 * s_, 0.13 * s_, 0.02, v3(p + n_ * 0.1 * s_, zs + 0.22 + 0.34 * s_), GOLD, seg=14, rz=a, ry=math.pi / 2)
    hip(B, p, 0.26 * s_, 0.2 * s_, zs + 0.22 + 0.36 * s_, zs + 0.22 + 0.48 * s_, a + math.pi / 2, GOLD, over=0.04)
B.done(); occ(SC, 1.35)
LOG.append(('stupa top', round(z + 0.5 - zs, 2), 'wheels', nwh))

# ------------------------------------------------------------------ hilltop temples and monasteries
Bt = Builder('SWY_Temples', coll)
def shikhara(c, h, base, m=WHITE, rz=0.0, zz=None):
    z0 = Zat(c.x, c.y) if zz is None else zz
    Bt.box(base * 1.35, base * 1.35, 0.1, v3(c, z0 + 0.05), STONE, rz=rz)
    Bt.box(base, base, h * 0.32, v3(c, z0 + 0.1 + h * 0.16), m, rz=rz)
    for k in range(4):
        a = rz + k * math.pi / 2; n_ = Vector((math.cos(a), math.sin(a)))
        Bt.box(base * 0.3, 0.012, h * 0.2, v3(c + n_ * base * 0.505, z0 + 0.1 + h * 0.12), DARKW, rz=a + math.pi / 2)
    z = z0 + 0.1 + h * 0.32
    for k in range(6):
        hb = base * 0.5 * (1.0 - k * 0.13); Bt.pyramid(hb, hb * 0.88, z, z + h * 0.09, v3(c, 0), m, rz=rz); z += h * 0.09
    Bt.sphere(base * 0.2, v3(c, z + base * 0.07), m, sub=1, scale=(1, 1, 0.55)); Bt.cyl(base * 0.06, 0.0, h * 0.14, v3(c, z + h * 0.09), GOLD, seg=8)
    occ(c, base * 0.75)
shikhara(R(1.55, 0.40), 2.4, 0.62, rz=0.0)          # Pratappur
shikhara(R(0.77, -1.70), 2.4, 0.66, rz=0.0)         # Anantapur
# Hariti (Ajima) temple: two-tier gilded pagoda
hc = R(-1.52, 1.04); zh_ = Zat(hc.x, hc.y)
Bt.box(0.74, 0.74, 0.1, v3(hc, zh_ + 0.05), STONE); Bt.box(0.5, 0.5, 0.42, v3(hc, zh_ + 0.31), BRICK)
for k in range(4):
    a = k * math.pi / 2; Bt.box(0.2, 0.02, 0.3, v3(hc + Vector((math.cos(a), math.sin(a))) * 0.252, zh_ + 0.26), GOLD, rz=a + math.pi / 2)
Bt.pyramid(0.48, 0.2, zh_ + 0.52, zh_ + 0.7, v3(hc, 0), GOLD); Bt.box(0.34, 0.34, 0.2, v3(hc, zh_ + 0.8), REDW)
Bt.pyramid(0.34, 0.06, zh_ + 0.9, zh_ + 1.1, v3(hc, 0), GOLD); Bt.cyl(0.03, 0.0, 0.16, v3(hc, zh_ + 1.18), GOLD, seg=8); occ(hc, 0.4)
# the great Vajra on its drum, with two lions
vc = R(2.15, -0.79); zv = Zat(vc.x, vc.y)
Bt.cyl(0.24, 0.26, 0.24, v3(vc, zv + 0.12), STONE, seg=20); Bt.cyl(0.26, 0.26, 0.03, v3(vc, zv + 0.25), BRASS, seg=20)
va = math.atan2(EAST[-1].y - EAST[-2].y, EAST[-1].x - EAST[-2].x)
vd = Vector((math.cos(va), math.sin(va)))
Bt.sphere(0.07, v3(vc, zv + 0.33), GOLD, sub=2)
for sg in (-1, 1):
    for k in range(4):
        q = vc + vd * (0.08 + k * 0.035) * sg; Bt.sphere(0.06 - k * 0.012, v3(q, zv + 0.33), GOLD, sub=1, scale=(1.0, 1.0, 1.0))
    q = vc + vd * 0.24 * sg; Bt.cyl(0.012, 0.0, 0.08, v3(q, zv + 0.33), GOLD, seg=6, rz=va, ry=math.pi / 2 * sg)
    lp = vc + Vector((-vd.y, vd.x)) * 0.42 * sg + vd * 0.15
    Bt.box(0.12, 0.16, 0.1, v3(lp, Zat(lp.x, lp.y) + 0.05), STONE, rz=va); Bt.sphere(0.06, v3(lp, Zat(lp.x, lp.y) + 0.16), STAT, sub=2, scale=(0.9, 1.1, 1.2))
    Bt.sphere(0.04, v3(lp + vd * 0.04, Zat(lp.x, lp.y) + 0.24), STAT, sub=2)
occ(vc, 0.5)

def gompa(c, w, d, floors, ang, roof_gold=True):
    """Tibetan monastery: white walls, maroon band below the roof, windows in black frames, golden roof finials"""
    z0 = Zat(c.x, c.y); Fh = 0.4; h = floors * Fh
    Bt.box(w, d, 0.08, v3(c, z0 + 0.04), STONE, rz=ang)
    Bt.box(w, d, h, v3(c, z0 + 0.08 + h / 2), WHITE2, rz=ang)
    Bt.box(w + 0.02, d + 0.02, 0.12, v3(c, z0 + 0.08 + h - 0.06), MAROON, rz=ang)
    u = Vector((math.cos(ang), math.sin(ang))); vv = Vector((-u.y, u.x))
    for f in range(floors):
        zz = z0 + 0.08 + f * Fh + 0.2
        for side, ln, nrm in ((vv, w, d), (-vv, w, d), (u, d, w), (-u, d, w)):
            k = max(1, int(ln / 0.32))
            for j in range(k):
                q = c + side * (nrm / 2 + 0.006) + (Vector((-side.y, side.x))) * (-ln / 2 + (j + 0.5) * ln / k)
                a2 = math.atan2(side.y, side.x) + math.pi / 2
                Bt.box(0.14, 0.012, 0.18, v3(q, zz), EYEK, rz=a2); Bt.box(0.09, 0.016, 0.12, v3(q, zz), WIN, rz=a2)
    hip(Bt, c, w, d, z0 + 0.08 + h, z0 + 0.08 + h + 0.22, ang, GOLD if roof_gold else ROOF, over=0.1)
    for sx in (-1, 1):   # gyaltsen (victory banners) on the roof corners, and the dharma wheel with deer at the front
        Bt.cyl(0.04, 0.04, 0.16, v3(c + u * (w / 2 - 0.05) * sx + vv * (d / 2 - 0.05), z0 + 0.08 + h + 0.08), GOLD, seg=8)
    fr = c + vv * (d / 2)
    Bt.cyl(0.09, 0.09, 0.02, v3(fr, z0 + 0.08 + h + 0.2), GOLD, seg=14, rz=math.atan2(vv.y, vv.x), ry=math.pi / 2)
    occ(c, max(w, d) / 2 + 0.1)
gompa(R(2.55, 2.23), 1.55, 1.35, 3, 0.15)          # Karmaraja Mahavihar
gompa(R(-2.42, 0.11), 1.15, 1.15, 2, 0.05)         # Drukpa Kagyu monastery
gompa(R(-8.98, 2.78), 1.2, 2.2, 2, 0.4)            # the gumba on the western slope

# every other OSM building on the hilltop
NAMED = {115376623, 255752871, 257581957, 201223707, 1179993484}
nb = 0
for e in E:
    tg = e.get('tags', {})
    if e['type'] != 'way' or not tg.get('building') or not e.get('geometry') or e['id'] in NAMED: continue
    pts = [geo(p['lat'], p['lon']) for p in e['geometry']][:-1]
    if len(pts) < 3: continue
    c = sum(pts, Vector((0.0, 0.0))) / len(pts)
    if not inside_v(c, SUM) or not free(c, 0.0): continue
    bi = max(range(len(pts)), key=lambda i: (pts[(i + 1) % len(pts)] - pts[i]).length)
    ev = pts[(bi + 1) % len(pts)] - pts[bi]; ang = math.atan2(ev.y, ev.x); u = Vector((math.cos(ang), math.sin(ang))); vv = Vector((-u.y, u.x))
    xs = [(p - c).dot(u) for p in pts]; ys = [(p - c).dot(vv) for p in pts]
    w, d = max(xs) - min(xs), max(ys) - min(ys); cc = c + u * ((max(xs) + min(xs)) / 2) + vv * ((max(ys) + min(ys)) / 2)
    if w < 0.2 or d < 0.2: continue
    z0 = min(Zat(q.x, q.y) for q in pts)
    nm = (tg.get('name') or '')
    if 'pur' in nm.lower() or w * d < 0.12:        # the Pur shrines and small chaityas
        Bt.box(w, d, 0.3, v3(cc, z0 + 0.15), WHITE, rz=ang); Bt.pyramid(max(w, d) / 2, 0.03, z0 + 0.3, z0 + 0.55, v3(cc, 0), GOLD if 'pur' in nm.lower() else WHITE2, rz=ang)
    elif 'satal' in nm.lower() or 'bhajana' in nm.lower():   # open rest house
        Bt.box(w, d, 0.08, v3(cc, z0 + 0.04), STONE, rz=ang)
        for sx in (-1, 1):
            for sy in (-1, 1): Bt.box(0.05, 0.05, 0.36, v3(cc + u * (w / 2 - 0.05) * sx + vv * (d / 2 - 0.05) * sy, z0 + 0.26), DARKW)
        hip(Bt, cc, w, d, z0 + 0.44, z0 + 0.66, ang, ROOF, over=0.08)
    elif 'mahabihar' in nm.lower() or 'museum' in nm.lower() or w * d > 0.9:
        floors = 2 if w * d < 1.6 else 3
        Bt.box(w, d, floors * 0.4, v3(cc, z0 + floors * 0.2), BRICK, rz=ang)
        for f in range(floors):
            Bt.box(w + 0.01, d + 0.01, 0.04, v3(cc, z0 + f * 0.4 + 0.02), DARKW, rz=ang)
        hip(Bt, cc, w, d, z0 + floors * 0.4, z0 + floors * 0.4 + 0.28, ang, ROOF, over=0.12)
    else:   # priests' houses, shops and lamp houses: two storeys of brick with a tiled roof
        Bt.box(w, d, 0.8, v3(cc, z0 + 0.4), BRICK if nb % 3 else PLASTER, rz=ang)
        Bt.box(w + 0.01, d + 0.01, 0.04, v3(cc, z0 + 0.42), DARKW, rz=ang)
        hip(Bt, cc, w, d, z0 + 0.8, z0 + 1.0, ang, ROOF, over=0.1)
    occ(cc, max(w, d) / 2); nb += 1
LOG.append(('hilltop buildings', nb))
Bt.done()

# ------------------------------------------------------------------ chaityas, lamp houses, flags
Bc = Builder('SWY_Chaityas', coll)
def chaitya(c, s, z, m=WHITE2):
    Bc.box(0.22 * s, 0.22 * s, 0.06 * s, v3(c, z + 0.03 * s), STONE)
    Bc.box(0.15 * s, 0.15 * s, 0.16 * s, v3(c, z + 0.14 * s), m)
    Bc.sphere(0.075 * s, v3(c, z + 0.25 * s), m, sub=1, scale=(1, 1, 0.8))
    Bc.cyl(0.03 * s, 0.01 * s, 0.14 * s, v3(c, z + 0.37 * s), GOLD, seg=6)
nc = 0
for _ in range(1600):
    if nc >= 70: break
    c = SC + Vector((random.uniform(-4.5, 4.0), random.uniform(-3.5, 7.4)))
    if not inside_v(c, SUM) or poly_sd(c) > -0.2 or not free(c, 0.18): continue
    chaitya(c, random.uniform(1.0, 1.7), Zat(c.x, c.y), WHITE2 if random.random() < 0.7 else STONE); occ(c, 0.14); nc += 1
Bc.done()
Bf = Builder('SWY_Flags', coll)
edge = [SUM[i] for i in range(0, len(SUM), 2)]
for q in edge:   # from the spire out to the edge of the hilltop
    p0 = TOP; p1 = Vector((q.x, q.y, Zat(q.x, q.y) + 0.9)); N = int((p1 - p0).length / 0.09)
    a = math.atan2(q.y - SC.y, q.x - SC.x)
    for j in range(N):
        t_ = (j + 0.5) / N; c = p0.lerp(p1, t_); c.z -= math.sin(t_ * math.pi) * 0.4
        Bf.box(0.06, 0.006, 0.08, c - Vector((0, 0, 0.045)), FLAGC[j % 5], rz=a + math.pi / 2)
Bf.done()

# ------------------------------------------------------------------ stairs
Bs = Builder('SWY_Stairs', coll)
def stairs(pts, width, zfun, step=0.11, walls=True, statues=False):
    cum = [0.0]
    for a, b in zip(pts, pts[1:]): cum.append(cum[-1] + (b - a).length)
    s = 0.0; k = 0
    while s < cum[-1]:
        i = max(j for j in range(len(cum) - 1) if cum[j] <= s); f = (s - cum[i]) / max(1e-6, cum[i + 1] - cum[i])
        q = pts[i].lerp(pts[i + 1], f); dv = (pts[i + 1] - pts[i]).normalized(); ang = math.atan2(dv.y, dv.x); nn = Vector((-dv.y, dv.x))
        z = zfun(q)
        Bs.box(step + 0.01, width, 0.1, v3(q, z - 0.035), STONE if k % 2 else WHITE2, rz=ang)
        if walls:
            for sg in (-1, 1): Bs.box(step + 0.01, 0.06, 0.16, v3(q + nn * (width / 2 + 0.03) * sg, z + 0.04), STONE, rz=ang)
        if statues and k % 22 == 11:
            for sg in (-1, 1):   # animal and guardian statues on pedestals beside the steps
                sp = q + nn * (width / 2 + 0.16) * sg; zz = zfun(sp)
                Bs.box(0.14, 0.14, 0.14, v3(sp, zz + 0.07), STONE); Bs.sphere(0.06, v3(sp, zz + 0.19), STAT, sub=1, scale=(1.2, 0.8, 1.0), rz=ang)
                Bs.sphere(0.035, v3(sp + dv * 0.05, zz + 0.25), STAT, sub=1)
        s += step; k += 1
    return k
def east_z(q):
    d, i = east_near(q); return ES[i][2] + G0[0][0] * 0 + ground_at(q.x, q.y)
n1 = stairs(EAST, 0.46, east_z, walls=True, statues=True)
n2 = sum(stairs(pts, 0.26, lambda q: Zat(q.x, q.y), step=0.12, walls=False) for pts in STAIRS if len(pts) > 1)
LOG.append(('steps', n1, n2))
# the three golden Buddhas by the stairs, and the gate at the foot
bud = R(9.46, -2.07)
for k, off in enumerate((-0.5, 0.0, 0.5)):
    p = bud + Vector((0.0, -0.55)) + Vector((off, 0.0)); zz = Zat(p.x, p.y)
    Bs.box(0.34, 0.3, 0.2, v3(p, zz + 0.1), STONE)
    Bs.sphere(0.13, v3(p, zz + 0.32), GOLD, sub=2, scale=(1.0, 0.8, 1.2)); Bs.sphere(0.07, v3(p, zz + 0.5), GOLD, sub=2)
    Bs.cyl(0.03, 0.0, 0.06, v3(p, zz + 0.59), GOLD, seg=8)
gp = EAST[0]; zg = ground_at(gp.x, gp.y); da = math.atan2(EAST[1].y - EAST[0].y, EAST[1].x - EAST[0].x) + math.pi / 2; sv = Vector((math.cos(da), math.sin(da)))
for sg in (-1, 1): Bs.box(0.16, 0.16, 0.8, v3(gp + sv * 0.38 * sg, zg + 0.4), WHITE, rz=da)
Bs.box(1.0, 0.22, 0.14, v3(gp, zg + 0.85), RED, rz=da); Bs.box(0.9, 0.23, 0.05, v3(gp, zg + 0.75), GOLD, rz=da)
hip(Bs, gp, 1.1, 0.3, zg + 0.92, zg + 1.12, da, GOLD, over=0.08)
# prayer flags along the east stairway
Bfl = Builder('SWY_StairFlags', coll)
for i in range(0, len(ES) - 30, 30):
    a, b = ES[i], ES[i + 30]
    for sg in (-1, 1):
        dv = (b[0] - a[0]).normalized(); nn = Vector((-dv.y, dv.x)) * 0.32 * sg
        p0 = Vector((a[0].x + nn.x, a[0].y + nn.y, a[2] + ground_at(a[0].x, a[0].y) + 0.7)); p1 = Vector((b[0].x + nn.x, b[0].y + nn.y, b[2] + ground_at(b[0].x, b[0].y) + 0.7))
        N = 30
        for j in range(N):
            t_ = (j + 0.5) / N; c = p0.lerp(p1, t_); c.z -= math.sin(t_ * math.pi) * 0.12
            Bfl.box(0.006, 0.06, 0.07, c - Vector((0, 0, 0.04)), FLAGC[j % 5], rz=math.atan2(dv.y, dv.x))
Bs.done(); Bfl.done()

# ------------------------------------------------------------------ the forest
Btr = Builder('SWY_Forest', coll)
LEAF = [M('Knit_Pipal1'), M('Knit_Pipal2'), M('Knit_Forest')]; BARK = M('Knit_Bark')
nt = 0; tries = 0
stair_lines = [EAST] + STAIRS
def near_stair(q):
    for pts in stair_lines:
        for a, b in zip(pts, pts[1:]):
            if seg_d(q, a, b) < 0.5: return True
    return False
while nt < 1900 and tries < 40000:
    tries += 1
    q = Vector((random.uniform(RECT[0] + 3, RECT[2] - 3), random.uniform(RECT[1] + 3, RECT[3] - 3)))
    h = H(q.x, q.y)
    if h < 0.7 or poly_sd(q) < 0.25 or near_stair(q) or not free(q, 0.2): continue
    z = Zat(q.x, q.y); s_ = random.uniform(0.75, 1.45)
    Btr.cyl(0.022 * s_, 0.016 * s_, 0.3 * s_, v3(q, z + 0.14 * s_), BARK, seg=5)
    lm = random.choice(LEAF)
    Btr.sphere(0.2 * s_, v3(q, z + 0.4 * s_), lm, sub=1, scale=(1, 1, 0.85)); Btr.sphere(0.14 * s_, v3(q + Vector((0.08, 0.05)) * s_, z + 0.53 * s_), lm, sub=1)
    nt += 1
Btr.done()
LOG.append(('trees', nt))

# the old valley trees standing inside the hill: drop those islands (originals kept as *_orig meshes)
for tn in ('Trees_-2_1', 'Trees_-3_1'):
    o = bpy.data.objects.get(tn)
    if not o: continue
    if not bpy.data.meshes.get(tn + '_orig'):
        cp = o.data.copy(); cp.name = tn + '_orig'; cp.use_fake_user = True
    o.data = bpy.data.meshes[tn + '_orig'].copy(); o.data.use_fake_user = False
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); mw = o.matrix_world
    seen = set(); kill = []
    for v in bm.verts:
        if v.index in seen: continue
        isl = []; stack = [v]; seen.add(v.index)
        while stack:
            x = stack.pop(); isl.append(x)
            for ed in x.link_edges:
                w_ = ed.other_vert(x)
                if w_.index not in seen: seen.add(w_.index); stack.append(w_)
        c = mw @ (sum((x.co for x in isl), Vector()) / len(isl))
        if RECT[0] < c.x < RECT[2] and RECT[1] < c.y < RECT[3] and H(c.x, c.y) > 0.2: kill.extend(isl)
    bmesh.ops.delete(bm, geom=list(set(kill)), context='VERTS'); bm.to_mesh(o.data); bm.free(); LOG.append(('valley trees trimmed', tn, len(kill)))

# masks for the house layer: forest above 0.9 and the hilltop
mask = []
for i in range(int((RECT[2] - RECT[0]))):
    for j in range(int((RECT[3] - RECT[1]))):
        cx, cy = RECT[0] + i + 0.5, RECT[1] + j + 0.5
        if H(cx, cy) > 0.9 or poly_sd(Vector((cx, cy))) < 0.5:
            mask.append([round(cx - 0.5, 3), round(cy - 0.5, 3), round(cx + 0.5, 3), round(cy + 0.5, 3), 'KTM_Swayambhu'])
for a, d_, b, e_ in OCC: mask.append([round(a, 3), round(d_, 3), round(b, 3), round(e_, 3), 'KTM_Swayambhu'])
json.dump({'landmark': [LM.x, LM.y], 'stupa': [SC.x, SC.y], 'ztop': ZTOP, 'rect': RECT, 'summit': [[round(p.x, 3), round(p.y, 3)] for p in SUM],
           'east': [[round(e[0].x, 3), round(e[0].y, 3)] for e in ES[::5]], 'mask': mask, 'top_view': [SC.x, SC.y, zs]},
          open(BASE + 'web_export/swy_grand.json', 'w'))
Builder.done = _done
result_log = LOG
