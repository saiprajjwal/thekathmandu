# Realism pass for the other sites: the temples, palaces, stupas and Newar houses of Patan, Bhaktapur,
# Pashupatinath, Boudha and Swayambhu get the same PBR materials (brick, timber, carved wood, tiles, gilt, stone,
# lime plaster) and Newar roofs as Kathmandu Durbar Square, and are exported as one hero file per site.
# Selection is by mesh bounds (many objects keep their origin at 0,0,0 with world-space vertices).
# exec after ktm_pbr.py and ktm_roofs.py.
import bpy
from mathutils import Vector

REP = bpy.data.collections['KTM_ReplacedGeneric']
SITES = {
    'patan': [47.88, -407.14, 277.86, -185.34],
    'bhaktapur': [918.5, -370.17, 1099.19, -222.3],
    'pashupatinath': [261.43, -37.47, 409.27, 128.88],
    'boudha': [376.42, 91.91, 540.68, 239.78],
    'swayambhu': [-214.94, 17.98, -50.68, 165.85],
    'changunarayan': [943.14, 54.95, 1058.12, 165.85],
    'kirtipur': [-299.5, -305.5, -178.0, -180.7],
    'thimi': [614.6, -296.24, 700.84, -162.23],
    'gokarna': [622.82, 258.26, 737.8, 369.16],
    'dakshinkali': [-461.34, -998.6, -280.65, -813.77],
    'budhanilkantha': [384.63, 618.69, 532.47, 748.07],
}
SKIP_COLL = ('OSM', 'Roofs', 'City', 'Valley', 'Terrain', 'Atmos', 'KTM_ReplacedGeneric', 'Veh', 'People', 'Traffic', 'KTM_CityGround')
STUPA_MAP = {   # whitewashed domes and drums, ochre/saffron trims stay as they are
    'Knit_StoneWhite': 'PBR_Whitewash', 'Knit_StoneWhite2': 'PBR_Whitewash', 'Knit_Whitewash': 'PBR_Whitewash',
    'Knit_DurbarPave': 'PBR_Paving',
}


def centre(o):
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return sum(bb, Vector()) / 8


def site_of(o):
    c = centre(o)
    for sid, b in SITES.items():
        if b[0] < c.x < b[2] and b[1] < c.y < b[3]:
            return sid
    return None


def candidates():
    out = {s: [] for s in SITES}
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.get('hero') or not o.users_collection: continue
        if any(c.name.startswith(SKIP_COLL) for c in o.users_collection): continue
        if o.name.startswith(('Veh', 'Bike', 'Ped', 'Person', 'Crowd', 'Offerings')) or 'Flag' in o.name: continue
        ms = [s.material.name for s in o.material_slots if s.material]
        stupa = any(k in o.name for k in ('Stupa', 'Dome', 'Harmika', 'Chaitya', 'Chilancho'))
        if not any(m in MAP or (stupa and m in STUPA_MAP) for m in ms): continue
        s = site_of(o)
        if s: out[s].append(o)
    return out


def build(dry=False):
    cand = candidates()
    res = {}
    for sid, objs in cand.items():
        res[sid] = dict(n=len(objs), polys=sum(len(o.data.polygons) for o in objs))
        if dry or not objs: continue
        for o in objs:
            if any(k in o.name for k in ('Stupa', 'Dome', 'Harmika', 'Chaitya', 'Chilancho')):
                for s in o.material_slots:
                    if s.material and s.material.name in STUPA_MAP:
                        s.material = bpy.data.materials[STUPA_MAP[s.material.name]]
        r = apply_hero(sid, objs)
        res[sid]['mats'] = r['changed']
    if not dry:
        done, skipped = rebuild_all(tuple(cand.keys()))
        res['roofs'] = len(done)
    return res
