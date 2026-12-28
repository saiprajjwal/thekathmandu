# Dharahara (Bhimsen Stambha), Sundhara: the tower rebuilt in 2021 (72 m to the bronze gajur, 22 storeys, the old
# Mughal/European shape at a larger diameter) on its stepped white plinth, and the 2015 stump of the old tower kept
# beside it as a memorial. Metres, Z up, tower axis at the origin; the stump is its own object 'OldStump' at its origin.
import bpy, bmesh, sys, math, random
sys.path.insert(0, '/home/claude/thekathmandu/pipeline/landmarks')
from lib import *
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(7)
C = {
 'white': mat('white', (.93, .92, .89, 1), .8), 'shade': mat('shade', (.80, .79, .76, 1), .85),
 'band': mat('band', (.86, .84, .80, 1), .8), 'dark': mat('dark', (.10, .11, .12, 1), .6),
 'glass': mat('glass', (.16, .22, .27, 1), .2), 'stone': mat('stone', (.62, .59, .54, 1), .95),
 'step': mat('step', (.72, .70, .66, 1), .95), 'rail': mat('rail', (.85, .84, .80, 1), .6),
 'gold': mat('gold', (.86, .62, .24, 1), .35, .9), 'brick': mat('brick', (.62, .40, .30, 1), .95),
 'plaster': mat('plaster', (.80, .76, .69, 1), .95), 'grass': mat('grass', (.30, .42, .20, 1), .95),
}
T, S = [], []          # tower parts, stump parts
def P(o, L=None): (T if L is None else L).append(o); return o

from shapes import lathe, ring_of, arch

# ---- plaza and plinth -------------------------------------------------------------------------------------------
P(cyl('plaza', C['stone'], 15.5, .3, (0, 0, .15), axis='Z', segs=40, smooth=False))
P(cyl('plaza_ring', C['step'], 16.2, .18, (0, 0, .09), axis='Z', segs=40, smooth=False))
# lower plinth: 19 m square, chamfered, with a run of arches on each face and steps up the middle
def plinth(tag, half, h, z, arches, aw, ah, chamfer):
    P(box(tag, C['white'], (2 * half, 2 * half, h), (0, 0, z), bevel=.08))
    P(box(tag + '_cap', C['band'], (2 * half + .5, 2 * half + .5, .45), (0, 0, z + h), bevel=.06))
    P(box(tag + '_foot', C['shade'], (2 * half + .3, 2 * half + .3, .4), (0, 0, z), bevel=.04))
    for f in range(4):
        rot = f * math.pi / 2; dx, dy = math.cos(rot - math.pi / 2), math.sin(rot - math.pi / 2)
        tx, ty = -dy, dx
        for k in range(arches):
            u = (k - (arches - 1) / 2) * (2 * half - 2 * chamfer) / arches
            P(arch(f'{tag}_a{f}{k}', C['dark'], aw, ah, .3, (dx * half + tx * u, dy * half + ty * u, z + .5), rot))
for i, (half, h, z) in enumerate([(9.5, 3.6, .3)]):
    plinth('plinth1', half, h, z, 5, 1.7, 2.8, 1.0)
plinth('plinth2', 6.6, 3.0, 4.35, 3, 1.5, 2.3, 1.0)
# chhatri kiosks on the lower terrace corners
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * 8.3, sy * 8.3
        for px in (-.7, .7):
            for py in (-.7, .7): P(cyl('kp', C['white'], .14, 2.0, (x + px, y + py, 4.35 + 1.0), axis='Z', segs=8))
        P(box('kroof', C['band'], (1.9, 1.9, .25), (x, y, 6.35)))
        P(lathe('kdome', C['white'], [(.85, 0), (.95, .35), (.8, .8), (.45, 1.15), (.12, 1.4), (0, 1.75)], segs=12, z0=6.6))
        P(cyl('kfin', C['gold'], .05, .5, (x, y, 8.55), axis='Z', segs=6))
