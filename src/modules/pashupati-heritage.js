import {af as Material,a as Vector3} from './assets/three-BRjHDDbF.js';

export function refinePashupati(root) {
  let referenceHeight=false;
  root.traverse(node=>{if(node.name==='Pashupati_ReferenceHeight_Web'||node.userData?.pashupatiHeightRevision)referenceHeight=true;});
  if(referenceHeight){console.info('Pashupati reference-height source materials retained');return;}

  root.updateMatrixWorld(true);
  const gold=new Material({name:'PSP_GildedCopper',color:'#9d7734',metalness:.62,roughness:.58,envMapIntensity:.4});
  const silver=new Material({name:'PSP_SilverCladding',color:'#bec3c5',metalness:.8,roughness:.32});
  const plaster=new Material({name:'PSP_LimePlaster',color:'#dfd6c0',roughness:.92});
  const stone=new Material({name:'PSP_PlatformStone',color:'#8c8980',roughness:.9});
  const p=new Vector3();let changed=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const materials=[].concat(mesh.material);
    // Keep the riverfront's varied stone, plaster, brick and timber finishes.
    for(const mat of materials){
      if(/PSP_Cream/.test(mat.name)){mat.color.set('#ded4bd');mat.roughness=.92;}
      if(/PSP_Silver/.test(mat.name)){mat.color.set('#bec3c5');mat.metalness=.8;mat.roughness=.32;}
    }
    if(!materials.some(m=>/TempleTile|PaintedWood|CarvedWood|Gilt/.test(m.name)))return;
    const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    const pos=geo.getAttribute('position');
    const groups=geo.groups.length?geo.groups:[{start:0,count:pos.count,materialIndex:0}];
    const assignments=new Uint16Array(pos.count/3);
    for(const group of groups)for(let i=group.start;i<group.start+group.count;i+=3){
      const original=group.materialIndex||0,mat=materials[original];let target=original;
      p.set(0,0,0);
      for(let k=0;k<3;k++){p.x+=pos.getX(i+k)/3;p.y+=pos.getY(i+k)/3;p.z+=pos.getZ(i+k)/3;}
      p.applyMatrix4(mesh.matrixWorld);
      const dx=p.x-349.025604,dz=p.z+59.244541;
      if(Math.hypot(dx,dz)<1.35){
        if(/TempleTile/.test(mat.name)&&p.y>.64)target=materials.length;
        else if(/PaintedWood/.test(mat.name)&&p.y>.22&&p.y<1.45)target=materials.length+2;
        else if(/Gilt/.test(mat.name)&&p.y<.20)target=materials.length+3;
        else if(/CarvedWood/.test(mat.name)&&p.y>.25&&p.y<.62&&((Math.abs(dx)<.17&&Math.abs(dz)>.43&&Math.abs(dz)<.59)||(Math.abs(dz)<.17&&Math.abs(dx)>.43&&Math.abs(dx)<.59)))target=materials.length+1;
      }
      if(target!==original)changed++;
      assignments[i/3]=target;
    }
    if(assignments.some(x=>x>=materials.length)){
      geo.clearGroups();let begin=0;
      for(let tri=1;tri<=assignments.length;tri++)if(tri===assignments.length||assignments[tri]!==assignments[begin]){geo.addGroup(begin*3,(tri-begin)*3,assignments[begin]);begin=tri;}
      mesh.geometry=geo;mesh.material=[...materials,gold,silver,plaster,stone];
    }else geo.dispose();
  });
  console.info('Pashupatinath heritage materials applied:',changed,'triangles');
}
