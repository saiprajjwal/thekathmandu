import fs from 'node:fs/promises';import vm from 'node:vm';
export const vendor=new URL('../../public/assets/three-BRjHDDbF.js',import.meta.url).href;
export const {b8:T}=await import(vendor);
export async function detailModule(){let code=await fs.readFile(new URL('../../src/modules/guardian-detail.js',import.meta.url),'utf8');code=code.replaceAll('./assets/three-BRjHDDbF.js',vendor).replaceAll('./guardian-placements.js',new URL('../../src/modules/guardian-placements.js',import.meta.url).href);return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));}
export async function loadLandmark(name){
 const code=await fs.readFile(new URL('../../src/application.js',import.meta.url),'utf8'),start=code.indexOf('var Tl = function () {'),end=code.indexOf('\n}();',start)+5,decoder=vm.runInNewContext(code.slice(start,end)+';Tl',{WebAssembly,Uint8Array});await decoder.ready;
 const raw=await fs.readFile(new URL('../../public/assets/valley/'+name+'.glb',import.meta.url)),length=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+length)),bin=raw.subarray(28+length),buffers=new Map();
 const read=index=>{const acc=doc.accessors[index],view=doc.bufferViews[acc.bufferView],ext=view.extensions?.EXT_meshopt_compression;let bytes=buffers.get(acc.bufferView);
  if(!bytes){if(ext){bytes=new Uint8Array(ext.count*ext.byteStride);decoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,bin.subarray(ext.byteOffset||0,(ext.byteOffset||0)+ext.byteLength),ext.mode,ext.filter);}else bytes=bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);buffers.set(acc.bufferView,bytes);}
  const types={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]},[width,getter,max]=types[acc.componentType],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[acc.type],stride=view.byteStride||width*size,dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),values=[];
  for(let i=0;i<acc.count;i++)for(let k=0;k<size;k++){let value=dv[getter]((acc.byteOffset||0)+i*stride+k*width,true);if(acc.normalized)value=Math.max(-1,value/max);values.push(value);}return {values,size};
 };
 const nodes=doc.nodes.map(node=>{const group=new T.Group();group.name=node.name||'';if(node.translation)group.position.fromArray(node.translation);if(node.rotation)group.quaternion.fromArray(node.rotation);if(node.scale)group.scale.fromArray(node.scale);
  if(node.mesh!==undefined)for(const primitive of doc.meshes[node.mesh].primitives){const p=read(primitive.attributes.POSITION),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.values,p.size));if(primitive.indices!==undefined)g.setIndex(read(primitive.indices).values);else g.setIndex(Array.from({length:p.values.length/3},(_,i)=>i));g.computeVertexNormals();group.add(new T.Mesh(g,new T.MeshStandardMaterial({name:doc.materials[primitive.material]?.name||''})));}return group;});
 doc.nodes.forEach((node,i)=>node.children?.forEach(child=>nodes[i].add(nodes[child])));const root=new T.Group();for(const i of doc.scenes[doc.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);return root;
}
