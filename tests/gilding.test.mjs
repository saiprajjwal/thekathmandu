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
import {finishRiverWater,RIVER_PATTERN} from '../src/modules/river-water.js';
test('river water gets the Bagmati finish and keeps the existing shader hook',()=>{
  let called=0;const m={name:'W_Knit_RiverWater',color:color(),emissive:{setRGB(){}},roughness:.07,metalness:0,userData:{},onBeforeCompile(){called++;}};
  finishRiverWater({traverse(f){f({isMesh:true,material:m});}});
  assert.ok(RIVER_PATTERN.test('Knit_RiverWater')&&!RIVER_PATTERN.test('W_Knit_RiverBank'));
  assert.equal(m.roughness,.16);assert.equal(m.userData.river,'20261026');
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <normal_fragment_maps>\n#include <color_fragment>'};
  m.onBeforeCompile(shader);assert.equal(called,1);assert.ok(shader.uniforms.uRiverTime);assert.match(shader.fragmentShader,/vRiverW/);
});
