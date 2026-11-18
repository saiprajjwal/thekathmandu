import test from 'node:test';
import assert from 'node:assert/strict';
import { DM_SHOPS, DM_STYLE, DM_EXTENT, freeSlot } from '../src/modules/durbar-marg.js';
test('Durbar Marg shops are on Durbar Marg, each with a sign style', () => {
  for (const [lat, lon, name, style] of DM_SHOPS) {
    assert.ok(lat >= DM_EXTENT.south - .0005 && lat <= DM_EXTENT.north + .0005, name);
    assert.ok(lon > 85.3168 && lon < 85.3185, name);
    assert.ok(DM_STYLE[style], name);
  }
  for (const n of ['Pizza Hut', 'KFC', 'Himalayan Java']) assert.ok(DM_SHOPS.some(s => s[2] === n));
});
test('two shops in one building get side-by-side signs, not one on top of the other', () => {
  const f = { x: 0, z: 0, nx: 0, nz: 1 }, taken = [];
  const a = freeSlot(f, taken); taken.push(a);
  const b = freeSlot(f, taken); taken.push(b);
  assert.deepEqual(a, { x: 0, z: 0 });
  assert.ok(Math.abs(Math.abs(b.x) - .34) < 1e-9 && b.z === 0);
  const full = Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * .34 / 2 * 2, z: 0 }));
  assert.equal(freeSlot(f, [...full, { x: 1.02, z: 0 }, { x: -1.02, z: 0 }], { tries: 6 }), null);
});
