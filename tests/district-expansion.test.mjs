import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {T,loadLandmark} from './helpers/landmark-geometry.mjs';
import {mappedFootprint,insideFootprint,footprintBounds,ringArea,roadWidth,motorRoad} from '../src/modules/district-layout.js';
import {createCivicArchitecture,stripLegacyPalace,legacyPalacePoint} from '../src/modules/civic-architecture.js';
import {newStreetRoads,uncoveredStreetSegments,installDistrictTraffic,createDistrictStreets} from '../src/modules/district-streets.js';
import {CollisionWorld} from '../src/modules/collision-world.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/district-details.json',import.meta.url)));
const terrain={heightAt:()=>0};
test('Singha Durbar preserves the mapped courtyard and canonical outer/inner winding',()=>{
 const f=mappedFootprint(data.singha),b=footprintBounds(f),hole=f.holes[0],x=hole.reduce((s,p)=>s+p.x/hole.length,0),z=hole.reduce((s,p)=>s+p.z/hole.length,0);
 assert.equal(data.singha.osmId,'1574200');assert.equal(f.holes.length,1);assert.ok(ringArea(f.outer)>0&&ringArea(hole)<0);assert.equal(insideFootprint(x,z,f),false);assert.ok(b.maxX-b.minX>8);
 const collision=new CollisionWorld({H:null},{loadedRects:()=>[]},{blocked:()=>false},terrain);
 collision.loadDetailed([{id:'palace',bounds:[b.minX,b.minZ,0,b.maxX,b.maxZ,1.5],footprint:f}]);assert.equal(collision.query(x,z,.2),false);
 const edge=f.outer[0],near={x:edge.x+(x-edge.x)*.025,z:edge.z+(z-edge.z)*.025};assert.equal(insideFootprint(near.x,near.z,f),true);assert.equal(collision.query(near.x,near.z,.2),true);
});
test('civic geometry is finite, instanced, and has upward-facing roof triangles',()=>{
 const group=createCivicArchitecture(T,data,terrain);let instances=0,upward=0,vertices=0;
 group.traverse(mesh=>{if(!mesh.isMesh)return;if(mesh.isInstancedMesh){instances+=mesh.count;assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));}const p=mesh.geometry.attributes.position;vertices+=p.count;assert.ok([...p.array].every(Number.isFinite));if(!mesh.isInstancedMesh&&mesh.material.color.getHex()===0x595b58){const n=mesh.geometry.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)>.3)upward++;}});
 assert.ok(instances>1000);assert.ok(vertices<100000);assert.ok(upward>20,'roof front faces must be visible from above');assert.equal(group.userData.colliders.filter(c=>c.id.startsWith('SinghaDurbar_')||c.id.startsWith('Narayanhiti_')).length,4);assert.ok(group.userData.colliders.some(c=>c.id.startsWith('CivicBoundary_')));
 assert.ok(group.userData.sites.narayanhiti.x<105,'main palace must be west of the obsolete eastern model');
});
test('only four generic building proxies are replaced; existing unrelated houses remain',()=>{
 assert.deepEqual(data.replacedBuildings.map(b=>b.index).sort((a,b)=>a-b),[147858,169677,172145,187745]);
 for(const b of data.replacedBuildings)assert.ok(data.replacementFootprints.some(f=>insideFootprint(b.x,b.z,f)));
 assert.ok(data.replacementFootprints.every(f=>f.maxX-f.minX<15&&f.maxZ-f.minZ<20));
});
test('new traffic respects source access, pedestrian ways, width and reverse one-way direction',()=>{
 const blocked=['no','private','official','permit'].map(access=>({tags:{highway:'service',access}}));for(const road of blocked)assert.equal(motorRoad(road),false);
 assert.equal(motorRoad({tags:{highway:'footway'}}),false);assert.equal(motorRoad({tags:{highway:'primary',bridge:'yes'}}),false);
 const roads=newStreetRoads({roads:[{osmId:'r',points:[[27.7,85.31],[27.701,85.31]],tags:{highway:'residential',width:'3.5',oneway:'-1'}}]});assert.equal(roads[0].w,1);assert.equal(roads[0].widthMetres,3.5);assert.equal(roads[0].oneway,true);assert.ok(roads[0].pts[0][1]>roads[0].pts[1][1]);
 assert.equal(roadWidth({highway:'primary',width:'bad'}),12);assert.ok(newStreetRoads(data).every(r=>r.access!=='private'&&r.highway!=='footway'));
});
test('streamed palace replacement removes only triangles inside declared replacement volumes',async()=>{
 const root=await loadLandmark('thamel');root.traverse(node=>{if(node.isMesh)node.name=node.parent.name;});let before=0;root.traverse(m=>{if(m.isMesh)before+=m.geometry.index.count;});const removed=stripLegacyPalace(T,root,data.replacedBuildings);let after=0;root.traverse(m=>{if(m.isMesh)after+=m.geometry.index.count;});assert.ok(removed>1000);assert.equal(before-after,removed*3);assert.equal(stripLegacyPalace(T,root,data.replacedBuildings),0);assert.equal(legacyPalacePoint(0,1,0),false);
});

