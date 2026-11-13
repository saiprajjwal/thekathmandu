import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chooseLang, mergeData, translateText } from '../src/modules/i18n.js';

const ne = JSON.parse(fs.readFileSync(new URL('../public/data/ne.json', import.meta.url)));
const read = f => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)));

test('language: link, then saved choice, then browser', () => {
  assert.equal(chooseLang({ query: '?lang=ne', stored: 'en' }), 'ne');
  assert.equal(chooseLang({ stored: 'ne', browser: 'en-US' }), 'ne');
  assert.equal(chooseLang({ browser: 'ne-NP' }), 'ne');
  assert.equal(chooseLang({ browser: 'en-GB' }), 'en');
});
test('every landmark, discovery and tour stop has Nepali, aligned', () => {
  const L = mergeData('landmarks.json', read('landmarks.json'), ne);
  for (const l of L.landmarks || L) { assert.match(l.name, /[ऀ-ॿ]/, l.id); assert.match(l.summary, /[ऀ-ॿ]/, l.id); }
  const D = mergeData('discoveries.json', read('discoveries.json'), ne);
  for (const d of D.points) assert.match(d.text, /[ऀ-ॿ]/, d.id);
  const T = mergeData('tours.json', read('tours.json'), ne);
  for (const t of T.tours) { assert.match(t.intro, /[ऀ-ॿ]/); for (const s of t.stops) assert.match(s.say, /[ऀ-ॿ]/); }
});
test('interface text, with numbers in Devanagari', () => {
  assert.equal(translateText('Enter the Valley', ne.ui), 'उपत्यकामा प्रवेश गर्नुहोस्');
  assert.equal(translateText('In 7 days', ne.ui), '७ दिनमा');
  assert.equal(translateText('  Tours ', ne.ui), '  भ्रमणहरू ');
  assert.equal(translateText('Unlisted words', ne.ui), null);
});
