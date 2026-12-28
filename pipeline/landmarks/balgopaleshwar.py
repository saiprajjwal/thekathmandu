# Balgopaleshwar, the temple in the middle of Rani Pokhari, as rebuilt in 2020 in its original stone Shikhara
# (granthakut) form: a white sanctum on a stepped platform rising from the water, four doorways, four corner
# turrets and the curved shikhara with ribbed amalaka and gilt gajur. Metres, Z up, axis at the origin; z = 0
# is the water line.
import bpy, bmesh, sys, math
sys.path.insert(0, '/home/claude/thekathmandu/pipeline/landmarks')
from lib import *
from shapes import lathe, arch
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
C = {'white': mat('white', (.93, .92, .88, 1), .8), 'band': mat('band', (.84, .82, .77, 1), .8), 'shade': mat('shade', (.72, .71, .67, 1), .9),
     'dark': mat('dark', (.10, .09, .09, 1), .6), 'door': mat('door', (.36, .17, .09, 1), .7), 'gold': mat('gold', (.86, .62, .24, 1), .35, .9),
     'stone': mat('stone', (.58, .56, .52, 1), .95)}
T = []
def P(o): T.append(o); return o
def sq(name, m, prof, z0=0., x=0., y=0.):
    o = lathe(name, m, [(r * math.sqrt(2), z) for r, z in prof], segs=4, smooth=False, z0=z0, x=0, y=0)
    o.rotation_euler = (0, 0, math.pi / 4); o.location = (x, y, 0); return o
P(sq('plat', C['stone'], [(6.6, -1.2), (6.6, .35), (6.2, .35), (6.2, .7), (5.8, .7), (5.8, 1.05), (0, 1.05)]))
P(sq('sanct', C['white'], [(3.6, 1.05), (3.6, 1.45), (3.3, 1.55), (3.3, 6.2), (0, 6.2)]))
for sx in (-1, 1):
    for sy in (-1, 1): P(box('pil', C['band'], (.5, .5, 4.7), (sx * 3.2, sy * 3.2, 1.5)))
P(sq('cornice', C['band'], [(3.4, 6.0), (3.85, 6.35), (3.85, 6.65), (3.5, 6.85), (0, 6.85)]))
for f in range(4):
    rot = f * math.pi / 2; nx, ny = math.sin(rot), -math.cos(rot)
    P(arch('door', C['door'], 1.3, 2.7, .2, (nx * 3.47, ny * 3.47, 1.55), rot))
    P(arch('frame', C['band'], 1.9, 3.15, .2, (nx * 3.36, ny * 3.36, 1.5), rot))
    for s in (-1, 1): P(arch('niche', C['shade'], .55, 1.5, .2, (nx * 3.32 + ny * s * 2.0, ny * 3.32 - nx * s * 2.0, 2.6), rot))
# curved shikhara: square courses narrowing up a convex curve, with a band at every course
H0, H1, B0, B1 = 6.85, 18.5, 3.0, 1.05
prof = []
for k in range(13):
    t = k / 12; prof.append((B1 + (B0 - B1) * (1 - t) ** 1.35 * (1 + .25 * t), H0 + (H1 - H0) * t))
P(sq('shikhara', C['white'], prof + [(0, H1)]))
for k in range(1, 12, 2):
    r, z = prof[k]; P(sq('course', C['band'], [(r + .08, z - .1), (r + .08, z + .12), (0, z + .12)]))
# rathas: a raised rib up the middle of each face
for f in range(4):
    rot = f * math.pi / 2; nx, ny = math.sin(rot), -math.cos(rot)
    for k in range(12):
        (r0, z0), (r1, z1) = prof[k], prof[k + 1]
        b = box('rib', C['white'], (1.1 * (r0 / B0) + .3, .35, z1 - z0), (nx * (r0 + .05), ny * (r0 + .05), z0), rot=rot, taper_top=(r1 / r0, 1)); P(b)
# corner turrets (urushringas)
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * 2.85, sy * 2.85
        P(sq('t_base', C['white'], [(.75, 6.85), (.75, 7.6), (0, 7.6)], x=x, y=y))
        P(sq('t_sh', C['white'], [(.7, 7.6), (.62, 8.4), (.45, 9.1), (.22, 9.6), (0, 9.7)], x=x, y=y))
        P(lathe('t_am', C['band'], [(.28, 0), (.32, .1), (.28, .2), (0, .22)], segs=10, z0=9.6, x=x, y=y))
        P(cyl('t_fin', C['gold'], .06, .5, (x, y, 10.05), axis='Z', segs=6))
# amalaka, kalash and gajur
P(lathe('neck', C['white'], [(1.05, 0), (.8, .35), (0, .35)], segs=16, z0=H1))
am = []
for k in range(25):
    a = k / 24 * math.pi; am.append((.8 + .55 * math.sin(a), H1 + .35 + .7 * (1 - math.cos(a)) / 2))
P(lathe('amalaka', C['band'], am + [(0, am[-1][1])], segs=24))
gz = H1 + 1.05
P(lathe('gajur', C['gold'], [(.5, 0), (.62, .2), (.45, .5), (.25, .6), (.42, .9), (.4, 1.2), (.15, 1.45), (.1, 2.1), (.2, 2.3), (.05, 3.0), (0, 3.2)], segs=16, z0=gz))
t = join(T, 'Balgopaleshwar'); print('tris', sum(len(p.vertices) - 2 for p in t.data.polygons), 'top', gz + 3.2)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/balgopaleshwar.blend')
