import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseMode, cutAt, cutsLength, shotPose, LIVE_CUTS, FILM } from '../src/modules/opening.js';

test('film plays unless data saver or no mp4; reduced motion skips the opening', () => {
  assert.equal(chooseMode({}), 'film');
  assert.equal(chooseMode({ saveData: true }), 'live');
  assert.equal(chooseMode({ canPlayMp4: false }), 'live');
  assert.equal(chooseMode({ reducedMotion: true }), 'none');
});
test('live cuts follow one another and end', () => {
  const total = cutsLength(LIVE_CUTS);
  assert.equal(cutAt(LIVE_CUTS, 0).index, 0);
  assert.equal(cutAt(LIVE_CUTS, LIVE_CUTS[0].secs + .1).index, 1);
  assert.ok(cutAt(LIVE_CUTS, total + 1).done);
});
test('shot poses map film coordinates to the world and sit above the ground', () => {
  const p = shotPose(LIVE_CUTS[0], 0, () => 10);
  assert.deepEqual(p.cam.map(v => +v.toFixed(2)), [2.65, 10.35, -.7]);
  assert.ok(p.fov > 20 && p.fov < 50);
  const end = shotPose(LIVE_CUTS[2], 1, () => 0);
  assert.deepEqual(end.cam.map(v => +v.toFixed(2)), [9.5, 4.6, 6.5]);
});
test('opening media paths are relative to the site', () => {
  for (const f of Object.values(FILM)) assert.match(f, /^media\//);
});
