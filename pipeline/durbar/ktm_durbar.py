"""Kathmandu Durbar Square (Basantapur) to its real layout.

Run inside the master .blend (text block "ktm_durbar.py"). Uses the scene's own builders (wh_lib.py) and the
OpenStreetMap footprints of the square (durbar_osm.json: name -> [x, y, w, d, angle] in Blender units, from
pipeline/durbar/osm_footprints.py). What it does:
  1. moves and resizes the temples and buildings that already exist to their surveyed footprints and turns
     them to the square's real grid (about 12.5 degrees off north);
  2. builds the monuments that were missing: Trailokya Mohan Narayan, Narayan temple, Gopinath, Kageshwor,
     Mahendreshwar, Tarani Devi, the two Shiva temples by Kasthamandap, Maru (Ashok) Ganesh, Saraswati,
     Laxmi Narayan Sattal, Simha Sattal, Ashok Ganesh Dyochhen, and the Hanuman Dhoka palace wings with the
     Lohan Chowk towers (Kirtipur, Bhaktapur/Lakshmi Bilas, Patan) around the nine-storey Basantapur tower;
  3. clears the generic city houses from the square and the palace.
Everything it creates goes into WH_Landmarks; nothing existing is deleted (cleared house faces are kept in
KTM_ReplacedGeneric as a copy).
"""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix

NS = {}
exec(bpy.data.texts['wh_lib.py'].as_string(), NS)
pagoda, newar_house, bx, cy, M, empty = NS['pagoda'], NS['newar_house'], NS['bx'], NS['cy'], NS['M'], NS['empty']

