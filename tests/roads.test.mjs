import test from 'node:test';import assert from 'node:assert/strict';
import {segmentIntersection,buildRoadLanes} from '../src/modules/road-network.js';
class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}clone(){return new V(this.x,this.y,this.z);}lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;this.z+=(v.z-this.z)*t;return this;}distanceTo(v){return Math.hypot(v.x-this.x,v.y-this.y,v.z-this.z);}}
const ground={heightAt:()=>0};
test('crossing segments return intersection parameters',()=>{assert.deepEqual(segmentIntersection({x:-1,z:0},{x:1,z:0},{x:0,z:-1},{x:0,z:1}),{t:.5,u:.5});});
test('crossroads split into four legal lane edges',()=>{const lanes=buildRoadLanes([{pts:[[-1,0],[1,0]],w:3},{pts:[[0,-1],[0,1]],w:2}],ground,V);assert.equal(lanes.length,4);});
test('bridge layer does not connect with the road below',()=>{const lanes=buildRoadLanes([{pts:[[-1,0],[1,0]],w:3,layer:1,bridge:true},{pts:[[0,-1],[0,1]],w:2,layer:0}],ground,V);assert.equal(lanes.length,2);});
test('pedestrian and private streets do not receive traffic',()=>{const lanes=buildRoadLanes([{pts:[[0,0],[1,0]],w:3,highway:'pedestrian'},{pts:[[0,0],[1,0]],w:3,access:'private'}],ground,V);assert.equal(lanes.length,0);});
test('one-way and measured width metadata survive graph construction',()=>{const lanes=buildRoadLanes([{pts:[[0,0],[2,0]],w:3,oneway:true,widthMetres:6}],ground,V);assert.equal(lanes[0].oneway,true);assert.equal(lanes[0].widthMetres,6);});
