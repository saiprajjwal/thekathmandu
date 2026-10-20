# Shiva and Parvati at the window of the Shiva-Parvati house, Kathmandu Durbar Square: the carved and painted
# pair lean on the window rail and look out over the square. Built as life-size MakeHuman/MPFB CC0 figures,
# posed (forearms on the rail, leaning out, heads turned to the square), deformation applied, static GLB in metres,
# facing -Y, feet at z = 0. Shiva on the viewer's left.
#   Blender -b --python build_figures.py -- <out.glb> [preview.jpg]
import bpy, math, os, sys, json, traceback
from mathutils import Matrix, Quaternion, Vector
import addon_utils
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
import bl_ext.user_default.mpfb  # noqa: F401 (sets MPFB's package context)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; PREVIEW = args[1] if len(args) > 1 else None
UD = LocationService.get_user_data()
SD = LocationService.get_mpfb_data()
LOG = []


def log(*a):
    print('[people]', *a, flush=True); LOG.append(' '.join(map(str, a)))


def p(kind, name, ext):
    for base in (UD, SD):
        f = os.path.join(base, kind, name, f'{name}.{ext}')
        if os.path.exists(f): return f
    raise FileNotFoundError(f'{kind}/{name}.{ext}')


def age(years):  # MakeHuman: 0.5 = 25 years, 1.0 = 90
    return 0.5 + (years - 25) / 65 * 0.5 if years >= 25 else 0.1875 + (years - 11) / 14 * 0.3125


def build(spec, x):
    a, as_, c = spec['race'][0], spec['race'][1], spec['race'][2]
    macro = {'gender': spec['g'], 'age': age(spec['y']), 'muscle': 0.5, 'weight': spec['w'], 'proportions': 0.55,
             'height': spec['h'], 'cupsize': 0.5, 'firmness': 0.5, 'race': {'african': a, 'asian': as_, 'caucasian': c}}
    bm = HumanService.create_human(macro_detail_dict=macro, feet_on_ground=True, scale=0.1)
    bm.name = spec['id'] + '_basemesh'
    rig = HumanService.add_builtin_rig(bm, 'game_engine', import_weights=True)
    rig.name = spec['id']
    proxy_name = 'male_generic' if spec['g'] > 0.5 else 'female_generic'
    proxy = HumanService.add_mhclo_asset(p('proxymeshes', proxy_name, 'proxy'), bm, asset_type='Proxymeshes', material_type='MAKESKIN')
    HumanService.set_character_skin(p('skins', spec['skin'], 'mhmat'), bm, bodyproxy=proxy, skin_type='MAKESKIN', material_instances=False)
    HumanService.add_mhclo_asset(p('eyes', 'low-poly', 'mhclo'), bm, asset_type='Eyes', material_type='MAKESKIN')
    HumanService.add_mhclo_asset(p('eyebrows', spec['brow'], 'mhclo'), bm, asset_type='Eyebrows', material_type='MAKESKIN')
    HumanService.add_mhclo_asset(p('hair', spec['hair'], 'mhclo'), bm, asset_type='Hair', material_type='MAKESKIN')
    for cl in spec['clothes']:
        HumanService.add_mhclo_asset(p('clothes', cl, 'mhclo'), bm, asset_type='Clothes', material_type='MAKESKIN')
    rig.location.x = x
    bm.hide_render = True; bm.hide_set(True)
    return rig, bm


def rest_q(pb):
    return pb.bone.matrix_local.to_quaternion()


def set_rot(pb, q_arm):
    """rotation given in armature rest space -> pose bone local"""
    r = rest_q(pb)
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = r.inverted() @ q_arm @ r


def aim(pb, d_des):
    """turn a posed bone (armature space, about its head) so it points along d_des"""
    d_cur = (pb.tail - pb.head).normalized()
    q = d_cur.rotation_difference(d_des)
    h = pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix


def ax(axis, deg):
    return Quaternion(Vector(axis), math.radians(deg))



