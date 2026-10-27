import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {T} from './helpers/landmark-geometry.mjs';
const source=readFileSync(new URL('../src/application.js',import.meta.url),'utf8'),start=source.indexOf('class CharacterLodSystem {'),end=source.indexOf('\nfunction Lc(',start);
const Characters=vm.runInNewContext(source.slice(start,end)+';CharacterLodSystem',{Ar:T,Matrix4:T.Matrix4,Vector3:T.Vector3,ue:T.MathUtils,Dc:.098,footCorrection:()=>0});
test('characters outside a padded view skip animation and resume at the correct animation time',()=>{
 const system=Object.create(Characters.prototype),camera=new T.PerspectiveCamera(45,1,.01,100);camera.position.set(0,1,5);camera.lookAt(0,0,0);system.setView(camera);let elapsed=0;
 const person={real:{obj:new T.Group(),mixer:{update:dt=>elapsed+=dt}}};system.pose(person,new T.Vector3(100,0,0),0,0,0,.1);assert.equal(person.real.obj.visible,false);assert.equal(elapsed,0);
 system.pose(person,new T.Vector3(0,0,0),0,0,0,.1);assert.equal(person.real.obj.visible,true);assert.equal(elapsed,.2);assert.equal(person.real.deferredDelta,0);
});
