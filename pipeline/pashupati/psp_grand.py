"""Pashupatinath, grand pass: the complex at the city's scale.

The valley's buildings use a storey of 0.42 units and 0.215-unit people, about 1.5x the true height for their real
footprints. Pashupatinath had been modelled at true height, so the brick houses around it looked as tall as the
temple. This pass:
  - rebuilds the main temple 1.35x wider and 1.5x taller (the 24 m temple now towers over three-storey houses),
    with four great silver doors in gilded frames, toranas with Shiva, guardian lions, bell fringes, griffins
    on the eave corners and the golden banner running down the roofs;
  - clears the courtyard: the OSM houses that stood inside it are retired, and a ring of two-storey
    dharmashalas with ground-floor arcades encloses an open stone court (west, north and south gates);
  - a big gilded Nandi on its plinth facing the west door;
  - the main west gate rebuilt as a tall gatehouse with a gilded door, Shiva torana and a two-tier golden roof;
  - the courtyard shrines (Vasuki Nath, Unmatta Bhairav, Kirtimukh, Surya Narayan, Budhanilkantha tank,
    bells, trident, lamp pillars, Bhairav, Mukti Mandal) re-placed around the temple, and rows of lingas;
  - more temples outside: Pancha Devalaya rebuilt at its real size, Bachhareshwari, 108 Shivalinga, a
    larger Guhyeshwari, a field of shrines and chaityas on Kailash and along the Mrigasthali path.
Old objects go to KTM_ReplacedGeneric (renamed *_old1), nothing is deleted.

Run in the master: exec(open(...).read()).
"""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix

NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns0 = {}; exec(bpy.data.texts['wh_lib.py'].as_string(), ns0); NS['ktm_lib'] = ns0
P = {}; exec(bpy.data.texts['psp_lib.py'].as_string(), P); NS['psp'] = P
L = NS['ktm_lib']
random.seed(5)
T, ROT, U, V = P['TEMPLE'], P['TEMPLE_ROT'], P['U'], P['V']
Builder, M, mat, v3, H, inside, river_d, RIVER_W = P['Builder'], P['M'], P['mat'], P['v3'], P['H'], P['inside'], P['river_d'], P['RIVER_W']
coll = P['zone']('KTM_Pashupati'); L['C2'] = 'KTM_Pashupati'
LOG = []

GOLD = M('Gold'); SILVER = mat('PSP_Silver', (0.82, 0.83, 0.86), rough=0.25, metal=1.0)
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9)
STONE = M('Knit_StoneGrey'); PLASTER = M('Knit_Plaster'); DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood')
ROOF = M('Knit_TempleRoof'); BRICK = M('Knit_NewarBrick'); SIND = M('Knit_Sindoor'); WIN = M('Glass_Window')
WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); PAVE = M('Knit_DurbarPave'); STELE = M('Knit_SteleStone')
LINGA = mat('PSP_LingaStone', (0.12, 0.12, 0.13), rough=0.4)
CREAM = mat('PSP_Cream', (0.86, 0.80, 0.64), rough=0.8)
FLAG = mat('PSP_FlagRed', (0.75, 0.08, 0.06), rough=0.7)
SLATED = M('Knit_SlateDoor')


def W(u, v): return T + U * u + V * v
def UV(p): d = p - T; return d.dot(U), d.dot(V)


# ------------------------------------------------------------------ retire what this pass replaces
dst = bpy.data.collections['KTM_ReplacedGeneric']
def retire(name):
    o = bpy.data.objects.get(name)
    if not o: return False
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q)
        q.name = q.name + '_old1'
    return True

# objects made by an earlier run of this pass are rebuilt (tagged psp_grand); anything older is retired
for o in list(coll.objects):
    if o.parent is None and o.get('psp_grand'):
        for q in list(o.children_recursive) + [o]: bpy.data.objects.remove(q)
def tag(o):
    for q in [o] + list(o.children_recursive): q['psp_grand'] = 1
    return o
_done = Builder.done
def _done_tag(self, smooth_shade=False): return tag(_done(self, smooth_shade))
Builder.done = _done_tag
for nm in ('PSP_Main', 'PSP_MainDoors', 'PSP_MainOrn', 'PSP_Nandi', 'PSP_Shrines', 'PSP_Lingas', 'PSP_Courtyard', 'PSP_WestGate',
           'PSP_Ring', 'PSP_Temples2', 'PSP_Kailash2'):
    if retire(nm): LOG.append(('retired', nm))
# the courtyard: inner box in the temple frame (u towards the river, v north)
CU0, CU1, CV = -2.8, 1.55, 2.45
DEP = 0.56
for o in list(coll.objects):
    if o.parent is None and o.name.startswith('PSP_Bld'):
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        cx = sum(b.x for b in bb) / 8; cy = sum(b.y for b in bb) / 8
        u, v = UV(Vector((cx, cy)))
        if CU0 - DEP - 0.45 < u < CU1 + 0.6 and abs(v) < CV + DEP + 0.45:
            retire(o.name); LOG.append(('retired', o.name, round(u, 2), round(v, 2)))

