
import bpy, bmesh, math, random
from mathutils import Vector
P = bpy.app.driver_namespace['psp']; L = bpy.app.driver_namespace['ktm_lib']
random.seed(21)
H, G, Builder, M, mat, v3, inside, MRIG, KAILASH, river_d, RIVER_W = P['H'], P['G'], P['Builder'], P['M'], P['mat'], P['v3'], P['inside'], P['MRIG'], P['KAILASH'], P['river_d'], P['RIVER_W']
coll = P['zone']('KTM_Pashupati'); L['C2'] = 'KTM_Pashupati'
for o in list(coll.objects):
    if o.name.startswith(('PSP_Hill', 'PSP_Bishwarup', 'PSP_Trees', 'PSP_Steps')) or (o.parent and o.parent.name.startswith('PSP_Bishwarup')): bpy.data.objects.remove(o)
STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); GOLD = M('Gold'); DARKW = M('Knit_DarkWood'); ROOF = M('Knit_TempleRoof'); PLASTER = M('Knit_Plaster'); BRICK = M('Knit_NewarBrick'); LINGA = M('PSP_LingaStone'); SIND = M('Knit_Sindoor'); BRASS = M('PSP_Brass')
def gz(p): return H(p.x, p.y)
# ---------------- stone stairway from the bridges up through Mrigasthali to Shiva temple and Gorakhnath
path = [(350.9, 53.0)] + [tuple(G(*q)) for q in [(27.709912,85.349047),(27.70981,85.349263),(27.709723,85.349367),(27.709645,85.349429),(27.709569,85.34959),(27.709483,85.349862),(27.709527,85.349943),(27.709604,85.35033),(27.709678,85.350583),(27.709771,85.350739),(27.709751,85.350909),(27.709997,85.351129),(27.710406,85.351416),(27.71053,85.351464)]]
path = [Vector(p) for p in path]
Bst = Builder('PSP_Steps', coll)
for i in range(len(path) - 1):
    a, b = path[i], path[i + 1]; Ln = (b - a).length; dv = (b - a).normalized(); ang = math.atan2(dv.y, dv.x)
    k = max(1, int(Ln / 0.12))
    for j in range(k):
        q = a + dv * ((j + 0.5) * Ln / k); z = gz(q)
        Bst.box(Ln / k + 0.01, 0.36, 0.08, v3(q, z - 0.02), STONE if j % 2 else WST2, rz=ang)
        if j % 5 == 0:
            for s in (-1, 1): Bst.box(0.05, 0.05, 0.06, v3(q + Vector((-dv.y, dv.x)) * 0.2 * s, z + 0.02), STONE)
Bst.done()
P['hill_path'] = [[round(p.x, 3), round(p.y, 3), round(gz(p), 3)] for p in path]
Bh = Builder('PSP_HillTemples', coll)
def shikhara(c, h, base, m=WST, gold=True, rz=0.0):
    z0 = gz(c)
    Bh.box(base * 1.5, base * 1.5, 0.08, v3(c, z0 + 0.04), STONE, rz=rz)
    Bh.box(base, base, h * 0.35, v3(c, z0 + 0.08 + h * 0.175), m, rz=rz)
    Bh.box(base * 0.35, 0.01, h * 0.22, v3(c + Vector((math.cos(rz - math.pi / 2), math.sin(rz - math.pi / 2))) * base * 0.505, z0 + 0.08 + h * 0.12), DARKW, rz=rz)
    z = z0 + 0.08 + h * 0.35
    for k in range(5):  # curvilinear tower made of shrinking tiers
        hb = base * 0.5 * (1.0 - k * 0.16); Bh.pyramid(hb, hb * 0.86, z, z + h * 0.11, v3(c, 0), m, rz=rz); z += h * 0.11
    Bh.sphere(base * 0.2, v3(c, z + base * 0.08), m, sub=1, scale=(1, 1, 0.5))
    if gold: Bh.cyl(base * 0.06, 0.0, h * 0.15, v3(c, z + h * 0.1), GOLD, seg=8)
    return z
