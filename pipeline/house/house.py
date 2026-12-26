# A Samakhusi family house on Saibaba Sadak, modelled from Street View (May 2024): four storeys of pale pink
# plaster with grey trim, arched windows with white frames and fanlights, a red-tiled skirt roof wrapping the
# first floor, a steel-railed balcony over the porch with carved wooden pillars, deep grey eaves, a hipped
# penthouse roof, and the compound wall with the grey gate (gold studs, gold finials, swastika and Ganesh).
# Metres, Z up. Facade faces -Y; x runs left to right as seen from the lane; front wall at y = 0.
import bpy, bmesh, sys, math
sys.path.insert(0, '/home/claude/veh')
from lib import *
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)

C = {
 'wall': mat('wall', (.88, .71, .66, 1), .9), 'wall2': mat('wall2', (.80, .68, .64, 1), .9),
 'trim': mat('trim', (.40, .46, .49, 1), .7), 'plinth': mat('plinth', (.45, .47, .48, 1), .9),
 'tile': mat('tile', (.55, .16, .12, 1), .8), 'tile2': mat('tile2', (.47, .12, .09, 1), .8),
 'frame': mat('frame', (.93, .93, .91, 1), .5), 'glass': mat('glass', (.10, .14, .18, 1), .1),
 'grill': mat('grill', (.12, .12, .13, 1), .5), 'rail': mat('rail', (.55, .58, .60, 1), .4, .6),
 'wood': mat('wood', (.33, .14, .08, 1), .7), 'door': mat('door', (.18, .10, .07, 1), .7),
 'gate': mat('gate', (.39, .47, .50, 1), .5, .3), 'gold': mat('gold', (.95, .70, .20, 1), .3, .9),
 'cream': mat('cream', (.88, .80, .72, 1), .9), 'conc': mat('conc', (.52, .51, .49, 1), .95),
 'roof': mat('roof', (.72, .72, .70, 1), .8), 'tank': mat('tank', (.05, .05, .055, 1), .6),
 'cloth1': mat('cloth1', (.75, .08, .08, 1), .9), 'cloth2': mat('cloth2', (.15, .2, .55, 1), .9), 'cloth3': mat('cloth3', (.9, .8, .2, 1), .9),
}
W, D = 9.2, 11.8
parts = []
def P(o): parts.append(o); return o

def hull(name, material, pts):
    bm = bmesh.new()
    for p in pts: bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    return obj_from_bm(bm, name, material)

def arch_window(name, x, z0, w, h, y=-.02, grill=False):
    """A white-framed window with a half-round fanlight: frame, dark glass, mullions, fanlight spokes."""
    r = w / 2
    arc = [(x + r * math.cos(a), z0 + h + r * math.sin(a)) for a in [i / 12 * math.pi for i in range(13)]]
    outer = [(x - r - .08, z0 - .08), (x + r + .08, z0 - .08)] + [(x + (r + .08) * math.cos(a), z0 + h + (r + .08) * math.sin(a)) for a in [i / 12 * math.pi for i in range(13)]]
    P(profile_body(name + '_f', C['frame'], outer, .1, y0=y - .01, bevel=0))
    P(profile_body(name + '_g', C['glass'], [(x - r + .05, z0 + .03), (x + r - .05, z0 + .03)] + [(x + (r - .05) * math.cos(a), z0 + h + (r - .05) * math.sin(a)) for a in [i / 12 * math.pi for i in range(13)]], .1, y0=y - .03, bevel=0))
    # mullions: centre post, transom at the spring of the arch, three fanlight spokes
    P(box(name + '_m', C['frame'], (.05, .03, h), (x, y - .09, z0)))
    P(box(name + '_t', C['frame'], (w, .03, .05), (x, y - .09, z0 + h - .025)))
    for a in (math.pi / 4, math.pi / 2, 3 * math.pi / 4):
        P(limb(name + f'_s{a:.1f}', C['frame'], (x, y - .09, z0 + h), (x + (r - .05) * math.cos(a), y - .09, z0 + h + (r - .05) * math.sin(a)), .018, segs=4))
    P(box(name + '_sill', C['frame'], (w + .3, .14, .06), (x, y - .08, z0 - .14)))
    if grill:
        for k in range(1, 6): P(box(name + f'_gr{k}', C['grill'], (.015, .02, h - .05), (x - r + k * w / 6, y - .11, z0 + .03)))
        for k in range(1, 3): P(box(name + f'_gh{k}', C['grill'], (w - .1, .02, .015), (x, y - .11, z0 + k * h / 3)))
    # an open casement leaf on some windows, like the photo
    return