# Builder with a rectangular hip roof
def hip(B, c, ln, dp, z0, z1, ang, m, over=0.08, ridge=0.5):
    """hip roof over a ln x dp rectangle centred at c (2D), eaves at z0 overhanging by `over`, ridge at z1"""
    t = bmesh.new()
    a, b = ln / 2 + over, dp / 2 + over
    r = max(0.0, a - b * (1 + ridge) * 0.5) if ln > dp else 0.0
    rb = 0.0 if ln > dp else max(0.0, b - a)
    base = [t.verts.new((sx * a, sy * b, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = [t.verts.new((-r, -rb, z1 - z0)), t.verts.new((r, -rb, z1 - z0)), t.verts.new((r, rb, z1 - z0)), t.verts.new((-r, rb, z1 - z0))]
    for i in range(4):
        j = (i + 1) % 4
        t.faces.new((base[i], base[j], top[j], top[i]))
    t.faces.new(list(reversed(base)))
    bmesh.ops.remove_doubles(t, verts=t.verts, dist=1e-5)
    for f in list(t.faces):
        if f.calc_area() < 1e-8: t.faces.remove(f)
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    B._add(t, m, Matrix.Translation((c.x, c.y, z0)) @ Matrix.Rotation(ang, 4, 'Z'))


# ------------------------------------------------------------------ main temple at the city's scale
SX, SZ = 1.35, 1.5
e = L['pagoda']('PSP_Main', (T.x, T.y, 0.0), ROT, 3, 0.06, 1.72, 0.1,
                [(0.5, 0.48, 0.92, 0.3, 0.5), (0.36, 0.28, 0.66, 0.3, 0.12)], wallm=REDW)
L['gild'](e); tag(e)
for o in e.children_recursive:
    if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
e.scale = (SX, SX, SZ)
def TL(x, y, z):
    """temple-local (unscaled pagoda units, x along U, y along V) -> world"""
    p = T + U * (x * SX) + V * (y * SX)
    return Vector((p.x, p.y, z * SZ))
B = Builder('PSP_MainOrn', coll)
z0 = 0.18
for k in range(4):
    a = ROT + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); t = Vector((-n.y, n.x))
    nl = (math.cos(k * math.pi / 2), math.sin(k * math.pi / 2)); tl = (-nl[1], nl[0])
    def DL(o, s, z): return TL(nl[0] * o + tl[0] * s, nl[1] * o + tl[1] * s, z)
    rz = a + math.pi / 2
    # great door: gilded frame, silver leaves with panels, threshold
    B.box(0.36 * SX, 0.05 * SX, 0.46 * SZ, DL(0.505, 0, z0 + 0.23), GOLD, rz=rz)
    B.box(0.26 * SX, 0.03 * SX, 0.38 * SZ, DL(0.525, 0, z0 + 0.19), SILVER, rz=rz)
    for s in (-1, 1):
        for zz in (0.08, 0.2, 0.32):
            B.box(0.09 * SX, 0.012, 0.08 * SZ, DL(0.542, 0.062 * s, z0 + zz), GOLD, rz=rz)
    B.box(0.006 * SX, 0.014, 0.38 * SZ, DL(0.542, 0, z0 + 0.19), DARKW, rz=rz)
    # torana: gilded half-disc with Shiva in the centre
    B.cyl(0.17 * SX, 0.17 * SX, 0.03, DL(0.53, 0, z0 + 0.46), GOLD, seg=20, rz=a, ry=math.pi / 2)
    c = DL(0.56, 0, z0 + 0.5)
    B.sphere(0.035 * SX, c, GOLD, sub=2, scale=(0.8, 1.0, 1.25), rz=a)               # Shiva seated
    B.sphere(0.022 * SX, Vector((c.x, c.y, c.z + 0.07 * SZ)), GOLD, sub=2, rz=a)
    B.cyl(0.012 * SX, 0.0, 0.05 * SZ, Vector((c.x, c.y, c.z + 0.115 * SZ)), GOLD, seg=8)   # jata crown
    for s in (-1, 1):
        q = DL(0.555, 0.06 * s, z0 + 0.53); B.sphere(0.016 * SX, q, GOLD, sub=1)     # attendants
        # guardian lions on the plinth beside the door
        lp = DL(0.74, 0.21 * s, 0.18)
        B.box(0.09 * SX, 0.09 * SX, 0.04 * SZ, Vector((lp.x, lp.y, lp.z + 0.02 * SZ)), STONE, rz=rz)
        B.sphere(0.04 * SX, Vector((lp.x, lp.y, lp.z + 0.09 * SZ)), GOLD, sub=2, scale=(0.9, 1.1, 1.3), rz=rz)
        B.sphere(0.028 * SX, Vector((lp.x + n.x * 0.02, lp.y + n.y * 0.02, lp.z + 0.15 * SZ)), GOLD, sub=2, rz=rz)
        B.cyl(0.015, 0.03, 0.12 * SZ, DL(0.62, 0.21 * s, 0.18 + 0.06), BRASS, seg=8)  # brass lamp stands
    # bell fringe and gilded griffins at the eave corners of both roofs
    for eh, ze in ((0.92, 0.72), (0.66, 1.32)):
        B.box(2 * eh * SX, 0.012, 0.03 * SZ, DL(eh, 0, ze), GOLD, rz=rz)
        nb = int(2 * eh / 0.1)
        for j in range(nb + 1):
            s = -eh + j * 2 * eh / nb
            B.cyl(0.012, 0.006, 0.035 * SZ, DL(eh + 0.005, s, ze - 0.035), GOLD, seg=6)
        cp = DL(eh, eh, ze + 0.03)
        B.sphere(0.03 * SX, cp, GOLD, sub=1, scale=(1.3, 0.8, 0.9), rz=a + math.pi / 4)
        B.cyl(0.01, 0.0, 0.08 * SZ, Vector((cp.x, cp.y, cp.z + 0.05 * SZ)), GOLD, seg=6)
# golden banner (pataka) running down the west roofs from the pinnacle to the plinth
nl = (-1.0, 0.0)
prof = [(0.08, 1.645), (0.66, 1.345), (0.66, 1.29), (0.66, 0.91), (0.92, 0.745), (0.94, 0.55)]
for i in range(len(prof) - 1):
    (r0, za), (r1, zb) = prof[i], prof[i + 1]
    pa = TL(nl[0] * r0, 0, za); pb = TL(nl[0] * r1, 0, zb)
    mid = (pa + pb) / 2; dv = pb - pa; ln = dv.length
    pitch = math.atan2(dv.z, (dv.x ** 2 + dv.y ** 2) ** 0.5)
    B.box(ln + 0.01, 0.07 * SX, 0.012, mid + Vector((0, 0, 0.02)), GOLD, rz=ROT + math.pi, ry=-pitch)
B.done()
LOG.append(('temple', 'scaled', SX, SZ))

# ------------------------------------------------------------------ Nandi, big and gilded, facing the west door
B = Builder('PSP_Nandi', coll)
nc = W(-2.05, 0.0); f = U; side = V; NS_ = 1.6
B.box(0.62, 0.44, 0.1, v3(nc, 0.05), STONE, rz=ROT)
B.box(0.54, 0.36, 0.1, v3(nc, 0.15), STELE, rz=ROT)
B.box(0.5, 0.32, 0.02, v3(nc, 0.21), GOLD, rz=ROT)
def NP(x, y, z): q = nc + f * (x * NS_) + side * (y * NS_); return Vector((q.x, q.y, 0.22 + z * NS_))
B.sphere(0.1 * NS_, NP(-0.02, 0, 0.075), GOLD, sub=3, scale=(1.5, 0.75, 0.62), rz=ROT)        # body lying down
B.sphere(0.06 * NS_, NP(0.07, 0, 0.13), GOLD, sub=2, scale=(1.0, 0.9, 0.9), rz=ROT)           # hump
B.sphere(0.05 * NS_, NP(0.15, 0, 0.11), GOLD, sub=2, scale=(1.0, 0.75, 1.1), rz=ROT)          # neck + dewlap
B.sphere(0.045 * NS_, NP(0.215, 0, 0.13), GOLD, sub=2, scale=(1.25, 0.8, 0.85), rz=ROT)        # head
B.cyl(0.026 * NS_, 0.022 * NS_, 0.05 * NS_, NP(0.265, 0, 0.115), GOLD, seg=10, rz=ROT, ry=math.pi / 2)   # muzzle
for s in (-1, 1):
    B.cyl(0.009 * NS_, 0.002 * NS_, 0.07 * NS_, NP(0.2, 0.035 * s, 0.185), GOLD, seg=6, rx=0.45 * s)      # horns
    B.sphere(0.014 * NS_, NP(0.2, 0.05 * s, 0.15), GOLD, sub=1, scale=(0.6, 1.4, 0.6))                    # ears
    B.box(0.13 * NS_, 0.04 * NS_, 0.035 * NS_, NP(0.08, 0.075 * s, 0.015), GOLD, rz=ROT)                  # folded forelegs
    B.box(0.1 * NS_, 0.045 * NS_, 0.04 * NS_, NP(-0.12, 0.075 * s, 0.02), GOLD, rz=ROT)                   # haunches
B.cyl(0.006 * NS_, 0.004 * NS_, 0.12 * NS_, NP(-0.17, 0.0, 0.05), GOLD, seg=6, ry=1.2, rz=ROT)            # tail
B.box(0.02 * NS_, 0.11 * NS_, 0.012 * NS_, NP(0.13, 0, 0.16), SIND, rz=ROT)                               # garland
B.done(smooth_shade=True)

# ------------------------------------------------------------------ dharmashala ring round the courtyard
def wing(B, a2, b2, inner_n, floors=2):
    """a two-storey rest house along a->b (2D, world), arcade facing inner_n"""
    dv = (b2 - a2); ln = dv.length
    if ln < 0.3: return
    d = dv.normalized(); ang = math.atan2(d.y, d.x); c = (a2 + b2) / 2 - inner_n * (DEP / 2)
    Fh = 0.42
    B.box(ln, DEP, 0.06, v3(c, 0.03), STONE, rz=ang)
    B.box(ln, DEP, Fh, v3(c, 0.06 + Fh / 2), CREAM, rz=ang)
    B.box(ln, DEP + 0.02, 0.05, v3(c, 0.06 + Fh), DARKW, rz=ang)
    B.box(ln, DEP, Fh - 0.03, v3(c, 0.06 + Fh + Fh / 2), BRICK, rz=ang)
    B.box(ln + 0.02, DEP + 0.02, 0.04, v3(c, 0.06 + 2 * Fh - 0.02), DARKW, rz=ang)
    nw = max(1, int(ln / 0.3))
    for j in range(nw):
        p = a2 + d * ((j + 0.5) * ln / nw)
        for sgn in (1, -1):
            face = p - inner_n * (DEP / 2) + inner_n * (DEP / 2 + 0.006) * sgn
            if sgn == 1:   # inner face: arcade on the ground floor
                B.box(0.2, 0.02, 0.3, v3(face, 0.06 + 0.17), SLATED, rz=ang)
                B.box(0.035, 0.03, 0.34, v3(face + d * (ln / nw / 2), 0.06 + 0.19), DARKW, rz=ang)
            else:
                B.box(0.1, 0.02, 0.16, v3(face, 0.06 + 0.2), DARKW, rz=ang)
            B.box(0.13, 0.02, 0.17, v3(face, 0.06 + Fh + 0.2), DARKW, rz=ang)      # carved window frame
            B.box(0.09, 0.024, 0.12, v3(face, 0.06 + Fh + 0.2), WIN, rz=ang)
    hip(B, c, ln, DEP, 0.06 + 2 * Fh, 0.06 + 2 * Fh + 0.24, ang, ROOF, over=0.12, ridge=0.6)
    # tiled pent roof over the arcade
    B.box(ln, 0.16, 0.025, v3(a2 + d * (ln / 2) + inner_n * 0.07, 0.06 + Fh + 0.02), ROOF, rz=ang, rx=0.25 * (1 if True else -1))

B = Builder('PSP_Ring', coll)
WG = (-0.86, 0.32)   # west gate gap in v (the gatehouse fills it)
NG = (-1.25, -0.55)  # north gate gap in u
SG = (-0.32, 0.32)   # south gate gap in u
def seg_u(u0, u1, v, n_in):
    gaps = NG if v > 0 else SG
    for a_, b_ in ((u0, gaps[0]), (gaps[1], u1)):
        if b_ - a_ > 0.3: wing(B, W(a_, v), W(b_, v), n_in)
# north (inner face at v=+CV, building extends outwards) - stop short of the riverside building
seg_u(CU0 - DEP, 0.55, CV, -V)
seg_u(CU0 - DEP, CU1, -CV, V)
# west side, split by the gate
for a_, b_ in ((-CV, WG[0]), (WG[1], CV)):
    wing(B, W(CU0, a_), W(CU0, b_), U)
B.done()

# ------------------------------------------------------------------ courtyard paving
B = Builder('PSP_Courtyard', coll)
t = bmesh.new()
vs = [t.verts.new((p.x, p.y, 0.012)) for p in P['COMPLEX']]; t.faces.new(vs); bmesh.ops.triangulate(t, faces=t.faces[:])
B._add(t, PAVE, Matrix.Identity(4))
cc = W((CU0 + CU1) / 2, 0)
B.box(CU1 - CU0 + 0.05, 2 * CV + 0.05, 0.02, v3(cc, 0.012), STONE, rz=ROT)
# a slightly raised stone walk round the temple (the pradakshina path)
for (u0, v0, u1, v1) in ((-1.62, -1.62, 1.62, -1.38), (-1.62, 1.38, 1.62, 1.62), (-1.62, -1.38, -1.38, 1.38), (1.38, -1.38, 1.62, 1.38)):
    B.box(u1 - u0, v1 - v0, 0.02, v3(W((u0 + u1) / 2, (v0 + v1) / 2), 0.026), WST2, rz=ROT)
B.done()

# ------------------------------------------------------------------ the main west gate
B = Builder('PSP_WestGate', coll)
GATE = Vector((346.42, 60.87))
gu, gv = UV(GATE)
G0 = W(CU0 - DEP / 2, (WG[0] + WG[1]) / 2)    # centre of the gatehouse on the west wing line
out = -U; ga = math.atan2(out.y, out.x) - math.pi / 2      # local +y faces outwards (towards the street)
def GL(x, y): return G0 + V * x + out * y
gw, gd = (WG[1] - WG[0]) + 0.1, DEP + 0.2
B.box(gw + 0.2, gd + 0.3, 0.06, v3(GL(0, 0.05), 0.03), STONE, rz=ga)
B.box(gw + 0.1, gd + 0.15, 0.04, v3(GL(0, 0.03), 0.08), STONE, rz=ga)
B.box(gw, gd, 0.56, v3(GL(0, 0), 0.1 + 0.28), WST, rz=ga)                                  # ground storey
for yy in (gd / 2 + 0.01, -gd / 2 - 0.01):
    s_ = 1 if yy > 0 else -1
    B.box(0.42, 0.05, 0.5, v3(GL(0, yy), 0.1 + 0.25), GOLD, rz=ga)                        # gilded door frame
    B.box(0.32, 0.04, 0.44, v3(GL(0, yy + 0.008 * s_), 0.1 + 0.22), SILVER, rz=ga)        # silver doors
    for xx in (-0.08, 0.08):
        for zz in (0.12, 0.26, 0.4): B.box(0.11, 0.012, 0.09, v3(GL(xx, yy + 0.02 * s_), 0.1 + zz), GOLD, rz=ga)
    B.cyl(0.24, 0.24, 0.03, v3(GL(0, yy + 0.01 * s_), 0.62), GOLD, seg=22, rx=math.pi / 2, rz=ga)   # torana
    cs = GL(0, yy + 0.04 * s_)
    B.sphere(0.05, v3(cs, 0.66), GOLD, sub=2, scale=(0.85, 0.8, 1.2), rz=ga)              # Shiva
    B.sphere(0.03, v3(cs, 0.75), GOLD, sub=2)
    B.cyl(0.018, 0.0, 0.07, v3(cs, 0.81), GOLD, seg=8)
    for xx in (-0.1, 0.1): B.sphere(0.025, v3(GL(xx, yy + 0.035 * s_), 0.68), GOLD, sub=1)   # Parvati, Ganesh
    for xx in (-gw / 2 + 0.1, gw / 2 - 0.1):   # carved pilasters
        B.box(0.06, 0.04, 0.56, v3(GL(xx, yy), 0.38), DARKW, rz=ga)
B.box(gw + 0.08, gd + 0.08, 0.05, v3(GL(0, 0), 0.68), DARKW, rz=ga)
B.box(gw - 0.04, gd - 0.06, 0.4, v3(GL(0, 0), 0.9), BRICK, rz=ga)                           # upper storey
for yy in (gd / 2 - 0.02, -gd / 2 + 0.02):
    for xx in (-0.36, -0.18, 0, 0.18, 0.36):
        if abs(xx) > gw / 2 - 0.08: continue
        B.box(0.12, 0.03, 0.2, v3(GL(xx, yy), 0.9), DARKW, rz=ga); B.box(0.08, 0.034, 0.14, v3(GL(xx, yy), 0.9), WIN, rz=ga)
hip(B, G0, gw, gd, 1.1, 1.36, ga, GOLD, over=0.22, ridge=0.7)                  # golden roofs
B.box(0.34, 0.34, 0.16, v3(G0, 1.38), REDW, rz=ga)
B.pyramid(0.32, 0.05, 1.46, 1.66, v3(G0, 0), GOLD, rz=ga)
for k_, (r1, r2, hh) in enumerate([(0.07, 0.06, 0.05), (0.055, 0.03, 0.1), (0.035, 0.0, 0.14)]):
    B.cyl(r1, r2, hh, v3(G0, 1.66 + 0.05 * k_ * 1.4 + hh / 2), GOLD, seg=10)
for s in (-1, 1):   # stone lions on plinths in front of the gate, bells and flags
    lp = GL(0.34 * s, gd / 2 + 0.32)
    B.box(0.14, 0.18, 0.12, v3(lp, 0.06), STONE, rz=ga)
    B.sphere(0.06, v3(lp, 0.19), STONE, sub=2, scale=(0.85, 1.15, 1.25), rz=ga)
    B.sphere(0.042, v3(lp + out * 0.03, 0.28), STONE, sub=2, rz=ga)
    B.box(0.06, 0.04, 0.03, v3(lp + out * 0.06, 0.27), SIND, rz=ga)
    fp = GL(0.5 * s, gd / 2 + 0.05)
    B.cyl(0.01, 0.01, 0.9, v3(fp, 0.55), DARKW, seg=5)
    B.box(0.012, 0.14, 0.09, v3(fp + out * 0.07, 0.95), FLAG, rz=ga)
B.done()
P['gate_w'] = [G0.x - out.x * 0.0, G0.y]

# ------------------------------------------------------------------ courtyard shrines
def mini_pagoda(B, c, s, rz, roofm=BRASS, tiers=1, z=0.0):
    B.box(0.5 * s, 0.5 * s, 0.08 * s, v3(c, z + 0.04 * s), STONE, rz=rz)
    B.box(0.36 * s, 0.36 * s, 0.36 * s, v3(c, z + 0.26 * s), BRICK, rz=rz)
    for k in range(4):
        a = rz + k * math.pi / 2
        B.box(0.12 * s, 0.02, 0.22 * s, v3(c + Vector((math.cos(a), math.sin(a))) * 0.181 * s, z + 0.2 * s), DARKW, rz=a + math.pi / 2)
    zz = z + 0.44 * s
    for k in range(tiers):
        hb = (0.36 - k * 0.1) * s
        B.pyramid(hb, hb * 0.35, zz, zz + 0.16 * s, v3(c, 0), roofm, rz=rz)
        if k < tiers - 1: B.box(hb * 0.85, hb * 0.85, 0.14 * s, v3(c, zz + 0.2 * s), BRICK, rz=rz)
        zz += 0.24 * s
    B.cyl(0.035 * s, 0.0, 0.16 * s, v3(c, zz), GOLD, seg=8)
def shikhara(B, c, h, base, m=WST, rz=0.0, z0=0.0, door=None):
    B.box(base * 1.4, base * 1.4, 0.08, v3(c, z0 + 0.04), STONE, rz=rz)
    B.box(base, base, h * 0.35, v3(c, z0 + 0.08 + h * 0.175), m, rz=rz)
    dd = door if door is not None else rz - math.pi / 2
    B.box(base * 0.35, 0.012, h * 0.22, v3(c + Vector((math.cos(dd), math.sin(dd))) * base * 0.505, z0 + 0.08 + h * 0.12), DARKW, rz=dd + math.pi / 2)
    z = z0 + 0.08 + h * 0.35
    for k in range(5):
        hb = base * 0.5 * (1.0 - k * 0.16); B.pyramid(hb, hb * 0.86, z, z + h * 0.11, v3(c, 0), m, rz=rz); z += h * 0.11
    B.sphere(base * 0.22, v3(c, z + base * 0.08), m, sub=1, scale=(1, 1, 0.5))
    B.cyl(base * 0.07, 0.0, h * 0.16, v3(c, z + h * 0.1), GOLD, seg=8)
def linga_shrine(B, c, s, rz, z=0.0):
    B.box(0.26 * s, 0.26 * s, 0.05 * s, v3(c, z + 0.025 * s), STONE, rz=rz)
    B.box(0.18 * s, 0.18 * s, 0.03, v3(c, z + 0.06 * s), STELE, rz=rz)
    B.cyl(0.03 * s, 0.03 * s, 0.07 * s, v3(c, z + 0.11 * s), LINGA, seg=10)
    B.sphere(0.03 * s, v3(c, z + 0.145 * s), LINGA, sub=1)
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        q = c + Vector((math.cos(rz) * sx * 0.11 - math.sin(rz) * sy * 0.11, math.sin(rz) * sx * 0.11 + math.cos(rz) * sy * 0.11)) * s
        B.box(0.02, 0.02, 0.22 * s, v3(q, z + 0.16 * s), DARKW)
    B.pyramid(0.17 * s, 0.03 * s, z + 0.27 * s, z + 0.36 * s, v3(c, 0), BRASS, rz=rz)
def chaitya(B, c, s, rz, z=0.0, m=WST2):
    B.box(0.22 * s, 0.22 * s, 0.06 * s, v3(c, z + 0.03 * s), STONE, rz=rz)
    B.box(0.15 * s, 0.15 * s, 0.16 * s, v3(c, z + 0.14 * s), m, rz=rz)
    B.pyramid(0.1 * s, 0.03 * s, z + 0.22 * s, z + 0.36 * s, v3(c, 0), m, rz=rz)
    B.cyl(0.012 * s, 0.0, 0.07 * s, v3(c, z + 0.4 * s), GOLD, seg=6)
def bell(B, c, rz, s=1.0):
    for k in (-1, 1): B.box(0.05, 0.05, 0.5 * s, v3(c + Vector((math.cos(rz), math.sin(rz))) * 0.18 * k * s, 0.25 * s), DARKW)
    B.box(0.46 * s, 0.06, 0.05, v3(c, 0.5 * s), DARKW, rz=rz)
    B.pyramid(0.3 * s, 0.05, 0.52 * s, 0.66 * s, v3(c, 0), BRASS, rz=rz)
    B.cyl(0.08 * s, 0.05 * s, 0.14 * s, v3(c, 0.38 * s), BRASS, seg=14)
def lamp_pillar(B, c):
    B.box(0.12, 0.12, 0.06, v3(c, 0.03), STONE); B.cyl(0.025, 0.03, 0.62, v3(c, 0.37), BRASS, seg=10)
    for k in range(4): B.cyl(0.07 - k * 0.012, 0.06 - k * 0.012, 0.012, v3(c, 0.24 + k * 0.12), BRASS, seg=12)
    B.sphere(0.03, v3(c, 0.72), GOLD, sub=1)

Bs = Builder('PSP_Shrines', coll)
SPOTS = []
def at(u, v): SPOTS.append((u, v)); return W(u, v)
mini_pagoda(Bs, at(1.25, 2.0), 1.05, ROT, tiers=2)                       # Vasuki Nath, north-east
mini_pagoda(Bs, at(-1.55, -2.0), 1.05, ROT, roofm=ROOF, tiers=2)         # Unmatta Bhairav, south
mini_pagoda(Bs, at(-0.2, 2.0), 0.85, ROT)                                # Kirtimukh Bhairav
mini_pagoda(Bs, at(-2.3, 1.95), 0.95, ROT, tiers=2)                      # Surya Narayan
mini_pagoda(Bs, at(0.62, -2.0), 1.1, ROT, tiers=2)                       # Bhairav Mandir
shikhara(Bs, at(-1.6, 2.02), 0.8, 0.3, rz=ROT, door=ROT - math.pi / 2)    # Parvati
shikhara(Bs, at(-0.8, -2.02), 0.75, 0.28, m=WST2, rz=ROT, door=ROT + math.pi / 2)   # Ganesh
chaitya(Bs, at(0.55, 2.05), 1.4, ROT)
bk = at(-2.3, -1.95)   # Budhanilkantha: reclining Vishnu in a tank
Bs.box(0.62, 0.4, 0.07, v3(bk, 0.035), STONE, rz=ROT); Bs.box(0.54, 0.32, 0.01, v3(bk, 0.072), M('Knit_RiverWater'), rz=ROT)
Bs.sphere(0.08, v3(bk, 0.09), M('Knit_VishnuStone'), scale=(2.6, 0.7, 0.45), rz=ROT)
mp = at(1.2, -2.0)    # Mukti Mandal: open pavilion
Bs.box(0.6, 0.6, 0.08, v3(mp, 0.04), STONE, rz=ROT)
for sx in (-1, 1):
    for sy in (-1, 1): Bs.box(0.05, 0.05, 0.38, v3(mp + U * 0.25 * sx + V * 0.25 * sy, 0.27), DARKW)
hip(Bs, mp, 0.6, 0.6, 0.46, 0.68, ROT, ROOF, over=0.1)
bell(Bs, at(-2.35, 1.15), ROT + math.pi / 2, 1.2)
tp = at(-2.35, -1.2)   # gilded trident and damaru
Bs.box(0.16, 0.16, 0.08, v3(tp, 0.04), STONE); Bs.cyl(0.016, 0.016, 0.95, v3(tp, 0.55), GOLD, seg=8)
for s in (-1, 0, 1): Bs.cyl(0.011, 0.0, 0.14 if s else 0.18, v3(tp + V * 0.07 * s, 1.06 + (0.02 if not s else 0)), GOLD, seg=6)
Bs.box(0.17, 0.016, 0.016, v3(tp, 1.0), GOLD, rz=ROT + math.pi / 2)
Bs.cyl(0.035, 0.035, 0.07, v3(tp, 0.88), GOLD, seg=10, rx=math.pi / 2, rz=ROT)
for v_ in (0.85, -1.0): lamp_pillar(Bs, at(-2.4, v_))
lamp_pillar(Bs, at(-2.45, 0.45))
# rows of lingas under little canopies along the inner faces of the ring (clear of gates and shrines)
def free(u, v, r=0.36): return all(abs(u - a) > r or abs(v - b) > r for a, b in SPOTS)
for v_ in (CV - 0.18, -CV + 0.18):
    u = CU0 + 0.25
    while u < (0.4 if v_ > 0 else CU1 - 0.2):
        g = NG if v_ > 0 else SG
        if not (g[0] - 0.15 < u < g[1] + 0.15) and free(u, v_): linga_shrine(Bs, W(u, v_), 0.9, ROT); SPOTS.append((u, v_))
        u += 0.34
v_ = -CV + 0.3
while v_ < CV - 0.3:
    u_ = CU0 + 0.18
    if not (WG[0] - 0.2 < v_ < WG[1] + 0.2) and free(u_, v_): linga_shrine(Bs, W(u_, v_), 0.9, ROT); SPOTS.append((u_, v_))
    v_ += 0.34
# incense stand and brass water pots by the west door
Bs.cyl(0.05, 0.06, 0.16, v3(W(-1.45, 0.42), 0.08), BRASS, seg=12)
Bs.cyl(0.05, 0.06, 0.16, v3(W(-1.45, -0.42), 0.08), BRASS, seg=12)
Bs.done()

# ------------------------------------------------------------------ temples outside the courtyard
def aabbs():
    out = []
    for o in coll.objects:
        if o.parent is None and (o.name.startswith('PSP_Bld') or o.name in ('PSP_RiverFront', 'PSP_Shivalaya', 'PSP_Cremation')):
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            out.append((min(b.x for b in bb), min(b.y for b in bb), max(b.x for b in bb), max(b.y for b in bb), o.name))
    return out
PC0 = Vector((341.05, 51.3))
for x0, y0, x1, y1, nm in aabbs():
    if nm.startswith('PSP_Bld') and (Vector(((x0 + x1) / 2, (y0 + y1) / 2)) - PC0).length < 3.4:
        retire(nm); LOG.append(('retired (Pancha Devalaya)', nm))
BOXES = aabbs()
def clear(c, r):
    return not any(x0 - r < c.x < x1 + r and y0 - r < c.y < y1 + r for x0, y0, x1, y1, _ in BOXES if not _.startswith(('PSP_Shivalaya', 'PSP_Cremation')))
Bt = Builder('PSP_Temples2', coll)
def gz(p): return H(p.x, p.y)
OCC = []   # footprints of what this pass adds outside (for the house mask)
def occ(c, r): OCC.append((c.x - r, c.y - r, c.x + r, c.y + r))
# Bachhareshwari: small three-tier pagoda just south of the main temple, outside the south wing
bq = W(0.75, -CV - DEP - 0.75)
if clear(bq, 0.35): mini_pagoda(Bt, bq, 1.25, ROT, roofm=ROOF, tiers=3, z=gz(bq)); occ(bq, 0.4)
else: LOG.append(('skip Bachhareshwari',))
# a row of white shikharas along the lane south of the complex towards Arya Ghat
for k in range(4):
    q = W(-0.6 - k * 0.75, -CV - DEP - 0.65)
    if not clear(q, 0.25): LOG.append(('skip shikhara', k)); continue
    shikhara(Bt, q, 0.85, 0.3, m=WST if k % 2 else WST2, rz=ROT, z0=gz(q), door=ROT + math.pi / 2); occ(q, 0.3)
# Pancha Devalaya at its real size (74 x 70 m): ring of rest houses round a court with five shikharas
pc = Vector((341.05, 51.3)); prz = -0.25
pu = Vector((math.cos(prz), math.sin(prz))); pv = Vector((-pu.y, pu.x))
half = 2.45
Bt.box(2 * half, 2 * half, 0.02, v3(pc, gz(pc) + 0.012), PAVE, rz=prz)
for k in range(4):
    a = prz + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); tt = Vector((-n.y, n.x))
    ga_ = (-0.35, 0.35) if k == 0 else (None, None)
    pts = [(-half - DEP, half + DEP)] if ga_[0] is None else [(-half - DEP, ga_[0]), (ga_[1], half + DEP)]
    for s0, s1 in pts:
        a2 = pc + n * half + tt * s0; b2 = pc + n * half + tt * s1
        Bring = Bt
        wing(Bring, a2, b2, -n)
shikhara(Bt, pc, 1.45, 0.62, rz=prz, z0=gz(pc))
for sx in (-1, 1):
    for sy in (-1, 1):
        q = pc + pu * (1.15 * sx) + pv * (1.15 * sy); shikhara(Bt, q, 1.0, 0.42, m=WST2, rz=prz, z0=gz(q))
occ(pc, half + DEP + 0.1)
# 108 Shivalinga: a ring of lingas round a central shrine, on the Mrigasthali slope above the stairs
sl = Vector((357.6, 52.6)); z = gz(sl)
Bt.box(1.9, 1.9, 0.05, v3(sl, z + 0.01), STONE, rz=0.4)
shikhara(Bt, sl, 0.9, 0.34, rz=0.4, z0=z)
for k in range(36):
    a = k / 36 * math.pi * 2; q = sl + Vector((math.cos(a), math.sin(a))) * 0.8
    Bt.cyl(0.035, 0.035, 0.03, v3(q, z + 0.05), STONE, seg=8); Bt.cyl(0.017, 0.017, 0.05, v3(q, z + 0.085), LINGA, seg=6)
occ(sl, 1.0)
# Guhyeshwari: wider court, dharmashala ring and the golden serpent canopy raised
gq = Vector((387.16, 65.97)); z0 = gz(gq); grz = 0.15
gu_ = Vector((math.cos(grz), math.sin(grz))); gv_ = Vector((-gu_.y, gu_.x))
gh = 1.9
Bt.box(2 * gh, 2 * gh, 0.02, v3(gq, z0 + 0.014), PAVE, rz=grz)
for k in range(4):
    a = grz + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a))); tt = Vector((-n.y, n.x))
    segs = [(-gh - DEP, -0.3), (0.3, gh + DEP)] if k == 3 else [(-gh - DEP, gh + DEP)]
    for s0, s1 in segs:
        wing(Bt, gq + n * gh + tt * s0, gq + n * gh + tt * s1, -n)
