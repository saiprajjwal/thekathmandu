"""Pashupatinath: the priests' houses, dharmashalas and rest houses round the temple, rebuilt from their real
OpenStreetMap outlines (the first pass used one lean-to block per house, too tall and sloped the wrong way).

Run in the master after ktm_squares.py is loaded as a text block (uses its court() builder). Every PSP_House*
is replaced by the OSM building it stands in; the old objects go to KTM_ReplacedGeneric.
"""
import bpy, json, os, math
from mathutils import Vector

src = bpy.data.texts['ktm_squares.py'].as_string()
lib = src.split('# ================================================================ Patan')[0]
NS = {}
exec(lib, NS)
court, retire = NS['court'], NS['retire']

def geo(la, lo): return ((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9)
E = json.load(open(os.path.expanduser('~/Documents/Kathmandu_Valley_3D/osm_tiles/pashupati_full.json')))['elements']
polys = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or not t.get('building') or not e.get('geometry'): continue
    P = [geo(p['lat'], p['lon']) for p in e['geometry']]
    if P[0] == P[-1]: P = P[:-1]
    if len(P) >= 3: polys.append((e['id'], t, P))


def inside(px, py, P):
    c = False; n = len(P)
    for i in range(n):
        x1, y1 = P[i]; x2, y2 = P[(i + 1) % n]
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: c = not c
    return c


def ccw(P):
    a = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    return P if a > 0 else list(reversed(P))


LOG = []
houses = [o for o in bpy.data.objects if o.parent is None and o.name.startswith('PSP_House') and o.users_collection and o.users_collection[0].name == 'KTM_Pashupati']
used = set()
for h in houses:
    x, y = h.matrix_world.translation.x, h.matrix_world.translation.y
    hit = next(((i, t, P) for i, t, P in polys if inside(x, y, P)), None)
    if hit is None:
        # nearest outline within half a unit
        best = min(polys, key=lambda q: min(math.hypot(px - x, py - y) for px, py in q[2]))
        if min(math.hypot(px - x, py - y) for px, py in best[2]) < 0.6: hit = best
    retire(h.name)
    if hit is None or hit[0] in used: LOG.append(('retired', h.name)); continue
    used.add(hit[0])
    lv = hit[1].get('building:levels')
    floors = int(float(lv)) if lv else (3 if abs(sum(px for px, _ in hit[2]) / len(hit[2]) - x) < 99 else 2)
    floors = max(2, min(floors, 4))
    court({'name': f'PSP_Bld{hit[0]}', 'outer': [[round(a, 3), round(b, 3)] for a, b in ccw(hit[2])], 'inner': [], 'floors': floors, 'style': 'newar'}, z0=0.0)
    o = bpy.data.objects.get(f'PSP_Bld{hit[0]}')
    if o:
        for c in list(o.users_collection): c.objects.unlink(o)
        bpy.data.collections['KTM_Pashupati'].objects.link(o)
    LOG.append(('rebuilt', h.name, hit[0], floors))
result_log = LOG
