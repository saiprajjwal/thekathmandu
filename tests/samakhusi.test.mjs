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

test('a city block overlapping the modelled compound is left out; neighbours beside it stay', async () => {
  const { installSamakhusi } = await import('../src/modules/samakhusi.js');
  const THREE = { Group: class { constructor() { this.children = []; } add() {} } };
  const area = installSamakhusi({ THREE, scene: { add() {} }, loadGLB: async () => ({}), ground: () => 0, fetchJSON: async () => ({}) });
  const h = SAMAKHUSI.house;
  const H = [h.x, h.z, .77, .98, 1.3, 1.26, 0, 0,  85.88, -247.31, .51, .82, 1.42, 2.1, 0, 0,  85.5, -245.94, .59, .8, 1.2, 2.1, 0, 0,  90, -246, .5, .5, 0, 1, 0, 0];
  const out = area.clashes(H);
  assert.equal(out.length, 1);
  assert.ok(Math.abs(out[0].minX + .05 - 85.88) < 1e-9);
});

test('the modelled buildings replace their city blocks and stand as walk colliders', async () => {
  const { installSamakhusi } = await import('../src/modules/samakhusi.js');
  const THREE = { Group: class { constructor() { this.children = []; } add() {} } };
  const area = installSamakhusi({ THREE, scene: { add() {} }, loadGLB: async () => ({}), ground: () => 0, fetchJSON: async () => ({}) });
  const h = SAMAKHUSI.house, n = SAMAKHUSI.neighbours;
  const H = [h.x, h.z, .77, .98, 1.3, 1.26, 0, 0, n[0].x, n[0].z, .59, .8, 1.2, 2.1, 0, 0, 95, -246, .5, .5, 0, 1, 0, 0];
  assert.deepEqual(area.replacedIds(H).sort(), [0, 1]);
  const cols = area.colliders();
  assert.equal(cols.length, 1 + n.length);
  const c = cols[0], [x0, , z0, x1, , z1] = c.bounds;
  assert.ok(h.x > x0 && h.x < x1 && h.z > z0 && h.z < z1 && c.footprint.outer.length === 4);
});