Bt.box(1.2, 1.2, 0.12, v3(gq, z0 + 0.08), STONE, rz=grz)
Bt.box(0.9, 0.9, 0.3, v3(gq, z0 + 0.29), REDW, rz=grz)
for i in range(4):   # four gilded serpents rising from the corners to hold the canopy
    a = grz + math.pi / 4 + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    for k in range(9):
        t_ = k / 8.0; r = 0.66 * (1 - t_) + 0.2 * t_; zz = z0 + 0.15 + 1.0 * math.sin(t_ * math.pi / 2)
        Bt.sphere(0.055 - 0.015 * t_, v3(gq + n * r, zz), GOLD, sub=1)
    Bt.sphere(0.07, v3(gq + n * 0.17, z0 + 1.18), GOLD, sub=1, scale=(1.3, 1.3, 0.8))
Bt.sphere(0.38, v3(gq, z0 + 1.3), GOLD, sub=2, scale=(1, 1, 0.55))
for k in range(3): Bt.cyl(0.08 - k * 0.02, 0.0 if k == 2 else 0.055 - k * 0.015, 0.18, v3(gq, z0 + 1.5 + k * 0.15), GOLD, seg=12)
gt = gq + gv_ * 0.0 - gu_ * 0.0   # gate torana on the open side (k=3 faces -v)
gg = gq - gv_ * gh
Bt.box(0.7, 0.24, 0.62, v3(gg, z0 + 0.31), WST, rz=grz)
Bt.box(0.34, 0.26, 0.46, v3(gg, z0 + 0.23), SLATED, rz=grz)
Bt.cyl(0.22, 0.22, 0.03, v3(gg - gv_ * 0.13, z0 + 0.5), GOLD, seg=20, rx=math.pi / 2, rz=grz)
hip(Bt, gg, 0.7, 0.24, 0.62, 0.82, grz, GOLD, over=0.12)
occ(gq, gh + DEP + 0.1)
# small OSM shrine footprints round the complex (outside the ring), as the first pass had them
try:
    d = json.load(open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/web_export/pashupati_osm_min.json')))
    CX = P['COMPLEX']; cx_ = sum(p.x for p in CX) / len(CX); cy_ = sum(p.y for p in CX) / len(CX)
    CG = [Vector((cx_ + (p.x - cx_) * 1.6, cy_ + (p.y - cy_) * 1.6)) for p in CX]
    for o in d:
        if o['k'] != 'w' or not o['t'].get('building') or len(o['g']) < 3: continue
        pts = [P['G'](*p) for p in o['g'][:-1]]
        c = Vector((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts)))
        if not inside(c, CG): continue
        u, v = UV(c)
        if CU0 - DEP - 0.3 < u < CU1 + 0.9 and abs(v) < CV + DEP + 0.3: continue
        if (c - PC0).length < 3.4 or not clear(c, 0.05): continue
        xs_ = [p.x for p in pts]; ys_ = [p.y for p in pts]; big = max(max(xs_) - min(xs_), max(ys_) - min(ys_))
        if big > 0.95: continue
        if big < 0.35: linga_shrine(Bt, c, 1.2, ROT, z=gz(c))
        else: mini_pagoda(Bt, c, big * 1.5, ROT, roofm=BRASS if random.random() < 0.6 else ROOF, tiers=1 + (big > 0.6), z=gz(c))
        occ(c, big / 2 + 0.1); LOG.append(('osm shrine', o.get('name'), round(c.x, 2), round(c.y, 2)))
