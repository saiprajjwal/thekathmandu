import bpy, bmesh, math
from mathutils import Vector, Matrix
from lib import obj_from_bm

def lathe(name, material, prof, segs=24, smooth=True, z0=0., x=0., y=0.):
    """Revolve [(r, z), ...] (bottom to top) about Z; r=0 ends are closed with a fan."""
    bm = bmesh.new(); rings = []
    for r, z in prof:
        if r <= 1e-4: rings.append([bm.verts.new((x, y, z + z0))]); continue
        rings.append([bm.verts.new((x + r * math.cos(2 * math.pi * i / segs), y + r * math.sin(2 * math.pi * i / segs), z + z0)) for i in range(segs)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1: continue
        for i in range(segs):
            j = (i + 1) % segs
            if len(a) == 1: bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    if len(rings[0]) > 1: bm.faces.new(list(reversed(rings[0])))
    if len(rings[-1]) > 1: bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(bm, name, material, smooth=smooth)

def ring_of(n, r, z, fn, phase=0.):
    for i in range(n):
        a = phase + 2 * math.pi * i / n
        fn(i, a, r * math.cos(a), r * math.sin(a), z)

def arch(name, material, w, h, depth, loc, rot, segs=6):
    """A round-headed opening slab (w wide, h tall to the crown) standing on loc, facing along rot."""
    pts = [(-w / 2, 0), (w / 2, 0)]
    sh = h - w / 2
    for k in range(segs + 1):
        t = math.pi * k / segs
        pts.append((w / 2 * math.cos(t), sh + w / 2 * math.sin(t)))
    pts = [pts[0], pts[1]] + pts[2:]
    bm = bmesh.new(); vs = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)], vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    return obj_from_bm(bm, name, material)

