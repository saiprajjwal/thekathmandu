import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import vm from 'node:vm';
const source=await readFile(new URL('../src/application.js',import.meta.url),'utf8');
class V{set(x,y,z,w){Object.assign(this,{x,y,z,w});return this;}setFromAxisAngle(){return this;}}
const City=vm.runInNewContext(source.slice(source.indexOf('class lc {'),source.indexOf('\nconst rn =',source.indexOf('class lc {')))+'\nlc',{Vector3:V,Quaternion:V,Matrix4:class{compose(){return this;}},ct:V,Je:.3});
test('houses inside streamed districts receive near replacements when far boxes are hidden',()=>{
 const city=Object.create(City.prototype);Object.assign(city,{nearR:10,nearMax:20,H:new Float32Array([0,0,1,1,0,.6,0,0,2,0,1,1,0,.6,0,0]),meta:{chunks:[{cx:0,cz:0,offset:0,count:2}]},hideCount:{value:1},hide:{value:[{x:-1,y:-1,z:1,w:1}]},protos:new Map(),uNear:{value:new V()},shadows:false});
 city.proto=function(key){if(!this.protos.has(key))this.protos.set(key,{cap:20,mesh:{geometry:{attributes:{aInfo:{setXYZW(){}}}},setMatrixAt(){},instanceMatrix:{}}});return this.protos.get(key);};
 city.updateNear(0,0);assert.equal([...city.protos.values()].reduce((n,p)=>n+p.mesh.count,0),2);assert.equal(city.uNear.value.w,1);
});
test('changing visual detail preserves the complete city footprint',async()=>{const quality=JSON.parse(await readFile(new URL('../public/data/quality.json',import.meta.url)));for(const profile of Object.values(quality.profiles))assert.equal(profile.cityLod,1);});
