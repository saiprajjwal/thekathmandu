# Nyatapola's stair guardians (Taumadhi, Bhaktapur), in place of the placeholder blocks, pair by pair up the stair:
#   Guard0 the wrestlers Jayamal and Phatta     Guard1 the elephants     Guard2 the lions (ktm_lions.py)
#   Guard3 the sardulas (horned lion-griffins)  Guard4 the goddesses Baghini and Singhini
# Figures from build_guardians.py (MakeHuman bodies and a sculpted elephant, frozen into stone) and the photo-scanned
# lion with horns for the sardulas; each pair mirrored, facing down the stair, in grey stone. exec after ktm_pbr.py.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
GLB = os.path.join(ROOT, 'assets_src/guardians/guardians.glb')
COLL = bpy.data.collections['WH_Landmarks']
REP = bpy.data.collections['KTM_ReplacedGeneric']
HERO = 'bhaktapur'
STAGES = {0: ('wrestler', 2.8), 1: ('elephant', 2.6), 3: ('sardula', 2.6), 4: ('goddess', 2.4)}


def normalise(me, facing_neg_y=True):
    """base centre at the origin, facing +X, 1 unit tall"""
    vs = [v.co for v in me.vertices]
    cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2; cy = (min(v.y for v in vs) + max(v.y for v in vs)) / 2
    z0 = min(v.z for v in vs); h = max(v.z for v in vs) - z0
    R = Matrix.Rotation(math.radians(90), 4, 'Z') if facing_neg_y else Matrix()
    me.transform(R @ Matrix.Scale(1 / h, 4) @ Matrix.Translation(Vector((-cx, -cy, -z0))))


def load_figures():
    out = {}
    for n in ('wrestler', 'goddess', 'elephant'):
        if bpy.data.meshes.get('Guardian_' + n): out[n] = bpy.data.meshes['Guardian_' + n]
    if len(out) == 3: return out
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == 'MESH' and o.name.split('.')[0] in ('wrestler', 'goddess', 'elephant'):
            k = o.name.split('.')[0]
            me = o.data.copy(); me.name = 'Guardian_' + k
            me.transform(Matrix.Diagonal((*o.matrix_world.to_scale(), 1)))
            # glTF import turns +Y-up files back to Z-up; the figures face -Y as built
            normalise(me); out[k] = me
    for o in new: bpy.data.objects.remove(o)
    return out


def sardula():
    me = bpy.data.meshes.get('Guardian_sardula')
    if me: return me
    me = bpy.data.meshes['ScanLion_Base'].copy(); me.name = 'Guardian_sardula'
    vs = [v.co for v in me.vertices]
    xmax = max(v.x for v in vs)
    head = max((v for v in vs if v.x > xmax * 0.35), key=lambda v: v.z)    # crown of the head, toward the front
    bm = bmesh.new(); bm.from_mesh(me)
    for sy in (-1, 1):                                                    # two horns sweeping back
        res = bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.035, radius2=0.004, depth=0.2)
        base = Vector((head.x - 0.02, head.y + sy * 0.07, head.z - 0.04))
        R = Vector((-0.45, sy * 0.25, 0.86)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(base) @ R @ Matrix.Translation((0, 0, 0.1)), verts=res['verts'])
    bm.to_mesh(me); bm.free()
    return me


def mirrored(me):
    m2 = bpy.data.meshes.get(me.name + '_m')
    if m2: return m2
    m2 = me.copy(); m2.name = me.name + '_m'
    m2.transform(Matrix.Diagonal((1, -1, 1, 1)))
    bm = bmesh.new(); bm.from_mesh(m2); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(m2); bm.free()
    return m2


