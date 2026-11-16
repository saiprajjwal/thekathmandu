import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { searchCityPlaces, isMall, cityCategories } from '../src/modules/city-directory.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/city-places.json', import.meta.url)));
data.areas ||= [];
test('Malls filter finds the real Kathmandu malls and nothing else', () => {
  assert.ok(cityCategories.mall);
  const malls = searchCityPlaces(data, { category: 'mall' });
  const names = malls.map(m => m.name);
  for (const n of ['The Kathmandu Mall', 'Civil Mall', 'Bishal Bazaar', 'Sherpa Mall', 'City Centre (Kamalpokhari)']) assert.ok(names.includes(n), n);
  assert.ok(malls.every(isMall));
  assert.ok(!names.some(n => /restaurant|cafe/i.test(n)));
});