def rect_window(name, x, z0, w, h, y=-.02, leaves=2):
    P(box(name + '_f', C['frame'], (w + .16, .1, h + .16), (x, y - .02, z0 - .08)))
    P(box(name + '_g', C['glass'], (w - .06, .1, h - .06), (x, y - .04, z0 + .03)))
    for k in range(1, leaves): P(box(name + f'_m{k}', C['frame'], (.05, .03, h), (x - w / 2 + k * w / leaves, y - .1, z0)))
    P(box(name + '_t', C['frame'], (w, .03, .05), (x, y - .1, z0 + h * .72)))
    P(box(name + '_sill', C['frame'], (w + .25, .14, .06), (x, y - .08, z0 - .12)))

def railing(name, x0, x1, y, z, h=1.0, step=.12, along='x'):
    L = abs(x1 - x0)
    if along == 'x':
        P(box(name + '_top', C['rail'], (L, .06, .05), ((x0 + x1) / 2, y, z + h - .05)))
        P(box(name + '_mid', C['rail'], (L, .03, .03), ((x0 + x1) / 2, y, z + .12)))
        n = int(L / step)
        for k in range(n + 1): P(box(name + f'_b{k}', C['rail'], (.025, .025, h - .1), (x0 + k * L / max(n, 1), y, z + .05)))
    else:
        P(box(name + '_top', C['rail'], (.06, L, .05), (y, (x0 + x1) / 2, z + h - .05)))
        n = int(L / step)
        for k in range(n + 1): P(box(name + f'_b{k}', C['rail'], (.025, .025, h - .1), (y, x0 + k * L / max(n, 1), z + .05)))

def tile_skirt(name, x0, x1, y_wall, z_top, out=.95, drop=.55, rows=5, side=False):
    """A sloping band of red clay tiles from the wall (high) out over the floor below (low), in courses."""
    for k in range(rows):
        t0, t1 = k / rows, (k + 1) / rows
        m = C['tile'] if k % 2 == 0 else C['tile2']
        za, zb = z_top - drop * t0, z_top - drop * t1
        if not side:
            ya, yb = y_wall - out * t0, y_wall - out * t1 - .04
            P(hull(name + f'_{k}', m, [(x0 - out * t1, ya, za + .05), (x1 + out * t1 * 0, ya, za + .05), (x0 - out * t1, yb, zb), (x1, yb, zb),
                                       (x0 - out * t1, ya, za - .02), (x1, ya, za - .02), (x0 - out * t1, yb, zb - .07), (x1, yb, zb - .07)]))
        else:
            xa, xb = y_wall - out * t0, y_wall - out * t1 - .04
            P(hull(name + f'_{k}', m, [(xa, x0, za + .05), (xa, x1, za + .05), (xb, x0 - out * t1, zb), (xb, x1, zb),
                                       (xa, x0, za - .02), (xa, x1, za - .02), (xb, x0 - out * t1, zb - .07), (xb, x1, zb - .07)]))
    # grey fascia board along the low edge
    if not side: P(box(name + '_fascia', C['trim'], (x1 - x0 + out, .06, .18), ((x0 - out + x1) / 2, y_wall - out - .03, z_top - drop - .2)))
    else: P(box(name + '_fascia', C['trim'], (.06, x1 - x0 + out, .18), (y_wall - out - .03, (x0 - out + x1) / 2, z_top - drop - .2)))