def build():
    figs = load_figures(); figs['sardula'] = sardula()
    stone = bpy.data.materials['PBR_Stone']
    ny = bpy.data.objects['Nyatapola']; c = ny.matrix_world.translation
    placed = []
    for k, (kind, hm) in STAGES.items():
        gs = [bpy.data.objects.get(f'Nyatapola_Guard{k}{s}') for s in ('-1', '1')]
        if any(g is None for g in gs): continue
        bases = []
        for g in gs:
            bb = [g.matrix_world @ Vector(b) for b in g.bound_box]
            bases.append(Vector((sum(v.x for v in bb) / 8, sum(v.y for v in bb) / 8, min(v.z for v in bb))))
        mid = (bases[0] + bases[1]) / 2
        facing = math.atan2(mid.y - c.y, mid.x - c.x)
        for i, (g, base) in enumerate(zip(gs, bases)):
            name = f'Nyatapola_{kind.capitalize()}{i}'
            old = bpy.data.objects.get(name)
            if old: bpy.data.objects.remove(old)
            me = figs[kind] if i == 0 else mirrored(figs[kind])
            if kind != 'sardula':
                me.materials.clear(); me.materials.append(stone)
            o = bpy.data.objects.new(name, me); COLL.objects.link(o)
            o.matrix_world = Matrix.Translation(base) @ Matrix.Rotation(facing, 4, 'Z') @ Matrix.Scale(hm / 12, 4)
            o['hero'] = HERO
            if kind != 'sardula': world_uv(o)
            placed.append(name)
            if REP not in g.users_collection:
                for col in list(g.users_collection): col.objects.unlink(g)
                REP.objects.link(g)
    for n in ('Nyatapola_Lion0', 'Nyatapola_Lion1'):
        o = bpy.data.objects.get(n)
        if o: o['hero'] = HERO
    return placed


def stair():
    """the steep brick stair up the west face, between the guardian pairs, from the ground to the temple door"""
    ny = bpy.data.objects['Nyatapola']; c = ny.matrix_world.translation.copy(); c.z = 0
    g0 = [bpy.data.objects[f'Nyatapola_Guard0{s}'] for s in ('-1', '1')]
    mids = []
    for g in g0:
        bb = [g.matrix_world @ Vector(b) for b in g.bound_box]
        mids.append(Vector((sum(v.x for v in bb) / 8, sum(v.y for v in bb) / 8, 0)))
    mid = (mids[0] + mids[1]) / 2
    u = (mid - c).normalized(); v = Vector((-u.y, u.x, 0))
    proj = lambda o: [((o.matrix_world @ p.co) - c).dot(u) for p in o.data.vertices]
    s0, s4 = bpy.data.objects['Nyatapola_Step0'], bpy.data.objects['Nyatapola_Step4']
    r0 = max(proj(s0)); r4 = max(proj(s4))
    z0 = min((s0.matrix_world @ p.co).z for p in s0.data.vertices)
    z4 = max((s4.matrix_world @ p.co).z for p in s4.data.vertices)
    n = max(10, round((z4 - z0) / 0.0155))                  # ~19 cm risers
    rise, go = (z4 - z0) / n, (r0 + 0.36 - r4) / n           # the flight starts ~4 m out in the square
    hw = (mids[0] - mids[1]).length * 0.5 - 0.075            # clear of the guardians' feet
    bm = bmesh.new()
    for k in range(n):
        rf = r0 + 0.36 - k * go                              # front edge of this tread
        zt = z0 + (k + 1) * rise
        corners = [c + u * rf + v * hw, c + u * rf - v * hw, c + u * (r4 - 0.02) - v * hw, c + u * (r4 - 0.02) + v * hw]
        vb = [bm.verts.new(Vector((p.x, p.y, z0 - 0.01))) for p in corners]
        vt = [bm.verts.new(Vector((p.x, p.y, zt))) for p in corners]
        bm.faces.new(vt)
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new([vb[i], vb[j], vt[j], vt[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Nyatapola_Stair'); bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials['PBR_PlinthBrick'])
    old = bpy.data.objects.get('Nyatapola_Stair')
    if old: bpy.data.objects.remove(old)
    o = bpy.data.objects.new('Nyatapola_Stair', me); COLL.objects.link(o); o['hero'] = HERO
    world_uv(o)
    return dict(steps=n, riser_m=round(rise * 12, 2), tread_m=round(go * 12, 2), width_m=round(hw * 24, 1))
