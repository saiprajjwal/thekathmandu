import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAMAKHUSI, facingYaw } from '../src/modules/samakhusi.js';

test('the house faces its lane (Saibaba Sadak, east of the house)', () => {
  const yaw = facingYaw(SAMAKHUSI.house, { x: SAMAKHUSI.centre.x, z: SAMAKHUSI.centre.z });
  const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = SAMAKHUSI.centre.x - SAMAKHUSI.house.x, lz = SAMAKHUSI.centre.z - SAMAKHUSI.house.z;
  assert.ok((fx * lx + fz * lz) / Math.hypot(lx, lz) > .8);
});

test('Samakhusi street data has Saibaba Sadak beside the house and walkable lanes', () => {
  const d = JSON.parse(readFileSync(new URL('../public/data/streets-samakhusi.json', import.meta.url)));
  const lane = d.roads.find(r => r.name === 'Saibaba Sadak');
  assert.ok(lane && lane.pts.length >= 2);
  assert.ok(d.walks.length > 10);
  const near = Math.min(...lane.pts.map(([x, y]) => Math.hypot(x - SAMAKHUSI.house.x, -y - SAMAKHUSI.house.z)));
  assert.ok(near < 1.5);
});
