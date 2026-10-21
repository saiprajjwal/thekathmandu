# Realism pass: PBR materials from Poly Haven CC0 scans, real-world-scale UVs, hero tagging.
# exec(open(path).read()) inside Blender; then call build_materials() and apply_hero(...)
import bpy, bmesh, os, numpy as np
from mathutils import Vector

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
PH = os.path.join(ROOT, 'assets_src/polyhaven')
OUTTEX = os.path.join(ROOT, 'assets_src/pbr_web')
os.makedirs(OUTTEX, exist_ok=True)
UNIT_M = 12.0

# name: (poly haven id, texture size m, tint rgb, saturation, ao strength, roughness gain, metal)
# name: (poly haven id, texture size m, target mean sRGB colour, saturation, ao strength, roughness gain, metal)
# the target is the typical average colour of the real surface (weathered Newar brick, old paving, smoke-dark timber)
SPEC = {
    'PBR_NewarBrick':   ('red_brick', 1.4, (0.60, 0.38, 0.28), 0.90, 0.55, 1.0, 0),
    'PBR_PlinthBrick':  ('red_bricks_04', 2.5, (0.56, 0.36, 0.26), 0.85, 0.55, 1.0, 0),
    'PBR_TempleTile':   ('clay_roof_tiles', 3.0, (0.33, 0.26, 0.22), 0.55, 0.65, 1.0, 0),
    'PBR_Timber':       ('weathered_brown_planks', 1.8, (0.29, 0.20, 0.14), 0.75, 0.60, 1.0, 0),
    'PBR_CarvedWood':   ('rough_wood', 0.6, (0.25, 0.17, 0.12), 0.80, 0.80, 0.95, 0),
    'PBR_PaintedWood':  ('rough_wood', 0.6, (0.46, 0.15, 0.11), 0.90, 0.70, 0.9, 0),
    'PBR_LimePlaster':  ('white_plaster_rough_02', 1.0, (0.80, 0.76, 0.68), 0.50, 0.5, 1.0, 0),
    'PBR_Paving':       ('herringbone_brick', 1.8, (0.48, 0.36, 0.28), 0.75, 0.55, 1.0, 0),
    'PBR_PalaceWhite':  ('white_plaster_rough_02', 1.0, (0.84, 0.83, 0.79), 0.40, 0.5, 1.0, 0),
    'PBR_Whitewash':    ('white_plaster_rough_02', 2.5, (0.90, 0.89, 0.86), 0.20, 0.25, 1.0, 0),   # stupa domes and terraces
    'PBR_PalaceCream':  ('white_plaster_rough_02', 1.0, (0.82, 0.74, 0.58), 0.50, 0.5, 1.0, 0),
    'PBR_Stone':        ('granite_wall', 1.9, (0.46, 0.44, 0.41), 0.50, 0.65, 1.0, 0),
    'PBR_DarkStone':    ('granite_wall', 1.9, (0.20, 0.19, 0.18), 0.40, 0.65, 0.9, 0),
}
# untextured but physically sensible metals / glass
PLAIN = {
    'PBR_Brass':  ((0.62, 0.43, 0.17), 0.38, 1.0),
    'PBR_Gilt':   ((0.83, 0.60, 0.22), 0.30, 1.0),
    'PBR_Sindoor': ((0.62, 0.10, 0.04), 0.65, 0.0),   # vermilion powder caked on stone
    'PBR_BhairavPaint': ((0.07, 0.08, 0.12), 0.45, 0.0),
}
# old material -> new
MAP = {
    'Knit_DarkWood': 'PBR_Timber', 'Knit_Fringe': 'PBR_Timber', 'Window_Carved': 'PBR_CarvedWood',
    'Strut_Figure': 'PBR_CarvedWood', 'Door_Leaf': 'PBR_CarvedWood', 'Knit_RedWood': 'PBR_PaintedWood',
    'Torana_Red': 'PBR_PaintedWood', 'Knit_BrickRed': 'PBR_NewarBrick', 'Knit_NewarBrick': 'PBR_NewarBrick',
    'Knit_NewarBrick2': 'PBR_NewarBrick', 'Knit_Plaster': 'PBR_NewarBrick', 'Knit_DurbarPave': 'PBR_Paving', 'Knit_TempleRoof': 'PBR_TempleTile',
    'Door_Step': 'PBR_PlinthBrick', 'Strut_Aureole': 'PBR_Gilt', 'Gold_Leaf': 'PBR_Gilt', 'Gold': 'PBR_Gilt',
    'PSP_Brass': 'PBR_Brass', 'Knit_PalaceWhite': 'PBR_PalaceWhite', 'Knit_PalaceShade': 'PBR_PalaceWhite',
    'Knit_Cream': 'PBR_PalaceCream', 'Knit_KrishnaStone': 'PBR_Stone', 'Knit_StoneGrey': 'PBR_Stone',
    'Knit_SteleStone': 'PBR_DarkStone', 'Knit_StoneWhite': 'PBR_Stone', 'Knit_StoneWhite2': 'PBR_Stone',
    'Knit_Sindoor': 'PBR_Sindoor', 'Knit_Bhairav': 'PBR_BhairavPaint',
}


