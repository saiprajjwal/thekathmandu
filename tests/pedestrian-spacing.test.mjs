import test from 'node:test';import assert from 'node:assert/strict';
import {PedestrianSpacing} from '../src/modules/pedestrian-spacing.js';
const clear=()=>true;
test('head-on pedestrians pass with body clearance instead of crossing through each other',()=>{
 const space=new PedestrianSpacing(),people=[{show:{x:-.3,z:0}},{show:{x:.3,z:0}}];
 for(let frame=0;frame<700;frame++){
  space.begin(people,2);
  for(let i=0;i<2;i++){const p=people[i],goal=i?-.5:.5,dx=goal-p.show.x,dz=-p.show.z,n=Math.hypot(dx,dz)||1;const r=space.resolve(p,p.show.x+dx/n*.003,p.show.z+dz/n*.003,.003,clear);assert.ok(r);p.show={x:r.x,z:r.z};}
  assert.ok(Math.hypot(people[0].show.x-people[1].show.x,people[0].show.z-people[1].show.z)>=.05-1e-8);
 }
 assert.ok(people[0].show.x>.4&&people[1].show.x<-.4);
});
test('a sidestep cannot move through a wall or a stationary ritual group',()=>{
 const space=new PedestrianSpacing(),person={show:{x:0,z:0}},group={visible:true,items:[{at:{x:.06,z:0}}]};
 space.begin([person],1,[group]);const r=space.resolve(person,.04,0,.04,(ax,az,bx,bz,radius)=>Math.abs(bz)+radius<=.026);assert.ok(r.x<=.01+1e-8);assert.equal(r.z,0);
});
test('spawn reservations do not place two bodies in the same position',()=>{
 const space=new PedestrianSpacing(),a={},b={};space.begin([],0);assert.ok(space.resolve(a,1,1,.01,clear));assert.equal(space.resolve(b,1,1,.01,clear),null);
});
test('hidden groups do not block walkers',()=>{
 const space=new PedestrianSpacing(),p={show:{x:0,z:0}};space.begin([p],1,[{visible:false,items:[{at:{x:.06,z:0}}]}]);assert.equal(space.resolve(p,.04,0,.04,clear).x,.04);
});
test('people on separate vertical levels do not block each other through a platform',()=>{
 const space=new PedestrianSpacing(),p={show:{x:0,y:0,z:0}};space.begin([p],1,[{visible:true,items:[{at:{x:.06,y:.3,z:0}}]}]);assert.equal(space.resolve(p,.04,0,.04,clear).x,.04);
});
test('an unrendered courtyard seed cannot appear with its body inside a wall',()=>{
 const space=new PedestrianSpacing(),p={linger:true,pos:{x:0,y:0,z:0}};space.begin([p],1);assert.equal(space.resolve(p,0,0,.003,(ax,az,bx,bz,r)=>bx-r>=0),null);
});
