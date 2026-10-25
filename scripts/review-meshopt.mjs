import vm from 'node:vm';import {readFile,writeFile} from 'node:fs/promises';
const code=await readFile(new URL('../src/application.js',import.meta.url),'utf8'),start=code.indexOf('var Tl = function () {'),end=code.indexOf('\n}();',start)+5;
if(start<0||end<start)throw new Error('Runtime meshopt decoder was not found');
const decoder=vm.runInNewContext(code.slice(start,end)+';Tl',{WebAssembly,Uint8Array});await decoder.ready;
const raw=await readFile(process.argv[2]),length=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+length)),bin=raw.subarray(28+length);const decoded=new Map();
for(const [i,view]of doc.bufferViews.entries()){
 const ext=view.extensions?.EXT_meshopt_compression;if(!ext)continue;
 const bytes=new Uint8Array(ext.count*ext.byteStride);decoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,bin.subarray(ext.byteOffset||0,(ext.byteOffset||0)+ext.byteLength),ext.mode,ext.filter);decoded.set(i,bytes);
}
const errors=[];let positions=0,maxPositionError=0,triangles=0;
for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
 const acc=doc.accessors[primitive.attributes.POSITION],view=doc.bufferViews[acc.bufferView],bytes=decoded.get(acc.bufferView);if(!bytes||acc.componentType!==5126)continue;
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],stride=view.byteStride||12;
 for(let i=0;i<acc.count;i++)for(let axis=0;axis<3;axis++){const x=dv.getFloat32((acc.byteOffset||0)+i*stride+axis*4,true);if(!Number.isFinite(x))errors.push('nonfinite');lo[axis]=Math.min(lo[axis],x);hi[axis]=Math.max(hi[axis],x);}
 for(let axis=0;axis<3;axis++)maxPositionError=Math.max(maxPositionError,Math.abs(lo[axis]-acc.min[axis]),Math.abs(hi[axis]-acc.max[axis]));positions+=acc.count;
 const indices=doc.accessors[primitive.indices],indexBytes=decoded.get(indices.bufferView);
 if(!indexBytes){errors.push('missing decoded index buffer');continue;}
 const ids=new DataView(indexBytes.buffer,indexBytes.byteOffset,indexBytes.byteLength),width=indices.componentType===5123?2:4;
 if(indices.count%3)errors.push('incomplete triangle');
 for(let i=0;i<indices.count;i++){const offset=(indices.byteOffset||0)+i*width,id=width===2?ids.getUint16(offset,true):ids.getUint32(offset,true);if(id>=acc.count){errors.push('index outside vertex buffer');break;}}
 triangles+=indices.count/3;
}

const result={positions,triangles,maxPositionError,errors:errors.slice(0,5)};console.log(JSON.stringify(result));if(process.argv[3])await writeFile(process.argv[3],JSON.stringify(result,null,2)+'\n');
