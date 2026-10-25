import test from 'node:test';import assert from 'node:assert/strict';
import {cameraKey,allowsSceneShortcut} from '../src/modules/navigation-input.js';
const scene={closest:()=>null},control={closest:()=>({})};
test('movement accepts only camera keys on the scene',()=>{for(const code of ['KeyW','ArrowLeft','ShiftRight'])assert.equal(cameraKey({code,target:scene}),true);for(const code of ['Tab','Enter','KeyM','Slash'])assert.equal(cameraKey({code,target:scene}),false);});
test('editing, composition and browser shortcuts cannot move the scene or open panels',()=>{for(const flags of [{ctrlKey:true},{metaKey:true},{altKey:true},{defaultPrevented:true},{isComposing:true},{target:control}]){const event={code:'KeyW',target:scene,...flags};assert.equal(cameraKey(event),false);assert.equal(allowsSceneShortcut(event),false);}});
