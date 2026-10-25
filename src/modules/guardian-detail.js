import {b8 as T} from './assets/three-BRjHDDbF.js';
import {guardianPlacements,roundedPlacements} from './guardian-placements.js';
function builder(){
 const positions=[],normals=[],colors=[];
 const add=(g,color)=>{const shape=g.index?g.toNonIndexed():g,p=shape.attributes.position,n=shape.attributes.normal;for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(...color);}if(shape!==g)shape.dispose();g.dispose();};
 const ellipsoid=(size,at,color,segments=16)=>add(new T.SphereGeometry(1,segments,12).scale(...size).translate(...at),color);
 const tube=(points,r,color)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,8,false),color);
 return {add,ellipsoid,tube,finish(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();return g;}};
}
export function guardianGeometry(){
 const b=builder(),stone=[.31,.30,.27],raised=[.35,.34,.30],recess=[.13,.13,.12];
 b.ellipsoid([.22,.28,.21],[0,.39,-.035],stone);b.ellipsoid([.23,.22,.19],[0,.58,.08],raised);
 for(const s of [-1,1]){
  b.ellipsoid([.15,.16,.20],[s*.18,.18,-.10],stone);
  b.ellipsoid([.062,.23,.07],[s*.12,.30,.19],stone);
  b.ellipsoid([.085,.055,.12],[s*.12,.065,.25],raised);
  for(let k=0;k<3;k++)b.ellipsoid([.024,.025,.045],[s*.12+(k-1)*.043,.055,.33],stone,12);
 }
 b.ellipsoid([.27,.25,.20],[0,.74,.07],stone,20);
 for(let k=0;k<12;k++){const a=k/12*Math.PI*2;b.ellipsoid([.055,.08,.055],[Math.cos(a)*.235,.75+Math.sin(a)*.20,.15],raised,12);}
 b.ellipsoid([.19,.16,.14],[0,.82,.21],raised,20);
 for(const s of [-1,1]){
  b.ellipsoid([.063,.07,.04],[s*.17,.94,.13],raised);b.ellipsoid([.03,.038,.015],[s*.17,.94,.165],recess,12);
  b.ellipsoid([.035,.022,.016],[s*.095,.85,.328],recess,12);
  b.ellipsoid([.057,.022,.022],[s*.095,.878,.323],stone,12);
  b.ellipsoid([.07,.05,.065],[s*.066,.764,.333],raised);
 }
 b.ellipsoid([.15,.04,.085],[0,.707,.30],stone);b.ellipsoid([.038,.025,.025],[0,.795,.385],recess,12);
 b.tube([[-.17,.18,-.22],[-.26,.29,-.28],[-.28,.49,-.18],[-.24,.48,-.09]],.027,raised);
 return b.finish();
}
export function vajraGeometry(){
 const b=builder(),gold=[.52,.33,.09];b.ellipsoid([.09,.035,.035],[0,0,0],gold,20);
 for(const s of [-1,1]){
  for(const x of [.065,.09])b.add(new T.TorusGeometry(.046,.008,8,24).rotateY(Math.PI/2).translate(s*x,0,0),gold);
  for(let k=0;k<4;k++){const a=k*Math.PI/2,cy=Math.cos(a),cz=Math.sin(a);b.tube([[s*.09,cy*.04,cz*.04],[s*.15,cy*.075,cz*.075],[s*.22,cy*.05,cz*.05],[s*.27,0,0]],.008,gold);}
  b.ellipsoid([.09,.009,.009],[s*.18,0,0],gold,16);
 }
 return b.finish();
}
export function insideBounds(p,b,tolerance=.002){return p.x>=b[0]-tolerance&&p.y>=b[1]-tolerance&&p.z>=b[2]-tolerance&&p.x<=b[3]+tolerance&&p.y<=b[4]+tolerance&&p.z<=b[5]+tolerance;}
export function fitSculpture(geometry,record){
 const rotated=geometry.clone().rotateY(record.yaw||0);rotated.computeBoundingBox();const box=rotated.boundingBox,b=record.bounds;
 const scale=Math.min((b[3]-b[0])/(box.max.x-box.min.x),(b[5]-b[2])/(box.max.z-box.min.z))*.98;
 const sy=(b[4]-b[1])/(box.max.y-box.min.y),matrix=new T.Matrix4().makeScale(scale,sy,scale).multiply(new T.Matrix4().makeRotationY(record.yaw||0));
 matrix.setPosition((b[0]+b[3])/2-(box.min.x+box.max.x)/2*scale,b[1]-box.min.y*sy,(b[2]+b[5])/2-(box.min.z+box.max.z)/2*scale);rotated.dispose();return matrix;
}
export function refineGuardians(root,site){
 if(root.userData.guardianDetail)return;
 const records=guardianPlacements.filter(r=>r.site===site);if(!records.length)return;
 // Replace only complete source triangles inside the sculpture masks; keep stairs and plinths.
 const point=new T.Vector3(),hits=new Set();root.updateMatrixWorld(true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.index)return;
  const source=mesh.geometry,p=source.attributes.position,index=source.index,materials=[].concat(mesh.material),groups=source.groups.length?source.groups:[{start:0,count:index.count,materialIndex:0}],kept=[],next=[];let changed=false;
  for(const group of groups){const start=kept.length,eligible=/^(PBR_Stone|SWY_StatueStone)(?:\.\d+)?$/.test(materials[group.materialIndex]?.name||'');
   for(let i=group.start;i<group.start+group.count;i+=3){let selected=null;
    if(eligible)for(const record of records){if(record.masks.some(bounds=>[0,1,2].every(j=>insideBounds(point.fromBufferAttribute(p,index.getX(i+j)).applyMatrix4(mesh.matrixWorld),bounds)))){selected=record;break;}}
    if(selected){hits.add(selected);changed=true;}else kept.push(index.getX(i),index.getX(i+1),index.getX(i+2));
   }if(kept.length>start)next.push({start,count:kept.length-start,materialIndex:group.materialIndex});
  }
  if(changed){const geometry=source.clone();geometry.setIndex(kept);geometry.clearGroups();for(const group of next)geometry.addGroup(group.start,group.count,group.materialIndex);mesh.geometry=geometry;source.dispose();}
 });
 if(hits.size){const geometry=guardianGeometry(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}),mesh=new T.InstancedMesh(geometry,material,hits.size);mesh.name='Carved guardian refinements';let i=0;for(const record of hits)mesh.setMatrixAt(i++,fitSculpture(geometry,record));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);}
 root.userData.guardianDetail={count:hits.size};return hits.size;
}
export function refineVajra(root,site){
 if(site!=='swayambhu'||root.userData.vajraDetail)return;
 const record={bounds:[-127.76,8.245,-99.935,-127.15,8.405,-99.685],yaw:-.1745},point=new T.Vector3();let removed=0;
 root.updateMatrixWorld(true);root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.geometry?.index)return;
  const source=mesh.geometry,p=source.attributes.position,index=source.index,materials=[].concat(mesh.material),groups=source.groups.length?source.groups:[{start:0,count:index.count,materialIndex:0}],kept=[],next=[];let changed=false;
  for(const group of groups){const start=kept.length,eligible=materials[group.materialIndex]?.name==='PBR_Gilt';
   for(let i=group.start;i<group.start+group.count;i+=3){if(eligible&&[0,1,2].every(j=>insideBounds(point.fromBufferAttribute(p,index.getX(i+j)).applyMatrix4(mesh.matrixWorld),record.bounds))){removed++;changed=true;}else kept.push(index.getX(i),index.getX(i+1),index.getX(i+2));}
   if(kept.length>start)next.push({start,count:kept.length-start,materialIndex:group.materialIndex});
  }if(changed){const geometry=source.clone();geometry.setIndex(kept);geometry.clearGroups();for(const g of next)geometry.addGroup(g.start,g.count,g.materialIndex);mesh.geometry=geometry;source.dispose();}
 });
 if(removed){const geometry=vajraGeometry();geometry.applyMatrix4(fitSculpture(geometry,record));const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.46}));mesh.name='Swayambhu closed-prong vajra refinement';mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);}
 root.userData.vajraDetail={removed};return removed;
}

