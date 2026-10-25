import test from 'node:test';import assert from 'node:assert/strict';
import {createBirdFlight,sampleBirdFlight} from '../src/modules/bird-flight.js';
import {CollisionWorld} from '../src/modules/collision-world.js';
test('flight stays inside its declared clearance area for ten simulated minutes',()=>{
  let seed=42;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  for(let i=0;i<12;i++){
    const b=createBirdFlight(i,12,.8+random()*5,1+random(),random);let prev=null;
    for(let t=0;t<600;t+=1/30){const p={...sampleBirdFlight(b,t)};assert.ok(Math.hypot(p.x,p.z)<b.envelope-.079);assert.ok(p.y>b.height-.081);assert.ok(Math.abs(p.bank)<=.42&&Math.abs(p.pitch)<=.15);assert.ok(Object.values(p).every(Number.isFinite));if(prev){assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.09);const turn=Math.atan2(Math.sin(p.yaw-prev.yaw),Math.cos(p.yaw-prev.yaw));assert.ok(Math.abs(turn)<.08);}prev=p;}
  }
});
test('full-area clearance includes a roof inside an oval flight envelope',()=>{
 const world=new CollisionWorld({}, {}, {}, {heightAt:()=>0});world.loadDetailed([{id:'inner-roof',bounds:[-.2,-.2,0,.2,.2,3]}]);
 assert.equal(world.flightCeiling(0,0,2,1),1);assert.equal(world.flightCeiling(0,0,2,1,true),3.25);
});
test('varied birds do not trace the same circular track or hold a constant bank',()=>{
 const b=createBirdFlight(0,4,3,1,()=>.5),a=sampleBirdFlight(b,0,{}),c=sampleBirdFlight(b,7,{});
 assert.ok(Math.abs(Math.hypot(a.x,a.z)-Math.hypot(c.x,c.z))>.1);assert.notEqual(a.bank,c.bank);
});
