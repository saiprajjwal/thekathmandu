import {af as Material} from './assets/three-BRjHDDbF.js';
// A physical stone course size (60 x 40 cm) replaces the stretched legacy UVs.
// Explicit paving and masonry only: roofs and refined sculptures retain their finish.
export function finishHeritagePaving(root,site){
  if(!['pashupatinath','swayambhu'].includes(site))return;
  const replacements=new Map();
  root.traverse(mesh=>{if(!mesh.isMesh)return;const array=Array.isArray(mesh.material);const materials=[].concat(mesh.material).map(old=>{
    // At Pashupatinath the ghats and river embankments were still knit; they are stone steps and walls.
    const ghat=site==='pashupatinath'&&/^W_Knit_(?:StoneGrey|RiverBank)(?:\.\d+)?$/.test(old.name||'');
    if(!ghat&&!/^PBR_(?:Paving|Stone)(?:\.\d+)?$|^W_Knit_DurbarPave(?:\.\d+)?$/.test(old.name||''))return old;
    if(replacements.has(old))return replacements.get(old);
    const stone=/^PBR_Stone/.test(old.name);
    const material=stone?old.clone():new Material({name:site+'_AshlarPaving',color:'#aaa397',roughness:.96,metalness:0});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vHeritageFloor;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','vHeritageFloor=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='varying vec3 vHeritageFloor;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float groundNormalMask=smoothstep(.90,.98,abs(normalize(cross(dFdx(vHeritageFloor),dFdy(vHeritageFloor))).y));
        vec3 masonryWorldNormal=normalize(cross(dFdx(vHeritageFloor),dFdy(vHeritageFloor)));
        float wallNormalMask=1.0-smoothstep(.03,.10,abs(masonryWorldNormal.y));
        vec3 masonryViewNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        normal=normalize(mix(normal,masonryViewNormal,max(groundNormalMask,wallNormalMask)));
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 masonryN=abs(normalize(cross(dFdx(vHeritageFloor),dFdy(vHeritageFloor))));
        float wallMask=1.0-smoothstep(.03,.10,masonryN.y);
        vec2 wallPlane=masonryN.x>masonryN.z?vHeritageFloor.zy:vHeritageFloor.xy;
        vec2 p=mix(vHeritageFloor.xz/vec2(.050,.0333333),wallPlane/vec2(.050,.020),wallMask);p.x+=mod(floor(p.y),2.0)*.5;
        vec2 cell=floor(p),edge=min(fract(p),1.0-fract(p)),pixel=max(fwidth(p),vec2(.0001));
        float grain=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
        vec2 seams=smoothstep(vec2(.012)-pixel,vec2(.012)+pixel,edge);
        float mortar=min(seams.x,seams.y),fade=1.0-smoothstep(.25,.8,max(pixel.x,pixel.y));
        float course=mix(.98,mix(.80,.95+grain*.08,mortar),fade);
        float horizontal=smoothstep(.90,.98,abs(normalize(cross(dFdx(vHeritageFloor),dFdy(vHeritageFloor))).y));
        float riverfront=${site==='pashupatinath'?'1.0':'0.0'}*step(343.0,vHeritageFloor.x)*step(vHeritageFloor.x,357.0)*step(-62.0,vHeritageFloor.z)*step(vHeritageFloor.z,-43.0)*(1.0-smoothstep(.01,.08,vHeritageFloor.y));
        float damp=riverfront*(1.0-smoothstep(-.60,-.12,vHeritageFloor.y));
        vec3 dryStone=mix(vec3(.40,.38,.34),vec3(.255,.245,.225),riverfront);
        diffuseColor.rgb=mix(diffuseColor.rgb,dryStone*course*(1.0-.34*damp),max(horizontal,wallMask));
        roughnessFactor=mix(roughnessFactor,.42,damp*.85);
      `);
    };
    material.customProgramCacheKey=()=>site+'-ashlar-floor-v4-'+(stone?'stone':'paving');replacements.set(old,material);return material;
  });mesh.material=array?materials:materials[0];});
}
