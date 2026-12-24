import test from 'node:test';import assert from 'node:assert/strict';
import {groundTriangles,CollisionWorld} from '../src/modules/collision-world.js';
const {b8:T}=await import('../public/assets/three-BRjHDDbF.js');
test('a district ground mesh becomes walkable surface while loaded, walls excluded',()=>{
 const root=new T.Group(),ground=new T.Group();ground.name='ground_r0c0';root.add(ground);
 const floor=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2).translate(0,.036,0));ground.add(floor);
 const wall=new T.Mesh(new T.PlaneGeometry(2,1).translate(0,.5,0));ground.add(wall);
 const other=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2).translate(0,.5,0));root.add(other);
 const tris=groundTriangles(root,T.Vector3);assert.equal(tris.length,2,'only the upward floor triangles');
 const world=Object.create(CollisionWorld.prototype);world.surfaceGrid=new Map();world.terrain={heightAt:()=>-.012};world.walkSurfaceAt=()=>null;world.revision=0;
 assert.ok(Math.abs(world.surfaceHeight(.2,.3)+.012)<1e-9);
 world.addSurfaceSet('zone:core',tris);assert.ok(Math.abs(world.surfaceHeight(.2,.3)-.036)<1e-6);
 world.removeSurfaceSet('zone:core');assert.ok(Math.abs(world.surfaceHeight(.2,.3)+.012)<1e-9);assert.equal(world.surfaceGrid.size,0);
});
