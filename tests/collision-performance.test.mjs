import test from 'node:test';import assert from 'node:assert/strict';
import {CollisionWorld} from '../src/modules/collision-world.js';
test('pedestrian memoization is exact within a frame and invalidates before the next frame',()=>{
 const world=new CollisionWorld({}, {},{}, {heightAt:()=>0});let calls=0;world.surfaceHeight=()=>{calls++;return 0;};world.blocked=(x,z,y)=>x>1||y<0;
 assert.equal(world.pedestrianBlocked(0,0),false);assert.equal(world.pedestrianBlocked(0,0),false);assert.equal(calls,1);
 assert.equal(world.pedestrianBlocked(.00001,0),false);assert.equal(calls,2);world.beginFrame();world.pedestrianBlocked(0,0);assert.equal(calls,3);
});
function fixture(){
 const H=new Float32Array([0,0,.5,1,Math.PI/4,1,0,0,2,2,.4,.4,0,1,0,0]),city={H,meta:{chunks:[{cx:0,cz:0,offset:0,count:2}]}};
 const mask={x0:-4,x1:4,z0:-4,z1:4,res:.1,w:80,bits:new Uint8Array(800)};
 const pixel=(x,z)=>Math.floor((z+4)/.1)*80+Math.floor((x+4)/.1);const i=pixel(1,1);mask.bits[i>>3]|=1<<(i&7);
 const masks={masks:[mask],blocked:(x,z)=>{if(x< -4||x>=4||z< -4||z>=4)return false;const i=pixel(x,z);return !!((mask.bits[i>>3]>>(i&7))&1);}};
 const world=new CollisionWorld(city,{loadedRects:()=>[{minX:-4,maxX:4,minZ:-4,maxZ:4}]},masks,{heightAt:()=>0});world.refresh();world.loadDetailed([{id:'wall',bounds:[-2,-2,0,-1.95,2,1]}]);return world;
}
test('empty-space proof never bypasses rotated buildings, detailed walls or occupied mask pixels',()=>{
 const world=fixture();let empty=0;
 for(let x=-3;x<3;x+=.047)for(let z=-3;z<3;z+=.053){const quick=world.emptyCell(x,z);if(quick){empty++;assert.equal(world.query(x,z,.08),false);}assert.equal(world.blocked(x,z,.08),world.query(x,z,.08));}
 assert.ok(empty>5000);
});
test('loading a new solid invalidates a previously empty cell',()=>{
 const world=fixture();assert.equal(world.emptyCell(3,3),true);world.loadDetailed([{id:'new wall',bounds:[2.9,2.9,0,3.1,3.1,1]}]);assert.equal(world.emptyCell(3,3),false);assert.equal(world.blocked(3,3,.08),true);
});
import {readFileSync} from 'node:fs';
import {triangleHeight} from '../src/modules/collision-world.js';
test('fine walking index preserves exact heights on exported floors and stairs',()=>{
 const floors=JSON.parse(readFileSync(new URL('../public/data/walk-surfaces.json',import.meta.url))).triangles;
 const walks=JSON.parse(readFileSync(new URL('../public/data/heritage-walk-surfaces.json',import.meta.url))).surfaces;
 const world=new CollisionWorld({}, {}, {},{heightAt:()=>0});world.loadSurfaces(floors);world.loadWalkSurfaces(walks);
 const stairTriangles=walks.flatMap(r=>r.triangles);
 for(const t of [...floors,...stairTriangles].filter((_,i)=>i%31===0)){
  const x=(t[0]+t[3]+t[6])/3,z=(t[1]+t[4]+t[7])/3;let floor=0,walk=null;
  for(const tri of floors){const y=triangleHeight(x,z,tri);if(y!==null)floor=Math.max(floor,y);}
  for(const tri of stairTriangles){const y=triangleHeight(x,z,tri);if(y!==null&&(walk===null||y>walk))walk=y;}
  assert.ok(Math.abs(world.surfaceHeight(x,z)-Math.max(floor,walk??-Infinity))<1e-8);
 }
});
