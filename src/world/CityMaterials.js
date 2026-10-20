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
    const kind = mat.userData.detail;
    if (kind) {
      if (!sh.fragmentShader.includes('varying vec3 vWPos')) header(sh);
      if (kind === 'bknit' || kind === 'bbrick') {
        const bp = mat.userData.bp;
        sh.uniforms.uBK = { value: new THREE.Vector4(bp.s, bp.b ?? 0.5, bp.m ?? 0.02, bp.bw ?? 0.5) };
        sh.uniforms.uBK2 = { value: new THREE.Vector4(bp.rh ?? 0.25, bp.c1 ?? 1.05, bp.c2 ?? 0.78, bp.m1 === 'MIX' ? 1 : 0) };
        sh.uniforms.uBMC = { value: new THREE.Vector3(...(bp.mc || [0.6, 0.58, 0.52])) };
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\n' + BLENDER_FUNCS)
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + (kind === 'bknit' ? BLENDER_KNIT : BLENDER_BRICK))
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BLENDER_BUMP);
      } else {
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + DETAIL[kind]);
      }
    }
  };
  mat.customProgramCacheKey = () => key + ':' + (mat.userData.detail || '');
  mat.userData.patched = true;
  mat.needsUpdate = true;
}

// ---------------------------------------------------------------- the Blender scene's own procedural materials
// Ported node-for-node from the master .blend: the "KnitPattern" triplanar chevron (world space, Z-up) that
// gives most surfaces their woven look, and the Brick Texture used for brick, stone paving and roof tiles,
// with the same scales, mortar and colour variation per material (public/data/blender-materials.json).
let BLENDER = {};
export function setBlenderMaterials(m) { BLENDER = m || {}; }
const BLENDER_FUNCS = /* glsl */`
uniform vec4 uBK; uniform vec4 uBK2; uniform vec3 uBMC;
float gBH = 0.0;
float bpp(float a, float b){ return abs(fract((a - b) / (b * 2.0)) * b * 2.0 - b); }
float knitK(float a, float b, float S){ float A = a * S, B = b * S * 1.35; float d = abs(fract(A) - 0.5);
  float h1 = bpp(d * 1.1 + B, 0.5) * 2.0, h2 = bpp(A, 0.5) * 2.0; return pow(max(h1 * h2, 1e-4), 0.6); }
float bhash(float n){ return fract(sin(n * 12.9898 + 78.233) * 43758.5453); }
`;
const BLENDER_KNIT = /* glsl */`
{
  vec3 P = vec3(vWPos.x, -vWPos.z, vWPos.y), N = normalize(vec3(vWN.x, -vWN.z, vWN.y));
  float S = uBK.x; vec3 w = pow(abs(N), vec3(4.0)); float t = w.x + w.y + w.z + 1e-5;
  float h = (knitK(P.y, P.z, S) * w.x + knitK(P.x, P.z, S) * w.y + knitK(P.x, P.y, S) * w.z) / t;
  float fw = length(fwidth(P * S)); float fade = 1.0 - smoothstep(0.18, 0.5, fw);
  h = mix(0.55, h, fade);
  diffuseColor.rgb = mix(diffuseColor.rgb * 0.55, diffuseColor.rgb * 1.05, h);
  gBH = h * fade;
}
`;
const BLENDER_BRICK = /* glsl */`
{
  vec3 P = vec3(vWPos.x, -vWPos.z, vWPos.y), N = normalize(vec3(vWN.x, -vWN.z, vWN.y));
  vec2 uv = (abs(N.z) < 0.5 ? vec2(P.x + P.y, P.z) : P.xy) * uBK.x;
  float bw = uBK.w, rh = uBK2.x, mo = uBK.z;
  float row = floor(uv.y / rh); float off = mod(row, 2.0) < 0.5 ? bw * 0.5 : 0.0;
  float bn = floor((uv.x + off) / bw); float x = uv.x + off - bw * bn, y = uv.y - rh * row;
  float tint = bhash(row * 157.0 + bn * 3.1);
  float md = min(min(x, y), min(bw - x, rh - y));
  float fw = max(fwidth(uv.x), fwidth(uv.y)); float fade = 1.0 - smoothstep(0.03, 0.12, fw);
  float mortar = (1.0 - smoothstep(mo - fw, mo + fw, md)) * fade + (1.0 - fade) * 0.12;
  vec3 c1 = uBK2.w > 0.5 ? vec3(uBK2.y) : diffuseColor.rgb * uBK2.y;
  vec3 c2 = diffuseColor.rgb * uBK2.z;
  vec3 bc = mix(c1, c2, mix(0.5, tint, fade));
  diffuseColor.rgb = mix(bc, uBMC, mortar);
  gBH = (1.0 - mortar) * fade;
}
`;
const BLENDER_BUMP = /* glsl */`
{
  float bh = gBH * uBK.y * 0.012;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  float dhx = dFdx(bh), dhy = dFdy(bh);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
  normal = normalize(abs(det) * normal - grad);
}
`;

