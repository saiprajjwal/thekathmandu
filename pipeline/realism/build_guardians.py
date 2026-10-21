# Nyatapola's stair guardians (Taumadhi, Bhaktapur), carved stone, from the bottom of the stair up:
#   1 the wrestlers Jayamal and Phatta (each said to be ten times as strong as a man), clubs in hand;
#   2 elephants with saddle cloths;           3 lions (the photo-scanned lion, ktm_lions.py);
#   4 sardulas (griffins: the lion scan with horns, see ktm_nyatapola.py);  5 the goddesses Baghini and Singhini.
# Built here: the wrestler and the goddess as MakeHuman/MPFB CC0 bodies posed and frozen into one stone mesh each,
# and the elephant sculpted from metaballs. Static GLB in metres, facing -Y, base at z = 0.
#   Blender -b --python build_guardians.py -- <out.glb> [preview.jpg]
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Quaternion, Vector
import addon_utils
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
import bl_ext.user_default.mpfb  # noqa: F401
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; PREVIEW = args[1] if len(args) > 1 else None
UD = LocationService.get_user_data(); SD = LocationService.get_mpfb_data()
X = (1, 0, 0); Y = (0, 1, 0); Z = (0, 0, 1)


def log(*a): print('[guard]', *a, flush=True)


def p(kind, name, ext):
    for base in (UD, SD):
        f = os.path.join(base, kind, name, f'{name}.{ext}')
        if os.path.exists(f): return f
    raise FileNotFoundError(f'{kind}/{name}.{ext}')


for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene


def stone():
    m = bpy.data.materials.get('GuardStone') or bpy.data.materials.new('GuardStone')
    m.diffuse_color = (0.42, 0.40, 0.37, 1); m.use_fake_user = True
    return m


def ax(axis, deg): return Quaternion(Vector(axis), math.radians(deg))


def set_rot(pb, q_arm):
    r = pb.bone.matrix_local.to_quaternion(); pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = r.inverted() @ q_arm @ r


def aim(pb, d):
    d_cur = (pb.tail - pb.head).normalized(); q = d_cur.rotation_difference(d.normalized()); h = pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix
    bpy.context.view_layer.update()


def human(name, macro, assets, pose_fn):
    bm = HumanService.create_human(macro_detail_dict=macro, feet_on_ground=True, scale=0.1)
    rig = HumanService.add_builtin_rig(bm, 'game_engine', import_weights=True)
    proxy = HumanService.add_mhclo_asset(p('proxymeshes', 'male_generic' if macro['gender'] > 0.5 else 'female_generic', 'proxy'),
                                         bm, asset_type='Proxymeshes', material_type='MAKESKIN')
    for kind, a in assets:
        HumanService.add_mhclo_asset(p(kind, a, 'mhclo'), bm, asset_type=kind.capitalize(), material_type='MAKESKIN')
    bm.hide_set(True); bm.hide_render = True
    pbs = rig.pose.bones
    for pb in pbs: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
    extra = pose_fn(rig, pbs) or []
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    parts = []
    for ch in list(rig.children_recursive):
        if ch.type != 'MESH' or ch == bm: continue
        me = bpy.data.meshes.new_from_object(ch.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        ob = bpy.data.objects.new(name + '_p', me); ob.matrix_world = ch.matrix_world.copy()
        sc.collection.objects.link(ob); parts.append(ob)
    parts += extra
    return join(name, parts, [rig, bm] + [c for c in rig.children_recursive])


def join(name, parts, trash=()):
    names = [o.name for o in trash]
    for o in parts:
        o.data.materials.clear(); o.data.materials.append(stone())
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts):
        bpy.ops.object.join()
    ob = parts[0]; ob.name = name
    ob.data.transform(ob.matrix_world); ob.matrix_world = Matrix()
    keep = ob.name
    for n in names:
        if n != keep and n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
    # a carved figure: no eye sockets or lash cards, one closed surface read from a distance
    vs = [v.co for v in ob.data.vertices]
    z0 = min(v.z for v in vs); cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
    ob.data.transform(Matrix.Translation((-cx, -cy, -z0)))
    return ob


