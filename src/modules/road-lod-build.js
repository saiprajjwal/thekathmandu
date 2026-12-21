// Valley road layer (road-lod.bin) as triangle strips per road class, built off the main thread. Same geometry as the
// in-page builder it replaces: quads every ~2 units along each polyline, lifted .015 above the terrain, with flat
// (per-triangle) normals as BufferGeometry.computeVertexNormals gives non-indexed geometry.
export function heightSampler({ grid, W, H, minX, minZ, sx, sz }) {
  return (x, z) => {
    if (!grid) return 0;
    const s = (x - minX) / sx, a = (z - minZ) / sz;
    if (s < 0 || a < 0 || s > W - 1 || a > H - 1) return 0;
    const i = Math.floor(s), n = Math.floor(a), o = Math.min(i + 1, W - 1), r = Math.min(n + 1, H - 1), c = s - i, h = a - n;
    return (grid[n * W + i] * (1 - c) + grid[n * W + o] * c) * (1 - h) + (grid[r * W + i] * (1 - c) + grid[r * W + o] * c) * h;
  };
}
export function buildRoadLod({ data: e, scale: t, maxClass, widths }, heightAt) {
  const s = [[], [], [], []], a = (x, z) => heightAt(x, z) + .015;
  for (let i = 0; i < e.length;) {
    const n = e[i], o = e[i + 1];
    i += 2;
    const r = [];
    for (let d = 0; d < o; d++, i += 2) r.push([e[i] / t, e[i + 1] / t]);
    if (n > maxClass) continue;
    const c = widths[n] / 2, h = s[n];
    for (let d = 0; d < r.length - 1; d++) {
      const [f, u] = r[d], [p, m] = r[d + 1], g = Math.hypot(p - f, m - u);
      if (g < 1e-4) continue;
      const b = -(m - u) / g * c, v = (p - f) / g * c, x = Math.max(1, Math.ceil(g / 2));
      for (let w = 0; w < x; w++) {
        const S = w / x, A = (w + 1) / x, C = f + (p - f) * S, D = u + (m - u) * S, R = f + (p - f) * A, F = u + (m - u) * A,
          N = (p - f) / g * c * .6, W = (m - u) / g * c * .6,
          K = w === 0 ? C - N : C, Q = w === 0 ? D - W : D, xe = w === x - 1 ? R + N : R, ze = w === x - 1 ? F + W : F,
          Ve = a(C, D), Oe = a(R, F);
        h.push(K + b, Ve, Q + v, xe + b, Oe, ze + v, K - b, Ve, Q - v, K - b, Ve, Q - v, xe + b, Oe, ze + v, xe - b, Oe, ze - v);
      }
    }
  }
  return s.map(list => {
    if (!list.length) return null;
    const pos = new Float32Array(list), nor = new Float32Array(pos.length);
    for (let k = 0; k < pos.length; k += 9) {
      // (C - B) x (A - B), as three.js computes it, from the float32 positions
      const ax = pos[k], ay = pos[k + 1], az = pos[k + 2], bx = pos[k + 3], by = pos[k + 4], bz = pos[k + 5], cx = pos[k + 6], cy = pos[k + 7], cz = pos[k + 8];
      const ux = cx - bx, uy = cy - by, uz = cz - bz, vx = ax - bx, vy = ay - by, vz = az - bz;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l, ny /= l, nz /= l;
      for (let q = 0; q < 9; q += 3) nor[k + q] = nx, nor[k + q + 1] = ny, nor[k + q + 2] = nz;
    }
    return { pos, nor };
  });
}
if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = ({ data: { id, job, terrain } }) => {
    try {
      const out = buildRoadLod(job, heightSampler(terrain));
      self.postMessage({ id, out }, out.filter(Boolean).flatMap(c => [c.pos.buffer, c.nor.buffer]));
    } catch (error) { self.postMessage({ id, error: String(error?.message || error) }); }
  };
}
