# Red cloth valances on the eaves. Newar temples and palace roofs carry a pleated red cloth (with a ruffled,
# scalloped hem and a cream binding at the top) along every eave, below the tiles. The placeholder eave
# "fringe" boards (8-vertex boxes, *_F0..F3 and *_Fringe*) of the hero buildings become such valances: the same
# span and drop, hung on the outer face. Originals are kept as copies in KTM_ReplacedGeneric. exec after ktm_pbr.py.
import bpy, bmesh, math, re
from mathutils import Vector, Matrix

REP = bpy.data.collections['KTM_ReplacedGeneric']
PAT = re.compile(r'(_F\d+|_Fringe\d*)$')
VERSION = 2


def plain(name, rgb, rough, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal; m['tex_m'] = 1.0
    return m


RED = plain('PBR_Valance', (0.40, 0.02, 0.018), 0.9)        # temple cloth: deep red, matte
TRIM = plain('PBR_ValanceTrim', (0.82, 0.76, 0.62), 0.7)       # cream binding along the top


def roof_centre(o):
    """centre of the roof the board belongs to (the board's parent or its name without the suffix)"""
    base = PAT.sub('', o.name)
    r = bpy.data.objects.get(base) or o.parent
    if r is None or r.type != 'MESH' or not r.data.vertices:
        return None
    vs = [r.matrix_world @ v.co for v in r.data.vertices]
    return sum(vs, Vector()) / len(vs)


def valance(o):
    board = bpy.data.objects.get(o.name + '_board')      # rebuilding: start again from the kept board
    src = board if board else o
    vs = [src.matrix_world @ v.co for v in src.data.vertices]
    c = sum(vs, Vector()) / 8
    z1 = max(v.z for v in vs); z0 = min(v.z for v in vs)
    # horizontal axes of the board: the long one is the span
    pts = sorted(vs, key=lambda p: p.z)[:4]
    best = None
    for i in range(4):
        for j in range(i + 1, 4):
            d = pts[j] - pts[i]; d.z = 0
            if best is None or d.length > best.length: best = d
    u = best.normalized(); L = best.length
    t = Vector((-u.y, u.x, 0))
    T = max(abs((p - c).dot(t)) for p in vs) * 2
    rc = roof_centre(o)
    if rc is not None and (c - rc).dot(t) < 0: t = -t                  # t points out, away from the roof
    if L < 0.02 or z1 - z0 < 0.005: return None
    D = z1 - z0                                                      # same drop as the board
    face = c + t * (T / 2 + 0.0012)                                  # hung just proud of the board's outer face
    N = max(8, int(L / 0.0068))                                      # pleats ~8 cm apart
    scal = max(2, round(L / 0.028))                                  # scallops ~34 cm wide
    bm = bmesh.new()
    top, bot = [], []
    for i in range(N + 1):
        s = i / N
        x = -L / 2 + L * s
        pleat = 0.0016 if i % 2 else 0.0
        hem = D * (0.82 + 0.18 * abs(math.sin(math.pi * s * scal)))  # ruffled, scalloped hem
        p = face + u * x + t * pleat
        top.append(bm.verts.new(Vector((p.x, p.y, z1))))
        bot.append(bm.verts.new(Vector((p.x, p.y, z1 - hem))))
    # the binding and the back of the cloth are plain strips (one quad each)
    def strip(x0, x1, off, za, zb):
        a, b = face + u * x0 + t * off, face + u * x1 + t * off
        return [bm.verts.new(Vector((a.x, a.y, za))), bm.verts.new(Vector((b.x, b.y, za))),
                bm.verts.new(Vector((b.x, b.y, zb))), bm.verts.new(Vector((a.x, a.y, zb)))]
    def addf(vs, mi, out):
        f = bm.faces.new(vs); f.material_index = mi
        f.normal_update()
        if f.normal.dot(t) * out < 0: f.normal_flip()
    for i in range(N):
        addf([top[i], top[i + 1], bot[i + 1], bot[i]], 0, 1)                   # pleated cloth, outside
    addf(strip(-L / 2, L / 2, 0.0021, z1 + 0.0005, z1 - D * 0.12), 1, 1)       # cream binding
    addf(strip(-L / 2, L / 2, -0.0012, z1, z1 - D * 0.8), 0, -1)              # cloth seen from under the eave
    if not board:
        keep = o.copy(); keep.name = o.name + '_board'; REP.objects.link(keep)
        if 'hero' in keep: del keep['hero']
    bm.transform(o.matrix_world.inverted())
    me = bpy.data.meshes.new(o.name + '_valance'); bm.to_mesh(me); bm.free()
    me.materials.append(RED); me.materials.append(TRIM)
    o.data = me
    o['valance'] = VERSION
    return L


def build(heroes=None, zones=None):
    """hero boards (all, or of the given heroes); with zones={id: bbox}, the boards of temples inside those zones too"""
    n, span, skipped = 0, 0.0, []
    def in_zone(o):
        if not zones: return False
        c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
        return any(b[0] < c.x < b[2] and b[1] < c.y < b[3] for b in zones.values())
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or not PAT.search(o.name) or o.get('valance') == VERSION: continue
        if REP in o.users_collection: continue
        if o.get('hero'):
            if heroes and o['hero'] not in heroes: continue
        elif not in_zone(o): continue
        if not o.get('valance') and len(o.data.vertices) != 8: skipped.append(o.name); continue
        L = valance(o)
        if L: n += 1; span += L
        else: skipped.append(o.name)
    return dict(n=n, span_m=round(span * 12), skipped=skipped[:20], nskipped=len(skipped))
