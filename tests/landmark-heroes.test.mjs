import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES, stripCrudeLandmarks, heroColliders } from '../src/modules/landmark-heroes.js';

// just enough of three's Object3D/BufferGeometry for the strip pass
const geo = (a, index = null) => ({ index, attributes: { position: { count: a.length / 3, getX: i => a[3 * i], getY: i => a[3 * i + 1], getZ: i => a[3 * i + 2] } },
  clone() { return geo(a, index); }, setIndex(ix) { this.index = { count: ix.length, getX: i => ix[i] }; }, clearGroups() {} });
const group = () => { const g = { children: [], parent: null, add(...c) { for (const o of c) { o.parent = g; g.children.push(o); } },
  traverse(f) { f(g); for (const c of [...g.children]) (c.traverse ? c.traverse(f) : f(c)); }, updateMatrixWorld() {} }; return g; };
const tri = (name, matName, pts) => { const m = { isMesh: true, name, material: { name: matName }, geometry: geo(pts.flat()), parent: null,
  matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, removeFromParent() { const p = this.parent; p.children.splice(p.children.indexOf(this), 1); this.parent = null; } }; return m; };
test('the stand-in Dharahara goes; windows elsewhere in the same mesh stay', () => {
  const root = group();
  const stand = tri('landmarks_r1c1_29', 'W_Knit_DharaharaWhite', [[46.5, 0, 30.5], [47.5, 0, 30.5], [47, 5, 31.5]]);
  const win = tri('landmarks_r1c1_6', 'W_Glass_Window', [[46.8, 2, 30.8], [47.2, 2, 30.8], [47, 3, 31], [60, 1, 0], [61, 1, 0], [60, 2, 0]]);
  root.add(stand, win);
  const r = stripCrudeLandmarks(root, 'kathmandu-core');
  assert.equal(stand.parent, null); assert.equal(r.meshes >= 1, true);
  assert.equal(win.geometry.index.count, 3);
  assert.deepEqual(stripCrudeLandmarks(group(), 'thamel'), { meshes: 0, tris: 0 });
});
test('every hero has a collider and a node on its spot', () => {
  for (const h of HEROES) { assert.ok(h.nodes.length && h.colliders.length, h.id); }
  const c = heroColliders(() => 0);
  for (const b of c) { assert.ok(b.bounds[0] < b.bounds[3] && b.bounds[1] < b.bounds[4] && b.bounds[2] < b.bounds[5], b.id); assert.equal(b.footprint.outer.length, 4); }
});
