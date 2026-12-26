import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WALK_SPOTS, LANDMARK_WALK, nearestWalkSpot} from '../src/modules/platform.js';

test('every walking spot names a streamed zone (or a street-data area) and a start point', () => {
  const zones = JSON.parse(fs.readFileSync('public/data/zones.json', 'utf8'));
  const ids = new Set(JSON.stringify(zones).match(/"id":\s*"([^"]+)"/g).map(m => m.split('"')[3]));
  for (const [id, spot] of Object.entries(WALK_SPOTS)) {
    if (spot.area) assert.ok(fs.existsSync(`public/data/streets-${spot.area}.json`), `${id} area ${spot.area}`);
    else assert.ok(ids.has(spot.zone), `${id} zone ${spot.zone}`);
    assert.equal(spot.near.length, 2); assert.ok(spot.name);
  }
});
test('landmark cards and short links point at real spots', () => {
  for (const spot of Object.values(LANDMARK_WALK)) assert.ok(WALK_SPOTS[spot], spot);
  const links = fs.readFileSync('public/_redirects', 'utf8').match(/walk=([a-z-]+)/g).map(m => m.slice(5));
  for (const spot of links) assert.ok(WALK_SPOTS[spot], spot);
});
test('the Walk button picks the nearest spot, and none far from any', () => {
  assert.equal(nearestWalkSpot(1011, 301), 'bhaktapur');
  assert.equal(nearestWalkSpot(3, -1), 'durbar');
  assert.equal(nearestWalkSpot(500, 500), null);
});
