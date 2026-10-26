import {geographicToRenderer} from './world-units.js';
// OSM supplies the route, not surveyed dimensions. Keep a clear carriageway below.
export function bridgePlan(data,ground=0){
 const decks=data.jamalBridge.flatMap(w=>w.points.slice(1).map((p,i)=>({a:geographicToRenderer(...w.points[i]),b:geographicToRenderer(...p)})));
 const ends=decks.flatMap(s=>[s.a,s.b]);
 const deckY=ground+5.4/12,width=1.9/12;
 const stairs=data.jamalStairs.map(w=>{const points=w.points.map(p=>geographicToRenderer(...p));const a=points[0],b=points.at(-1),aDeck=ends.some(p=>Math.hypot(p.x-a.x,p.z-a.z)<.015);return {a,b,ay:aDeck?deckY:ground,by:aDeck?ground:deckY,steps:Number(w.tags.step_count)||31};});
 return {decks,stairs,deckY,width,clearanceMetres:5.16};
}
export function createJamalBridge(T,data,terrain){
 const centre=geographicToRenderer(data.areas.find(a=>a.id==='jamal-footbridge').lat,data.areas.find(a=>a.id==='jamal-footbridge').lon);
 const plan=bridgePlan(data,terrain.heightAt(centre.x,centre.z)),group=new T.Group();group.name='Jamal mapped pedestrian bridge';
 const steel=new T.MeshStandardMaterial({color:0x3b6668,roughness:.72}),concrete=new T.MeshStandardMaterial({color:0xc5b9a7,roughness:.94}),box=new T.BoxGeometry(1,1,1),batches=new Map([[steel,[]],[concrete,[]]]);
 function beam(a,b,ay,by,width,height,mat){const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),mesh=new T.Mesh(box,mat);mesh.position.set((a.x+b.x)/2,(ay+by)/2,(a.z+b.z)/2);mesh.rotation.y=Math.atan2(dx,dz);mesh.rotation.x=-Math.atan2(by-ay,length);mesh.scale.set(width,height,Math.hypot(length,by-ay));mesh.updateMatrix();batches.get(mat).push(mesh.matrix.clone());}
 function rails(a,b,ay,by){const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;for(const side of [-1,1]){const offset=side*plan.width*.48,pa={x:a.x+nx*offset,z:a.z+nz*offset},pb={x:b.x+nx*offset,z:b.z+nz*offset};for(const h of [.045,.09])beam(pa,pb,ay+h,by+h,.004,.004,steel);for(let i=0,n=Math.ceil(len/.1);i<=n;i++){const t=i/n,p={x:pa.x+(pb.x-pa.x)*t,z:pa.z+(pb.z-pa.z)*t};beam(p,p,ay+(by-ay)*t,ay+(by-ay)*t+.092,.004,.004,steel);}}}
 for(const s of plan.decks){beam(s.a,s.b,plan.deckY,plan.deckY,plan.width,.02,concrete);rails(s.a,s.b,plan.deckY+.01,plan.deckY+.01);}
 for(const s of plan.stairs){for(let i=0;i<s.steps;i++){const t=i/s.steps,u=(i+1)/s.steps,a={x:s.a.x+(s.b.x-s.a.x)*t,z:s.a.z+(s.b.z-s.a.z)*t},b={x:s.a.x+(s.b.x-s.a.x)*u,z:s.a.z+(s.b.z-s.a.z)*u};beam(a,b,s.ay+(s.by-s.ay)*(t+u)/2,s.ay+(s.by-s.ay)*(t+u)/2,plan.width,.016,concrete);}rails(s.a,s.b,s.ay,s.by);}
 for(const [material,matrices]of batches){const batch=new T.InstancedMesh(box,material,matrices.length);matrices.forEach((m,i)=>batch.setMatrixAt(i,m));batch.castShadow=true;batch.receiveShadow=true;group.add(batch);}
 group.userData.accuracy='Mapped alignment; width, height and materials inferred. Exterior display.';return group;
}
