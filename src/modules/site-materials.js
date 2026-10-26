import {finishRiverWater} from './river-water.js';
// Material-only refinements: preserve footprints, stair surfaces and dimensions.
// NTB: white dome / thirteen-level spire / eastern gilded Vajra at Swayambhu;
// PADT: gilt roofs, silver doors and carved timber at Pashupatinath.
// Gilt and gilt copper: a fully metallic yellow mirrors the grey-blue valley sky and reads olive.
// Warmer leaf, part metallic, with a faint warm lift so roofs, finials and doors read as gold everywhere.
const GILDING=[
  [/^(?:RefinedShrine_)?PBR_Gilt(?:\.\d+)?$/,'#d29a3a',.55,.35,'#2a1600',1],
  [/^(?:PBR_GildedRoof|PSP_GildedCopper(?:_Heritage)?)(?:\.\d+)?$/,'#b8802c',.5,.42,'#1e1000',.6],
  [/^PBR_Brass(?:\.\d+)?$/,'#b8893f',.6,.4,'#160c00',.8],
];
export function finishGilding(root){
  const seen=new Set();
  root.traverse(node=>{if(!node.isMesh)return;for(const material of [].concat(node.material)){
    if(!material?.color||seen.has(material)||material.userData.gilding)continue;seen.add(material);
    const rule=GILDING.find(([pattern])=>pattern.test(material.name||''));if(!rule)continue;
    const [,color,metalness,roughness,emissive,env]=rule;
    material.color.set(color);material.metalness=metalness;material.roughness=roughness;material.envMapIntensity=env;
    material.emissive?.set(emissive);material.userData.gilding='20261026';material.needsUpdate=true;
  }});
}
export function refineSiteMaterials(root,site){
  finishGilding(root);finishRiverWater(root);
  if(site!=='swayambhu'&&site!=='pashupatinath')return;
  const seen=new Set();
  root.traverse(node=>{if(!node.isMesh)return;for(const material of [].concat(node.material)){
    if(seen.has(material)||!material.color)continue;seen.add(material);
    const name=material.name||'';
    if(site==='swayambhu'){
      if(/Whitewash/.test(name)){material.color.set('#eee9df');material.roughness=.94;material.metalness=0;}
      if(/Gilt|Brass/.test(name)){material.color.set(/Brass/.test(name)?'#ad8646':'#b28b43');material.metalness=.72;material.roughness=.46;material.envMapIntensity=.65;material.emissive?.setRGB(0,0,0);}
      if(/EyeBlack/.test(name)){material.color.set('#17191b');material.roughness=.9;material.metalness=0;}
    }else{
      if(name==='PSP_SlateRoof'){material.roughness=.9;material.metalness=.04;}
      if(name==='PSP_Silver'){material.color.set('#bfc3c4');material.metalness=.8;material.roughness=.38;}
      if(name==='PSP_Cream'){material.color.set('#dfd5bf');material.roughness=.94;material.metalness=0;}
    }
  }});
  root.userData.siteMaterialRevision='20261025-reference-finish';
}
