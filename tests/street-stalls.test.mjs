import test from 'node:test';
import assert from 'node:assert/strict';
import { planStalls, STALL_ZONES, GOODS, TARPS } from '../src/modules/street-stalls.js';

const P = (x, z) => ({ x, z });
const walks = [{ pts: [P(-5, 0), P(5, 0)] }, { pts: [P(50, 0), P(60, 0)] }];
test('stalls line a walkway inside the zone, on both sides, facing it', () => {
  const s = planStalls(walks, [{ x: 0, z: 0, radius: 4, kind: 'market' }], { keep: 1 });
  assert.ok(s.length >= 10);
  assert.ok(s.every(t => Math.hypot(t.x, t.z) < 4.2));
  assert.ok(s.some(t => t.z > 0) && s.some(t => t.z < 0));
  for (const t of s) assert.ok(Math.abs(Math.abs(t.z) - .13) < 1e-6);
  for (const t of s) assert.ok(Math.sign(t.face.z) === -Math.sign(t.z));   // facing the walkway
});
test('never inside a building, never crowded, stable between visits', () => {
  const blocked = x => x > 0;
  const s = planStalls(walks, [{ x: 0, z: 0, radius: 4, kind: 'puja' }], { keep: 1, blocked });
  assert.ok(s.length && s.every(t => t.x <= 0));
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) assert.ok(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z) >= .2);
  const again = planStalls(walks, [{ x: 0, z: 0, radius: 4, kind: 'puja' }], { keep: 1, blocked });
  assert.deepEqual(again.map(t => [t.x, t.z]), s.map(t => [t.x, t.z]));
});
test('every zone kind has goods and tarps', () => {
  for (const z of STALL_ZONES) { assert.ok(GOODS[z[3]]?.length, z[3]); assert.ok(TARPS[z[3]]?.length, z[3]); }
});
test('with a wall check, stalls only stand where a building is just behind them', () => {
  const wall = (x, z) => z > .3;           // a row of buildings north of the walkway
  const s = planStalls(walks, [{ x: 0, z: 0, radius: 4, kind: 'market' }], { keep: 1, wallBehind: wall });
  assert.ok(s.length > 3 && s.every(t => t.z > 0));
});
import { planFlags, planSeats, foodVariant, FLAG_ZONES, SEAT_SITES } from '../src/modules/street-stalls.js';
test('food stalls come as momo, pani puri, chiya and cafés', () => {
  const v = new Set(Array.from({ length: 100 }, (_, i) => foodVariant(i / 100)));
  assert.deepEqual([...v].sort(), ['cafe', 'chiya', 'momo', 'panipuri']);
});
test('prayer flags only cross narrow lanes, wall to wall', () => {
  const lane = (x, z) => Math.abs(z) > .2;                   // walls .2 either side
  const f = planFlags(walks, { x: 0, z: 0, radius: 4 }, { blocked: lane });
  assert.ok(f.length >= 4);
  for (const s of f) { assert.ok(Math.abs(s.a.z) > .15 && Math.abs(s.a.z) < .22); assert.ok(Math.sign(s.a.z) !== Math.sign(s.b.z)); }
  assert.equal(planFlags(walks, { x: 0, z: 0, radius: 4 }, { blocked: () => false }).length, 0);   // open road: none
});
test('people sit on the outer edge of each plinth step, facing out', () => {
  // a three-step square plinth, .1 high per step, 2, 1.6 and 1.2 units across
  const h = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)); return d < .6 ? .3 : d < .8 ? .2 : d < 1 ? .1 : 0; };
  const s = planSeats(h, { x: 0, z: 0, radius: 1.3 }, { keep: 1 });
  assert.ok(s.length > 20);
  for (const p of s) { const d = Math.max(Math.abs(p.x), Math.abs(p.z)); assert.ok([.6, .8, 1].some(e => Math.abs(d - e) < .07), d); assert.ok(p.face.x * p.x + p.face.z * p.z > 0); }
  for (const z of [...FLAG_ZONES, ...SEAT_SITES]) assert.ok(z.length >= 3);
});
import { tierHeight } from '../src/modules/street-stalls.js';
test('Nyatapola: people sit on the terraces, never on the staircase', () => {
  const site = SEAT_SITES.find(z => z[3]?.tiers), o = site[3], [ex0, ez0, ex1, ez1] = o.exclude;
  const cx = (o.tiers[0][0] + o.tiers[0][2]) / 2, cz = (o.tiers[0][1] + o.tiers[0][3]) / 2;
  const s = planSeats(tierHeight(o.tiers, 0, o.exclude), { x: cx, z: cz, radius: site[2], ground: 0 }, { keep: 1, limit: 400 });
  const levels = new Set(s.map(p => Math.round(p.y * 100)));
  assert.ok(levels.size >= 4);
  assert.ok(s.every(p => !(p.x >= ex0 && p.x <= ex1 && p.z >= ez0 && p.z <= ez1)));
});
