import test from 'node:test';import assert from 'node:assert/strict';import {footCorrection} from '../src/modules/character-grounding.js';
const foot=(x,y,z,offset=.07)=>({offset,point:{},bone:{getWorldPosition(p){Object.assign(p,{x,y,z});}}});
test('the lowest actual shoe sole plants on its support instead of floating or penetrating',()=>{assert.ok(Math.abs(footCorrection([foot(0,.10,0),foot(.1,.16,0)],1,()=>0,0)+.03)<1e-9);assert.ok(Math.abs(footCorrection([foot(0,.05,0),foot(.1,.16,0)],1,()=>0,0)-.02)<1e-9);});
test('separate foot supports and bounded correction avoid pulling a body onto a distant roof',()=>{assert.equal(footCorrection([foot(0,.05,0),foot(.1,.16,0)],1,()=>10,0),.035);assert.equal(footCorrection([],1,null,0),0);});
