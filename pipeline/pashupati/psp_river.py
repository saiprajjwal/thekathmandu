
import bpy, bmesh, math, random
from mathutils import Vector
P = bpy.app.driver_namespace['psp']
random.seed(5)
RIVER, RIVER_W, BANK, water_z, Builder, M, mat, v3 = P['RIVER'], P['RIVER_W'], P['BANK'], P['water_z'], P['Builder'], P['M'], P['mat'], P['v3']
coll = P['zone']('KTM_Pashupati')
STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); GOLD = M('Gold'); DARKW = M('Knit_DarkWood'); ROOF = M('Knit_TempleRoof'); PLASTER = M('Knit_Plaster'); BRICK = M('Knit_NewarBrick'); LINGA = M('PSP_LingaStone')
WOOD = mat('PSP_PyreWood', (0.35, 0.22, 0.12), rough=0.95); ASH = mat('PSP_Ash', (0.32, 0.31, 0.3), rough=1.0)
R = list(reversed(RIVER)); cum = [0.0]
for i in range(1, len(R)): cum.append(cum[-1] + (R[i] - R[i - 1]).length)
def at(s):
    for i in range(1, len(R)):
        if cum[i] >= s:
            t = (s - cum[i - 1]) / max(cum[i] - cum[i - 1], 1e-9); return R[i - 1].lerp(R[i], t), (R[i] - R[i - 1]).normalized()
    return R[-1], (R[-1] - R[-2]).normalized()
def s_of_y(y):
    for i in range(1, len(R)):
        if R[i].y >= y:
            t = (y - R[i - 1].y) / max(R[i].y - R[i - 1].y, 1e-9); return cum[i - 1] + t * (cum[i] - cum[i - 1])
    return cum[-1]
P['river_at'] = at; P['river_s_of_y'] = s_of_y
def west(d): return Vector((-d.y, d.x))
PLAT = 0.32     # flat stone platform at the water's edge (cremation level)
Bg = Builder('PSP_Ghats', coll)
def ghat(s0, s1, side, step=0.3, nst=11):
    s = s0
    while s < s1:
        p, d = at(s); n = west(d) * side; ang = math.atan2(d.y, d.x)
        wz = water_z(p); lv = wz + 0.1
        q = p + n * (RIVER_W - 0.04 + PLAT / 2)
        Bg.box(step + 0.02, PLAT, lv - (wz - 0.12), v3(q, (lv + wz - 0.12) / 2), STONE, rz=ang)
        run = BANK - PLAT + 0.06
        for k in range(nst):
            off = RIVER_W - 0.04 + PLAT + k * (run / nst)
            top = lv + (0.0 - lv) * (k + 1) / nst
            q = p + n * (off + run / nst / 2)
            Bg.box(step + 0.02, run / nst + 0.004, top - (wz - 0.1), v3(q, (top + wz - 0.1) / 2), WST2 if k % 2 else STONE, rz=ang)
        s += step
GH = {'west': (s_of_y(44.0), s_of_y(58.8)), 'east': (s_of_y(51.8), s_of_y(61.0))}
ghat(*GH['west'], 1); ghat(*GH['east'], -1)
s = GH['east'][0]
while s < GH['east'][1]:   # paved terrace in front of the Shivalayas
    p, d = at(s); n = -west(d); ang = math.atan2(d.y, d.x)
    Bg.box(0.32, 0.8, 0.02, v3(p + n * (RIVER_W + BANK + 0.4), 0.01), WST2, rz=ang)
    s += 0.3
Bg.done()
Bc = Builder('PSP_Cremation', coll); pyres = []
for y in (45.2, 46.2, 47.2, 48.2, 49.2, 50.2, 51.2, 52.1, 56.0, 57.0, 58.0):
    p, d = at(s_of_y(y)); n = west(d); ang = math.atan2(d.y, d.x)
    wz = water_z(p); lv = wz + 0.1; q = p + n * (RIVER_W + 0.12)
    Bc.box(0.26, 0.26, 0.04, v3(q, lv + 0.02), STONE, rz=ang)
    Bc.box(0.22, 0.22, 0.008, v3(q, lv + 0.044), ASH, rz=ang)
    if random.random() < 0.7:
        for k in range(4):
            for j in (-1, 0, 1):
                a2 = ang + (math.pi / 2 if k % 2 else 0)
                o = Vector((math.cos(a2 + math.pi / 2), math.sin(a2 + math.pi / 2))) * 0.045 * j
                Bc.box(0.18, 0.022, 0.02, v3(q + o, lv + 0.06 + k * 0.02), WOOD, rz=a2)
    pyres.append([round(q.x, 3), round(q.y, 3), round(lv + 0.05, 3)])
