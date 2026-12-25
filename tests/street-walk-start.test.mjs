import test from 'node:test';import assert from 'node:assert/strict';
import {streetWalkStart} from '../src/modules/platform.js';
class V{constructor(x,y,z){this.x=x;this.y=y;this.z=z;}}
test('walk starts on the named street, clear of obstacles, facing along it',()=>{
 const lanes=[{name:'New Road',widthMetres:10,p:[new V(0,0,0),new V(10,0,0)]},{name:'Other',p:[new V(0,0,0),new V(0,0,10)]}];
 const blockedAt=(x,z)=>x>4.5&&x<5.5;   // a statue in the middle
 const world={surfaceHeight:()=>.036,walkBlocked:(x,z)=>blockedAt(x,z),walkClearSegment:(a,b)=>{for(let t=0;t<=1;t+=.02){if(blockedAt(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;}};
 const s=streetWalkStart(world,lanes,V,'New Road',[5,0]);
 assert.ok(s,'found a start');assert.ok(!blockedAt(s.x,s.z));assert.ok(Math.abs(Math.sin(s.heading))<1e-9,'faces along the street');
 assert.ok(Math.abs(s.y-.186)<1e-9);assert.ok(Math.abs(s.z)>.2&&Math.abs(s.z)<.5,'on the footpath edge');
});
