import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {resolveWalk} from '../src/modules/walking-motion.js';import {CollisionWorld} from '../src/modules/collision-world.js';
const flat={surfaceHeight:()=>0,clearSegment:()=>true};
test('walking climbs small modeled steps and retains eye height',()=>{const world={...flat,surfaceHeight:x=>x>.10?.03:0};const result=resolveWalk(world,{x:0,y:.15,z:0},{x:.2,y:.15,z:0});assert.ok(Math.abs(result.y-.18)<1e-8);assert.ok(result.x>.19);});
test('walking cannot teleport onto a high bridge or drop off a cliff',()=>{
 for(const height of [.5,-.5]){const world={...flat,surfaceHeight:x=>x>.1?height:0};const result=resolveWalk(world,{x:0,y:.15,z:0},{x:.2,y:.15,z:0});assert.ok(result.x<=.1);assert.equal(result.y,.15);assert.equal(result.blocked,true);}
});
test('walking slides beside a wall while preserving swept clearance',()=>{const world={...flat,clearSegment:(a,b)=>a.x<.1&&b.x<.1};const r=resolveWalk(world,{x:0,y:.15,z:0},{x:.2,y:.15,z:.2});assert.ok(r.x<.1);assert.ok(r.z>.19);});
test('source tread faces override only the walking mask; traffic and unrelated solids remain blocked',()=>{
 const w=new CollisionWorld({}, {}, {blocked:()=>true},{heightAt:()=>0});w.loadedRects=[{minX:-2,minZ:-2,maxX:2,maxZ:2}];w.loadWalkSurfaces([{source:'stairs',triangles:[[0,0,0,1,0,0,0,1,0]]}]);
 assert.equal(w.blocked(.2,.2,.15),true);assert.equal(w.walkBlocked(.2,.2,.15,0),false);assert.equal(w.walkBlocked(1.2,.2,.15,0),true);
 w.loadDetailed([{id:'temple-wall',bounds:[.1,.1,0,.3,.3,2]}]);assert.equal(w.walkBlocked(.2,.2,.15,0),true);
});
test('modeled riverside treads can be lower than coarse terrain without snapping onto an overhead surface',()=>{const w=new CollisionWorld({}, {}, {},{heightAt:()=>0});w.loadWalkSurfaces([{source:'ghat',triangles:[[0,0,-.1,1,0,-.1,0,1,-.1],[0,0,.5,1,0,.5,0,1,.5]]}]);assert.equal(w.walkHeight(.2,.2,-.05),-.1);assert.equal(w.walkHeight(.2,.2,.6),.5);});
test('walking destination candidates reject a source surface covered by a solid building',()=>{const w=new CollisionWorld({}, {},{blocked:()=>false},{heightAt:()=>0});w.loadWalkSurfaces([{source:'stairs',triangles:[[0,0,0,1,0,0,0,1,0]]}]);assert.ok(w.findWalkStart('stairs',[.3,.3]));w.loadDetailed([{id:'house',bounds:[0,0,0,1,1,3]}]);assert.equal(w.findWalkStart('stairs',[.3,.3]),null);});
test('heritage walking dataset retains exact finite source triangle records for stairs and bridges',async()=>{const data=JSON.parse(await fs.readFile(new URL('../public/data/heritage-walk-surfaces.json',import.meta.url),'utf8'));assert.equal(data.surfaces.length,5);assert.ok(data.surfaces.some(s=>s.source==='PSP_Bridges'));for(const source of data.surfaces)for(const t of source.triangles){assert.equal(t.length,9);assert.ok(t.every(Number.isFinite));assert.ok(Math.max(t[2],t[5],t[8])-Math.min(t[2],t[5],t[8])<.001);}});