OSM = json.load(open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/osm_tiles/durbar_osm.json')))
GRID = math.radians(-12.5)          # the square's buildings are turned ~12.5 degrees clockwise from north
LOG = []


def bbox(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)


def family(root):
    objs = [root] + list(root.children_recursive)
    off = bpy.data.objects.get('Offerings_' + root.name)
    return objs, off


def place(name, target, mode='u', rot=None, fit=None, zscale=None):
    """move root `name` so its footprint matches target [x, y, w, d] (Blender units) and its axes are turned
    to `rot` (absolute; default the square's grid). mode 'u': uniform scale from the footprint, 'xy': footprint
    only (height kept), 'keep': move only."""
    root = bpy.data.objects.get(name)
    if not root: LOG.append(('missing', name)); return
    objs, off = family(root)
    a0 = root.matrix_world.to_euler().z
    Rinv = Matrix.Rotation(-a0, 4, 'Z')
    pts = [Rinv @ (o.matrix_world @ Vector(c)) for o in objs if o.type == 'MESH' for c in o.bound_box]
    x0 = min(p.x for p in pts); x1 = max(p.x for p in pts); y0 = min(p.y for p in pts); y1 = max(p.y for p in pts)
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    cur = max(x1 - x0, y1 - y0)
    tx, ty, tw, td = target[:4]
    want = fit or max(tw, td)
    s = 1.0 if mode == 'keep' else want / cur
    sz = s if mode == 'u' else (zscale or 1.0)
    rz = GRID if rot is None else rot
    # world transform: undo the old turn, centre -> origin, scale, turn to the grid, move to the footprint
    T = (Matrix.Translation((tx, ty, 0)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((s, s, sz, 1))
         @ Matrix.Translation(-c) @ Rinv)
    for o in [root] + ([off] if off else []):
        o.matrix_world = T @ o.matrix_world
    LOG.append((name, round(s, 2), (round(tx, 2), round(ty, 2))))


def group_majudega():
    """the Maju Dega pieces were never parented; gather them under one empty"""
    e = bpy.data.objects.get('MajuDega')
    if e: return e
    e = empty('MajuDega', 'WH_Landmarks', (0, 1.9, 0))
    for o in list(bpy.data.collections['WH_House'].all_objects):
        if o.parent is None and o is not e:
            p = o.matrix_world.translation
            if abs(p.x) < 1.6 and abs(p.y - 1.9) < 1.6:
                mw = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw
    return e


def fp(name):
    v = OSM[name]; return v


# ---------------------------------------------------------------- 1. existing monuments to their footprints
group_majudega()
place('MajuDega', fp('Maju Dega Mandir'))
place('Kasthamandap', fp('Kasthamandap'))
place('Jagannath', fp('Jagan Nath Temple'))
place('Taleju', fp('Taleju Temple'))
place('ShivaParvati', fp('Shiva Parvati Temple'), mode='xy', zscale=1.0, rot=GRID)
place('BigBell', fp('Taleju Bell'), mode='u')
place('KaalBhairav', fp('Kal Bhairab Temple'), mode='u', fit=0.75)
place('KrishnaMandir', [5.98, 6.38, 1.0, 1.0], mode='u')                          # octagonal Krishna temple
place('NauTalle', [12.0, -1.95, 1.9, 1.9], mode='keep')                            # Basantapur tower: south-west corner of Lohan Chowk, on Nasal Chowk's south side
place('Hanuman', [10.05, 3.35, 0.7, 0.7], mode='keep')                              # beside the golden gate (Hanuman Dhoka)
for n in ('Column_Base', 'Column_Shaft', 'Column_Capital', 'Column_Plate', 'Column_Ornament', 'Column_Umbrella'):
    o = bpy.data.objects.get(n)
    if o: o.location.x += 9.7 - 10.2; o.location.y += 5.75 - 4.0                    # Pratap Malla's column, before Degutaleju

# ---------------------------------------------------------------- 2. missing monuments
def new_pagoda(name, f, steps, tiers, step_h=0.14, pinn='gold', wallm=None, open_ground=False, base_fit=1.0, rot=GRID):
    if bpy.data.objects.get(name): return
    x, y, w, d = f[:4]
    base = min(w, d) * base_fit
    shrink = base * 0.07
    top = base - (steps - 1) * shrink
    tw = []
    wh = top * 0.36
    for k in range(tiers):
        h = 0.42 if k == 0 else 0.3
        eh = wh * (1.55 if k == 0 else 1.45)
        tw.append((wh, h, eh, 0.22 + 0.04 * (tiers - k), 0.35)); wh *= 0.78
    e = pagoda(name, (x, y, 0), rot, steps, step_h, base, shrink, tw, open_ground=open_ground, pinn=pinn, wallm=wallm)
    LOG.append(('built', name))
    return e


new_pagoda('TrailokyaMohan', fp('Trailokya Mohan Mandir'), 5, 3)
new_pagoda('NarayanMandir', fp('Narayan Mandir'), 3, 2)
new_pagoda('Gopinath', fp('Gopinath Temple'), 3, 3)
new_pagoda('Kageshwor', fp('Kageshwor Temple'), 3, 2, pinn='plaster')
new_pagoda('Mahendreshwar', [13.7, 11.75, 1.0, 1.0], 3, 2)
new_pagoda('TaraniDevi', fp('Tarani Devi Temple'), 2, 3, base_fit=1.1)
new_pagoda('ShivaTemple_N', fp('Shiva Temple'), 3, 2)
new_pagoda('ShivaTemple_S', [-4.76, -1.97, 0.62, 0.62], 2, 1)
new_pagoda('MaruGanesh', [-1.64, 1.26, 0.55, 0.55], 2, 2, step_h=0.08, wallm=M('Gold'))
new_pagoda('SaraswatiShrine', [4.97, 5.39, 0.5, 0.5], 2, 1, step_h=0.08)


def sattal(name, f, floors, h, mat='Knit_NewarBrick', white=False):
    if bpy.data.objects.get(name): return
    x, y, w, d = f[:4]
    newar_house(name, (x, y, 0), GRID, max(w, d), h, floors, M(mat), dpt=min(w, d), fringe=True, white_ground=white)
    LOG.append(('built', name))


sattal('LaxmiNarayanSattal', fp('Laxmi Narayan Sattal'), 2, 0.95)
sattal('SimhaSattal', fp('Simha Sattal'), 2, 0.9)
sattal('AshokGaneshDyochhen', fp('Ashoka Ganesha Dyochhen'), 3, 1.25)

# ---------------------------------------------------------------- 3. palace wings, Kumari Ghar, Gaddi Baithak
BLD = json.load(open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/osm_tiles/durbar_buildings.json')))
F = 0.42


def retire(name):
    """move an old object (and its children) out of the export, into KTM_ReplacedGeneric"""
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


def court(spec):
    """a building from its OSM outline (and courtyards): brick or white walls with carved windows on every
    floor, wooden shop fronts or doorways on the ground floor, tiled eaves and roof"""
    name, floors, style = spec['name'], spec['floors'], spec['style']
    if bpy.data.objects.get(name): return
    H = floors * F + 0.12
    newar = style == 'newar'
    mats = [M('Knit_PalaceWhite' if not newar else 'Knit_NewarBrick'), M('Knit_DarkWood'), M('Glass_Window'),
            M('Knit_TempleRoof') if newar else M('Knit_PalaceShade'), M('Knit_RedWood') if newar else M('Knit_PalaceWhite')]
    bm = bmesh.new()
    rings = [(spec['outer'], 1)] + [(list(reversed(r)), -1) for r in spec['inner']]
    tops, bots = [], []

    def quad(a, b, c, d, mi):
        f = bm.faces.new([bm.verts.new(a), bm.verts.new(b), bm.verts.new(c), bm.verts.new(d)]); f.material_index = mi; return f

    for ring, kind in rings:
        n = len(ring)
        tv = [bm.verts.new((x, y, H)) for x, y in ring]
        bv = [bm.verts.new((x, y, 0)) for x, y in ring]
        for k in range(n):
            a, b = k, (k + 1) % n
            f = bm.faces.new([bv[a], bv[b], tv[b], tv[a]]); f.material_index = 0
            tops.append(bm.edges.get([tv[a], tv[b]]) or bm.edges.new([tv[a], tv[b]]))
            bots.append(bm.edges.get([bv[a], bv[b]]) or bm.edges.new([bv[a], bv[b]]))
        for k in range(n):
            (x0, y0), (x1, y1) = ring[k], ring[(k + 1) % n]
            L = math.hypot(x1 - x0, y1 - y0)
            if L < 0.12: continue
            ux, uy = (x1 - x0) / L, (y1 - y0) / L
            nx, ny = uy, -ux                                     # away from the building (outer ccw, inner cw)
            def P(t, z, o): return (x0 + ux * t + nx * o, y0 + uy * t + ny * o, z)
            # tiled eave all round
            quad(P(-0.1, H - 0.13, 0.16), P(L + 0.1, H - 0.13, 0.16), P(L + 0.1, H - 0.02, 0), P(-0.1, H - 0.02, 0), 3)
            # floor bands
            for f_ in range(1, floors):
                z = f_ * F + 0.05
                quad(P(0, z, 0.012), P(L, z, 0.012), P(L, z + 0.04, 0.012), P(0, z + 0.04, 0.012), 1 if newar else 4)
            # windows
            nwin = max(1, int(L / 0.28))
            for w in range(nwin):
                t = (w + 0.5) * L / nwin
                for f_ in range(floors):
                    z = f_ * F + 0.05
                    if f_ == 0:
                        if newar and w % 2 == 0:      # wooden shop front / doorway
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
    for f in bm.faces:                                           # roof faces point up
        if f.calc_center_median().z >= H - 0.001 and f.normal.z < 0: f.normal_flip()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.data.collections['WH_Landmarks'].objects.link(ob)
    LOG.append(('court', name, floors))
    return ob


retire('GaddiBaithak')
retire('KumariGhar')
for spec in BLD:
    court(spec)


def tower(name, x, y, size, floors, tiers):
    if bpy.data.objects.get(name): return
    e = empty(name, 'WH_Landmarks', (x, y, 0)); e.rotation_euler = (0, 0, GRID)
    h = 0.42 * floors
    bx(name + '_Body', size, size, h, (0, 0, h / 2), M('Knit_NewarBrick'), parent=e)
    for f in range(1, floors):
        bx(f'{name}_Band{f}', size + 0.04, size + 0.04, 0.05, (0, 0, 0.42 * f), M('Knit_DarkWood'), parent=e)
        for s in (-1, 1):
            bx(f'{name}_Win{f}_{s}', size * 0.55, 0.04, 0.2, (0, s * (size / 2 + 0.01), 0.42 * f + 0.22), M('Knit_DarkWood'), parent=e)
            bx(f'{name}_WinX{f}_{s}', 0.04, size * 0.55, 0.2, (s * (size / 2 + 0.01), 0, 0.42 * f + 0.22), M('Knit_DarkWood'), parent=e)
    z = h; wh = size * 0.5
    for k in range(tiers):
        NS['hip_local'](f'{name}_Roof{k}', wh * 1.35, z, z + 0.3, wh * 0.45, e)
        z += 0.3
        if k < tiers - 1:
            wh *= 0.7; bx(f'{name}_Drum{k}', 2 * wh, 2 * wh, 0.25, (0, 0, z + 0.125), M('Knit_NewarBrick'), parent=e); z += 0.25
    cy(name + '_Gajur', 0.08, 0.0, 0.25, (0, 0, z + 0.12), M('Gold'), parent=e)
    LOG.append(('tower', name))


# Lohan Chowk: the Basantapur (Nautale) tower is the existing one; the other three towers at the corners
tower('KirtipurTower', 14.55, -2.2, 0.7, 4, 1)
tower('LakshmiBilasTower', 14.5, 0.6, 0.75, 4, 2)     # Bhaktapur tower
tower('LalitpurTower', 11.6, 0.75, 0.75, 5, 2)        # Patan tower

result_log = LOG
