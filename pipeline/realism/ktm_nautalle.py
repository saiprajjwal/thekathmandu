# Nau Talle (the nine-storey Basantapur tower): its upper floors open onto the square through projecting latticed
# timber bay windows (sanjhya) with carved hoods, sills on brackets and corner posts; halfway up, on the face toward
# Basantapur, the wide royal viewing window from which the king watched the square, its frame gilded.
# Built in the tower's own (unscaled, grid-aligned) frame and parented to it; the plain centre windows they replace go
# to KTM_ReplacedGeneric. exec after ktm_pbr.py and ktm_true_heights.py.
import bpy, bmesh
from mathutils import Vector, Matrix

REP = bpy.data.collections['KTM_ReplacedGeneric']
COLL = bpy.data.collections['WH_Landmarks']
FACES = {'S': (Vector((1, 0, 0)), Vector((0, -1, 0))), 'W': (Vector((0, -1, 0)), Vector((-1, 0, 0))),
         'E': (Vector((0, 1, 0)), Vector((1, 0, 0)))}          # along-face axis, outward normal (tower frame)
LEVELS = (1, 2, 3)


def wall_half(root, lv):
    w = bpy.data.objects[f'NauTalle_Wall{lv}']
    vs = [w.matrix_local @ v.co for v in w.data.vertices]
    return max(v.x for v in vs), min(v.z for v in vs), max(v.z for v in vs)


def windows(root, lv):
    out = []
    for o in root.children:
        if o.name.startswith(f'NauTalle_W{lv}_') and REP not in o.users_collection and o.type == 'MESH':
            vs = [o.matrix_local @ v.co for v in o.data.vertices]
            lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
            hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
            out.append((o, lo, hi))
    return out


def bay(bm, R, c, hw, z0, z1, proj, gilt=False, lights=1):
    """a projecting latticed bay window; R maps (a, n, z) face coords to the tower frame, c = centre on the wall"""
    def box(a0, a1, n0, n1, za, zb, mi):
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']:
            p = Vector(((a0 + a1) / 2 + v.co.x * (a1 - a0), (n0 + n1) / 2 + v.co.y * (n1 - n0), (za + zb) / 2 + v.co.z * (zb - za)))
            v.co = c + R @ p
        for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi
    fr = 2 if gilt else 0                                     # frame material: gilt on the royal window
    box(-hw - 0.02, hw + 0.02, 0, proj + 0.012, z0 - 0.028, z0, fr)               # sill
    box(-hw - 0.03, hw + 0.03, 0, proj + 0.028, z1, z1 + 0.018, fr)               # hood
    box(-hw - 0.012, hw + 0.012, 0, proj + 0.035, z1 + 0.018, z1 + 0.026, 0)      # hood's projecting cornice
    for s in (-1, 1):                                                              # brackets under the sill
        a = s * (hw - 0.02)
        box(a - 0.008, a + 0.008, 0, proj, z0 - 0.07, z0 - 0.028, 0)
        box(a - 0.008, a + 0.008, 0, 0.012, z0 - 0.1, z0 - 0.07, 0)
    for k in range(lights + 1):                                                    # posts between the lights
        a = -hw + 2 * hw * k / lights
        box(a - 0.009, a + 0.009, proj - 0.016, proj + 0.004, z0, z1, fr)
    for s in (-1, 1):                                                              # side posts at the wall
        box(s * hw - 0.009, s * hw + 0.009, 0, 0.012, z0, z1, fr)
    box(-hw, hw, proj - 0.012, proj - 0.008, z0, z1, 1)                            # dark glazing behind the lattice
    nv = max(4, int(2 * hw / 0.024)); nh = max(4, int((z1 - z0) / 0.026))
    for i in range(1, nv):                                                         # lattice: uprights and rails
        a = -hw + 2 * hw * i / nv
        box(a - 0.0025, a + 0.0025, proj - 0.008, proj - 0.002, z0, z1, 0)
    for j in range(1, nh):
        z = z0 + (z1 - z0) * j / nh
        box(-hw, hw, proj - 0.008, proj - 0.002, z - 0.0025, z + 0.0025, 0)
    for s in (-1, 1):                                                              # latticed sides
        for i in range(1, 3):
            n = proj * i / 3
            box(s * hw - 0.002, s * hw + 0.002, n - 0.0025, n + 0.0025, z0, z1, 0)
        box(s * hw - 0.002, s * hw + 0.002, 0, proj, (z0 + z1) / 2 - 0.0025, (z0 + z1) / 2 + 0.0025, 0)


def build():
    root = bpy.data.objects['NauTalle']
    done = []
    for lv in LEVELS:
        half, wz0, wz1 = wall_half(root, lv)
        wins = windows(root, lv)
        for fk, (a_ax, n_ax) in FACES.items():
            royal = (lv == 2 and fk == 'S')
            on_face = [(o, lo, hi) for (o, lo, hi) in wins if ((lo + hi) / 2).dot(n_ax) > half * 0.8]
            if not on_face: continue
            mid = [w for w in on_face if abs(((w[1] + w[2]) / 2).dot(a_ax)) < 0.05]
            if not mid: continue
            o, lo, hi = mid[0]
            ww = abs((hi - lo).dot(a_ax))
            gone = on_face if royal else [mid[0]]
            hw = 0.4 if royal else min(ww / 2 + 0.03, 0.15)
            z0, z1 = lo.z - 0.02, hi.z + 0.02
            if royal: z0, z1 = lo.z - 0.04, hi.z + 0.05
            c = n_ax * half
            R = Matrix((a_ax, n_ax, Vector((0, 0, 1)))).transposed()
            bm = bmesh.new()
            bay(bm, R, c, hw, z0, z1, 0.085 if royal else 0.065, gilt=royal, lights=5 if royal else 1)
            name = f'NauTalle_Sanjhya{lv}{fk}' + ('_Royal' if royal else '')
            old = bpy.data.objects.get(name)
            if old: bpy.data.objects.remove(old)
            me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
            for m in ('PBR_CarvedWood', 'Glass_Window', 'PBR_Gilt'): me.materials.append(bpy.data.materials[m])
            ob = bpy.data.objects.new(name, me); COLL.objects.link(ob)
            ob.parent = root; ob.matrix_parent_inverse = Matrix(); ob.matrix_basis = Matrix()
            ob['hero'] = root.children[0].get('hero', 'durbar')
            bpy.context.view_layer.update()
            world_uv(ob)
            for (g, _, _) in gone:
                if REP not in g.users_collection:
                    for col in list(g.users_collection): col.objects.unlink(g)
                    REP.objects.link(g)
            done.append(name)
    return done
