import test from 'node:test';import assert from 'node:assert/strict';
import {adaptiveProfile,nextPixelRatio,minPixelRatio,PROFILE_ORDER} from '../src/modules/render-budget.js';
import fs from 'node:fs';
test('adaptive quality uses real frame time and preserves explicit settings',()=>{assert.equal(adaptiveProfile(Array(60).fill(.15),'high'),'balanced');assert.equal(adaptiveProfile(Array(60).fill(.15),'balanced'),'mobile');assert.equal(adaptiveProfile(Array(60).fill(.015),'balanced'),'balanced');assert.equal(adaptiveProfile(Array(60).fill(.15),'high',true),'high');assert.equal(adaptiveProfile(Array(5).fill(.15),'high'),'high');});
test('slow phones step down to Lite, and 30 fps on mobile is fine',()=>{
  assert.equal(adaptiveProfile(Array(60).fill(1/20),'mobile'),'lite');
  assert.equal(adaptiveProfile(Array(60).fill(1/30),'mobile'),'mobile');
  assert.equal(adaptiveProfile(Array(60).fill(1/10),'lite'),'lite');
  const q=JSON.parse(fs.readFileSync('public/data/quality.json','utf8')).profiles;
  for(const p of PROFILE_ORDER)assert.ok(q[p],p);
  assert.ok(q.lite.pixelRatio<q.mobile.pixelRatio&&q.lite.pedestrians<q.mobile.pedestrians&&/Mobile/.test(q.lite.label));
});
test('resolution trims under 30 fps, restores slowly over 52, and stays in bounds',()=>{
  assert.equal(nextPixelRatio(1,1/20,{min:.6,max:1}),.9);
  assert.equal(nextPixelRatio(.9,1/60,{min:.6,max:1}),.95);
  assert.equal(nextPixelRatio(.9,1/40,{min:.6,max:1}),.9);
  assert.equal(nextPixelRatio(.6,1/10,{min:.6,max:1}),.6);
  assert.equal(nextPixelRatio(1,1/90,{min:.6,max:1}),1);
  assert.equal(minPixelRatio(1.5,3),.9);assert.equal(minPixelRatio(.85,1),.51);
});
