# Pashupatinath inner complex: main temple, doors, Nandi, shrines from OSM footprints, priests' houses, lingas.
# Run order: psp_lib -> psp_cut -> psp_ground -> psp_complex -> psp_river -> psp_hill -> psp_front.
# Needs bpy.app.driver_namespace['psp_blds'] (OSM footprints near the complex, see psp_osm_footprints below).
import bpy, bmesh, math, random, json, os
from mathutils import Vector
P = bpy.app.driver_namespace['psp']; L = bpy.app.driver_namespace['ktm_lib']
random.seed(11)
T, ROT, U, V = P['TEMPLE'], P['TEMPLE_ROT'], P['U'], P['V']
COMPLEX, Builder, mat, M, v3, inside, G = P['COMPLEX'], P['Builder'], P['mat'], P['M'], P['v3'], P['inside'], P['G']
coll = P['zone']('KTM_Pashupati'); L['C2'] = 'KTM_Pashupati'

# remove only what this script makes
dead = set()
for o in list(coll.objects):
    if o.name.startswith(('PSP_Main', 'PSP_Nandi', 'PSP_Shrines', 'PSP_Lingas', 'PSP_House')):
        dead.update(k.name for k in [o] + list(o.children_recursive))
for nm in dead:
    ob = bpy.data.objects.get(nm)
    if ob: bpy.data.objects.remove(ob)

def psp_osm_footprints():
    d = json.load(open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/web_export/pashupati_osm_min.json')))
    cx = sum(p.x for p in COMPLEX) / len(COMPLEX); cy = sum(p.y for p in COMPLEX) / len(COMPLEX)
    CG = [Vector((cx + (p.x - cx) * 1.6, cy + (p.y - cy) * 1.6)) for p in COMPLEX]
    out = []
    for o in d:
        if o['k'] != 'w' or not o['t'].get('building') or len(o['g']) < 3: continue
        pts = [G(*p) for p in o['g'][:-1]]
        c = Vector((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts)))
        if not inside(c, CG): continue
        best = max(range(len(pts)), key=lambda i: (pts[(i + 1) % len(pts)] - pts[i]).length)
        e = pts[(best + 1) % len(pts)] - pts[best]; ang = math.atan2(e.y, e.x)
        ux = Vector((math.cos(ang), math.sin(ang))); uy = Vector((-ux.y, ux.x))
        xs = [(p - c).dot(ux) for p in pts]; ys = [(p - c).dot(uy) for p in pts]
        cc = c + ux * ((max(xs) + min(xs)) / 2) + uy * ((max(ys) + min(ys)) / 2)
        out.append([o['name'], o['t'].get('building'), cc.x, cc.y, max(xs) - min(xs), max(ys) - min(ys), ang])
    return out
blds = bpy.app.driver_namespace.get('psp_blds') or psp_osm_footprints()

GOLD = M('Gold'); SILVER = mat('PSP_Silver', (0.82, 0.83, 0.86), rough=0.25, metal=1.0)
BRASS = mat('PSP_Brass', (0.72, 0.52, 0.2), rough=0.35, metal=0.9)
STONE = M('Knit_StoneGrey'); PLASTER = M('Knit_Plaster'); DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood')
ROOF = M('Knit_TempleRoof'); BRICK = M('Knit_NewarBrick'); SIND = M('Knit_Sindoor')
LINGA = mat('PSP_LingaStone', (0.12, 0.12, 0.13), rough=0.4)

# ---------------- main temple
e = L['pagoda']('PSP_Main', (T.x, T.y, 0.0), ROT, 3, 0.06, 1.72, 0.1, [(0.5, 0.48, 0.92, 0.3, 0.5), (0.36, 0.28, 0.66, 0.3, 0.12)], wallm=REDW)
L['gild'](e)
for o in e.children_recursive:
    if '_St' in o.name and o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(GOLD)
B = Builder('PSP_MainDoors', coll); z0 = 0.18
for k in range(4):
    a = ROT + k * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    B.box(0.32, 0.04, 0.4, v3(T + n * 0.505, z0 + 0.2), GOLD, rz=a + math.pi / 2)
    B.box(0.24, 0.03, 0.34, v3(T + n * 0.525, z0 + 0.18), SILVER, rz=a + math.pi / 2)
    B.cyl(0.13, 0.13, 0.025, v3(T + n * 0.53, z0 + 0.42), GOLD, seg=16, rz=a, ry=math.pi / 2)
    for s in (-1, 1):
        B.cyl(0.015, 0.03, 0.12, v3(T + n * 0.6 + Vector((-n.y, n.x)) * 0.2 * s, z0 + 0.06), BRASS, seg=8)
