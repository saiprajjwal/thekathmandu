// Street data for a neighbourhood outside the hand-built districts, cut from the valley road layer
// (road-lod.bin: [class, count, x*scale, z*scale, ...] per way, renderer x/z). Writes the same format as the
// district streets files (roads + walks, points as [x, blenderY = -z]) so traffic, pedestrians, lamps and street
// furniture can run there. Usage: node scripts/extract-area-streets.mjs <id> <x> <z> <radius> [nameNearX nameNearZ name]
import { readFileSync, writeFileSync } from 'node:fs';
const [id, cx, cz, radius, nx, nz, name] = process.argv.slice(2);
const X = +cx, Z = +cz, R = +radius;
const meta = JSON.parse(readFileSync('public/assets/valley/road-lod.json', 'utf8'));
const buf = readFileSync('public/assets/valley/road-lod.bin');
const data = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
const W = [12, 9, 7, 4.5], WC = [3, 3, 2, 1];
const roads = [];
for (let i = 0; i < data.length;) {
  const cls = data[i], n = data[i + 1]; i += 2;
  const pts = [];
  for (let k = 0; k < n; k++, i += 2) pts.push([data[i] / meta.scale, data[i + 1] / meta.scale]);
  // keep the stretch of the way inside the circle (plus a little beyond, so lanes reach the edge)
  const keep = pts.map(([x, z]) => Math.hypot(x - X, z - Z) < R + 1);
  let run = [];
  const flush = () => { if (run.length >= 2) roads.push({ cls, pts: run }); run = []; };
  pts.forEach((p, k) => { if (keep[k]) run.push(p); else flush(); });
  flush();
}
const len = pts => pts.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0);
const segDist = (px, pz, pts) => Math.min(...pts.slice(1).map((b, k) => { const a = pts[k], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L)) : 0; return Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz); }));
let named = null;
if (name) { let best = 1e9; for (const r of roads) { const d = segDist(+nx, +nz, r.pts); if (d < best) { best = d; named = r; } } }
const out = { zone: id, source: 'Valley road layer (OpenStreetMap ways), cut for this neighbourhood', roads: [], walks: [] };
for (const r of roads) {
  const pts = r.pts.map(([x, z]) => [+x.toFixed(3), +(-z).toFixed(3)]), L = len(r.pts);
  if (L < .05) continue;
  out.roads.push({ w: WC[r.cls], oneway: false, name: r === named ? name : null, len: +L.toFixed(2), pts, widthMetres: W[r.cls], layer: 0, highway: ['primary', 'secondary', 'tertiary', 'residential'][r.cls] });
  if (r.cls >= 2) out.walks.push({ w: 1, len: +L.toFixed(2), pts });
}
writeFileSync(`public/data/streets-${id}.json`, JSON.stringify(out));
console.log(id, 'roads', out.roads.length, 'walks', out.walks.length, 'named', !!named);
