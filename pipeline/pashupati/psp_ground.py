
import bpy, bmesh
from mathutils import Vector
P = bpy.app.driver_namespace['psp']
H, river_d, RECT, RIVER_W, water_z = P['H'], P['river_d'], P['RECT'], P['RIVER_W'], P['water_z']
x0, y0, x1, y1 = RECT
S = 0.25
nx = int(round((x1 - x0) / S)) + 1; ny = int(round((y1 - y0) / S)) + 1
Z = [[H(x0 + i * S, y0 + j * S) for i in range(nx)] for j in range(ny)]
D = [[river_d(Vector((x0 + i * S, y0 + j * S))) for i in range(nx)] for j in range(ny)]
P['mat']('PSP_Earth', (0.42, 0.36, 0.27), rough=0.95)
mats = [bpy.data.materials[n] for n in ('Knit_CityGround', 'Knit_Forest', 'Knit_RiverBank', 'Knit_StoneGrey', 'Knit_Grass', 'PSP_Earth')]
def build(name, coll, zf, keep, mat_of):
    bm = bmesh.new(); vid = {}
    def V(i, j):
        k = (i, j)
        if k not in vid: vid[k] = bm.verts.new((x0 + i * S, y0 + j * S, zf(i, j)))
        return vid[k]
    for j in range(ny - 1):
        for i in range(nx - 1):
            if not keep(i, j): continue
            f = bm.faces.new((V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)))
            f.material_index = mat_of(i, j)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    o = bpy.data.objects.new(name, me); bpy.data.collections[coll].objects.link(o)
    return o, me
def gmat(i, j):
    zc = (Z[j][i] + Z[j][i + 1] + Z[j + 1][i] + Z[j + 1][i + 1]) / 4
    dc = (D[j][i] + D[j + 1][i + 1]) / 2
    zs = (Z[j][i], Z[j][i + 1], Z[j + 1][i], Z[j + 1][i + 1])
    if dc < RIVER_W: return 2
    if dc < RIVER_W + P["BANK"]: return 3
    if zc > 0.06: return 5 if (max(zs) - min(zs)) > 0.12 and zc < 0.5 else 1
    return 0
g, gme = build('PSP_Ground', 'KTM_CityGround', lambda i, j: Z[j][i], lambda i, j: True, gmat)
for m in mats: gme.materials.append(m)
for p in gme.polygons: p.use_smooth = True
def wkeep(i, j): return min(D[j][i], D[j][i + 1], D[j + 1][i], D[j + 1][i + 1]) < RIVER_W + 0.18
w, wme = build('PSP_Water', 'KTM_Temples3', lambda i, j: water_z(Vector((x0 + i * S, y0 + j * S))), wkeep, lambda i, j: 0)
wme.materials.append(bpy.data.materials['Knit_RiverWater'])
P['ground_grid'] = (x0, y0, S, nx, ny, Z)
