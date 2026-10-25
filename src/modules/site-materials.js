// Material-only refinements: preserve footprints, stair surfaces and dimensions.
// NTB: white dome / thirteen-level spire / eastern gilded Vajra at Swayambhu;
// PADT: gilt roofs, silver doors and carved timber at Pashupatinath.
export function refineSiteMaterials(root,site){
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
