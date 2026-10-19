"""Built-up ground for the valley terrain, from the real houses and roads.

The terrain used to fake the city with a few circles of painted "roofs", so wherever the houses ran past a
circle (or a circle ran past the houses) the city sat on green fields or fields showed fake roofs. This
rasterises the house layer (city-lod) and the road layer (road-lod) into a soft built-up mask the terrain
shader samples: city ground (packed earth, concrete, brick dust) under and between houses, fields beyond.

  python3 pipeline/build_urban_tex.py public/assets/valley
Writes urban.png (8-bit grey) and urban.json {x0, z0, x1, z1} (three.js xz extent).
"""
import json, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

d = sys.argv[1]
X0, Z0, X1, Z1 = -900.0, -1000.0, 1500.0, 1200.0       # three.js x and z (z = -Blender y)
N = 2048
sx = N / (X1 - X0); sz = N / (Z1 - Z0)
img = np.zeros((N, N), np.float32)

meta = json.load(open(os.path.join(d, 'city-lod.json')))
D = np.fromfile(os.path.join(d, 'city-lod.bin'), dtype='<i2').reshape(-1, meta['stride']).astype(np.float64)
pos = meta['scale']['pos']; size = meta['scale']['size']
x = D[:, 0] / pos; z = D[:, 1] / pos; area = (D[:, 2] / size) * (D[:, 3] / size)
i = ((x - X0) * sx).astype(int); j = ((z - Z0) * sz).astype(int)
ok = (i >= 0) & (i < N) & (j >= 0) & (j < N)
np.add.at(img, (j[ok], i[ok]), np.clip(area[ok], 0.05, 2.0))

roads = np.zeros((N, N), np.float32)
R = np.fromfile(os.path.join(d, 'road-lod.bin'), dtype='<i2').astype(np.int64)
k = 0
from PIL import ImageDraw
rim = Image.new('L', (N, N), 0); dr = ImageDraw.Draw(rim)
while k < len(R):
    c = int(R[k]); n = int(R[k + 1]); p = R[k + 2:k + 2 + 2 * n].reshape(-1, 2) / 16.0; k += 2 + 2 * n
    pts = [((px - X0) * sx, (pz - Z0) * sz) for px, pz in p]
    dr.line(pts, fill=255 if c < 3 else 150, width=1)
roads = np.asarray(rim, np.float32) / 255.0

# houses: area per pixel -> coverage, spread so the ground between neighbouring houses is city too
cov = ndimage.gaussian_filter(img, 2.0) * 7.0
cov = np.clip(cov, 0, 1)
built = np.maximum(cov, ndimage.gaussian_filter(roads, 1.0) * 0.55 * np.clip(ndimage.gaussian_filter(img, 6) * 60, 0, 1))
built = ndimage.gaussian_filter(built, 0.8)
Image.fromarray((np.clip(built, 0, 1) * 255).astype(np.uint8)).save(os.path.join(d, 'urban.png'), optimize=True)
import time
json.dump({'x0': X0, 'z0': Z0, 'x1': X1, 'z1': Z1, 'n': N, 'v': int(time.time())}, open(os.path.join(d, 'urban.json'), 'w'))
print('urban.png', os.path.getsize(os.path.join(d, 'urban.png')), 'bytes, built-up px', int((built > 0.3).sum()))
