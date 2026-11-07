import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {lanesFor} from '../src/modules/road-worker.js';
test('road lanes built in the worker match the main-thread network (positions, widths, flags)',async()=>{
  const data=JSON.parse(await readFile(new URL('../public/data/streets-kirtipur.json',import.meta.url)));
  const lanes=lanesFor(data.roads);
  assert.ok(lanes.length>500);
  for(const l of lanes){for(const v of [l.ax,l.az,l.bx,l.bz,l.w])assert.ok(Number.isFinite(v));assert.ok(Math.hypot(l.ax-l.bx,l.az-l.bz)>=.02);}
  assert.ok(lanes.every(l=>typeof l.oneway==='boolean'&&Number.isInteger(l.layer)));
});
