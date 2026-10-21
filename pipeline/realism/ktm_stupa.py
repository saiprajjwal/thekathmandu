# Boudhanath and Swayambhu: the harmika's painted eyes and the thirteen-stepped gilded spire.
#  - Eyes: on each face of the gilded harmika, the Buddha's eyes as they are painted: white almonds under heavy black
#    lids and arched brows, dark irises looking down, the third eye between the brows and, in place of a nose, the
#    curling sign (the Nepali numeral one) in vermilion outlined in black. Painted once into a texture
#    (numpy, 1024 x 512) and laid on a panel over each face, in front of the old modelled eyes.
#  - Spire: the thirteen steps to enlightenment as thirteen gilded rings stepped up the plain gilt pyramid.
# exec after ktm_pbr.py.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
OUT = os.path.join(ROOT, 'assets_src/pbr_web/StupaEyes_diff.jpg')
COLL = bpy.data.collections['WH_Landmarks']


def paint_eyes(W=1024, H=512):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    u = x / W; v = y / H                                     # v = 0 at the top
    gold = np.array([0.80, 0.60, 0.24], np.float32)
    img = np.ones((H, W, 3), np.float32) * gold
    img *= (0.92 + 0.08 * np.sin(u * 40 + v * 13))[..., None]          # a little unevenness in the leaf
    black = np.array([0.04, 0.035, 0.03], np.float32)
    white = np.array([0.95, 0.94, 0.9], np.float32)
    iris = np.array([0.08, 0.13, 0.32], np.float32)
    red = np.array([0.78, 0.12, 0.05], np.float32)

    def put(mask, col):
        img[mask] = col

    for cx in (0.28, 0.72):
        # brow: a thick arc
        dx = (u - cx) / 0.2; arc = 0.36 - 0.12 * (1 - dx ** 2)
        put((np.abs(dx) < 1) & (np.abs(v - arc) < 0.022 * (1.2 - 0.6 * np.abs(dx))), black)
        # eye: almond between an upper lid arc and a flatter lower line
        up = 0.52 - 0.13 * (1 - dx ** 2); lo = 0.6 + 0.02 * (1 - dx ** 2)
        inside = (np.abs(dx) < 1) & (v > up) & (v < lo)
        put(inside, white)
        # iris and pupil looking down
        r = np.hypot((u - cx) / 0.055, (v - 0.575) / 0.11)
        put(inside & (r < 1), iris); put(inside & (r < 0.45), black)
        # heavy upper lid and fine lower line
        put((np.abs(dx) < 1.04) & (np.abs(v - up) < 0.018), black)
        put((np.abs(dx) < 1.0) & (np.abs(v - lo) < 0.008), black)
        # the lid's tail at the outer corner
        side = 1 if cx > 0.5 else -1
        t = (u - (cx + side * 0.2)) * side
        put((t > 0) & (t < 0.05) & (np.abs(v - 0.52 + t * 0.5) < 0.012), black)
    # third eye between the brows
    r3 = np.hypot((u - 0.5) / 0.02, (v - 0.33) / 0.045)
    put(r3 < 1, black); put(r3 < 0.55, iris)
    # the curling sign below the eyes: a hooked question-mark shape in vermilion outlined in black
    a = np.hypot((u - 0.5) / 0.045, (v - 0.7) / 0.07)
    hook = (np.abs(a - 1) < 0.35) & ~((u > 0.5) & (v > 0.7))
    stem = (np.abs(u - 0.5) < 0.012) & (v > 0.76) & (v < 0.93)
    tail = np.hypot((u - 0.515) / 0.022, (v - 0.94) / 0.03) < 1
    shape = hook | stem | tail
    edge = np.zeros_like(shape)
    for dy, dx_ in ((-3, 0), (3, 0), (0, -3), (0, 3)):
        edge |= np.roll(np.roll(shape, dy, 0), dx_, 1)
    put(edge & ~shape, black); put(shape, red)
    rgba = np.concatenate([img[::-1], np.ones((H, W, 1), np.float32)], -1)   # Blender images start at the bottom
    im = bpy.data.images.get('StupaEyes_diff') or bpy.data.images.new('StupaEyes_diff', W, H)
    im.scale(W, H); im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw = OUT; im.file_format = 'JPEG'; im.save()
    return im


def eyes_material():
    m = bpy.data.materials.get('PBR_StupaEyes') or bpy.data.materials.new('PBR_StupaEyes')
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(p.outputs[0], o.inputs[0])
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = paint_eyes()
    nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.45; p.inputs['Metallic'].default_value = 0.35
    return m


