"""Patan and Bhaktapur Durbar Squares (and Taumadhi) to their real layout.

Run inside the master .blend (text block "ktm_squares.py"), after a backup. Same method as ktm_durbar.py
(Kathmandu): monuments that exist are moved/resized to their OpenStreetMap footprints and turned to the
square's grid; missing ones are built with the scene's builders (wh_lib.py); palaces are built from their OSM
outlines with courtyards (squares_buildings.json). Old objects are never deleted.
"""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix

NS = {}
exec(bpy.data.texts['wh_lib.py'].as_string(), NS)
pagoda, newar_house, bx, cy, M, empty = NS['pagoda'], NS['newar_house'], NS['bx'], NS['cy'], NS['M'], NS['empty']
D = os.path.expanduser('~/Documents/Kathmandu_Valley_3D/osm_tiles')
BLD = {b['name']: b for b in json.load(open(os.path.join(D, 'squares_buildings.json')))}
LOG = []
F = 0.42


def ground_at(x, y):
    """height of the Blender terrain under a point (cast down onto the terrain object)"""
    t = bpy.data.objects.get('KTM_Terrain') or next((o for o in bpy.data.collections['KTM_Terrain'].objects if o.type == 'MESH'), None)
    if not t: return 0.0
    inv = t.matrix_world.inverted()
    ok, loc, n, i = t.ray_cast(inv @ Vector((x, y, 500)), inv.to_3x3() @ Vector((0, 0, -1)))
    return (t.matrix_world @ loc).z if ok else 0.0


def family(root, extra=()):
    objs = [root] + list(root.children_recursive)
    more = [bpy.data.objects.get('Offerings_' + root.name)] + [o for o in bpy.data.objects if any(o.name.startswith(p) for p in extra)]
    return objs, [m for m in more if m and m.parent is None]


def place(name, target, grid, mode='u', fit=None, zscale=None, extra=()):
    """move root `name` (and loose companions named `extra*`) so its footprint matches target [x, y, w, d]"""
    root = bpy.data.objects.get(name)
    if not root: LOG.append(('missing', name)); return
    objs, more = family(root, extra)
    a0 = root.matrix_world.to_euler().z
    Rinv = Matrix.Rotation(-a0, 4, 'Z')
    pts = [Rinv @ (o.matrix_world @ Vector(c)) for o in objs if o.type == 'MESH' for c in o.bound_box]
    x0 = min(p.x for p in pts); x1 = max(p.x for p in pts); y0 = min(p.y for p in pts); y1 = max(p.y for p in pts)
    z0 = min(p.z for p in pts)
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    tx, ty, tw, td = target[:4]
    s = 1.0 if mode == 'keep' else (fit or max(tw, td)) / max(x1 - x0, y1 - y0)
    sz = s if mode == 'u' else (zscale or 1.0)
    gz = ground_at(tx, ty)          # stand it on the terrain (Bhaktapur is ~20 m above Kathmandu)
    T = (Matrix.Translation((tx, ty, gz)) @ Matrix.Rotation(grid, 4, 'Z') @ Matrix.Diagonal((s, s, sz, 1))
         @ Matrix.Translation((-c.x, -c.y, -z0)) @ Rinv)
    for o in [root] + more:
        o.matrix_world = T @ o.matrix_world
    LOG.append((name, round(s, 2), (round(tx, 2), round(ty, 2))))


def clone(src, name, target, grid, fit):
    """a copy of an existing monument (shared mesh data) placed on a footprint"""
    if bpy.data.objects.get(name): return
    s = bpy.data.objects.get(src)
    if not s: LOG.append(('missing', src)); return
    mp = {}
    for o in [s] + list(s.children_recursive):
        n = o.copy(); n.name = name + o.name[len(src):] if o.name.startswith(src) else name + '_' + o.name
        mp[o] = n
        for c in o.users_collection: c.objects.link(n)
    for o, n in mp.items():
        if o.parent in mp: n.parent = mp[o.parent]; n.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    mp[s].name = name
    bpy.context.view_layer.update()
    place(name, target, grid, fit=fit)


def new_pagoda(name, f, grid, steps, tiers, step_h=0.14, pinn='gold', wallm=None, open_ground=False, base_fit=1.0, tall=1.0):
    if bpy.data.objects.get(name): return
    x, y, w, d = f[:4]
    base = min(w, d) * base_fit
    shrink = base * 0.07
    top = base - (steps - 1) * shrink
    tw = []; wh = top * 0.36
    for k in range(tiers):
        h = (0.42 if k == 0 else 0.3) * tall
        eh = wh * (1.55 if k == 0 else 1.45)
        tw.append((wh, h, eh, 0.22 + 0.04 * (tiers - k), 0.35)); wh *= 0.78
    pagoda(name, (x, y, ground_at(x, y)), grid, steps, step_h, base, shrink, tw, open_ground=open_ground, pinn=pinn, wallm=wallm)
    LOG.append(('built', name))


