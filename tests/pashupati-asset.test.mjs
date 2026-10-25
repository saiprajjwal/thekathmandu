import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const review=JSON.parse(await readFile(new URL('../references/pashupati-height-review.json',import.meta.url)));
const asset=await readFile(new URL('../public/assets/valley/hero-pashupatinath.glb',import.meta.url));
test('Pashupati review asset contains only the intended scene and matches its source report',()=>{
 assert.equal(createHash('sha256').update(asset).digest('hex'),review.glbSha256);
 const doc=JSON.parse(asset.subarray(20,20+asset.readUInt32LE(12)));assert.equal(doc.scenes.length,1);assert.ok(doc.nodes.every(n=>n.name.startsWith('Pashupati_ReferenceHeight_')));assert.ok(doc.nodes.some(n=>n.extras?.source_id==='pashupati-reference-height-20261025'));
 const main=Object.entries(review.mainAfter).filter(([name])=>name.startsWith('PSP_Main_')).map(([,bounds])=>bounds);
 const height=(Math.max(...main.map(b=>b[1][2]))-Math.min(...main.map(b=>b[0][2])))*12;assert.ok(Math.abs(height-24.24)<.05);
 assert.equal(review.surveyed,false);
});
test('temple, doors and ornaments share the same ground-anchored correction',()=>{
 const anchor=review.rules.pashupati_height.anchorBlender;
 for(const [name,before]of Object.entries(review.mainBefore))for(let corner=0;corner<2;corner++)for(let axis=0;axis<3;axis++){
  const expected=anchor[axis]+(before[corner][axis]-anchor[axis])*(review.rules.pashupati_height.transformScale?.[axis]??1/(axis===2?1.5:1.35));assert.ok(Math.abs(review.mainAfter[name][corner][axis]-expected)<.0001,name);
 }
});
test('browser meshopt decoder preserves sub-centimetre bounds on the promoted asset',()=>{
 const script=fileURLToPath(new URL('../scripts/review-meshopt.mjs',import.meta.url)),model=fileURLToPath(new URL('../public/assets/valley/hero-pashupatinath.glb',import.meta.url));
 const check=JSON.parse(execFileSync(process.execPath,[script,model],{encoding:'utf8'}));assert.ok(check.positions>100000);assert.deepEqual(check.errors,[]);assert.ok(check.maxPositionError<.0001,JSON.stringify(check));
});
test('collision envelopes and stair surfaces match the reviewed Pashupati geometry',async()=>{
 const colliders=JSON.parse(await readFile(new URL('../public/data/detailed-colliders.json',import.meta.url))),walk=JSON.parse(await readFile(new URL('../public/data/walk-surfaces.json',import.meta.url)));let matched=0;
 for(const record of colliders.colliders)if(review.mainAfter[record.id]){
  const [lo,hi]=review.mainAfter[record.id],expected=[lo[0],-hi[1],lo[2],hi[0],-lo[1],hi[2]];for(let i=0;i<6;i++)assert.ok(Math.abs(expected[i]-record.bounds[i])<.0001);matched++;
 }
 assert.ok(matched>=20);
 const faces=Object.values(review.stepTopFacesAfter).flat();let triangles=0;
 for(const t of walk.triangles){const points=[0,3,6].map(i=>[t[i],-t[i+1],t[i+2]]);if(faces.some(face=>points.every(p=>face.some(c=>Math.hypot(...p.map((x,i)=>x-c[i]))<.0002))))triangles++;}
 assert.equal(triangles,6);
});
