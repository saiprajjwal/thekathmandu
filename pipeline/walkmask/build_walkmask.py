"""Walk masks: where people can and cannot walk, and footways cleaned against them.

For every zone with streets data, a raster (three.js xz, RES units per pixel) of what stands on the ground:
  - the house layer (city-lod: every house box);
  - the zone's buildings (all their triangles, minus the generic fill houses the runtime drops);
  - the zone's landmarks and details: their walls (steep faces more than ~1 m tall), so courtyards, plazas,
    ghats and the open ground round temples stay walkable while walls, plinth sides and shrines do not;
  - sealed by one pixel, and small enclosed pockets (rooms, interiors) filled in.
The footways (streets-<zone>.json "walks") are then cut wherever they run into a blocked pixel, so nobody
walks through a house or a temple; tiny leftover pieces and pieces shut inside an enclosure are dropped.
Masks are written bit-packed and gzipped to public/data/walkmask/<zone>.bits.gz with an index
public/data/walkmask/index.json; the runtime uses them to keep walkers, people standing about in squares and
festival crowds on open ground.

  python3 pipeline/walkmask/build_walkmask.py <tris_dir> [zone ...]
Original footways are kept in pipeline/walkmask/orig/ (taken from public/data the first time).
"""
import json, math, os, sys, gzip, shutil
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

RES = 0.06
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
DATA = os.path.join(ROOT, 'public', 'data')
OUT = os.path.join(DATA, 'walkmask')
ORIG = os.path.join(os.path.dirname(__file__), 'orig')
os.makedirs(OUT, exist_ok=True); os.makedirs(ORIG, exist_ok=True)
tris_dir = sys.argv[1]
ZONES = sys.argv[2:] or ['kathmandu-core', 'thamel', 'swayambhu', 'patan', 'pashupatinath', 'boudha', 'bhaktapur']

# the house layer
meta = json.load(open(os.path.join(ROOT, 'public/assets/valley/city-lod.json')))
D = np.fromfile(os.path.join(ROOT, 'public/assets/valley/city-lod.bin'), dtype='<i2').reshape(-1, meta['stride']).astype(np.float32)
sc = meta['scale']
HX, HZ = D[:, 0] / sc['pos'], D[:, 1] / sc['pos']
HW, HD, HA = D[:, 2] / sc['size'], D[:, 3] / sc['size'], D[:, 4] / sc['angle']

index_path = os.path.join(OUT, 'index.json')
INDEX = json.load(open(index_path)) if os.path.exists(index_path) else {}