def column(name, x, y, h=1.0, statue_mat='Gold'):
    if bpy.data.objects.get(name): return
    e = empty(name, 'WH_Landmarks', (x, y, ground_at(x, y)))
    bx(name + '_Base', 0.3, 0.3, 0.12, (0, 0, 0.06), M('Knit_StoneGrey'), parent=e)
    cy(name + '_Shaft', 0.06, 0.06, h, (0, 0, 0.12 + h / 2), M('Knit_StoneGrey'), parent=e)
    cy(name + '_Lotus', 0.12, 0.06, 0.08, (0, 0, 0.16 + h), M('Knit_StoneGrey'), parent=e)
    bx(name + '_Statue', 0.1, 0.12, 0.16, (0, 0, 0.28 + h), M(statue_mat), parent=e)
    cy(name + '_Naga', 0.0, 0.1, 0.12, (0, 0.02, 0.42 + h), M(statue_mat), parent=e)
    LOG.append(('column', name))


def tank(name, f, grid, depth=0.25):
    """a sunken stone water tank (pokhari)"""
    if bpy.data.objects.get(name): return
    x, y, w, d = f[:4]
    e = empty(name, 'WH_Landmarks', (x, y, ground_at(x, y))); e.rotation_euler = (0, 0, grid)
    for sx, sy, lx, ly in ((0, -1, w, 0.08), (0, 1, w, 0.08), (-1, 0, 0.08, d), (1, 0, 0.08, d)):
        bx(f'{name}_Rim{sx}{sy}', lx, ly, 0.08, (sx * (w / 2 - 0.04), sy * (d / 2 - 0.04), 0.04), M('Knit_StoneGrey'), parent=e)
    bx(name + '_Water', w - 0.16, d - 0.16, 0.02, (0, 0, -depth * 0.3), M('Water_Dark'), parent=e)
    LOG.append(('tank', name))


def retire(name):
    o = bpy.data.objects.get(name)
    if not o: return
    dst = bpy.data.collections['KTM_ReplacedGeneric']
    for q in [o] + list(o.children_recursive):
        for c in list(q.users_collection): c.objects.unlink(q)
        dst.objects.link(q)
    off = bpy.data.objects.get('Offerings_' + name)
    if off:
        for c in list(off.users_collection): c.objects.unlink(off)
        dst.objects.link(off)