test('traffic deduplication preserves crossing roads and avoids duplicates on later zone loads',()=>{
 const segments=[{a:{x:0,z:0},b:{x:2,z:0}}];assert.equal(uncoveredStreetSegments([{pts:[[0,0],[2,0]]}],segments).length,0);assert.equal(uncoveredStreetSegments([{pts:[[1,1],[1,-1]]}],segments).length,1);
 const traffic={lanes:[{p:[new T.Vector3(0,0,0),new T.Vector3(2,0,0)]}],connect(){},rebuild(){},addStreets(data){for(const r of data.roads)this.lanes.push({p:r.pts.map(p=>new T.Vector3(p[0],0,-p[1]))});return data.roads.length;}};
 const raw={roads:[],walks:[{points:[[27.70426,85.30629175],[27.70446,85.30629175]],tags:{highway:'footway'}}]};installDistrictTraffic(T,raw,{traffic});const count=traffic.lanes.length;traffic.addStreets({roads:[{pts:[[0,0],[2,0]]}]});assert.equal(traffic.lanes.length,count);
});
test('obsolete palace colliders and walking mask cannot survive replacement or a late fetch',()=>{
 const collision=new CollisionWorld({H:null},{loadedRects:()=>[]},{blocked:()=>true},terrain);collision.loadedRects=[{minX:100,maxX:127,minZ:-118,maxZ:-93}];
 const old={id:'Narayanhiti_Palace',bounds:[106.5,-108,0,120.7,-103.4,2]},fresh={id:'Narayanhiti_Main',bounds:[95,-102,0,99,-99,1]};
 collision.loadDetailed([old,fresh]);assert.equal(collision.query(113,-105,.2),true);collision.clearLegacyPalace();assert.equal(collision.query(113,-105,.2),false);assert.equal(collision.query(97,-100,.2),true);collision.loadDetailed([old]);assert.equal(collision.query(113,-105,.2),false);assert.equal(collision.query(105,-105,.2),true,'unrelated original walk mask remains in force');
});

test('mapped zebra stripes span across the road rather than overlapping along it',()=>{
 const raw={roads:[{points:[[27.70426,85.30617],[27.70426,85.30717]],tags:{highway:'primary',width:'12'}}],walks:[],busStops:[],crossings:[{point:[27.70426,85.30667]}]};
 const group=createDistrictStreets(T,raw,{terrain,collision:{blocked:()=>false,surfaceHeight:()=>0}}),stripes=group.children.find(m=>m.isInstancedMesh&&m.material.color.getHex()===0xd9d8cc);assert.equal(stripes.count,7);const matrix=new T.Matrix4();stripes.getMatrixAt(0,matrix);const widthDirection=new T.Vector3(1,0,0).transformDirection(matrix);assert.ok(Math.abs(widthDirection.x)<1e-6);assert.ok(Math.abs(widthDirection.z)>.99);
});
