
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
P = bpy.app.driver_namespace['psp']; L = bpy.app.driver_namespace['ktm_lib']
T, ROT, U, V, COMPLEX = P['TEMPLE'], P['TEMPLE_ROT'], P['U'], P['V'], P['COMPLEX']
Builder, M, mat, v3, water_z, RIVER_W, BANK = P['Builder'], P['M'], P['mat'], P['v3'], P['water_z'], P['RIVER_W'], P['BANK']
coll = P['zone']('KTM_Pashupati')
GOLD = M('Gold'); SILVER = M('PSP_Silver'); STONE = M('Knit_StoneGrey'); WST = M('Knit_StoneWhite'); WST2 = M('Knit_StoneWhite2'); PLASTER = M('Knit_Plaster'); DARKW = M('Knit_DarkWood'); REDW = M('Knit_RedWood'); ROOF = M('Knit_TempleRoof'); PAVE = M('Knit_DurbarPave'); SIND = M('Knit_Sindoor')
CREAM = mat('PSP_Cream', (0.86, 0.80, 0.64), rough=0.8); PALEG = mat('PSP_PaleGreen', (0.74, 0.84, 0.66), rough=0.8)
YEL = mat('PSP_Yellow', (0.93, 0.82, 0.45), rough=0.7); BLUE = mat('PSP_MuralBlue', (0.18, 0.45, 0.78), rough=0.6)
TIN = mat('PSP_RedTin', (0.48, 0.16, 0.12), rough=0.6); WIN = M('Glass_Window'); REDRAIL = mat('PSP_RailRed', (0.62, 0.1, 0.08), rough=0.6)
# remove houses that stand where the riverside building and gate really are
dead = set()
for o in list(coll.objects):
    if o.name.startswith('PSP_House') and o.parent is None:
        c = Vector((o.location.x, o.location.y))
        if (c - Vector((351.67, 59.29))).length < 1.0 or (c - Vector((352.39, 61.39))).length < 1.0:
            dead.update(k.name for k in list(o.children_recursive) + [o])
for nm in dead:
    ob = bpy.data.objects.get(nm)
    if ob: bpy.data.objects.remove(ob)
# ---------------- courtyard paving + wall (rebuilt without the old simple gate)
B = Builder('PSP_Courtyard', coll)
bm = bmesh.new(); vs = [bm.verts.new((p.x, p.y, 0.012)) for p in COMPLEX]; bm.faces.new(vs)
bmesh.ops.triangulate(bm, faces=bm.faces[:]); B._add(bm, PAVE, Matrix.Identity(4))
GATE = Vector((346.42, 60.87))
d, q, dv = P['river_closest'](T); nR = (T - q).normalized(); RG = q + nR * (RIVER_W + BANK + 0.1)
n = len(COMPLEX)
for i in range(n):
    a, b = COMPLEX[i], COMPLEX[(i + 1) % n]
    Ln = (b - a).length; dirv = (b - a).normalized(); ang = math.atan2(dirv.y, dirv.x)
    k = max(1, int(Ln / 0.4))
    for j in range(k):
        m0 = a + (b - a) * ((j + 0.5) / k)
        if (m0 - GATE).length < 0.55 or (m0 - RG).length < 0.6: continue
        B.box(Ln / k + 0.01, 0.06, 0.2, v3(m0, 0.1), PLASTER, rz=ang)
        B.box(Ln / k + 0.02, 0.1, 0.03, v3(m0, 0.215), ROOF, rz=ang)
