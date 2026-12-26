# The neighbours along Saibaba Sadak around the Samakhusi house, from Street View (May 2024):
#  N_south  beige house clad in brown tile slips, steel-and-glass balconies, cream bands (south, same side)
#  N_north  cream house with a red tile skirt roof and white railed balconies (north, same side)
#  N_east   peach four-storey house with dark red window frames, behind a weathered garden wall overgrown with
#           hibiscus, bougainvillea and monstera (across the lane)
# Each is its own object: metres, Z up, front wall at y = 0 facing -Y, body x 0..W, depth y 0..D.
import bpy, bmesh, sys, math, random
sys.path.insert(0, '/home/claude/veh')
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(4)
C = {
 'beige': mat('beige', (.86, .76, .58, 1), .9), 'tileclad': mat('tileclad', (.55, .40, .30, 1), .85), 'cream': mat('cream', (.90, .86, .76, 1), .9),
 'peach': mat('peach', (.88, .64, .52, 1), .9), 'peach2': mat('peach2', (.80, .57, .46, 1), .9), 'redframe': mat('redframe', (.42, .12, .10, 1), .6),
 'frame': mat('frame', (.93, .93, .91, 1), .5), 'glass': mat('glass', (.10, .14, .18, 1), .1), 'glassbal': mat('glassbal', (.55, .62, .62, 1), .2),
 'rail': mat('rail', (.62, .64, .66, 1), .4, .6), 'brownrail': mat('brownrail', (.36, .20, .12, 1), .6), 'trim': mat('trim', (.45, .48, .50, 1), .7),
 'tile': mat('tile', (.55, .16, .12, 1), .8), 'tile2': mat('tile2', (.47, .12, .09, 1), .8), 'conc': mat('conc', (.50, .49, .47, 1), .95),
 'wallold': mat('wallold', (.62, .45, .36, 1), .95), 'wallstain': mat('wallstain', (.30, .24, .20, 1), .95),
 'leaf': mat('leaf', (.13, .32, .10, 1), .8), 'leaf2': mat('leaf2', (.20, .42, .14, 1), .8), 'leaf3': mat('leaf3', (.08, .24, .08, 1), .8),
 'bloom': mat('bloom', (.85, .10, .45, 1), .7), 'hibiscus': mat('hibiscus', (.85, .12, .08, 1), .7), 'tank': mat('tank', (.05, .05, .055, 1), .6),
 'bark': mat('bark', (.30, .22, .16, 1), .9), 'mint': mat('mint', (.70, .86, .74, 1), .9),
}
def hull(name, material, pts):
    bm = bmesh.new()
    for p in pts: bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    return obj_from_bm(bm, name, material)

def window(parts, n, x, z, w, h, frame='frame', y=-.02):
    parts.append(box(n + 'f', C[frame], (w + .16, .1, h + .16), (x, y - .02, z - .08)))
    parts.append(box(n + 'g', C['glass'], (w - .06, .1, h - .06), (x, y - .04, z + .03)))
    parts.append(box(n + 'm', C[frame], (.05, .03, h), (x, y - .1, z)))
    parts.append(box(n + 's', C[frame], (w + .25, .14, .06), (x, y - .08, z - .12)))

def railing(parts, n, x0, x1, y, z, h=1.0, m='rail', step=.12):
    L = x1 - x0
    parts.append(box(n + 't', C[m], (L, .06, .05), ((x0 + x1) / 2, y, z + h - .05)))
    for k in range(int(L / step) + 1): parts.append(box(n + f'b{k}', C[m], (.025, .025, h - .1), (x0 + k * L / max(1, int(L / step)), y, z + .05)))

def skirt(parts, n, x0, x1, z, out=.9, drop=.6, rows=5):
    for k in range(rows):
        t0, t1 = k / rows, (k + 1) / rows
        za, zb = z - drop * t0, z - drop * t1
        parts.append(hull(n + f'{k}', C['tile'] if k % 2 == 0 else C['tile2'], [(x0, -out * t0, za + .05), (x1, -out * t0, za + .05), (x0, -out * t1 - .04, zb), (x1, -out * t1 - .04, zb),
                                                                                 (x0, -out * t0, za - .02), (x1, -out * t0, za - .02), (x0, -out * t1 - .04, zb - .07), (x1, -out * t1 - .04, zb - .07)]))
    parts.append(box(n + 'fa', C['trim'], (x1 - x0, .06, .16), ((x0 + x1) / 2, -out - .03, z - drop - .18)))

