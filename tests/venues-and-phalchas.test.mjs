import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES, SIGN_STYLE, findFacade, roofHeight } from '../src/modules/venue-signs.js';
import { BUS_STOPS, placeStop, PHALCHA } from '../src/modules/bus-phalcha.js';

test('every venue has a name, a sign style and a point in the valley', () => {
  for (const [lat, lon, text, kind] of VENUES) {
    assert.ok(lat > 27.6 && lat < 27.8 && lon > 85.25 && lon < 85.45, text);
    assert.ok(text.length > 3 && SIGN_STYLE[kind], text);
  }
  for (const n of ['THE KATHMANDU MALL', 'LABIM MALL', 'BIG MOVIES', 'QFX CHHAYA CINEMA', 'CITY CENTRE']) assert.ok(VENUES.some(v => v[2] === n), n);
});
test('a sign goes on the facade facing the street, at the roofline', () => {
  const building = (x, z) => x > 0 && x < 1 && z > 0 && z < 1;           // a 1×1 block
  const f = findFacade(.5, -.1, building, { x: .5, z: -.6 });           // venue point just south, street further south
  assert.ok(f && Math.abs(f.z - 0) < .02 && f.nz < -.9);
  assert.equal(findFacade(5, 5, building, { x: 5, z: 4 }), null);       // nothing built there: no sign
  const yard = (x, z) => building(x, z) || (z > -2 && z < 3 && (x < -.3 || x > 1.3));   // walled in except to the north
  const g = findFacade(.5, .5, yard, null);                               // no road nearby: faces the open side
  assert.ok(g && g.nz > .9);
  const top = roofHeight(.5, .5, 0, (x, z, y) => building(x, z) && y < .6);
  assert.ok(Math.abs(top - .6) < .03);
});
test('a falcha stands at the walkway edge, back to the buildings, open to the road', () => {
  const walks = [{ pts: [{ x: -3, z: 0 }, { x: 3, z: 0 }] }];
  const shops = (x, z) => z > .25;                                      // buildings north of the walkway
  const p = placeStop(.2, .3, walks, shops);
  assert.ok(p && p.z > 0 && p.z < .25 - PHALCHA.depth / 2 + .01);
  assert.ok(p.face.z < -.9);                                            // facing south, away from the shops
  assert.equal(placeStop(.2, 5, walks, shops), null);                  // no walkway nearby
  assert.equal(placeStop(.2, 0, walks, () => true), null);             // would stand inside a building
  assert.ok(BUS_STOPS.length >= 12 && BUS_STOPS.every(s => s.length === 4));
});
import { openSpot, PIPAL_BOT } from '../src/modules/new-road.js';
test('Pipal Bot stands on open ground by the road, never inside a building', () => {
  const shops = (x, z) => z > .3;
  assert.deepEqual(openSpot(0, 0, shops, null), { x: 0, z: 0 });
  const s = openSpot(0, .5, shops, { x: 0, z: -.4 });
  assert.ok(s && s.z <= .3 - .12 + 1e-9);
  assert.equal(openSpot(0, .5, shops, null), null);
  assert.ok(PIPAL_BOT.height > 1 && PIPAL_BOT.lat > 27.70 && PIPAL_BOT.lon > 85.30);
});
import { westRoundabout } from '../src/modules/new-road.js';
import { leanFor, engineHz } from '../src/modules/scooter.js';
test('the Juddha statue goes in the small loop at New Road\'s west end', () => {
  const lanes = [{ name: 'New Road', p: [{ x: 60, z: 8 }, { x: 40, z: 6 }, { x: 26.2, z: 4.5 }, { x: 25.2, z: 3.9 }, { x: 26.2, z: 4.0 }] }, { name: 'Other', p: [{ x: 0, z: 0 }, { x: 1, z: 1 }] }];
  const c = westRoundabout(lanes);
  assert.ok(c && c.x > 25 && c.x < 26.3 && c.z > 3.8 && c.z < 4.6);
  const ring = { p: Array.from({ length: 24 }, (_, i) => ({ x: 24.35 + Math.cos(i / 24 * 6.283) * .85, z: 3.75 + Math.sin(i / 24 * 6.283) * .85 })) };
  const r = westRoundabout([...lanes, ring]);
  assert.ok(Math.abs(r.x - 24.35) < .02 && Math.abs(r.z - 3.75) < .02 && r.r > .2 && r.r < .5);
  assert.equal(westRoundabout([]), null);
});
test('the scooter leans into turns and its engine climbs with speed', () => {
  assert.equal(leanFor(0, 10), 0);
  assert.ok(leanFor(1, 10) < 0 && leanFor(-1, 10) > 0);
  assert.ok(Math.abs(leanFor(50, 30)) <= .16 + 1e-9);
  assert.ok(engineHz(0) < engineHz(5) && engineHz(5) < engineHz(11));
});
import { farFor } from '../src/modules/decor-cull.js';
test('street decoration is hidden only when it is far from the camera', () => {
  const at = { x: 0, y: 0, z: 0, r: 1 };
  assert.equal(farFor(at, { x: 10, y: 1, z: 0 }, 30), false);
  assert.equal(farFor(at, { x: 40, y: 1, z: 0 }, 30), true);
  assert.equal(farFor(at, { x: 0, y: 60, z: 0 }, 30), true);      // high above
});