except Exception as ex:
    LOG.append(('osm shrines failed', str(ex)))
Bt.done()
# the old small Guhyeshwari pieces and Panch Dewal in PSP_HillTemples sit inside the new ones: hide those faces
ht = bpy.data.objects.get('PSP_HillTemples')
if ht:
    ht.data = bpy.data.meshes['PSP_HillTemples_orig'].copy(); ht.data.use_fake_user = False
    bm = bmesh.new(); bm.from_mesh(ht.data); bm.verts.ensure_lookup_table()
    kill = [v for v in bm.verts if (Vector((v.co.x, v.co.y)) - gq).length < 2.35 or (Vector((v.co.x, v.co.y)) - pc).length < 1.4]
    bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(ht.data); bm.free(); LOG.append(('hilltemples trimmed', len(kill)))

# ------------------------------------------------------------------ Kailash and Mrigasthali: many more shrines
Bk = Builder('PSP_Kailash2', coll)
KAI, MRIG = P['KAILASH'], P['MRIG']
G = P['G']
pth = [Vector((350.9, 53.0))] + [G(*q) for q in [(27.709912,85.349047),(27.70981,85.349263),(27.709723,85.349367),(27.709645,85.349429),(27.709569,85.34959),(27.709483,85.349862),(27.709527,85.349943),(27.709604,85.35033),(27.709678,85.350583),(27.709771,85.350739),(27.709751,85.350909),(27.709997,85.351129),(27.710406,85.351416),(27.71053,85.351464)]]
placed = []
def ok(q, r):
    if river_d(q) < RIVER_W + 1.4: return False
    if any((q - a).length < r for a in placed): return False
    if min(P['seg_d'](q, pth[i], pth[i + 1]) for i in range(len(pth) - 1)) < 0.4: return False
    for x0, y0, x1, y1 in OCC:
        if x0 - 0.2 < q.x < x1 + 0.2 and y0 - 0.2 < q.y < y1 + 0.2: return False
    return True
