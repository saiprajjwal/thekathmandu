// A facade colour correction only. Preserve the existing palace silhouette and roof materials.
export function palaceWall(x,y,z,ny){return x>=106.4&&x<=120.8&&z>=-108.1&&z<=-103.35&&y>=-.05&&y<=8.2&&Math.abs(ny)<.25;}
export function installPalaceFinish(T,app,store){
 const seen=new WeakSet();let vertices=0;
 function apply(){app.scene.updateMatrixWorld(true);app.scene.traverse(mesh=>{
  if(!mesh.isMesh||!/^landmarks/.test(mesh.name)||seen.has(mesh))return;
  const geometry=mesh.geometry,p=geometry?.attributes.position,n=geometry?.attributes.normal;if(!p||!n)return;
  const box=new T.Box3().setFromObject(mesh);if(box.max.x<106.4||box.min.x>120.8||box.max.z< -108.1||box.min.z> -103.35)return;
  seen.add(mesh);const colour=new T.Color(0xe4b3a4),position=new T.Vector3(),normal=new T.Vector3(),matches=[];
  for(let i=0;i<p.count;i++){position.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);normal.fromBufferAttribute(n,i).transformDirection(mesh.matrixWorld);if(palaceWall(position.x,position.y,position.z,normal.y))matches.push(i);}
  if(!matches.length)return;mesh.geometry=geometry.clone();const previous=geometry.attributes.color,values=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){values[i*3]=previous?previous.getX(i):1;values[i*3+1]=previous?previous.getY(i):1;values[i*3+2]=previous?previous.getZ(i):1;}for(const i of matches){values[i*3]*=colour.r;values[i*3+1]*=colour.g;values[i*3+2]*=colour.b;}mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(values,3));const clone=m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.onBeforeRender=m.onBeforeRender;c.vertexColors=true;c.needsUpdate=true;return c;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);vertices+=matches.length;
 });}
 store.on('zone:loaded',apply);apply();return ()=>vertices;
}
