import test from 'node:test';import assert from 'node:assert/strict';
import {T,detailModule,loadLandmark} from './helpers/landmark-geometry.mjs';
import {guardianPlacements,roundedPlacements} from '../src/modules/guardian-placements.js';
const detail=await detailModule();
test('all guardian refinements stay inside their existing footprint and above their plinth',()=>{const g=detail.guardianGeometry(),point=new T.Vector3();assert.equal(guardianPlacements.length,22);for(const record of guardianPlacements){const matrix=detail.fitSculpture(g,record),p=g.attributes.position;for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(matrix);assert.ok(detail.insideBounds(point,record.bounds,.00001),record.id);}}});
test('guardian and closed-prong vajra surfaces have finite unit normals',()=>{for(const geometry of [detail.guardianGeometry(),detail.vajraGeometry()]){const n=geometry.attributes.normal,p=geometry.attributes.position;assert.ok(p.count>5000);for(let i=0;i<p.count;i++){assert.ok([p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite));assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.0001);}}});
for(const site of ['pashupatinath','swayambhu'])test('actual compressed '+site+' geometry accepts selective sculptures and shrine caps',async()=>{
 const root=await loadLandmark('hero-'+site),expected=guardianPlacements.filter(r=>r.site===site).length;
 const count=()=>{let n=0;root.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)n+=m.geometry.index?.count||0;});return n;};const before=count();
 assert.equal(detail.refineGuardians(root,site),expected);assert.equal((before-count())/3,site==='pashupatinath'?320:1040);const afterGuardians=count();assert.equal(detail.refineGuardians(root,site),undefined);
 const rounded=detail.refineShrineCaps(root,site);assert.equal(rounded,roundedPlacements.filter(r=>r.site===site).length);assert.equal((afterGuardians-count())/3,rounded*20);
 if(site==='swayambhu')assert.ok(detail.refineVajra(root,site)>100);
 let faces=0;root.traverse(mesh=>{if(mesh.isMesh&&!mesh.isInstancedMesh)faces+=mesh.geometry.index?.count/3||mesh.geometry.attributes.position.count/3;});assert.ok(faces>10000);
});
test('sculpture masks preserve an adjacent pedestal top and unrelated geometry',()=>{const r=guardianPlacements.find(r=>r.site==='pashupatinath'),root=new T.Group(),g=new T.BufferGeometry(),b=r.masks[0],y=r.bounds[1],x=(b[0]+b[3])/2,z=(b[2]+b[5])/2;
 g.setAttribute('position',new T.Float32BufferAttribute([x,y+.02,z,x+.001,y+.03,z,x,y+.03,z+.001,x-.2,y,z-.2,x+.2,y,z-.2,x,y,z+.2],3));g.setIndex([0,1,2,3,4,5]);const mesh=new T.Mesh(g,new T.MeshStandardMaterial({name:'PBR_Stone'}));root.add(mesh);assert.equal(detail.refineGuardians(root,'pashupatinath'),1);assert.equal(mesh.geometry.index.count,3);
});
