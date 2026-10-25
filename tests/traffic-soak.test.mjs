import test from 'node:test';import assert from 'node:assert/strict';
import {installTrafficSafety,boxesOverlap} from '../src/modules/advanced-traffic.js';
class V{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
 copy(v){Object.assign(this,{x:v.x,y:v.y,z:v.z});return this;}
 set(x,y,z){Object.assign(this,{x,y,z});return this;}
 negate(){return this.set(-this.x,-this.y,-this.z);}
 distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}
 crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
 normalize(){const n=Math.hypot(this.x,this.y,this.z)||1;return this.set(this.x/n,this.y/n,this.z/n);}
 addScaledVector(v,s){return this.set(this.x+v.x*s,this.y+v.y*s,this.z+v.z*s);}
}
function simulation(){
 class T{rebuild(){}}installTrafficSafety(T,V);const t=new T();
 const lane=(x,z,len=10)=>({p:[new V(x,0,z),new V(x+len,0,z)],len,w:3,oneway:true,next:[[],[]],sample(s,p,d){p.set(x+s,0,z);d.set(1,0,0);}});
 t.lanes=[lane(0,0),lane(30,0),lane(60,0)];t.models={};t.vehicles=Array.from({length:12},(_,i)=>({model:'Veh_car',lane:t.lanes[i%3],s:0,dir:1,speed:.6,insts:[]}));
 Object.assign(t,{density:1,terrain:{heightAt:()=>0},masks:{blocked:(x,z)=>x>4.8&&x<5&&Math.abs(z)<.5},side:new V(),up:new V(0,1,0),q:{setFromAxisAngle(){}},m:{compose(){}},s:{},_tmp:{},headPos:new Float32Array(36),headGeo:{attributes:{position:{}},setDrawRange(){}},hide(v){v.hidden=true;}});
 t.connect();t.rebuild();return t;
}
test('simultaneous vehicle spawns cannot occupy the same body space',()=>{const t=simulation();t.update(.05);assert.equal(t.vehicles.filter(v=>v.hasSafe).length,3);});
test('ten simulated minutes preserve wall and vehicle clearance and recycle off camera',()=>{
 const t=simulation();t.focus=new V(100,0,100);let recycled=false;
 for(let frame=0;frame<12000;frame++){
  t.update(.05);recycled ||=t.metrics.recycled>0;
  const cars=t.vehicles.filter(v=>v.hasSafe);
  for(const v of cars){assert.ok(Number.isFinite(v.lastSafe.x));assert.ok(!(v.lastSafe.x+v.size.length/2>4.8&&v.lastSafe.x-v.size.length/2<5));}
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)assert.equal(boxesOverlap({x:cars[i].lastSafe.x,z:cars[i].lastSafe.z,yaw:cars[i].yaw,size:cars[i].size},{x:cars[j].lastSafe.x,z:cars[j].lastSafe.z,yaw:cars[j].yaw,size:cars[j].size}),false);
 }
 assert.ok(recycled);assert.equal(t.vehicles.length,12);
});
