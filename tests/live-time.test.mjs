import test from 'node:test';
import assert from 'node:assert/strict';
import {nepalMinutes, nepalDayFraction, nepalDate, festivalsOn, isNight} from '../src/modules/live-time.js';

test('Kathmandu is UTC+5:45 with no daylight saving', () => {
  assert.equal(nepalMinutes(new Date('2026-11-11T00:00:00Z')), 345);          // 5:45 AM
  assert.equal(nepalMinutes(new Date('2026-07-01T18:15:00Z')), 0);            // midnight
  assert.ok(Math.abs(nepalDayFraction(new Date('2026-11-11T06:15:00Z')) - .5) < 1e-9); // noon
});
test('the Nepal date rolls over at Nepal midnight', () => {
  assert.equal(nepalDate(new Date('2026-11-10T18:14:00Z')), '2026-11-10');
  assert.equal(nepalDate(new Date('2026-11-10T18:15:00Z')), '2026-11-11');
});
test('festivals on a day, and night hours', () => {
  const f = [{id: 'tihar', start: '2026-11-06', end: '2026-11-11'}, {id: 'chhath', start: '2026-11-15', end: '2026-11-15'}];
  assert.deepEqual(festivalsOn(f, '2026-11-11').map(x => x.id), ['tihar']);
  assert.equal(festivalsOn(f, '2026-11-12').length, 0);
  assert.ok(isNight(.9) && isNight(.1) && !isNight(.5));
});
