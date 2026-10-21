# Kaal Bhairav's real setting and the missing Seto Bhairav / Degutalle (Kathmandu Durbar Square), from photographs
# on Wikimedia Commons and OpenStreetMap / Commons positions:
#  - Kaal Bhairav (OSM 27.704725 N, 85.307092 E) faces north-north-east, away from Basantapur and New Road
#    (photographs of it are all taken from its north and north-east). The scan is turned to face that way and set
#    in its stone shrine: side pillars, a carved entablature hung with a red valance, three small stone spires with
#    gilded tips, a lamp rail in front and a pair of guardian lions (CC BY 4.0 scan, see credits).
#  - Seto (Swet) Bhairav (Commons object 27.70453 N, 85.30697 E): the great gilded mask behind a carved lattice
#    screen in the west face of the palace block below Degu Taleju; the mask is a relief built from a CC BY-SA 4.0
#    photograph (credited). Degu Taleju: a three-roofed temple standing on that palace block.
# exec in the master after ktm_pbr.py and ktm_roofs.py (box/world_uv helpers come from there).
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
COLL = bpy.data.collections['WH_Landmarks']
GRID = math.radians(-12.5)                       # the square's street grid
HERO = 'durbar'


def frame(origin, facing_deg):
    """local frame: +Y = the facing direction, +Z up"""
    a = GRID + math.radians(facing_deg)
    f = Vector((-math.sin(a), math.cos(a), 0))   # facing_deg 0 = grid north
    r = Vector((f.y, -f.x, 0))
    return Matrix(((r.x, f.x, 0, origin.x), (r.y, f.y, 0, origin.y), (0, 0, 1, origin.z), (0, 0, 0, 1)))


