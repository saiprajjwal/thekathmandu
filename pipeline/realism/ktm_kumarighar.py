# Kumari Ghar (the house of the living goddess, Basantapur): a three-storey Newar palace round a courtyard, famous
# for its carved windows. Every plain window pane of the block (outer faces and the courtyard) gets a carved timber
# window: a moulded frame, the Newar lintel and sill running out past it in "wings", a carved crest above and a fine
# lattice over the opening; the top-floor windows of the outer faces project as latticed bays (sanjhya). On the front,
# toward the square, the central window is gilded, and the entrance is framed by a gilded torana with a pair of white
# stone lions at the steps. exec after ktm_pbr.py and ktm_lions.py.
import bpy, bmesh, math
from mathutils import Vector, Matrix

COLL = bpy.data.collections['WH_Landmarks']
GRID = math.radians(-12.5)
NAME = 'KumariGhar_Court'


def panes(o):
    """the Glass_Window quads of the block: centre, outward normal, width axis, width, z range (world)"""
    me = o.data; mw = o.matrix_world; nm = mw.to_3x3()
    gi = [i for i, m in enumerate(me.materials) if m and m.name == 'Glass_Window']
    out = []
    for p in me.polygons:
        if p.material_index not in gi: continue
        vs = [mw @ me.vertices[i].co for i in p.vertices]
        n = (nm @ p.normal).normalized(); n.z = 0
        if n.length < 0.5: continue
        n.normalize(); a = Vector((-n.y, n.x, 0))
        c = sum(vs, Vector()) / len(vs)
        w = max((v - c).dot(a) for v in vs) * 2
        out.append(dict(c=c, n=n, a=a, w=w, z0=min(v.z for v in vs), z1=max(v.z for v in vs)))
    return out


class B:
    def __init__(self):
        self.bm = bmesh.new()

    def box(self, c, a, n, a0, a1, n0, n1, z0, z1, mi):
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        for v in r['verts']:
            pa = (a0 + a1) / 2 + v.co.x * (a1 - a0); pn = (n0 + n1) / 2 + v.co.y * (n1 - n0); pz = (z0 + z1) / 2 + v.co.z * (z1 - z0)
            q = c + a * pa + n * pn; v.co = Vector((q.x, q.y, pz))
        for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mi


def window(b, P, bay=False, gilt=False):
    c, a, n, w, z0, z1 = P['c'], P['a'], P['n'], P['w'], P['z0'], P['z1']
    hw = w / 2; f = 0.011; fm = 2 if gilt else 0          # frame width; frame material
    d = 0.045 if bay else 0.0
    # moulded frame
    b.box(c, a, n, -hw - f, -hw, 0, 0.012 + d, z0, z1, fm)
    b.box(c, a, n, hw, hw + f, 0, 0.012 + d, z0, z1, fm)
    # sill and lintel, running out past the frame (the Newar window's wings)
    b.box(c, a, n, -hw - 0.045, hw + 0.045, 0, 0.016 + d, z0 - 0.012, z0, fm)
    b.box(c, a, n, -hw - 0.05, hw + 0.05, 0, 0.018 + d, z1, z1 + 0.012, fm)
    # carved crest above the lintel
    b.box(c, a, n, -hw * 0.75, hw * 0.75, 0, 0.008, z1 + 0.012, z1 + 0.032, 2 if gilt else 0)
    b.box(c, a, n, -hw * 0.35, hw * 0.35, 0, 0.008, z1 + 0.032, z1 + 0.044, 2 if gilt else 0)
    if bay:                                               # the bay's sides and its little hood
        for s in (-1, 1):
            b.box(c, a, n, s * hw - 0.004, s * hw + 0.004, 0.0, d + 0.012, z0, z1, 0)
        b.box(c, a, n, -hw - 0.02, hw + 0.02, 0, d + 0.03, z1 + 0.044, z1 + 0.052, 0)
        b.box(c, a, n, -hw - 0.02, hw + 0.02, 0, d + 0.02, z0 - 0.04, z0 - 0.012, 0)    # carved apron below
    # lattice over the opening
    lz = 0.006 + d
    nv = max(3, int(w / 0.016)); nh = max(3, int((z1 - z0) / 0.018))
    for i in range(1, nv):
        x = -hw + w * i / nv
        b.box(c, a, n, x - 0.0018, x + 0.0018, lz, lz + 0.004, z0, z1, 0)
    for j in range(1, nh):
        z = z0 + (z1 - z0) * j / nh
        b.box(c, a, n, -hw, hw, lz, lz + 0.004, z - 0.0018, z + 0.0018, 0)
    b.box(c, a, n, -hw, hw, 0.001 + d * 0.8, 0.003 + d * 0.8, z0, z1, 1)      # dark interior behind


