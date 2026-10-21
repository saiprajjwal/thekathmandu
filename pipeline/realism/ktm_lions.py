# Stone guardian lions from the photo-scanned Durbar Square lion (the decimated scan used beside Kaal Bhairav,
# CC BY 4.0, see credits), placed where real temples have them:
#  - Shiva-Parvati temple, Kathmandu: the pair at the foot of its front steps, facing the square;
#  - Nyatapola, Bhaktapur: the third pair of stair guardians (wrestlers, elephants, LIONS, griffins, goddesses)
#    replaces the placeholder blocks of that stage.
# The scan's mesh is shared (linked data); each copy is turned and sized. exec after ktm_pbr.py.
import bpy, math
from mathutils import Vector, Matrix

COLL = bpy.data.collections['WH_Landmarks']
REP = bpy.data.collections['KTM_ReplacedGeneric']
GRID = math.radians(-12.5)
SRC_FACING = math.atan2(0.216, -0.976)          # the scan copy beside Kaal Bhairav faces grid west


def lion_mesh():
    me = bpy.data.meshes.get('ScanLion_Base')
    if me: return me
    src = bpy.data.objects['KaalBhairav_LionL']
    me = src.data.copy(); me.name = 'ScanLion_Base'
    vs = [v.co for v in me.vertices]
    cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2; cy = (min(v.y for v in vs) + max(v.y for v in vs)) / 2
    z0 = min(v.z for v in vs); h = max(v.z for v in vs) - z0
    # base centre at the origin, facing +X, 1 unit tall
    me.transform(Matrix.Rotation(-SRC_FACING, 4, 'Z') @ Matrix.Scale(1 / h, 4) @ Matrix.Translation(Vector((-cx, -cy, -z0))))
    return me


def place(name, pos, facing, height_m, hero, parent=None):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    o = bpy.data.objects.new(name, lion_mesh()); COLL.objects.link(o)
    o.matrix_world = Matrix.Translation(pos) @ Matrix.Rotation(facing, 4, 'Z') @ Matrix.Scale(height_m / 12, 4)
    if hero: o['hero'] = hero
    if parent:
        mw = o.matrix_world.copy(); o.parent = parent; o.matrix_world = mw
    return o


def retire(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    REP.objects.link(o)


def shiva_parvati():
    R = Matrix.Rotation(GRID, 4, 'Z')
    south = math.atan2(-0.976, -0.216)
    out = []
    for i, gx in enumerate((1.56, 2.17)):
        p = R @ Vector((gx, 3.43, 0.02))
        out.append(place(f'ShivaParvati_Lion{i}', p, south, 1.35, 'durbar').name)
    return out


def nyatapola():
    ny = bpy.data.objects.get('Nyatapola')
    if not ny: return []
    c = ny.matrix_world.translation
    out = []
    for n in ('Nyatapola_Guard2-1', 'Nyatapola_Guard21'):
        g = bpy.data.objects.get(n)
        if not g or REP in g.users_collection: continue
        bb = [g.matrix_world @ Vector(b) for b in g.bound_box]
        base = Vector((sum(v.x for v in bb) / 8, sum(v.y for v in bb) / 8, min(v.z for v in bb)))
        h = (max(v.z for v in bb) - base.z) * 12
        out.append((base, h, g))
    if len(out) != 2: return []
    mid = (out[0][0] + out[1][0]) / 2
    facing = math.atan2(mid.y - c.y, mid.x - c.x)          # down the stair, away from the temple
    names = []
    for i, (base, h, g) in enumerate(out):
        names.append(place(f'Nyatapola_Lion{i}', base, facing, max(1.2, h * 0.95), g.get('hero'), g.parent).name)
        for k in list(g.children_recursive) + [g]: retire(k)
    return names


def build():
    return dict(shiva=shiva_parvati(), nyatapola=nyatapola())