def cube(bm, M, x0, x1, y0, y1, z0, z1, mi=0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co = M @ Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def frustum(bm, M, cx, cy, z0, z1, w0, w1, mi=0, d0=None, d1=None):
    d0 = d0 or w0; d1 = d1 or w1
    vs = [bm.verts.new(M @ Vector((cx + sx * w / 2, cy + sy * d / 2, z))) for (w, d, z) in ((w0, d0, z0), (w1, d1, z1))
          for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in ([0, 1, 2, 3][::-1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]):
        bm.faces.new([vs[i] for i in f]).material_index = mi


def obj(name, bm, mats):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(bpy.data.materials[m])
    o = bpy.data.objects.new(name, me); COLL.objects.link(o); o['hero'] = HERO
    world_uv(o)
    return o


# ---------------------------------------------------------------- Kaal Bhairav
def kaal_bhairav():
    parts = [bpy.data.objects[n] for n in ('KaalBhairav_Scan', 'KaalBhairav_Backing', 'KaalBhairav_Base', 'KB_Railing')]
    base = bpy.data.objects['KaalBhairav_Base']
    vs = [base.matrix_world @ v.co for v in base.data.vertices]
    c = sum(vs, Vector()) / len(vs); c.z = 0
    if not bpy.data.objects['KaalBhairav_Scan'].get('faces_north'):
        R = Matrix.Translation(c) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation(-c)
        for o in parts:
            o.data.transform(R)
        bpy.data.objects['KaalBhairav_Scan']['faces_north'] = 1
    scan = bpy.data.objects['KaalBhairav_Scan']
    M = frame(c, 0)
    Mi = M.inverted()
    loc = [Mi @ (scan.matrix_world @ v.co) for v in scan.data.vertices]
    x0, x1 = min(p.x for p in loc), max(p.x for p in loc)
    y0, y1 = min(p.y for p in loc), max(p.y for p in loc)
    top = max(p.z for p in loc)
    W = x1 - x0
    bm = bmesh.new()
    pw = 0.045                                                    # stone pillars, ~0.55 m
    for s in (-1, 1):
        xa = x1 if s > 0 else x0 - pw
        cube(bm, M, xa, xa + pw, y0 - 0.01, y1 + 0.02, 0.045, top + 0.02, 0)
    cube(bm, M, x0 - pw - 0.01, x1 + pw + 0.01, y0 - 0.02, y1 + 0.03, top + 0.02, top + 0.06, 0)       # carved entablature
    cube(bm, M, x0 - pw - 0.025, x1 + pw + 0.025, y0 - 0.035, y1 + 0.045, top + 0.06, top + 0.075, 0)  # cornice
    # three small stone spires (shikhara) with gilded tips
    gilt = []
    for k in (-1, 0, 1):
        cx = (x0 + x1) / 2 + k * W * 0.34
        z = top + 0.075
        frustum(bm, M, cx, (y0 + y1) / 2, z, z + 0.02, 0.07, 0.065, 0)
        frustum(bm, M, cx, (y0 + y1) / 2, z + 0.02, z + 0.11, 0.06, 0.012, 0)
        gilt.append((cx, (y0 + y1) / 2, z + 0.11))
    shrine = obj('KaalBhairav_Shrine', bm, ['PBR_Stone'])
    # red valance (cloth hung along the front of the entablature) and gilded finials
    bm = bmesh.new()
    cube(bm, M, x0 - pw, x1 + pw, y1 + 0.031, y1 + 0.036, top - 0.012, top + 0.045, 0)
    val = obj('KaalBhairav_Valance', bm, ['PBR_PaintedWood'])
    bm = bmesh.new()
    for cx, cy, z in gilt:
        frustum(bm, M, cx, cy, z, z + 0.012, 0.016, 0.01, 0); frustum(bm, M, cx, cy, z + 0.012, z + 0.03, 0.012, 0.0, 0)
    fin = obj('KaalBhairav_Finials', bm, ['PBR_Gilt'])
    # front: stone step and a brass lamp rail for the butter lamps
    bm = bmesh.new()
    cube(bm, M, x0 - pw, x1 + pw, y1 + 0.005, y1 + 0.09, 0, 0.03, 0)
    st = obj('KaalBhairav_Step', bm, ['PBR_Stone'])
    bm = bmesh.new()
    for i in range(7):
        x = x0 + (x1 - x0) * i / 6
        cube(bm, M, x - 0.003, x + 0.003, y1 + 0.114, y1 + 0.12, 0, 0.075, 0)
    cube(bm, M, x0 - 0.005, x1 + 0.005, y1 + 0.109, y1 + 0.125, 0.07, 0.078, 0)
    rail = obj('KaalBhairav_LampRail', bm, ['PBR_Brass'])
    return dict(center=[round(c.x, 3), round(c.y, 3)], width_m=round(W * 12, 2), top_m=round(top * 12, 2),
                M=[list(r) for r in M], front=y1)


def lions(lion_glb, M, x_off, y, scale_to_m=1.6):
    """pair of guardian lions at the front corners, facing out"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=lion_glb)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    for o in meshes:
        o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    if len(meshes) > 1:
        ctx = {'selected_editable_objects': meshes, 'active_object': meshes[0]}
        with bpy.context.temp_override(**ctx): bpy.ops.object.join()
    src = meshes[0]
    vs = [v.co for v in src.data.vertices]
    h = max(v.z for v in vs) - min(v.z for v in vs)
    cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs); z0 = min(v.z for v in vs)
    src.data.transform(Matrix.Scale(scale_to_m / 12 / h, 4) @ Matrix.Translation(Vector((-cx, -cy, -z0))))
    out = []
    for s in (-1, 1):
        o = src if s < 0 else src.copy()
        if s > 0: o.data = src.data.copy(); COLL.objects.link(o)
        else:
            for c in list(o.users_collection): c.objects.unlink(o)
            COLL.objects.link(o)
        o.name = f'KaalBhairav_Lion{"L" if s < 0 else "R"}'
        # the scan looks along its -X: turn it to look out from the shrine, a little away from the centre
        o.matrix_world = M @ Matrix.Translation(Vector((s * x_off, y, 0.03))) @ Matrix.Rotation(math.radians(-90 + s * 12), 4, 'Z')
        o['hero'] = HERO
        out.append(o.name)
    return out


# ---------------------------------------------------------------- Degu Taleju and Seto Bhairav
def seto_bhairav_and_degutalle(mask_img):
    """palace block west of Nasal Chowk with Seto Bhairav's lattice screen in its west face, Degu Taleju on top"""
    # the block's west face stands just behind the mask's documented spot; the mask looks grid-west
    face = Vector((6.50, 4.40, 0))
    M = frame(face, 90)                      # +Y = grid west (out of the facade), +X along the facade
    D, Wd, H = 0.72, 1.05, 0.95               # block depth (into the palace), facade width, three storeys (~11 m)
    bw, bh, bz = 0.36, 0.42, 0.06
    bm = bmesh.new()
    # brick block, its west face set back 0.07 behind the bay so the mask has a recess to sit in
    cube(bm, M, -Wd / 2, Wd / 2, -D, -0.07, 0, H, 0)
    cube(bm, M, -Wd / 2, -bw / 2 - 0.03, -0.07, 0, 0, H, 0)
    cube(bm, M, bw / 2 + 0.03, Wd / 2, -0.07, 0, 0, H, 0)
    cube(bm, M, -bw / 2 - 0.03, bw / 2 + 0.03, -0.07, 0, bz + bh + 0.05, H, 0)
    for z in (0.32, 0.64):                                                          # timber floor bands
        cube(bm, M, -Wd / 2 - 0.005, Wd / 2 + 0.005, -0.004, 0.012, z, z + 0.025, 1)
    cube(bm, M, -Wd / 2 - 0.01, Wd / 2 + 0.01, -0.006, 0.02, H - 0.03, H, 1)      # eave beam
    blk = obj('DeguTaleju_Block', bm, ['PBR_NewarBrick', 'PBR_Timber'])
    # Seto Bhairav bay: carved frame around a 4.3 m wide, 5 m tall recess with the lattice screen in front
    bm = bmesh.new()
    for sx in (-1, 1):
        cube(bm, M, sx * bw / 2 - (0.03 if sx < 0 else 0), sx * bw / 2 + (0.03 if sx > 0 else 0), -0.01, 0.03, 0, bz + bh + 0.04, 0)
    cube(bm, M, -bw / 2 - 0.05, bw / 2 + 0.05, -0.01, 0.035, bz + bh, bz + bh + 0.05, 0)   # lintel
    cube(bm, M, -bw / 2 - 0.03, bw / 2 + 0.03, -0.01, 0.05, 0, bz, 0)                     # sill / offering platform
    # lattice screen: three panels of square lattice, the middle one open (as on ordinary days)
    t = 0.0035
    for p, (a, b) in enumerate(((-bw / 2, -bw / 6), (-bw / 6, bw / 6), (bw / 6, bw / 2))):
        cube(bm, M, a, a + 0.008, 0.012, 0.022, bz, bz + bh, 0); cube(bm, M, b - 0.008, b, 0.012, 0.022, bz, bz + bh, 0)
        if p == 1:   # open panel: a small framed window at eye level
            cube(bm, M, a, b, 0.012, 0.022, bz + bh * 0.62, bz + bh * 0.66, 0); cube(bm, M, a, b, 0.012, 0.022, bz + bh * 0.2, bz + bh * 0.24, 0)
            continue
        n = 9
        for i in range(1, n):
            x = a + (b - a) * i / n
            cube(bm, M, x - t / 2, x + t / 2, 0.014, 0.02, bz, bz + bh, 0)
        for j in range(1, int(n * bh / (b - a))):
            z = bz + (b - a) / n * j
            if z > bz + bh: break
            cube(bm, M, a, b, 0.014, 0.02, z - t / 2, z + t / 2, 0)
    scr = obj('SetoBhairav_Screen', bm, ['PBR_CarvedWood'])
    # red valance above the bay
    bm = bmesh.new()
    cube(bm, M, -bw / 2 - 0.05, bw / 2 + 0.05, 0.036, 0.041, bz + bh - 0.03, bz + bh + 0.04, 0)
    val = obj('SetoBhairav_Valance', bm, ['PBR_PaintedWood'])
    # the mask: a photographic relief on a gently domed surface, set back in the recess
    mat = bpy.data.materials.get('SetoBhairav_Mask') or bpy.data.materials.new('SetoBhairav_Mask')
    mat.use_nodes = True
    nt = mat.node_tree; pr = nt.nodes['Principled BSDF']
    im = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    im.image = bpy.data.images.load(mask_img, check_existing=True)
    nt.links.new(im.outputs['Color'], pr.inputs['Base Color'])
    pr.inputs['Roughness'].default_value = 0.35; pr.inputs['Metallic'].default_value = 0.25
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    NX, NZ = 24, 28
    mw = bw * 0.94; mh = mw * 1716 / 1824                   # the photograph's crop aspect
    mz = bz + bh - mh - 0.012                                   # hung in the top of the recess
    vg = {}
    for i in range(NX + 1):
        for j in range(NZ + 1):
            u, v = i / NX, j / NZ
            # dome: the face bulges out, most at the nose (centre, a little below middle)
            du, dv = (u - 0.5) / 0.42, (v - 0.42) / 0.45
            bulge = max(0.0, 1 - du * du - dv * dv) ** 0.6 * 0.045
            vg[i, j] = (bm.verts.new(M @ Vector((-mw / 2 + u * mw, -0.06 + bulge, mz + v * mh))), (u, v))
    for i in range(NX):
        for j in range(NZ):
            q = [vg[i, j], vg[i + 1, j], vg[i + 1, j + 1], vg[i, j + 1]]
            f = bm.faces.new([a for a, _ in q])
            for l, (_, uv) in zip(f.loops, q): l[uvl].uv = uv
    me = bpy.data.meshes.new('SetoBhairav_Mask'); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    old = bpy.data.objects.get('SetoBhairav_Mask')
    if old: bpy.data.objects.remove(old)
    mask = bpy.data.objects.new('SetoBhairav_Mask', me); COLL.objects.link(mask); mask['hero'] = HERO
    # Degu Taleju on the block: plinth storey, three tiers, gilded pinnacle
    c = M @ Vector((0, -D / 2, 0))
    T = frame(Vector((c.x, c.y, H)), 90)
    bm = bmesh.new()
    cube(bm, T, -0.33, 0.33, -0.33, 0.33, 0, 0.06, 0)                     # temple plinth on the roof
    cube(bm, T, -0.24, 0.24, -0.24, 0.24, 0.06, 0.40, 0)                  # sanctum storey
    cube(bm, T, -0.17, 0.17, -0.17, 0.17, 0.52, 0.72, 0)                  # second storey
    cube(bm, T, -0.11, 0.11, -0.11, 0.11, 0.84, 0.98, 0)                  # third storey
    for z in (0.36, 0.68, 0.94):
        s_ = {0.36: 0.25, 0.68: 0.18, 0.94: 0.12}[z]
        cube(bm, T, -s_ - 0.005, s_ + 0.005, -s_ - 0.005, s_ + 0.005, z, z + 0.025, 1)          # timber bands
    tmpl = obj('DeguTaleju_Temple', bm, ['PBR_NewarBrick', 'PBR_Timber'])
    roofs = []
    for k, (E, ze, Tt, zt) in enumerate(((0.52, 0.42, 0.17, 0.52), (0.40, 0.74, 0.11, 0.84), (0.28, 1.00, 0.03, 1.12))):
        bm = bmesh.new()
        frustum(bm, T, 0, 0, ze + H * 0, zt, 2 * E, 2 * Tt, 0)
        ob = obj(f'DeguTaleju_Roof{k}', bm, ['PBR_TempleTile'])
        roofs.append(ob)
    for ob in roofs:
        rebuild(ob)                                   # Newar roof: fascia, timber soffit, tiled hips (ktm_roofs.py)
        ob['hero'] = HERO
    bm = bmesh.new()
    frustum(bm, T, 0, 0, 1.12, 1.17, 0.07, 0.05, 0); frustum(bm, T, 0, 0, 1.17, 1.30, 0.05, 0.0, 0)
    pin = obj('DeguTaleju_Pinnacle', bm, ['PBR_Gilt'])
    return dict(block=blk.name, top_m=round((H + 1.30) * 12, 1), parts=[scr.name, val.name, mask.name, tmpl.name, pin.name] + [r.name for r in roofs])
