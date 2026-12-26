import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const code=(await readFile(new URL('../src/modules/basantapur-cleanup.js',import.meta.url),'utf8')).replace("import {af as Material} from './assets/three-BRjHDDbF.js';",`class Material {constructor(options){Object.assign(this,options);}}`).replace("'./paving-shader.js'",JSON.stringify(new URL('../src/modules/paving-shader.js',import.meta.url).href));
const {cleanHeritageGround}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('the actual exported plaza receives world-scale paving while roof tiles stay intact',()=>{
 const roof={name:'PBR_TempleTile'},mesh={isMesh:true,material:[{name:'PBR_Paving'},roof]},root={traverse:fn=>fn(mesh)};
 cleanHeritageGround(root,'kathmandu-core');assert.equal(mesh.material[0].name,'Basantapur_CutStonePaving');assert.equal(mesh.material[1],roof);
 const shader={vertexShader:'#include <project_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};mesh.material[0].onBeforeCompile(shader);assert.ok(shader.vertexShader.includes('modelMatrix'));assert.ok(shader.fragmentShader.includes('fwidth(p)'));assert.ok(shader.fragmentShader.includes('diffuseColor.rgb'));
});
test('the Basantapur paving correction does not repaint other districts',()=>{const original={name:'PBR_Paving'},mesh={isMesh:true,material:original};cleanHeritageGround({traverse:fn=>fn(mesh)},'pashupatinath');assert.equal(mesh.material,original);});
