# Kaal Bhairav, Hanuman Dhoka: the cartoon figure (sphere head, box arms, 11 m stele) replaced by a high relief
# built from a photograph of the real statue (Wikimedia Commons "Image basantapur.JPG", Shulav Neupane,
# CC BY-SA 3.0; the two visitors in front of it filled from the mirrored half of the relief): the photo is the
# colour, a hand-drawn depth map of the god's body, head, crown, six arms, sword and skull disc gives the carving its
# volume. Around it, at real size: the stone pier, the canopy with its red valance and three white spires, the
# two-step plinth and the iron railing. exec after ktm_pbr.py.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
TEX = ROOT + '/assets_src/bhairav/bh_fill.jpg'
HGT = ROOT + '/assets_src/bhairav/bh_height16.png'
U = 1 / 12                                   # metres -> units
REP = bpy.data.collections['KTM_ReplacedGeneric']
COLL = bpy.data.collections['WH_Landmarks']
kb = bpy.data.objects['KaalBhairav']
M = kb.matrix_world.copy()                   # local frame: front is -Y


def new_obj(name, bm, mats):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(bpy.data.materials[m])
    ob = bpy.data.objects.new(name, me); COLL.objects.link(ob)
    ob['hero'] = 'durbar'
    return ob


def box(bm, x0, x1, y0, y1, z0, z1, mi=0, extra=Matrix()):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = M @ extra @ Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def cyl(bm, x, y, z0, z1, r0, r1, seg=16, mi=0):
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=z1 - z0)
    for v in r['verts']:
        v.co = M @ Vector((x + v.co.x, y + v.co.y, (z0 + z1) / 2 + v.co.z))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def relief_material():
    m = bpy.data.materials.get('PBR_BhairavRelief') or bpy.data.materials.new('PBR_BhairavRelief')
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(p.outputs[0], o.inputs[0])
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(TEX, check_existing=True)
    nt.links.new(im.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.72
    return m


def relief(Wm=3.75, Hm=4.4, z_base=0.5, y_face=0.6, nx=190, ny=222):
    """the photo on a displaced grid, carving towards the viewer (-Y)"""
    img = bpy.data.images.load(HGT, check_existing=True); img.colorspace_settings.name = 'Non-Color'
    w, h = img.size
    px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px)
    hm = px.reshape(h, w, 4)[..., 0] * 0.6        # metres (stored as /0.6), Blender images are bottom-up
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    verts = []
    for j in range(ny):
        row = []
        for i in range(nx):
            u, v = i / (nx - 1), j / (ny - 1)
            d = hm[min(int(v * (h - 1)), h - 1), min(int(u * (w - 1)), w - 1)]
            row.append(bm.verts.new(M @ Vector(((u - 0.5) * Wm * U, (y_face - d) * U, (z_base + v * Hm) * U))))
        verts.append(row)
    for j in range(ny - 1):
        for i in range(nx - 1):
            f = bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uvl].uv = (a / (nx - 1), b / (ny - 1))
    ob = new_obj('KB_Relief', bm, [])
    ob.data.materials.append(relief_material())
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = 16000 / len(ob.data.polygons)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear(); ob.data = me
    return ob


def shrine():
    Wp, Dp, Hp = 4.7, 1.3, 5.25         # stone pier around the relief (m)
    bm = bmesh.new()
    # two-step plinth
    box(bm, -3.0 * U, 3.0 * U, -2.4 * U, 1.6 * U, 0, 0.25 * U)
    box(bm, -2.7 * U, 2.7 * U, -1.6 * U, 1.5 * U, 0.25 * U, 0.5 * U)
    # pier: back block and the two jambs either side of the relief
    box(bm, -Wp / 2 * U, Wp / 2 * U, 0.62 * U, (0.62 + Dp) * U, 0.5 * U, Hp * U)
    box(bm, -Wp / 2 * U, -3.75 / 2 * U, 0.35 * U, 0.7 * U, 0.5 * U, Hp * U)
    box(bm, 3.75 / 2 * U, Wp / 2 * U, 0.35 * U, 0.7 * U, 0.5 * U, Hp * U)
    # canopy slab
    box(bm, -2.75 * U, 2.75 * U, 0.05 * U, 2.1 * U, Hp * U, (Hp + 0.28) * U)
    stone = new_obj('KB_Shrine', bm, ['PBR_Stone'])
    world_uv(stone)
    # red valance under the canopy edge and the three white spires on top
    bm = bmesh.new()
    box(bm, -2.72 * U, 2.72 * U, 0.02 * U, 0.08 * U, (Hp - 0.38) * U, Hp * U, 0)
    for s in (-1, 1):
        box(bm, s * 2.66 * U - 0.03 * U, s * 2.66 * U + 0.03 * U, 0.05 * U, 2.05 * U, (Hp - 0.38) * U, Hp * U, 0)
    for k, x in enumerate((-1.6, 0.0, 1.6)):
        tall = 1.45 if k == 1 else 1.15
        z = Hp + 0.28
        cyl(bm, x * U, 1.05 * U, z * U, (z + 0.22) * U, 0.42 * U, 0.38 * U, mi=1)
        cyl(bm, x * U, 1.05 * U, (z + 0.22) * U, (z + 0.22 + tall * 0.55) * U, 0.34 * U, 0.16 * U, mi=1)
        cyl(bm, x * U, 1.05 * U, (z + 0.22 + tall * 0.55) * U, (z + 0.22 + tall * 0.8) * U, 0.15 * U, 0.05 * U, mi=1)
        cyl(bm, x * U, 1.05 * U, (z + 0.22 + tall * 0.8) * U, (z + 0.22 + tall) * U, 0.05 * U, 0.0, mi=2)
    trim = new_obj('KB_Canopy', bm, ['PBR_PaintedWood', 'PBR_LimePlaster', 'PBR_Gilt'])
    world_uv(trim)
    # iron railing in front of the god
    bm = bmesh.new()
    n = 13
    for i in range(n):
        x = (-2.7 + 5.4 * i / (n - 1))
        box(bm, (x - 0.025) * U, (x + 0.025) * U, -1.55 * U, -1.5 * U, 0.5 * U, 1.5 * U)
    for z in (0.62, 1.48):
        box(bm, -2.72 * U, 2.72 * U, -1.56 * U, -1.49 * U, (z - 0.03) * U, (z + 0.03) * U)
    rail = new_obj('KB_Railing', bm, ['PBR_BhairavPaint'])
    world_uv(rail)
    return [stone.name, trim.name, rail.name]


def build():
    # retire the cartoon: every old part of the group
    old = [o for o in kb.children_recursive if o.type == 'MESH' and o.name.startswith('KB_') and REP not in o.users_collection]
    for o in old:
        for c in list(o.users_collection): c.objects.unlink(o)
        REP.objects.link(o)
    r = relief()
    names = shrine()
    return dict(retired=len(old), relief_tris=len(r.data.polygons), parts=names)
