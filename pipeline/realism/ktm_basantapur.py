# Basantapur square (south of the Hanuman Dhoka palace, below the nine-storey Basantapur tower) as it is used:
# the Basantapur Dabali (the big stepped brick platform in the square), the souvenir sellers' tables and ground
# spreads (singing bowls, brass statues, khukuris, thangka racks), shade umbrellas, stone bollards round the
# square, cast-iron street lamps; the giant placeholder pigeons brought to real size. exec after ktm_pbr.py.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

COLL = bpy.data.collections['WH_Landmarks']
REP = bpy.data.collections['KTM_ReplacedGeneric']
GRID = math.radians(-12.5)
Z0 = 0.03                                          # top of the square's brick paving
# Coordinates below are in the square grid frame (world = Rz(-12.5deg) @ grid): the open square runs grid x 5.5..14.2,
# y -3.5..-0.4 (Gaddi Baithak and Nasal Chowk to the north-west, the Nau Talle tower and Lohan Chowk to the north-east,
# the shop houses of the south side at y -3.6).
random.seed(42)


def frame():
    return Matrix.Rotation(GRID, 4, 'Z') @ Matrix.Translation((0, 0, Z0))


def flock():
    G = Matrix.Rotation(-GRID, 4, 'Z')
    return [(G @ o.matrix_world.translation).xy for o in bpy.data.objects if o.name.startswith('Pigeon') and not o.parent]


def plain(name, rgb, rough, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal; m['tex_m'] = 1.0
    return m


CLOTH = [plain(f'PBR_Cloth{i}', c, 0.85) for i, c in enumerate(
    [(0.45, 0.06, 0.05), (0.08, 0.12, 0.35), (0.55, 0.38, 0.06), (0.10, 0.28, 0.12), (0.35, 0.10, 0.30), (0.55, 0.20, 0.05)])]
CANVAS = [plain(f'PBR_Canvas{i}', c, 0.8) for i, c in enumerate([(0.70, 0.12, 0.08), (0.12, 0.30, 0.55), (0.80, 0.62, 0.20), (0.85, 0.82, 0.75)])]
IRON = plain('PBR_Iron', (0.05, 0.05, 0.055), 0.45, 0.6)
THANGKA = [plain(f'PBR_Thangka{i}', c, 0.7) for i, c in enumerate([(0.62, 0.22, 0.10), (0.20, 0.32, 0.45), (0.55, 0.45, 0.18)])]
PIGEON = plain('PBR_Pigeon', (0.30, 0.31, 0.34), 0.7)


def box(bm, M, x0, x1, y0, y1, z0, z1, mi=0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = M @ Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def cyl(bm, M, x, y, z0, z1, r0, r1=None, seg=10, mi=0):
    r1 = r0 if r1 is None else r1
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=z1 - z0)
    for v in res['verts']: v.co = M @ (v.co + Vector((x, y, (z0 + z1) / 2)))
    for f in {f for v in res['verts'] for f in v.link_faces}: f.material_index = mi


def obj(name, bm, mats):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m if isinstance(m, bpy.types.Material) else bpy.data.materials[m])
    o = bpy.data.objects.new(name, me); COLL.objects.link(o); o['hero'] = 'durbar'
    world_uv(o)
    return o


def dabali(M):
    """the Basantapur Dabali: square brick platform, three steps, stone-edged top (~15 m across, 1.3 m high)"""
    bm = bmesh.new()
    cx, cy, s = 8.1, -2.05, 0.56
    for k in range(3):
        h = s - k * 0.05
        box(bm, M, cx - h, cx + h, cy - h, cy + h, k * 0.036, (k + 1) * 0.036, 0)
    box(bm, M, cx - s + 0.1 - 0.012, cx + s - 0.1 + 0.012, cy - s + 0.1 - 0.012, cy + s - 0.1 + 0.012, 0.108, 0.113, 1)
    return obj('Basantapur_Platform', bm, ['PBR_PlinthBrick', 'PBR_Stone'])


