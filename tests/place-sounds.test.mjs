import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_PLACES, PROFILES, nearness, mixAt } from '../src/modules/place-sounds.js';

test('every place uses a known sound profile', () => {
  for (const p of SOUND_PLACES) assert.ok(PROFILES[p[4]], p[0]);
});
test('a place is loud up close and silent far away or high up', () => {
  assert.equal(nearness(0, 10, 2), 1);
  assert.equal(nearness(10, 10, 2), 0);
  assert.ok(nearness(7, 10, 2) > 0 && nearness(7, 10, 2) < 1);
  assert.equal(nearness(0, 10, 80), 0);
});
test('standing at a stupa you hear chanting and bowls; in a market, crowds and shutters', () => {
  const places = [{ x: 0, z: 0, radius: 10, profile: 'stupa' }, { x: 100, z: 0, radius: 10, profile: 'market' }];
  const at = mixAt(places, 0, 0, 2);
  assert.ok(at.beds.chant > .5 && at.events.bowl > 0);
  assert.equal(at.events.shutter, undefined);
  const market = mixAt(places, 100, 0, 2);
  assert.ok(market.beds.crowd > .5 && market.events.shutter > 0 && !market.beds.chant);
  assert.deepEqual(mixAt(places, 50, 0, 2), { beds: {}, events: {} });
});