for y in (46.0, 48.6, 51.2):
    p, d = at(s_of_y(y)); n = west(d); ang = math.atan2(d.y, d.x); q = p + n * (RIVER_W + BANK + 0.4)
    Bc.box(0.7, 0.36, 0.06, v3(q, 0.03), STONE, rz=ang)
    for sx in (-1, 1):
        for sy in (-1, 1):
            Bc.box(0.04, 0.04, 0.26, v3(q + d * 0.3 * sx + n * 0.14 * sy, 0.19), DARKW)
    Bc.pyramid(0.42, 0.06, 0.32, 0.46, v3(q, 0), ROOF, rz=ang)
Bc.done()
P['pyres'] = pyres
Bb = Builder('PSP_Bridges', coll)
def bridge(a, b, w=0.26, z=0.06, ext=0.95):
    a, b = Vector(a), Vector(b); dv = (b - a); Ln = dv.length; dv.normalize(); ang = math.atan2(dv.y, dv.x)
    a2, b2 = a - dv * ext, b + dv * ext; c = (a2 + b2) / 2; Ln2 = Ln + 2 * ext
    Bb.box(Ln2, w, 0.06, v3(c, z), WST2, rz=ang)
    for s_ in (-0.35, 0.35):   # two piers standing in the river
        Bb.box(0.14, w * 0.9, 0.8, v3(c + dv * (Ln2 * s_ * 0.5), z - 0.43), STONE, rz=ang)
    nn = Vector((-dv.y, dv.x))
    for sd in (-1, 1):
        Bb.box(Ln2, 0.025, 0.08, v3(c + nn * (w / 2 - 0.012) * sd, z + 0.07), WST, rz=ang)
        for k in range(int(Ln2 / 0.3) + 1):
            Bb.box(0.035, 0.035, 0.11, v3(a2 + dv * (k * 0.3) + nn * (w / 2 - 0.012) * sd, z + 0.075), WST)
bridge((348.96, 53.82), (350.76, 53.03))
bridge((350.13, 55.55), (351.54, 54.6))
bridge((358.2, 81.6), (359.3, 84.0), w=0.5, z=0.05, ext=1.0)
Bb.done()
Bs = Builder('PSP_Shivalaya', coll); shiv = []
s0, s1 = s_of_y(53.0), s_of_y(60.4)
for k in range(15):
    s = s0 + (s1 - s0) * k / 14; p, d = at(s); n = -west(d); ang = math.atan2(d.y, d.x)
    q = p + n * (RIVER_W + BANK + 0.42)
    Bs.box(0.34, 0.34, 0.06, v3(q, 0.03), STONE, rz=ang)
    Bs.box(0.26, 0.26, 0.24, v3(q, 0.18), WST, rz=ang)
    Bs.box(0.09, 0.01, 0.15, v3(q - n * 0.131, 0.135), DARKW, rz=ang)
    z = 0.3
    for t_, (hb, hh) in enumerate([(0.15, 0.05), (0.13, 0.07), (0.105, 0.07), (0.08, 0.07), (0.055, 0.06)]):
        Bs.pyramid(hb, hb * 0.78, z, z + hh, v3(q, 0), WST if t_ % 2 == 0 else WST2, rz=ang); z += hh
    Bs.sphere(0.03, v3(q, z + 0.01), WST, sub=1, scale=(1, 1, 0.8))
    Bs.cyl(0.012, 0.0, 0.09, v3(q, z + 0.07), GOLD, seg=6)
    Bs.cyl(0.022, 0.022, 0.04, v3(q, 0.08), LINGA, seg=8)
    shiv.append([round(q.x, 3), round(q.y, 3)])
Bs.done()
P['shivalaya'] = shiv; P['ghats'] = GH
