import bpy, sys, math, random
sys.path.insert(0, '/home/claude/veh')
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True)

M = {
 'glass': mat('glass', (.06, .08, .1, 1), .08, .85),
 'tyre': mat('tyre', (.035, .035, .04, 1), .85),
 'rim': mat('rim', (.62, .63, .65, 1), .3, .9),
 'chrome': mat('chrome', (.8, .8, .82, 1), .15, 1.),
 'trim': mat('trim', (.07, .07, .08, 1), .6),
 'grey': mat('plastic', (.18, .18, .19, 1), .55),
 'head': mat('headlamp', (1, .96, .86, 1), .1, 0, 2.),
 'tail': mat('taillamp', (.75, .04, .03, 1), .2, 0, 1.5),
 'amber': mat('amber', (1, .5, .05, 1), .2, 0, 1.),
 'plate_red': mat('plate_red', (.62, .05, .04, 1), .5),
 'plate_blk': mat('plate_blk', (.03, .03, .03, 1), .5),
 'seat': mat('seat', (.1, .07, .06, 1), .7),
}
def paint(name, rgb): return mat('paint_' + name, (*rgb, 1), .32, .35)

def lamps(x, y, z, w, h, d, m, name):
    return [box(f'{name}{s}', m, (d, w, h), (x, s * y, z), bevel=.012) for s in (-1, 1)]

def car(name, body_rgb, taxi=False, plate='plate_red', sedan=False):
    P = paint(name, body_rgb); W = 1.64
    if sedan:
        prof = [(-2.0, .3), (1.95, .3), (2.02, .5), (1.98, .72), (1.15, .84), (.55, 1.36), (-.85, 1.4), (-1.45, .98), (-2.02, .92), (-2.06, .55)]
    else:
        prof = [(-1.82, .3), (1.85, .3), (1.92, .5), (1.88, .72), (1.05, .86), (.45, 1.38), (-1.05, 1.42), (-1.72, 1.26), (-1.88, .75), (-1.88, .5)]
    parts = [profile_body(name + '_body', P, prof, W, bevel=.06, segs=3)]
    # glass: windscreen, rear glass and side windows as thin slabs just proud of the body
    fx0, fz0, fx1, fz1 = (1.12 if sedan else 1.02), (.86 if sedan else .87), (.56 if sedan else .46), (1.37 if sedan else 1.39)
    parts.append(profile_body(name + '_ws', M['glass'], [(fx0, fz0), (fx0 + .045, fz0 + .02), (fx1 + .02, fz1 + .025), (fx1 - .02, fz1)], W - .14, bevel=0))
    if sedan: rear = [(-1.44, .99), (-1.47, 1.01), (-.88, 1.43), (-.84, 1.41)]
    else: rear = [(-1.72, 1.27), (-1.76, 1.28), (-1.05, 1.445), (-1.03, 1.42)]
    parts.append(profile_body(name + '_rg', M['glass'], rear, W - .16, bevel=0))
    side = [(.98, .92), (.44, 1.32), (-.98 if not sedan else -.8, 1.35), (-1.6 if not sedan else -1.38, 1.2 if not sedan else 1.0), (-1.62 if not sedan else -1.4, .92)] if True else None
    for s in (-1, 1):
        o = profile_body(name + f'_side{s}', M['glass'], side, .012, y0=s * (W / 2 + .004), bevel=0)
        parts.append(o)
    # bumpers, grille, lamps, plates, mirrors, roof sign
    parts += [box(name + '_bf', M['grey'], (.12, W + .02, .2), (prof[1][0] + .04, 0, .26), bevel=.04),
              box(name + '_br', M['grey'], (.12, W + .02, .2), (prof[0][0] - .02, 0, .26), bevel=.04),
              box(name + '_grille', M['trim'], (.04, .7, .14), (prof[2][0] - .0, 0, .52), bevel=.01)]
    parts += lamps(prof[2][0] - .01, .6, .58, .3, .1, .06, M['head'], name + '_hl')
    parts += lamps(prof[0][0] - .02, .62, .72 if not sedan else .7, .16, .2, .05, M['tail'], name + '_tl')
    for x in (prof[1][0] + .1, prof[0][0] - .08):
        parts.append(box(name + f'_plate{x:.0f}', M[plate], (.02, .4, .13), (x, 0, .3), bevel=0))
    for s in (-1, 1): parts.append(box(name + f'_mirror{s}', P, (.1, .12, .08), (.98, s * (W / 2 + .06), .92), bevel=.02))
    if taxi:
        parts.append(box(name + '_sign', mat('taxisign', (1, .78, .1, 1), .4, 0, .6), (.28, .5, .13), (-.25, 0, 1.4), bevel=.03))
    for x in (1.2 if not sedan else 1.25, -1.2 if not sedan else -1.3):
        for s in (-1, 1): parts += wheel(name + f'_w{x}{s}', x, s * (W / 2 - .07), .3, .2, M)
    return join(parts, name)

