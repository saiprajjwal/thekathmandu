# A web tree from Poly Haven's CC0 Jacaranda (3.8 M triangles): decimated trunk and branches, and the 2.4 M-triangle
# leaf mass rebuilt as alpha-cut leaf cards (a texture rendered from the real leaves, cards placed where the leaves
# are). Result ~10k triangles, real size (metres), trunk base at the origin.
#   Blender -b --python build_tree.py -- <in.gltf> <out.glb> <workdir>
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix

a = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, WORK = a[0], a[1], a[2]
os.makedirs(WORK, exist_ok=True)
random.seed(7)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=SRC)
tree = next(o for o in bpy.data.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = tree; tree.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
parts = {o.active_material.name: o for o in bpy.data.objects if o.type == 'MESH'}
log = lambda *x: print('[tree]', *x, flush=True)
log({k: len(v.data.polygons) for k, v in parts.items()})
leaves = next(v for k, v in parts.items() if 'leaves' in k)
wood = [v for k, v in parts.items() if 'leaves' not in k]

# ---- 1. leaf texture: render a dense patch of the real leaves, orthographic, transparent background
import numpy as np
_c = np.empty(len(leaves.data.polygons) * 3, np.float32); leaves.data.polygons.foreach_get('center', _c)
pts = [Vector(r) for r in _c.reshape(-1, 3)[::40]]
CELL = 1.6
grid = {}
for p in pts:
    k = (math.floor(p.x / CELL), math.floor(p.y / CELL), math.floor(p.z / CELL))
    grid.setdefault(k, []).append(p)
best = max(grid.items(), key=lambda kv: len(kv[1]))
cc = sum(best[1], Vector()) / len(best[1])
sc = bpy.context.scene
for o in wood: o.hide_render = True
cd = bpy.data.cameras.new('leafcam'); cd.type = 'ORTHO'; cd.ortho_scale = CELL * 1.25
cam = bpy.data.objects.new('leafcam', cd); sc.collection.objects.link(cam)
cam.location = cc + Vector((0, -6, 0)); cam.rotation_euler = (math.radians(90), 0, 0); sc.camera = cam
cd.clip_start = 5.2; cd.clip_end = 6.8                  # only the slab of leaves around the patch
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.0; sun.rotation_euler = (math.radians(60), 0, math.radians(20))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.65, 0.7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
sc.render.engine = 'BLENDER_EEVEE'; sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
tex = os.path.join(WORK, 'leafcard.png'); sc.render.filepath = tex
bpy.ops.render.render(write_still=True)
# soften the card's square edge: fade the alpha towards the rim so leaves, not a square, outline each card
_im = bpy.data.images.load(tex); _w, _h = _im.size
_a = np.empty(_w * _h * 4, np.float32); _im.pixels.foreach_get(_a); _a = _a.reshape(_h, _w, 4)
_yy, _xx = np.mgrid[0:_h, 0:_w]; _r = np.hypot((_xx + .5) / _w - .5, (_yy + .5) / _h - .5)
_noise = np.random.default_rng(3).random((_h // 16 + 1, _w // 16 + 1)).repeat(16, 0).repeat(16, 1)[:_h, :_w]
_mask = np.clip((0.5 - _r + (_noise - 0.5) * 0.12) / 0.12, 0, 1)
_a[..., 3] *= _mask
_im.pixels.foreach_set(_a.ravel()); _im.filepath_raw = tex; _im.file_format = 'PNG'; _im.save()
bpy.data.images.remove(_im)
log('leaf texture', tex)
for o in wood: o.hide_render = False

# ---- 2. leaf cards where the leaves are: two crossed quads per occupied cell, facing out from the crown
cells = [(k, v) for k, v in grid.items() if len(v) >= 6]
axis_c = sum((sum(v, Vector()) / len(v) for k, v in cells), Vector()) / len(cells)
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
for k, v in cells:
    c = sum(v, Vector()) / len(v) + Vector((random.uniform(-.2, .2), random.uniform(-.2, .2), random.uniform(-.2, .2)))
    out = (c - Vector((axis_c.x, axis_c.y, c.z - 1.0))).normalized()
    s = CELL * random.uniform(1.15, 1.45) * min(1.0, 0.55 + len(v) / 60)
    for turn in (0, math.pi / 2):
        n = Matrix.Rotation(turn + random.uniform(-.5, .5), 3, 'Z') @ out
        t = n.cross(Vector((0, 0, 1))).normalized(); b = t.cross(n).normalized()
        q = Matrix.Rotation(random.uniform(0, 2 * math.pi), 3, n)
        t, b = q @ t, q @ b
        vs = [bm.verts.new(c + (t * x + b * y) * s / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        f = bm.faces.new(vs)
        for l, (x, y) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = (x, y)
me = bpy.data.meshes.new('leafcards'); bm.to_mesh(me); bm.free()
cards = bpy.data.objects.new('tree_leaves', me); sc.collection.objects.link(cards)
m = bpy.data.materials.new('Tree_LeafCard'); m.use_nodes = True
nt = m.node_tree; p = nt.nodes['Principled BSDF']
im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(tex)
nt.links.new(im.outputs['Color'], p.inputs['Base Color']); nt.links.new(im.outputs['Alpha'], p.inputs['Alpha'])
p.inputs['Roughness'].default_value = 0.7
me.materials.append(m)
log('cards', len(cells) * 2)

# ---- 3. trunk and branches: collapse to a web budget
def drop_twigs(o, min_size):
    """remove the loose small pieces (twigs): at street distance they are inside the leaf cards anyway"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    seen, dead = set(), []
    for f in bm.faces:
        if f.index in seen: continue
        st, comp = [f], []; seen.add(f.index)
        while st:
            g = st.pop(); comp.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); st.append(h)
        vs = [v.co for g in comp for v in g.verts]
        ext = max(max(c[i] for c in vs) - min(c[i] for c in vs) for i in range(3))
        if ext < min_size: dead += comp
    bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(o.data); bm.free()


for o in wood:
    target = 5000 if 'trunk' in o.active_material.name else 6000
    for step in range(3):
        n = len(o.data.polygons)
        if n <= target * 1.1: break
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = max(target / n, 0.02)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
        if 'branches' in o.active_material.name and step == 0: drop_twigs(o, 1.5)
    o.name = 'tree_' + ('trunk' if 'trunk' in o.active_material.name else 'branches')
bpy.data.objects.remove(leaves); bpy.data.objects.remove(cam); bpy.data.objects.remove(sun)
# base at the origin
objs = [o for o in bpy.data.objects if o.type == 'MESH']
zmin = min((o.matrix_world @ v.co).z for o in objs for v in o.data.vertices)
ctr = sum((o.matrix_world @ v.co for v in wood[0].data.vertices), Vector()) / len(wood[0].data.vertices)
for o in objs:
    o.data.transform(Matrix.Translation(Vector((-ctr.x, -ctr.y, -zmin))) @ o.matrix_world); o.matrix_world = Matrix()
for o in bpy.data.objects: o.select_set(o.type == 'MESH')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_image_format='AUTO')
log('exported', OUT, os.path.getsize(OUT), {o.name: len(o.data.polygons) for o in objs},
    'height', round(max((o.matrix_world @ v.co).z for o in objs for v in o.data.vertices), 2))
print('TREEDONE')
