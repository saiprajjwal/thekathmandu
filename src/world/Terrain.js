import * as THREE from 'three';
import { loadGLB, assetUrl } from '../core/assets.js';
import { geoToThree } from '../core/coords.js';
import { patchTerrain } from './CityMaterials.js';

// Approximate built-up areas, used only to tint the terrain where detailed zones are not streamed yet.
// [lat, lon, radius (units), strength]
const URBAN = [
  [27.712, 85.318, 330, 1.0],  // Kathmandu
  [27.668, 85.322, 220, 1.0],  // Lalitpur / Patan
  [27.722, 85.362, 150, 0.9],  // Boudha / Chabahil
  [27.680, 85.385, 140, 0.8],  // Madhyapur Thimi
  [27.673, 85.427, 110, 0.9],  // Bhaktapur
  [27.678, 85.278, 90, 0.8],   // Kirtipur
  [27.695, 85.284, 120, 0.8],  // Kalanki / Balkhu
  [27.744, 85.330, 160, 0.6],  // Tokha / Maharajgunj
  [27.735, 85.300, 110, 0.6],  // Balaju
];

export class Terrain {
  constructor(scene) { this.scene = scene; this.group = new THREE.Group(); this.group.name = 'terrain'; scene.add(this.group); }

  async load(url) {
    const gltf = await loadGLB(url);
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const urban = URBAN.map(([la, lo, r, s]) => { const p = geoToThree(la, lo); return new THREE.Vector4(p.x, p.z, r, s); });
    root.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = true;
        this.holeU = patchTerrain(o.material, urban);
        o.material.roughness = 1; o.material.metalness = 0;
        this.mesh = o;
      }
    });
    this.group.add(root);
    this.buildHeightGrid();
    this.loadUrban();
    return this;
  }

  /** the built-up ground mask (houses and roads) the terrain paints city ground with */
  async loadUrban() {
    try {
      const meta = await fetch(assetUrl('assets/valley/urban.json'), { cache: 'no-cache' }).then((r) => r.json());
      const tex = await new THREE.TextureLoader().loadAsync(assetUrl('assets/valley/urban.png') + '?v=' + (meta.v || 1));
      tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 4; tex.needsUpdate = true;
      this.holeU.uUrbanTex.value = tex; this.holeU.uUrbanBox.value.set(meta.x0, meta.z0, meta.x1, meta.z1); this.holeU.uUrbanOn.value = 1;
    } catch (e) { console.info('urban ground mask skipped', e?.message); }
  }

  /** Rasterise the terrain triangles into a regular height grid for fast heightAt() queries. */
  buildHeightGrid(N = 384) {
    const g = this.mesh.geometry, m = this.mesh.matrixWorld;
    const pos = g.attributes.position, idx = g.index;
    const box = new THREE.Box3().setFromBufferAttribute(pos).applyMatrix4(m);
    this.box = box;
    const W = N, H = N, grid = new Float32Array(W * H).fill(NaN);
    const sx = (box.max.x - box.min.x) / (W - 1), sz = (box.max.z - box.min.z) / (H - 1);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const tri = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(m); b.fromBufferAttribute(pos, i1).applyMatrix4(m); c.fromBufferAttribute(pos, i2).applyMatrix4(m);
      const gx0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - box.min.x) / sx));
      const gx1 = Math.min(W - 1, Math.ceil((Math.max(a.x, b.x, c.x) - box.min.x) / sx));
      const gz0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - box.min.z) / sz));
      const gz1 = Math.min(H - 1, Math.ceil((Math.max(a.z, b.z, c.z) - box.min.z) / sz));
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-9) continue;
      for (let gz = gz0; gz <= gz1; gz++) {
        const pz = box.min.z + gz * sz;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = box.min.x + gx * sx;
          const w0 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / d;
          const w1 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / d;
          const w2 = 1 - w0 - w1;
          if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
          grid[gz * W + gx] = w0 * a.y + w1 * b.y + w2 * c.y;
        }
      }
    }
    for (let i = 0; i < grid.length; i++) if (Number.isNaN(grid[i])) grid[i] = 0;
    Object.assign(this, { grid, W, H, sx, sz });
  }

  /** A loaded zone can replace the terrain inside a rect with its own relief (e.g. the Bagmati gorge
   *  at Pashupatinath): heightAt() then reads the zone's height grid and the terrain is cut out there. */
  addPatch(id, r) {
    const bin = atob(r.h), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const [x0, y0, x1, y1] = r.rect_blender;
    this.patches = (this.patches || []).filter((q) => q.id !== id);
    this.patches.push({ id, x0, y0, x1, y1, step: r.step, nx: r.nx, ny: r.ny, h: new Int16Array(buf), scale: r.scale });
    this.updateHoles();
  }

  removePatch(id) { this.patches = (this.patches || []).filter((q) => q.id !== id); this.updateHoles(); }

  updateHoles() {
    const U = this.holeU; if (!U) return;
    const ps = (this.patches || []).slice(0, 8);
    ps.forEach((q, i) => U.uHole.value[i].set(q.x0 + 0.05, -q.y1 + 0.05, q.x1 - 0.05, -q.y0 - 0.05));
    U.uHoleCount.value = ps.length;
  }

  patchAt(x, z) {
    if (!this.patches) return null;
    const bx = x, by = -z;
    for (const q of this.patches) {
      if (bx < q.x0 || bx > q.x1 || by < q.y0 || by > q.y1) continue;
      const fx = (bx - q.x0) / q.step, fy = (by - q.y0) / q.step;
      const i0 = Math.min(Math.floor(fx), q.nx - 2), j0 = Math.min(Math.floor(fy), q.ny - 2), tx = fx - i0, ty = fy - j0, H = q.h, N = q.nx;
      return ((H[j0 * N + i0] * (1 - tx) + H[j0 * N + i0 + 1] * tx) * (1 - ty) + (H[(j0 + 1) * N + i0] * (1 - tx) + H[(j0 + 1) * N + i0 + 1] * tx) * ty) * q.scale;
    }
    return null;
  }

  heightAt(x, z) {
    if (this.patches && this.patches.length) { const p = this.patchAt(x, z); if (p !== null) return p; }
    if (!this.grid) return 0;
    const fx = (x - this.box.min.x) / this.sx, fz = (z - this.box.min.z) / this.sz;
    if (fx < 0 || fz < 0 || fx > this.W - 1 || fz > this.H - 1) return 0;
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(x0 + 1, this.W - 1), z1 = Math.min(z0 + 1, this.H - 1);
    const tx = fx - x0, tz = fz - z0, G = this.grid, W = this.W;
    return (G[z0 * W + x0] * (1 - tx) + G[z0 * W + x1] * tx) * (1 - tz) + (G[z1 * W + x0] * (1 - tx) + G[z1 * W + x1] * tx) * tz;
  }
}