def floors_body(parts, n, W, D, levels, wall, band='trim'):
    for i in range(len(levels) - 1):
        parts.append(box(f'{n}_f{i}', C[wall], (W, D, levels[i + 1] - levels[i]), (W / 2, D / 2, levels[i])))
        parts.append(box(f'{n}_band{i}', C[band], (W + .3, D + .3, .22), (W / 2, D / 2, levels[i + 1] - .22)))

def bush(parts, n, x, y, z, r, flowers=None, k=7):
    for i in range(k):
        a = random.random() * 6.28; d = random.random() * r * .6
        parts.append(sphere(f'{n}{i}', C[random.choice(['leaf', 'leaf2', 'leaf3'])], r * (.45 + random.random() * .4), (x + math.cos(a) * d, y + math.sin(a) * d * .6, z + random.random() * r * .5), (1, .8, .9), segs=7, rings=5))
    if flowers:
        for i in range(10):
            a = random.random() * 6.28
            parts.append(sphere(f'{n}fl{i}', C[flowers], .07, (x + math.cos(a) * r * .7, y - r * .5 + random.random() * .2, z + random.random() * r * .9), segs=5, rings=4))

def tank(parts, n, x, y, z):
    parts.append(cyl(n, C['tank'], .5, 1.1, (x, y, z + .55), axis='Z', segs=12))

# ------------------------------------------------ south neighbour: beige with tile-slip cladding and glass balconies
def south(W=7.1, D=9.6):
    p = []; L = [0, .45, 3.35, 6.35, 9.35, 12.2]
    p.append(box('s_plinth', C['conc'], (W, D, .45), (W / 2, D / 2, 0)))
    floors_body(p, 's', W, D, L[1:], 'beige', band='cream')
    # brown tile-slip cladding on the left two-thirds of the upper floors
    p.append(box('s_clad', C['tileclad'], (W * .6, .06, L[5] - L[2]), (W * .3, -.03, L[2])))
    for i, z in enumerate((L[1] + .9, L[2] + .9, L[3] + .9, L[4] + .8)):
        window(p, f's_w{i}a', W * .72, z, 1.5, 1.25)
        window(p, f's_w{i}b', W * .25, z, 1.0, 1.25)
    for i, z in enumerate((L[2], L[3])):
        p.append(box(f's_bal{i}', C['cream'], (W * .5, 1.0, .16), (W * .3, -.5, z)))
        p.append(box(f's_balg{i}', C['glassbal'], (W * .5, .04, .9), (W * .3, -1.0, z + .16)))
        p.append(box(f's_balr{i}', C['rail'], (W * .5, .06, .05), (W * .3, -1.0, z + 1.06)))
        # cream fin beams under the balconies, as in the photo
        for k in range(4): p.append(box(f's_fin{i}{k}', C['cream'], (.18, 1.0, .25), (W * .1 + k * W * .14, -.5, z - .25)))
    railing(p, 's_roofr', 0, W, .2, L[5], h=.9)
    tank(p, 's_tank', W - 1.2, D - 1.3, L[5])
    # compound wall with brown railing on top and a lamp on the pillar
    p.append(box('s_wall', C['beige'], (W, .25, 1.2), (W / 2, -2.3, 0)))
    railing(p, 's_wrail', 0, W, -2.3, 1.2, h=.9, m='brownrail', step=.15)
    p.append(box('s_pillar', C['beige'], (.45, .45, 1.9), (W - .2, -2.3, 0)))
    return join(p, 'N_south')