def microbus(name, stripe_rgb):
    P = paint(name, (.93, .93, .92)); W = 1.72
    prof = [(-2.35, .34), (2.3, .34), (2.4, .55), (2.38, 1.02), (2.0, 1.92), (-2.28, 1.98), (-2.38, 1.8), (-2.4, .5)]
    parts = [profile_body(name + '_body', P, prof, W, bevel=.07, segs=3)]
    parts.append(profile_body(name + '_ws', M['glass'], [(2.36, 1.08), (2.41, 1.1), (2.03, 1.94), (1.98, 1.91)], W - .12, bevel=0))
    for s in (-1, 1):
        parts.append(profile_body(name + f'_win{s}', M['glass'], [(1.9, 1.18), (1.9, 1.78), (-2.15, 1.8), (-2.15, 1.18)], .012, y0=s * (W / 2 + .004), bevel=0))
        parts.append(profile_body(name + f'_stripe{s}', paint(name + 'st', stripe_rgb), [(2.25, .78), (2.25, .9), (-2.3, .9), (-2.3, .78)], .012, y0=s * (W / 2 + .004), bevel=0))
    for s in (-1, 1):
        for x in (.9, -.6):
            parts.append(box(name + f'_pil{s}{x}', P, (.1, .02, .64), (x, s * (W / 2 + .012), 1.16)))
    parts.append(box(name + '_rwin', M['glass'], (.02, W - .25, .55), (-2.39, 0, 1.2), bevel=0))
    parts += [box(name + '_bf', M['grey'], (.12, W + .02, .2), (2.36, 0, .3), bevel=.04), box(name + '_br', M['grey'], (.12, W + .02, .2), (-2.4, 0, .3), bevel=.04)]
    parts += lamps(2.39, .66, .7, .26, .14, .05, M['head'], name + '_hl') + lamps(-2.4, .76, .7, .1, .3, .05, M['tail'], name + '_tl')
    parts += [box(name + '_pf', M['plate_blk'], (.02, .42, .14), (2.44, 0, .44)), box(name + '_pr', M['plate_blk'], (.02, .42, .14), (-2.44, 0, .5))]
    parts.append(box(name + '_rack', M['trim'], (2.6, 1.4, .06), (-.4, 0, 1.99), bevel=.02))
    for s in (-1, 1): parts.append(box(name + f'_mirror{s}', M['trim'], (.08, .14, .16), (1.95, s * (W / 2 + .08), 1.2), bevel=.02))
    for x in (1.55, -1.45):
        for s in (-1, 1): parts += wheel(name + f'_w{x}{s}', x, s * (W / 2 - .08), .33, .21, M)
    return join(parts, name)

def tempo(name):
    G = paint(name + 'g', (.07, .42, .2)); Wt = paint(name + 'w', (.92, .92, .88)); W = 1.36
    parts = [profile_body(name + '_cab', G, [(.9, .35), (1.55, .35), (1.62, .7), (1.45, 1.1), (.9, 1.12)], W, bevel=.06),
             profile_body(name + '_tub', Wt, [(-1.6, .4), (.95, .4), (.95, 1.0), (-1.6, 1.0)], W, bevel=.05),
             profile_body(name + '_ws', M['glass'], [(1.43, 1.12), (1.47, 1.12), (1.2, 1.7), (1.16, 1.7)], W - .2, bevel=0),
             box(name + '_roof', G, (2.9, W + .08, .07), (-.25, 0, 1.78), bevel=.03)]
    for x in (1.15, .2, -.75, -1.55):
        for s in (-1, 1): parts.append(cyl(name + f'_pole{x}{s}', M['chrome'], .025, .78, (x, s * (W / 2 - .03), 1.39), axis='Z', segs=6))
    for s in (-1, 1): parts.append(box(name + f'_bench{s}', M['seat'], (1.9, .32, .1), (-.4, s * .45, .95), bevel=.02))
    parts += lamps(1.6, .45, .66, .16, .1, .04, M['head'], name + '_hl') + lamps(-1.61, .58, .7, .1, .16, .04, M['tail'], name + '_tl')
    parts += [box(name + '_pf', M['plate_blk'], (.02, .36, .12), (1.62, 0, .42)), box(name + '_pr', M['plate_blk'], (.02, .36, .12), (-1.62, 0, .46))]
    parts += wheel(name + '_wf', 1.25, 0, .27, .16, M)
    for s in (-1, 1): parts += wheel(name + f'_wr{s}', -1.0, s * (W / 2 - .05), .27, .17, M)
    return join(parts, name)

