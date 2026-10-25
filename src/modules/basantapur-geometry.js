import {a as Vector3} from './assets/three-BRjHDDbF.js';

// Historical ICOMOS Hanuman Dhoka inventory, culture sheet B/K 191.
// Photo-derived silhouette correction, not a measured reconstruction.
export const MAJU_PINNACLE={x:.027,z:-1.935,base:2.432,scale:.55};
export function correctedMajuPinnacle(x,y,z){
 const p=MAJU_PINNACLE;
 if(Math.abs(x-p.x)>.18||Math.abs(z-p.z)>.18||y<p.base-.003||y>2.88)return null;
 return [p.x+(x-p.x)*p.scale,p.base+(y-p.base)*p.scale,p.z+(z-p.z)*p.scale];
}
export function refineMajuPinnacle(root){
 root.updateMatrixWorld(true);const p=new Vector3();let changed=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.userData.majuPinnacleRefined)return;
  const materials=[].concat(mesh.material);
  if(!materials.some(m=>m?.name==='PBR_Gilt'))return;
  const original=mesh.geometry,position=original.getAttribute('position');if(!position)return;
  const affected=new Set(),index=original.index;
  const groups=original.groups.length?original.groups:[{start:0,count:index?index.count:position.count,materialIndex:0}];
  for(const group of groups){
   if(materials[group.materialIndex||0]?.name!=='PBR_Gilt')continue;
   for(let i=group.start;i<group.start+group.count;i++){
    const v=index?index.getX(i):i;p.fromBufferAttribute(position,v).applyMatrix4(mesh.matrixWorld);
    if(correctedMajuPinnacle(p.x,p.y,p.z))affected.add(v);
   }
  }
  if(!affected.size)return;
  const geometry=original.clone(),next=geometry.getAttribute('position'),inverse=mesh.matrixWorld.clone().invert();
  for(const v of affected){p.fromBufferAttribute(position,v).applyMatrix4(mesh.matrixWorld);p.set(...correctedMajuPinnacle(p.x,p.y,p.z)).applyMatrix4(inverse);next.setXYZ(v,p.x,p.y,p.z);}
  next.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();mesh.geometry=geometry;mesh.userData.majuPinnacleRefined=true;changed+=affected.size;
 });
 console.info('Maju Dega finial silhouette refined:',changed,'vertices');
}