# ---------------------------------------------------------------- the house body
FL = [0.45, 3.35, 6.45, 9.55, 12.4]                  # floor levels: plinth, 1st, 2nd, top, top roof
P(box('plinth', C['plinth'], (W + .1, D + .1, .45), (W / 2, D / 2, 0)))
# ground floor: left block at the front line, porch recessed on the right
P(box('g_left', C['wall'], (5.7, D, FL[1] - FL[0]), (5.7 / 2, D / 2, FL[0])))
P(box('g_right', C['wall'], (W - 5.7, D - 1.7, FL[1] - FL[0]), (5.7 + (W - 5.7) / 2, 1.7 + (D - 1.7) / 2, FL[0])))
for i, x in enumerate((1.25, 2.85, 4.45)): arch_window(f'gw{i}', x, 1.3, .95, 1.25, grill=i == 0)
P(box('porch_door', C['door'], (1.1, .08, 2.3), (7.0, 1.66, FL[0])))
P(box('porch_door_frame', C['frame'], (1.3, .06, 2.45), (7.0, 1.69, FL[0])))
arch_window('porch_w', 8.45, 1.4, .7, 1.1, y=1.68)
# carved wooden porch pillars, the lathe-turned kind with rings and a block capital
for i, x in enumerate((5.95, 8.95)):
    P(cyl(f'pil{i}', C['wood'], .17, FL[1] - FL[0] - .3, (x, .25, FL[0] + (FL[1] - FL[0] - .3) / 2), axis='Z', segs=12))
    for k, zz in enumerate((.6, 1.2, 1.9, 2.4)): P(cyl(f'pil{i}r{k}', C['wood'], .22, .12, (x, .25, FL[0] + zz), axis='Z', segs=12))
    P(box(f'pil{i}cap', C['wood'], (.5, .5, .3), (x, .25, FL[1] - .3)))
    P(box(f'pil{i}base', C['wood'], (.45, .45, .2), (x, .25, FL[0])))
