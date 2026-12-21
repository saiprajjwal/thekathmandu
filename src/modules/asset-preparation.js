// Bound decode/compile work without changing model resolution or visible detail.
export class AssetQueue {
  constructor(limit=2){this.limit=limit;this.running=0;this.pending=[];this.completed=0;}
  add(task,priority=0){
    return new Promise((resolve,reject)=>{this.pending.push({task,priority,resolve,reject});this.pending.sort((a,b)=>a.priority-b.priority);this.drain();});
  }
  drain(){
    while(this.running<this.limit&&this.pending.length){
      const item=this.pending.shift();this.running++;
      Promise.resolve().then(item.task).then(item.resolve,item.reject).finally(()=>{this.running--;this.completed++;this.drain();});
    }
  }
  summary(){return{active:this.running,queued:this.pending.length,completed:this.completed};}
}
export const nextPaint=()=>new Promise(resolve=>{
  // Hidden tabs suspend rAF, and covered or minimised windows throttle it to about once a second: loading must
  // keep going there too, so whichever comes first, the next paint or 50 ms, moves it on.
  let done=false;const go=()=>{if(!done){done=true;resolve();}};
  if(typeof requestAnimationFrame==='function'&&!document.hidden)requestAnimationFrame(go);
  setTimeout(go,typeof requestAnimationFrame==='function'&&!document.hidden?50:16);
});
const preparedTextures=new WeakMap();
export async function prepareAsset(root,renderer,camera,scene,yieldFrame=nextPaint){
  const textures=new Set();
  root.traverse(node=>{if(node.isMesh)for(const material of [].concat(node.material))for(const value of Object.values(material))if(value?.isTexture)textures.add(value);});
  let prepared=preparedTextures.get(renderer);if(!prepared)preparedTextures.set(renderer,prepared=new WeakMap());
  for(const texture of textures){if(prepared.get(texture)===texture.version)continue;await yieldFrame();renderer.initTexture(texture);prepared.set(texture,texture.version);}
  await yieldFrame();
  if(renderer.compileAsync)await renderer.compileAsync(root,camera,scene);
}
export function disposeAsset(root){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(node=>{if(node.isMesh){geometries.add(node.geometry);for(const material of [].concat(node.material)){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}}});
  root.removeFromParent?.();for(const texture of textures){if(texture.userData?.shared&&--texture.userData.users>0)continue;texture.dispose();}for(const material of materials)material.dispose();for(const geometry of geometries)geometry.dispose();
}