// ---------------------------------------------------------------- procedural surface detail
// The Blender "Knit" materials export as flat colours; these bring back brick courses, roof tiles,
// wood grain, paving joints and weathering on plaster and stone, fading out with distance.
const DETAIL_HEAD = /* glsl */`
{
  vec3 dn = normalize(vWN); float dVert = 1.0 - smoothstep(0.35, 0.6, abs(dn.y));
  vec2 dDir = normalize(dn.xz + 1e-5); float dAlong = dot(vWPos.xz, vec2(-dDir.y, dDir.x));
  vec2 uvW = vec2(dAlong, vWPos.y), uvG = vWPos.xz;
  float dFade = 1.0 - smoothstep(5.0, 28.0, length(cameraPosition - vWPos));
  float det = 1.0;
`;
const DETAIL_TAIL = `  diffuseColor.rgb *= det;\n}\n`;
const DETAIL = {
  brick: DETAIL_HEAD + /* glsl */`
  vec2 b = uvW / vec2(0.024, 0.009); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), id = floor(b); vec2 w = fwidth(b) * 1.2;
  float lines = max(1.0 - smoothstep(0.07, 0.07 + w.y, f.y), 1.0 - smoothstep(0.035, 0.035 + w.x, f.x));
  float near = mix(0.84 + 0.3 * h21(id), 1.28, lines * 0.75);
  float far = 0.92 + 0.16 * vnoise(uvW * 3.0);
  det = mix(far, near, dFade * dVert) * (0.94 + 0.1 * vnoise(uvW * 0.8));
` + DETAIL_TAIL,
  roof: DETAIL_HEAD + /* glsl */`
  vec2 b = vec2(dAlong / 0.022, vWPos.y / 0.011); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), w = fwidth(b) * 1.2;
  float sl = smoothstep(0.25, 0.4, abs(dn.y)) * (1.0 - smoothstep(0.96, 0.995, abs(dn.y)));
  float lines = max(1.0 - smoothstep(0.12, 0.12 + w.y, f.y), (1.0 - smoothstep(0.03, 0.03 + w.x, f.x)) * 0.6);
  float near = mix(0.86 + 0.26 * h21(floor(b)), 0.62, lines);
  det = mix(0.9 + 0.2 * vnoise(uvG * 2.5), near, dFade * sl) * (0.95 + 0.1 * vnoise(uvG * 0.7));
` + DETAIL_TAIL,
  wood: DETAIL_HEAD + /* glsl */`
  float g = vnoise(vec2(dAlong * 160.0, vWPos.y * 6.0)) * 0.6 + vnoise(vec2(dAlong * 40.0, vWPos.y * 2.0)) * 0.4;
  det = mix(0.95, 0.75 + 0.45 * g, dFade);
` + DETAIL_TAIL,
  pave: DETAIL_HEAD + /* glsl */`
  vec2 b = uvG / vec2(0.05, 0.035); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), w = fwidth(b) * 1.2;
  float lines = max(1.0 - smoothstep(0.05, 0.05 + w.y, f.y), 1.0 - smoothstep(0.035, 0.035 + w.x, f.x));
  float near = mix(0.86 + 0.24 * h21(floor(b)), 0.7, lines);
  det = mix(0.93 + 0.14 * vnoise(uvG * 2.0), near, dFade * (1.0 - dVert)) * (0.92 + 0.14 * vnoise(uvG * 0.5));
` + DETAIL_TAIL,
  plaster: DETAIL_HEAD + /* glsl */`
  det = 0.9 + 0.1 * vnoise(uvW * 3.5) + 0.06 * vnoise(uvW * 22.0) * dFade;
  det -= 0.12 * smoothstep(0.55, 1.0, vnoise(vec2(dAlong * 28.0, vWPos.y * 1.2))) * dVert;   // rain streaks
` + DETAIL_TAIL,
  grass: DETAIL_HEAD + /* glsl */`
  det = 0.78 + 0.3 * vnoise(uvG * 5.0) + 0.14 * vnoise(uvG * 31.0) * dFade;
` + DETAIL_TAIL,
  generic: DETAIL_HEAD + /* glsl */`
  det = 0.93 + 0.12 * vnoise(vWPos.xz * 2.3 + vWPos.y * 3.1);
` + DETAIL_TAIL,
};