def court(spec, z0=0.0):
    """a building from its OSM outline (and courtyards): brick walls with carved windows on every floor, wooden
    shop fronts / doorways on the ground floor, tiled eaves and roof"""
    name, floors, style = spec['name'], spec['floors'], spec['style']
    if bpy.data.objects.get(name): return
    H = floors * F + 0.12
    newar = style == 'newar'
    mats = [M('Knit_PalaceWhite' if not newar else 'Knit_NewarBrick'), M('Knit_DarkWood'), M('Glass_Window'),
            M('Knit_TempleRoof') if newar else M('Knit_PalaceShade'), M('Knit_RedWood') if newar else M('Knit_PalaceWhite')]
    bm = bmesh.new()
    rings = [(spec['outer'], 1)] + [(list(reversed(r)), -1) for r in spec['inner']]
    tops = []

    def quad(a, b, c, d, mi):
        f = bm.faces.new([bm.verts.new(a), bm.verts.new(b), bm.verts.new(c), bm.verts.new(d)]); f.material_index = mi; return f

    for ring, kind in rings:
        n = len(ring)
        tv = [bm.verts.new((x, y, z0 + H)) for x, y in ring]
        bv = [bm.verts.new((x, y, z0 - 0.3)) for x, y in ring]
        for k in range(n):
            a, b = k, (k + 1) % n
            f = bm.faces.new([bv[a], bv[b], tv[b], tv[a]]); f.material_index = 0
            tops.append(bm.edges.get([tv[a], tv[b]]) or bm.edges.new([tv[a], tv[b]]))
        for k in range(n):
            (x0, y0), (x1, y1) = ring[k], ring[(k + 1) % n]
            L = math.hypot(x1 - x0, y1 - y0)
            if L < 0.12: continue
            ux, uy = (x1 - x0) / L, (y1 - y0) / L
            nx, ny = uy, -ux
            def P(t, z, o): return (x0 + ux * t + nx * o, y0 + uy * t + ny * o, z0 + z)
            quad(P(-0.1, H - 0.13, 0.16), P(L + 0.1, H - 0.13, 0.16), P(L + 0.1, H - 0.02, 0), P(-0.1, H - 0.02, 0), 3)
            for f_ in range(1, floors):
                z = f_ * F + 0.05
                quad(P(0, z, 0.012), P(L, z, 0.012), P(L, z + 0.04, 0.012), P(0, z + 0.04, 0.012), 1 if newar else 4)
            nwin = max(1, int(L / 0.28))
            for w in range(nwin):
                t = (w + 0.5) * L / nwin
                for f_ in range(floors):
                    z = f_ * F + 0.05
                    if f_ == 0:
                        if newar and w % 2 == 0:
                            quad(P(t - 0.1, 0.0, 0.01), P(t + 0.1, 0.0, 0.01), P(t + 0.1, 0.3, 0.01), P(t - 0.1, 0.3, 0.01), 4)
                        elif not newar:
                            quad(P(t - 0.06, 0.04, 0.01), P(t + 0.06, 0.04, 0.01), P(t + 0.06, 0.3, 0.01), P(t - 0.06, 0.3, 0.01), 2)
                        continue
                    top = f_ == floors - 1 and newar and kind == 1
                    hw = 0.13 if top else 0.09
                    quad(P(t - hw - 0.03, z + 0.08, 0.014), P(t + hw + 0.03, z + 0.08, 0.014), P(t + hw + 0.03, z + 0.34, 0.014), P(t - hw - 0.03, z + 0.34, 0.014), 1 if newar else 4)
                    quad(P(t - hw, z + 0.11, 0.02), P(t + hw, z + 0.11, 0.02), P(t + hw, z + 0.31, 0.02), P(t - hw, z + 0.31, 0.02), 2)
    tf = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=tops)
    for f in tf['geom']:
        if isinstance(f, bmesh.types.BMFace): f.material_index = 3
    for f in bm.faces:
        if f.calc_center_median().z >= z0 + H - 0.001 and f.normal.z < 0: f.normal_flip()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.data.collections['WH_Landmarks'].objects.link(ob)
    LOG.append(('court', name, floors, len(me.polygons)))


def tower(name, x, y, size, floors, tiers, grid, z0=0.0):
    if bpy.data.objects.get(name): return
    e = empty(name, 'WH_Landmarks', (x, y, z0)); e.rotation_euler = (0, 0, grid)
    h = F * floors
    bx(name + '_Body', size, size, h, (0, 0, h / 2), M('Knit_NewarBrick'), parent=e)
    for f in range(1, floors):
        bx(f'{name}_Band{f}', size + 0.04, size + 0.04, 0.05, (0, 0, F * f), M('Knit_DarkWood'), parent=e)
    z = h; wh = size * 0.5
    for k in range(tiers):
        NS['hip_local'](f'{name}_Roof{k}', wh * 1.35, z, z + 0.3, wh * 0.45, e)
        z += 0.3
        if k < tiers - 1:
            wh *= 0.7; bx(f'{name}_Drum{k}', 2 * wh, 2 * wh, 0.25, (0, 0, z + 0.125), M('Knit_NewarBrick'), parent=e); z += 0.25
    cy(name + '_Gajur', 0.08, 0.0, 0.25, (0, 0, z + 0.12), M('Gold'), parent=e)
    LOG.append(('tower', name))


