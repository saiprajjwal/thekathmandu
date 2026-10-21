# True heights in Kathmandu Durbar Square, and temple bells at their real size. exec after ktm_pbr.py.
# Taleju stood 67 m (the real temple is ~37 m on its twelve-stage plinth) and Nau Talle (the nine-storey Basantapur
# tower, lower than Taleju), Degu Taleju and Trailokya Mohan were all taller than Taleju. Each is scaled about its base
# (Degu Taleju about its roof-line base on the palace block), with its offerings; UVs are re-laid at real scale.
# Eave bells were ~0.5 m cones: every bell island is halved about its hook.
import bpy, bmesh, math
from mathutils import Vector, Matrix

GRID = math.radians(-12.5)
SCALES = {'Taleju': 0.56, 'NauTalle': 0.68, 'DeguTaleju': 0.6, 'TrailokyaMohan': 0.65}
TALEJU_BASE = (12.64, 10.825)          # plinth centre, grid frame


def scale_about(o, piv, k):
    o.matrix_world = Matrix.Translation(piv) @ Matrix.Scale(k, 4) @ Matrix.Translation(-piv) @ o.matrix_world


def heights():
    done = {}
    for name, k in SCALES.items():
        o = bpy.data.objects[name]
        if o.get('scaled_real'): continue
        piv = (Matrix.Rotation(GRID, 4, 'Z') @ Vector((*TALEJU_BASE, 0))) if name == 'Taleju' else o.matrix_world.translation.copy()
        scale_about(o, piv, k); o['scaled_real'] = k
        off = bpy.data.objects.get('Offerings_' + name)
        if off and not off.get('scaled_real'): scale_about(off, piv, k); off['scaled_real'] = k
        bpy.context.view_layer.update()
        for c in o.children_recursive:
            if c.type == 'MESH' and any(s.material and s.material.name.startswith('PBR_') for s in c.material_slots):
                world_uv(c)
        done[name] = k
    return done


def bells(k=0.55):
    n = 0
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.name.endswith('_Bells') or not o.get('hero') or o.get('bells_real'): continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        seen = set()
        for v in bm.verts:
            if v in seen: continue
            stack, comp = [v], []
            seen.add(v)
            while stack:
                a = stack.pop(); comp.append(a)
                for e in a.link_edges:
                    b = e.other_vert(a)
                    if b not in seen: seen.add(b); stack.append(b)
            piv = Vector((sum(c.co.x for c in comp) / len(comp), sum(c.co.y for c in comp) / len(comp), max(c.co.z for c in comp)))
            for c in comp: c.co = piv + (c.co - piv) * k
        bm.to_mesh(o.data); bm.free(); o['bells_real'] = 1; n += 1
    return n
