import {a_ as SphereGeometry, B as BufferGeometry, F as Float32BufferAttribute, a0 as InstancedBufferAttribute, af as MeshStandardMaterial} from './assets/three-BRjHDDbF.js';

// One instanced draw call per flock, with solid bodies and shoulder-hinged wings.
export function createPigeonModel(count, scale = 1) {
  const positions = [], normals = [], colors = [], wings = [];
  const add = (size, center, color, wing = 0) => {
    const g = new SphereGeometry(1, 12, 8).scale(...size).translate(...center).toNonIndexed();
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i)*scale, p.getY(i)*scale, p.getZ(i)*scale);
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      colors.push(...color); wings.push(wing);
    }
    g.dispose();
  };
  add([.032,.022,.022], [0,.032,0], [.29,.32,.36]);
  add([.015,.023,.015], [.023,.051,0], [.19,.28,.26]);
  add([.017,.017,.016], [.034,.065,0], [.26,.29,.33]);
  add([.012,.004,.005], [.052,.063,0], [.16,.15,.14]);
  add([.025,.005,.016], [-.039,.028,0], [.16,.18,.21]);
  for (const sign of [-1,1]) {
    add([.026,.009,.041], [-.007,.038,sign*.035], [.23,.26,.30], sign);
    // Two dark wing bars and rounded primary feather tips define a pigeon silhouette.
    for (let stripe=0;stripe<2;stripe++) add([.003,.0025,.026],[-.014+stripe*.011,.046,sign*.038],[.10,.12,.15],sign);
    for (let feather=0;feather<5;feather++) add([.012,.0045,.023],[-.027+feather*.008,.037,sign*(.067-Math.abs(feather-2)*.002)],[.17,.19,.23],sign);
    add([.0025,.0025,.002], [.041,.070,sign*.014], [.025,.021,.018]);
    add([.002,.012,.002], [.003,.012,sign*.010], [.43,.20,.17]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals,3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors,3));
  geometry.setAttribute('aPigeonWing', new Float32BufferAttribute(wings,1));
  const phases = new Float32Array(count), flights = new Float32Array(count);
  for (let i=0;i<count;i++) phases[i]=Math.random()*Math.PI*2;
  geometry.setAttribute('aPigeonPhase',new InstancedBufferAttribute(phases,1));
  const flight = new InstancedBufferAttribute(flights,1);
  geometry.setAttribute('aPigeonFlight',flight);
  const time = {value:0};
  const material = new MeshStandardMaterial({vertexColors:true,roughness:.88});
  material.onBeforeCompile = shader => {
    shader.uniforms.uPigeonTime=time;
    shader.vertexShader = `uniform float uPigeonTime;
      attribute float aPigeonWing, aPigeonPhase, aPigeonFlight;
      float pigeonAngle(){return aPigeonWing * mix(-1.28, mix(0.12, sin(uPigeonTime*15.0+aPigeonPhase)*0.78, smoothstep(-0.2,0.5,sin(uPigeonTime*0.7+aPigeonPhase))), aPigeonFlight);}
      vec3 pigeonRotate(vec3 p){float a=pigeonAngle();return vec3(p.x,cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z);}
      `+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(abs(aPigeonWing)>0.5) objectNormal=pigeonRotate(objectNormal);');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if(abs(aPigeonWing)>0.5){vec3 pivot=vec3(0.,${.038*scale},aPigeonWing*${.008*scale});transformed=pigeonRotate(transformed-pivot)+pivot;}`);
  };
  material.customProgramCacheKey=()=>`pigeon-wings-v2-${scale}`;
  return {geometry,material,flight,time};
}
