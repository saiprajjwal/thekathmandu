# Low-poly-but-real vehicle kit built with bmesh: metres, +X forward, Z up, ground at z=0.
import bpy, bmesh, math
from mathutils import Vector, Matrix

MATS = {}
def mat(name, rgba, rough=.5, metal=0., emit=0.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgba; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = rgba; b.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = rgba
    MATS[name] = m; return m

def obj_from_bm(bm, name, material, bevel=0, segs=2, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = segs; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(35)
        md.harden_normals = False
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(name, material, size, loc, bevel=0, segs=2, taper_top=None, shear_top=0., rot=0.):
    """size (x,y,z) metres; loc = centre of the bottom face. taper_top (sx, sy) scales the top face; shear_top moves it in x."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z = (v.co.z + .5) * size[2]
        if v.co.z > size[2] * .5:
            if taper_top: v.co.x *= taper_top[0]; v.co.y *= taper_top[1]
            v.co.x += shear_top
    if rot: bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    return obj_from_bm(bm, name, material, bevel, segs)

def profile_body(name, material, profile, width, y0=0., bevel=.04, segs=3):
    """Extrude a side profile [(x,z),...] (counter-clockwise) across width centred on y0."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y0 - width / 2, z)) for x, z in profile]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    nv = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=nv, vec=(0, width, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(bm, name, material, bevel, segs)

def cyl(name, material, r, depth, loc, axis='Y', segs=16, r2=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r2 if r2 is not None else r, depth=depth)
    if axis == 'Y': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(math.pi/2, 3, 'X'))
    elif axis == 'X': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(math.pi/2, 3, 'Y'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    o = obj_from_bm(bm, name, material, smooth=smooth)
    return o

def sphere(name, material, r, loc, scale=(1,1,1), segs=12, rings=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    for v in bm.verts: v.co.x *= scale[0]; v.co.y *= scale[1]; v.co.z *= scale[2]
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(loc))
    return obj_from_bm(bm, name, material, smooth=True)

def wheel(prefix, x, y, r, w, M, rim=None, segs=18):
    parts = [cyl(prefix + '_tyre', M['tyre'], r, w, (x, y, r), segs=segs)]
    s = 1 if y > 0 else -1
    parts.append(cyl(prefix + '_rim', rim or M['rim'], r * .58, w * .2, (x, y + s * w * .45, r), segs=segs))
    return parts

def join(objs, name):
    for o in objs:
        for md in list(o.modifiers):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.active_object; o.name = name; o.data.name = name
    return o

def rider(prefix, M, seat, hands, feet, shirt, pants, helmet, lean=.18, sitting=True):
    """Seated rider: seat=(x,z) hip point; hands=(x,z) grip point; feet=(x,z). Returns parts."""
    sx, sz = seat; hx, hz = hands; fx, fz = feet
    sk = mat('skin', (.55, .38, .27, 1), .6)
    p = []
    # thighs to knee, shins to feet
    kx, kz = sx + .38, sz + .02
    for s in (-1, 1):
        y = s * .11
        p.append(limb(prefix + f'_thigh{s}', pants, (sx, y, sz), (kx, y * 1.25, kz), .075))
        p.append(limb(prefix + f'_shin{s}', pants, (kx, y * 1.25, kz), (fx, y * 1.35, fz + .05), .06))
        p.append(box(prefix + f'_shoe{s}', mat('shoe', (.08, .07, .07, 1), .7), (.24, .1, .09), (fx + .06, y * 1.35, fz), bevel=.02))
    # torso leaning forward
    tz = sz + .58; tx = sx + .58 * math.sin(lean) + .04
    p.append(limb(prefix + '_torso', shirt, (sx + .02, 0, sz + .05), (tx, 0, tz), .17, flat=(.95, 1.25)))
    # arms to grips
    for s in (-1, 1):
        sh = (tx - .02, s * .2, tz - .04); el = ((tx + hx) / 2 - .02, s * .24, (tz + hz) / 2 - .06)
        p.append(limb(prefix + f'_upper{s}', shirt, sh, el, .055))
        p.append(limb(prefix + f'_fore{s}', shirt, el, (hx, s * .26, hz), .045))
        p.append(sphere(prefix + f'_hand{s}', sk, .045, (hx, s * .26, hz)))
    # neck + head + helmet
    p.append(sphere(prefix + '_head', sk, .1, (tx + .03, 0, tz + .2), (1, .92, 1.1)))
    if helmet:
        p.append(sphere(prefix + '_helmet', helmet, .135, (tx + .02, 0, tz + .24), (1.12, 1, .95)))
        p.append(box(prefix + '_visor', mat('visor', (.05, .06, .08, 1), .15, .6), (.06, .22, .09), (tx + .15, 0, tz + .18), bevel=.02))
    else:
        p.append(sphere(prefix + '_hair', mat('hair', (.05, .04, .04, 1), .7), .105, (tx + .01, 0, tz + .25), (1.05, .98, .75)))
    return p

def limb(name, material, a, b, r, flat=None, segs=8):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r * .88, depth=L)
    if flat:
        for v in bm.verts: v.co.x *= flat[0]; v.co.y *= flat[1]
    for v in bm.verts: v.co.z += L / 2
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=rot)
    bmesh.ops.translate(bm, verts=bm.verts, vec=a)
    return obj_from_bm(bm, name, material, smooth=True)