# Gorakhnath on the hilltop with a great trident
g = Vector((372.09, 59.67)); top = shikhara(g, 0.95, 0.42, rz=0.4)
tr = g + Vector((0.55, -0.35)); zt = gz(tr)
Bh.box(0.12, 0.12, 0.08, v3(tr, zt + 0.04), STONE)
Bh.cyl(0.015, 0.015, 0.8, v3(tr, zt + 0.48), M('Knit_StoneGrey'), seg=8)
for s in (-1, 0, 1): Bh.cyl(0.01, 0.0, 0.14, v3(tr + Vector((0.07 * s, 0)), zt + 0.94), M('Knit_StoneGrey'), seg=6)
Bh.box(0.16, 0.015, 0.015, v3(tr, zt + 0.86), M('Knit_StoneGrey'))
for k in range(4):  # little linga shrines in Gorakhnath's yard
    q = g + Vector((math.cos(k * 1.57 + 0.4), math.sin(k * 1.57 + 0.4))) * 0.75; zq = gz(q)
    Bh.box(0.16, 0.16, 0.05, v3(q, zq + 0.025), STONE); Bh.cyl(0.02, 0.02, 0.05, v3(q, zq + 0.075), LINGA, seg=8)
shikhara(Vector((367.04, 55.03)), 0.6, 0.3, rz=0.5)                      # Shiva temple on the slope
shikhara(Vector((358.67, 78.4)), 0.45, 0.26, m=PLASTER, rz=0.2)          # Kirateshwar Mahadev
shikhara(Vector((346.7, 52.57)), 0.4, 0.24, m=WST2, rz=-0.6)             # Bhasmeshwar
# Panch Dewal: five white shikharas in a walled court
pc = Vector((341.07, 51.13)); rz = -0.25
Bh.box(1.9, 1.9, 0.02, v3(pc, 0.012), M('Knit_DurbarPave'), rz=rz)
for i in range(4):
    a = rz + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    Bh.box(1.9, 0.08, 0.22, v3(pc + n * 0.95, 0.11), PLASTER, rz=a + math.pi / 2)
shikhara(pc, 0.7, 0.34, rz=rz)
for sx in (-1, 1):
    for sy in (-1, 1):
        q = pc + Vector((math.cos(rz) * sx * 0.6 - math.sin(rz) * sy * 0.6, math.sin(rz) * sx * 0.6 + math.cos(rz) * sy * 0.6))
        shikhara(q, 0.45, 0.22, rz=rz)
# caves of Naropa and Tilopa (mouths in a rock face)
for c in (Vector((355.51, 64.53)), Vector((355.92, 64.81))):
    Bh.box(0.4, 0.3, 0.3, v3(c, 0.15), M('Knit_StoneGrey'), rz=0.6)
    Bh.box(0.14, 0.02, 0.16, v3(c + Vector((-0.09, 0.12)), 0.1), M('Knit_SlateDoor'), rz=0.6)
# Guhyeshwari: walled court with the golden canopy held by four gilded serpents
gq = Vector((387.16, 65.97)); z0 = gz(gq); grz = 0.15
Bh.box(2.6, 2.6, 0.02, v3(gq, z0 + 0.012), M('Knit_DurbarPave'), rz=grz)
for i in range(4):
    a = grz + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    Bh.box(2.6, 0.5, 0.42, v3(gq + n * 1.3, z0 + 0.21), BRICK, rz=a + math.pi / 2)
    Bh.box(2.8, 0.7, 0.05, v3(gq + n * 1.3, z0 + 0.46), ROOF, rz=a + math.pi / 2)
Bh.box(0.9, 0.9, 0.08, v3(gq, z0 + 0.06), STONE, rz=grz)
Bh.cyl(0.18, 0.14, 0.06, v3(gq, z0 + 0.13), GOLD, seg=16)
for i in range(4):   # serpents rising from the corners to the canopy
    a = grz + math.pi / 4 + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    for k in range(6):
        t = k / 5.0; r = 0.42 * (1 - t) + 0.12 * t; zz = z0 + 0.12 + 0.62 * math.sin(t * math.pi / 2)
        Bh.sphere(0.04, v3(gq + n * r, zz), GOLD, sub=1)