P(box('porch_floor', C['conc'], (W - 5.7, 1.7, .05), (5.7 + (W - 5.7) / 2, .85, FL[0])))
# first-floor slab edge band, then the red tile skirt round the front and the left side
P(box('slab1', C['trim'], (W + .2, D + .2, .2), (W / 2, D / 2, FL[1] - .2)))
tile_skirt('skirt_front', 0, W, 0, FL[1] + .85, out=1.05, drop=.75, rows=6)
tile_skirt('skirt_side', 0, D, 0, FL[1] + .85, out=1.05, drop=.75, rows=6, side=True)
# first floor
P(box('f1', C['wall'], (W, D, FL[2] - FL[1]), (W / 2, D / 2, FL[1])))
for i, x in enumerate((1.6, 3.4)): arch_window(f'fw{i}', x, FL[1] + .95, 1.05, 1.15)
P(box('bal_door', C['door'], (.9, .08, 2.2), (6.1, -.02, FL[1])))
rect_window('fw2', 7.9, FL[1] + .9, 1.2, 1.3)
# balcony over the porch: slab, steel railing, a towel drying on it
P(box('bal_slab', C['trim'], (W - 5.4, 1.1, .16), (5.4 + (W - 5.4) / 2, -.55, FL[1] + .75)))
railing('bal_rail', 5.4, W, -1.07, FL[1] + .91, h=1.0)
railing('bal_rail_s', -1.07, 0, W, FL[1] + .91, h=1.0, along='y')
P(box('towel', C['cloth3'], (.6, .02, .5), (6.3, -1.1, FL[1] + 1.4)))
# second-floor slab: the deep grey eave band
P(box('eave2', C['trim'], (W + 1.2, D + 1.0, .32), (W / 2, D / 2 - .3, FL[2] - .32)))
# second floor
P(box('f2', C['wall2'], (W, D, FL[3] - FL[2]), (W / 2, D / 2, FL[2])))
for i, x in enumerate((1.5, 3.3)): arch_window(f'sw{i}', x, FL[2] + .95, .9, 1.05)
rect_window('sw2', 7.0, FL[2] + .85, 1.8, 1.45, leaves=3)
# terrace at the front left with laundry on the rail
railing('ter_rail', 0, 4.6, -.75, FL[2], h=.95)
for k, (m, x) in enumerate(((C['cloth1'], .7), (C['frame'], 1.5), (C['cloth2'], 2.4), (C['cloth3'], 3.3))): P(box(f'laundry{k}', m, (.6, .02, .5), (x, -.78, FL[2] + .45)))
# top eave band
P(box('eave3', C['trim'], (W + 1.0, D + .8, .3), (W / 2, D / 2 - .2, FL[3] - .3)))
# top floor: a penthouse over the front right with a hipped roof; roof terrace parapet and water tanks
P(box('top', C['wall'], (5.6, 6.5, FL[4] - FL[3]), (3.6 + 5.6 / 2, .6 + 6.5 / 2, FL[3])))
rect_window('tw1', 6.4, FL[3] + .8, 1.6, 1.3, y=.58, leaves=2)
rect_window('tw2', 4.6, FL[3] + .9, .8, 1.1, y=.58, leaves=1)
P(box('top_eave', C['trim'], (6.6, 7.5, .22), (3.6 + 5.6 / 2, .6 + 6.5 / 2, FL[4])))
P(box('top_roof', C['roof'], (6.5, 7.4, 1.5), (3.6 + 5.6 / 2, .6 + 6.5 / 2, FL[4] + .22), taper_top=(.12, .3)))
P(box('top_ridge', C['trim'], (.15, 2.4, .12), (3.6 + 5.6 / 2, .6 + 6.5 / 2, FL[4] + 1.68)))
# small stair room with its own little hip roof at the back left
P(box('stair', C['wall2'], (2.8, 3.0, 2.5), (1.6, D - 2.0, FL[3])))
P(box('stair_roof', C['roof'], (3.3, 3.5, .9), (1.6, D - 2.0, FL[3] + 2.5), taper_top=(.2, .3)))
railing('roof_rail', 0, 3.5, .3, FL[3], h=.9)
P(cyl('tank1', C['tank'], .55, 1.2, (8.0, D - 1.5, FL[3] + .6), axis='Z', segs=14))
P(cyl('tank2', C['tank'], .45, 1.0, (6.8, D - 1.4, FL[3] + .5), axis='Z', segs=14))
P(box('solar', C['glass'], (1.8, 1.0, .05), (5.5, D - 1.0, FL[3] + 1.0)))
# side wall windows (left side, facing x-)
for i, y in enumerate((3.0, 6.5, 9.5)):
    for z in (FL[0] + 1.2, FL[1] + 1.0, FL[2] + 1.0):
        P(box(f'side_f{i}{z:.0f}', C['frame'], (.1, 1.0, 1.3), (-.04, y, z)))
        P(box(f'side_g{i}{z:.0f}', C['glass'], (.1, .84, 1.14), (-.07, y, z + .08)))

# ---------------------------------------------------------------- compound wall and gate
WY = -2.3                                        # boundary line along the lane
P(box('yard', C['conc'], (W + .6, -WY + .1, .04), (W / 2, WY / 2, 0)))
def wall_seg(name, x0, x1, h=1.25):
    L = x1 - x0
    P(box(name, C['cream'], (L, .25, h), ((x0 + x1) / 2, WY, 0)))
    P(box(name + '_cap', C['trim'], (L + .06, .32, .08), ((x0 + x1) / 2, WY, h)))
    # the recessed grey-edged panel on the street face
    P(box(name + '_pan', C['trim'], (L - .5, .02, h - .45), ((x0 + x1) / 2, WY - .135, .2)))
    P(box(name + '_pan2', C['cream'], (L - .62, .02, h - .57), ((x0 + x1) / 2, WY - .15, .26)))