n = 0; tries = 0
while n < 70 and tries < 6000:
    tries += 1
    q = Vector((random.uniform(338, 357), random.uniform(64, 85)))
    if not inside(q, KAI) or not ok(q, 0.7): continue
    z = gz(q); r = random.random(); rz = random.uniform(0, 6.28)
    if r < 0.4: chaitya(Bk, q, random.uniform(1.1, 1.6), rz, z=z)
    elif r < 0.65: linga_shrine(Bk, q, random.uniform(1.0, 1.3), rz, z=z)
    elif r < 0.85: shikhara(Bk, q, random.uniform(0.6, 0.9), random.uniform(0.24, 0.32), m=random.choice([WST, WST2, PLASTER]), rz=rz, z0=z)
    else: mini_pagoda(Bk, q, random.uniform(0.7, 0.9), rz, roofm=random.choice([BRASS, ROOF]), z=z)
    placed.append(q); occ(q, 0.3); n += 1
# along the Mrigasthali stair: chaityas and shrines on both sides
for i in range(len(pth) - 1):
    a, b = pth[i], pth[i + 1]; ln = (b - a).length; d = (b - a).normalized(); nn = Vector((-d.y, d.x))
    s = 0.3
    while s < ln:
        for sg in (-1, 1):
            if random.random() < 0.45: continue
            q = a + d * s + nn * sg * random.uniform(0.55, 0.75)
            if any((q - p).length < 0.45 for p in placed) or river_d(q) < RIVER_W + 1.3: continue
            z = gz(q)
            if random.random() < 0.6: chaitya(Bk, q, 1.2, math.atan2(d.y, d.x), z=z)
            else: linga_shrine(Bk, q, 1.1, math.atan2(d.y, d.x), z=z)
            placed.append(q); occ(q, 0.25)
        s += 0.55