B.done()
# ---------------- main west gate (two-storey facade, Shiva mural, golden torana, lions)
B = Builder('PSP_WestGate', coll)
out = -U; ga = math.atan2(out.y, out.x) - math.pi / 2   # local +y faces outwards
def L2(x, y): return GATE + V * x + out * y
B.box(0.82, 0.4, 0.34, v3(L2(0, -0.05), 0.17), PALEG, rz=ga)                      # ground storey
B.box(0.26, 0.42, 0.24, v3(L2(0, -0.05), 0.12), M('Knit_SlateDoor'), rz=ga)       # passage
for x in (-0.36, -0.17, 0.17, 0.36): B.cyl(0.03, 0.03, 0.32, v3(L2(x, 0.17), 0.17), STONE, seg=10)
B.cyl(0.14, 0.14, 0.025, v3(L2(0, 0.16), 0.25), GOLD, seg=18, rx=math.pi / 2, rz=ga)  # torana
B.box(0.9, 0.44, 0.04, v3(L2(0, -0.05), 0.36), DARKW, rz=ga)                       # cornice + name band
B.box(0.34, 0.02, 0.05, v3(L2(0, 0.175), 0.37), M('Knit_Pipal1'), rz=ga)
B.box(0.82, 0.36, 0.22, v3(L2(0, -0.07), 0.49), YEL, rz=ga)                        # upper storey with arcades
B.box(0.26, 0.02, 0.2, v3(L2(0, 0.115), 0.49), BLUE, rz=ga)                        # Shiva mural
B.box(0.07, 0.022, 0.14, v3(L2(0, 0.12), 0.48), M('Knit_StoneWhite'), rz=ga)
for x in (-0.33, -0.2, 0.2, 0.33): B.box(0.09, 0.02, 0.14, v3(L2(x, 0.115), 0.5), M('Knit_SlateDoor'), rz=ga)
B.pyramid(0.5, 0.2, 0.6, 0.72, v3(GATE, 0), YEL, rz=ga)
B.pyramid(0.24, 0.06, 0.74, 0.86, v3(GATE, 0), YEL, rz=ga)
for x in (-0.12, 0, 0.12): B.cyl(0.02, 0.0, 0.09 if x else 0.11, v3(L2(x, 0), 0.9), GOLD, seg=8)
for s in (-1, 1):   # lions and copper water pots
    p = L2(0.3 * s, 0.32); B.box(0.08, 0.08, 0.05, v3(p, 0.025), STONE)
    B.sphere(0.035, v3(p, 0.08), SIND, scale=(1.0, 1.2, 1.3), rz=ga); B.sphere(0.022, v3(p + out * 0.02, 0.125), SIND, sub=1)
    B.cyl(0.03, 0.025, 0.06, v3(L2(0.16 * s, 0.3), 0.03), M('PSP_Brass'), seg=10)
B.done()
P['gate_w'] = [GATE.x, GATE.y]
# ---------------- river front: gate at the top of the grand stair, cream riverside building, red balcony pavilion, chaityas
B = Builder('PSP_RiverFront', coll)
alongN = Vector((-dv.x, -dv.y))  # downstream dv points south-west; north along the bank
ra = math.atan2(nR.y, nR.x) - math.pi / 2          # local +y faces the river (towards -nR)
def F(x, y): return RG + alongN * x - nR * y
wz = water_z(q); lv = wz + 0.1
B.box(0.5, 0.18, 0.36, v3(F(0, 0), 0.18), CREAM, rz=ra)
B.box(0.2, 0.2, 0.24, v3(F(0, 0), 0.12), M('Knit_SlateDoor'), rz=ra)
B.cyl(0.1, 0.1, 0.02, v3(F(0, -0.1), 0.24), BLUE, seg=16, rx=math.pi / 2, rz=ra)
B.pyramid(0.32, 0.04, 0.38, 0.56, v3(RG, 0), YEL, rz=ra)
B.cyl(0.02, 0.0, 0.1, v3(RG, 0.6), GOLD, seg=8)
for s in (-1, 1):   # parapets of the central stair down to the platform
    for k in range(8):
        t = k / 7.0; p = F(0.32 * s, 0.1 + t * (BANK - 0.2)); z = 0.0 + (lv - 0.0) * t
        B.box(0.06, (BANK - 0.2) / 7 + 0.01, 0.12, v3(p, z + 0.03), CREAM, rz=ra)