def bus(name, low_rgb, up_rgb):
    L = paint(name + 'l', low_rgb); U = paint(name + 'u', up_rgb); W = 2.5
    parts = [profile_body(name + '_low', L, [(-5.1, .42), (5.1, .42), (5.15, .8), (5.12, 1.25), (-5.12, 1.25), (-5.15, .7)], W, bevel=.08),
             profile_body(name + '_up', U, [(-5.12, 1.25), (5.12, 1.25), (5.05, 2.85), (4.8, 3.05), (-5.0, 3.05), (-5.12, 2.85)], W, bevel=.1)]
    parts.append(profile_body(name + '_ws', M['glass'], [(5.12, 1.35), (5.17, 1.37), (5.08, 2.62), (5.03, 2.6)], W - .2, bevel=0))
    for s in (-1, 1):
        parts.append(profile_body(name + f'_win{s}', M['glass'], [(4.55, 1.75), (4.55, 2.6), (-4.9, 2.6), (-4.9, 1.75)], .012, y0=s * (W / 2 + .004), bevel=0))
        parts.append(profile_body(name + f'_door{s}', M['glass'], [(4.95, .55), (4.95, 1.7), (4.6, 1.7), (4.6, .55)], .012, y0=s * (W / 2 + .006), bevel=0)) if s < 0 else None
    parts = [p for p in parts if p]
    for s in (-1, 1):
        for i in range(9):
            x = 4.5 - i * 1.17
            parts.append(box(name + f'_pil{s}{i}', U, (.09, .02, .88), (x, s * (W / 2 + .012), 1.73)))
    parts.append(box(name + '_ac', U, (2.2, 1.5, .22), (.5, 0, 3.02), bevel=.08))
    parts.append(profile_body(name + '_stripeL', paint(name + 's', (.95, .7, .1)), [(5.0, 1.3), (5.0, 1.4), (-5.0, 1.4), (-5.0, 1.3)], W + .02, bevel=0))
    parts.append(box(name + '_dest', mat('destboard', (.05, .05, .05, 1), .4, 0, .4), (.03, 1.6, .25), (5.07, 0, 2.7)))
    parts += lamps(5.15, .95, .85, .3, .16, .05, M['head'], name + '_hl') + lamps(-5.15, 1.05, .9, .12, .35, .05, M['tail'], name + '_tl')
    parts += [box(name + '_pf', M['plate_blk'], (.02, .5, .16), (5.18, 0, .55)), box(name + '_pr', M['plate_blk'], (.02, .5, .16), (-5.18, 0, .6))]
    for s in (-1, 1): parts.append(box(name + f'_mirror{s}', M['trim'], (.06, .1, .35), (5.2, s * (W / 2 + .18), 2.2), bevel=.02))
    for x, dual in ((3.7, False), (-2.9, True)):
        for s in (-1, 1):
            parts += wheel(name + f'_w{x}{s}', x, s * (W / 2 - .15), .48, .28, M)
            if dual: parts += wheel(name + f'_w{x}{s}b', x, s * (W / 2 - .45), .48, .28, M)
    return join(parts, name)

