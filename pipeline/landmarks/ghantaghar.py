# Ghanta Ghar, the Trichandra clock tower (1894, rebuilt after 1934 and again after 2015): a slender white
# square tower in Rana neoclassical style - plinth with an arched door, two pilastered stages, the clock stage
# with a face on each side, a balustrade with corner urns and a lantern with a ribbed dome and gilt finial.
# Metres, Z up, axis at the origin, front (door) facing -Y.
import bpy, bmesh, sys, math
sys.path.insert(0, '/home/claude/thekathmandu/pipeline/landmarks')
from lib import *
from mathutils import Vector, Matrix
import importlib.util
spec = importlib.util.spec_from_file_location('dh', '/home/claude/thekathmandu/pipeline/landmarks/shapes.py'); sh = importlib.util.module_from_spec(spec); spec.loader.exec_module(sh)
bpy.ops.wm.read_factory_settings(use_empty=True)
C = {
 'white': mat('white', (.94, .93, .90, 1), .8), 'band': mat('band', (.85, .83, .79, 1), .8), 'shade': mat('shade', (.76, .75, .72, 1), .85),
 'dark': mat('dark', (.10, .11, .12, 1), .6), 'face': mat('face', (.97, .96, .90, 1), .5), 'ink': mat('ink', (.06, .06, .07, 1), .5),
 'gold': mat('gold', (.86, .62, .24, 1), .35, .9), 'step': mat('step', (.66, .64, .60, 1), .95),
}
T = []
def P(o): T.append(o); return o
faces = [(0, -1, 0), (1, 0, math.pi / 2), (2, 1, math.pi), (3, 0, -math.pi / 2)]
def each_face(half, fn):
    for f in range(4):
        rot = f * math.pi / 2; nx, ny = math.sin(rot) , -math.cos(rot)   # outward normal, f=0 -> -Y
        fn(f, rot, nx * half, ny * half)
P(box('plinth_step', C['step'], (8.4, 8.4, .5), (0, 0, 0)))
P(box('base', C['white'], (7.0, 7.0, 9.0), (0, 0, .5), bevel=.05))
P(box('base_foot', C['shade'], (7.4, 7.4, 1.0), (0, 0, .5), bevel=.04))
P(box('base_cap', C['band'], (7.6, 7.6, .6), (0, 0, 9.5), bevel=.05))
each_face(3.5, lambda f, rot, x, y: P(sh.arch('door' if f == 0 else 'blind', C['dark'], 2.0 if f == 0 else 1.6, 4.2 if f == 0 else 3.4, .3, (x, y, 1.5), rot)))
# corner pilasters, stage 1 and 2
for sx in (-1, 1):
    for sy in (-1, 1):
        P(box('pil1', C['band'], (.7, .7, 9.0), (sx * 3.35, sy * 3.35, .5)))
        P(box('pil2', C['band'], (.6, .6, 9.0), (sx * 2.95, sy * 2.95, 10.1)))
P(box('mid', C['white'], (6.2, 6.2, 9.0), (0, 0, 10.1), bevel=.04))
P(box('mid_cap', C['band'], (6.9, 6.9, .55), (0, 0, 19.1), bevel=.05))
each_face(3.1, lambda f, rot, x, y: [P(sh.arch('win', C['dark'], .9, 2.4, .25, (x, y, 11.6 + k * 3.6), rot)) for k in range(2)])
# clock stage
P(box('clock', C['white'], (6.0, 6.0, 5.4), (0, 0, 19.65), bevel=.05))
for sx in (-1, 1):
    for sy in (-1, 1): P(box('pil3', C['band'], (.55, .55, 5.4), (sx * 2.85, sy * 2.85, 19.65)))
def clockface(f, rot, x, y):
    z = 22.35; nx, ny = math.sin(rot), -math.cos(rot)
    ring = cyl('ring', C['ink'], 2.05, .16, (x + nx * .08, y + ny * .08, z), axis='Y', segs=28, smooth=False); ring.rotation_euler = (0, 0, rot); P(ring)
    disc = cyl('disc', C['face'], 1.85, .16, (x + nx * .12, y + ny * .12, z), axis='Y', segs=28, smooth=False); disc.rotation_euler = (0, 0, rot); P(disc)
    base = Matrix.Translation((x + nx * .2, y + ny * .2, 0)) @ Matrix.Rotation(rot, 4, 'Z')
    for k in range(12):
        a = k * math.pi / 6
        t = box('tick', C['ink'], (.12, .06, .3), (0, 0, -.15))
        t.matrix_world = base @ Matrix.Translation((1.6 * math.sin(a), 0, z + 1.6 * math.cos(a))) @ Matrix.Rotation(a, 4, 'Y'); P(t)
    for L, a, wd in ((1.1, math.radians(-60), .14), (1.5, math.radians(60), .09)):   # hands at ten past ten
        h = box('hand', C['ink'], (wd, .06, L), (0, 0, 0))
        h.matrix_world = base @ Matrix.Translation((0, -.03, z)) @ Matrix.Rotation(a, 4, 'Y'); P(h)
each_face(3.0, clockface)
P(box('cornice', C['band'], (7.0, 7.0, .7), (0, 0, 25.05), bevel=.06, taper_top=(1.05, 1.05)))
# balustrade with corner urns
for f in range(4):
    rot = f * math.pi / 2; nx, ny = math.sin(rot), -math.cos(rot); tx, ty = -ny, nx
    for k in range(9):
        u = -2.8 + k * .7; P(cyl('bal', C['white'], .11, .8, (nx * 3.25 + tx * u, ny * 3.25 + ty * u, 26.15), axis='Z', segs=6))
    P(box('balrail', C['band'], (6.8, .3, .2), (nx * 3.25, ny * 3.25, 26.55), rot=rot))
for sx in (-1, 1):
    for sy in (-1, 1):
        P(box('post', C['band'], (.5, .5, 1.0), (sx * 3.25, sy * 3.25, 25.75)))
        P(sh.lathe('urn', C['white'], [(.22, 0), (.3, .25), (.18, .55), (.1, .7), (0, .85)], segs=10, z0=26.75, x=sx * 3.25, y=sy * 3.25))
# lantern: four arched openings, dome, finial
P(box('lantern', C['white'], (3.6, 3.6, 3.4), (0, 0, 25.75), bevel=.04))
each_face(1.8, lambda f, rot, x, y: P(sh.arch('lan', C['dark'], 1.2, 2.4, .25, (x, y, 26.2), rot)))
P(box('lcap', C['band'], (4.1, 4.1, .4), (0, 0, 29.15)))
P(sh.lathe('dome', C['white'], [(1.95, 0), (2.0, .4), (1.8, 1.3), (1.3, 2.2), (.7, 2.9), (.3, 3.4), (0, 3.6)], segs=24, z0=29.55))
P(sh.lathe('fin', C['gold'], [(.25, 0), (.32, .2), (.2, .45), (.28, .7), (.12, .95), (.06, 1.8), (0, 2.1)], segs=12, z0=33.0))
for o in list(bpy.data.objects):
    if o.type == 'EMPTY': bpy.data.objects.remove(o)
t = join(T, 'GhantaGhar'); print('tris', sum(len(p.vertices) - 2 for p in t.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/ghantaghar.blend')
