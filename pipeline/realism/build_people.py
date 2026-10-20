# Realistic townspeople for the web: MakeHuman/MPFB CC0 bodies, skins, hair and clothes on the game-engine rig,
# with a hand-keyed walk cycle (in place). Exports one GLB with every character and its "walk" action.
#   Blender -b --python build_people.py -- <out.glb> [preview.jpg]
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


# Kathmandu street: everyday clothes, South / East Asian features
PEOPLE = [
    dict(id='m_young', g=1.0, y=24, w=0.45, h=0.47, race=(0.15, 0.55, 0.30), skin='young_asian_male', hair='short02', brow='eyebrow001',
         clothes=['elvs_crude_t-shirt_male', 'cortu_cargo_pants', 'shoes01']),
    dict(id='m_mid', g=1.0, y=42, w=0.55, h=0.45, race=(0.20, 0.45, 0.35), skin='middleage_asian_male', hair='short04', brow='eyebrow002',
         clothes=['male_casualsuit02', 'shoes02']),
    dict(id='m_old', g=1.0, y=66, w=0.45, h=0.40, race=(0.15, 0.55, 0.30), skin='old_asian_male', hair='short01', brow='eyebrow003',
         clothes=['namuhekam_male_polo_shirt', 'toigo_wool_pants', 'shoes03']),
    dict(id='m_work', g=1.0, y=33, w=0.50, h=0.50, race=(0.25, 0.40, 0.35), skin='middleage_asian_male', hair='short03', brow='eyebrow001',
         clothes=['male_worksuit01', 'toigo_ankle_boots_male']),
    dict(id='f_kurta', g=0.0, y=29, w=0.48, h=0.45, race=(0.20, 0.35, 0.45), skin='cutoff3d_indian_female_skin', hair='braid01', brow='eyebrow010',
         clothes=['toigo_shift_dress', 'toigo_harem_pants', 'toigo_flats']),
    dict(id='f_mid', g=0.0, y=48, w=0.58, h=0.40, race=(0.20, 0.50, 0.30), skin='middleage_asian_female', hair='rehmanpolanski_hair_bun_brown', brow='eyebrow011',
         clothes=['toigo_fisherman_sweater', 'toigo_long_full_skirt', 'toigo_ballet_flats']),
    dict(id='f_young', g=0.0, y=21, w=0.42, h=0.48, race=(0.15, 0.55, 0.30), skin='young_asian_female', hair='ponytail01', brow='eyebrow010',
         clothes=['joepal_crude_t-shirt_female', 'cortu_cargo_pants', 'toigo_flats']),
    dict(id='f_dress', g=0.0, y=36, w=0.50, h=0.44, race=(0.20, 0.40, 0.40), skin='callharvey3d_midtoned_female', hair='long01', brow='eyebrow012',
         clothes=['toigo_halter_dress_midi', 'toigo_harem_pants', 'toigo_ballet_flats']),
]

for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
sc.render.fps = 30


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


# ------------------------------------------------------------------ walk cycle
N = 32  # frames per cycle (30 fps -> 1.07 s, ~112 steps a minute)


def bump(pv, c, w):
    d = (pv - c + 0.5) % 1.0 - 0.5
    return math.exp(-(d / w) ** 2)


def leg(pv):
    """sagittal angles (degrees) for one leg at phase pv (0 = heel strike)"""
    hip = 8 + 22 * math.cos(2 * math.pi * pv)                         # + = flexed forward
    knee = 4 + 14 * bump(pv, 0.13, 0.08) + 58 * bump(pv, 0.73, 0.11)  # + = flexed
    ankle = (-6 * bump(pv, 0.05, 0.05) + 9 * bump(pv, 0.42, 0.14)
             - 18 * bump(pv, 0.62, 0.06) + 4 * bump(pv, 0.85, 0.10))  # + = dorsiflexion (toes up)
    toe = 25 * bump(pv, 0.58, 0.06)
    return hip, knee, ankle, toe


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


