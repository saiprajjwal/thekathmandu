import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const source=(await readFile(new URL('../src/modules/basantapur-geometry.js',import.meta.url),'utf8')).replace("import {a as Vector3} from './assets/three-BRjHDDbF.js';",'');
const {correctedMajuPinnacle,MAJU_PINNACLE}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('finial refinement retains its roof contact and does not reshape adjacent temples',()=>{
 const p=MAJU_PINNACLE;assert.deepEqual(correctedMajuPinnacle(p.x,p.base,p.z),[p.x,p.base,p.z]);
 const tip=correctedMajuPinnacle(p.x,2.8717,p.z);assert.ok(Math.abs(tip[1]-(p.base+.4397*.55))<1e-6);
 for(const point of [[5,2.6,-2],[.027,1,-1.935],[.027,3.5,-1.935],[.5,2.6,-1.935]])assert.equal(correctedMajuPinnacle(...point),null);
});
