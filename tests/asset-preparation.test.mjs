import test from 'node:test';import assert from 'node:assert/strict';
import {AssetQueue,prepareAsset,disposeAsset} from '../src/modules/asset-preparation.js';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('asset queue bounds concurrency and starts waiting work by distance priority',async()=>{
 const q=new AssetQueue(2),gates=[],order=[];let active=0,max=0;
 const task=id=>()=>new Promise(resolve=>{order.push(id);active++;max=Math.max(max,active);gates.push(()=>{active--;resolve(id);});});
 const a=q.add(task('a')),b=q.add(task('b')),far=q.add(task('far'),100),near=q.add(task('near'),1);await tick();assert.deepEqual(order,['a','b']);gates.shift()();await tick();assert.deepEqual(order,['a','b','near']);gates.shift()();await tick();assert.deepEqual(order,['a','b','near','far']);while(gates.length)gates.shift()();await Promise.all([a,b,near,far]);assert.equal(max,2);await tick();assert.deepEqual(q.summary(),{active:0,queued:0,completed:4});
});
test('an asset failure releases its queue slot for the next district',async()=>{const q=new AssetQueue(1);const first=q.add(()=>{throw Error('decode');});const second=q.add(()=>42);await assert.rejects(first,/decode/);assert.equal(await second,42);});
test('texture preparation yields, deduplicates uploads and compiles against destination lighting',async()=>{
 const texture={isTexture:true,version:1},root={traverse(fn){fn({isMesh:true,material:[{map:texture,normalMap:texture}]});}},camera={},scene={},events=[],renderer={initTexture(t){assert.equal(t,texture);events.push('upload');},async compileAsync(r,c,s){assert.equal(r,root);assert.equal(c,camera);assert.equal(s,scene);events.push('compile');}};
 const yieldFrame=async()=>events.push('yield');await prepareAsset(root,renderer,camera,scene,yieldFrame);assert.deepEqual(events,['yield','upload','yield','compile']);events.length=0;await prepareAsset(root,renderer,camera,scene,yieldFrame);assert.deepEqual(events,['yield','compile']);texture.version++;events.length=0;await prepareAsset(root,renderer,camera,scene,yieldFrame);assert.ok(events.includes('upload'));
});
test('discarded district resources are disposed once even when shared across meshes',()=>{
 const seen=[],texture={isTexture:true,dispose(){seen.push('texture');}},material={map:texture,dispose(){seen.push('material');}},geometry={dispose(){seen.push('geometry');}},mesh={isMesh:true,geometry,material},root={traverse(fn){fn(mesh);fn(mesh);},removeFromParent(){seen.push('detach');}};disposeAsset(root);assert.deepEqual(seen,['detach','texture','material','geometry']);
});
test('a texture shared between landmarks is only freed when its last landmark is discarded',()=>{
 const seen=[],texture={isTexture:true,userData:{shared:true,users:2},dispose(){seen.push('texture');}},root=()=>({traverse(fn){fn({isMesh:true,geometry:{dispose(){}},material:{map:texture,dispose(){}}});}});
 disposeAsset(root());assert.deepEqual(seen,[]);assert.equal(texture.userData.users,1);disposeAsset(root());assert.deepEqual(seen,['texture']);
});
