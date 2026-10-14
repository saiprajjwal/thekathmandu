import * as THREE from 'three';

// Shared shader uniforms (time of day, weather) used by every patched material.
export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uDay: { value: 1 },
  uWet: { value: 0 },
};

const COMMON_VERT = /* glsl */`
varying vec3 vWPos;
varying vec3 vWN;
`;
const WORLD_VERT = /* glsl */`
{
  vec4 wp = vec4(transformed, 1.0);
  vec3 wn = objectNormal;
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    wn = mat3(instanceMatrix) * wn;
  #endif
  vWPos = (modelMatrix * wp).xyz;
  vWN = normalize(mat3(modelMatrix) * wn);
}
`;
const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
`;

function patch(mat, key, fn) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    fn(sh);
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
}

const header = (sh, extraFrag = '') => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + COMMON_VERT)
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD_VERT);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>',
    '#include <common>\n' + COMMON_VERT + 'uniform float uTime; uniform float uNight; uniform float uDay; uniform float uWet;\n' + NOISE + extraFrag);
};


const WET_FRAG = /* glsl */`
  {
    float up = smoothstep(0.6, 0.95, vWN.y);
    float pud = smoothstep(0.55, 0.75, vnoise(vWPos.xz * 0.9) * 0.7 + vnoise(vWPos.xz * 3.1) * 0.3);
    float w = uWet * up;
    diffuseColor.rgb *= 1.0 - 0.38 * w - 0.15 * w * pud;
    roughnessFactor = mix(roughnessFactor, mix(0.22, 0.03, pud), w);
  }
`;
const injectWet = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + WET_FRAG);
};

/** Roads, plazas, ground: darken and turn glossy (with puddles) when wet. */
export function patchGround(mat) {
  patch(mat, 'ground', (sh) => { header(sh); injectWet(sh); });
}

/** Building walls: dark glass windows by day, randomly lit warm windows at night.
 *  opts.lod: instanced city-LOD boxes (per-instance ground height + roof colour, hidden inside detailed zones). */
export function patchBuilding(mat, opts = {}) {
  const lod = !!opts.lod;
  patch(mat, lod ? 'bld-lod' : 'bld', (sh) => {
    if (lod) {
      sh.uniforms.uHide = opts.hide;
      sh.uniforms.uHideCount = opts.hideCount;
    }
    header(sh, lod ? 'varying float vBase; varying float vRoof; uniform vec4 uHide[12]; uniform int uHideCount;\n' : '');
    if (lod) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aBase; attribute float aRoof; varying float vBase; varying float vRoof;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBase = aBase; vRoof = aRoof;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for (int i = 0; i < 12; i++) { if (i >= uHideCount) break; vec4 r = uHide[i];
          if (vWPos.x > r.x && vWPos.x < r.z && vWPos.z > r.y && vWPos.z < r.w) discard; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        if (vWN.y > 0.6) diffuseColor.rgb = mix(vec3(0.50, 0.49, 0.46), vec3(0.50, 0.24, 0.17), vRoof) * (0.85 + 0.3 * h21(floor(vWPos.xz * 3.0)));`);
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      #include <emissivemap_fragment>
      {
        diffuseColor.rgb *= 1.0 - 0.14 * uWet;
        float gy = ${lod ? 'vBase' : '0.0'};
        float ly = vWPos.y - gy;
        float wall = 1.0 - smoothstep(0.25, 0.45, abs(vWN.y));
        vec2 dirXZ = normalize(vWN.xz + 1e-5);
        float along = dot(vWPos.xz, vec2(-dirXZ.y, dirXZ.x));
        vec2 cellSize = vec2(0.36, 0.42);
        vec2 q = vec2(along, ly - 0.12) / cellSize;
        vec2 cell = floor(q); vec2 f = fract(q);
        float win = step(0.22, f.x) * step(f.x, 0.78) * step(0.30, f.y) * step(f.y, 0.82);
        win *= wall * step(0.30, ly);
        float r = h21(cell + floor(vWPos.xz * 0.05) * 17.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.38 + vec3(0.02, 0.03, 0.04), win * 0.75 * uDay);
        float lit = step(0.74, r) * win;
        vec3 warm = mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.85, 0.6), h21(cell * 3.1));
        totalEmissiveRadiance += warm * lit * uNight * (1.3 + 1.4 * h21(cell + 7.0));
        float shop = wall * (1.0 - smoothstep(0.05, 0.32, ly)) * step(0.02, ly);
        totalEmissiveRadiance += vec3(1.0, 0.7, 0.4) * shop * uNight * 0.55 * step(0.35, h21(floor(vec2(along * 1.4, 0.0))));
      }
    `);
  });
}

/** Temples and monuments: soft warm architectural up-lighting at night. */
export function patchLandmark(mat) {
  patch(mat, 'lmk', (sh) => {
    header(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      #include <emissivemap_fragment>
      {
        float up = 1.0 - smoothstep(0.0, 5.5, vWPos.y);
        float side = 0.55 + 0.45 * (1.0 - abs(vWN.y));
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * up * side * uNight * 1.8;
      }
    `);
  });
}

