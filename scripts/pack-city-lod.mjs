// city-lod.bin (int16 records, `stride` fields per building) -> city-lod.planes.bin for the browser: the same values,
// re-laid out to compress better (lossless): one column per field, x/z stored as differences within each chunk,
// then all low bytes followed by all high bytes. 4.8 MB -> 3.8 MB after Brotli. Run after build_city_lod.py;
// tests/city-lod-planes.test.mjs checks the two files agree. city-lod.bin stays the pipelines' source of truth.
import fs from 'node:fs';
const dir = new URL('../public/assets/valley/', import.meta.url);
const meta = JSON.parse(fs.readFileSync(new URL('city-lod.json', dir))), raw = fs.readFileSync(new URL('city-lod.bin', dir));
export function packPlanes(meta, data) {
  const { stride, count } = meta, out = new Uint8Array(count * stride * 2);
  for (let f = 0; f < stride; f++) {
    const lo = f * count, hi = (stride + f) * count;
    for (const c of meta.chunks) for (let k = 0; k < c.count; k++) {
      const i = c.offset + k, v = data[i * stride + f], prev = f < 2 && k > 0 ? data[(i - 1) * stride + f] : 0, d = (v - prev) & 0xffff;
      out[lo + i] = d & 255, out[hi + i] = d >> 8;
    }
  }
  return out;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const data = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
  if (data.length !== meta.count * meta.stride) throw new Error('city-lod.bin length does not match city-lod.json');
  fs.writeFileSync(new URL('city-lod.planes.bin', dir), packPlanes(meta, data));
  meta.planes = true; fs.writeFileSync(new URL('city-lod.json', dir), JSON.stringify(meta) + '\n');
  console.log('city-lod.planes.bin written');
}
