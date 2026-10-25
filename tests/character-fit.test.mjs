import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('repaired character carries its skin and both named animation tracks',()=>{
 const b=fs.readFileSync('public/assets/people/young-woman-fixed.glb');
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.ok(j.skins.length);
 assert.deepEqual(j.animations.map(a=>a.name).sort(),['f_young_fixed_idle','f_young_fixed_walk']);
 assert.ok(j.nodes.some(n=>n.name==='f_young_fixed'));
 const fit=JSON.parse(fs.readFileSync('docs/realism/character-fit-report.json'));
 assert.equal(fit.accepted,true);assert.deepEqual(fit.obstacles,["body","cargo_pants"]);assert.ok(fit.hemVerticesEased>0);assert.equal(fit.maxRemainingDepthMetres,0);assert.equal(fit.sampleFrames.length,17);
});
