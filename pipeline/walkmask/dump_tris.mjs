// Dump the triangles of a zone GLB for the walk mask: per triangle the category (0 buildings, 1 landmarks,
// 2 detail, 3 ground), the three corners in three.js xz, and the y range and |normal.y|.
//   node pipeline/walkmask/dump_tris.mjs <zone.glb> <out.bin>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [, , input, output] = process.argv;
const doc = await io.read(input);
const CAT = { buildings: 0, landmarks: 1, detail: 2, ground: 3 };
const out = [];
const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const cat = CAT[node.getName().split('_')[0]] ?? 2;
  // ground (roads, plazas, relief) is kept: it gives the walking surface the walls are measured from
  const M = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    // the generic fill houses are dropped at runtime (the house layer stands there instead)
    if (cat === 0 && /^W_(Fill_|Knit_WaterTank|Roof_Solar|Roof_Steel|Roof_Rail)/.test(prim.getMaterial()?.getName() || '')) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const n = idx ? idx.getCount() : pos.getCount();
    const P = new Array(pos.getCount()); const e = [];
    for (let i = 0; i < pos.getCount(); i++) P[i] = mul(M, pos.getElement(i, e).slice());
    for (let t = 0; t + 2 < n; t += 3) {
      const a = P[idx ? idx.getScalar(t) : t], b = P[idx ? idx.getScalar(t + 1) : t + 1], c = P[idx ? idx.getScalar(t + 2) : t + 2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      out.push(cat, a[0], a[2], b[0], b[2], c[0], c[2], Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1]), Math.abs(ny / L));
    }
  }
}
fs.writeFileSync(output, Buffer.from(new Float32Array(out).buffer));
console.log(input, out.length / 10, 'triangles');
