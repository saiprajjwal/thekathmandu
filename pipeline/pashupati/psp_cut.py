
import bpy, bmesh
from mathutils import Vector
P = bpy.app.driver_namespace['psp']
H, river_d, inside, COMPLEX, RECT, RIVER_W = P['H'], P['river_d'], P['inside'], P['COMPLEX'], P['RECT'], P['RIVER_W']
cx = sum(p.x for p in COMPLEX) / len(COMPLEX); cy = sum(p.y for p in COMPLEX) / len(COMPLEX)
CG = [Vector((cx + (p.x - cx) * 1.12, cy + (p.y - cy) * 1.12)) for p in COMPLEX]
x0, y0, x1, y1 = RECT
def bld_test(p): return inside(p, CG) or river_d(p) < RIVER_W + 0.75 or H(p.x, p.y) > 0.04
def tree_test(p): return inside(p, CG) or river_d(p) < RIVER_W + 1.0 or abs(H(p.x, p.y)) > 0.03
for o in list(bpy.data.objects):
    if not o.name.endswith('_preP'): continue
    base = o.name[:-5]
    if not base.startswith(('OSM_', 'Roofs_', 'Trees_')): continue
    tgt = bpy.data.objects.get(base)
    if not tgt: continue
    test = tree_test if base.startswith('Trees_') else bld_test
    bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world
    seen = set(); kill = []
    for f in bm.faces:
        if f.index in seen: continue
        isl = []; stack = [f]; seen.add(f.index)
        while stack:
            g = stack.pop(); isl.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); stack.append(h)
        c = sum((mw @ g.calc_center_median() for g in isl), Vector()) / len(isl)
        if x0 - 1 < c.x < x1 + 1 and y0 - 1 < c.y < y1 + 1 and test(Vector((c.x, c.y))):
            kill.extend(isl)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(tgt.data); bm.free(); tgt.data.update()
