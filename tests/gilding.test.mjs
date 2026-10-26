import test from 'node:test';import assert from 'node:assert/strict';
import {finishGilding} from '../src/modules/site-materials.js';
const color=()=>({hex:null,set(v){this.hex=v;}});
const mat=name=>({name,color:color(),emissive:color(),metalness:1,roughness:.3,userData:{}});
test('gilt, gilt copper and brass become warm, part-metallic gold; other materials are untouched',()=>{
  const mats=[mat('PBR_Gilt'),mat('PBR_GildedRoof'),mat('PSP_GildedCopper_Heritage'),mat('PBR_Brass'),mat('Nandi_Brass'),mat('PBR_TempleTile')];
  const root={traverse(f){for(const m of mats)f({isMesh:true,material:m});}};
  finishGilding(root);
  for(const m of mats.slice(0,4)){assert.ok(m.metalness<=.6);assert.match(m.color.hex,/^#[bd]/);assert.equal(m.userData.gilding,'20261026');}
  for(const m of mats.slice(4)){assert.equal(m.metalness,1);assert.equal(m.color.hex,null);}
});
