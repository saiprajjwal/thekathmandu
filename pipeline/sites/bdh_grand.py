"""Boudhanath at its real size.

The first model of the stupa was about 2.5x too big (a 19-unit platform where the real mandala is 82 m, 6.8
units, across), so the ring of houses round the circular plaza stood on the dome. This rebuilds it from the
OpenStreetMap outline of the platform:
  - the three-tiered mandala platform with its indented corners and the stairs on each side;
  - the low wall round the base with prayer wheels in its niches, and the kora round it;
  - the plaza paving out to the ring of houses (about 4.4 units from the centre);
  - drum, the broad white dome with saffron arcs, the gilded harmika with the Buddha's eyes on all four sides,
    the thirteen gilded rings, the umbrella and pinnacle; height about 4.4 units (the city's 1.5x vertical);
  - strings of prayer flags from the spire to the edge of the plaza;
  - the ceremonial gate on the entrance lane from Boudha road.
The old objects go to KTM_ReplacedGeneric (renamed *_old1). Run in the master.
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P)
Builder, mat, M, v3 = P['Builder'], P['mat'], P['M'], P['v3']
L = NS['ktm_lib']
random.seed(3)
LOG = []

def geo(la, lo): return Vector(((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9))
def coll_of(name, parent):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
coll = coll_of('KTM_Boudha', 'KTM_Landmarks2')
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(o):
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q); q.name = q.name + '_old1'
def tag(o):
    for q in [o] + list(o.children_recursive): q['bdh_grand'] = 1
    return o
for o in list(coll.objects):
    if o.parent is None and o.get('bdh_grand'):
        for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
for nm in [o.name for o in bpy.data.objects if o.parent is None and (o.name == 'Boudhanath' or o.name == 'Boudha_Plaza' or o.name.startswith('Boudha_Flag'))
           and o.users_collection and o.users_collection[0].name != 'KTM_ReplacedGeneric']:
    retire(bpy.data.objects[nm]); LOG.append(('retired', nm))

def ground_at(x, y):
    t = bpy.data.objects.get('Valley_Terrain')
    from mathutils.bvhtree import BVHTree
    if 'bvh' not in NS.get('_bdh', {}):
        NS['_bdh'] = {'bvh': BVHTree.FromObject(t, bpy.context.evaluated_depsgraph_get()), 'mw': t.matrix_world.copy()}
    b = NS['_bdh']; inv = b['mw'].inverted()
    o = inv @ Vector((x, y, 500)); d = (inv.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit = b['bvh'].ray_cast(o, d)
    return (b['mw'] @ hit[0]).z if hit[0] else 0.0

WHITE = M('Knit_StoneWhite'); WHITE2 = M('Knit_StoneWhite2'); GOLD = M('Gold'); STONE = M('Knit_StoneGrey'); PAVE = M('Knit_DurbarPave')
SAFF = mat('BDH_Saffron', (0.95, 0.62, 0.12), rough=0.7); RED = mat('BDH_RedTrim', (0.62, 0.12, 0.08), rough=0.7)
EYEW = mat('BDH_EyeWhite', (0.95, 0.95, 0.93), rough=0.6); EYEB = mat('BDH_EyeBlue', (0.08, 0.16, 0.42), rough=0.5); EYEK = mat('BDH_EyeBlack', (0.03, 0.03, 0.03), rough=0.5)
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9); DARKW = M('Knit_DarkWood')
FLAGC = [mat('BDH_Flag' + n, c, rough=0.8) for n, c in (('B', (0.1, 0.3, 0.8)), ('W', (0.95, 0.95, 0.95)), ('R', (0.8, 0.1, 0.08)), ('G', (0.1, 0.55, 0.2)), ('Y', (0.95, 0.8, 0.1)))]

# the platform outline (OSM way 56688295) about its centre
C = Vector((458.563, 160.569))
OUT = [(-2.25, -2.85), (-2.19, -2.42), (-3.15, -2.3), (-2.98, -1.22), (-3.57, -1.13), (-3.08, 2.22), (-2.41, 2.11), (-2.23, 3.11), (-1.27, 2.94), (-1.14, 3.7), (2.25, 3.12), (2.15, 2.44), (3.12, 2.22), (2.99, 1.18), (3.61, 1.08), (3.05, -2.29), (2.41, -2.19), (2.29, -3.24), (1.22, -3.05), (1.18, -3.4)]
ROT = math.atan2(3.12 - 3.7, 2.25 - (-1.14))   # the north side runs about 10 degrees off east-west
z0 = ground_at(C.x, C.y)
LOG.append(('ground', round(z0, 3), 'rot', round(math.degrees(ROT), 1)))

def prism(B, poly, za, zb, m, scale=1.0, top_m=None):
    t = bmesh.new()
    lo = [t.verts.new((C.x + x * scale, C.y + y * scale, za)) for x, y in poly]
    hi = [t.verts.new((C.x + x * scale, C.y + y * scale, zb)) for x, y in poly]
    n = len(poly)
    for i in range(n):
        j = (i + 1) % n; t.faces.new((lo[i], lo[j], hi[j], hi[i]))
    ft = t.faces.new(hi); fb = t.faces.new(list(reversed(lo)))
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    B._add(t, m, Matrix.Identity(4))
    if top_m is not None:   # a thin top skin in another material
        t2 = bmesh.new(); hv = [t2.verts.new((C.x + x * scale, C.y + y * scale, zb + 0.004)) for x, y in poly]; t2.faces.new(hv)
        bmesh.ops.triangulate(t2, faces=t2.faces[:]); B._add(t2, top_m, Matrix.Identity(4))

def lathe(B, prof, c, m, seg=40):
    """surface of revolution of prof [(r, z)] about (c.x, c.y)"""
    t = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([t.verts.new((c.x + r * math.cos(a), c.y + r * math.sin(a), z)) for a in [k * 2 * math.pi / seg for k in range(seg)]] if r > 1e-5 else [t.verts.new((c.x, c.y, z))])
    for A, Bv in zip(rings, rings[1:]):
        for k in range(seg):
            if len(A) == 1: t.faces.new((A[0], Bv[k], Bv[(k + 1) % seg]))
            elif len(Bv) == 1: t.faces.new((A[k], A[(k + 1) % seg], Bv[0]))
            else: t.faces.new((A[k], A[(k + 1) % seg], Bv[(k + 1) % seg], Bv[k]))
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    B._add(t, m, Matrix.Identity(4))

B = Builder('BDH_Stupa', coll)
# plaza paving out to the ring of houses, and the kora ring
B.cyl(4.45, 4.45, 0.04, Vector((459.11, 161.16, z0 + 0.0)), PAVE, seg=64)
# low prayer-wheel wall round the base, following the platform outline 0.28 out
def offset_poly(poly, d):
    out = []; n = len(poly)
    for i in range(n):
        a, b, c = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % n])
        n1 = Vector(((b - a).y, -(b - a).x)).normalized(); n2 = Vector(((c - b).y, -(c - b).x)).normalized()
        nn = (n1 + n2).normalized(); k = d / max(0.3, nn.dot(n1))
        out.append((b.x + nn.x * k, b.y + nn.y * k))
    return out
area = sum(OUT[i][0] * OUT[(i + 1) % len(OUT)][1] - OUT[(i + 1) % len(OUT)][0] * OUT[i][1] for i in range(len(OUT)))
sgn = 1 if area < 0 else -1   # outward offset sign for this winding
WALL = offset_poly(OUT, 0.28 * sgn)
n = len(WALL); wheels = 0
for i in range(n):
    a = C + Vector(WALL[i]); b = C + Vector(WALL[(i + 1) % n]); dv = b - a; ln = dv.length; ang = math.atan2(dv.y, dv.x)
    B.box(ln + 0.03, 0.12, 0.26, v3((a + b) / 2, z0 + 0.13), WHITE2, rz=ang)
    B.box(ln + 0.05, 0.16, 0.03, v3((a + b) / 2, z0 + 0.275), RED, rz=ang)
    nrm = Vector((-dv.y, dv.x)).normalized() * sgn * -1
    k = int(ln / 0.11)
    for j in range(k):
        p = a + dv * ((j + 0.5) / k) + nrm * 0.07
        B.cyl(0.03, 0.03, 0.09, v3(p, z0 + 0.12), BRASS, seg=8); wheels += 1
LOG.append(('prayer wheels', wheels))
# three tiers of the mandala platform
tiers = [(1.0, 0.0, 0.34), (0.86, 0.34, 0.66), (0.72, 0.66, 0.96)]
for s, za, zb in tiers:
    prism(B, OUT, z0 + za, z0 + zb, WHITE, scale=s, top_m=STONE)
    prism(B, OUT, z0 + zb - 0.05, z0 + zb, RED, scale=s + 0.006)      # red-brown band under each terrace edge
# stairs up the middle of each side (the protrusions)
for k in range(4):
    a = ROT + k * math.pi / 2 - math.pi / 2; n_ = Vector((math.cos(a), math.sin(a))); t_ = Vector((-n_.y, n_.x))
    for st in range(9):
        r = 3.62 - st * 0.12; z = z0 + (st + 1) * 0.105
        B.box(0.12, 0.55, 0.105, v3(C + n_ * r, z - 0.052), WHITE2, rz=a)
# drum, dome, saffron arcs
DC = C + Vector((0.03, 0.05)); zt = z0 + 0.96
lathe(B, [(0.0, zt), (2.05, zt), (2.05, zt + 0.12), (1.95, zt + 0.12), (1.95, zt + 0.24), (1.85, zt + 0.24)], DC, WHITE)
RD = 1.85; HD = 1.15
prof = [(RD * math.cos(a), zt + 0.24 + HD * math.sin(a)) for a in [k * math.pi / 2 / 14 for k in range(15)]]
lathe(B, prof, DC, WHITE, seg=64)
for k in range(16):   # saffron lotus arcs splashed on the dome from the harmika
    a0 = k * 2 * math.pi / 16
    t = bmesh.new(); vs = []
    for j in range(9):
        aa = math.pi / 2 - j * 0.06; rr = (RD + 0.012) * math.cos(aa); zz = zt + 0.24 + (HD + 0.012) * math.sin(aa)
        for s in (-1, 1):
            w = 0.18 * (1 - j / 10)
            vs.append(t.verts.new((DC.x + rr * math.cos(a0 + s * w / max(rr, 0.2)), DC.y + rr * math.sin(a0 + s * w / max(rr, 0.2)), zz)))
    for j in range(8):
        t.faces.new((vs[2 * j], vs[2 * j + 1], vs[2 * j + 3], vs[2 * j + 2]))
    B._add(t, SAFF, Matrix.Identity(4))
# harmika with the eyes of the Buddha on all four sides
zh = zt + 0.24 + HD
B.box(0.86, 0.86, 0.08, v3(DC, zh + 0.04), WHITE, rz=ROT)
B.box(0.72, 0.72, 0.52, v3(DC, zh + 0.34), GOLD, rz=ROT)
for k in range(4):
    a = ROT + k * math.pi / 2; n_ = Vector((math.cos(a), math.sin(a))); t_ = Vector((-n_.y, n_.x))
    f = DC + n_ * 0.362
    B.box(0.62, 0.012, 0.36, v3(f, zh + 0.33), EYEW, rz=a + math.pi / 2)
    for s in (-1, 1):
        e = f + n_ * 0.006 + t_ * 0.15 * s
        B.box(0.16, 0.012, 0.05, v3(e, zh + 0.38), EYEB, rz=a + math.pi / 2)
        B.box(0.06, 0.014, 0.05, v3(e, zh + 0.38), EYEK, rz=a + math.pi / 2)
        B.box(0.18, 0.012, 0.015, v3(e, zh + 0.43), EYEK, rz=a + math.pi / 2 + 0.12 * s)   # brows
    B.box(0.03, 0.014, 0.1, v3(f + n_ * 0.007, zh + 0.27), EYEB, rz=a + math.pi / 2)        # the 'nose' (numeral one)
    B.box(0.06, 0.014, 0.04, v3(f + n_ * 0.007, zh + 0.49), RED, rz=a + math.pi / 2)        # third eye
B.box(0.86, 0.86, 0.06, v3(DC, zh + 0.63), GOLD, rz=ROT)
# thirteen gilded rings (stepped pyramid) and the umbrella
z = zh + 0.66
for k in range(13):
    hb = 0.38 - k * 0.022; hgt = 0.1
    B.box(2 * hb, 2 * hb, hgt * 0.8, v3(DC, z + hgt * 0.4), GOLD, rz=ROT)
    z += hgt
B.cyl(0.16, 0.12, 0.05, v3(DC, z + 0.02), GOLD, seg=16)
B.cyl(0.42, 0.08, 0.16, v3(DC, z + 0.13), GOLD, seg=24)                  # umbrella (chhatra)
B.cyl(0.43, 0.43, 0.03, v3(DC, z + 0.05), RED, seg=24)                   # its hanging silk
B.cyl(0.06, 0.06, 0.12, v3(DC, z + 0.27), GOLD, seg=10)
B.sphere(0.07, v3(DC, z + 0.38), GOLD, sub=2)
B.cyl(0.03, 0.0, 0.2, v3(DC, z + 0.5), GOLD, seg=8)
TOP = v3(DC, z + 0.2)
B.done()
LOG.append(('stupa top', round(z + 0.6 - z0, 2)))

# prayer flags: strings from below the umbrella down to the edge of the plaza in 16 directions
Bf = Builder('BDH_Flags', coll)
for k in range(16):
    a = ROT + k * 2 * math.pi / 16 + math.pi / 16
    end = DC + Vector((math.cos(a), math.sin(a))) * 4.35
    p0 = Vector((TOP.x, TOP.y, TOP.z)); p1 = Vector((end.x, end.y, z0 + 1.5))
    N = 34
    for j in range(N):
        t = (j + 0.5) / N; q = p0.lerp(p1, t); q.z -= math.sin(t * math.pi) * 0.35
        Bf.box(0.07, 0.006, 0.09, q - Vector((0, 0, 0.05)), FLAGC[j % 5], rz=a + math.pi / 2)
    seg = p1 - p0; ln = seg.length
    Bf.box(ln, 0.006, 0.006, (p0 + p1) / 2 - Vector((0, 0, 0.2)), DARKW, rz=a, ry=-math.atan2(seg.z, (seg.x ** 2 + seg.y ** 2) ** 0.5))
Bf.done()

# the ceremonial gate on the entrance lane from Boudha road (OSM node 'Baudha Gate')
Bg = Builder('BDH_Gate', coll)
gp = geo(27.72139, 85.36204) + Vector((-1.83, -5.32)); zg = ground_at(gp.x, gp.y)
to = (C - gp).normalized(); ga = math.atan2(to.y, to.x) + math.pi / 2
side = Vector((math.cos(ga), math.sin(ga)))
for s in (-1, 1):
    Bg.box(0.18, 0.22, 0.75, v3(gp + side * 0.42 * s, zg + 0.375), WHITE, rz=ga)
    Bg.box(0.22, 0.26, 0.08, v3(gp + side * 0.42 * s, zg + 0.04), STONE, rz=ga)
Bg.box(1.1, 0.26, 0.16, v3(gp, zg + 0.83), RED, rz=ga)
Bg.box(1.0, 0.27, 0.06, v3(gp, zg + 0.72), GOLD, rz=ga)
P['hip'] = None
t = bmesh.new()
bv = [t.verts.new((x, y, 0)) for x, y in ((-0.7, -0.24), (0.7, -0.24), (0.7, 0.24), (-0.7, 0.24))]
tv = [t.verts.new((x, y, 0.28)) for x, y in ((-0.45, 0), (0.45, 0))]
t.faces.new((bv[0], bv[1], tv[1], tv[0])); t.faces.new((bv[2], bv[3], tv[0], tv[1])); t.faces.new((bv[1], bv[2], tv[1])); t.faces.new((bv[3], bv[0], tv[0]))
Bg._add(t, GOLD, Matrix.Translation((gp.x, gp.y, zg + 0.91)) @ Matrix.Rotation(ga, 4, 'Z'))
Bg.cyl(0.04, 0.0, 0.14, v3(gp, zg + 1.25), GOLD, seg=8)
Bg.done()

for o in list(coll.objects):
    if o.parent is None and o.name.startswith('BDH_'): tag(o)
mask = []
for i in range(-9, 9):
    for j in range(-9, 9):
        x0_, y0_ = 459.11 + i * 0.5, 161.16 + j * 0.5
        if max(math.hypot(x0_ + dx - 459.11, y0_ + dy - 161.16) for dx in (0, 0.5) for dy in (0, 0.5)) < 4.3:
            mask.append([round(x0_, 3), round(y0_, 3), round(x0_ + 0.5, 3), round(y0_ + 0.5, 3), 'KTM_Boudha'])
json.dump({'centre': [459.11, 161.16], 'platform_c': [C.x, C.y], 'rot': ROT, 'z0': z0, 'outline': OUT, 'plaza_r': 4.45, 'kora_r': 3.95,
           'gate': [gp.x, gp.y], 'mask': mask}, open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/web_export/bdh_grand.json'), 'w'), indent=1)
result_log = LOG