def harmika(o):
    """the four faces of the harmika: from the white of the modelled eyes"""
    me = o.data; mw = o.matrix_world; nm = mw.to_3x3()
    wi = [i for i, m in enumerate(me.materials) if m and m.name in ('BDH_EyeWhite', 'BDH_EyeBlue', 'BDH_EyeBlack')]
    groups = {}
    for p in me.polygons:
        if p.material_index not in wi: continue
        n = (nm @ p.normal); n.z = 0
        if n.length < 0.5: continue
        n.normalize()
        k = (round(n.x), round(n.y))
        groups.setdefault(k, []).append((mw @ p.center, [mw @ me.vertices[i].co for i in p.vertices]))
    vs = [mw @ v.co for v in me.vertices]
    ez = [c.z for g in groups.values() for c, _ in g]
    zc = (min(ez) + max(ez)) / 2
    cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
    # the harmika's half width: furthest gilt/whitewash point at the eyes' height
    faces = []
    for k, g in groups.items():
        n = Vector((k[0], k[1], 0))
        front = max((p - Vector((cx, cy, p.z))).dot(n) for _, pts in g for p in pts)
        faces.append((n, front))
    half = max(f for _, f in faces)
    return Vector((cx, cy, 0)), faces, half, zc


def eyes(o, tag):
    c, faces, half, zc = harmika(o)
    m = eyes_material()
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    w = half * 1.9; h = w * 0.5
    for n, front in faces:
        a = Vector((-n.y, n.x, 0))
        p0 = c + n * (front + 0.004) + Vector((0, 0, zc))
        q = [p0 - a * w / 2 + Vector((0, 0, -h / 2)), p0 + a * w / 2 + Vector((0, 0, -h / 2)),
             p0 + a * w / 2 + Vector((0, 0, h / 2)), p0 - a * w / 2 + Vector((0, 0, h / 2))]
        f = bm.faces.new([bm.verts.new(x) for x in q])
        for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uvl].uv = uv
        f.normal_update()
        if f.normal.dot(n) < 0:
            f.normal_flip()
    name = o.name + '_Eyes'
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    e = bpy.data.objects.new(name, me); COLL.objects.link(e); e['hero'] = tag
    return dict(faces=len(faces), panel_m=round(w * 12, 1))


def rings(o, tag):
    """thirteen gilded rings stepped up the spire (the gilt pyramid between harmika and umbrella)"""
    me = o.data; mw = o.matrix_world
    gi = [i for i, m in enumerate(me.materials) if m and m.name == 'PBR_Gilt']
    c, faces, half, zc = harmika(o)
    pts = []
    for p in me.polygons:
        if p.material_index in gi:
            pts += [mw @ me.vertices[i].co for i in p.vertices]
    above = [p for p in pts if p.z > zc + 0.05]
    if not above: return None
    z0 = min(p.z for p in above); z1 = max(p.z for p in above)
    # the pyramid's half width by height: the widest point in each slice
    def hw_at(z):
        s = [max(abs(p.x - c.x), abs(p.y - c.y)) for p in above if abs(p.z - z) < (z1 - z0) / 20]
        return max(s) if s else None
    zb, zt = z0, z0 + (z1 - z0) * 0.62                      # the stepped cone: the rest is the crown and finial
    bm = bmesh.new()
    for k in range(13):
        za = zb + (zt - zb) * k / 13; zh = (zt - zb) / 13
        w = hw_at(za + zh * 0.3)
        if not w: continue
        r = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((c.x, c.y, za + zh * 0.32)) @ Matrix.Diagonal((2 * w + 0.012, 2 * w + 0.012, zh * 0.45, 1)), verts=r['verts'])
    name = o.name + '_Rings'
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me2 = bpy.data.meshes.new(name); bm.to_mesh(me2); bm.free(); me2.materials.append(bpy.data.materials['PBR_Gilt'])
    r = bpy.data.objects.new(name, me2); COLL.objects.link(r); r['hero'] = tag
    return dict(z=[round(zb, 2), round(zt, 2)])


def build():
    out = {}
    for n, tag in (('BDH_Stupa', 'boudha'), ('SWY_Stupa', 'swayambhu')):
        o = bpy.data.objects[n]
        out[n] = dict(eyes=eyes(o, tag), rings=rings(o, tag))
    return out