def motorbike(name, body_rgb, shirt_rgb, pants_rgb, helmet_rgb, scooter=False, pillion=None, ridden=True):
    B = paint(name, body_rgb); r = .24 if scooter else .31
    parts = []
    wf, wr = (.62, -.6) if scooter else (.7, -.68)
    for x in (wf, wr):
        parts.append(cyl(name + f'_t{x}', M['tyre'], r, .1, (x, 0, r), segs=16))
        parts.append(cyl(name + f'_h{x}', M['rim'], r * .55, .11, (x, 0, r), segs=12))
    if scooter:
        parts += [profile_body(name + '_body', B, [(-.78, .3), (-.2, .25), (.3, .3), (.48, .45), (.58, 1.05), (.45, 1.1), (.32, .5), (-.1, .45), (-.3, .62), (-.82, .62)], .34, bevel=.06),
                  box(name + '_seat', M['seat'], (.62, .3, .09), (-.5, 0, .62), bevel=.04)]
        seat = (-.42, .74); grip = (.43, 1.05); feet = (.02, .32)
    else:
        parts += [limb(name + '_fork', M['chrome'], (wf, 0, r), (wf - .18, 0, .98), .035),
                  box(name + '_tank', B, (.45, .28, .2), (.15, 0, .72), bevel=.07, taper_top=(.85, .8)),
                  box(name + '_engine', M['grey'], (.42, .26, .3), (-.02, 0, .32), bevel=.04),
                  limb(name + '_pipe', M['chrome'], (.1, .14, .3), (-.75, .16, .42), .04),
                  box(name + '_seat', M['seat'], (.62, .28, .1), (-.35, 0, .8), bevel=.04),
                  box(name + '_tail', B, (.35, .2, .12), (-.66, 0, .78), bevel=.04, shear_top=-.05),
                  box(name + '_rear_fender', B, (.4, .14, .04), (-.62, 0, .64))]
        seat = (-.28, .9); grip = (.46, 1.0); feet = (-.02, .35)
    parts.append(limb(name + '_bar', M['chrome'], (grip[0], -.33, grip[1]), (grip[0], .33, grip[1]), .018))
    parts.append(sphere(name + '_lamp', M['head'], .07, (grip[0] + .1, 0, grip[1] - .08), (1, 1, 1)))
    parts.append(box(name + '_tl', M['tail'], (.04, .1, .05), (-.86 if scooter else -.84, 0, .7 if scooter else .84)))
    parts.append(box(name + '_plate', M['plate_red'], (.02, .2, .12), (-.88 if scooter else -.85, 0, .55 if scooter else .66)))
    if ridden: parts += rider(name + '_r', M, seat, grip, feet, paint(name + 'sh', shirt_rgb), paint(name + 'pa', pants_rgb), paint(name + 'he', helmet_rgb))
    else: parts.append(limb(name + '_stand', M['chrome'], (-.1, .1, .3), (-.18, .3, .02), .015))
    if ridden and pillion:
        ps, pp = pillion
        parts += rider(name + '_p', M, (seat[0] - .36, seat[1] + .02), (seat[0] + .02, seat[1] + .45), (seat[0] - .1, feet[1] + .05), paint(name + 'psh', ps), paint(name + 'ppa', pp), None, lean=.05)
    return join(parts, name)

random.seed(7)
built = []
built.append(car('Veh_car0', (.75, .07, .07)))
built.append(car('Veh_car1', (.85, .85, .86)))
built.append(car('Veh_car2', (.12, .2, .42), sedan=True))
built.append(car('Veh_car3', (.42, .43, .45)))
built.append(car('Veh_car4', (.06, .06, .07), sedan=True))
built.append(car('Veh_taxi', (.92, .92, .92), taxi=True, plate='plate_blk'))
built.append(microbus('Veh_micro', (.1, .35, .75)))
built.append(tempo('Veh_tempo'))
built.append(bus('Veh_sajha', (.05, .4, .22), (.92, .88, .72)))
riders = [((.7, .05, .05), (.2, .3, .55), (.12, .14, .2), (.9, .9, .9), False, None),
          ((.08, .08, .09), (.6, .55, .4), (.1, .1, .12), (.8, .1, .1), False, ((.75, .2, .45), (.15, .15, .2))),
          ((.85, .85, .87), (.25, .45, .3), (.15, .15, .18), (.1, .1, .12), True, None),
          ((.1, .25, .6), (.85, .6, .2), (.2, .2, .25), (.95, .85, .2), True, ((.3, .5, .8), (.2, .15, .12))),
          ((.12, .12, .13), (.3, .3, .32), (.12, .12, .15), (.15, .3, .7), False, None),
          ((.55, .07, .1), (.9, .9, .9), (.1, .12, .25), (.08, .08, .08), True, None)]
for i, (b, sh, pa, he, sc, pil) in enumerate(riders):
    built.append(motorbike(f'BikeMesh{i}', b, sh, pa, he, scooter=sc, pillion=pil))
parked = [((.75, .05, .05), False), ((.08, .08, .09), False), ((.85, .85, .87), True), ((.1, .25, .6), True), ((.12, .12, .13), False), ((.55, .07, .1), True), ((.95, .95, .95), True), ((.2, .45, .25), False)]
for i, (b, sc) in enumerate(parked):
    built.append(motorbike(f'Parked{i}', b, (0,0,0), (0,0,0), (0,0,0), scooter=sc, ridden=False))
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in built}
print('TRIS', tris, sum(tris.values()))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/veh/vehicles2.blend')
