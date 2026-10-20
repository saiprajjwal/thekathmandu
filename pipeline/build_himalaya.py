"""The Himalaya on the valley's northern horizon, from real elevation data.

Terrarium tiles (AWS elevation-tiles-prod, zoom 10, fetched on the Mac: web_export/dem/10_x_y.png) are
mosaicked and resampled to a regular lon/lat grid north and east of the valley: Ganesh Himal, Langtang,
Jugal (Dorje Lakpa), Gauri Shankar, the Rolwaling and the hills between. The web app builds the mesh from
the grid (src/world/Himalaya.js), drops the cells the valley terrain already covers and bends it with the
earth's curvature.

  python3 pipeline/build_himalaya.py <dem dir> public/assets/valley
Writes himalaya.bin (int16 metres, row-major from the south-west corner) and himalaya.json.
"""
import json, math, os, sys, glob
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
Z = 10
files = glob.glob(os.path.join(src, f'{Z}_*_*.png'))
xs = sorted({int(os.path.basename(f).split('_')[1]) for f in files}); ys = sorted({int(os.path.basename(f).split('_')[2][:-4]) for f in files})
W, H = 256 * len(xs), 256 * len(ys)
elev = np.zeros((H, W), np.float32)
for f in files:
    _, x, y = os.path.basename(f)[:-4].split('_'); x, y = int(x), int(y)
    a = np.asarray(Image.open(f).convert('RGB'), np.float32)
    e = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    elev[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = e

n = 2 ** Z
def lon2px(lon): return ((lon + 180) / 360 * n - xs[0]) * 256
def lat2py(lat):
    r = math.radians(lat)
    return ((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n - ys[0]) * 256

LON0, LON1, LAT0, LAT1 = 84.40, 86.98, 27.74, 28.74
D = 0.0055                                     # about 600 m
nx, ny = int(round((LON1 - LON0) / D)) + 1, int(round((LAT1 - LAT0) / D)) + 1
lons = LON0 + np.arange(nx) * D; lats = LAT0 + np.arange(ny) * D
px = np.array([lon2px(l) for l in lons]); py = np.array([lat2py(l) for l in lats])
from scipy import ndimage
# light pre-smoothing to the target spacing (1 px is ~140 m here), then bilinear sampling
sm = ndimage.gaussian_filter(elev, 1.2)
PX, PY = np.meshgrid(px, py)
grid = ndimage.map_coordinates(sm, [PY.ravel(), PX.ravel()], order=1, mode='nearest').reshape(ny, nx)
grid = np.clip(np.round(grid), -32000, 32000).astype('<i2')
grid.tofile(os.path.join(out, 'himalaya.bin'))
meta = {'lon0': LON0, 'lat0': LAT0, 'd': D, 'nx': nx, 'ny': ny,
        'hole': [85.118, 27.515, 85.518, 27.849],     # the valley terrain's own extent (lon0, lat0, lon1, lat1)
        'peaks': {'Langtang Lirung': [28.2575, 85.5158], 'Yangra (Ganesh I)': [28.3925, 85.13]}}
json.dump(meta, open(os.path.join(out, 'himalaya.json'), 'w'))
print('grid', nx, 'x', ny, 'max', int(grid.max()), 'at', np.unravel_index(grid.argmax(), grid.shape), os.path.getsize(os.path.join(out, 'himalaya.bin')), 'bytes')
# sanity: the named summits
for name, (la, lo) in meta['peaks'].items():
    j, i = int(round((la - LAT0) / D)), int(round((lo - LON0) / D))
    print(name, int(grid[max(0, j - 3):j + 4, max(0, i - 3):i + 4].max()))
