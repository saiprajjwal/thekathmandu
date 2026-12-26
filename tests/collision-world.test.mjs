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

test('flat paving exported under buildings counts as ground; buildings do not', async () => {
  const { groundTriangles } = await import('../src/modules/collision-world.js');
  class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } fromBufferAttribute(a, i) { this.x = a.a[i * 3]; this.y = a.a[i * 3 + 1]; this.z = a.a[i * 3 + 2]; return this; } applyMatrix4() { return this; } }
  const tri = (y0, y1) => ({ attributes: { position: { a: [0, y0, 0, 0, y0, 1, 1, y1, 0], count: 3 } }, index: null, boundingBox: { min: { y: Math.min(y0, y1) }, max: { y: Math.max(y0, y1) } } });
  const mesh = (name, mat, geo) => ({ isMesh: true, name, material: { name: mat }, geometry: geo, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, parent: null });
  const plaza = mesh('buildings_r2c1_5', 'W_Knit_LaneBrick', tri(.044, .044)), wall = mesh('buildings_r2c1_6', 'W_Knit_Plaster', tri(.044, .044)), tall = mesh('buildings_r2c1_7', 'W_Knit_LaneBrick', tri(0, .5));
  const root = { updateMatrixWorld() {}, traverse(fn) { [plaza, wall, tall].forEach(fn); } };
  for (const m of [plaza, wall, tall]) m.parent = root;
  const out = groundTriangles(root, V);
  assert.equal(out.length, 1);
  assert.equal(out[0][2], .044);
});
