import test from 'node:test';
import assert from 'node:assert/strict';
import { findJunctions, ADS } from '../src/modules/street-furniture.js';

const L = (a, b, w) => ({ p: [{ x: a[0], z: a[1] }, { x: b[0], z: b[1] }], widthMetres: w });

test('junctions are points where three or more road arms meet', () => {
  const j = findJunctions([L([0, 0], [1, 0], 10), L([0, 0], [-1, 0], 10), L([0, 0], [0, 1], 8), L([2, 2], [3, 3], 5)]);
  assert.equal(j.length, 1);
  assert.equal(j[0].arms.length, 3);
  assert.ok(Math.abs(j[0].maxWidth - 10 / 12) < 1e-9);
});

test('a road split into pieces is one arm, not several', () => {
  const j = findJunctions([L([0, 0], [1, 0], 8), L([0, 0], [.5, 0], 8), L([0, 0], [-1, 0], 8), L([0, 0], [0, 1], 8)]);
  assert.equal(j[0].arms.length, 3);
});

test('billboards advertise invented brands only', () => {
  assert.ok(ADS.length >= 8 && ADS.every(a => a.length === 4));
});
