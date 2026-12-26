// Worn cut-stone paving for the Durbar squares and old-town lanes, all in the shader (no textures): irregular
// slab lengths in running courses, per-slab tone, stone grain, chipped and rounded edges, dirty grout, old
// stains, and relief (slabs proud of the joints) that the low sun picks out. World units: 1 = 12 m.
export const PAVING_GLSL = `
float pvH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float pvN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(pvH(i), pvH(i + vec2(1, 0)), f.x), mix(pvH(i + vec2(0, 1)), pvH(i + vec2(1, 1)), f.x), f.y); }
// returns a colour multiplier; height (0 joint .. 1 slab top) and roughness through out params
vec3 pavingStone(vec2 w, vec2 slab, out float height, out float rough){
  vec2 p = w / slab;
  float row = floor(p.y);
  p.x += pvH(vec2(row, 3.7)) * 3.0;                      // each course starts at a random offset
  float cx = floor(p.x);
  // join some neighbouring cells into one long slab (random slab lengths)
  float joinL = step(pvH(vec2(cx - 1.0, row)), 0.35), joinR = step(pvH(vec2(cx, row)), 0.35);
  float id = cx - joinL;
  vec2 f = fract(p);
  vec2 aa = max(fwidth(p), vec2(1e-4));
  float ex = min(joinL > 0.5 ? 1.0 : f.x, joinR > 0.5 ? 1.0 : 1.0 - f.x) * slab.x;   // distance to a real seam
  float ey = min(f.y, 1.0 - f.y) * slab.y;
  float e = min(ex, ey);
  float px = max(aa.x * slab.x, aa.y * slab.y);
  float jw = 0.0012;                                     // ~1.5 cm joints
  float chip = pvN(w * 900.0) * 0.0011;                  // chipped, uneven edges
  float edge = smoothstep(jw - px + chip, jw + px + chip + 0.0025, e);   // 0 in the joint, rounding to 1 on the slab
  float t = pvH(vec2(id, row));
  vec3 tone = mix(vec3(0.93, 0.9, 0.86), vec3(1.07, 1.04, 0.98), t) * (0.9 + 0.2 * pvH(vec2(id * 7.1, row + 2.0)));
  if (pvH(vec2(id + 9.0, row * 1.7)) < 0.12) tone *= vec3(0.86, 0.84, 0.86);   // the odd darker replacement slab
  float grain = pvN(w * 260.0) * 0.5 + pvN(w * 1100.0) * 0.5;
  float stain = smoothstep(0.55, 0.9, pvN(w * 9.0 + 4.0)) * 0.22 + smoothstep(0.6, 0.95, pvN(w * 30.0)) * 0.1;
  float crack = smoothstep(0.985, 1.0, 1.0 - abs(pvN(w * vec2(140.0, 45.0) + id) - 0.5) * 2.0) * step(0.8, pvH(vec2(id, row + 5.0)));
  float detail = 1.0 - smoothstep(0.3, 0.9, max(aa.x, aa.y));
  vec3 stone = tone * (0.92 + 0.16 * grain) * (1.0 - stain) * (1.0 - 0.35 * crack);
  stone *= mix(0.86, 1.0, smoothstep(0.0, 0.012, e));    // worn, darker rounded arrises
  vec3 grout = vec3(0.42, 0.39, 0.35);
  vec3 c = mix(grout, stone, edge);
  height = mix(edge * (0.9 + 0.1 * grain) - crack * 0.5, 0.8, 1.0 - detail);
  rough = mix(1.0, 0.78 + 0.2 * grain + stain * 0.2, edge);
  return mix(vec3(0.95 - 0.05 * stain), c, detail);
}
// perturb the view-space normal from a height field (world units)
vec3 pavingBump(vec3 n, vec3 viewPos, float h, float faceDir){
  vec3 sx = dFdx(-viewPos), sy = dFdy(-viewPos);
  float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * faceDir;
  return normalize(abs(det) * n - sign(det) * (dhx * r1 + dhy * r2));
}`;

/** Turns a ground material into worn cut-stone paving (world-space, horizontal surfaces). */
export function applyStonePaving(material, { slab = [0.05, 0.033], key = 'stone' } = {}) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vPavW;\n' + shader.vertexShader.replace('#include <project_vertex>', 'vPavW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');
    shader.fragmentShader = 'varying vec3 vPavW;\nfloat pavHeight = 1.0; float pavRough = 1.0;\n' + shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PAVING_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= pavingStone(vPavW.xz, vec2(${slab[0]}, ${slab[1]}), pavHeight, pavRough);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * pavRough, 0.0, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = pavingBump(normal, vViewPosition, pavHeight * 0.0016 * (1.0 - smoothstep(2.0, 14.0, length(vViewPosition))), faceDirection);`);
  };
  material.customProgramCacheKey = () => 'stone-paving-' + key + slab.join('x');
  material.needsUpdate = true;
  return material;
}