# steps on the four sides
for f in range(4):
    rot = f * math.pi / 2; dx, dy = math.cos(rot - math.pi / 2), math.sin(rot - math.pi / 2)
    for k in range(8):
        d = 9.5 + 3.0 - k * .38; P(box('st', C['step'], (4.2, .42, .45 * (k + 1)), (dx * d, dy * d, .3), rot=rot))
# ---- the shaft ---------------------------------------------------------------------------------------------------
Z0, Z1, R0, R1 = 7.8, 54.0, 4.9, 3.75
rad = lambda z: R0 + (R1 - R0) * (z - Z0) / (Z1 - Z0)
P(lathe('shaft', C['white'], [(R0 + .35, Z0 - .45), (R0 + .35, Z0 + .3), (R0, Z0 + .5), (R1, Z1)], segs=32))
# storey bands
z = Z0 + 4.2
while z < Z1 - 1:
    r = rad(z); P(lathe('band', C['band'], [(r + .02, z), (r + .16, z + .08), (r + .16, z + .3), (r + .02, z + .38)], segs=32, smooth=False)); z += 4.15
# windows: small arched lights in staggered columns (the stair turns inside), plus a tall door on the plinth
z = Z0 + 1.6; row = 0
while z < Z1 - 2.5:
    r = rad(z + .7); n = 8
    ring_of(n, r - .05, z, lambda i, a, x, y, zz: P(arch('w', C['glass'], .55, 1.4, .25, (x, y, zz), a + math.pi / 2)), phase=(row % 2) * math.pi / n)
    z += 2.07; row += 1
