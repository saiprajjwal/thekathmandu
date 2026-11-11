import test from 'node:test';
import assert from 'node:assert/strict';
import {cropFor} from '../src/modules/photo-mode.js';
test('square and story crops are centered and as large as they can be', () => {
  assert.deepEqual(cropFor(1600, 900, 1), {sx: 350, sy: 0, sw: 900, sh: 900});
  assert.deepEqual(cropFor(1600, 900, null), {sx: 0, sy: 0, sw: 1600, sh: 900});
  const s = cropFor(1170, 2532, 9 / 16); assert.equal(s.sw, 1170); assert.ok(Math.abs(s.sw / s.sh - 9 / 16) < .01);
  const w = cropFor(1600, 900, 9 / 16); assert.equal(w.sh, 900); assert.equal(w.sx, Math.round((1600 - w.sw) / 2));
});
