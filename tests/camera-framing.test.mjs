import test from 'node:test';
import assert from 'node:assert/strict';
import {pose, bestView, blockedShare} from '../src/modules/camera-framing.js';

const T = {x: 0, y: 0, z: 0};
test('pose matches the rig: azimuth 0 looks from the north, 90 from the east', () => {
  const n = pose(T, 10, 0, 0); assert.ok(Math.abs(n.z + 10) < 1e-9 && Math.abs(n.x) < 1e-9);
  const e = pose(T, 10, 0, 90); assert.ok(Math.abs(e.x - 10) < 1e-9);
  assert.ok(Math.abs(pose(T, 10, 30, 0).y - 5) < 1e-9);
});
test('a clear preferred view is kept', () => {
  const v = bestView({blocked: () => false}, T, {distance: 3, elevation: 24, azimuth: 200});
  assert.deepEqual([v.azimuth, v.elevation, v.clear], [200, 24, true]);
});
test('a wall on the preferred side sends the camera round to a clear side', () => {
  // a tall building just south of the place (z between 1 and 2)
  const world = {blocked: (x, z, y) => z > 1 && z < 2 && Math.abs(x) < 3 && y < 5};
  assert.ok(blockedShare(world, T, pose(T, 3, 24, 180)) > 0);
  const v = bestView(world, T, {distance: 3, elevation: 24, azimuth: 180});
  assert.equal(v.clear, true); assert.notEqual(v.azimuth, 180);
  assert.equal(blockedShare(world, T, pose(T, 3, v.elevation, v.azimuth)), 0);
});
test('with walls all round, it climbs above them', () => {
  const world = {blocked: (x, z, y) => Math.hypot(x, z) > 1 && Math.hypot(x, z) < 1.6 && y < .8};
  const v = bestView(world, T, {distance: 3, elevation: 24, azimuth: 0});
  assert.ok(v.clear && v.elevation > 24);
});
