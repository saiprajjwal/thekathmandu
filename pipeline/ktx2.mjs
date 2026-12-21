// node ktx2.mjs in.glb out.glb
// Colour, roughness, AO and emissive textures become KTX2 (Basis ETC1S); normal maps stay WebP.
// Geometry is re-packed like pipeline/optimize.mjs (reorder, quantize 16/8/16, meshopt medium).
// NO_QUANTIZE=1 keeps float geometry (Pashupati's reviewed asset). TEX_DIR=dir writes every texture once to
// <dir>/<sha256-16>.<ext> and points the GLB at ../tex/<name>, so landmarks share one copy of the PBR set.
// Needs KTX-Software 4.4+ (toktx) on PATH.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { reorder, quantize, meshopt, prune } from '@gltf-transform/functions';
import { toktx, Mode } from '@gltf-transform/cli';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import fs from 'node:fs'; import path from 'node:path';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [,, input, output] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(input);
const SLOTS = ['baseColorTexture','metallicRoughnessTexture','emissiveTexture','occlusionTexture','normalTexture'];
const slotsOf = t => t.listParents().flatMap(p => p.propertyType === 'Material' ? SLOTS.filter(s => p['get' + s[0].toUpperCase() + s.slice(1)]?.() === t) : []);
const SLOT = /^(baseColorTexture|metallicRoughnessTexture|emissiveTexture|occlusionTexture)$/;
for (const t of doc.getRoot().listTextures()) {   // toktx reads PNG/JPEG: decode the WebP maps it will convert
  if (t.getMimeType() !== 'image/webp' || !slotsOf(t).some(s => SLOT.test(s))) continue;
  t.setImage(new Uint8Array(await sharp(t.getImage()).png().toBuffer())).setMimeType('image/png');
  if (t.getURI()) t.setURI(t.getURI().replace(/\.webp$/, '.png'));
}
await doc.transform(
  toktx({ mode: Mode.ETC1S, slots: SLOT, quality: 255, compression: 2, jobs: 4 }),
  prune(),
  reorder({ encoder: MeshoptEncoder }),
  ...(process.env.NO_QUANTIZE ? [] : [quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })]),
);
if (process.env.NO_QUANTIZE) doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const texDir = process.env.TEX_DIR, external = new Map();
if (texDir) {
  fs.mkdirSync(texDir, { recursive: true });
  doc.getRoot().listTextures().forEach((t, i) => {
    const img = t.getImage(), ext = t.getMimeType() === 'image/ktx2' ? 'ktx2' : t.getMimeType().split('/')[1];
    const name = createHash('sha256').update(img).digest('hex').slice(0, 16) + '.' + ext;
    fs.writeFileSync(path.join(texDir, name), img);
    external.set(i, '../tex/' + name);
    t.setImage(new Uint8Array([0]));   // placeholder; the image is re-pointed at the shared file below
  });
}
const glb = Buffer.from(await io.writeBinary(doc));
if (!external.size) fs.writeFileSync(output, glb);
else {
  const jsonLen = glb.readUInt32LE(12), json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString());
  json.images.forEach((im, i) => { im.uri = external.get(i); delete im.bufferView; });   // writer emits one image per texture, in order
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const rest = glb.subarray(20 + jsonLen), head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + rest.length, 8);
  head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
  fs.writeFileSync(output, Buffer.concat([head, js, rest]));
}
