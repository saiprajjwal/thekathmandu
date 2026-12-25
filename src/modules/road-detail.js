// Road surfaces that read as real at street level: procedural asphalt grain, wear and patching (shader only,
// no textures), and painted lane markings along each district's streets.
const NOISE = `
float rdHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rdNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rdHash(i), rdHash(i + vec2(1, 0)), f.x), mix(rdHash(i + vec2(0, 1)), rdHash(i + vec2(1, 1)), f.x), f.y); }
float rdAsphalt(vec2 w){
  float grain = rdHash(floor(w * 38.0)) * 0.6 + rdHash(floor(w * 11.0)) * 0.4;     // aggregate, 2-9 cm
  float wear = rdNoise(w * 0.33) * 0.55 + rdNoise(w * 0.11) * 0.45;                // 3-9 m tone variation
  float patchy = smoothstep(0.64, 0.68, rdNoise(w * 0.21 + 7.3));                  // repaired patches, ~5 m
  float track = rdNoise(vec2(w.x * 0.05, w.y * 0.05)) * 0.5;                       // broad dusty sheen
  return 0.9 + grain * 0.09 + (wear - 0.5) * 0.16 - patchy * 0.06 + track * 0.05;
}`;
/** Adds world-space asphalt detail to a ground material (keeps its colour, lighting and maps). */
export function detailAsphalt(material, strength = 1) {
  if (!material || material.userData.roadDetail) return material;
  material.userData.roadDetail = true;
  // Kathmandu's roads are a dusty mid grey rather than fresh black asphalt
  if (material.color && material.color.getHSL({}).l < .32) material.color.lerp(new material.color.constructor(0x77746c), .55);
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev && prev.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 rdWorld;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nrdWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 rdWorld;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float rd = rdAsphalt(rdWorld.xz * 12.0); diffuseColor.rgb *= mix(1.0, rd, ${strength.toFixed(2)}); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (0.85 + rdHash(floor(rdWorld.xz * 900.0)) * 0.3), 0.0, 1.0);`);
  };
  material.customProgramCacheKey = () => 'road-detail-' + strength;
  material.needsUpdate = true;
  return material;
}

/** Dashed centre lines (two-way roads) and solid edge lines (wide roads) along traffic lanes, as one mesh. */
export function buildLaneMarkings(THREE, lanes, heightAt) {
  const pos = [], idx = [];
  const quad = (ax, az, bx, bz, half, lift) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < 1e-4) return;
    const nx = -dz / len * half, nz = dx / len * half, base = pos.length / 3;
    const ya = heightAt(ax, az) + lift, yb = heightAt(bx, bz) + lift;
    pos.push(ax + nx, ya, az + nz, ax - nx, ya, az - nz, bx - nx, yb, bz - nz, bx + nx, yb, bz + nz);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const l of lanes) {
    const metres = l.widthMetres || (l.w >= 3 ? 7 : 0); if (metres < 6) continue;
    const pts = l.p; let carry = 0;
    const dash = .25, gap = .35, line = .012;   // 3 m dashes, 4.2 m gaps, 14 cm wide
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); if (len < 1e-4) continue;
      const ux = dx / len, uz = dz / len;
      if (!l.oneway) for (let s = carry; s < len; s += dash + gap) { const e = Math.min(len, s + dash); quad(a.x + ux * s, a.z + uz * s, a.x + ux * e, a.z + uz * e, line / 2, .0025); }
      carry = ((carry - len) % (dash + gap) + dash + gap) % (dash + gap);
      if (metres >= 9) { const off = metres / 24 - .03; for (const side of [1, -1]) { const ox = -uz * off * side, oz = ux * off * side; quad(a.x + ox, a.z + oz, b.x + ox, b.z + oz, line / 2, .0025); } }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ color: 0xdcd8cc, roughness: .75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'lane-markings'; mesh.receiveShadow = true; mesh.renderOrder = 1;
  return mesh;
}
