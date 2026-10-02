// Web optimization pass for GLBs exported by blender_export.py
//   node pipeline/optimize.mjs <in.glb> <out.glb> [--keep-scene "Wool Hollow"]
// Steps: keep one scene, drop UVs (untextured, flat-shaded materials), strip sheen,
// prune/dedup, weld, reorder, quantize, Meshopt compression.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, weld, quantize, reorder, meshopt } from '@gltf-transform/functions';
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
const main = scenes.reduce((a, b) => (b.listChildren().length > a.listChildren().length ? b : a));
for (const s of scenes) if (s !== main) s.dispose();
root.setDefaultScene(main);

for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives())
    for (const sem of prim.listSemantics())
      if (sem.startsWith('TEXCOORD')) prim.setAttribute(sem, null);

for (const ext of root.listExtensionsUsed())
  if (ext.extensionName === 'KHR_materials_sheen') ext.dispose();

await doc.transform(
  prune(),
  dedup(),
  weld(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 16, quantizeNormal: 8 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
await io.write(output, doc);
const a = fs.statSync(input).size, b = fs.statSync(output).size;
console.log(`${input} ${(a / 1e6).toFixed(2)} MB -> ${output} ${(b / 1e6).toFixed(2)} MB`);