def cyl(name, a, b, r, seg=10):
    bm = bmesh.new(); d = (b - a)
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    R = d.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ R, verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


def ball(name, c, r):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r)
    bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


# ---------------------------------------------------------------- 1 the wrestler with his club
def wrestler_pose(rig, pbs):
    set_rot(pbs['spine_02'], ax(X, -3)); set_rot(pbs['head'], ax(X, -4))
    # legs a little apart, standing firm
    set_rot(pbs['thigh_l'], ax(Y, 6)); set_rot(pbs['thigh_r'], ax(Y, -6))
    bpy.context.view_layer.update()
    # right hand holds the club upright at the hip, left fist on the thigh
    aim(pbs['upperarm_r'], Vector((-0.35, -0.12, -0.93)))
    aim(pbs['lowerarm_r'], Vector((-0.10, -0.95, 0.10)))
    aim(pbs['upperarm_l'], Vector((0.32, 0.02, -0.95)))
    aim(pbs['lowerarm_l'], Vector((0.10, -0.25, -0.96)))
    hand = pbs['hand_r']
    g = rig.matrix_world @ ((hand.head + hand.tail) / 2)
    club = cyl('club', g + Vector((0, -0.02, -0.55)), g + Vector((0, -0.02, 0.62)), 0.035)
    knob = ball('club_head', g + Vector((0, -0.02, 0.66)), 0.09)
    return [club, knob]


W = human('wrestler', {'gender': 1.0, 'age': 0.5, 'muscle': 1.0, 'weight': 0.8, 'proportions': 0.5, 'height': 0.6,
                       'cupsize': 0.5, 'firmness': 0.5, 'race': {'african': 0.2, 'asian': 0.45, 'caucasian': 0.35}},
          [('clothes', 'wdg_mycenaean_tunic'), ('hair', 'rehmanpolanski_hair_bun_brown')], wrestler_pose)


# ---------------------------------------------------------------- 5 the goddess (Baghini / Singhini)
def goddess_pose(rig, pbs):
    set_rot(pbs['head'], ax(X, -3))
    bpy.context.view_layer.update()
    # hands raised before the chest, palms together (anjali): the posture of the guardian goddesses
    for s, sign in (('l', 1), ('r', -1)):
        aim(pbs['upperarm_' + s], Vector((sign * 0.25, -0.25, -0.93)))
        aim(pbs['lowerarm_' + s], Vector((-sign * 0.55, -0.55, 0.62)))
        aim(pbs['hand_' + s], Vector((-sign * 0.1, -0.15, 0.98)))
    return []


G = human('goddess', {'gender': 0.0, 'age': 0.45, 'muscle': 0.5, 'weight': 0.55, 'proportions': 0.55, 'height': 0.5,
                      'cupsize': 0.55, 'firmness': 0.5, 'race': {'african': 0.2, 'asian': 0.45, 'caucasian': 0.35}},
          [('clothes', 'toigo_keyhole_neck_dress'), ('hair', 'braid01')], goddess_pose)


