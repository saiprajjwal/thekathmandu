# Shiva-Parvati house, Kathmandu Durbar Square: replace the primitive window figures (sphere heads, box bodies,
# twice life size in a 4.8 m window) with life-size Shiva and Parvati (build_figures.py) leaning on the rail of a
# carved timber window of believable size; give the house the PBR materials of the realism pass.
# exec in the master scene after ktm_pbr.py.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
GLB = ROOT + '/assets_src/people/shivaparvati.glb'
REP = bpy.data.collections['KTM_ReplacedGeneric']
COLL = bpy.data.collections['WH_Landmarks']
ANG = math.radians(-12.5)                         # the house's rotation
U = Vector((math.cos(ANG), math.sin(ANG), 0))      # along the facade
N = Vector((math.sin(ANG), -math.cos(ANG), 0))     # out of the facade, towards the square


def retire(o):
    if REP in o.users_collection: return
    for c in list(o.users_collection): c.objects.unlink(o)
    REP.objects.link(o)


def wall_frame():
    """origin on the facade wall face at the middle of the old famous window"""
    body = bpy.data.objects['ShivaParvati_Body']
    v_wall = max((body.matrix_world @ v.co).dot(N) for v in body.data.vertices)   # the facade's outer face
    fw = bpy.data.objects['ShivaParvati_FamousWindow']
    c = sum((fw.matrix_world @ Vector(b) for b in fw.bound_box), Vector()) / 8
    u0 = c.dot(U)
    O = U * u0 + N * v_wall
    O.z = 0
    return Matrix(((U.x, N.x, 0, O.x), (U.y, N.y, 0, O.y), (0, 0, 1, 0), (0, 0, 0, 1)))


def box(bm, M, u0, u1, v0, v1, z0, z1, mi=0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = M @ Vector(((u0 + u1) / 2 + v.co.x * (u1 - u0), (v0 + v1) / 2 + v.co.y * (v1 - v0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def new_obj(name, bm, mats):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(bpy.data.materials[m])
    ob = bpy.data.objects.new(name, me); COLL.objects.link(ob)
    ob['hero'] = 'majudega'
    return ob


def build():
    for o in [o for o in bpy.data.objects if o.name.startswith('ShivaParvati_Fig_')]:   # a re-run replaces its own figures
        bpy.data.objects.remove(o)
    M = wall_frame()
    W, zs, zt = 0.15, 1.05, 1.17                  # 1.8 m wide, 1.45 m tall opening; the rail at the upper floor's sill
    # window: dark room behind, carved posts, lintel, a deep rail to lean on, carved apron under it
    bm = bmesh.new()
    box(bm, M, -W / 2, W / 2, 0.004, 0.007, zs - 0.01, zt, 1)                      # room seen through the opening
    for s in (-1, 1):
        box(bm, M, s * W / 2 - 0.009, s * W / 2 + 0.009, 0.0, 0.022, zs - 0.045, zt + 0.02, 0)
    box(bm, M, -W / 2 - 0.02, W / 2 + 0.02, 0.0, 0.028, zt, zt + 0.024, 0)           # lintel
    box(bm, M, -W / 2 - 0.016, W / 2 + 0.016, 0.0, 0.06, zs - 0.01, zs, 0)          # the rail
    box(bm, M, -W / 2, W / 2, 0.0, 0.05, zs - 0.042, zs - 0.01, 0)                   # carved apron
    win = new_obj('ShivaParvati_RealWindow', bm, ['PBR_CarvedWood', 'Window_Interior'])
    world_uv(win)

    # figures
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB)
    figs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    for o in [o for o in bpy.data.objects if o not in before and o.type != 'MESH']:
        bpy.data.objects.remove(o)
    S = Matrix.Scale(1 / 12, 4)
    # the figures face -Y; in the facade frame +Y is out towards the square
    R = Matrix.Rotation(math.pi, 4, 'Z')
    for o in figs:
        o.data.transform(o.matrix_world)            # bake the import transform
        o.matrix_world = Matrix()
        o.data.transform(R)                         # face +Y (the square in facade space)
        o.data.transform(S)
    # rail height: rest the forearms (the frontmost points) on the rail
    pts = [v.co for o in figs for v in o.data.vertices]
    vmax = max(p.y for p in pts)
    front = [p.z for p in pts if p.y > vmax - 0.03]
    dz = zs + 0.0015 - min(front)
    # their backs just in front of the dark room
    off = Matrix.Translation(Vector((0, 0.009 - min(p.y for p in pts if p.z + dz > zs), dz)))
    removed = 0
    for o in figs:
        o.data.transform(off)
        # nothing below the rail: legs would otherwise stand out in front of the wall under the window
        bm = bmesh.new(); bm.from_mesh(o.data)
        dead = [f for f in bm.faces if max(v.co.z for v in f.verts) < zs - 0.006]
        removed += len(dead)
        bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(o.data); bm.free()
        o.data.transform(M)
        if len(o.data.polygons) > 3000:                # web budget: ~3k triangles a part
            m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 3000 / len(o.data.polygons)
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.clear(); o.data = me
        for c in list(o.users_collection): c.objects.unlink(o)
        COLL.objects.link(o)
        o.name = 'ShivaParvati_Fig_' + o.name
        o['hero'] = 'majudega'
    # old window and the two plain windows it overlapped
    for n in ['ShivaParvati_FamousWindow', 'ShivaParvati_WF1_2', 'ShivaParvati_WF1_3', 'ShivaParvati_WG1_2', 'ShivaParvati_WG1_3']:
        o = bpy.data.objects.get(n)
        if o: retire(o)
    # the house itself: PBR brick, timber and carved windows
    sp = bpy.data.objects['ShivaParvati']
    r = apply_hero('majudega', [o for o in descendants(sp) if REP not in o.users_collection and o.type == 'MESH'])
    return dict(figs=len(figs), removed_faces=removed, house=r['changed'], tris=sum(len(o.data.polygons) for o in figs))
