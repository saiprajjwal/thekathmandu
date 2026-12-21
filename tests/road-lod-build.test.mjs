import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {buildRoadLod,heightSampler} from '../src/modules/road-lod-build.js';
const {b8:T}=await import('../public/assets/three-BRjHDDbF.js');
const meta=JSON.parse(await readFile(new URL('../public/assets/valley/road-lod.json',import.meta.url))),raw=await readFile(new URL('../public/assets/valley/road-lod.bin',import.meta.url));
const data=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2);
test('worker-built road layer matches three.js normals and covers every class',()=>{
 const W=64,grid=new Float32Array(W*W).map((_,i)=>Math.sin(i*.37)*2),terrain={grid,W,H:W,minX:-400,minZ:-400,sx:800/(W-1),sz:800/(W-1)};
 const out=buildRoadLod({data,scale:meta.scale,maxClass:3,widths:[.9,.7,.5,.3]},heightSampler(terrain));
 assert.equal(out.length,4);let tris=0;
 for(const c of out){if(!c)continue;assert.equal(c.pos.length,c.nor.length);assert.equal(c.pos.length%9,0);tris+=c.pos.length/9;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.pos,3));g.computeVertexNormals();const ref=g.attributes.normal.array;
  let max=0;for(let i=0;i<ref.length;i++)max=Math.max(max,Math.abs(ref[i]-c.nor[i]));assert.ok(max<1e-5,'normal error '+max);}
 assert.ok(tris>500000,String(tris));
 const low=buildRoadLod({data,scale:meta.scale,maxClass:2,widths:[.9,.7,.5,.3]},()=>0);assert.equal(low[3],null);
});
