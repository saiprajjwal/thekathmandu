# Degu Taleju palace block, Degu Taleju temple and Seto (Swet) Bhairav, Kathmandu Durbar Square.
#  - Seto Bhairav (Commons position 27.70453 N, 85.30697 E): the great gilded mask in an arched recess of the palace
#    wall below Degu Taleju, facing the Taleju bell across the square, framed by carved timber and opened lattice
#    doors (it is where rice beer flows from the mouth during Indra Jatra). The mask is a relief built from
#    "Sweta Bhairav at Basantapur Durbar Area (NP-KHP-39).JPG" by Nirmal Dulal, CC BY-SA 3.0 (Wikimedia Commons).
#  - The palace block it is set in (three storeys, carved windows, red valance) was missing between Gaddi Baithak and
#    Nasal Chowk; Degu Taleju, a tall three-roofed temple, rises from it.
# Kaal Bhairav stands a few metres north of the block, facing the same way (see ktm_bhairav_setting.py).
# exec in the master after ktm_pbr.py and ktm_roofs.py.
import bpy, bmesh, math, os, urllib.request, urllib.parse, json
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.expanduser('~/Documents/Kathmandu_Valley_3D')
NS = {}
exec(bpy.data.texts['wh_lib.py'].as_string(), NS)
newar_house, pagoda, M_ = NS['newar_house'], NS['pagoda'], NS['M']
COLL = bpy.data.collections['WH_Landmarks']
REP = bpy.data.collections['KTM_ReplacedGeneric']
GRID = math.radians(-12.5)
NORTH = Vector((math.sin(-GRID), math.cos(GRID), 0))       # grid north (0.216, 0.976)
WEST = Vector((-NORTH.y, NORTH.x, 0))                      # grid west (-0.976, 0.216)
SETO = Vector((6.57, 4.40, 0))
W, DPT, H = 2.0, 0.75, 1.1                                  # block: 24 m along the square, 9 m deep, 13 m high
ROTZ = math.atan2(WEST.x, -WEST.y)                         # newar_house faces its local -Y
PHOTO = 'File:Sweta Bhairav at Basantapur Durbar Area (NP-KHP-39).JPG'


def tag(objs, hero='durbar'):
    for o in objs: o['hero'] = hero


def block():
    face_c = SETO - NORTH * 0.6
    c = face_c - WEST * (DPT / 2)
    if not bpy.data.objects.get('DeguTalejuBlock'):
        newar_house('DeguTalejuBlock', (c.x, c.y, 0), ROTZ, W, H, 3, M_('Knit_NewarBrick'), dpt=DPT, fringe=True)
    e = bpy.data.objects['DeguTalejuBlock']
    return e, c


def temple(c):
    """Degu Taleju: three broad roofs cascading straight out of the palace roof (a low base, wide eaves)"""
    if bpy.data.objects.get('DeguTaleju'): return bpy.data.objects['DeguTaleju']
    steps, step_h, base = 1, 0.1, 0.78
    shrink = 0.0; wh = base * 0.34
    tw = []
    for k, (h, eh) in enumerate(((0.3, 2.0), (0.22, 1.85), (0.2, 1.7))):
        tw.append((wh, h, wh * eh, 0.2 + 0.03 * (3 - k), 0.35)); wh *= 0.8
    p = c + WEST * 0.05
    return pagoda('DeguTaleju', (p.x, p.y, H + 0.3), GRID, steps, step_h, base, shrink, tw, pinn='gold')