def _img(path, colorspace):
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = colorspace
    return im


def _px(im):
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)


def bake_diffuse(name, pid, tint, sat, ao_k):
    """tint, desaturate and bake ambient occlusion into the colour map (saved as JPEG for the web)"""
    out = os.path.join(OUTTEX, f'{name}_diff.jpg')
    d = _px(_img(os.path.join(PH, pid, 'diff_1k.jpg'), 'sRGB'))
    rgb = d[..., :3]
    ao = _px(_img(os.path.join(PH, pid, 'ao_1k.jpg'), 'Non-Color'))[..., :1]
    rgb = rgb * (1 - ao_k + ao_k * ao)
    lum = (rgb * np.array([0.3, 0.59, 0.11], np.float32)).sum(-1, keepdims=True)
    rgb = lum + (rgb - lum) * sat
    # scale each channel so the map's average matches the typical colour of the real surface
    rgb = np.clip(rgb * (np.array(tint, np.float32) / np.maximum(rgb.reshape(-1, 3).mean(0), 1e-3)), 0, 1)
    h, w = rgb.shape[:2]
    im = bpy.data.images.get(name + '_diff') or bpy.data.images.new(name + '_diff', w, h)
    im.scale(w, h)
    px = np.concatenate([rgb, np.ones((h, w, 1), np.float32)], -1)
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw = out; im.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 88
    im.save()
    im.colorspace_settings.name = 'sRGB'
    return im


def make_mat(name):
    pid, size, tint, sat, ao_k, rg, metal = SPEC[name]
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); o.location = (400, 0)
    p = nt.nodes.new('ShaderNodeBsdfPrincipled'); p.location = (100, 0)
    nt.links.new(p.outputs[0], o.inputs[0])
    dif = nt.nodes.new('ShaderNodeTexImage'); dif.location = (-400, 200)
    dif.image = bake_diffuse(name, pid, tint, sat, ao_k)
    nt.links.new(dif.outputs['Color'], p.inputs['Base Color'])
    ro = nt.nodes.new('ShaderNodeTexImage'); ro.location = (-400, -100)
    ro.image = _img(os.path.join(PH, pid, 'rough_1k.jpg'), 'Non-Color')
    nt.links.new(ro.outputs['Color'], p.inputs['Roughness'])
    no = nt.nodes.new('ShaderNodeTexImage'); no.location = (-400, -400)
    no.image = _img(os.path.join(PH, pid, 'nor_gl_1k.jpg'), 'Non-Color')
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.location = (-100, -400)
    nt.links.new(no.outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Metallic'].default_value = metal
    m['tex_m'] = size
    m.diffuse_color = (*tint, 1)
    return m


def make_plain(name):
    col, rough, metal = PLAIN[name]
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    m['tex_m'] = 1.0
    return m


def build_materials():
    for n in SPEC: make_mat(n)
    for n in PLAIN: make_plain(n)
    return sorted(list(SPEC) + list(PLAIN))


def world_uv(ob, override_size=None):
    """face-aligned planar UVs in metres / texture size: courses run along walls and along roof eaves"""
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me)
    uvl = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap')
    mw = ob.matrix_world
    nmat = mw.to_3x3().inverted().transposed()
    up = Vector((0, 0, 1))
    for f in bm.faces:
        m = me.materials[f.material_index] if len(me.materials) else None
        size = override_size or (m.get('tex_m', 1.0) if m else 1.0)
        n = (nmat @ f.normal).normalized()
        if abs(n.z) > 0.97:
            t = Vector((1, 0, 0)); b = Vector((0, 1, 0))
        else:
            t = up.cross(n).normalized(); b = n.cross(t).normalized()
        k = UNIT_M / size
        for l in f.loops:
            p = mw @ l.vert.co
            l[uvl].uv = (p.dot(t) * k, p.dot(b) * k)
    bm.to_mesh(me); bm.free()
    # glTF exports the active render UV map
    me.uv_layers.active = me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render = True


def descendants(o):
    out = []
    for c in o.children:
        out.append(c); out += descendants(c)
    return out


def apply_hero(hero_id, objs, retire_patterns=()):
    retired, changed = [], 0
    rep = bpy.data.collections.get('KTM_ReplacedGeneric')
    for o in objs:
        if o.type != 'MESH':
            continue
        if any(p in o.name for p in retire_patterns):
            for c in list(o.users_collection): c.objects.unlink(o)
            rep.objects.link(o); retired.append(o.name); continue
        for s in o.material_slots:
            if s.material and s.material.name in MAP:
                new = MAP[s.material.name]
                if new == 'PBR_NewarBrick' and ('Plinth' in o.name or 'Step' in o.name):
                    new = 'PBR_PlinthBrick'
                s.material = bpy.data.materials[new]; changed += 1
        world_uv(o)
        o['hero'] = hero_id
    return dict(changed=changed, retired=retired)
