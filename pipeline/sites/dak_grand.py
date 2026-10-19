"""Dakshinkali in its gorge.

The first model was a small canopy on flat ground beside a row of stalls. The real temple lies at the bottom
of a forested gorge below Pharping, beside the stream, reached by long stone stairways lined with puja
stalls. This rebuilds it from OpenStreetMap:
  - the gorge as a relief patch: the stream bed cut along its OSM line, the steep wooded slope rising to the
    south (the north slope towards Pharping is already in the terrain), a level stone terrace for the temple;
  - the stream itself with rocks, and the footbridges where the stairs cross it;
  - the temple court on the terrace: stone paving, a low wall with gates, the shrine of Kali under a gilded
    canopy carried on four gilded serpents, her black stone image behind a gilded railing hung with bells,
    the twin queue lanes (the men's and the women's lines), the sacrificial platform with its drain by the
    stream, a Ganesh shrine, bell frames, brass lamps, rest shelters;
  - the stairways along their OSM lines (from the road junction above in the north-east and from the track
    in the east, and the long one west along the stream to the road), stepped down the slope with parapets,
    lined both sides by puja stalls with coloured awnings;
  - dense forest on the slopes of the gorge.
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
random.seed(31)
LOG = []
BASE = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/')
def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Dakshinkali', 'KTM_Temples3')
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
def tag(o):
    for q in [o] + list(o.children_recursive): q['dak_grand'] = 1
    return o
for c in (coll, bpy.data.collections['KTM_CityGround']):
    for o in list(c.objects):
        if o.parent is None and o.get('dak_grand'):
            for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
_done = Builder.done
Builder.done = lambda self, smooth_shade=False: tag(_done(self, smooth_shade))

# ------------------------------------------------------------------ OSM
E = json.load(open(BASE + 'web_export/osm_dakshinkali.json'))['elements']
WAYS = {e['id']: e for e in E if e['type'] == 'way' and e.get('geometry')}
def way(i): return [geo(p['lat'], p['lon']) for p in WAYS[i]['geometry']]
STREAM = way(965943382) + way(81145730)[1:]
ST_NE = way(44385121)[::-1]          # from the road junction above (north-east) down to the temple
ST_E = way(44385118)                 # from the track in the east down to the temple
ST_W = way(81145726)[:6]             # west along the stream towards the road
TEMPLE = geo(27.60526, 85.26349)
C = Vector((-350.3, -914.55))                       # the temple court, between the stream and the footways
A = math.atan2(-0.7, 6.4)                           # along the stream
U = Vector((math.cos(A), math.sin(A))); V = Vector((-U.y, U.x))
def W(u, v): return C + U * u + V * v
CU, CV = 1.25, 0.9                                  # half size of the court (30 x 22 m)
COURT = [W(-CU, -CV), W(CU, -CV), W(CU, CV), W(-CU, CV)]

# ------------------------------------------------------------------ the gorge (relief patch)
t = bpy.data.objects['Valley_Terrain']
bvh = BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()); tmw = t.matrix_world.copy(); tinv = tmw.inverted()
def ground_at(x, y):
    o = tinv @ Vector((x, y, 500)); d = (tinv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = bvh.ray_cast(o, d)
    return (tmw @ hit[0]).z if hit[0] else 0.0
RECT = (C.x - 27.0, C.y - 26.0, C.x + 27.0, C.y + 25.0)
FLOOR = ground_at(C.x, C.y) - 0.15
def stream_d(p):
    best = (1e9, 0, 1.0)
    for i in range(len(STREAM) - 1):
        a, b = STREAM[i], STREAM[i + 1]; d = seg_d(p, a, b)
        if d < best[0]:
            dv = b - a; side = 1.0 if dv.x * (p.y - a.y) - dv.y * (p.x - a.x) < 0 else -1.0   # +1 south (right of downstream)
            best = (d, i, side)
    return best
def border(p):
    x0, y0, x1, y1 = RECT
    return smooth(0.3, 5.0, min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y))
def poly_sd(p, poly):
    d = min(seg_d(p, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))
    return -d if inside_v(p, poly) else d
def H(x, y):
    p = Vector((x, y)); g = ground_at(x, y)
    d, i, side = stream_d(p)
    # the gorge floor follows the stream: no higher than the floor level near the water
    floor = FLOOR - 0.04 * ((STREAM[i] - C).dot(U))                     # falls gently downstream
    z = g
    if side > 0:   # the wooded slope rising south of the stream
        z = max(z, floor + 6.0 * smooth(2.2, 11.0, d) * (1 - smooth(14.0, 24.0, d)) + 0.3 * smooth(1.0, 2.2, d))
    z = floor + (z - floor) * smooth(0.6, 2.4, d) if z > floor else z
    if d < 0.55: z = min(z, floor - 0.35 + 0.35 * smooth(0.25, 0.55, d))  # the stream bed
    cd = poly_sd(p, COURT)
    if cd < 0.6: z = (FLOOR + 0.12) + (z - FLOOR - 0.12) * smooth(0.0, 0.6, cd)   # the temple terrace
    return g + (z - g) * border(p)
S = 0.25
x0, y0, x1, y1 = RECT
nx = int(round((x1 - x0) / S)) + 1; ny = int(round((y1 - y0) / S)) + 1
Z = [[H(x0 + i * S, y0 + j * S) for i in range(nx)] for j in range(ny)]
def Zat(x, y):
    fx = (x - x0) / S; fy = (y - y0) / S; i = min(max(int(fx), 0), nx - 2); j = min(max(int(fy), 0), ny - 2); tx = fx - i; ty = fy - j
    return (Z[j][i] * (1 - tx) + Z[j][i + 1] * tx) * (1 - ty) + (Z[j + 1][i] * (1 - tx) + Z[j + 1][i + 1] * tx) * ty
def gz(p): return Zat(p.x, p.y)
ZC = FLOOR + 0.12
LOG.append(('relief', nx, ny, 'floor', round(FLOOR, 2), 'max', round(max(max(r) for r in Z), 2)))

FOREST = M('Knit_Forest'); CITYG = M('Knit_CityGround'); GRASS = M('Knit_Grass'); PAVE = M('Knit_DurbarPave')
EARTH = mat('SWY_Earth', (0.45, 0.38, 0.27), rough=0.95); ROCKM = mat('DAK_Rock', (0.42, 0.4, 0.37), rough=0.9)
bm = bmesh.new(); vid = {}
def VV(i, j):
    if (i, j) not in vid: vid[(i, j)] = bm.verts.new((x0 + i * S, y0 + j * S, Z[j][i]))
    return vid[(i, j)]
for j in range(ny - 1):
    for i in range(nx - 1):
        f = bm.faces.new((VV(i, j), VV(i + 1, j), VV(i + 1, j + 1), VV(i, j + 1)))
        x, y = x0 + (i + 0.5) * S, y0 + (j + 0.5) * S
        sl = max(abs(Z[j][i] - Z[j + 1][i + 1]), abs(Z[j][i + 1] - Z[j + 1][i])) / (S * 1.414)
        d = stream_d(Vector((x, y)))[0]
        f.material_index = 4 if d < 0.9 else (0 if sl > 0.35 else 2)
me = bpy.data.meshes.new('DAK_Ground'); bm.to_mesh(me); bm.free()
for m_ in (FOREST, CITYG, GRASS, PAVE, ROCKM): me.materials.append(m_)
for pz in me.polygons: pz.use_smooth = True
go = bpy.data.objects.new('DAK_Ground', me); bpy.data.collections['KTM_CityGround'].objects.link(go); tag(go)
arr = bytearray()
for j in range(ny):
    for i in range(nx): arr += struct.pack('<h', int(round(Z[j][i] * 100)))
json.dump({'zone': 'dakshinkali', 'rect_blender': [x0, y0, x1, y1], 'step': S, 'nx': nx, 'ny': ny, 'scale': 0.01,
           'h': base64.b64encode(bytes(arr)).decode()}, open(BASE + 'web_export/relief-dakshinkali.json', 'w'))

# retire the first model and the forest objects standing in the gorge's new features
for nm in [o.name for o in bpy.data.objects if o.parent is None and o.users_collection and o.users_collection[0].name != 'KTM_ReplacedGeneric'
           and not o.get('dak_grand') and (o.name.startswith('DKK_') or o.name.startswith('Dakshinkali'))]:
    retire(bpy.data.objects[nm]); LOG.append(('retired', nm))

# ------------------------------------------------------------------ materials
GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite2'); BRICK = M('Knit_NewarBrick'); ROOF = M('Knit_TempleRoof')
DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); PLASTER = M('Knit_Plaster'); SIND = M('Knit_Sindoor'); WATER = M('Knit_RiverWater')
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); BLACK = mat('BNK_BlackStone', (0.15, 0.16, 0.17), rough=0.3)
IRON = mat('BNK_Iron', (0.12, 0.2, 0.15), rough=0.5, metal=0.4); MARI = mat('BNK_Marigold', (0.98, 0.55, 0.05), rough=0.8)
REDC = mat('BNK_RedCloth', (0.75, 0.06, 0.05), rough=0.8); TARPS = [mat(f'DAK_Tarp{k}', c, rough=0.8) for k, c in enumerate(((0.78, 0.12, 0.1), (0.95, 0.65, 0.1), (0.15, 0.35, 0.75), (0.9, 0.4, 0.08)))]
GOODS = [MARI, REDC, mat('DAK_Goods2', (0.95, 0.88, 0.7), rough=0.8), mat('DAK_Goods3', (0.45, 0.25, 0.12), rough=0.8)]
LEAF = [M('Knit_Pipal1'), M('Knit_Pipal2'), M('Knit_Forest')]; BARK = M('Knit_Bark')
OCC = []
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))

# ------------------------------------------------------------------ the stream, rocks and bridges
B = Builder('DAK_Stream', coll)
for i in range(len(STREAM) - 1):
    a, b = STREAM[i], STREAM[i + 1]; ln = (b - a).length; ang = math.atan2((b - a).y, (b - a).x)
    k = max(1, int(ln / 0.3))
    for j in range(k):
        q = a + (b - a) * ((j + 0.5) / k); zw = gz(q) + 0.12
        B.box(ln / k + 0.04, 0.5, 0.01, v3(q, zw), WATER, rz=ang)
        if random.random() < 0.6:
            r = q + Vector((-(b - a).y, (b - a).x)).normalized() * random.uniform(-0.3, 0.3)
            B.sphere(random.uniform(0.04, 0.09), v3(r, gz(r) + 0.06), ROCKM, sub=1, scale=(1.3, 1.0, 0.6), rz=random.uniform(0, 6))
def bridge(p):
    d, i, _ = stream_d(p); a, b = STREAM[i], STREAM[i + 1]; ang = math.atan2((b - a).y, (b - a).x) + math.pi / 2
    z = max(gz(p + Vector((math.cos(ang), math.sin(ang))) * 0.5), gz(p - Vector((math.cos(ang), math.sin(ang))) * 0.5))
    B.box(1.3, 0.34, 0.06, v3(p, z + 0.03), STONE, rz=ang)
    for s in (-1, 1):
        q = p + Vector((-math.sin(ang), math.cos(ang))) * 0.16 * s
        B.box(1.3, 0.03, 0.12, v3(q, z + 0.12), IRON, rz=ang)
    occ(p, 0.6)
bridge(Vector((-349.3, -912.75)))
B.done()

# ------------------------------------------------------------------ the temple court
B = Builder('DAK_Court', coll)
B.box(2 * CU, 2 * CV, 0.3, v3(C, ZC - 0.13), STONE, rz=A)        # the terrace
B.box(2 * CU - 0.04, 2 * CV - 0.04, 0.02, v3(C, ZC + 0.03), PAVE, rz=A)
for side, (n, half, gaps) in enumerate(((V, CU, [(-0.95, -0.45)]), (-V, CU, [(-0.2, 0.2)]), (U, CV, [(-0.25, 0.1)]), (-U, CV, [(-0.15, 0.15)]))):
    tt = Vector((-n.y, n.x)); s = -half
    cuts = sorted(gaps)
    pieces = []; cur = -half
    for g0, g1 in cuts: pieces.append((cur, g0)); cur = g1
    pieces.append((cur, half))
    for s0, s1 in pieces:
        if s1 - s0 < 0.05: continue
        m0 = C + n * (CV if side < 2 else CU) + tt * ((s0 + s1) / 2)
        B.box(s1 - s0, 0.08, 0.22, v3(m0, ZC + 0.12), BRICK, rz=math.atan2(tt.y, tt.x))
        B.box(s1 - s0 + 0.02, 0.13, 0.03, v3(m0, ZC + 0.245), ROOF, rz=math.atan2(tt.y, tt.x))
# the shrine: Kali's black image on a stepped platform, the gilded railing hung with bells, the canopy on four serpents
S0 = W(0.15, 0.0)
B.box(0.8, 0.8, 0.08, v3(S0, ZC + 0.08), STONE, rz=A); B.box(0.62, 0.62, 0.06, v3(S0, ZC + 0.15), STONE, rz=A)
B.box(0.22, 0.12, 0.16, v3(S0, ZC + 0.26), BLACK, rz=A)
B.sphere(0.045, v3(S0, ZC + 0.37), BLACK, sub=2, scale=(1, 0.8, 1.1), rz=A)
for k in range(5): B.sphere(0.012, v3(S0 + U * (-0.06 + k * 0.03) - V * 0.06, ZC + 0.33), REDC if k % 2 else MARI, sub=1)
B.box(0.3, 0.02, 0.012, v3(S0 - V * 0.065, ZC + 0.3), REDC, rz=A)
for sx in (-1, 1):
    for sy in (-1, 1):   # railing posts
        B.cyl(0.012, 0.012, 0.22, v3(S0 + U * 0.36 * sx + V * 0.36 * sy, ZC + 0.29), GOLD, seg=6)
for n in (U, -U, V, -V):
    tt = Vector((-n.y, n.x))
    B.box(0.74, 0.012, 0.015, v3(S0 + n * 0.36, ZC + 0.39), GOLD, rz=math.atan2(tt.y, tt.x))
    B.box(0.74, 0.012, 0.015, v3(S0 + n * 0.36, ZC + 0.26), GOLD, rz=math.atan2(tt.y, tt.x))
    for k in range(5):   # bells hung along the railing
        q = S0 + n * 0.37 + tt * (-0.28 + k * 0.14)
        B.cyl(0.018, 0.01, 0.03, v3(q, ZC + 0.36), BRASS, seg=8)
for i in range(4):   # four gilded serpents rising from the corners to the canopy
    a = A + math.pi / 4 + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    for k in range(10):
        t_ = k / 9.0; r = 0.5 * (1 - t_) + 0.22 * t_; zz = ZC + 0.18 + 0.85 * math.sin(t_ * math.pi / 2)
        B.sphere(0.04 - 0.012 * t_, v3(S0 + n * r, zz), GOLD, sub=1)
    B.sphere(0.05, v3(S0 + n * 0.2, ZC + 1.04), GOLD, sub=1, scale=(1.4, 1.4, 0.7))
B.cyl(0.42, 0.42, 0.04, v3(S0, ZC + 1.07), GOLD, seg=24)
B.cyl(0.4, 0.06, 0.26, v3(S0, ZC + 1.22), GOLD, seg=24)
for k, (r1, r2, h) in enumerate(((0.07, 0.05, 0.06), (0.05, 0.03, 0.1), (0.03, 0.0, 0.14))):
    B.cyl(r1, r2, h, v3(S0, ZC + 1.36 + k * 0.08 + h / 2), GOLD, seg=10)
# the twin queue lanes from the north gate to the shrine (men's and women's lines)
for s in (-1, 0, 1):
    a2 = W(0.7, CV - 0.05) + U * (s * 0.18); b2 = S0 + V * 0.42 + U * (s * 0.18)
    dv = b2 - a2; ang = math.atan2(dv.y, dv.x); k = max(2, int(dv.length / 0.2))
    for j in range(k + 1):
        B.cyl(0.01, 0.01, 0.18, v3(a2 + dv * (j / k), ZC + 0.13), IRON, seg=6)
    B.box(dv.length, 0.012, 0.012, v3((a2 + b2) / 2, ZC + 0.22), IRON, rz=ang)
# the sacrificial platform with its drain to the stream, Ganesh, bells, lamps, a rest shelter
sp = W(-0.85, 0.45)
B.box(0.4, 0.34, 0.05, v3(sp, ZC + 0.05), STONE, rz=A); B.box(0.06, 0.06, 0.04, v3(sp, ZC + 0.09), DARKW, rz=A)
B.box(0.05, 0.7, 0.012, v3(sp + V * 0.5, ZC + 0.035), mat('DAK_Drain', (0.35, 0.08, 0.06), rough=0.6), rz=A)
gp = W(-0.85, -0.5)
B.box(0.3, 0.3, 0.06, v3(gp, ZC + 0.06), STONE, rz=A); B.box(0.2, 0.2, 0.22, v3(gp, ZC + 0.2), BRICK, rz=A)
B.pyramid(0.2, 0.05, ZC + 0.31, ZC + 0.43, v3(gp, 0), GOLD, rz=A); B.sphere(0.04, v3(gp + U * 0.11, ZC + 0.18), SIND, sub=1)
for u in (0.95, 1.1):
    bq = W(u, -0.5)
    for s in (-1, 1): B.box(0.03, 0.03, 0.38, v3(bq + V * 0.14 * s, ZC + 0.21), DARKW)
    B.box(0.03, 0.34, 0.03, v3(bq, ZC + 0.4), DARKW, rz=A); B.cyl(0.05, 0.03, 0.08, v3(bq, ZC + 0.33), BRASS, seg=10)
for k in range(6):
    q = W(-1.05 + k * 0.42, -CV + 0.12)
    B.cyl(0.012, 0.018, 0.2, v3(q, ZC + 0.12), BRASS, seg=6); B.cyl(0.03, 0.02, 0.015, v3(q, ZC + 0.23), BRASS, seg=8)
pt = W(0.9, 0.42)   # pati
for sx in (-1, 1):
    for sy in (-1, 1): B.box(0.04, 0.04, 0.32, v3(pt + U * 0.22 * sx + V * 0.14 * sy, ZC + 0.18), DARKW)
B.pyramid(0.3, 0.06, ZC + 0.34, ZC + 0.48, v3(pt, 0), ROOF, rz=A)
occ(C, max(CU, CV) + 0.25)
B.done()

# ------------------------------------------------------------------ stairways and their stalls
Bs = Builder('DAK_Stairs', coll); Bk = Builder('DAK_Stalls', coll)
def resample(pts, step):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = (b - a).length; k = max(1, int(L / step))
        out += [a + (b - a) * (j / k) for j in range(1, k + 1)]
    return out
def stairway(pts, width=0.36, stalls=True, end_z=None):
    R_ = resample(pts, 0.1)
    zs = [gz(q) for q in R_]
    if end_z is not None: zs[-1] = end_z
    for k in range(len(zs) - 2, -1, -1): zs[k] = max(zs[k], zs[k + 1] - 0.0)  if False else zs[k]
    # monotonic towards the end (the temple below): never climb on the way down
    for k in range(1, len(zs)): zs[k] = min(zs[k], zs[k - 1])
    for k, q in enumerate(R_[:-1]):
        b = R_[k + 1]; dv = b - q; ln = dv.length; ang = math.atan2(dv.y, dv.x); z = zs[k]
        Bs.box(ln + 0.02, width, 0.08, v3((q + b) / 2, z - 0.02), STONE if k % 2 else WST, rz=ang)
        nn = Vector((-dv.y, dv.x)).normalized()
        if k % 3 == 0:
            for s in (-1, 1): Bs.box(0.06, 0.05, 0.12, v3(q + nn * (width / 2 + 0.02) * s, z + 0.04), STONE)
        if stalls and k % 3 == 1:
            for s in (-1, 1):
                if random.random() < 0.25: continue
                c = q + nn * (width / 2 + 0.17) * s; zc = max(gz(c), z)
                if (c - C).length < max(CU, CV) + 0.3 or stream_d(c)[0] < 0.9: continue
                rz_ = ang + (0 if s > 0 else math.pi)
                Bk.box(0.26, 0.18, 0.1, v3(c, zc + 0.05), DARKW, rz=ang)
                Bk.sphere(0.08, v3(c, zc + 0.11), random.choice(GOODS), sub=1, scale=(1.4, 0.9, 0.45), rz=ang)
                for sx in (-1, 1): Bk.box(0.015, 0.015, 0.3, v3(c + Vector((math.cos(ang), math.sin(ang))) * 0.12 * sx + nn * 0.08 * s, zc + 0.15), DARKW)
                Bk.box(0.3, 0.2, 0.012, v3(c + nn * 0.02 * s, zc + 0.31), random.choice(TARPS), rz=ang, rx=0.25 * s)
                occ(c, 0.15)
    for q in R_: occ(q, 0.25)
stairway(ST_NE + [W(0.7, CV + 0.05)], end_z=ZC + 0.02)
stairway(ST_E + [W(CU + 0.05, -0.07)], end_z=ZC + 0.02)
stairway(ST_W[::-1][:-2] + [W(-CU - 0.05, 0.0)], width=0.3, end_z=ZC + 0.02)
Bs.done(); Bk.done()

# ------------------------------------------------------------------ the forest of the gorge
for o in list(bpy.data.objects):
    if o.parent is None and o.name.startswith('DK_Forest') and o.users_collection and o.users_collection[0].name != 'KTM_ReplacedGeneric':
        bb = [o.matrix_world @ Vector(k) for k in o.bound_box]; c = sum(bb, Vector()) / 8
        if x0 < c.x < x1 and y0 < c.y < y1: retire(o)
Bt = Builder('DAK_Forest', coll)
n = 0; tries = 0
while n < 1800 and tries < 40000:
    tries += 1
    q = Vector((random.uniform(x0 + 1, x1 - 1), random.uniform(y0 + 1, y1 - 1)))
    if stream_d(q)[0] < 0.7 or any(a0 - 0.15 < q.x < a1 + 0.15 and b0 - 0.15 < q.y < b1 + 0.15 for a0, b0, a1, b1 in OCC): continue
    h = gz(q); s = random.uniform(0.75, 1.3)
    Bt.cyl(0.022 * s, 0.016 * s, 0.3 * s, v3(q, h + 0.14 * s), BARK, seg=5)
    lm = random.choice(LEAF)
    Bt.sphere(0.17 * s, v3(q, h + 0.4 * s), lm, sub=1, scale=(1, 1, 0.9))
    Bt.sphere(0.12 * s, v3(q + Vector((0.07, 0.04)) * s, h + 0.52 * s), lm, sub=1)
    n += 1
Bt.done()
LOG.append(('trees', n))

mask = [[round(a, 3), round(b, 3), round(c, 3), round(d, 3), 'KTM_Dakshinkali'] for a, b, c, d in OCC]
json.dump({'landmark': [TEMPLE.x, TEMPLE.y], 'court': [C.x, C.y], 'angle': A, 'zc': ZC, 'shrine': [S0.x, S0.y], 'rect': RECT,
           'stream': [[round(p.x, 3), round(p.y, 3)] for p in STREAM], 'stairs': [[[round(p.x, 3), round(p.y, 3)] for p in s] for s in (ST_NE, ST_E, ST_W)],
           'mask': mask}, open(BASE + 'web_export/dak_grand.json', 'w'), indent=1)
result_log = LOG
