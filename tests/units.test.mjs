import test from 'node:test';import assert from 'node:assert/strict';
import {METRES_PER_UNIT,metresToUnits,unitsToMetres,geographicToRenderer} from '../src/modules/world-units.js';
import {percentile} from '../src/modules/platform.js';
test('world unit conversion round-trips without a hidden metre scale',()=>{assert.equal(METRES_PER_UNIT,12);assert.equal(metresToUnits(24),2);assert.ok(Math.abs(unitsToMetres(.15)-1.8)<1e-12);assert.ok(Math.abs(unitsToMetres(metresToUnits(17))-17)<1e-12);});
test('origin uses renderer Y-up and the documented northing offset',()=>{assert.deepEqual(geographicToRenderer(27.70426,85.30617,12),{x:0,y:1,z:-1.9});});
test('frame-time percentile handles empty and unordered samples',()=>{assert.equal(percentile([], .95),0);assert.equal(percentile([5,1,3,2,4],.5),3);assert.equal(percentile([20,10,30],1),30);});
