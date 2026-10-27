// The Bagmati (and every *RiverWater surface): a still, mirror-flat knit surface read as wet paving.
// Silty grey-green monsoon-fed water instead, with small wind ripples and a slow downstream drift,
// the sky's sheen at grazing angles broken up by ripples that fade out with distance so they never shimmer.
// Chained onto any existing onBeforeCompile (the night-glow hook) rather than replacing it.
const NOISE=`float riverHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float riverNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(riverHash(i),riverHash(i+vec2(1,0)),f.x),mix(riverHash(i+vec2(0,1)),riverHash(i+vec2(1,1)),f.x),f.y);}
`;
const time={value:0},aarati={value:0},lamps={value:new Float32Array(9)};let ticking=false;
export function setRiverAaratiLights(positions,amount){lamps.value.set(positions);aarati.value=amount;}
function tick(now){time.value=now/1000;requestAnimationFrame(tick);}
export const RIVER_PATTERN=/^(?:W_)?Knit_RiverWater(?:\.\d+)?$/;
export function riverWaterParameters(){return {color:'#4f5443',roughness:.16,metalness:0,envMapIntensity:.9};}
export function finishRiverWater(root){
  const seen=new Set();
  root.traverse(node=>{if(!node.isMesh)return;for(const material of [].concat(node.material)){
    if(!material||seen.has(material)||!RIVER_PATTERN.test(material.name||'')||material.userData.river)continue;seen.add(material);
    const p=riverWaterParameters();
    material.color?.set(p.color);material.roughness=p.roughness;material.metalness=p.metalness;material.envMapIntensity=p.envMapIntensity;
    material.emissive?.setRGB(.012,.016,.014);
    material.userData.river='20261026';material.userData.detail=undefined;   // no knit pattern on water
    const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.bind(material);
    material.onBeforeCompile=(shader,renderer)=>{
      previous?.call(material,shader,renderer);
      shader.uniforms.uRiverTime=time;shader.uniforms.uRiverLamps=lamps;shader.uniforms.uRiverAarati=aarati;
      shader.vertexShader='varying vec3 vRiverW;\n'+shader.vertexShader.replace('#include <project_vertex>','vRiverW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='uniform float uRiverTime; uniform float uRiverAarati; uniform vec3 uRiverLamps[3]; vec3 riverNormalW;\nvarying vec3 vRiverW;\n'+NOISE+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {
          // 1 unit = 12 m. Two octaves of drifting value noise (about 1 m and 3 m across): irregular wind
          // ripples rather than the diamond grid of summed plane waves. Fades out where a cell is under ~2 px.
          vec2 q=vRiverW.xz;float t=uRiverTime;vec2 flow=vec2(.6,-.8)*.004*t;
          float px=length(fwidth(q));float e=.004;
          vec2 g=vec2(0.0);
          for(int o=0;o<2;o++){
            float f=o==0?12.0:34.0;float amp=(o==0?.035:.018)*(1.0-smoothstep(.3,1.0,px*f*2.0));
            vec2 p=(q+flow*(o==0?1.0:1.7))*f+float(o)*17.3;
            float c=riverNoise(p),cx=riverNoise(p+vec2(e*f,0.0)),cz=riverNoise(p+vec2(0.0,e*f));
            g+=vec2(cx-c,cz-c)/(e)*amp/f;
          }
          vec3 wn=normalize(vec3(-g.x,1.0,-g.y));riverNormalW=wn;
          vec3 geomW=normalize(cross(dFdx(vRiverW),dFdy(vRiverW)));
          float flat_=smoothstep(.85,.97,abs(geomW.y));
          normal=normalize(mix(normal,normalize((viewMatrix*vec4(wn,0.0)).xyz),flat_));
        }`)
        .replace('#include <color_fragment>',`#include <color_fragment>
        {
          // silt streaks along the current
          float s=sin(dot(vRiverW.xz,vec2(9.,23.))+sin(vRiverW.x*3.1)*1.7-uRiverTime*.15)*.5+.5;
          diffuseColor.rgb*=mix(.9,1.08,s);
        }`)
        .replace('#include <opaque_fragment>',`// Analytic lamp highlights on the same rippled normal. No constant glow:
        // changing the view or turning the ceremony off removes the highlights.
        {
          if(uRiverAarati>.001){
          vec3 V=normalize(cameraPosition-vRiverW);
          for(int lamp=0;lamp<3;lamp++){
            vec3 delta=uRiverLamps[lamp]-vRiverW;
            vec3 H=normalize(normalize(delta)+V+vec3(.000001));
            float spec=pow(max(dot(riverNormalW,H),0.0),140.0);
            float flicker=.9+.1*sin(uRiverTime*8.0+float(lamp)*2.1);
            outgoingLight+=vec3(1.0,.51,.16)*spec*uRiverAarati*flicker*2.2/(1.0+dot(delta,delta));
          }
        }
        }
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=>(previousKey?previousKey():'')+'|river-v3-lamp-highlights';
    material.needsUpdate=true;
  }});
  if(!ticking&&typeof requestAnimationFrame==='function'){ticking=true;requestAnimationFrame(tick);}
}
