import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {T,loadLandmark} from './helpers/landmark-geometry.mjs';
import {refineRiversideRoofs} from '../src/modules/riverside-roofs.js';
import {createChanguNightLight} from '../src/modules/night-fixtures.js';
import {finishRiverWater,setRiverAaratiLights} from '../src/modules/river-water.js';
test('main riverside tin roof narrows to its building while heights and other materials stay intact',async()=>{
 const root=await loadLandmark('hero-pashupatinath'),original=new Map();root.traverse(m=>{if(m.isMesh)original.set(m,Array.from(m.geometry.attributes.position.array));});
 assert.ok(refineRiversideRoofs(T,root)>0);let changed=0;root.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position.array,b=original.get(m);if(m.userData.riversideRoofFitted){changed++;assert.equal(a.length,b.length);for(let i=1;i<a.length;i+=3)assert.equal(a[i],b[i]);assert.equal(m.geometry.index.count,108);}else assert.deepEqual(Array.from(a),b);});assert.equal(changed,1);assert.equal(refineRiversideRoofs(T,root),0);
});
test('Changu night illumination adds a real light without changing the gilded roof material',async()=>{
 const root=await loadLandmark('hero-changunarayan'),materials=[];root.traverse(m=>{if(m.isMesh)materials.push([m.material,m.material.color.getHex(),m.material.emissive.getHex()]);});const light=createChanguNightLight(T,root,'changunarayan');assert.ok(light?.isPointLight);assert.equal(light.castShadow,false);assert.equal(light.visible,false);for(const [m,c,e]of materials){assert.equal(m.color.getHex(),c);assert.equal(m.emissive.getHex(),e);}assert.equal(createChanguNightLight(T,root,'pashupatinath'),null);
});
test('river retains ripples and existing hooks while receiving view-dependent ceremony highlights',()=>{
 const material=new T.MeshStandardMaterial();material.name='W_Knit_RiverWater';let called=0;material.onBeforeCompile=()=>called++;finishRiverWater({traverse:f=>f({isMesh:true,material})});
 const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <normal_fragment_maps>\n#include <color_fragment>\n#include <opaque_fragment>'};material.onBeforeCompile(shader);assert.equal(called,1);assert.match(shader.fragmentShader,/riverNormalW/);assert.match(shader.fragmentShader,/dot\(riverNormalW,H\)/);assert.match(shader.fragmentShader,/outgoingLight/);setRiverAaratiLights(new Float32Array([1,2,3,4,5,6,7,8,9]),.8);assert.equal(shader.uniforms.uRiverAarati.value,.8);assert.equal(shader.uniforms.uRiverLamps.value[8],9);setRiverAaratiLights(new Float32Array(9),0);assert.equal(shader.uniforms.uRiverAarati.value,0);
});
test('Boudha shot projects eyes near the upper third and retains the full spire',()=>{
 const place=JSON.parse(readFileSync(new URL('../public/data/film.json',import.meta.url))).places.boudhanath,shot=place.shots.find(s=>s.id==='eyes');for(const key of shot.keys){const cam=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(12/shot.lens)),16/9,.05,1000);cam.position.set(place.c[0]+Math.cos(key.cam.a*Math.PI/180)*key.cam.r,key.cam.z,-(place.c[1]+Math.sin(key.cam.a*Math.PI/180)*key.cam.r));cam.lookAt(place.c[0],key.look.z,-place.c[1]);cam.updateMatrixWorld(true);const eye=new T.Vector3(458.6,2.7,-160.6).project(cam),tip=new T.Vector3(459.11,4.9,-161.16).project(cam);assert.ok(eye.y>.25&&eye.y<.43);assert.ok(tip.y<.95&&tip.y>.6);}
});
import vm from 'node:vm';
test('automatic quality detects a narrow viewport and keeps the established phone shadow budget',()=>{
 const source=readFileSync(new URL('../src/application.js',import.meta.url),'utf8'),start=source.indexOf('class Cl {'),end=source.indexOf('\nconst ti =',start);
 const context={innerWidth:390,screen:{width:1440,height:900},navigator:{userAgent:'Desktop test'},matchMedia:()=>({matches:false}),Math};const Quality=vm.runInNewContext(source.slice(start,end)+';Cl',context),quality=Object.create(Quality.prototype);quality.renderer={getContext:()=>({getExtension:()=>null})};assert.equal(quality.detect(),'mobile');context.innerWidth=1280;assert.equal(quality.detect(),'balanced');
 const profiles=JSON.parse(readFileSync(new URL('../public/data/quality.json',import.meta.url))).profiles;assert.equal(profiles.mobile.shadows,0);assert.ok(profiles.mobile.loadRadius<profiles.balanced.loadRadius);
});