def build():
    o = bpy.data.objects[NAME]
    P = panes(o)
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    ctr = sum(vs, Vector()) / len(vs); ctr.z = 0
    north = Vector((math.sin(-GRID), math.cos(GRID), 0))
    # outer faces: the pane faces away from the block's centre and lies on the bounding walls
    R = Matrix.Rotation(-GRID, 3, 'Z')
    g = [R @ v for v in vs]
    gx0, gx1 = min(v.x for v in g), max(v.x for v in g); gy0, gy1 = min(v.y for v in g), max(v.y for v in g)
    def outer(p):
        q = R @ p['c']
        return min(abs(q.x - gx0), abs(q.x - gx1), abs(q.y - gy0), abs(q.y - gy1)) < 0.25 and (p['c'] - ctr).dot(p['n']) > 0
    top = max(p['z1'] for p in P)
    front = [p for p in P if outer(p) and p['n'].dot(north) > 0.9]
    gold = None
    if front:
        fl1 = [p for p in front if p['z1'] < top - 0.1]
        if fl1:
            fx = sum(((p['c'] - ctr).dot(fl1[0]['a'])) for p in fl1) / len(fl1)
            gold = min(fl1, key=lambda p: abs((p['c'] - ctr).dot(p['a']) - fx))
    b = B(); n_bay = n_win = 0
    for p in P:
        is_out = outer(p)
        bay = is_out and p['z1'] > top - 0.05
        window(b, p, bay=bay, gilt=(p is gold))
        n_bay += bay; n_win += 1
    name = 'KumariGhar_CarvedWindows'
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me = bpy.data.meshes.new(name); b.bm.to_mesh(me); b.bm.free()
    for m in ('PBR_CarvedWood', 'Glass_Window', 'PBR_Gilt'): me.materials.append(bpy.data.materials[m])
    w = bpy.data.objects.new(name, me); COLL.objects.link(w); w['hero'] = o.get('hero', 'durbar')
    world_uv(w)
    entrance = entrance_dress(o, ctr, north)
    return dict(windows=n_win, bays=n_bay, gilded=bool(gold), entrance=entrance)


def entrance_dress(o, ctr, north):
    """front door: the central painted door on the face toward the square; gilded torana over it, lions at the steps"""
    me = o.data; mw = o.matrix_world; nm = mw.to_3x3()
    pi = [i for i, m in enumerate(me.materials) if m and m.name == 'PBR_PaintedWood']
    doors = []
    for p in me.polygons:
        if p.material_index not in pi: continue
        n = (nm @ p.normal).normalized()
        c = mw @ p.center
        if n.dot(north) > 0.9 and (c - ctr).dot(north) > 0:
            vs = [mw @ me.vertices[i].co for i in p.vertices]
            a = Vector((-n.y, n.x, 0))
            doors.append(dict(c=c, n=Vector((n.x, n.y, 0)).normalized(), a=a, w=max((v - c).dot(a) for v in vs) * 2,
                              z0=min(v.z for v in vs), z1=max(v.z for v in vs)))
    if not doors: return None
    fx = sum((d['c'] - ctr).dot(doors[0]['a']) for d in doors) / len(doors)
    d = min(doors, key=lambda d: abs((d['c'] - ctr).dot(d['a']) - fx))
    b = B(); c, a, n, hw = d['c'], d['a'], d['n'], d['w'] / 2
    b.box(c, a, n, -hw - 0.012, -hw, 0, 0.014, d['z0'], d['z1'] + 0.012, 0)          # carved door frame
    b.box(c, a, n, hw, hw + 0.012, 0, 0.014, d['z0'], d['z1'] + 0.012, 0)
    b.box(c, a, n, -hw - 0.04, hw + 0.04, 0, 0.018, d['z1'] + 0.012, d['z1'] + 0.026, 0)
    # torana: a gilded semicircular panel over the lintel (in steps), with a finial
    R = hw + 0.03
    for k in range(10):
        t0, t1 = math.pi * k / 10, math.pi * (k + 1) / 10
        x0, x1 = -R * math.cos(t0), -R * math.cos(t1)
        zt = d['z1'] + 0.026 + R * 0.75 * max(math.sin(t0), math.sin(t1))
        b.box(c, a, n, min(x0, x1), max(x0, x1), 0, 0.01, d['z1'] + 0.026, zt, 2)
    b.box(c, a, n, -0.006, 0.006, 0, 0.012, d['z1'] + 0.026 + R * 0.75, d['z1'] + 0.05 + R * 0.75, 2)
    b.box(c, a, n, -hw - 0.05, hw + 0.05, 0, 0.06, d['z0'] - 0.002, d['z0'] + 0.012, 3)   # stone step
    name = 'KumariGhar_Entrance'
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old)
    me2 = bpy.data.meshes.new(name); b.bm.to_mesh(me2); b.bm.free()
    for m in ('PBR_CarvedWood', 'Glass_Window', 'PBR_Gilt', 'PBR_Stone'): me2.materials.append(bpy.data.materials[m])
    e = bpy.data.objects.new(name, me2); COLL.objects.link(e); e['hero'] = o.get('hero', 'durbar')
    world_uv(e)
    # the white stone lions either side of the steps (the scanned lion, whitewashed)
    white = bpy.data.materials.get('PBR_LionWhite') or bpy.data.materials.new('PBR_LionWhite')
    white.use_nodes = True; pr = white.node_tree.nodes['Principled BSDF']
    pr.inputs['Base Color'].default_value = (0.8, 0.78, 0.72, 1); pr.inputs['Roughness'].default_value = 0.75; white['tex_m'] = 1.0
    lm = bpy.data.meshes.get('ScanLion_White')
    if not lm:
        lm = bpy.data.meshes['ScanLion_Base'].copy(); lm.name = 'ScanLion_White'
        lm.materials.clear(); lm.materials.append(white)
    face = math.atan2(n.y, n.x)
    for i, s in enumerate((-1, 1)):
        nm_ = f'KumariGhar_Lion{i}'
        old = bpy.data.objects.get(nm_)
        if old: bpy.data.objects.remove(old)
        p = c + a * s * (hw + 0.07) + n * 0.05
        L = bpy.data.objects.new(nm_, lm); COLL.objects.link(L)
        L.matrix_world = Matrix.Translation((p.x, p.y, d['z0'])) @ Matrix.Rotation(face, 4, 'Z') @ Matrix.Scale(1.3 / 12, 4)
        L['hero'] = o.get('hero', 'durbar')
    return dict(door_w_m=round(d['w'] * 12, 1))