def pillar(name, x, h=2.1):
    P(box(name, C['cream'], (.45, .45, h), (x, WY, 0)))
    P(box(name + '_cap', C['trim'], (.55, .55, .1), (x, WY, h)))
pillar('pl0', -.2); pillar('pl1', 4.15); pillar('pl2', W + .3)
# gate: two leaves of horizontal grey slats in a frame, gold rosette studs, finials along the top
gx0, gx1, gh = .05, 3.9, 1.95
P(box('gate_frame', C['gate'], (gx1 - gx0, .08, .08), ((gx0 + gx1) / 2, WY, gh - .08)))
P(box('gate_frame_b', C['gate'], (gx1 - gx0, .08, .08), ((gx0 + gx1) / 2, WY, .05)))
for x in (gx0 + .04, (gx0 + gx1) / 2, gx1 - .04): P(box(f'gate_post{x:.1f}', C['gate'], (.08, .08, gh), (x, WY, 0)))
for k in range(9):
    z = .2 + k * .18
    P(box(f'gate_slat{k}', C['gate'], (gx1 - gx0 - .1, .05, .13), ((gx0 + gx1) / 2, WY - .02, z)))
for k in range(9):
    for x in (.45, 1.35, 2.55, 3.45):
        P(sphere(f'stud{k}_{x}', C['gold'], .035, (x, WY - .06, .27 + k * .18), (1, .5, 1), segs=8, rings=5))
# gold swastika and a Ganesh plaque on the gate, as in the photo
cx, cz = 2.0, 1.55
P(box('svast_v', C['gold'], (.05, .03, .3), (cx, WY - .07, cz - .15))); P(box('svast_h', C['gold'], (.3, .03, .05), (cx, WY - .07, cz - .025)))
for dx, dz, sx, sz in ((.125, .125, .05, .05), (-.125, -.125, .05, .05)): P(box(f'svast_a{dx}', C['gold'], (sx, .03, .15), (cx + dx, WY - .07, cz + (0 if dz > 0 else -.15))))
P(box('svast_t', C['gold'], (.15, .03, .05), (cx + .075, WY - .07, cz + .125))); P(box('svast_b', C['gold'], (.15, .03, .05), (cx - .075, WY - .07, cz - .175)))
P(sphere('ganesh', C['gold'], .14, (.9, WY - .07, 1.2), (1, .35, 1.3), segs=10, rings=6))
P(sphere('lakshmi', C['gold'], .11, (3.0, WY - .07, 1.45), (1, .35, 1.3), segs=10, rings=6))
for k in range(16):
    x = gx0 + .12 + k * (gx1 - gx0 - .24) / 15
    P(limb(f'fin_rod{k}', C['gold'], (x, WY, gh), (x, WY, gh + .22), .012, segs=4))
    P(cyl(f'fin_tip{k}', C['gold'], .045, .14, (x, WY, gh + .28), axis='Z', segs=6, r2=0.0))
# wall to the right of the gate with a grey railing on top, and the side boundary walls
wall_seg('w_right', 4.4, W + .1, h=1.1)
railing('w_rail', 4.4, W + .1, WY, 1.18, h=.75, step=.1)
P(box('w_left_side', C['cream'], (.22, -WY, 1.6), (-.25, WY / 2, 0)))
P(box('w_right_side', C['cream'], (.22, -WY, 1.4), (W + .35, WY / 2, 0)))
# the house number plate and an outdoor lamp on the pillar
P(box('lamp_post', C['grill'], (.06, .06, .35), (4.15, WY, 2.2)))
P(sphere('lamp', C['frame'], .1, (4.15, WY, 2.65), (1, 1, 1.3), segs=8, rings=6))

house = join(parts, 'SamakhusiHouse')
print('TRIS', sum(len(p.vertices) - 2 for p in house.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/house.blend')