def animate(rig, phase0=0.0, idle=False, frames=None):
    NN = frames or N
    idle_bend = 6 if idle else 0
    arms = []
    pbs = rig.pose.bones
    get = lambda *names: next((pbs[n] for n in names if n in pbs), None)
    B = {k: get(*v) for k, v in {
        'pelvis': ('pelvis',), 'sp1': ('spine_01',), 'sp2': ('spine_02',), 'sp3': ('spine_03',), 'neck': ('neck_01',), 'head': ('head',),
        'th_l': ('thigh_l',), 'th_r': ('thigh_r',), 'ca_l': ('calf_l',), 'ca_r': ('calf_r',), 'ft_l': ('foot_l',), 'ft_r': ('foot_r',),
        'ba_l': ('ball_l',), 'ba_r': ('ball_r',), 'ua_l': ('upperarm_l',), 'ua_r': ('upperarm_r',), 'la_l': ('lowerarm_l',), 'la_r': ('lowerarm_r',),
        'cl_l': ('clavicle_l',), 'cl_r': ('clavicle_r',), 'ha_l': ('hand_l',), 'ha_r': ('hand_r',)}.items()}
    missing = [k for k, v in B.items() if v is None]
    if missing: log('missing bones', rig.name, missing, list(pbs.keys())[:30])
    # how far each upper arm must come down from the rest pose to hang at the side (~8 deg out from the body)
    lower = {}
    for s, sign in (('l', 1), ('r', -1)):
        pb = B['ua_' + s]
        d = (pb.bone.tail_local - pb.bone.head_local).normalized()
        cur = math.degrees(math.atan2(-d.z, abs(d.x)))   # degrees below horizontal
        lower[s] = sign * (82 - cur)
    X = (1, 0, 0); Y = (0, 1, 0); Z = (0, 0, 1)
    # MakeHuman faces -Y: flexing a limb forward is a negative rotation about +X
    act = bpy.data.actions.new(rig.name + ('_idle' if idle else '_walk'))
    rig.animation_data_create(); rig.animation_data.action = act
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    for f in range(NN + 1):
        t = (f / NN + phase0) % 1.0
        sc.frame_set(f)
        for s, off, sign in (('l', 0.0, 1), ('r', 0.5, -1)):
            hip, knee, ankle, toe = leg((t + off) % 1.0)
            if idle:
                hip, knee, ankle, toe = 1.5 + off * 2, 3, -1, 0
            set_rot(B['th_' + s], ax(Z, sign * 2) @ ax(X, -hip))
            set_rot(B['ca_' + s], ax(X, knee))
            set_rot(B['ft_' + s], ax(X, ankle))
            if B['ba_' + s]: set_rot(B['ba_' + s], ax(X, -toe))
            # arms swing against the same-side leg; elbows a little bent, more on the forward swing
            sw = 16 * math.cos(2 * math.pi * ((t + off) % 1.0) + math.pi)
            if idle: sw = 1.5 * math.sin(2 * math.pi * t) - 2
            set_rot(B['ua_' + s], ax(X, -sw) @ ax(Y, lower[s]))
            if B['cl_' + s]: set_rot(B['cl_' + s], ax(Y, sign * 4))
            flex = math.radians(12 + 10 * max(0, sw) / 16 + idle_bend)
            fore = ax(X, -sw) @ Vector((sign * 0.10, -math.sin(flex), -math.cos(flex)))
            arms.append((B['la_' + s], fore.normalized(), B['ha_' + s], sign))
        bpy.context.view_layer.update()
        for la, fore, ha, sign in arms:
            aim(la, fore)
            if ha:
                bpy.context.view_layer.update()
                aim(ha, (fore + Vector((sign * 0.05, 0.05, 0))).normalized())
        arms.clear()
        w = 2 * math.pi * t
        pel = B['pelvis']
        pel.location = (0, 0, 0)
        # bob: lowest at heel strike, highest at mid stance; pelvis turns with the forward leg and drops on swing
        set_rot(pel, ax(Z, 5 * math.cos(w)) @ ax(Y, 3 * math.sin(w)) @ ax(X, -3))
        bob = 0.018 * (0.5 - 0.5 * math.cos(2 * w)) - 0.012
        if idle:
            set_rot(pel, ax(Y, 1.2 * math.sin(w)) @ ax(Z, 2)); bob = 0.002 * math.sin(2 * w)
        # pelvis bone axes vary; move it in armature space
        r = rest_q(pel)
        pel.location = r.inverted() @ Vector((0, 0, bob))
        set_rot(B['sp1'], ax(Z, -2 * math.cos(w)))
        set_rot(B['sp2'], ax(Z, -2.5 * math.cos(w)) @ ax(X, 2))
        set_rot(B['sp3'], ax(Z, -2 * math.cos(w)))
        set_rot(B['neck'], ax(Z, 2 * math.cos(w)) @ ax(X, -2))
        set_rot(B['head'], ax(Z, 2.5 * math.cos(w)) @ ax(Y, -1.5 * math.sin(w)))
        for pb in rig.pose.bones:
            if pb.rotation_mode == 'QUATERNION':
                pb.keyframe_insert('rotation_quaternion', frame=f)
        pel.keyframe_insert('location', frame=f)
    rig.animation_data.action = None
    tr = rig.animation_data.nla_tracks.new(); tr.name = act.name
    tr.strips.new(act.name, 0, act)
    for fc in (act.fcurves if hasattr(act, 'fcurves') else []):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    return act


