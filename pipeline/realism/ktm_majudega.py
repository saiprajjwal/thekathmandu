# Maju Dega rebuilt from references: nine-stage brick plinth with the east stair, and three proper tiered
# roofs (tiled slopes, timber fascia and soffit, exposed rafters, tiled hips). Replaces the placeholder
# slab roofs (Roof1-3, which floated half a storey too high) and the five-step plinth.
# Needs ktm_pbr.py exec'd first (world_uv, materials).
import bpy, bmesh, math
from mathutils import Vector, Matrix

C = Vector((0.027, 1.935, 0.0)); ROT = math.radians(-12.5)
M = Matrix.Translation(C) @ Matrix.Rotation(ROT, 4, 'Z')
COLL = bpy.data.collections['WH_Landmarks']


def new_obj(name, bm, mats):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(bpy.data.materials[m])
    ob = bpy.data.objects.new(name, me); COLL.objects.link(ob)
    ob['hero'] = 'majudega'
    world_uv(ob)
    return ob


def quad(bm, ps, mi=0):
    vs = [bm.verts.new(M @ Vector(p)) for p in ps]
    f = bm.faces.new(vs); f.material_index = mi
    return f


def box(bm, x0, x1, y0, y1, z0, z1, mi=0, xf=None):
    """axis box in temple-local space (xf: optional extra local matrix)"""
    T = M @ (xf or Matrix())
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = T @ Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def plinth():
    bm = bmesh.new()
    n, h0, h1, top = 9, 0.886, 0.659, 0.355
    dz = top / n
    for i in range(n):
        h = h0 - i * (h0 - h1) / (n - 1)
        box(bm, -h, h, -h, h, i * dz, (i + 1) * dz)
    # east stair (faces Basantapur): 18 risers between brick cheek walls
    w, risers, x_end = 0.13, 18, h1
    x_start = h0 + 0.12
    for i in range(risers):
        x = x_start - (x_start - x_end) * (i + 1) / risers
        box(bm, x, x_start - (x_start - x_end) * i / risers + 0.004, -w, w, 0, (i + 1) * top / risers)
    for s in (-1, 1):
        # stepped cheek wall
        for i in range(6):
            xa = x_start + 0.01 - (x_start + 0.01 - x_end) * i / 6
            box(bm, xa - (x_start + 0.01 - x_end) / 6, xa, s * w - 0.025 if s > 0 else -w - 0.025, s * w + 0.025 if s > 0 else -w + 0.025,
                0, top * (i + 1) / 6 + 0.02)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return new_obj('MajuDega_Plinth9', bm, ['PBR_PlinthBrick'])


def roof(name, E, ze, T, zt, W, zw, fascia=0.018, spacing=0.03):
    """E/ze eave half-width and height, T/zt where the tiles meet the wall above, W/zw the wall below (soffit)"""
    bm = bmesh.new()
    zf = ze - fascia
    corners = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for k in range(4):
        (ax, ay), (bx, by) = corners[k], corners[(k + 1) % 4]
        # tiled slope
        quad(bm, [(ax * E, ay * E, ze), (bx * E, by * E, ze), (bx * T, by * T, zt), (ax * T, ay * T, zt)], 0)
        # fascia board
        quad(bm, [(ax * E, ay * E, zf), (bx * E, by * E, zf), (bx * E, by * E, ze), (ax * E, ay * E, ze)], 1)
        # soffit
        quad(bm, [(bx * E, by * E, zf), (ax * E, ay * E, zf), (ax * W, ay * W, zw), (bx * W, by * W, zw)], 1)
    # hips: raised tile ridges along the four corners
    L = math.hypot(math.hypot(E - T, E - T), ze - zt)
    for k, (sx, sy) in enumerate(corners):
        run = math.hypot(E - T, E - T); pitch = math.atan2(zt - ze, run)
        xf = (Matrix.Translation(Vector((sx * (E + T) / 2, sy * (E + T) / 2, (ze + zt) / 2 + 0.006)))
              @ Matrix.Rotation(math.atan2(sy, sx), 4, 'Z') @ Matrix.Rotation(pitch, 4, 'Y'))
        box(bm, -L / 2, L / 2, -0.011, 0.011, -0.007, 0.007, 0, xf)
    # exposed rafters under the soffit, square to each side, stopping at the hip line
    rb = bmesh.new()
    for k in range(4):
        ang = k * math.pi / 2
        R = Matrix.Rotation(ang, 4, 'Z')
        u = -E + spacing
        while u < E - spacing / 2:
            v0 = max(W, abs(u))
            if v0 < E - 0.01:
                # soffit height at v (linear between wall and eave), rafter hangs just below
                za = zw + (zf - zw) * (v0 - W) / (E - W)
                box(rb, v0, E - 0.003, u - 0.004, u + 0.004, 0, 0.009, 0,
                    R @ Matrix.Translation(Vector((0, 0, 0))) @ _shear(W, zw, E, zf))
            u += spacing
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    ob = new_obj(name, bm, ['PBR_TempleTile', 'PBR_Timber'])
    raf = new_obj(name + '_Rafters', rb, ['PBR_Timber'])
    return ob, raf


def _shear(W, zw, E, zf):
    """maps local z=0 plane onto the soffit plane z(x) = zw + (zf-zw)(x-W)/(E-W), rafter hanging below it"""
    s = (zf - zw) / (E - W)
    m = Matrix.Identity(4)
    m[2][0] = s                     # z += s*x
    m[2][3] = zw - s * W - 0.010    # offset so the rafter sits under the soffit
    return m


def build():
    out = {}
    out['plinth'] = plinth().name
    out['A'] = [o.name for o in roof('MajuDega_RoofA', 0.95, 1.03, 0.39, 1.241, 0.603, 0.971)]
    out['B'] = [o.name for o in roof('MajuDega_RoofB', 0.72, 1.665, 0.269, 1.865, 0.39, 1.581)]
    out['C'] = [o.name for o in roof('MajuDega_RoofC', 0.55, 2.205, 0.142, 2.432, 0.269, 2.134)]
    rep = bpy.data.collections['KTM_ReplacedGeneric']
    for n in ['Roof1', 'Roof2', 'Roof3', 'Plinth0', 'Plinth1', 'Plinth2', 'Plinth3', 'Plinth4']:
        o = bpy.data.objects.get(n)
        if o and rep not in o.users_collection:
            for c in list(o.users_collection): c.objects.unlink(o)
            rep.objects.link(o)
    return out
