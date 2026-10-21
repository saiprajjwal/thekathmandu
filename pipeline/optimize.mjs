// Web optimization pass for GLBs exported by blender_export.py
//   node pipeline/optimize.mjs <in.glb> <out.glb> [--keep-scene "Wool Hollow"]
// Steps: keep one scene, drop UVs (untextured, flat-shaded materials), strip sheen,
// prune/dedup, weld, remove orphaned rooftop props, reorder, quantize, Meshopt compression.
// Textured (PBR_*) materials keep their UVs, and their textures are resized and re-encoded as WebP.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, weld, quantize, reorder, meshopt, textureCompress, flatten, join } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';

const [, , input, output] = process.argv;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const doc = await io.read(input);
const root = doc.getRoot();

// keep only the main scene (Blender exports every scene that references the selection)
const scenes = root.listScenes();
// (the master scene by name when present: other scenes, such as framing scenes for vertical video, can link a few
//  objects each and must not be mistaken for it)
const ks = process.argv.indexOf('--keep-scene'), KEEP = ks > 0 ? process.argv[ks + 1] : 'Wool Hollow';
const main = scenes.find((s) => s.getName() === KEEP)
  || scenes.reduce((a, b) => (b.listChildren().length > a.listChildren().length ? b : a));
for (const s of scenes) if (s !== main) s.dispose();
root.setDefaultScene(main);

const textured = (m) => !!m && !!(m.getBaseColorTexture() || m.getNormalTexture() || m.getMetallicRoughnessTexture());
for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives())
    for (const sem of prim.listSemantics())
      if (sem.startsWith('TEXCOORD') && !(sem === 'TEXCOORD_0' && textured(prim.getMaterial()))) prim.setAttribute(sem, null);

for (const ext of root.listExtensionsUsed())
  if (ext.extensionName === 'KHR_materials_sheen') ext.dispose();

await doc.transform(prune(), dedup(), weld());
removeOrphanRoofProps(doc);
// --merge (hero files): bake the node hierarchy and merge everything that shares a material into one draw
if (process.argv.includes('--merge')) await doc.transform(flatten(), join({ keepNamed: false }), prune());
const texArg = process.argv.indexOf('--tex'), TEX = texArg > 0 ? +process.argv[texArg + 1] : 1024; // --tex 512 for crowds
if (root.listTextures().length) {
  // colour maps at 1024, normal and roughness maps at 512: enough at street level, a fraction of the bytes
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [TEX, TEX], slots: /^baseColorTexture$/ }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86, resize: [TEX / 2, TEX / 2], slots: /^(normalTexture|metallicRoughnessTexture|occlusionTexture)$/ }),
  );
}

await doc.transform(
  prune(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
await io.write(output, doc);

/**
 * Rooftop props (water tanks, rails, solar panels, steel sheds) were placed on buildings that
 * the Blender builder later removed around landmarks, leaving them floating over squares and stupas.
 * Keep a prop only if an up-facing building roof lies directly beneath it.
 */
function removeOrphanRoofProps(doc) {
  const PROP = /WaterTank|Roof_Rail|Roof_Solar|Roof_Steel/;
  const CELL = 0.5, roofs = new Map();
  const key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const prims = [];
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) prims.push(prim);
  // 1. index up-facing faces of all non-prop geometry (building roofs)
  for (const prim of prims) {
    const name = prim.getMaterial()?.getName() || '';
    if (PROP.test(name)) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    if (!pos || !idx) continue;
    const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
    for (let t = 0; t < idx.getCount(); t += 3) {
      pos.getElement(idx.getScalar(t), a); pos.getElement(idx.getScalar(t + 1), b); pos.getElement(idx.getScalar(t + 2), c);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9 || ny / len < 0.9) continue;
      const y = (a[1] + b[1] + c[1]) / 3;
      if (y < 0.4) continue; // ground, plazas, roads are not roofs
      const minx = Math.min(a[0], b[0], c[0]), maxx = Math.max(a[0], b[0], c[0]);
      const minz = Math.min(a[2], b[2], c[2]), maxz = Math.max(a[2], b[2], c[2]);
      for (let x = Math.floor(minx / CELL); x <= Math.floor(maxx / CELL); x++)
        for (let z = Math.floor(minz / CELL); z <= Math.floor(maxz / CELL); z++) {
          const k = `${x},${z}`;
          if (!roofs.has(k)) roofs.set(k, []);
          roofs.get(k).push(y);
        }
    }
  }
  // 2. split props into position-connected islands and drop those with no roof underneath
  let kept = 0, removed = 0;
  for (const prim of prims) {
    const name = prim.getMaterial()?.getName() || '';
    if (!PROP.test(name)) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    if (!pos || !idx) continue;
    const n = pos.getCount(), parent = new Int32Array(n).map((_, i) => i);
    const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const union = (i, j) => { i = find(i); j = find(j); if (i !== j) parent[i] = j; };
    const v = [0, 0, 0], byPos = new Map();
    for (let i = 0; i < n; i++) {
      pos.getElement(i, v);
      const k = `${Math.round(v[0] * 1e4)},${Math.round(v[1] * 1e4)},${Math.round(v[2] * 1e4)}`;
      if (byPos.has(k)) union(i, byPos.get(k)); else byPos.set(k, i);
    }
    for (let t = 0; t < idx.getCount(); t += 3) { union(idx.getScalar(t), idx.getScalar(t + 1)); union(idx.getScalar(t), idx.getScalar(t + 2)); }
    const isl = new Map();
    for (let i = 0; i < n; i++) {
      pos.getElement(i, v);
      const r = find(i);
      let s = isl.get(r);
      if (!s) { s = { minY: Infinity, sx: 0, sz: 0, c: 0 }; isl.set(r, s); }
      s.minY = Math.min(s.minY, v[1]); s.sx += v[0]; s.sz += v[2]; s.c++;
    }
    const ok = new Map();
    for (const [r, s] of isl) {
      const ys = roofs.get(key(s.sx / s.c, s.sz / s.c)) || [];
      ok.set(r, ys.some((y) => Math.abs(y - s.minY) < 0.25));
    }
    const out = [];
    for (let t = 0; t < idx.getCount(); t += 3) {
      const i0 = idx.getScalar(t);
      if (ok.get(find(i0))) { out.push(i0, idx.getScalar(t + 1), idx.getScalar(t + 2)); kept++; } else removed++;
    }
    const arr = n > 65535 ? new Uint32Array(out) : new Uint16Array(out);
    idx.setArray(arr);
  }
  console.log(`rooftop props: kept ${kept} tris, removed ${removed} floating tris`);
}
const a = fs.statSync(input).size, b = fs.statSync(output).size;
console.log(`${input} ${(a / 1e6).toFixed(2)} MB -> ${output} ${(b / 1e6).toFixed(2)} MB`);