function detailKind(n) {
  if (/Water|Glass|Glow|Gold|Bronze|Flag|Cloth|Skin|Hair|Lamp|Silver|Brass|Sign|Helmet|Tire|Chrome|Metal/.test(n)) return null;
  if (/Brick/.test(n)) return 'brick';
  if (/Roof|Tin|Slate/.test(n)) return 'roof';
  if (/Wood|Bark|Pyre/.test(n)) return 'wood';
  if (/Pave|DharaFloor|Sidewalk|DurbarPave/.test(n)) return 'pave';
  if (/Grass|Forest|Park|Terrain|CityGround|Earth|RiverBank|Terraces/.test(n)) return 'grass';
  if (/Plaster|Stone|White|Cream|Facade|Concrete|Stupa|Palace|Gate|Mustard|Babar|Bishal|PaleGreen|Yellow|NHP|Dharahara|Stele/.test(n)) return 'plaster';
  return 'generic';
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
// old towns (three.js x, z, radius): their streets are brick and stone paving, not asphalt
const OLD_STREETS = /* glsl */`
  {
    // old towns (three.js x, z, radius): Kathmandu, Patan, Bhaktapur (Durbar Sq./Taumadhi and Dattatreya), Thimi, Kirtipur
    vec3 ot[9] = vec3[9](vec3(5.0, -2.0, 11.0), vec3(156.0, 284.0, 12.0), vec3(1005.0, 298.0, 20.0), vec3(38.0, -24.0, 14.0),
      vec3(1045.0, 288.0, 22.0), vec3(1068.0, 281.0, 12.0), vec3(652.0, 256.0, 14.0), vec3(655.0, 226.0, 16.0), vec3(-240.0, 238.0, 22.0));
    float k = 0.0;
    for (int i = 0; i < 9; i++) k = max(k, 1.0 - smoothstep(ot[i].z * 0.8, ot[i].z, distance(vWPos.xz, ot[i].xy)));
    if (k > 0.0) {
      vec2 q = vWPos.xz * vec2(30.0, 60.0); q.x += floor(q.y) * 0.5;
      vec2 f = fract(q); float joint = max(step(f.x, 0.07), step(f.y, 0.12));
      vec3 brick = vec3(0.56, 0.33, 0.25) * (0.85 + 0.25 * h21(floor(q)));
      brick = mix(brick, vec3(0.45, 0.4, 0.36), joint);
      brick = mix(brick, vec3(0.5, 0.36, 0.3), clamp(fwidth(q.x) * 0.5, 0.0, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, brick, k);
    }
  }
`;

export function patchGround(mat) {
  const road = /Asphalt|Street|Road/.test(mat.name || '');
  patch(mat, road ? 'ground-road' : 'ground', (sh) => {
    header(sh); injectWet(sh);
    if (road) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + OLD_STREETS);
  });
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
  const holes = { uHole: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector4()) }, uHoleCount: { value: 0 },
    // built-up mask from the real houses and roads (pipeline/build_urban_tex.py); until it loads, the circles
    uUrbanTex: { value: null }, uUrbanBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uUrbanOn: { value: 0 } };
  patch(mat, 'terrain', (sh) => {
    sh.uniforms.uUrban = { value: urban };
    sh.uniforms.uHole = holes.uHole; sh.uniforms.uHoleCount = holes.uHoleCount;
    sh.uniforms.uUrbanTex = holes.uUrbanTex; sh.uniforms.uUrbanBox = holes.uUrbanBox; sh.uniforms.uUrbanOn = holes.uUrbanOn;
    header(sh, `uniform vec4 uUrban[${urban.length}];\nuniform vec4 uHole[8]; uniform int uHoleCount;\nuniform sampler2D uUrbanTex; uniform vec4 uUrbanBox; uniform float uUrbanOn;\n`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`
      #include <color_fragment>
      for (int i = 0; i < 8; i++) { if (i >= uHoleCount) break; vec4 r = uHole[i];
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
        if (uUrbanOn > 0.5) {
          // the real built-up ground: packed earth, concrete and brick dust under and between the houses
          vec2 uv = (vWPos.xz - uUrbanBox.xy) / (uUrbanBox.zw - uUrbanBox.xy);
          u = texture2D(uUrbanTex, uv).r;
          u = smoothstep(0.14, 0.75, u + (vnoise(vWPos.xz * 0.35) - 0.5) * 0.25);
          vec3 ground = mix(vec3(0.56, 0.52, 0.47), vec3(0.47, 0.44, 0.40), vnoise(vWPos.xz * 0.6));
          ground = mix(ground, vec3(0.58, 0.45, 0.36), step(0.7, vnoise(vWPos.xz * 1.3)) * 0.35);
          ground = mix(ground, fields * 0.9, step(0.8, vnoise(vWPos.xz * 0.8 + 3.0)) * 0.6);   // kitchen gardens and plots
          c = mix(c, ground, u * 0.9);
        } else {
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
        }
        diffuseColor.rgb = c * (1.0 - 0.25 * uWet);
      }
    `);
    injectWet(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      #include <emissivemap_fragment>
      {
        float u = 0.0;
        if (uUrbanOn > 0.5) u = texture2D(uUrbanTex, (vWPos.xz - uUrbanBox.xy) / (uUrbanBox.zw - uUrbanBox.xy)).r * 0.5;
        else for (int i = 0; i < ${urban.length}; i++) {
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
// generic houses and their rooftop props from the Blender scene: drawn by the city house layer instead
const GENERIC = /^W_(Fill_|Knit_WaterTank|Roof_Solar|Roof_Steel|Roof_Rail)/;

export function prepareZoneMaterials(root) {
  const seen = new WeakSet();
  const drop = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    if ((o.parent?.name || o.name).startsWith('buildings') && [].concat(o.material).every((m) => GENERIC.test(m.name || ''))) { drop.push(o); return; }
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
      const bp = BLENDER[n.replace(/^W_/, '')];
      if (bp) { m.userData.detail = bp.k === 'brick' ? 'bbrick' : 'bknit'; m.userData.bp = bp; }
      else m.userData.detail = detailKind(n);
      if (/Lamp_Glow|Glow|Fountain_Jet/.test(n)) patchNightGlow(m, 4);
      else if (/Glass_Window/.test(n)) patchNightGlow(m, 1.5);
      else if (/Knit_Flag/.test(n)) patchFlag(m); // prayer flags only (Cloth* is people's clothing)
      else if (cat === 'buildings' && !/Roof|Solar|Rail|WaterTank|Steel/.test(n)) patchBuilding(m);
      else if (cat === 'landmarks' && !/Water|Asphalt|Sidewalk|Grass|Pave|Floor/.test(n)) patchLandmark(m);
      else if (cat === 'ground' || /Asphalt|Pave|Sidewalk|Street|Floor/.test(n)) patchGround(m);
      if (/Water/.test(n)) { m.roughness = 0.12; m.metalness = 0.0; if (!/Glow/.test(n)) { m.emissive?.setRGB(0.05, 0.075, 0.11); patchNightGlow(m, 1.6); } } // water keeps a faint moonlit sheen at night
      if (m.userData.detail && !m.userData.patched) patch(m, 'det', () => {});
      if (/Gold|Bronze/.test(n)) { m.metalness = 0.55; m.roughness = 0.32; if (/Gold/.test(n)) { m.color.setRGB(0.95, 0.66, 0.18); m.emissive?.setRGB(0.16, 0.09, 0.0); } }
      return m;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); }
}

/**
 * Hero assets of the realism pass (pipeline job "hero"): photo-scanned PBR materials with real UVs, kept as
 * exported. They only get shadows, the environment light and the night glow of windows and lamps.
 */
export function prepareHeroMaterials(root) {
  const seen = new WeakSet();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.category = 'landmarks';
    o.userData.hero = true;
    o.castShadow = true; o.receiveShadow = true;
    for (const m of [].concat(o.material)) {
      if (seen.has(m)) continue;
      seen.add(m);
      const n = m.name || '';
      m.envMapIntensity = 1.0;
      if (m.transparent && !/Glass/.test(n)) {
        // MakeHuman figures export every material as alpha BLEND: draw opaque, cut out hair and lashes
        m.transparent = false; m.depthWrite = true;
        m.alphaTest = /hair|braid|bun|brow|lash/i.test(n) ? 0.4 : 0;
        if (m.alphaTest) m.side = THREE.DoubleSide;
      }
      if (/Lamp_Glow|Glow/.test(n)) patchNightGlow(m, 4);
      else if (/Glass_Window/.test(n)) patchNightGlow(m, 1.5);
      if (m.map) m.map.anisotropy = 8;
    }
  });
}