def stalls(M):
    """sellers along the north and east of the square: tables, ground spreads, umbrellas, thangka racks"""
    bm = bmesh.new()
    birds = flock()
    spots = [(x, -3.15 + random.uniform(-0.06, 0.06)) for x in [5.8 + i * 0.4 for i in range(17)]]       # south side
    spots += [(13.85 + random.uniform(-0.08, 0.08), y) for y in [-2.45 + i * 0.4 for i in range(5)]]     # east side
    spots += [(x, -0.75 + random.uniform(-0.06, 0.06)) for x in [9.9 + i * 0.4 for i in range(3)]]       # below the tower
    n = 0
    for (x, y) in spots:
        if abs(x - 8.1) < 0.75 and abs(y + 2.05) < 0.75: continue      # leave the platform free
        if x > 12.45 and y < -2.75: continue                            # shop houses of the south-east corner
        if any((b.x - x) ** 2 + (b.y - y) ** 2 < 0.04 for b in birds): continue
        kind = random.random()
        cm = 3 + random.randrange(len(CLOTH))
        if kind < 0.55:   # table (0.8 m) with a cloth and goods
            w, d, t = 0.1, 0.06, 0.066
            for sx in (-1, 1):
                for sy in (-1, 1):
                    box(bm, M, x + sx * w * 0.42 - 0.003, x + sx * w * 0.42 + 0.003, y + sy * d * 0.4 - 0.003, y + sy * d * 0.4 + 0.003, 0, t, 0)
            box(bm, M, x - w / 2, x + w / 2, y - d / 2, y + d / 2, t, t + 0.004, cm)
            box(bm, M, x - w / 2 - 0.002, x + w / 2 + 0.002, y - d / 2 - 0.002, y - d / 2, t - 0.02, t + 0.004, cm)
            z = t + 0.004
        else:             # spread on the paving
            w, d = 0.12, 0.08
            box(bm, M, x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0.001, 0.003, cm)
            z = 0.003
        for g in range(random.randint(6, 12)):   # bowls, statues, khukuris, beads
            gx, gy = x + random.uniform(-w * 0.4, w * 0.4), y + random.uniform(-d * 0.4, d * 0.4)
            r = random.random()
            if r < 0.4: cyl(bm, M, gx, gy, z, z + 0.004, 0.006, 0.008, 10, 1)                     # singing bowl
            elif r < 0.7: cyl(bm, M, gx, gy, z, z + 0.012 + random.uniform(0, 0.01), 0.003, 0.0015, 6, 2)  # statue
            else: box(bm, M, gx - 0.006, gx + 0.006, gy - 0.0015, gy + 0.0015, z, z + 0.002, 1)  # khukuri / beads
        if random.random() < 0.35:   # thangka rack behind
            box(bm, M, x - 0.06, x - 0.057, y + d / 2 + 0.01, y + d / 2 + 0.013, 0, 0.17, 0)
            box(bm, M, x + 0.057, x + 0.06, y + d / 2 + 0.01, y + d / 2 + 0.013, 0, 0.17, 0)
            box(bm, M, x - 0.06, x + 0.06, y + d / 2 + 0.01, y + d / 2 + 0.013, 0.165, 0.17, 0)
            for k in range(3):
                tx = x - 0.04 + k * 0.04
                box(bm, M, tx - 0.015, tx + 0.015, y + d / 2 + 0.008, y + d / 2 + 0.010, 0.09, 0.16, 9 + k)
        if random.random() < 0.4:    # shade umbrella
            cyl(bm, M, x + 0.04, y, 0, 0.19, 0.0015, None, 6, 0)
            cyl(bm, M, x + 0.04, y, 0.165, 0.2, 0.09, 0.004, 12, 12 + random.randrange(len(CANVAS)))
        n += 1
    mats = ['PBR_Timber', 'PBR_Brass', 'PBR_Gilt'] + CLOTH + THANGKA + CANVAS     # 0-2, cloth 3-8, thangka 9-11, canvas 12-15
    o = obj('Basantapur_Stalls', bm, mats)
    return o, n


def bollards_lamps(M):
    bm = bmesh.new()
    k = 0
    for i in range(22):                            # along the south edge (the street side), 3.8 m apart
        x = 5.6 + i * 0.32
        cyl(bm, M, x, -3.47, 0, 0.065, 0.011, 0.009, 8, 0); cyl(bm, M, x, -3.47, 0.065, 0.073, 0.012, 0.004, 8, 0); k += 1
    lamps = bmesh.new()
    for (x, y) in [(5.7, -3.38), (7.4, -3.38), (9.3, -3.38), (11.0, -3.38), (12.4, -3.3), (14.05, -2.65), (14.05, -0.7), (10.95, -0.45), (7.3, -0.35)]:
        cyl(lamps, M, x, y, 0, 0.02, 0.012, 0.009, 8, 0)               # base
        cyl(lamps, M, x, y, 0.02, 0.33, 0.0045, 0.0035, 8, 0)          # post (4 m)
        box(lamps, M, x - 0.008, x + 0.008, y - 0.008, y + 0.008, 0.33, 0.352, 1)   # lantern
        cyl(lamps, M, x, y, 0.352, 0.362, 0.012, 0.002, 8, 0)          # cap
    a = obj('Basantapur_Bollards', bm, ['PBR_Stone'])
    b = obj('Basantapur_Lamps', lamps, [IRON, 'Lamp_Glow'])
    return a, b, k


def pigeons():
    """the flock was modelled at 1.3 m a bird: real rock pigeons are ~0.3 m"""
    n = 0
    for o in bpy.data.objects:
        if o.name.startswith('Pigeon') and not o.parent and REP not in o.users_collection and not o.get('real_size'):
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            base = Vector((sum(v.x for v in bb) / 8, sum(v.y for v in bb) / 8, min(v.z for v in bb)))
            S = Matrix.Translation(base) @ Matrix.Scale(0.23, 4) @ Matrix.Translation(-base)
            o.matrix_world = S @ o.matrix_world
            for p in [o] + list(o.children_recursive):
                for s in p.material_slots: s.material = PIGEON
            o['real_size'] = 1; n += 1
    return n


def build():
    M = frame()
    k = bpy.data.objects.get('Kiosk')
    moved = 0
    if k:
        for o in [k] + list(k.children_recursive):
            if REP not in o.users_collection:
                for c in list(o.users_collection): c.objects.unlink(o)
                REP.objects.link(o); moved += 1
    d = dabali(M)
    s, n = stalls(M)
    a, b, nb = bollards_lamps(M)
    np_ = pigeons()
    return dict(kiosk_retired=moved, stalls=n, bollards=nb, pigeons=np_)