export function refineShrineCaps(root,site){
 if(root.userData.roundedShrines)return;
 const records=roundedPlacements.filter(r=>r.site===site),point=new T.Vector3(),hits=new Map();root.updateMatrixWorld(true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.geometry?.index)return;
  const source=mesh.geometry,p=source.attributes.position,index=source.index,materials=[].concat(mesh.material),groups=source.groups.length?source.groups:[{start:0,count:index.count,materialIndex:0}],selected=new Set();
  for(const group of groups){const material=materials[group.materialIndex],eligible=records.filter(r=>r.material===material?.name),candidates=new Map();
   for(let i=group.start;i<group.start+group.count;i+=3){const points=[0,1,2].map(j=>point.fromBufferAttribute(p,index.getX(i+j)).applyMatrix4(mesh.matrixWorld).clone());
    const match=eligible.find(r=>points.every(v=>insideBounds(v,r.bounds,.002)));if(!match)continue;
    if(!candidates.has(match))candidates.set(match,[]);candidates.get(match).push({index:i,keys:points.map(v=>[v.x,v.y,v.z].map(n=>Math.round(n*1e6)).join(','))});
   }
   for(const [record,faces]of candidates){
    // A source icosphere has 20 triangles and 12 positions. Shared-edge components
    // exclude nearby neck/plinth triangles even when quantization expands its box.
    const links=faces.map(()=>new Set()),edges=new Map();faces.forEach((face,i)=>{for(let k=0;k<3;k++){const key=[face.keys[k],face.keys[(k+1)%3]].sort().join('|');if(edges.has(key)){const j=edges.get(key);links[i].add(j);links[j].add(i);}else edges.set(key,i);}});
    const visited=new Set();for(let i=0;i<faces.length;i++){if(visited.has(i))continue;const queue=[i],component=[];visited.add(i);while(queue.length){const j=queue.pop();component.push(faces[j]);for(const k of links[j])if(!visited.has(k)){visited.add(k);queue.push(k);}}
     if(component.length===20&&new Set(component.flatMap(f=>f.keys)).size===12){for(const face of component)selected.add(face.index);hits.set(record,material);}
    }
   }
  }
  if(selected.size){const kept=[],next=[];for(const group of groups){const start=kept.length;for(let i=group.start;i<group.start+group.count;i+=3)if(!selected.has(i))kept.push(index.getX(i),index.getX(i+1),index.getX(i+2));if(kept.length>start)next.push({start,count:kept.length-start,materialIndex:group.materialIndex});}
   const geometry=source.clone();geometry.setIndex(kept);geometry.clearGroups();for(const g of next)geometry.addGroup(g.start,g.count,g.materialIndex);mesh.geometry=geometry;source.dispose();
  }
 });
 const batches=new Map();for(const [record,material]of hits){if(!batches.has(material))batches.set(material,[]);batches.get(material).push(record);}
 for(const [original,placements]of batches){const geometry=new T.SphereGeometry(1,24,16),material=original.clone();material.name='RefinedShrine_'+original.name;material.map=null;material.normalMap=null;material.roughnessMap=null;
  const mesh=new T.InstancedMesh(geometry,material,placements.length);mesh.name='Rounded shrine domes and finials';placements.forEach((record,i)=>mesh.setMatrixAt(i,fitSculpture(geometry,record)));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 }root.userData.roundedShrines={count:hits.size};return hits.size;
}
