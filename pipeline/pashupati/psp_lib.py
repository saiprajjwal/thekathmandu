
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
NS = bpy.app.driver_namespace
if 'ktm_lib' not in NS:
    ns = {}
    exec(bpy.data.texts['wh_lib.py'].as_string(), ns)
    NS['ktm_lib'] = ns
L = NS['ktm_lib']
geo = L['geo']
def G(la, lo):
    x, y = geo(la, lo)
    return Vector((x, y))
RIVER = [(371.18,78.11),(369.72,78.71),(369.22,79.08),(368.85,79.49),(368.62,79.74),(368.25,80.03),(367.44,80.54),(365.57,82.06),(362.3,83.39),(360.39,83.43),(358.97,83.08),(357.47,81.76),(356.15,80.45),(355.53,78.46),(355.13,76.33),(355.37,74.49),(355.81,73.07),(356.32,72.19),(357.77,70.99),(360.17,69.53),(361.08,68.58),(361.73,67.25),(361.74,66.44),(361.32,65.72),(360.57,65.32),(359.38,64.78),(356.99,63.89),(356.19,63.43),(354.03,60.48),(352.01,56.78),(350.34,54.68),(349.23,52.47),(348.53,50.94),(348.04,49.57),(347.57,47.85),(347.37,46.44),(347.17,44.84),(347.18,43.79),(347.37,42.48),(347.71,40.92),(347.77,38.82),(347.84,36.8),(347.92,35.54),(348.22,32.96)]
RIVER = [Vector(p) for p in RIVER]
RIVER = [Vector((392.5, 77.0)), Vector((380.0, 77.5)), Vector((374.0, 77.6))] + RIVER
COMPLEX = [G(*p) for p in [(27.710042,85.347998),(27.710416,85.34821),(27.710869,85.348517),(27.710744,85.348744),(27.710756,85.348777),(27.710661,85.348937),(27.710578,85.349101),(27.710372,85.348865),(27.710321,85.348944),(27.710212,85.348846),(27.710299,85.348708),(27.710197,85.348615),(27.709938,85.348481)]]
MRIG = [G(*p) for p in [(27.710094,85.3494),(27.709952,85.349702),(27.709902,85.349741),(27.709723,85.349757),(27.709662,85.349852),(27.709895,85.350407),(27.710118,85.350636),(27.711065,85.351113),(27.71085,85.351759),(27.710782,85.351795),(27.710947,85.3522),(27.711108,85.352604),(27.711268,85.352947),(27.711354,85.352947),(27.711549,85.352887),(27.711786,85.352246),(27.711982,85.352334),(27.712319,85.351369),(27.712379,85.351138),(27.712426,85.350718),(27.712486,85.350561),(27.712573,85.350481),(27.712649,85.350458),(27.712772,85.35035),(27.712886,85.350125),(27.712893,85.349998),(27.712865,85.349585),(27.712838,85.349442),(27.712823,85.3493),(27.712838,85.349258),(27.712461,85.349064),(27.712211,85.348935),(27.71166,85.349189),(27.711327,85.349634),(27.71096,85.349384),(27.710713,85.349453),(27.710648,85.349614),(27.710601,85.349687)]]
KAILASH = [G(*p) for p in [(27.71096,85.349384),(27.711327,85.349634),(27.71166,85.349189),(27.712211,85.348935),(27.712461,85.349064),(27.712838,85.349258),(27.712927,85.349304),(27.712961,85.349371),(27.713221,85.349285),(27.712788,85.348012),(27.712645,85.347833),(27.712491,85.347682),(27.712351,85.347562),(27.712204,85.347472),(27.712013,85.347381),(27.711657,85.347288),(27.711431,85.34728),(27.711395,85.347622),(27.711491,85.347749),(27.711502,85.347785),(27.711501,85.348119),(27.711414,85.348392),(27.711098,85.349062)]]
TEMPLE = G(27.710465, 85.348665)
TEMPLE_ROT = math.atan2(-0.602, 0.799)
U = Vector((math.cos(TEMPLE_ROT), math.sin(TEMPLE_ROT)))
V = Vector((-U.y, U.x))
RECT = (336.0, 38.0, 392.0, 88.0)
RIVER_W = 0.85
def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def seg_d(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
    return (a + ab * t - p).length
def river_d(p):
    return min(seg_d(p, RIVER[i], RIVER[i + 1]) for i in range(len(RIVER) - 1))
def river_closest(p):
    best = (1e9, None, None)
    for i in range(len(RIVER) - 1):
        a, b = RIVER[i], RIVER[i + 1]; ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
        q = a + ab * t; d = (q - p).length
        if d < best[0]: best = (d, q, ab.normalized())
    return best
def inside(p, poly):
    c = False; n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y + 1e-12) + a.x:
            c = not c
    return c