ring_of(4, R0 + .02, Z0 + .1, lambda i, a, x, y, zz: P(arch('door', C['dark'], 1.5, 2.9, .5, (x, y, zz), a + math.pi / 2)), phase=math.pi / 4)
# ---- gallery (viewing balcony) -----------------------------------------------------------------------------------
G = Z1
P(lathe('gal_floor', C['band'], [(R1, G - .9), (R1 + .4, G - .9), (R1 + 2.0, G - .15), (R1 + 2.1, G - .15), (R1 + 2.1, G + .25), (0, G + .25)], segs=32, smooth=False))
ring_of(24, R1 + .5, G - .9, lambda i, a, x, y, zz: P(box('corbel', C['shade'], (.25, 1.3, .7), (x, y, zz), rot=a + math.pi / 2, taper_top=(1, 1.4))))
ring_of(40, R1 + 1.95, G + .25, lambda i, a, x, y, zz: P(cyl('rp', C['rail'], .05, 1.05, (x, y, zz + .52), axis='Z', segs=5, smooth=False)))
P(lathe('rail_top', C['rail'], [(R1 + 1.88, G + 1.08), (R1 + 2.03, G + 1.08), (R1 + 2.03, G + 1.18), (R1 + 1.88, G + 1.18)], segs=32, smooth=False))
P(lathe('rail_mid', C['rail'], [(R1 + 1.93, G + .62), (R1 + 1.98, G + .62), (R1 + 1.98, G + .67), (R1 + 1.93, G + .67)], segs=32, smooth=False))
# ---- lantern drum, cornice, dome, gajur --------------------------------------------------------------------------
D0, D1 = G + .25, G + 6.4
P(lathe('drum', C['white'], [(3.35, D0), (3.05, D1)], segs=32))
ring_of(12, 3.2, D0 + .9, lambda i, a, x, y, zz: P(arch('da', C['dark'], .9, 3.0, .3, (x, y, zz), a + math.pi / 2)))
ring_of(12, 3.28, D0, lambda i, a, x, y, zz: P(cyl('dp', C['band'], .17, 6.15, (x, y, zz + 3.07), axis='Z', segs=8)), phase=math.pi / 12)
P(lathe('cornice', C['band'], [(3.05, D1), (3.6, D1 + .25), (3.6, D1 + .55), (3.2, D1 + .75), (3.15, D1 + .9)], segs=32, smooth=False))
Dz = D1 + .9
P(lathe('dome', C['white'], [(3.15, 0), (3.45, .7), (3.5, 1.4), (3.25, 2.4), (2.7, 3.3), (1.9, 4.1), (1.1, 4.8), (.55, 5.4), (.38, 5.9), (0, 6.0)], segs=32, z0=Dz))
P(lathe('lotus', C['band'], [(1.4, 4.45), (1.7, 4.55), (1.2, 4.95), (.6, 5.35)], segs=24, smooth=False, z0=Dz))
gz = Dz + 5.9
P(lathe('gajur', C['gold'], [(.42, 0), (.55, .25), (.4, .5), (.25, .62), (.48, .95), (.5, 1.25), (.3, 1.5), (.18, 1.65), (.36, 2.0), (.36, 2.25), (.16, 2.5), (.1, 3.2), (.22, 3.45), (.12, 3.75), (.05, 4.6), (0, 4.9)], segs=16, z0=gz))
print('tower top', gz + 4.9)
# ---- the old stump (2015): ~10 m of the old shaft on its square plinth, ragged top, brick showing ----------------
def stump():
    L = S
    P(box('os_plinth', C['plaster'], (8.6, 8.6, 1.8), (0, 0, 0), bevel=.05), L)
    P(box('os_cap', C['shade'], (9.0, 9.0, .3), (0, 0, 1.8)), L)
    for f in range(4):
        rot = f * math.pi / 2; dx, dy = math.cos(rot - math.pi / 2), math.sin(rot - math.pi / 2)
        P(arch('os_door', C['dark'], 1.2, 1.5, .3, (dx * 4.3, dy * 4.3, .05), rot), L)
    bm = bmesh.new(); segs = 20; prof = [(3.0, 2.1), (2.85, 6.0)]
    rings = []
    for r, z in prof: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    top = []
    for i in range(segs):
        a = 2 * math.pi * i / segs; h = 8.2 + 2.6 * max(0, math.sin(a * 1.0 + .6)) + random.uniform(-.9, .6)
        top.append(bm.verts.new((2.75 * math.cos(a), 2.75 * math.sin(a), h)))
    rings.append(top); tops = [v.co.z for v in top]
    inner = [bm.verts.new((2.1 * math.cos(2 * math.pi * i / segs), 2.1 * math.sin(2 * math.pi * i / segs), top[i].co.z - .25)) for i in range(segs)]
    rings.append(inner)
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs; bm.faces.new((a[i], a[j], b[j], b[i]))
    floor = [bm.verts.new((v.co.x, v.co.y, 7.6)) for v in inner]
    for i in range(segs):
        j = (i + 1) % segs; bm.faces.new((inner[i], inner[j], floor[j], floor[i]))
    bm.faces.new(floor); bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(bm, 'os_shaft', C['plaster']); L.append(o)
    # exposed brick at the broken edge, and rubble at the foot
    for i in range(segs):
        a = 2 * math.pi * i / segs
        if random.random() < .6:
            P(box('os_brick', C['brick'], (.5, 1.2, random.uniform(.6, 1.6)), (2.78 * math.cos(a), 2.78 * math.sin(a), tops[i] - 1.4), rot=a), L)
    for k in range(4):
        a = random.uniform(0, 6.28); P(arch('os_w', C['dark'], .5, 1.1, .25, (2.95 * math.cos(a), 2.95 * math.sin(a), 3.2 + k * 1.1), a + math.pi / 2), L)
stump()
for f in range(4):
    rot = f * math.pi / 2; dx, dy = math.cos(rot - math.pi / 2), math.sin(rot - math.pi / 2)
    P(box('os_fence', C['rail'], (10.6, .08, .9), (dx * 5.3, dy * 5.3, 0), rot=rot), S)
    P(box('os_lawn', C['grass'], (10.4, .6, .06), (dx * 5.7, dy * 5.7, 0), rot=rot), S)
tower = join(T, 'Dharahara'); old = join(S, 'OldStump')
print('tris', sum(len(p.vertices) - 2 for p in tower.data.polygons), sum(len(p.vertices) - 2 for p in old.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/dharahara.blend')
