import test from 'node:test';import assert from 'node:assert/strict';
import {insideRotatedBuilding,triangleHeight,CollisionWorld,circleTouchesBox} from '../src/modules/collision-world.js';
import {vehicleSize,footprintClear,sweptClear,endpointClose,roadOverlapsRect,boxesOverlap,installTrafficSafety} from '../src/modules/advanced-traffic.js';
const car=vehicleSize('Veh_car');
test('center and rotated footprint respect vertical clearance',()=>{const b={x:0,z:0,width:2,depth:1,angle:Math.PI/2,height:2,base:0};assert.equal(insideRotatedBuilding(0,.8,1,b),true);assert.equal(insideRotatedBuilding(.8,0,1,b),false);assert.equal(insideRotatedBuilding(0,0,3,b),false);});
test('thin wall cannot be crossed between frames',()=>{const mask={blocked:(x,z)=>x>.48&&x<.53&&Math.abs(z)<1};assert.equal(sweptClear(mask,{x:0,z:0},{x:1,z:0},car),false);});
test('footprint interior sampling catches a wall between center and nose',()=>{assert.equal(footprintClear({blocked:x=>x>.08&&x<.13},0,0,1,0,car),false);});
test('traffic waits for obstacle coverage',()=>{assert.equal(footprintClear({masks:[],blocked:()=>false},0,0,1,0,car),false);});
test('nearby unrelated road endpoints stay disconnected',()=>{assert.equal(endpointClose({x:0,z:0},{x:.5,z:0}),false);});
test('road crossing a zone is excluded even with endpoints outside it',()=>{assert.equal(roadOverlapsRect([[-1,.5],[2,.5]],{minX:0,maxX:1,minZ:0,maxZ:1}),true);});
test('oriented body overlap supports following clearance',()=>{assert.equal(boxesOverlap({x:0,z:0,yaw:0,size:car},{x:.1,z:0,yaw:0,size:car}),true);assert.equal(boxesOverlap({x:0,z:0,yaw:0,size:car},{x:1,z:0,yaw:0,size:car}),false);});
test('graph does not join road layers',()=>{class T{rebuild(){}}installTrafficSafety(T,class{});const t=new T(),a={p:[{x:0,y:0,z:0},{x:1,y:0,z:0}],w:3,layer:0,next:[[],[]]},b={p:[{x:1,y:0,z:0},{x:2,y:0,z:0}],w:3,layer:1,next:[[],[]]};t.lanes=[a,b];t.connect();assert.equal(a.next[0].length,0);});

test('walk surface interpolates slopes and rejects points outside triangles',()=>{const t=[0,0,1,2,0,3,0,2,1];assert.equal(triangleHeight(.5,.5,t),1.5);assert.equal(triangleHeight(2,2,t),null);assert.equal(triangleHeight(0,0,[0,0,0,1,1,0,2,2,0]),null);});
test('walking chooses a platform above terrain while traffic respects its height ceiling',()=>{const world=new CollisionWorld({}, {}, {}, {heightAt:()=>0});world.loadSurfaces([[0,0,.5,2,0,.5,0,2,.5],[0,0,2,2,0,2,0,2,2]]);assert.equal(world.surfaceHeight(.2,.2),2);assert.equal(world.surfaceHeight(.2,.2,1),.5);assert.equal(world.surfaceHeight(3,3),0);});

test('source landmark bounds protect ground-level spawns even before zone events',()=>{const world=new CollisionWorld({}, {loadedRects:()=>[]}, {blocked:()=>false}, {heightAt:()=>0});world.loadDetailed([{id:'palace',bounds:[-.4,-.4,0,.4,.4,2]}]);assert.equal(world.blocked(0,0,.15),true);const p=world.nearestOpen(0,0,1);assert.ok(p);assert.ok(Math.hypot(...p)>.4);});

test('flight corridor clears roofs along a whole circuit rather than jumping at each wall',()=>{const world=new CollisionWorld({}, {}, {}, {heightAt:()=>0});world.loadDetailed([{id:'roof',bounds:[.8,-.3,0,1.3,.3,3]}]);assert.ok(world.flightCeiling(0,0,1,1)>=3.25);});

test('a narrow roof between sampled flight angles is still included in clearance',()=>{const angle=Math.PI/64,x=Math.cos(angle),z=Math.sin(angle);assert.equal(circleTouchesBox(0,0,1,x-.002,z-.002,x+.002,z+.002),true);assert.equal(circleTouchesBox(0,0,2,-.2,-.2,.2,.2),false);});

test('visible generic houses remain solid inside streamed heritage districts',()=>{
 const city={H:new Float32Array([1,0,1,1,0,2,0,0]),meta:{chunks:[{cx:0,cz:0,offset:0,count:1}]}},world=new CollisionWorld(city,{loadedRects:()=>[{minX:-5,minZ:-5,maxX:5,maxZ:5}]},{blocked:()=>false},{heightAt:()=>0});
 world.refresh();assert.equal(world.blocked(1,0,.15),true);assert.equal(world.blocked(2,0,.15),false);assert.equal(world.clearSegment({x:0,y:.15,z:0},{x:2,y:.15,z:0}),false);assert.ok(world.clearanceHeight(1,0)>=2.25);assert.ok(world.flightCeiling(0,0,1,.5)>=2.25);
 // An explicitly cleared forecourt house has no collision or flight envelope.
 city.H[2]=0;city.H[3]=0;city.H[5]=0;world.cache.clear();assert.equal(world.blocked(1,0,.15),false);assert.equal(world.flightCeiling(0,0,1,.5),.5);
});
