import test from 'node:test';import assert from 'node:assert/strict';import {stepMacaque} from '../src/modules/macaque-motion.js';
const vector=(x,y,z)=>({x,y,z,set(x,y,z){Object.assign(this,{x,y,z});return this;}});
test('a moving macaque stops at a wall, remains grounded and settles instead of walking through it',()=>{
 const animal={pos:vector(0,0,0),goal:vector(1,0,0),yaw:0,wait:0},world={surfaceHeight:()=>0,clearSegment:(a,b)=>a.x<.2&&b.x<.2};let resting=false;
 for(let i=0;i<1200;i++){const gait=stepMacaque(animal,.05,{world,ground:()=>0,random:()=>.5,chooseGoal:()=>vector(1,0,0)});assert.ok(animal.pos.x<.2);assert.ok(Math.abs(animal.pos.y)<1e-8);assert.ok(gait>=0&&gait<=1);if(animal.wait>0&&gait===0)resting=true;}
 assert.equal(resting,true);
});
test('idle macaques retain their pose and turn gradually when walking resumes',()=>{const a={pos:vector(0,0,0),goal:vector(0,0,1),yaw:0,wait:.5};assert.equal(stepMacaque(a,.05,{ground:()=>0,chooseGoal:()=>null}),0);assert.equal(a.pos.z,0);a.wait=0;stepMacaque(a,.05,{ground:()=>0,chooseGoal:()=>null});assert.ok(a.pos.z>0);assert.ok(Math.abs(a.yaw)<=.15+1e-9);});