# ------------------------------------------------ north neighbour: cream with red skirt roof and white railings
def north(W=6.1, D=9.8):
    p = []; L = [.4, 3.3, 6.3, 9.3, 12.0]
    p.append(box('n_plinth', C['conc'], (W, D, .4), (W / 2, D / 2, 0)))
    floors_body(p, 'n', W, D, L, 'cream')
    skirt(p, 'n_sk', 0, W, L[1] + .8)
    for i, z in enumerate((L[0] + 1.0, L[1] + 1.0, L[2] + 1.0, L[3] + .9)):
        window(p, f'n_w{i}a', W * .3, z, 1.2, 1.25); window(p, f'n_w{i}b', W * .72, z, 1.0, 1.25)
    p.append(box('n_bal', C['cream'], (W * .6, .9, .15), (W * .62, -.45, L[2])))
    railing(p, 'n_balr', W * .32, W * .92, -.9, L[2] + .15)
    skirt(p, 'n_sk2', 0, W, L[3] + .1, out=.6, drop=.35, rows=3)
    tank(p, 'n_tank', 1.2, D - 1.3, L[4] - .3)
    p.append(box('n_wall', C['cream'], (W, .25, 1.3), (W / 2, -2.3, 0)))
    p.append(box('n_gate', C['trim'], (2.6, .08, 1.8), (W * .4, -2.32, 0)))
    return join(p, 'N_north')

# ------------------------------------------------ across the lane: peach house behind an overgrown garden wall
def east(W=8.9, D=11.0):
    p = []; L = [.45, 3.4, 6.4, 9.4, 12.3]
    p.append(box('e_plinth', C['conc'], (W, D, .45), (W / 2, D / 2, 0)))
    floors_body(p, 'e', W, D, L, 'peach', band='peach2')
    for i, z in enumerate((L[0] + 1.0, L[1] + 1.0, L[2] + 1.0, L[3] + .9)):
        for j, x in enumerate((W * .2, W * .5, W * .8)): window(p, f'e_w{i}{j}', x, z, 1.1, 1.35, frame='redframe')
    p.append(box('e_eave', C['peach2'], (W + .8, D + .8, .25), (W / 2, D / 2, L[4] - .25)))
    tank(p, 'e_tank', W - 1.5, D - 1.5, L[4])
    # the garden between the house and the lane: a weathered peach wall, stained at the foot, and the plants over it
    gy = -1.9
    p.append(box('e_gwall', C['wallold'], (W + 4, .3, 1.9), (W / 2, gy, 0)))
    p.append(box('e_gstain', C['wallstain'], (W + 4.02, .32, .5), (W / 2, gy, 0)))
    p.append(box('e_gcap', C['wallold'], (W + 4.1, .38, .08), (W / 2, gy, 1.9)))
    railing(p, 'e_grail', W * .55, W + 2, gy, 1.98, h=.8, m='trim', step=.14)
    for i in range(8):
        x = -1.5 + i * (W + 3) / 7
        bush(p, f'e_bush{i}', x, gy + .9, 1.4, 1.1 + random.random() * .5, flowers=random.choice(['bloom', 'hibiscus', None]))
    # a monstera clump and a young tree in the garden
    for k in range(6):
        a = k / 6 * 6.28
        p.append(hull(f'e_mon{k}', C['leaf3'], [(W * .7, gy + .8, 1.5), (W * .7 + math.cos(a) * .9, gy + .8 + math.sin(a) * .5, 2.2), (W * .7 + math.cos(a + .4) * .9, gy + .8 + math.sin(a + .4) * .5, 2.1), (W * .7 + math.cos(a + .2) * .5, gy + .8 + math.sin(a + .2) * .3, 2.5)]))
    p.append(cyl('e_trunk', C['bark'], .14, 4.0, (1.5, gy + 1.8, 2.0), axis='Z', segs=8))
    for k in range(5): p.append(sphere(f'e_crown{k}', C[random.choice(['leaf', 'leaf2'])], 1.3, (1.5 + random.uniform(-1, 1), gy + 1.8 + random.uniform(-.6, .6), 4.4 + random.uniform(-.4, .8)), (1, .9, .8), segs=8, rings=6))
    return join(p, 'N_east')

objs = [south(), north(), east()]
for o in objs: print('TRIS', o.name, sum(len(f.vertices) - 2 for f in o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/street.blend')
