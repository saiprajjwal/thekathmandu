# Prayer flags at Swayambhu and Boudha as they hang: strings of small cotton flags (~24 x 30 cm) packed edge to edge
# in the five colours in order (blue, white, red, green, yellow), each flag hanging from the cord and turned a little
# by the wind. The placeholder flags (0.85 m boxes every 1.3-2 m) give the strings' path; the boxes go to
# KTM_ReplacedGeneric. exec in the master.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

REP = bpy.data.collections['KTM_ReplacedGeneric']
TARGETS = {'SWY_Flags': 2.6, 'SWY_StairFlags': 2.6, 'BDH_Flags': 3.4}     # break a string where flags are further apart (m)
FLAG_W, FLAG_H, PITCH = 0.24 / 12, 0.30 / 12, 0.27 / 12
random.seed(7)


def islands(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bm.verts.ensure_lookup_table()
    seen, out = set(), []
    for v in bm.verts:
        if v.index in seen: continue
        st, comp = [v], []; seen.add(v.index)
        while st:
            a = st.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        mi = {f.material_index for c in comp for f in c.link_faces}
        vs = [c.co.copy() for c in comp]
        span = max((p - q).length for p in vs for q in vs) if len(vs) <= 24 else 99
        out.append(dict(first=min(c.index for c in comp), vs=vs, mat=min(mi), span=span))
    bm.free()
    out.sort(key=lambda d: d['first'])
    return out


def rebuild(o, gap_m):
    I = islands(o)
    flags = [d for d in I if d['span'] < 0.2]               # the placeholder flags (cords and poles are kept)
    keep = [d for d in I if d['span'] >= 0.2]
    pts = []
    for d in flags:
        c = sum(d['vs'], Vector()) / len(d['vs'])
        top = max(v.z for v in d['vs'])
        pts.append(Vector((c.x, c.y, top)))
    strings, cur = [], [pts[0]] if pts else []
    for p in pts[1:]:
        if (p - cur[-1]).length * 12 > gap_m: strings.append(cur); cur = [p]
        else: cur.append(p)
    if cur: strings.append(cur)
    bm = bmesh.new()
    nflags = 0
    for s in strings:
        if len(s) < 2: continue
        k = 0
        for a, b in zip(s, s[1:]):
            d = b - a; L = d.length
            if L < 1e-6: continue
            t = d / L
            side = Vector((-t.y, t.x, 0))
            if side.length < 1e-6: side = Vector((1, 0, 0))
            side.normalize()
            n = max(1, int(L / PITCH))
            for i in range(n):
                p = a + t * (L * (i + 0.5) / n)
                tw = math.radians(random.uniform(-28, 28))       # the wind turns each flag about the cord
                down = Vector((0, 0, -1)) * math.cos(tw) + side * math.sin(tw)
                hw = FLAG_W / 2
                q = [p - t * hw, p + t * hw, p + t * hw + down * FLAG_H, p - t * hw + down * FLAG_H]
                vf = [bm.verts.new(x) for x in q]
                f = bm.faces.new(vf); f.material_index = k % 5
                g = bm.faces.new([bm.verts.new(x) for x in reversed(q)]); g.material_index = k % 5   # seen from behind
                k += 1; nflags += 1
            # the cord
            up = Vector((0, 0, 0.0012))
            cv = [bm.verts.new(x) for x in (a, b, b + up, a + up)]
            f = bm.faces.new(cv); f.material_index = 5
            bm.faces.new([bm.verts.new(x) for x in (a + up, b + up, b, a)]).material_index = 5
    keep_obj = o.copy(); keep_obj.data = o.data; keep_obj.name = o.name + '_boxes'
    for c in list(keep_obj.users_collection): c.objects.unlink(keep_obj)
    REP.objects.link(keep_obj)
    old_mats = [m for m in o.data.materials][:5]
    cord = bpy.data.materials.get('Knit_DarkWood')
    bm.transform(o.matrix_world.inverted())
    me = bpy.data.meshes.new(o.name + '_strings'); bm.to_mesh(me); bm.free()
    for m in old_mats: me.materials.append(m)
    me.materials.append(cord)
    o.data = me
    o['flags_real'] = 1
    return dict(strings=len(strings), flags=nflags, kept_parts=len(keep))


def build():
    out = {}
    for n, gap in TARGETS.items():
        o = bpy.data.objects.get(n)
        if not o or o.get('flags_real'): continue
        out[n] = rebuild(o, gap)
    return out