Bh.sphere(0.24, v3(gq, z0 + 0.82), GOLD, sub=2, scale=(1, 1, 0.55))
for k in range(3): Bh.cyl(0.05 - k * 0.012, 0.0 if k == 2 else 0.035 - k * 0.01, 0.12, v3(gq, z0 + 0.95 + k * 0.1), GOLD, seg=10)
# Gaurighat Hanuman
hq = Vector((356.38, 82.78)); Bh.box(0.2, 0.2, 0.08, v3(hq, 0.04), STONE); Bh.cyl(0.04, 0.045, 0.16, v3(hq, 0.16), SIND, seg=8); Bh.sphere(0.03, v3(hq, 0.27), SIND, sub=1)
# Kailash: scattered shrines and lingas under the trees
k = 0
while k < 26:
    q = Vector((random.uniform(340, 357), random.uniform(66, 84)))
    if not inside(q, KAILASH) or river_d(q) < RIVER_W + 2: continue
    zq = gz(q); s = random.uniform(0.8, 1.3)
    Bh.box(0.18 * s, 0.18 * s, 0.05, v3(q, zq + 0.025), STONE)
    if random.random() < 0.5: Bh.cyl(0.02, 0.02, 0.06, v3(q, zq + 0.08), LINGA, seg=8)
    else:
        Bh.box(0.12 * s, 0.12 * s, 0.14 * s, v3(q, zq + 0.12 * s), WST2); Bh.pyramid(0.07 * s, 0.01, zq + 0.19 * s, zq + 0.3 * s, v3(q, 0), WST2)
    k += 1
Bh.done()
# Bishwarup: grand gilded pagoda in its walled compound on the eastern plateau
bq = Vector((382.05, 46.56)); bz = gz(bq)
e = L['pagoda']('PSP_Bishwarup', (bq.x, bq.y, bz), 0.2, 2, 0.06, 1.3, 0.1, [(0.42, 0.4, 0.78, 0.26, 0.5), (0.3, 0.24, 0.56, 0.26, 0.12)], wallm=M('Knit_RedWood'))
L['gild'](e)
Bw = Builder('PSP_HillWalls', coll)
for i in range(4):
    a = 0.2 + i * math.pi / 2; n = Vector((math.cos(a), math.sin(a)))
    Bw.box(2.4, 0.07, 0.24, v3(bq + n * 1.2, bz + 0.12), PLASTER, rz=a + math.pi / 2)
    Bw.box(2.45, 0.11, 0.03, v3(bq + n * 1.2, bz + 0.255), ROOF, rz=a + math.pi / 2)
Bw.done()
# ---------------- forest of Mrigasthali and Kailash
Bt = Builder('PSP_Trees', coll)
LEAF = [M('Knit_Pipal1'), M('Knit_Pipal2'), M('Knit_Forest')]; BARK = M('Knit_Bark')
avoid = [Vector((372.09, 59.67)), Vector((367.04, 55.03)), Vector((382.05, 46.56)), Vector((387.16, 65.97)), Vector((358.67, 78.4))]
pth = [Vector((p[0], p[1])) for p in P['hill_path']]
def near_path(q): return min(P['seg_d'](q, pth[i], pth[i + 1]) for i in range(len(pth) - 1)) < 0.45
n = 0; tries = 0
while n < 650 and tries < 20000:
    tries += 1
    q = Vector((random.uniform(340, 392), random.uniform(42, 86)))
    h = gz(q)
    if h < 0.12 or river_d(q) < RIVER_W + 1.2 or near_path(q) or any((q - a).length < 1.6 for a in avoid): continue
    s = random.uniform(0.7, 1.35)
    Bt.cyl(0.02 * s, 0.015 * s, 0.25 * s, v3(q, h + 0.12 * s), BARK, seg=5)
    lm = random.choice(LEAF)
    Bt.sphere(0.16 * s, v3(q, h + 0.33 * s), lm, sub=1, scale=(1, 1, 0.85))
    Bt.sphere(0.11 * s, v3(q + Vector((0.07, 0.04)) * s, h + 0.43 * s), lm, sub=1)
    n += 1
Bt.done()
P['trees_n'] = n