# ---------------------------------------------------------------- 2 the elephant, sculpted
def prim(name, kind, loc, scale, r=1.0, r2=None, depth=1.0, rot=None):
    bm = bmesh.new()
    if kind == 'sphere': bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r)
    else: bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    M = Matrix.Translation(loc) @ (rot or Matrix()) @ Matrix.Diagonal((*scale, 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


def apply_mod(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    with bpy.context.temp_override(object=ob, active_object=ob):
        bpy.ops.object.modifier_apply(modifier=m.name)


def elephant():
    """a standing stone elephant: body, head, trunk hanging and curling, fanned ears, column legs, fused by a voxel
    remesh into one carved surface; tusks, saddle pad and side cloths added on top (shoulder ~1.9 m)"""
    P = [prim('body', 'sphere', Vector((0, 0.15, 1.38)), (0.6, 0.98, 0.6)),
         prim('rump', 'sphere', Vector((0, 0.75, 1.28)), (0.52, 0.45, 0.5)),
         prim('head', 'sphere', Vector((0, -0.82, 1.68)), (0.46, 0.5, 0.52)),
         prim('brow', 'sphere', Vector((0, -0.9, 1.98)), (0.36, 0.34, 0.3))]
    n = 22
    for i in range(n + 1):                                   # trunk: down from the face, the tip curling forward
        t = i / n
        y = -1.18 - 0.12 * math.sin(t * math.pi * 0.8) - 0.18 * max(0, t - 0.8) / 0.2
        z = 1.55 - 1.3 * t + 0.12 * max(0, t - 0.82) / 0.18
        P.append(prim('trunk', 'sphere', Vector((0, y, z)), (1, 1, 1), r=0.2 - 0.1 * t))
    for sx in (-1, 1):
        P.append(prim('ear', 'sphere', Vector((sx * 0.48, -0.62, 1.66)), (0.07, 0.42, 0.5),
                      rot=Matrix.Rotation(sx * math.radians(-18), 4, 'Z')))
        for ly in (-0.42, 0.72):                             # legs, a little wider at the foot
            P.append(prim('leg', 'cyl', Vector((sx * 0.31, ly, 0.62)), (1, 1, 1), r=0.25, r2=0.21, depth=1.24))
    P.append(prim('tail', 'cyl', Vector((0, 1.18, 0.95)), (1, 1, 1), r=0.04, r2=0.07, depth=0.75))
    with bpy.context.temp_override(active_object=P[0], selected_editable_objects=P):
        bpy.ops.object.join()
    ob = P[0]; ob.name = 'elephant_body'
    apply_mod(ob, 'REMESH', mode='VOXEL', voxel_size=0.045)
    apply_mod(ob, 'SMOOTH', factor=0.6, iterations=6)
    parts = [ob]
    for sx in (-1, 1):                                       # tusks
        parts.append(cyl('tusk', Vector((sx * 0.2, -1.1, 1.42)), Vector((sx * 0.28, -1.5, 1.08)), 0.05, 8))
    parts.append(prim('pad', 'cyl', Vector((0, 0.15, 1.97)), (0.62, 0.62, 1), r=1.0, depth=0.08))     # saddle pad
    for sx in (-1, 1):                                       # cloths hanging down the flanks
        parts.append(prim('cloth', 'cyl', Vector((sx * 0.6, 0.15, 1.6)), (0.04, 0.55, 1), r=1.0, depth=0.62,
                          rot=Matrix.Rotation(sx * math.radians(-8), 4, 'Y')))
    ob = join('elephant', parts)
    for pl in ob.data.polygons: pl.use_smooth = True
    return ob


EL = elephant()
for ob in (W, G, EL):
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if tris > 9000:
        m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = 9000 / tris
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.object.modifier_apply(modifier='dec')
    zs = [v.co.z for v in ob.data.vertices]
    log(ob.name, 'height m', round(max(zs) - min(zs), 2), 'tris', sum(len(p.vertices) - 2 for p in ob.data.polygons))
for i, ob in enumerate((W, G, EL)): ob.location.x = (i - 1) * 2.4
for o in bpy.data.objects: o.select_set(o in (W, G, EL))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_materials='EXPORT',
                          export_animations=False, export_skins=False, export_morph=False)
log('exported', OUT, os.path.getsize(OUT))
if PREVIEW:
    cd = bpy.data.cameras.new('c'); cd.lens = 40
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam)
    cam.location = (1.5, -7.5, 2.0); cam.rotation_euler = (math.radians(84), 0, math.radians(10)); sc.camera = cam
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 4; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.68, 1)
    sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 1100; sc.render.resolution_y = 600
    sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'JPEG'
    sc.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True)
print('GUARDDONE')