/** Lamps, sign glow: emissive only at night. */
export function patchNightGlow(mat, strength = 3) {
  const base = mat.emissive ? mat.emissive.clone() : new THREE.Color(0, 0, 0);
  if (base.getHex() === 0) base.set(0xffc27a);
  mat.emissive = base;
  patch(mat, 'glow' + strength, (sh) => {
    header(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n totalEmissiveRadiance *= uNight * ${strength.toFixed(1)};`);
  });
}

/** Prayer flags / bunting: gentle wind flutter in the vertex shader. */
export function patchFlag(mat) {
  mat.side = THREE.DoubleSide;
  patch(mat, 'flag', (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', /* glsl */`
        #include <begin_vertex>
        // zone meshes are quantized: local units are scaled by the node transform, so the
        // flutter offset is defined in world units and converted back into local space
        vec4 wp0 = modelMatrix * vec4(position, 1.0);
        float ph = wp0.x * 3.1 + wp0.z * 2.3;
        vec3 wDisp = vec3(sin(uTime * 3.7 + ph * 1.3) * 0.006, sin(uTime * 5.0 + ph) * 0.008, 0.0);
        transformed += inverse(mat3(modelMatrix)) * wDisp;
      `);
  });
}

/** Valley terrain: fields, terraces, forest and rock by height/slope + soft urban fabric (placeholder
 *  for zones that are not streamed yet). */
export function patchTerrain(mat, urban) {
  mat.color.set(0xffffff);
  const holes = { uHole: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uHoleCount: { value: 0 } };
  patch(mat, 'terrain', (sh) => {
    sh.uniforms.uUrban = { value: urban };
    sh.uniforms.uHole = holes.uHole; sh.uniforms.uHoleCount = holes.uHoleCount;
    header(sh, `uniform vec4 uUrban[${urban.length}];\nuniform vec4 uHole[4]; uniform int uHoleCount;\n`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`
      #include <color_fragment>
      for (int i = 0; i < 4; i++) { if (i >= uHoleCount) break; vec4 r = uHole[i];
        if (vWPos.x > r.x && vWPos.x < r.z && vWPos.z > r.y && vWPos.z < r.w) discard; }
      {
        float h = vWPos.y;
        float slope = 1.0 - clamp(vWN.y, 0.0, 1.0);
        float n1 = vnoise(vWPos.xz * 0.018);
        float n2 = vnoise(vWPos.xz * 0.11);
        vec3 fields  = mix(vec3(0.33, 0.40, 0.17), vec3(0.47, 0.44, 0.24), n1);
        fields = mix(fields, fields * vec3(1.12, 1.05, 0.85), step(0.55, n2) * 0.5);
        vec3 forest = mix(vec3(0.10, 0.19, 0.09), vec3(0.16, 0.24, 0.12), n2);
        vec3 rock   = vec3(0.36, 0.33, 0.29);
        vec3 c = mix(fields, forest, smoothstep(10.0, 34.0, h + n1 * 10.0));
        c = mix(c, rock, smoothstep(0.62, 0.86, slope));
        float u = 0.0;
        for (int i = 0; i < ${urban.length}; i++) {
          float d = distance(vWPos.xz, uUrban[i].xy);
          float edge = vnoise(vWPos.xz * 0.012 + float(i) * 7.0) * 0.8 + vnoise(vWPos.xz * 0.05) * 0.35;
          u = max(u, (1.0 - smoothstep(uUrban[i].z * 0.25, uUrban[i].z * 1.1, d * (0.75 + edge))) * uUrban[i].w);
        }
        u *= 1.0 - smoothstep(8.0, 22.0, h);
        vec2 blk = fract(vWPos.xz / vec2(2.6, 2.2) + vnoise(vWPos.xz * 0.05) * 0.6);
        float street = 1.0 - step(0.12, blk.x) * step(0.12, blk.y);
        vec3 roofs = mix(vec3(0.64, 0.57, 0.50), vec3(0.47, 0.40, 0.35), vnoise(vWPos.xz * 0.9));
        roofs = mix(roofs, vec3(0.70, 0.40, 0.30), step(0.82, vnoise(vWPos.xz * 1.7)) * 0.6);
        vec3 city = mix(roofs, vec3(0.30, 0.29, 0.28), street * 0.8);
        c = mix(c, city, u * 0.85);
        diffuseColor.rgb = c * (1.0 - 0.25 * uWet);
      }
    `);
    injectWet(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      #include <emissivemap_fragment>
      {
        float u = 0.0;
        for (int i = 0; i < ${urban.length}; i++) {
          float d = distance(vWPos.xz, uUrban[i].xy);
          u = max(u, (1.0 - smoothstep(uUrban[i].z * 0.5, uUrban[i].z, d)) * uUrban[i].w);
        }
        float sparkle = step(0.93, h21(floor(vWPos.xz * 2.2)));
        totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * sparkle * u * uNight * 1.4 * (1.0 - smoothstep(8.0, 20.0, vWPos.y));
      }
    `);
  });  return holes;
}