Bk.done()
LOG.append(('kailash shrines', n, 'placed total', len(placed)))

# trees standing inside the new structures: drop those islands
tr = bpy.data.objects.get('PSP_Trees')
if tr:
    tr.data = bpy.data.meshes['PSP_Trees_orig'].copy(); tr.data.use_fake_user = False
    bm = bmesh.new(); bm.from_mesh(tr.data); bm.verts.ensure_lookup_table()
    seen = set(); kill = []
    for v in bm.verts:
        if v.index in seen: continue
        isl = []; stack = [v]; seen.add(v.index)
        while stack:
            x = stack.pop(); isl.append(x)
            for ed in x.link_edges:
                o = ed.other_vert(x)
                if o.index not in seen: seen.add(o.index); stack.append(o)
        c = sum((x.co for x in isl), Vector()) / len(isl)
        for x0, y0, x1, y1 in OCC:
            if x0 - 0.15 < c.x < x1 + 0.15 and y0 - 0.15 < c.y < y1 + 0.15: kill.extend(isl); break
    bmesh.ops.delete(bm, geom=list(set(kill)), context='VERTS'); bm.to_mesh(tr.data); bm.free(); LOG.append(('tree verts removed', len(set(kill))))

# masks for the house layer: the courtyard ring and everything added outside
ring_corners = [W(CU0 - DEP - 0.2, -CV - DEP - 0.2), W(CU1 + 0.2, -CV - DEP - 0.2), W(CU1 + 0.2, CV + DEP + 0.2), W(CU0 - DEP - 0.2, CV + DEP + 0.2)]
xs = [p.x for p in ring_corners]; ys = [p.y for p in ring_corners]
mask = [[round(x0, 3), round(y0, 3), round(x1, 3), round(y1, 3), 'KTM_Pashupati'] for x0, y0, x1, y1 in OCC]
mask.append([round(min(xs), 3), round(min(ys), 3), round(max(xs), 3), round(max(ys), 3), 'KTM_Pashupati'])
json.dump({'mask': mask, 'ring': [[round(p.x, 3), round(p.y, 3)] for p in ring_corners], 'gate': [round(G0.x, 3), round(G0.y, 3)],
           'courtyard': {'T': [T.x, T.y], 'U': [U.x, U.y], 'V': [V.x, V.y], 'CU0': CU0, 'CU1': CU1, 'CV': CV, 'DEP': DEP, 'NG': NG, 'SG': SG, 'WG': WG},
           'guhyeshwari': [gq.x, gq.y], 'pancha': [pc.x, pc.y], 'shivalinga108': [sl.x, sl.y], 'shrines': [[round(W(u, v).x, 3), round(W(u, v).y, 3)] for u, v in SPOTS]},
          open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/web_export/psp_grand.json'), 'w'), indent=1)
result_log = LOG
