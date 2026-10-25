import {an as Group,a as Vector3} from './assets/three-BRjHDDbF.js';
const bounds=[347.0082,-60.8405,.23,347.7802,-60.1157,.568];
export function insideNandi(x,z,y){return x>=bounds[0]&&x<=bounds[3]&&z>=bounds[1]&&z<=bounds[4]&&y>=bounds[2]&&y<=bounds[5];}
export function placeNandi(detail){
  const group=new Group();group.name='PSP_Nandi_Detail';group.userData={category:'landmarks',reference:'https://ntb.gov.np/main-temple-complex',accuracy:'Artistic sculpture refinement inside the existing footprint; no surveyed dimensions'};
  const angle=Math.atan2(-.602,.799),c=Math.cos(angle),s=Math.sin(angle);group.position.set(349.0256042480469-2.05*c,.22,-59.24454116821289+2.05*s);group.rotation.y=angle;group.scale.setScalar(1.6);group.add(detail);detail.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=true;mesh.receiveShadow=true;}});return group;
}
export function refineNandi(root,detail){
  if(root.userData.nandiDetail)return;
  root.updateMatrixWorld(true);const point=new Vector3();let removed=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry?.index)return;
    const source=mesh.geometry,p=source.attributes.position,index=source.index,materials=[].concat(mesh.material),groups=source.groups.length?source.groups:[{start:0,count:index.count,materialIndex:0}],kept=[],next=[];let changed=false;
    for(const group of groups){const start=kept.length,gilt=/^PBR_Gilt$|^PBR_Sindoor$/.test(materials[group.materialIndex]?.name||'');
      for(let i=group.start;i<group.start+group.count;i+=3){let selected=gilt;
        if(selected)for(let j=0;j<3;j++){point.fromBufferAttribute(p,index.getX(i+j)).applyMatrix4(mesh.matrixWorld);if(!insideNandi(point.x,point.z,point.y)){selected=false;break;}}
        if(selected){removed++;changed=true;}else kept.push(index.getX(i),index.getX(i+1),index.getX(i+2));
      }
      if(kept.length>start)next.push({start,count:kept.length-start,materialIndex:group.materialIndex});
    }
    if(changed){const geometry=source.clone();geometry.setIndex(kept);geometry.clearGroups();for(const g of next)geometry.addGroup(g.start,g.count,g.materialIndex);mesh.geometry=geometry;source.dispose();}
  });
  if(removed){root.add(placeNandi(detail));root.userData.nandiDetail={removedTriangles:removed};}
  console.info("Nandi sculpture detail: replaced triangles",removed);
  return removed;
}
