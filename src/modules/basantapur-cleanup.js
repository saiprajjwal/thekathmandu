import {applyStonePaving} from './paving-shader.js';
import {af as Material} from './assets/three-BRjHDDbF.js';

// Static pigeons were merged into exported city geometry, independent of live flocks.
export function cleanHeritageGround(root, zone) {
  const remove=[];let removed=0, paving=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const mats=[].concat(mesh.material);
    const isBird=m=>/pigeon|\bbird\b/i.test(m?.name||'');
    if(mats.every(isBird)){remove.push(mesh);removed++;return;}
    if(mats.some(isBird)){
      const g=mesh.geometry.clone();
      const groups=g.groups.filter(group=>!isBird(mats[group.materialIndex||0]));
      g.clearGroups();for(const group of groups)g.addGroup(group.start,group.count,group.materialIndex);
      mesh.geometry=g;removed++;
    }
    if(zone!=='kathmandu-core')return;
    const revised=mats.map(mat=>{
      if(mat.name==='PBR_LionWhite'){
        const m=mat.clone();m.color.set('#d8d1c3');m.roughness=.94;m.metalness=0;return m;
      }
      if(mat.name==='PBR_Gilt'){
        const m=mat.clone();m.color.set('#b18b45');m.roughness=.60;m.metalness=.72;m.envMapIntensity=.35;return m;
      }
      if(/PalaceWhite/.test(mat.name)){
        const m=mat.clone();m.map=null;m.normalMap=null;m.roughnessMap=null;m.color.set('#e5e1d8');m.roughness=.88;m.metalness=0;m.onBeforeCompile=()=>{};return m;
      }
      if(!/DurbarPave|PaveBrick|Basantapur_CutStonePaving|^W_Knit_Sidewalk$|^PBR_Paving(?:\.\d+)?$/.test(mat.name))return mat;
      paving++;
      const m=new Material({name:'Basantapur_CutStonePaving',color:'#a49a87',roughness:.95});
      applyStonePaving(m,{key:'basantapur'});
      return m;

    });
    mesh.material=Array.isArray(mesh.material)?revised:revised[0];
  });
  for(const mesh of remove)mesh.removeFromParent();
  console.info('Heritage ground cleanup',zone,'baked bird meshes removed:',removed,'paving materials:',paving);
}