/** Decide how to treat every material of a freshly loaded zone. */
export function prepareZoneMaterials(root) {
  const seen = new WeakSet();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const cat = (o.parent?.name || o.name).split('_r')[0];
    o.userData.category = cat;
    o.castShadow = cat === 'buildings' || cat === 'landmarks' || cat === 'detail';
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      if (seen.has(m)) return m;
      seen.add(m);
      m.flatShading = false;
      m.envMapIntensity = 0.6;
      const n = m.name || '';
      if (/Lamp_Glow|Glow|Fountain_Jet/.test(n)) patchNightGlow(m, 4);
      else if (/Glass_Window/.test(n)) patchNightGlow(m, 1.5);
      else if (/Knit_Flag/.test(n)) patchFlag(m); // prayer flags only (Cloth* is people's clothing)
      else if (cat === 'buildings' && !/Roof|Solar|Rail|WaterTank|Steel/.test(n)) patchBuilding(m);
      else if (cat === 'landmarks' && !/Water|Asphalt|Sidewalk|Grass|Pave|Floor/.test(n)) patchLandmark(m);
      else if (cat === 'ground' || /Asphalt|Pave|Sidewalk|Street|Floor/.test(n)) patchGround(m);
      if (/Water/.test(n)) { m.roughness = 0.12; m.metalness = 0.0; if (!/Glow/.test(n)) { m.emissive?.setRGB(0.05, 0.075, 0.11); patchNightGlow(m, 1.6); } } // water keeps a faint moonlit sheen at night
      if (/Gold|Bronze/.test(n)) { m.metalness = 0.55; m.roughness = 0.32; if (/Gold/.test(n)) { m.color.setRGB(0.95, 0.66, 0.18); m.emissive?.setRGB(0.16, 0.09, 0.0); } }
      return m;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}
