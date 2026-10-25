import test from 'node:test';
import assert from 'node:assert/strict';
import {CollisionWorld,insideRotatedBuilding} from '../src/modules/collision-world.js';
function fixture(){
 let seed=125;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const records=Array.from({length:3000},()=>[(random()-.5)*160,(random()-.5)*160,.1+random()*3,.1+random()*3,random()*Math.PI*2,.2+random()*4,random()*.4,0]);
 records.push([50,0,4,2,Math.PI/4,3,0,0],[-50,-50,5,1,Math.PI/3,2,0,0]);
 const chunks=new Map();for(const r of records){const key=Math.floor(r[0]/50)+','+Math.floor(r[1]/50);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(r);}
 const H=new Float32Array(records.length*8),meta={chunks:[]};let offset=0;
 for(const [key,items]of chunks){const [x,z]=key.split(',').map(Number);meta.chunks.push({cx:x*50+25,cz:z*50+25,offset,count:items.length});for(const r of items){H.set(r,offset*8);offset++;}}
 const world=new CollisionWorld({H,meta},{loadedRects:()=>[]},{blocked:()=>false},{heightAt:()=>0});world.refresh();return{world,H,random};
}
test('spatial collision index agrees with exhaustive rotated footprints at chunk and cell boundaries',()=>{
 const {world,H,random}=fixture();
 const points=Array.from({length:1800},()=>[(random()-.5)*165,(random()-.5)*165,random()*5]);
 for(const x of [-50.001,-50,-49.999,49.999,50,50.001])for(const z of [-50,0,.001])points.push([x,z,.15]);
 for(const [x,z,y]of points){
  let expected=false,ceiling=.25;
  for(let k=0;k<H.length;k+=8){
   const building={x:H[k],z:H[k+1],width:H[k+2],depth:H[k+3],angle:H[k+4],height:H[k+5],base:H[k+6]};
   if(insideRotatedBuilding(x,z,y,building))expected=true;
   if(insideRotatedBuilding(x,z,H[k+6]+.01,building,.15))ceiling=Math.max(ceiling,H[k+6]+H[k+5]+.25);
  }
  assert.equal(world.query(x,z,y),expected,`collision at ${x},${z},${y}`);
  assert.ok(Math.abs(world.clearanceHeight(x,z)-ceiling)<1e-6,`ceiling at ${x},${z}`);
 }
});
test('replacing decoded city data invalidates spatial and result caches immediately',()=>{
 const {world}=fixture();world.query(0,0,.15);world.city.H=new Float32Array([0,0,2,2,0,3,0,0]);world.city.meta={chunks:[{cx:25,cz:25,offset:0,count:1}]};world.refresh();assert.equal(world.blocked(0,0,.15),true);assert.equal(world.blocked(3,0,.15),false);
 world.city.H[2]=0;world.city.H[3]=0;world.cache.clear();assert.equal(world.query(0,0,.15),false);
});
test('packed collision cache keys preserve coordinate, height and out-of-range distinctions',()=>{
 const world=new CollisionWorld({}, {}, {}, {});let calls=0;world.query=()=>{calls++;return calls%2===0;};
 const xs=[-1048577,-1048576,-1,0,1,1048575,1048576],ys=[-1025,-1024,-1,0,1,1023,1024];
 for(const x of xs)for(const z of xs)for(const y of ys){const before=calls,answer=world.blocked(x/40,z/40,y/10);assert.equal(calls,before+1);assert.equal(world.blocked(x/40,z/40,y/10),answer);assert.equal(calls,before+1);}
});