# riverside building: tall cream facade from the cremation platform up, arcade at the bottom, balcony on top
bc = Vector((351.67, 59.29)) - nR * 0.25; blen = 2.6; bdep = 0.9
base = lv; top = 0.5
B.box(blen, bdep, top - base, v3(bc, (top + base) / 2), CREAM, rz=ra)
for k in range(9):   # arcade
    x = -blen / 2 + (k + 0.5) * blen / 9
    B.box(0.16, 0.02, 0.2, v3(bc + alongN * x - nR * (bdep / 2 + 0.005), base + 0.12), M('Knit_SlateDoor'), rz=ra)
for f, zz in enumerate((base + 0.42, base + 0.66, base + 0.88)):
    if zz > top - 0.08: continue
    for k in range(10):
        x = -blen / 2 + (k + 0.5) * blen / 10
        B.box(0.09, 0.02, 0.13, v3(bc + alongN * x - nR * (bdep / 2 + 0.005), zz), WIN, rz=ra)
B.box(blen + 0.1, 0.14, 0.03, v3(bc - nR * (bdep / 2 + 0.07), base + 0.27), TIN, rz=ra)   # tin awning over the arcade
B.box(blen, 0.12, 0.012, v3(bc - nR * (bdep / 2 + 0.06), base + 0.76), WST, rz=ra)                # balcony
for k in range(26): B.box(0.012, 0.012, 0.06, v3(bc + alongN * (-blen / 2 + k * blen / 25) - nR * (bdep / 2 + 0.11), base + 0.795), WST)
B.pyramid(blen / 2 + 0.05, blen / 2 - 0.5, top, top + 0.1, v3(bc, 0), TIN, rz=ra, scale_y=(bdep / 2 + 0.09) / (blen / 2 + 0.05))
# second wing to the north
bc2 = Vector((352.39, 61.39)); B.box(1.5, 1.4, 0.55 - base, v3(bc2, (0.55 + base) / 2), CREAM, rz=ra)
B.pyramid(0.78, 0.2, 0.55, 0.7, v3(bc2, 0), TIN, rz=ra)
for k in range(6):
    for zz in (0.05, 0.25, 0.42):
        B.box(0.09, 0.02, 0.12, v3(bc2 + alongN * (-0.6 + k * 0.24) - nR * 0.705, zz), WIN, rz=ra)
# red pavilion with a balcony on the temple terrace, south of the stair
pc = F(-1.1, 0.25)
B.box(1.1, 0.7, 0.08, v3(pc, 0.04), STONE, rz=ra)
B.box(1.0, 0.6, 0.24, v3(pc, 0.2), REDW, rz=ra)
B.box(1.1, 0.04, 0.07, v3(pc - nR * 0.36, 0.13), REDRAIL, rz=ra)
for k in range(12): B.box(0.012, 0.012, 0.08, v3(pc + alongN * (-0.5 + k * 0.09) - nR * 0.36, 0.1), WST)
B.pyramid(0.66, 0.12, 0.34, 0.56, v3(pc, 0), mat('PSP_SlateRoof', (0.25, 0.27, 0.3), rough=0.5), rz=ra)
B.box(1.2, 0.08, BANK * 0.65, v3(F(-1.1, 0.62), -BANK * 0.33), CREAM, rz=ra)   # retaining wall below it
for k in range(3):   # small white chaityas on the platform
    p = F(-0.65 - k * 0.35, BANK - 0.12); z = lv
    B.box(0.18, 0.18, 0.18, v3(p, z + 0.09), WST, rz=ra)
    B.pyramid(0.1, 0.03, z + 0.18, z + 0.33, v3(p, 0), WST2, rz=ra)
    B.cyl(0.01, 0.0, 0.06, v3(p, z + 0.36), GOLD, seg=6)
B.done()
P['river_gate'] = [RG.x, RG.y]
