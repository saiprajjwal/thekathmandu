# Tiered temple roofs: turn the placeholder roof frustums (one material, a knife-thin eave, tiles on the underside)
# into Newar roofs: tiled slopes, a timber fascia board along the eave, a timber soffit underneath, raised tiled
# hips at the corners. The frustum's own eave and top rectangles are kept, so struts, fringes, bells and rafters
# still meet it. The original mesh is kept on a copy in KTM_ReplacedGeneric. exec after ktm_pbr.py.
import bpy, bmesh, math
from mathutils import Vector, Matrix

REP = bpy.data.collections['KTM_ReplacedGeneric']


def frame(ob):
    """eave and top rectangles of an 8-vertex frustum, in a frame aligned with its sides"""
    vs = sorted((ob.matrix_world @ v.co for v in ob.data.vertices), key=lambda p: p.z)
    bot, top = vs[:4], vs[4:]
    c = sum(bot, Vector()) / 4
    bot.sort(key=lambda p: math.atan2(p.y - c.y, p.x - c.x))
    u = (bot[1] - bot[0]); u.z = 0; u.normalize()
    v = Vector((-u.y, u.x, 0))
    loc = lambda p: ((p - c).dot(u), (p - c).dot(v))
    E = [max(abs(loc(p)[0]) for p in bot), max(abs(loc(p)[1]) for p in bot)]
    T = [max(abs(loc(p)[0]) for p in top), max(abs(loc(p)[1]) for p in top)]
    ze = sum(p.z for p in bot) / 4; zt = sum(p.z for p in top) / 4
    M = Matrix(((u.x, v.x, 0, c.x), (u.y, v.y, 0, c.y), (0, 0, 1, 0), (0, 0, 0, 1)))
    return M, E, T, ze, zt


def rebuild(ob):
    M, E, T, ze, zt = frame(ob)
    if min(E) < 0.02 or zt - ze < 0.005:
        return False
    size = max(E)
    f = min(0.018, 0.035 * size + 0.004)               # fascia depth (~0.2 m on a temple roof)
    bm = bmesh.new()
    P = lambda x, y, z: bm.verts.new(M @ Vector((x, y, z)))
    cs = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for k in range(4):
        (ax, ay), (bx, by) = cs[k], cs[(k + 1) % 4]
        e0, e1 = (ax * E[0], ay * E[1]), (bx * E[0], by * E[1])
        t0, t1 = (ax * T[0], ay * T[1]), (bx * T[0], by * T[1])
        f0 = bm.faces.new([P(*e0, ze), P(*e1, ze), P(*t1, zt), P(*t0, zt)]); f0.material_index = 0          # tiles
        f1 = bm.faces.new([P(*e0, ze - f), P(*e1, ze - f), P(*e1, ze), P(*e0, ze)]); f1.material_index = 1  # fascia
        # soffit: timber boards from the fascia in to the line of the wall above
        w0, w1 = (ax * T[0] * 0.92, ay * T[1] * 0.92), (bx * T[0] * 0.92, by * T[1] * 0.92)
        f2 = bm.faces.new([P(*e1, ze - f), P(*e0, ze - f), P(*w0, ze - f * 0.4), P(*w1, ze - f * 0.4)]); f2.material_index = 1
    # cap under the middle (hidden by the wall, closes the shell)
    cap = bm.faces.new([P(cs[k][0] * T[0] * 0.92, cs[k][1] * T[1] * 0.92, ze - f * 0.4) for k in range(3, -1, -1)]); cap.material_index = 1
    # tiled hips
    for sx, sy in cs:
        a = Vector((sx * E[0], sy * E[1], ze)); b = Vector((sx * T[0], sy * T[1], zt))
        d = b - a; L = d.length; w = max(0.006, 0.012 * size)
        mid = (a + b) / 2 + Vector((0, 0, w * 0.5))
        R = d.normalized().to_track_quat('X', 'Z').to_matrix().to_4x4()
        r = bmesh.ops.create_cube(bm, size=1.0)
        for vv in r['verts']:
            vv.co = M @ (Matrix.Translation(mid) @ R @ Vector((vv.co.x * L, vv.co.y * w * 2, vv.co.z * w)))
        for ff in {ff for vv in r['verts'] for ff in vv.link_faces}: ff.material_index = 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # keep the original
    keep = ob.copy(); keep.name = ob.name + '_slab'; REP.objects.link(keep)
    for k in list(keep.keys()):
        if k == 'hero': del keep[k]
    me = bpy.data.meshes.new(ob.name + '_newar')
    mw_inv = ob.matrix_world.inverted()
    bm.transform(mw_inv)
    bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials['PBR_TempleTile']); me.materials.append(bpy.data.materials['PBR_Timber'])
    ob.data = me
    world_uv(ob)
    return True


def rebuild_all(hero_ids=('durbar', 'majudega')):
    import re
    done, skipped = [], []
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or o.get('hero') not in hero_ids or REP in o.users_collection: continue
        if o.name.startswith('MajuDega_'): continue
        if not re.search(r'Roof\d*$', o.name): continue
        if len(o.data.vertices) != 8 or len(o.data.polygons) != 6:
            skipped.append(o.name); continue
        (done if rebuild(o) else skipped).append(o.name)
    return done, skipped