# ================================================================ Patan Durbar Square
GP = math.radians(-15.0)
place('Patan_Bhimsen', [156.15, -278.93, 0.956, 0.954], GP, fit=1.0)
place('Patan_Vishwanath', [155.80, -280.44, 1.051, 0.956], GP, fit=1.05)
place('Patan_KrishnaMandir', [154.36, -281.24, 1.196, 1.183], GP, fit=1.2)
place('Patan_Jagannarayan', [153.85, -282.86, 0.932, 0.928], GP, fit=0.95)
new_pagoda('Patan_Narsingha', [153.74, -284.06, 0.375, 0.351], GP, 2, 1, step_h=0.08)
column('Patan_YogNarendraColumn', 154.79, -284.29, h=1.1)
new_pagoda('Patan_HariShankar', [154.30, -285.06, 0.806, 0.802], GP, 4, 3)
new_pagoda('Patan_Taleju', [156.49, -285.13, 1.524, 1.49], GP, 6, 3, step_h=0.16, tall=1.25)
new_pagoda('Patan_TalejuBell', [153.89, -286.64, 0.845, 0.546], GP, 1, 1, step_h=0.1, open_ground=True, base_fit=1.0)
clone('Patan_KrishnaMandir', 'Patan_ChyasinDeval', [153.54, -287.79, 0.812, 0.809], GP, 0.85)
new_pagoda('Patan_BhaiDega', [151.50, -285.71, 1.653, 1.206], GP, 3, 1, pinn='plaster', base_fit=1.0)
tower('Patan_TalejuBhawani', 156.27, -288.87, 0.58, 4, 3, GP, z0=ground_at(156.27, -288.87))
for nm in ('PatanPalace_ManiKeshar', 'PatanPalace_MulSundari', 'PatanPalace_Wing1', 'PatanPalace_Wing2', 'PatanPalace_Wing3'):
    sp = BLD[nm]; cx_ = sum(p[0] for p in sp['outer']) / len(sp['outer']); cy_ = sum(p[1] for p in sp['outer']) / len(sp['outer'])
    court(sp, z0=ground_at(cx_, cy_))
tank('Patan_BhandarkhalTank', [158.57, -290.63, 1.393, 1.302], GP)

# ================================================================ Bhaktapur Durbar Square and Taumadhi
GB = math.radians(-2.0)
GT = math.radians(-18.0)
place('Nyatapola', [1011.90, -301.69, 2.233, 1.808], GT, fit=2.6, extra=('Nyatapola_Guard',))
place('Bhairavnath', [1012.70, -304.61, 1.411, 1.22], GT, fit=1.45)
place('BKT_VatsalaDurga', [1007.02, -294.47, 0.61, 0.51], GB, fit=0.8)
place('BKT_PashupatiTemple', [1004.32, -297.55, 1.3, 1.3], GB, fit=1.3)
g = bpy.data.objects.get('BKT_GoldenGate')     # gilded doorway set into the palace's south front, a third of the wall high
if g and g.dimensions.z > 1.0:
    bb = [g.matrix_world @ Vector(c) for c in g.bound_box]
    c0 = Vector(((min(v.x for v in bb) + max(v.x for v in bb)) / 2, (min(v.y for v in bb) + max(v.y for v in bb)) / 2, min(v.z for v in bb)))
    gz = ground_at(1003.64, -294.5)
    g.matrix_world = (Matrix.Translation((1003.64, -294.5, gz)) @ Matrix.Rotation(math.radians(-5), 4, 'Z')
                      @ Matrix.Diagonal((0.55, 0.35, 0.42, 1)) @ Matrix.Translation(-c0) @ g.matrix_world)
new_pagoda('BKT_Fasidega', [1008.08, -292.45, 1.818, 1.801], GB, 6, 1, step_h=0.13, pinn='plaster', wallm=M('Knit_Plaster'))
new_pagoda('BKT_ChyasinMandap', [1004.82, -295.36, 0.651, 0.652], GB, 1, 2, step_h=0.1, open_ground=True)
clone('Patan_KrishnaMandir', 'BKT_SiddhiLaxmi', [1006.32, -295.27, 0.6, 0.6], GB, 0.65)
new_pagoda('BKT_KrishnaTemple', [997.13, -294.56, 1.179, 1.145], GB, 3, 2)
new_pagoda('BKT_Rameshwar', [995.64, -293.80, 0.523, 0.416], GB, 2, 1, step_h=0.08, pinn='plaster', wallm=M('Knit_StoneGrey'))
new_pagoda('BKT_Badrinath', [995.55, -295.04, 0.37, 0.31], GB, 2, 1, step_h=0.08, pinn='plaster', wallm=M('Knit_StoneGrey'))
clone('Patan_KrishnaMandir', 'BKT_Kedarnath', [999.14, -295.87, 0.56, 0.56], GB, 0.6)
new_pagoda('BKT_TalejuBell', [1006.45, -294.15, 0.4, 0.4], GB, 1, 1, step_h=0.08, open_ground=True)
for nm in ('BhaktapurPalace_MulChowk', 'BhaktapurPalace_55Window', 'BhaktapurPalace_Wing1'):
    sp = BLD[nm]; cx_ = sum(p[0] for p in sp['outer']) / len(sp['outer']); cy_ = sum(p[1] for p in sp['outer']) / len(sp['outer'])
    court(sp, z0=ground_at(cx_, cy_))
tower('BKT_TalejuTower', 1002.6, -291.1, 0.7, 4, 3, GB, z0=ground_at(1002.6, -291.1))

result_log = LOG
