// The legacy main riverside shed used a square pyramid over a 2.6 x .9 u
// building. Narrow only that roof; retain ridge/eave heights and nearby wings.
export function refineRiversideRoofs(T,root){
 root.updateMatrixWorld(true);let changed=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.userData.riversideRoofFitted||mesh.material.name!=='PSP_RedTin')return;
  const old=mesh.geometry,p=old.attributes.position,index=old.index,ids=new Set(),point=new T.Vector3(),world=new Map();
  for(let i=0;i<index.count;i+=3){const tri=[];for(let j=0;j<3;j++){const id=index.getX(i+j),v=point.fromBufferAttribute(p,id).applyMatrix4(mesh.matrixWorld).clone();tri.push({id,v});}
   if(tri.every(({v})=>v.x>349&&v.x<355&&v.z> -62&&v.z< -57&&v.y>.4998&&v.y<.6002)&&tri.some(({v})=>Math.abs(v.y-.5)<.0002||Math.abs(v.y-.6)<.0002))for(const {id,v}of tri){ids.add(id);world.set(id,v);}
  }
  if(!ids.size)return;
  const box=new T.Box3();for(const v of world.values())box.expandByPoint(v);const centre=box.getCenter(new T.Vector3()),bottom=[];
  for(const v of world.values())if(Math.abs(v.y-.5)<.0002&&!bottom.some(b=>b.distanceTo(v)<.0001))bottom.push(v);
  if(bottom.length!==4)return;
  const origin=bottom[0],along=new T.Vector3(.548,0,-.837),edges=bottom.slice(1).map(v=>v.clone().sub(origin)).filter(v=>v.length()<3);
  edges.sort((a,b)=>Math.abs(b.clone().normalize().dot(along))-Math.abs(a.clone().normalize().dot(along)));along.copy(edges[0]).normalize();
  const across=new T.Vector3(-along.z,0,along.x),inverse=mesh.matrixWorld.clone().invert(),geometry=old.clone(),position=geometry.attributes.position;
  for(const [id,v]of world){point.copy(v).sub(centre);const width=point.dot(across);point.addScaledVector(across,-width*.6).add(centre).applyMatrix4(inverse);position.setXYZ(id,point.x,point.y,point.z);}
  position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();mesh.geometry=geometry;mesh.userData.riversideRoofFitted=true;changed+=ids.size;
 });root.userData.riversideRoofVertices=changed;return changed;
}