def photo_relief(e):
    """the mask: a relief whose height follows the photograph's light (gold face forward, red ground back)"""
    H_ = {'User-Agent': 'KathmanduValley3D/1.0 (designer.prajjwal@gmail.com)'}
    path = os.path.join(ROOT, 'assets_src/refs/seto/seto_2048.jpg')
    if not os.path.exists(path):
        u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(
            {'action': 'query', 'titles': PHOTO, 'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': '2048', 'format': 'json'})
        j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=H_), timeout=30))
        t = next(iter(j['query']['pages'].values()))['imageinfo'][0]['thumburl']
        open(path, 'wb').write(urllib.request.urlopen(urllib.request.Request(t, headers=H_), timeout=60).read())
    img = bpy.data.images.load(path, check_existing=True)
    iw, ih = img.size
    px = np.empty(iw * ih * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(ih, iw, 4)
    # crop (fractions of the 960x720 reference framing): the mask and its red arched ground
    u0, u1, v0, v1 = 318 / 960, 640 / 960, 1 - 612 / 720, 1 - 270 / 720      # mask, crown and the red arch; not the devotees below
    lum = px[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
    k = 9
    pad = np.pad(lum, k, mode='edge'); cs = pad.cumsum(0).cumsum(1)
    blur = (cs[2 * k:, 2 * k:] - cs[:-2 * k, 2 * k:] - cs[2 * k:, :-2 * k] + cs[:-2 * k, :-2 * k]) / (2 * k) ** 2
    blur = blur[:ih, :iw]
    NX, NY = 110, 126
    w, h = 0.27, 0.29                                        # 3.2 m x 3.5 m
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    grid = []
    for j in range(NY):
        row = []
        for i in range(NX):
            s, t = i / (NX - 1), j / (NY - 1)
            uu, vv = u0 + (u1 - u0) * s, v0 + (v1 - v0) * t
            l = float(blur[min(ih - 1, int(vv * ih)), min(iw - 1, int(uu * iw))])
            # bright gold forward, dark red recessed; an oval bulge for the face's volume
            ov = max(0.0, 1 - ((s - 0.5) / 0.42) ** 2 - ((t - 0.45) / 0.5) ** 2)
            d = 0.012 * l + 0.016 * ov ** 0.6
            row.append((bm.verts.new((-w / 2 + w * s, -d, h * t)), (uu, vv)))
        grid.append(row)
    for j in range(NY - 1):
        for i in range(NX - 1):
            q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
            f = bm.faces.new([a[0] for a in q])
            for l, (_, uv) in zip(f.loops, q): l[uvl].uv = uv
    me = bpy.data.meshes.new('SetoBhairav_Mask'); bm.to_mesh(me); bm.free()
    m = bpy.data.materials.get('SetoBhairav_Photo') or bpy.data.materials.new('SetoBhairav_Photo')
    m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tx = nt.nodes.get('photo') or nt.nodes.new('ShaderNodeTexImage'); tx.name = 'photo'; tx.image = img
    nt.links.new(tx.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.5; p.inputs['Metallic'].default_value = 0.15
    me.materials.append(m)
    return me


def seto(e):
    """recess, carved frame, opened lattice doors, steps, the mask"""
    Mw = e.matrix_world
    fy = -DPT / 2                                           # facade plane in block space
    sx = -0.6                                               # along the block (local x is grid-south)
    for o in list(e.children):                              # windows of the ground floor where the recess goes
        if o.name.startswith(('DeguTalejuBlock_WF0_', 'DeguTalejuBlock_WG0_')):
            p = o.matrix_local.translation
            if abs(p.x - sx) < 0.3:
                for cc in list(o.users_collection): cc.objects.unlink(o)
                REP.objects.link(o)
    old = bpy.data.objects.get('SetoBhairav_Mask')
    if old: bpy.data.objects.remove(old)
    mask = bpy.data.objects.new('SetoBhairav_Mask', photo_relief(e)); COLL.objects.link(mask)
    mask.parent = e; mask.matrix_parent_inverse = Matrix()
    mask.location = (sx, fy - 0.012, 0.045)
    # frame: posts, lintel arch, red arched ground behind, steps, opened lattice doors
    bm = bmesh.new()
    def bx(x0, x1, y0, y1, z0, z1, mi):
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']:
            v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
        for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi
    hw = 0.175
    for s in (-1, 1):
        bx(sx + s * hw - 0.018, sx + s * hw + 0.018, fy - 0.03, fy + 0.004, 0.04, 0.33, 0)       # carved posts
    for a in range(9):                                                                         # arch of carved timber
        t0, t1 = math.pi * a / 9, math.pi * (a + 1) / 9
        x0, x1 = sx - hw * math.cos(t0), sx - hw * math.cos(t1)
        z0, z1 = 0.33 + 0.07 * math.sin(t0), 0.33 + 0.07 * math.sin(t1)
        bx(min(x0, x1) - 0.012, max(x0, x1) + 0.012, fy - 0.03, fy + 0.004, min(z0, z1) - 0.012, max(z0, z1) + 0.022, 0)
    bx(sx - hw - 0.03, sx + hw + 0.03, fy - 0.035, fy + 0.004, 0.43, 0.46, 0)                  # lintel
    bx(sx - hw + 0.018, sx + hw - 0.018, fy - 0.004, fy + 0.002, 0.04, 0.4, 1)                 # red ground
    for s in (-1, 1):                                                                          # lattice doors, swung open
        for i in range(6):
            x = sx + s * (hw + 0.02 + 0.012 * i)
            bx(x - 0.003, x + 0.003, fy - 0.07 + 0.009 * i, fy - 0.064 + 0.009 * i, 0.05, 0.33, 0)
        bx(sx + s * (hw + 0.02) - 0.004, sx + s * (hw + 0.09) + 0.004, fy - 0.075, fy - 0.02, 0.05, 0.058, 0)
    bx(sx - hw - 0.04, sx + hw + 0.04, fy - 0.07, fy, 0.0, 0.022, 2)                           # stone steps
    bx(sx - hw - 0.02, sx + hw + 0.02, fy - 0.045, fy, 0.022, 0.045, 2)
    me = bpy.data.meshes.new('SetoBhairav_Frame'); bm.to_mesh(me); bm.free()
    for n in ('PBR_CarvedWood', 'PBR_PaintedWood', 'PBR_Stone'): me.materials.append(bpy.data.materials[n])
    old = bpy.data.objects.get('SetoBhairav_Frame')
    if old: bpy.data.objects.remove(old)
    fr = bpy.data.objects.new('SetoBhairav_Frame', me); COLL.objects.link(fr)
    fr.parent = e; fr.matrix_parent_inverse = Matrix()
    bpy.context.view_layer.update()
    world_uv(fr)
    return mask, fr


def build():
    e, c = block()
    t = temple(c)
    bpy.context.view_layer.update()
    mask, fr = seto(e)
    parts = [o for o in e.children_recursive if o.type == 'MESH' and REP not in o.users_collection]
    parts += [o for o in t.children_recursive if o.type == 'MESH']
    tag(parts)
    keep = {mask.name}
    r = apply_hero('durbar', [o for o in parts if o.name not in keep])
    mask['hero'] = 'durbar'
    done, skipped = rebuild_all(('durbar',))
    return dict(parts=len(parts), mats=r['changed'], roofs=[d for d in done if d.startswith('Degu')], center=[round(c.x, 2), round(c.y, 2)])
