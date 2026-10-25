import {promises as fs} from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),review=path.resolve(process.argv[2]||'../pashupati-height-review');
const report=JSON.parse(await fs.readFile(path.join(review,'pashupati-height-review.json'))),bytes=await fs.readFile(path.join(review,'hero-pashupatinath.glb'));
if(createHash('sha256').update(bytes).digest('hex')!==report.glbSha256)throw new Error('Review asset hash mismatch');
const precision=JSON.parse(execFileSync(process.execPath,[path.join(root,'scripts/review-meshopt.mjs'),path.join(review,'hero-pashupatinath.glb')],{encoding:'utf8'}));
if(precision.errors.length||precision.maxPositionError>.0001||!precision.positions)throw new Error('Decoded position precision is insufficient');
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
if(doc.scenes.length!==1||doc.nodes.some(n=>!n.name?.startsWith('Pashupati_ReferenceHeight_')))throw new Error('Unexpected export scene contents');
const data=path.join(root,'public/data'),colliders=JSON.parse(await fs.readFile(path.join(data,'detailed-colliders.json'))),surfaces=JSON.parse(await fs.readFile(path.join(data,'walk-surfaces.json')));
let colliderCount=0,stepCount=0;
for(const item of colliders.colliders){const bounds=report.mainAfter[item.id];if(!bounds)continue;const [lo,hi]=bounds;item.bounds=[lo[0],-hi[1],lo[2],hi[0],-lo[1],hi[2]].map(x=>+x.toFixed(5));item.revision='pashupati-reference-height-20261025';colliderCount++;}
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const t of surfaces.triangles){
 const points=[0,3,6].map(k=>[t[k],-t[k+1],t[k+2]]);let matched=false;
 for(const [name,beforeFaces]of Object.entries(report.stepTopFacesBefore)){
  const afterFaces=report.stepTopFacesAfter[name];
  for(let face=0;face<beforeFaces.length;face++){
   const before=beforeFaces[face],after=afterFaces[face],indices=points.map(p=>before.findIndex(c=>distance(p,c)<.0002));
   if(indices.every(i=>i>=0)){
    for(let v=0;v<3;v++){const p=after[indices[v]];t[v*3]=+p[0].toFixed(5);t[v*3+1]=+(-p[1]).toFixed(5);t[v*3+2]=+p[2].toFixed(5);}matched=true;break;
   }
   if(points.every(p=>after.some(c=>distance(p,c)<.0002))){matched=true;break;}
  }
  if(matched)break;
 }
 if(matched)stepCount++;
}
if(stepCount!==6||colliderCount<20)throw new Error('Expected main-temple collision/surface records missing');
const zones=JSON.parse(await fs.readFile(path.join(data,'zones.json')));zones.heroes.find(h=>h.id==='pashupatinath').bytes=bytes.length;
Object.assign(report,{decodedPrecision:precision,collidersUpdated:colliderCount,walkTrianglesUpdated:stepCount});
await fs.writeFile(path.join(data,'detailed-colliders.json'),JSON.stringify(colliders)+'\n');
await fs.writeFile(path.join(data,'walk-surfaces.json'),JSON.stringify(surfaces)+'\n');
await fs.writeFile(path.join(data,'zones.json'),JSON.stringify(zones,null,2)+'\n');
await fs.writeFile(path.join(root,'references/pashupati-height-review.json'),JSON.stringify(report,null,2)+'\n');
await fs.writeFile(path.join(root,'public/assets/valley/hero-pashupatinath.glb'),bytes);
console.log(JSON.stringify({bytes:bytes.length,colliders:colliderCount,stepTriangles:stepCount,decodedPrecision:precision}));
