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
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vBasantapurPosition;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', 'vBasantapurPosition = (modelMatrix * vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
        shader.fragmentShader='varying vec3 vBasantapurPosition;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec2 p=vBasantapurPosition.xz / vec2(0.050,0.033);
          p.x += mod(floor(p.y),2.0)*0.5;
          vec2 cell=floor(p), edge=min(fract(p),1.0-fract(p));
          float variation=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
          // Derivative filtering keeps mortar seams stable while zooming.
          vec2 pixel=max(fwidth(p),vec2(0.0001));
          vec2 seam=smoothstep(vec2(0.014)-pixel,vec2(0.014)+pixel,edge);
          float joint=min(seam.x,seam.y);
          float detail=1.0-smoothstep(0.25,0.8,max(pixel.x,pixel.y));
          float stone=mix(0.78,0.94+variation*0.12,joint);
          diffuseColor.rgb *= mix(0.98,stone,detail);
        `);
      };
      m.customProgramCacheKey=()=> 'basantapur-stone-v2-filtered';return m;
    });
    mesh.material=Array.isArray(mesh.material)?revised:revised[0];
  });
  for(const mesh of remove)mesh.removeFromParent();
  console.info('Heritage ground cleanup',zone,'baked bird meshes removed:',removed,'paving materials:',paving);
}