BUDGET = {'Proxymeshes': 7000, 'Clothes': 3200, 'Hair': 3500}


def decimate(rig, bm):
    for ch in rig.children_recursive:
        if ch.type != 'MESH' or ch == bm: continue
        n = sum(len(pp.vertices) - 2 for pp in ch.data.polygons)
        nm = ch.name.lower()
        kind = 'Hair' if any(k in nm for k in ('hair', 'braid', 'ponytail', 'bob', 'short0', 'long0', 'bun')) else \
               'Proxymeshes' if ('generic' in nm or 'proxy' in nm or 'body' in nm) else \
               None if any(k in nm for k in ('eye', 'brow', 'lash', 'teeth', 'tongue')) else 'Clothes'
        if kind and n > BUDGET[kind]:
            m = ch.modifiers.new('web', 'DECIMATE'); m.ratio = BUDGET[kind] / n; m.use_collapse_triangulate = True
            ch.modifiers.move(len(ch.modifiers) - 1, 0)
        log('mesh', ch.name, n, kind)


rigs = []
for i, spec in enumerate(PEOPLE):
    try:
        rig, bm = build(spec, (i - len(PEOPLE) / 2) * 0.8)
        animate(rig, phase0=0.0)
        animate(rig, idle=True, frames=64)
        decimate(rig, bm)
        rigs.append((rig, bm, spec))
        log('built', spec['id'])
    except Exception:
        log('FAILED', spec['id'], traceback.format_exc())

sc.frame_start = 0; sc.frame_end = N

# export: rigs and their meshes, not the hidden base meshes
for o in bpy.context.view_layer.objects: o.select_set(False)
tris = {}
for rig, bm, spec in rigs:
    rig.location.x = 0
    rig.select_set(True)
    n = 0
    for ch in rig.children_recursive:
        if ch.type == 'MESH' and ch != bm:
            ch.select_set(True)
            n += sum(len(pp.vertices) - 2 for pp in ch.data.polygons)
    tris[spec['id']] = n
bpy.context.view_layer.objects.active = rigs[0][0]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True,
                          export_animations=True, export_skins=True, export_morph=False, export_def_bones=True,
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_range=False,
                          export_image_format='JPEG', export_image_quality=85, export_materials='EXPORT',
                          export_texcoords=True, export_normals=True, export_cameras=False, export_lights=False)
log('exported', OUT, os.path.getsize(OUT), tris)

if PREVIEW:
    for i, (rig, bm, spec) in enumerate(rigs): rig.location.x = (i - len(rigs) / 2 + 0.5) * 0.75
    for rig, bm, spec in rigs:
        rig.animation_data.nla_tracks[0].mute = False; rig.animation_data.nla_tracks[1].mute = True
    sc.frame_set(6)
    cd = bpy.data.cameras.new('c'); cd.lens = 50
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam)
    cam.location = (0.3, -9.5, 1.25); cam.rotation_euler = (math.radians(88), 0, 0); sc.camera = cam
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 4; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (0.55, 0.6, 0.68, 1); bg.inputs[1].default_value = 1.0
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = 1600; sc.render.resolution_y = 600
    sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'JPEG'
    sc.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    log('preview', PREVIEW)
json.dump(LOG, open(OUT + '.log.json', 'w'), indent=1)
print('PEOPLEDONE')
