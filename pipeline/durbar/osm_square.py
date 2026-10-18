"""Footprints of a Durbar square from an Overpass dump (Blender units).

  python3 pipeline/durbar/osm_square.py <square.json> <out_prefix> [x0 x1 y0 y1]

Writes <out_prefix>_osm.json (name -> [x, y, w, d, angle_deg] minimum-area rectangle), <out_prefix>_rings.json
(every building/relation outline with its inner courtyards and tags) and <out_prefix>_map.png (labelled map).
"""
import json, math, sys
import numpy as np

def geo(la, lo): return ((lo - 85.30617) * 98560 / 12, (la - 27.70426) * 110900 / 12 + 1.9)

def mrect(P):
    P = np.array(P); c = P.mean(0); Q = P - c; best = None
    for i in range(len(P)):
        a = P[(i + 1) % len(P)] - P[i]; ang = math.atan2(a[1], a[0])
        R = np.array([[math.cos(ang), math.sin(ang)], [-math.sin(ang), math.cos(ang)]]); L = Q @ R.T
        w, h = L.max(0) - L.min(0)
        if best is None or w * h < best[0]: best = (w * h, ang, w, h, c + R.T @ ((L.max(0) + L.min(0)) / 2))
    _, ang, w, h, cc = best
    return [round(float(cc[0]), 3), round(float(cc[1]), 3), round(float(w), 3), round(float(h), 3), round(math.degrees(ang) % 90, 1)]

src, out = sys.argv[1], sys.argv[2]
E = json.load(open(src))['elements']
named, rings, nodes = {}, [], []
for e in E:
    t = e.get('tags', {}); nm = t.get('name:en') or t.get('name')
    if e['type'] == 'node':
        if nm: x, y = geo(e['lat'], e['lon']); nodes.append([round(x, 3), round(y, 3), nm, t.get('historic') or t.get('amenity') or t.get('tourism') or ''])
        continue
    if e['type'] == 'way' and e.get('geometry'):
        P = [geo(p['lat'], p['lon']) for p in e['geometry']]
        if P[0] == P[-1]: P = P[:-1]
        if len(P) < 3: continue
        rings.append({'id': e['id'], 'tags': t, 'outer': [[round(x, 3), round(y, 3)] for x, y in P], 'inner': []})
        if nm and not t.get('highway'): named.setdefault(nm, mrect(P))
    if e['type'] == 'relation':
        outer = [[geo(p['lat'], p['lon']) for p in m['geometry']] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
        inner = [[geo(p['lat'], p['lon']) for p in m['geometry']] for m in e.get('members', []) if m.get('role') == 'inner' and m.get('geometry')]
        for o in outer:
            if o[0] == o[-1]: o = o[:-1]
            rings.append({'id': e['id'], 'tags': t, 'rel': True, 'outer': [[round(x, 3), round(y, 3)] for x, y in o],
                          'inner': [[[round(x, 3), round(y, 3)] for x, y in (i[:-1] if i[0] == i[-1] else i)] for i in inner]})
            if nm: named.setdefault(nm, mrect(o))
json.dump(named, open(out + '_osm.json', 'w'), indent=0)
json.dump({'rings': rings, 'nodes': nodes}, open(out + '_rings.json', 'w'))
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(14, 12))
for r in rings:
    t = r['tags']
    if t.get('highway'): continue
    special = r.get('rel') or t.get('historic') or t.get('building') in ('temple', 'religious', 'palace', 'government', 'shrine') or t.get('amenity') == 'place_of_worship' or t.get('man_made') or t.get('natural')
    for g in [r['outer']] + r['inner']:
        g = g + [g[0]]
        ax.plot([p[0] for p in g], [p[1] for p in g], color='orange' if special else 'grey', lw=0.9 if special else 0.5)
    nm = t.get('name:en') or t.get('name')
    if nm:
        ax.text(sum(p[0] for p in r['outer']) / len(r['outer']), sum(p[1] for p in r['outer']) / len(r['outer']), nm[:24], fontsize=6)
for x, y, nm, k in nodes:
    ax.plot(x, y, 'r.'); ax.text(x, y, nm[:24], fontsize=6, color='r')
if len(sys.argv) > 6:
    x0, x1, y0, y1 = map(float, sys.argv[3:7]); ax.set_xlim(x0, x1); ax.set_ylim(y0, y1)
ax.set_aspect('equal'); ax.grid(alpha=0.3)
plt.savefig(out + '_map.png', dpi=110, bbox_inches='tight')
print(len(named), 'named,', len(rings), 'outlines,', len(nodes), 'nodes')
