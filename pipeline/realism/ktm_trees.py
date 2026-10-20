# Sphere-canopy trees of the core zone -> placements for the realistic instanced tree (src/world/Trees.js).
# Every canopy island (Pipal material) becomes one tree: its centre, crown width and top. The source objects move
# to KTM_ReplacedGeneric so the zone export leaves them out. Writes public/data/trees.json (Blender units).
import bpy, bmesh, json, re
from mathutils import Vector

REP = bpy.data.collections['KTM_ReplacedGeneric']
BOX = (-50.68, -92.92, 130.02, 73.43)          # kathmandu-core
COLLS = ['KTM_Parks', 'KTM_Greenery', 'WH_Trees', 'KTM_Dharahara', 'KTM_NewRoad']
CANOPY = re.compile(r'Pipal|Leaf|Foliage|Canopy')


def islands(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    bm.faces.ensure_lookup_table()
    seen, out = set(), []
    for f in bm.faces:
        if f.index in seen: continue
        stack, comp = [f], []
        seen.add(f.index)
        while stack:
            g = stack.pop(); comp.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); stack.append(h)
        mat = ob.material_slots[comp[0].material_index].material if ob.material_slots else None
        vs = [v.co for g in comp for v in g.verts]
        out.append((mat.name if mat else '', vs))
    bm.free()
    return out


def run(out_json):
    trees, moved = [], []
    for cn in COLLS:
        for o in list(bpy.data.collections[cn].all_objects):
            if o.type != 'MESH' or REP in o.users_collection or not o.visible_get(): continue
            if not any(s.material and re.search(r'Pipal|Leaf|Foliage|Canopy|Tree|Bark', s.material.name) for s in o.material_slots): continue
            c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
            if not (BOX[0] < c.x < BOX[2] and BOX[1] < c.y < BOX[3]): continue
            for name, vs in islands(o):
                if not CANOPY.search(name) or len(vs) < 8: continue
                xs = [v.x for v in vs]; ys = [v.y for v in vs]; zs = [v.z for v in vs]
                w = max(max(xs) - min(xs), max(ys) - min(ys))
                trees.append([round((max(xs) + min(xs)) / 2, 3), round((max(ys) + min(ys)) / 2, 3), round(w, 3), round(max(zs), 3)])
            for col in list(o.users_collection): col.objects.unlink(o)
            REP.objects.link(o); moved.append(o.name)
    json.dump({'units': 'blender', 'note': 'x, y, crown width, top (Blender units, 1 = 12 m)', 'trees': trees}, open(out_json, 'w'))
    return len(trees), len(moved)
