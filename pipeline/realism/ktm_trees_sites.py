# The realistic instanced tree beyond the core: the sphere-canopy trees of Patan, Bhaktapur, Pashupatinath, Boudha
# and Swayambhu become placements for src/world/Trees.js (same rule as ktm_trees.py: one tree per canopy island,
# its centre, crown width and top), appended to public/data/trees.json with the site they belong to.
# The source objects move to KTM_ReplacedGeneric. exec after ktm_trees.py (uses islands()).
import bpy, json, re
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
CANOPY = re.compile(r'Pipal|Leaf|Foliage|Canopy')
TREEMAT = re.compile(r'Pipal|Leaf|Foliage|Canopy|Tree|Bark|Forest')
TRUNK = {'Knit_Trunk', 'Knit_Bark', 'Knit_Wood', 'Knit_DarkWood', 'Trunk', 'Bark', 'Wood_Trunk'}
SKIP_COLL = ('OSM', 'Roofs', 'KTM_ReplacedGeneric', 'KTM_CityGround')


def site_at(c):
    for sid, b in SITES.items():
        if b[0] < c.x < b[2] and b[1] < c.y < b[3]: return sid
    return None


def run(trees_json, dry=False):
    data = json.load(open(trees_json))
    trees = list(data['trees'])                              # keep every tree already placed (their sources are retired)
    per, moved = {}, []
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or not o.users_collection or o.get('hero'): continue
        if any(c.name.startswith(SKIP_COLL) for c in o.users_collection): continue
        ms = [s.material.name for s in o.material_slots if s.material]
        if not ms or not all(TREEMAT.search(m) or m in TRUNK for m in ms): continue      # only objects that are trees alone
        if not o.visible_get(): continue
        bb = [o.matrix_world @ Vector(b) for b in o.bound_box]
        sid = site_at(bb[0])
        if not sid or any(site_at(v) != sid for v in bb): continue        # wholly inside one site's export box
        n = 0
        for name, vs in islands(o):
            if not CANOPY.search(name) or len(vs) < 8: continue
            xs = [v.x for v in vs]; ys = [v.y for v in vs]; zs = [v.z for v in vs]
            w = max(max(xs) - min(xs), max(ys) - min(ys))
            if w > 4: continue                                   # a forest patch or ground, not one tree
            p = Vector(((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, 0))
            trees.append([round(p.x, 3), round(p.y, 3), round(w, 3), round(max(zs), 3), sid]); n += 1
        if n:
            per[sid] = per.get(sid, 0) + n
            if not dry:
                for col in list(o.users_collection): col.objects.unlink(o)
                REP.objects.link(o)
            moved.append(o.name)
    if not dry:
        data['trees'] = trees
        data['note'] = 'x, y, crown width, top (Blender units, 1 = 12 m), zone'
        json.dump(data, open(trees_json, 'w'))
    return dict(per=per, moved=len(moved), total=len(trees), ex=moved[:8])
