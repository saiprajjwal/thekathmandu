import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const vendor=new URL('../public/assets/three-BRjHDDbF.js',import.meta.url).href;
async function model(name){const code=(await fs.readFile(new URL('../src/modules/'+name,import.meta.url),'utf8')).replaceAll('./assets/three-BRjHDDbF.js',vendor);return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));}
test('refined Nandi remains finite and inside its existing world-space source footprint',async()=>{
 const {placeNandi}=await model('nandi-detail.js'),three=await import(vendor),{an:Group,B:Geometry,F:Attribute,M:Mesh,af:Material,a:Vector3}=three;
 const raw=await fs.readFile(new URL('../public/assets/valley/nandi-detail.glb',import.meta.url)),size=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+size)),bin=raw.subarray(28+size);
 const code=await fs.readFile(new URL('../src/application.js',import.meta.url),'utf8'),start=code.indexOf('var Tl = function () {'),end=code.indexOf('\n}();',start)+5,decoder=vm.runInNewContext(code.slice(start,end)+';Tl',{WebAssembly,Uint8Array});await decoder.ready;
 const detail=new Group();let count=0;
 for(const mesh of doc.meshes)for(const primitive of mesh.primitives){const acc=doc.accessors[primitive.attributes.POSITION],view=doc.bufferViews[acc.bufferView],ext=view.extensions.EXT_meshopt_compression,bytes=new Uint8Array(ext.count*ext.byteStride);decoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,bin.subarray(ext.byteOffset||0,(ext.byteOffset||0)+ext.byteLength),ext.mode,ext.filter);const dv=new DataView(bytes.buffer),array=[];
  for(let i=0;i<acc.count;i++)for(let axis=0;axis<3;axis++)array.push(dv.getFloat32((acc.byteOffset||0)+i*(view.byteStride||12)+axis*4,true));const geometry=new Geometry();geometry.setAttribute('position',new Attribute(array,3));detail.add(new Mesh(geometry,new Material()));count+=acc.count;
 }
 const root=placeNandi(detail);root.updateMatrixWorld(true);const v=new Vector3();let min=Infinity,max=-Infinity;
 detail.traverse(mesh=>{if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);assert.ok([v.x,v.y,v.z].every(Number.isFinite));assert.ok(v.x>=347.0082&&v.x<=347.7802);assert.ok(v.z>=-60.8405&&v.z<=-60.1157);min=Math.min(min,v.y);max=Math.max(max,v.y);}});
 assert.ok(min>=.21);assert.ok(max<=.568);assert.ok(count>10000);assert.equal(doc.materials[0].name,'Nandi_Brass');
});
test('Nandi replacement preserves its plinth and unrelated nearby geometry and is idempotent',async()=>{
 const {refineNandi}=await model('nandi-detail.js'),{B:Geometry,F:Attribute,M:Mesh,an:Group,af:Material}=await import(vendor);
 const root=new Group(),geometry=new Geometry();geometry.setAttribute('position',new Attribute([347.3,.35,-60.5,347.4,.35,-60.5,347.3,.40,-60.5,347.3,.22,-60.5,347.4,.22,-60.5,347.3,.22,-60.4,350,.35,-60.5,350.1,.35,-60.5,350,.40,-60.5],3));geometry.setIndex([0,1,2,3,4,5,6,7,8]);const mesh=new Mesh(geometry,new Material({name:'PBR_Gilt'}));root.add(mesh);assert.equal(refineNandi(root,new Group()),1);assert.equal(mesh.geometry.index.count,6);assert.equal(root.children.length,2);refineNandi(root,new Group());assert.equal(root.children.length,2);
});
test('macaque model includes separate eye parts and smooth finite surfaces for close views',async()=>{
 const {createMacaqueModel}=await model('macaque-model.js'),m=createMacaqueModel(5),p=m.geometry.attributes.position,n=m.geometry.attributes.normal,parts=m.geometry.attributes.aMacaquePart;
 assert.ok(p.count>10000);assert.equal(p.count,n.count);let eyes=0;
 for(let i=0;i<p.count;i++){assert.ok([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite));if(parts.getX(i)===7)eyes++;}
 assert.ok(eyes>0);assert.equal(m.geometry.attributes.aMacaquePhase.count,5);assert.equal(m.material.customProgramCacheKey(),'rhesus-macaque-v2');
});
