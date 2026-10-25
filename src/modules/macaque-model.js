import {a_ as SphereGeometry,B as BufferGeometry,F as Float32BufferAttribute,a0 as InstancedBufferAttribute,af as Material} from './assets/three-BRjHDDbF.js';

export function createMacaqueModel(count){
  const positions=[],normals=[],colors=[],parts=[];
  const fur=[.27,.19,.12],light=[.38,.29,.20],face=[.52,.30,.26],dark=[.07,.05,.035];
  function ellipsoid(size,center,color,part=0,segments=10){
    const source=new SphereGeometry(1,segments,8).scale(...size).translate(...center);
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
    ellipsoid([.002,.002,.002],[.037,.061,sign*.006],dark,6);
    ellipsoid([.0045,.0018,.004],[.035,.065,sign*.006],fur,6);
    const front=sign<0?1:2,hind=sign<0?3:4;
    ellipsoid([.008,.010,.007],[.015,.035,sign*.013],fur,front);
    ellipsoid([.0055,.012,.005],[.020,.025,sign*.013],fur,front);
    ellipsoid([.004,.011,.004],[.024,.011,sign*.014],light,front);
    ellipsoid([.007,.003,.0045],[.028,.0035,sign*.014],face,front);
    ellipsoid([.011,.014,.009],[-.022,.026,sign*.011],fur,hind);
    ellipsoid([.006,.010,.005],[-.026,.014,sign*.013],light,hind);
    ellipsoid([.009,.004,.005],[-.020,.004,sign*.014],dark,hind);
  }
  // Short, tapering rhesus tail, with overlapping rounded sections.
  for(let i=0;i<9;i++){
    const u=i/8,r=.0038*(1-u*.76);
    ellipsoid([r*1.45,r,r],[-.027-u*.033,.036+.014*Math.sin(u*Math.PI*.85),.003*Math.sin(u*Math.PI)],fur,5,8);
  }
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
    shader.vertexShader=`uniform float uMacaqueTime; attribute float aMacaquePart,aMacaquePhase,aMacaqueWalk;
      float macaqueAngle(){float side=(aMacaquePart==1.0||aMacaquePart==4.0)?0.0:3.14159265;return sin(uMacaqueTime*9.0+aMacaquePhase+side)*0.38*aMacaqueWalk;}
      vec3 macaqueRotate(vec3 p,float a){return vec3(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y,p.z);}
      `+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(aMacaquePart>0.5&&aMacaquePart<4.5)objectNormal=macaqueRotate(objectNormal,macaqueAngle());`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(aMacaquePart>0.5&&aMacaquePart<4.5){vec3 pivot=vec3(aMacaquePart<2.5?0.015:-0.022,0.034,0.0);transformed=macaqueRotate(transformed-pivot,macaqueAngle())+pivot;}
      if(aMacaquePart>4.5&&aMacaquePart<5.5)transformed.z+=sin(uMacaqueTime*1.4+aMacaquePhase)*0.003*(1.0-smoothstep(-0.060,-0.027,position.x));
      if(aMacaquePart>5.5)transformed.z+=sin(uMacaqueTime*0.65+aMacaquePhase)*0.0015*(1.0-aMacaqueWalk);
      transformed.y+=abs(sin(uMacaqueTime*9.0+aMacaquePhase))*0.0012*aMacaqueWalk;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb *= 0.98;
    `);
  };
  material.customProgramCacheKey=()=> 'rhesus-macaque-v1';
  return{geometry,material,time,walk};
}
