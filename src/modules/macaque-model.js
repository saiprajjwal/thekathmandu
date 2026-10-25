import {a_ as SphereGeometry,B as BufferGeometry,F as Float32BufferAttribute,a0 as InstancedBufferAttribute,af as Material} from './assets/three-BRjHDDbF.js';

export function createMacaqueModel(count){
  const positions=[],normals=[],colors=[],parts=[];
  const fur=[.27,.19,.12],light=[.38,.29,.20],face=[.52,.30,.26],dark=[.07,.05,.035];
  function ellipsoid(size,center,color,part=0,segments=14){
    const source=new SphereGeometry(1,segments,Math.max(10,Math.round(segments*.65))).scale(...size).translate(...center);
    const g=source.toNonIndexed(),p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(...color);parts.push(part);}
    source.dispose();g.dispose();
  }
  ellipsoid([.026,.019,.016],[-.005,.036,0],fur,0,16);
  ellipsoid([.016,.016,.014],[.013,.042,0],light,0,14);
  ellipsoid([.013,.015,.013],[.024,.058,0],fur,6,16);
  ellipsoid([.008,.011,.010],[.034,.056,0],face,6,14);
  ellipsoid([.008,.005,.008],[.039,.051,0],face,6,12);
  ellipsoid([.003,.002,.004],[.045,.055,0],dark,6);
  for(const sign of [-1,1]){
    ellipsoid([.004,.007,.005],[.022,.060,sign*.0135],face,6);
    ellipsoid([.002,.002,.002],[.037,.061,sign*.006],dark,7);
    ellipsoid([.0015,.001,.001],[.046,.055,sign*.0025],dark,6,10);
    ellipsoid([.002,.0045,.003],[.023,.060,sign*.016],light,6,12);
    ellipsoid([.0045,.0018,.004],[.035,.065,sign*.006],fur,6);
    const front=sign<0?1:2,hind=sign<0?3:4;
    ellipsoid([.008,.010,.007],[.015,.035,sign*.013],fur,front);
    ellipsoid([.0055,.012,.005],[.020,.025,sign*.013],fur,front);
    ellipsoid([.004,.011,.004],[.024,.011,sign*.014],light,front);
    ellipsoid([.007,.003,.0045],[.028,.0035,sign*.014],face,front);
    for(let finger=0;finger<3;finger++)ellipsoid([.0035,.0013,.001],[.034,.0027,sign*.014+(finger-1)*.0022],face,front,10);
    ellipsoid([.011,.014,.009],[-.022,.026,sign*.011],fur,hind);
    ellipsoid([.006,.010,.005],[-.026,.014,sign*.013],light,hind);
    ellipsoid([.009,.004,.005],[-.020,.004,sign*.014],dark,hind);
  }
  // A continuous short rhesus tail replaces disconnected shrinking spheres.
  const rings=18,sides=10,tail=[];
  for(let j=0;j<=rings;j++){
    const u=j/rings,center=[-.027-u*.033,.036+.014*Math.sin(u*Math.PI*.85),.003*Math.sin(u*Math.PI)],r=.0038*(1-u*.84);
    const tangent=[-.033,.014*Math.PI*.85*Math.cos(u*Math.PI*.85),.003*Math.PI*Math.cos(u*Math.PI)],length=Math.hypot(...tangent);tangent.forEach((v,i)=>tangent[i]/=length);
    const a=[-tangent[1],tangent[0],0],al=Math.hypot(...a);a.forEach((v,i)=>a[i]/=al);const b=[-tangent[2]*a[1],tangent[2]*a[0],tangent[0]*a[1]-tangent[1]*a[0]];
    tail.push(Array.from({length:sides},(_,k)=>{const angle=k/sides*Math.PI*2,n=a.map((v,i)=>v*Math.cos(angle)+b[i]*Math.sin(angle));return{p:center.map((v,i)=>v+n[i]*r),n};}));
  }
  for(let j=0;j<rings;j++)for(let k=0;k<sides;k++)for(const ids of [[[j,k],[j+1,(k+1)%sides],[j+1,k]],[[j,k],[j,(k+1)%sides],[j+1,(k+1)%sides]]])for(const [a,b]of ids){positions.push(...tail[a][b].p);normals.push(...tail[a][b].n);colors.push(...fur);parts.push(5);}
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('aMacaquePart',new Float32BufferAttribute(parts,1));
  const phase=new InstancedBufferAttribute(new Float32Array(count),1),walk=new InstancedBufferAttribute(new Float32Array(count),1);
  for(let i=0;i<count;i++)phase.setX(i,Math.random()*Math.PI*2);
  geometry.setAttribute('aMacaquePhase',phase);geometry.setAttribute('aMacaqueWalk',walk);
  const time={value:0},material=new Material({name:'RhesusMacaque_Fur',vertexColors:true,roughness:.94,metalness:0});
  material.onBeforeCompile=shader=>{
    shader.uniforms.uMacaqueTime=time;
    shader.vertexShader=`varying vec3 vMacaqueFur; uniform float uMacaqueTime; attribute float aMacaquePart,aMacaquePhase,aMacaqueWalk;
      float macaqueLook(){return sin(uMacaqueTime*.55+aMacaquePhase)*.18*(1.0-aMacaqueWalk);}
      vec3 macaqueHead(vec3 p,float a){return vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);}
      float macaqueAngle(){float side=(aMacaquePart==1.0||aMacaquePart==4.0)?0.0:3.14159265;return sin(uMacaqueTime*9.0+aMacaquePhase+side)*0.38*aMacaqueWalk;}
      float macaqueFlex(){return max(0.0,sin(uMacaqueTime*9.0+aMacaquePhase+((aMacaquePart==1.0||aMacaquePart==4.0)?0.0:3.14159265)))*.40*aMacaqueWalk;}
      vec3 macaqueRotate(vec3 p,float a){return vec3(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y,p.z);}
      `+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(aMacaquePart>0.5&&aMacaquePart<4.5)objectNormal=macaqueRotate(objectNormal,macaqueAngle()+macaqueFlex()*(1.0-smoothstep(.014,.022,position.y)));
      if(aMacaquePart>5.5)objectNormal=macaqueHead(objectNormal,macaqueLook());`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(aMacaquePart>0.5&&aMacaquePart<4.5){vec3 pivot=vec3(aMacaquePart<2.5?0.015:-0.022,0.034,0.0);vec3 joint=vec3(aMacaquePart<2.5?.020:-.026,.020,position.z);float lower=1.0-smoothstep(.014,.022,position.y);transformed=mix(transformed,macaqueRotate(transformed-joint,macaqueFlex())+joint,lower);transformed=macaqueRotate(transformed-pivot,macaqueAngle())+pivot;}
      if(aMacaquePart>4.5&&aMacaquePart<5.5)transformed.z+=sin(uMacaqueTime*1.4+aMacaquePhase)*0.003*(1.0-smoothstep(-0.060,-0.027,position.x));
      if(aMacaquePart>6.5){float blink=pow(max(0.0,sin(uMacaqueTime*.85+aMacaquePhase)),48.0);transformed.y=.061+(transformed.y-.061)*(1.0-.85*blink);}
      if(aMacaquePart>5.5){vec3 pivot=vec3(.018,.046,0.0);transformed=macaqueHead(transformed-pivot,macaqueLook())+pivot;}
      float settle=(1.0-aMacaqueWalk)*(.5+.5*sin(aMacaquePhase));
      transformed.y*=1.0-.08*settle;vMacaqueFur=position;
      transformed.y+=abs(sin(uMacaqueTime*9.0+aMacaquePhase))*0.0012*aMacaqueWalk;
    `);
    shader.fragmentShader="varying vec3 vMacaqueFur;\n"+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float furGrain=sin(vMacaqueFur.x*310.0)*sin(vMacaqueFur.y*275.0)*sin(vMacaqueFur.z*285.0);
      diffuseColor.rgb *= 0.98+furGrain*.025;
    `);
  };
  material.customProgramCacheKey=()=> 'rhesus-macaque-v3';
  return{geometry,material,time,walk};
}
