import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const meta=JSON.parse(await readFile(new URL('../public/assets/valley/city-lod.json',import.meta.url)));
const raw=await readFile(new URL('../public/assets/valley/city-lod.bin',import.meta.url));
const app=await readFile(new URL('../src/application.js',import.meta.url),'utf8');
test('city-lod.planes.bin decodes to exactly city-lod.bin (re-run scripts/pack-city-lod.mjs after rebuilding the city)',async()=>{
 if(!meta.planes)return;
 const src=app.slice(app.indexOf('function unpackCityPlanes'),app.indexOf('const takeEarlyLod'));
 const unpack=new Function(src+';return unpackCityPlanes;')();
 const planes=await readFile(new URL('../public/assets/valley/city-lod.planes.bin',import.meta.url));
 const got=new Uint8Array(unpack(meta,planes.buffer.slice(planes.byteOffset,planes.byteOffset+planes.byteLength)));
 assert.equal(got.length,raw.length);assert.ok(Buffer.compare(Buffer.from(got),raw)===0,'decoded bytes differ from city-lod.bin');
});