def poly_sd(p, poly):
    d = min(seg_d(p, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))
    return d if inside(p, poly) else -d
def border_taper(p):
    x0, y0, x1, y1 = RECT
    e = min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y)
    return smooth(0.5, 6.0, e)
BANK = 1.0
def depth(p): return 0.7 * border_taper(p)
def water_z(p): return 0.02 - depth(p)
def H(x, y):
    p = Vector((x, y)); t = border_taper(p)
    d = river_d(p)
    hm = 1.55 * smooth(0.0, 5.0, poly_sd(p, MRIG))
    if hm > 0: hm *= 0.75 + 0.25 * smooth(356, 368, x)
    hk = 0.75 * smooth(0.0, 3.0, poly_sd(p, KAILASH))
    hill = max(hm, hk) * smooth(RIVER_W + 1.6, RIVER_W + 3.8, d) * t
    if d < RIVER_W + BANK:
        wz = water_z(p); bed = wz - 0.07
        if d < RIVER_W: return bed
        return bed + (0.0 - bed) * smooth(RIVER_W, RIVER_W + BANK, d)
    return hill
def zone(name, parent='KTM_Temples3'):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); bpy.data.collections[parent].children.link(c)
    return c
def mat(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = L['plain_mat'](name, color, rough=rough)
    b = m.node_tree.nodes.get('Principled BSDF')
    if b and metal: b.inputs['Metallic'].default_value = metal
    return m
def M(n): return bpy.data.materials[n]
class Builder:
    def __init__(self, name, coll):
        self.name, self.coll = name, coll
        self.bm = bmesh.new(); self.mats = []; self.midx = {}
    def mi(self, m):
        if m.name not in self.midx: self.midx[m.name] = len(self.mats); self.mats.append(m)
        return self.midx[m.name]
    def _add(self, tmp, m, mtx):
        bmesh.ops.transform(tmp, matrix=mtx, verts=tmp.verts)
        k = self.mi(m)
        for f in tmp.faces: f.material_index = k
        me = bpy.data.meshes.new('_t'); tmp.to_mesh(me); tmp.free()
        self.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def box(self, sx, sy, sz, loc, m, rz=0.0, rx=0.0, ry=0.0):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1.0)
        S = Matrix.Diagonal((sx, sy, sz, 1.0))
        self._add(t, m, Matrix.Translation(loc) @ (Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')) @ S)
    def cyl(self, r1, r2, h, loc, m, seg=12, rz=0.0, rx=0.0, ry=0.0):
        t = bmesh.new(); bmesh.ops.create_cone(t, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
        self._add(t, m, Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'))
    def sphere(self, r, loc, m, sub=2, scale=(1, 1, 1), rz=0.0):
        t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=sub, radius=r)
        self._add(t, m, Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((*scale, 1.0)))
    def pyramid(self, hb, ht, z0, z1, loc, m, rz=0.0, scale_y=1.0):
        t = bmesh.new()
        b = [t.verts.new((sx * hb, sy * hb * scale_y, z0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        u = [t.verts.new((sx * ht, sy * ht * scale_y, z1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            j = (i + 1) % 4; t.faces.new((b[i], b[j], u[j], u[i]))
        t.faces.new(u); t.faces.new(list(reversed(b)))
        bmesh.ops.remove_doubles(t, verts=t.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        self._add(t, m, Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z'))
    def done(self, smooth_shade=False):
        me = bpy.data.meshes.new(self.name); self.bm.to_mesh(me); self.bm.free()
        for mm in self.mats: me.materials.append(mm)
        for p in me.polygons: p.use_smooth = smooth_shade
        old = bpy.data.objects.get(self.name)
        if old: bpy.data.objects.remove(old)
        o = bpy.data.objects.new(self.name, me); self.coll.objects.link(o)
        return o
def v3(p2, z): return Vector((p2.x, p2.y, z))

BUMPS = [(370.5, 59.5, 4.8, 1.5), (365.0, 58.0, 4.0, 1.3), (382.0, 46.6, 4.5, 0.9)]
_H0 = H
def H(x, y):
    p = Vector((x, y)); base = _H0(x, y)
    d = river_d(p)
    if d < RIVER_W + BANK: return base
    b = 0.0
    for bx_, by_, r, h in BUMPS:
        q = ((x - bx_) ** 2 + (y - by_) ** 2) ** 0.5
        b = max(b, h * (1 - smooth(r * 0.45, r, q)))
    b *= smooth(RIVER_W + 1.6, RIVER_W + 3.8, d) * border_taper(p)
    return max(base, b)
