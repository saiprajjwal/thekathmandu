import test from 'node:test';
import assert from 'node:assert/strict';
import {naturalSurface} from '../src/modules/natural-surfaces.js';
import {cameraBoxHit} from '../src/modules/film-clearance.js';
test('physical surfaces replace legacy weave while preserving fabric and existing PBR finishes',()=>{
 for(const [name,kind] of Object.entries({W_Knit_RiverBank:'earth',W_Knit_Stone:'stone',W_Knit_TempleRoof:'roof',W_Knit_Plaster:'plaster',W_Knit_Water:'plain'}))assert.equal(naturalSurface(name),kind);
 for(const name of ['W_Knit_PrayerFlag','W_Knit_Cloth','W_Knit_Tarp0','PBR_Stone'])assert.equal(naturalSurface(name),null);
});
test('camera clearance handles crossing, misses, inside origins and rotated buildings',()=>{
 const box={x:0,z:0,base:0,width:2,depth:2,height:2};
 assert.equal(cameraBoxHit({x:-2,y:1,z:0},{x:2,y:1,z:0},box),.25);
 assert.equal(cameraBoxHit({x:-2,y:3,z:0},{x:2,y:3,z:0},box),null);
 assert.equal(cameraBoxHit({x:0,y:1,z:0},{x:3,y:1,z:0},box),0);
 assert.notEqual(cameraBoxHit({x:-2,y:1,z:0},{x:2,y:1,z:0},{...box,width:3,depth:.5,angle:Math.PI/4}),null);
});
import {readFileSync} from 'node:fs';
test('film routes retain all shots (43 + Boudha portrait opener + sky dive + 4 wide establishing shots) and corrected viewpoints',()=>{
 const film=JSON.parse(readFileSync(new URL('../public/data/film.json',import.meta.url)));
 assert.equal(Object.values(film.places).reduce((n,p)=>n+p.shots.length,0),49);
 const shot=(p,s)=>film.places[p].shots.find(x=>x.id===s);
 assert.ok(shot('pashupatinath','ghats').keys.every(k=>k.cam.z>=2.3));
 // aarati: low across the river, just above the water (-0.68) and below the platform tops, facing the priests
 assert.ok(shot('pashupatinath','aarati').keys.every(k=>k.cam.z>-0.4&&k.cam.z<0.3));
 assert.ok(shot('boudhanath','portrait').keys.every(k=>k.cam.z>2.5&&k.cam.r>=3));
 assert.ok(shot('swayambhunath','stairs').keys.every(k=>k.cam.z>=8.5));
 assert.ok(shot('bhaktapur','pottery').keys.every(k=>k.cam[2]>=.65));
});

import {earthShader,stoneShader,asphaltShader} from '../src/modules/natural-surfaces.js';
test('color-stage surface shaders do not reference roughness before its declaration',()=>{for(const shader of [earthShader,stoneShader,asphaltShader])assert.doesNotMatch(shader,/roughnessFactor/);});
test('all legacy non-textile surface names in the shipped valley have physical finishes',()=>{
 for(const name of ['Concrete','DharaFloor','BishalBand','NHPink','Mustard','PondGreen','ClockFace','Globe','Good0.3','Sign0.7','Gold','EyeBlue','Sindoor'])assert.ok(naturalSurface('W_Knit_'+name),name);
});
