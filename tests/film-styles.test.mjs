import test from 'node:test';
import assert from 'node:assert/strict';
import {shotTime, timelapseAt, TIMELAPSE, styleActive} from '../src/modules/film-styles.js';

test('speed ramp keeps the ends of a cut and runs fast-slow-fast', () => {
  const st = {ramp: true}, shot = {};
  assert.equal(shotTime(shot, 0, st), 0); assert.ok(Math.abs(shotTime(shot, 1, st) - 1) < 1e-9);
  const step = v => shotTime(shot, v + .01, st) - shotTime(shot, v, st);
  assert.ok(step(0) > step(.5) * 2.5);
  let prev = -1; for (let v = 0; v <= 1; v += .02) { const u = shotTime(shot, v, st); assert.ok(u >= prev); prev = u; }
});
test('ramp stays inside the cut slice; dive eases out', () => {
  const shot = {cut: [.2, .6]};
  assert.ok(Math.abs(shotTime(shot, 0, {ramp: true}) - .2) < 1e-9 && Math.abs(shotTime(shot, 1, {ramp: true}) - .6) < 1e-9);
  assert.ok(shotTime({dive: true}, .25) > .45);
});
test('timelapse runs day to night and clamps', () => {
  assert.equal(timelapseAt(0), TIMELAPSE[0]); assert.equal(timelapseAt(2), TIMELAPSE[1]);
  assert.ok(TIMELAPSE[0] < .77 && TIMELAPSE[1] > .84);
  assert.equal(styleActive({}), false); assert.equal(styleActive({captions: ['a']}), true);
});
test('the ad film\'s calm lines fall inside the film and never overlap', async () => {
  const fs = await import('node:fs');
  const ad = JSON.parse(fs.readFileSync('public/data/film.json', 'utf8')).films.ad;
  const total = ad.clips.reduce((t, c) => t + c[2], 0);
  let last = 0; for (const b of ad.beats) { assert.ok(b.at >= last && b.until > b.at && b.until < total - 3.5, b.text); last = b.until; }
});