B.box(0.05, 0.005, 0.9, v3(T - U * 0.62, 1.15), GOLD, rz=ROT + math.pi / 2)
B.done()
# ---------------- Nandi
B = Builder('PSP_Nandi', coll); n0 = T - U * 1.35; f = U
B.box(0.42, 0.3, 0.08, v3(n0, 0.04), STONE, rz=ROT)
B.box(0.36, 0.24, 0.05, v3(n0, 0.105), M('Knit_SteleStone'), rz=ROT)
c = v3(n0, 0.2)
B.sphere(0.1, c, GOLD, scale=(1.55, 0.78, 0.72), rz=ROT)
B.sphere(0.055, c + Vector((f.x * 0.06, f.y * 0.06, 0.07)), GOLD, scale=(1.1, 0.9, 0.9), rz=ROT)
B.sphere(0.05, c + Vector((f.x * 0.17, f.y * 0.17, 0.08)), GOLD, scale=(1.3, 0.85, 0.9), rz=ROT)
B.cyl(0.04, 0.03, 0.06, c + Vector((f.x * 0.21, f.y * 0.21, 0.04)), GOLD, seg=10, rz=ROT, ry=math.pi / 2)
for s in (-1, 1):
    side = Vector((-f.y, f.x)) * s
    B.cyl(0.008, 0.002, 0.07, c + Vector((f.x * 0.15 + side.x * 0.035, f.y * 0.15 + side.y * 0.035, 0.14)), GOLD, seg=6, rx=0.5 * s)
    B.box(0.12, 0.04, 0.04, c + Vector((side.x * 0.06 + f.x * 0.03, side.y * 0.06 + f.y * 0.03, -0.06)), GOLD, rz=ROT)
B.box(0.2, 0.012, 0.012, c + Vector((f.x * 0.1, f.y * 0.1, 0.02)), SIND, rz=ROT)
B.done(smooth_shade=True)

# ---------------- shrines and houses from OSM footprints
def mini_pagoda(B, c, s, rz, roofm=BRASS, tiers=1):
    B.box(0.5 * s, 0.5 * s, 0.06 * s, v3(c, 0.03 * s), STONE, rz=rz)
    B.box(0.36 * s, 0.36 * s, 0.3 * s, v3(c, 0.21 * s), BRICK, rz=rz)
    B.box(0.14 * s, 0.02, 0.2 * s, v3(c, 0.16 * s), DARKW, rz=rz)
    z = 0.36 * s
    for k in range(tiers):
        hb = (0.36 - k * 0.1) * s
        B.pyramid(hb, hb * 0.35, z, z + 0.14 * s, v3(c, 0), roofm, rz=rz)
        if k < tiers - 1: B.box(hb * 0.9, hb * 0.9, 0.1 * s, v3(c, z + 0.17 * s), BRICK, rz=rz)
        z += 0.2 * s
    B.cyl(0.03 * s, 0.0, 0.12 * s, v3(c, z), GOLD, seg=8)
def linga_shrine(B, c, s, rz):
    B.box(0.26 * s, 0.26 * s, 0.05 * s, v3(c, 0.025 * s), STONE, rz=rz)
    B.box(0.18 * s, 0.18 * s, 0.03, v3(c, 0.06 * s), M('Knit_SteleStone'), rz=rz)
    B.cyl(0.03 * s, 0.03 * s, 0.07 * s, v3(c, 0.11 * s), LINGA, seg=10)
    B.sphere(0.03 * s, v3(c, 0.145 * s), LINGA, sub=1)
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        q = c + Vector((math.cos(rz) * sx * 0.11 - math.sin(rz) * sy * 0.11, math.sin(rz) * sx * 0.11 + math.cos(rz) * sy * 0.11)) * s
        B.box(0.02, 0.02, 0.22 * s, v3(q, 0.16 * s), DARKW)
    B.pyramid(0.17 * s, 0.03 * s, 0.27 * s, 0.36 * s, v3(c, 0), BRASS, rz=rz)
Bs = Builder('PSP_Shrines', coll); houses = 0
SKIP = [Vector((351.67, 59.29)), Vector((352.39, 61.39))]   # riverside building (psp_front)
for nm, kind, x, y, w, h, ang in blds:
    c = Vector((x, y))
    if kind in ('temple', 'gatehouse') or any((c - s).length < 1.0 for s in SKIP): continue
    big, small = max(w, h), min(w, h)
    if nm == 'Bhairav Mandir': mini_pagoda(Bs, c, 1.6, ang, tiers=2); continue
    if nm == 'Mukti Mandal':
        Bs.box(w, h, 0.1, v3(c, 0.05), STONE, rz=ang)
        for sx in (-1, 1):
            for sy in (-1, 1):
                q = c + Vector((math.cos(ang) * sx * (w / 2 - 0.05) - math.sin(ang) * sy * (h / 2 - 0.05), math.sin(ang) * sx * (w / 2 - 0.05) + math.cos(ang) * sy * (h / 2 - 0.05)))
                Bs.box(0.05, 0.05, 0.3, v3(q, 0.25), DARKW)
        Bs.pyramid(max(w, h) / 2 + 0.08, 0.06, 0.4, 0.62, v3(c, 0), ROOF, rz=ang)
        continue
    if big < 0.35: linga_shrine(Bs, c, 1.0, ang); continue
    if big < 0.95 and big / small < 1.5:
        mini_pagoda(Bs, c, big * 1.4, ang, roofm=BRASS if random.random() < 0.6 else ROOF, tiers=1 + (big > 0.7)); continue
    to_t = (T - c).normalized(); front = Vector((math.sin(ang), -math.cos(ang)))
    rz = ang if front.dot(to_t) > 0 else ang + math.pi
    floors = 2 if big < 1.5 else 3
    L['newar_house'](f'PSP_House{houses}', (x, y, 0), rz, w, 0.32 + floors * 0.2, floors, BRICK, dpt=max(0.4, min(h, 0.9)), fringe=True)
    houses += 1