for zone in ZONES:
    sp = os.path.join(DATA, f'streets-{zone}.json'); op = os.path.join(ORIG, f'streets-{zone}.json')
    if not os.path.exists(op): shutil.copy(sp, op)
    S = json.load(open(op))
    pts = [p for k in ('roads', 'walks') for w in S[k] for p in w['pts']]
    bx0, bx1 = min(p[0] for p in pts) - 2, max(p[0] for p in pts) + 2
    by0, by1 = min(p[1] for p in pts) - 2, max(p[1] for p in pts) + 2
    # three.js xz: x = bx, z = -by
    x0, z0 = bx0, -by1
    W, H = int(math.ceil((bx1 - bx0) / RES)), int(math.ceil((by1 - by0) / RES))
    def px(x, z): return ((x - x0) / RES, (z - z0) / RES)
    img = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(img)
    wimg = Image.new('L', (W, H), 0); wdr = ImageDraw.Draw(wimg)   # walls, sealed by a pixel
    # houses
    sel = np.where((HX > bx0 - 1) & (HX < bx1 + 1) & (-HZ > by0 - 1) & (-HZ < by1 + 1))[0]
    for i in sel:
        c, s = math.cos(HA[i]), math.sin(HA[i]); hw, hd = HW[i] / 2 - 0.01, HD[i] / 2 - 0.01
        corners = [(HX[i] + a * c + b * s, HZ[i] - a * s + b * c) for a, b in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd))]
        dr.polygon([px(*q) for q in corners], fill=1)
    nh = len(sel)
    # zone geometry
    T = np.fromfile(os.path.join(tris_dir, f'{zone}.bin'), dtype=np.float32).reshape(-1, 10)
    nb = nw = 0
    # the walking surface: ground triangles (roads, plazas, the relief of a hill) rasterised by height, and the
    # gaps filled from the nearest ground pixel; walls count only where they rise from it
    gimg = Image.new('I', (W, H), -999999); gdr = ImageDraw.Draw(gimg)
    for t in T[T[:, 0] == 3]:
        tri = [px(t[1], t[2]), px(t[3], t[4]), px(t[5], t[6])]
        if not all(-5 < q[0] < W + 5 and -5 < q[1] < H + 5 for q in tri): continue
        gdr.polygon(tri, fill=int((t[7] + t[8]) * 500))
    GR = np.array(gimg, dtype=np.int64)
    has = GR > -999999
    if has.any():
        _, (gi, gj) = ndimage.distance_transform_edt(~has, return_indices=True)
        GR = GR[gi, gj] / 1000.0
    else:
        GR = np.zeros((H, W))
    def gnd(t):
        c = int(((t[1] + t[3] + t[5]) / 3 - x0) / RES); r = int(((t[2] + t[4] + t[6]) / 3 - z0) / RES)
        return GR[min(max(r, 0), H - 1), min(max(c, 0), W - 1)]
    for t in T:
        if int(t[0]) == 3: continue
        cat = int(t[0])
        tri = [px(t[1], t[2]), px(t[3], t[4]), px(t[5], t[6])]
        if not all(-5 < q[0] < W + 5 and -5 < q[1] < H + 5 for q in tri): continue
        ext = max(abs(tri[0][0] - tri[1][0]), abs(tri[0][0] - tri[2][0]), abs(tri[0][1] - tri[1][1]), abs(tri[0][1] - tri[2][1])) * RES
        if cat == 0:
            if t[9] > 0.95 and (t[8] < 0.06 or ext > 2.5): continue   # ground-level ribbons (rivers, roads) filed with the buildings
            dr.polygon(tri, fill=1); nb += 1
        elif t[9] < 0.2 and t[8] - t[7] > 0.085 and t[7] < gnd(t) + 0.15 and t[8] > gnd(t) + 0.08 and max(abs(tri[0][0] - tri[1][0]), abs(tri[0][0] - tri[2][0]), abs(tri[0][1] - tri[1][1]), abs(tri[0][1] - tri[2][1])) * RES < 4.0:
            wdr.line(tri + [tri[0]], fill=1, width=1); nw += 1   # a wall: its footprint is a line
    M = np.array(img, dtype=bool) | ndimage.binary_dilation(np.array(wimg, dtype=bool), iterations=1)
    lab, n = ndimage.label(~M)
    sizes = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
    small = np.zeros(n + 1, bool); small[1:] = sizes * RES * RES < 4.0
    M |= small[lab]
    lab, n = ndimage.label(~M)
    sizes = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))

    def blocked(bx, by):
        c, r = int((bx - x0) / RES), int((-by - z0) / RES)
        return not (0 <= c < W and 0 <= r < H) or M[r, c]
    def comp(bx, by):
        c, r = int((bx - x0) / RES), int((-by - z0) / RES)
        return lab[r, c] if 0 <= c < W and 0 <= r < H else 0
    # cut the footways
    def plen(p): return sum(math.dist(a, b) for a, b in zip(p, p[1:]))
    def resample(p, step=0.04):
        out = [tuple(p[0])]
        for a, b in zip(p, p[1:]):
            L = math.dist(a, b); k = max(1, int(L / step))
            out += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(1, k + 1)]
        return out
    def simplify(p, tol=0.02):
        if len(p) < 3: return p
        a, b = p[0], p[-1]; L = math.dist(a, b) or 1e-9
        d = lambda q: abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L
        i = max(range(1, len(p) - 1), key=lambda k: d(p[k]))
        return [a, b] if d(p[i]) < tol else simplify(p[:i + 1], tol)[:-1] + simplify(p[i:], tol)
    # footways grazing a house corner or a wall are nudged onto the nearest open ground (up to ~2.6 m);
    # deeper crossings are cut
    dist, (ir, ic) = ndimage.distance_transform_edt(M, return_indices=True)
    def nudge(q):
        c, r = int((q[0] - x0) / RES), int((-q[1] - z0) / RES)
        if not (0 <= c < W and 0 <= r < H) or not M[r, c] or dist[r, c] * RES > 0.22: return q
        fr, fc = ir[r, c], ic[r, c]
        fx, fz = x0 + (fc + 0.5) * RES, z0 + (fr + 0.5) * RES
        dx, dz = fx - q[0], fz + q[1]; L = math.hypot(dx, dz) or 1
        return (fx + dx / L * 0.04, -(fz + dz / L * 0.04))
    walks = []; cut = dropped = 0
    big = sizes * RES * RES >= 6.0
    for w in S['walks']:
        rs = [nudge(q) for q in resample(w['pts'])]
        if len(rs) > 2:   # smooth the nudges a little, keeping points that would fall back into a wall
            sm = [rs[0]] + [((rs[i - 1][0] + 2 * rs[i][0] + rs[i + 1][0]) / 4, (rs[i - 1][1] + 2 * rs[i][1] + rs[i + 1][1]) / 4) for i in range(1, len(rs) - 1)] + [rs[-1]]
            rs = [m if not blocked(*m) else q for m, q in zip(sm, rs)]
        if not any(blocked(*q) for q in rs) and big[comp(*rs[len(rs) // 2]) - 1]:
            nw_ = dict(w); nw_['pts'] = [[round(a, 3), round(b, 3)] for a, b in simplify(rs)]; walks.append(nw_); continue
        cut += 1; run = []
        for q in rs + [None]:
            if q is not None and not blocked(*q): run.append(q); continue
            if len(run) > 1 and plen(run) > 0.3 and big[comp(*run[len(run) // 2]) - 1]:
                nw_ = dict(w); nw_['pts'] = [[round(a, 3), round(b, 3)] for a, b in simplify(run)]; walks.append(nw_)
            elif len(run) > 1: dropped += 1
            run = []
    S2 = dict(S); S2['walks'] = walks
    json.dump(S2, open(sp, 'w'), separators=(',', ':'))
    # write the mask
    bits = np.packbits(M.reshape(-1).astype(np.uint8), bitorder='little')
    with gzip.open(os.path.join(OUT, f'{zone}.bits.gz'), 'wb', compresslevel=9) as f: f.write(bits.tobytes())
    INDEX[zone] = {'x0': round(x0, 3), 'z0': round(z0, 3), 'res': RES, 'w': W, 'h': H}
    Image.fromarray((~M * 255).astype(np.uint8)).resize((W // 3, H // 3)).save(os.path.join(tris_dir, f'{zone}_mask.png'))
    print(f'{zone}: {W}x{H} px, houses {nh}, zone tris {nb}+{nw}, walks {len(S["walks"])} -> {len(walks)} (cut {cut}, dropped {dropped} pieces), blocked {M.mean() * 100:.0f}%')
json.dump(INDEX, open(index_path, 'w'), indent=1)