FIG = [
    dict(id='shiva', g=1.0, y=32, w=0.5, h=0.55, race=(0.2, 0.45, 0.35), skin='middleage_asian_male',
         hair='rehmanpolanski_hair_bun_brown', brow='eyebrow002', clothes=['wdg_mycenaean_tunic'], tint={'tunic': (0.93, 0.62, 0.20)},
         mult={'body': (0.80, 0.64, 0.52), 'bun': (0.30, 0.26, 0.24), 'eyebrow': (0.4, 0.35, 0.3)}, x=-0.32, turn=8),
    dict(id='parvati', g=0.0, y=28, w=0.48, h=0.45, race=(0.2, 0.35, 0.45), skin='cutoff3d_indian_female_skin',
         hair='braid01', brow='eyebrow010', clothes=['toigo_keyhole_neck_dress'], tint={'dress': (0.62, 0.08, 0.07)},
         mult={'body': (0.86, 0.72, 0.62), 'braid': (0.35, 0.3, 0.28)}, x=0.32, turn=-10),
]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
X = (1, 0, 0); Y = (0, 1, 0); Z = (0, 0, 1)


def colorize(mat, rgb, multiply=False):
    """recolour a texture: dye (keep its light and weave, flatten its print) or multiply (warm a skin, darken hair)"""
    import numpy as np
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB':
            im = n.image; w, h = im.size
            a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4)
            if multiply:
                a[:, :3] = np.clip(a[:, :3] * np.array(rgb, np.float32), 0, 1)
            else:
                lum = (a[:, :3] * np.array([0.3, 0.59, 0.11], np.float32)).sum(1, keepdims=True)
                m = max(float(lum.mean()), 1e-3)
                lum = m + (lum - m) * 0.3          # keep the weave, lose the printed pattern
                a[:, :3] = np.clip(lum / m * np.array(rgb, np.float32), 0, 1)
            new = bpy.data.images.new(im.name + '_dyed', w, h, alpha=True); new.pixels.foreach_set(a.ravel())
            new.pack(); n.image = new
            return True
    return False


def pose(rig, spec):
    pbs = rig.pose.bones
    for pb in pbs: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0)
    # lean out over the rail, turn a little towards the other figure, look down at the square
    set_rot(pbs['spine_01'], ax(X, 5)); set_rot(pbs['spine_02'], ax(X, 5) @ ax(Z, spec['turn'] * 0.4))
    set_rot(pbs['spine_03'], ax(X, 5) @ ax(Z, spec['turn'] * 0.4))
    set_rot(pbs['neck_01'], ax(X, 6)); set_rot(pbs['head'], ax(X, 10) @ ax(Z, spec['turn']))
    bpy.context.view_layer.update()
    for s, sign in (('l', 1), ('r', -1)):
        aim(pbs['upperarm_' + s], Vector((sign * 0.16, -0.30, -0.94)).normalized()); bpy.context.view_layer.update()
        aim(pbs['lowerarm_' + s], Vector((-sign * 0.22, -0.80, -0.56)).normalized()); bpy.context.view_layer.update()
        aim(pbs['hand_' + s], Vector((-sign * 0.35, -0.92, -0.18)).normalized()); bpy.context.view_layer.update()


out = []
for spec in FIG:
    rig, bm = build(spec, spec['x'])
    for ch in rig.children_recursive:
        if ch.type == 'MESH' and ch != bm:
            for m in ch.data.materials:
                for k, rgb in spec['tint'].items():
                    if m and k in m.name.lower(): log('dyed', m.name, colorize(m, rgb))
                for k, rgb in spec.get('mult', {}).items():
                    if m and k in m.name.lower(): log('toned', m.name, colorize(m, rgb, True))
    pose(rig, spec)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for ch in list(rig.children_recursive):
        if ch.type != 'MESH' or ch == bm: continue
        me = bpy.data.meshes.new_from_object(ch.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        ob = bpy.data.objects.new(spec['id'] + '_' + ch.name.split('.')[-1], me)
        ob.matrix_world = ch.matrix_world.copy()
        sc.collection.objects.link(ob); out.append(ob)
    log('posed', spec['id'])
for o in list(bpy.data.objects):
    if o not in out: bpy.data.objects.remove(o)
for o in out: o.select_set(True)
bpy.context.view_layer.objects.active = out[0]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_skins=False,
                          export_animations=False, export_morph=False, export_image_format='JPEG', export_materials='EXPORT')
log('exported', OUT, os.path.getsize(OUT), sum(len(o.data.polygons) for o in out))
if PREVIEW:
    cd = bpy.data.cameras.new('c'); cd.lens = 70
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam)
    cam.location = (0, -4.2, 1.3); cam.rotation_euler = (math.radians(88), 0, 0); sc.camera = cam
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 4; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.68, 1)
    sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 1000; sc.render.resolution_y = 700
    sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'JPEG'
    sc.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True)
print('FIGDONE')