for off, s, tiers, roofm in ((U * 1.15 + V * 0.55, 0.9, 2, BRASS), (-V * 1.25 + U * 0.3, 0.75, 1, ROOF), (V * 1.25 + U * 0.25, 0.75, 1, BRASS), (-U * 0.95 + V * 1.15, 0.6, 1, BRASS)):
    mini_pagoda(Bs, T + off, s, ROT, roofm=roofm, tiers=tiers)   # Vasuki, Unmatta Bhairav, Kirtimukh, Surya Narayan
bk = T - U * 0.85 - V * 1.25   # Budhanilkantha tank
Bs.box(0.5, 0.3, 0.05, v3(bk, 0.025), STONE, rz=ROT); Bs.box(0.42, 0.22, 0.01, v3(bk, 0.052), M('Knit_RiverWater'), rz=ROT)
Bs.sphere(0.06, v3(bk, 0.07), M('Knit_VishnuStone'), scale=(2.6, 0.7, 0.45), rz=ROT)
bp = T - U * 1.05 + V * 0.62   # bell
for s in (-1, 1): Bs.box(0.04, 0.04, 0.34, v3(bp + U * 0.12 * s, 0.17), DARKW)
Bs.box(0.32, 0.05, 0.04, v3(bp, 0.34), DARKW, rz=ROT); Bs.cyl(0.055, 0.03, 0.1, v3(bp, 0.26), BRASS, seg=12)
tp = T - U * 0.95 - V * 0.55   # trishul + damaru
Bs.box(0.12, 0.12, 0.06, v3(tp, 0.03), STONE); Bs.cyl(0.012, 0.012, 0.6, v3(tp, 0.36), GOLD, seg=8)
for s in (-1, 0, 1): Bs.cyl(0.008, 0.0, 0.1 if s else 0.13, v3(tp + V * 0.05 * s, 0.7 + (0.015 if not s else 0)), GOLD, seg=6)
Bs.box(0.12, 0.012, 0.012, v3(tp, 0.66), GOLD, rz=ROT + math.pi / 2); Bs.cyl(0.025, 0.025, 0.05, v3(tp, 0.58), GOLD, seg=10, rx=math.pi / 2, rz=ROT)
hp = Vector((346.42, 60.87)) + U * 0.55 + V * 0.4   # Hanuman by the gate
Bs.box(0.1, 0.1, 0.1, v3(hp, 0.05), STONE); Bs.cyl(0.03, 0.035, 0.12, v3(hp, 0.16), SIND, seg=8); Bs.sphere(0.025, v3(hp, 0.245), SIND, sub=1)
Bs.cyl(0.004, 0.004, 0.3, v3(hp, 0.25), DARKW, seg=4); Bs.cyl(0.1, 0.0, 0.05, v3(hp, 0.42), M('Knit_Tarp0.850.15'), seg=12)
Bs.done()
# ---------------- lingas along the courtyard walls
Bl = Builder('PSP_Lingas', coll); n = len(COMPLEX)
for i in range(n):
    a, b = COMPLEX[i], COMPLEX[(i + 1) % n]
    Ln = (b - a).length; dv = (b - a).normalized(); nrm = Vector((-dv.y, dv.x))
    if not inside((a + b) / 2 + nrm * 0.25, COMPLEX): nrm = -nrm
    for j in range(int(Ln / 0.28)):
        c = a + dv * ((j + 0.5) * Ln / int(Ln / 0.28)) + nrm * 0.18
        if (c - Vector((346.42, 60.87))).length < 0.6 or not inside(c, COMPLEX): continue
        Bl.cyl(0.05, 0.05, 0.03, v3(c, 0.027), STONE, seg=10); Bl.cyl(0.022, 0.022, 0.05, v3(c, 0.065), LINGA, seg=8)
        Bl.sphere(0.022, v3(c, 0.09), LINGA, sub=1); Bl.box(0.04, 0.012, 0.004, v3(c, 0.075), SIND, rz=math.atan2(dv.y, dv.x))
Bl.done(smooth_shade=True)
