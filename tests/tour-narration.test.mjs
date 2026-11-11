import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readingSeconds} from '../src/modules/narrator.js';

test('every live tour is narrated from start to finish', () => {
  const {tours} = JSON.parse(fs.readFileSync('public/data/tours.json', 'utf8'));
  for (const t of tours.filter(t => t.status === 'live')) {
    assert.ok(t.intro && t.outro, t.id);
    for (const s of t.stops) { assert.ok(s.say && s.say.length > 20, `${t.id} ${s.landmark || s.discovery}`); assert.ok(readingSeconds(s.say) < 25); }
  }
});
test('captions are held long enough to read', () => {
  assert.ok(readingSeconds('one two three') >= 2.5);
  assert.ok(Math.abs(readingSeconds('w '.repeat(26)) - 10.8) < .5);
});
