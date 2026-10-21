import * as THREE from 'three';
import { RealPeople, NEAR2 } from './RealPeople.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blenderToThree, geoToThree } from '../core/coords.js';
import { WalkMasks } from './WalkMask.js';

// Kathmandu crowds.
// - Several figure types: daura-suruwal with dhaka topi, Newar men with black topi, women in sari,
//   Newar women in haku patasi (black sari with red border), kurta-suruwal with dupatta, people in
//   everyday modern clothes, Buddhist monks near the stupas, and porters carrying a doko basket.
// - One InstancedMesh per figure type; legs and arms swing in the vertex shader (walk cycle), the
//   main garment and skin tone vary per instance.
// - Walkers follow the OSM footway graph and continue onto connected paths instead of reversing; when
//   a path dead-ends they stop, turn smoothly and walk back. Positions are smoothed every frame, so
//   nobody snaps or hops.
// - The crowd is a pool that follows the camera: people far from the view are quietly re-seeded on
//   paths near it, so density stays high wherever the visitor goes.

const S = 0.142; // figure height in world units: 1.70 m, true scale (was 2.6 m, stylised)
const HIP = 0.47 * S, SHOULDER = 0.775 * S, KNEE_H = 0.27 * S, ELBOW_H = 0.585 * S;
const SKIN = ['#8d5a3b', '#9c6a46', '#a8754f', '#b5835c', '#c4946b', '#7d4f33', '#b07850'];
const HAIR = [0.04, 0.035, 0.03];

const SQUARES = [
  [27.70430, 85.30640, 5.5], [27.70350, 85.30700, 4.5], [27.70600, 85.30960, 2.5], [27.70728, 85.31228, 2.5],
  [27.70060, 85.31180, 3.5], [27.70610, 85.31520, 3.0], [27.67345, 85.32504, 4.0], [27.67208, 85.42813, 4.0],
  [27.67141, 85.42937, 3.0], [27.721493, 85.362068, 4.4, 4.0], [27.714929, 85.290396, 3.4, 1.4],
  [27.71003, 85.34921, 0.7],   // Pashupatinath's Shivalaya terrace (its courts come with the zone's relief data)
  [27.778174, 85.362348, 1.6, 0.9],   // round the tank of Budhanilkantha
];
// lingering people per square unit of open ground (keeps any one place from filling with the whole crowd)
const LINGER_DENSITY = 3.2;
const STUPAS = [[27.72139, 85.36204], [27.71494, 85.29039]];

// --- geometry helpers -------------------------------------------------------------------------
// Figures are modelled in a normalised height of 1.0 (≈1.65 m) and scaled by S. Body parts are smooth
// lathe/cylinder/sphere shapes with real proportions (head ≈ 1/7.5 of height); the walk cycle swings the
// thighs from the hip and bends the knees and elbows (part ids read by the vertex shader).
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function part(geo, { color = [1, 1, 1], part = 0, tint = 0, skin = 0 }) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), pa = new Float32Array(n).fill(part), ti = new Float32Array(n).fill(tint), sk = new Float32Array(n).fill(skin);
  for (let i = 0; i < n; i++) col.set(color, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1));
  g.setAttribute('aTint', new THREE.BufferAttribute(ti, 1));
  g.setAttribute('aSkinM', new THREE.BufferAttribute(sk, 1));
  return g;
}
const SEG = 12;
// tapered limb between two heights
const limb = (r0, r1, y0, y1, x = 0, z = 0, seg = 10) => new THREE.CylinderGeometry(r1 * S, r0 * S, (y1 - y0) * S, seg, 1, false).translate(x * S, ((y0 + y1) / 2) * S, z * S);
const ball = (r, y, x = 0, z = 0, sx = 1, sy = 1, sz = 1, w = 10, h = 7) => new THREE.SphereGeometry(r * S, w, h).scale(sx, sy, sz).translate(x * S, y * S, z * S);
// lathe from a profile of [radius, y] (bottom to top); depth squashed to make bodies oval, not round
function lathe(profile, depth = 0.72, z = 0, seg = SEG) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * S, y * S)), seg);
  g.scale(1, 1, depth); g.translate(0, 0, z * S); return g;
}
const box = (w, h, d, y, x = 0, z = 0) => new THREE.BoxGeometry(w * S, h * S, d * S).translate(x * S, (y + h / 2) * S, z * S);
const KNEE = 0.27, ELBOW = 0.585;

function torso(L, color, tint = 0, { shirt = true } = {}) {
  // hips → waist → chest → shoulders, slightly wider at the shoulders than the hips
  L.push(part(lathe([[0.02, 0.44], [0.085, 0.455], [0.092, 0.5], [0.078, 0.6], [0.09, 0.67], [0.102, 0.735], [0.098, 0.775], [0.06, 0.805], [0.028, 0.815]]), { color, tint }));
  if (shirt) for (const sx of [-1, 1]) L.push(part(ball(0.034, 0.772, sx * 0.1, 0, 1, 0.7, 1.0), { color, tint }));
}
function head(L, { hair = 'short', cap = null, capColor, beard = false }) {
  L.push(part(limb(0.03, 0.027, 0.8, 0.865), { skin: 1 }));                            // neck
  L.push(part(ball(0.066, 0.905, 0, 0.004, 0.9, 1.12, 1.0, 14, 10), { skin: 1 }));     // head (egg shaped)
  L.push(part(ball(0.012, 0.9, 0, 0.066, 0.8, 1.2, 1.0, 6, 5), { skin: 1 }));          // nose
  for (const s of [-1, 1]) {
    L.push(part(ball(0.013, 0.9, s * 0.06, -0.002, 0.5, 1.0, 0.8, 6, 5), { skin: 1 })); // ears
    L.push(part(ball(0.008, 0.918, s * 0.024, 0.058, 1, 0.7, 0.6, 6, 4), { color: [0.06, 0.05, 0.05] })); // eyes
    L.push(part(box(0.026, 0.005, 0.01, 0.934, s * 0.024, 0.06), { color: HAIR }));    // brows
  }
  const H = { color: HAIR };
  if (hair === 'short') L.push(part(ball(0.07, 0.928, 0, -0.008, 0.95, 0.72, 1.04, 14, 8), H));
  if (hair === 'bun' || hair === 'long' || hair === 'braid' || hair === 'pony') L.push(part(ball(0.071, 0.925, 0, -0.01, 0.95, 0.8, 1.05, 14, 8), H));
  if (hair === 'bun') L.push(part(ball(0.036, 0.905, 0, -0.078, 1, 0.85, 0.9), H));
  if (hair === 'long') L.push(part(lathe([[0.05, 0.66], [0.07, 0.75], [0.068, 0.86], [0.04, 0.9]], 0.5, -0.04), H));
  if (hair === 'braid') for (let i = 0; i < 6; i++) L.push(part(ball(0.022 - i * 0.0015, 0.86 - i * 0.045, 0, -0.07 - i * 0.004), H));
  if (hair === 'pony') L.push(part(limb(0.02, 0.012, 0.76, 0.9, 0, -0.08), H));
  if (beard) L.push(part(ball(0.05, 0.86, 0, 0.03, 0.95, 0.6, 0.75), H));
  if (cap === 'topi') { // dhaka topi: brimless, taller at the front, top sloping back
    const g = new THREE.CylinderGeometry(0.064 * S, 0.071 * S, 0.075 * S, 14, 1); g.translate(0, 0.0375 * S, 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.05 * S) p.setY(i, p.getY(i) + p.getZ(i) * 0.35);
    g.rotateX(-0.08); g.translate(0, 0.935 * S, -0.004 * S); g.computeVertexNormals();
    L.push(part(g, { color: capColor }));
  }
}
function arms(L, { sleeve, tint = 0, bare = false, short = false }) {
  for (const [s, up, lo] of [[-1, 3, 7], [1, 4, 8]]) {
    const x = s * 0.122;
    L.push(part(ball(0.027, 0.772, x, 0, 1, 0.9, 1), bare ? { skin: 1, part: up } : { color: sleeve, part: up, tint }));
    L.push(part(limb(0.028, 0.025, ELBOW, 0.775, x), bare || short ? (short ? { color: sleeve, part: up, tint } : { skin: 1, part: up }) : { color: sleeve, part: up, tint }));
    if (short) L.push(part(limb(0.024, 0.022, ELBOW, 0.69, x), { skin: 1, part: up }));
    L.push(part(limb(0.021, 0.024, 0.425, ELBOW, x), bare || short ? { skin: 1, part: lo } : { color: sleeve, part: lo, tint }));
    if (!bare && !short) L.push(part(limb(0.019, 0.02, 0.43, 0.47, x), { skin: 1, part: lo })); // wrist
    L.push(part(ball(0.022, 0.405, x, 0.004, 0.75, 1.25, 0.9, 8, 6), { skin: 1, part: lo }));    // hand
  }
}
function legs(L, { color, tint = 0, shoe = [0.08, 0.07, 0.06], bareShin = false }) {
  for (const [s, th, sh] of [[-1, 1, 5], [1, 2, 6]]) {
    const x = s * 0.048;
    L.push(part(limb(0.037, 0.05, KNEE, 0.47, x), { color, part: th, tint }));
    L.push(part(ball(0.037, KNEE, x, 0.004), { color, part: sh, tint }));
    L.push(part(limb(0.025, 0.035, 0.055, KNEE, x), bareShin ? { skin: 1, part: sh } : { color, part: sh, tint }));
    L.push(part(ball(0.034, 0.03, x, 0.03, 0.75, 0.55, 1.6, 8, 6), { color: shoe, part: sh }));  // shoe
  }
}
// flared garment hanging from the waist (daura, kurta, sari, robe)
const skirt = (r0, r1, y0, y1, flare = 0.0) => lathe([[r1, y0], [r1 * 0.98, y0 + 0.01], [r0 + (r1 - r0) * 0.45 + flare, (y0 + y1) / 2], [r0, y1]], 0.8);
// cloth draped diagonally over one shoulder (pallu, shawl, monk's robe end)
function drape(L, color, tint, side = 1, w = 0.05, back = true) {
  // sash running from one shoulder across the chest and back to the opposite hip, hugging the torso
  const g = new THREE.TorusGeometry(0.1 * S, w * 0.32 * S, 5, 22);
  g.scale(1, 1, 0.42); g.rotateX(Math.PI / 2); g.scale(1, 1, 0.78); g.rotateZ(side * 0.62); g.translate(0, 0.645 * S, 0);
  L.push(part(g, { color, tint }));
  if (back) L.push(part(box(w * 1.1, 0.3, 0.012, 0.47, side * 0.04, -0.075), { color, tint }));   // end hanging down the back
}

const TYPES = {
  daura: () => { // daura-suruwal (long wrap shirt over tight trousers), istakot waistcoat, dhaka topi
    const L = []; legs(L, { color: [1, 1, 1], tint: 1 });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.09, 0.135, 0.3, 0.6), { color: [1, 1, 1], tint: 1 }));
    L.push(part(lathe([[0.095, 0.56], [0.1, 0.62], [0.104, 0.7], [0.104, 0.76], [0.06, 0.8]], 0.74), { color: hex('#2b2d33') }));
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { cap: 'topi', capColor: hex('#9b3b2e'), beard: Math.random() < 0.15 });
    return L;
  },
  newarMan: () => { // white tapālan / suruwal with a black topi and a dark jacket
    const L = []; legs(L, { color: hex('#e9e4d8') });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.09, 0.125, 0.36, 0.6), { color: hex('#eee9dc') }));
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { cap: 'topi', capColor: hex('#16161a') });
    return L;
  },
  sari: () => { // pleated sari to the ankle, blouse, pallu over the left shoulder
    const L = []; legs(L, { color: hex('#6b4a3a'), shoe: hex('#7a4a2a') });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.085, 0.15, 0.03, 0.6, 0.012), { color: [1, 1, 1], tint: 1 }));
    drape(L, [0.88, 0.88, 0.88], 1, 1, 0.13);
    arms(L, { sleeve: [1, 1, 1], tint: 1, short: true });
    head(L, { hair: Math.random() < 0.5 ? 'bun' : 'braid' });
    return L;
  },
  haku: () => { // Newar haku patasi: black sari with red border, red shawl
    const L = []; legs(L, { color: hex('#2a2222') });
    torso(L, hex('#141215'));
    L.push(part(skirt(0.085, 0.15, 0.1, 0.6), { color: hex('#141215') }));
    L.push(part(lathe([[0.152, 0.09], [0.152, 0.16], [0.148, 0.165]], 0.8), { color: hex('#a3161e') }));   // red border
    drape(L, hex('#b3121c'), 0, -1, 0.16);
    arms(L, { sleeve: hex('#141215') });
    head(L, { hair: 'bun' });
    return L;
  },
  kurta: () => { // kurta-suruwal with dupatta across the shoulders
    const L = []; legs(L, { color: hex('#e6dccb') });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.088, 0.13, 0.3, 0.6), { color: [1, 1, 1], tint: 1 }));
    drape(L, hex('#f2efe6'), 0, 1, 0.1);
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: Math.random() < 0.5 ? 'braid' : 'long' });
    return L;
  },
  modernMan: () => { // jeans, trainers, t-shirt or jacket
    const L = []; legs(L, { color: hex('#2c3e5c'), shoe: hex('#d8d8d8') });
    torso(L, [1, 1, 1], 1);
    arms(L, { sleeve: [1, 1, 1], tint: 1, short: Math.random() < 0.5 });
    head(L, { hair: 'short', beard: Math.random() < 0.2 });
    return L;
  },
  modernWoman: () => {
    const L = []; legs(L, { color: hex('#2a3550'), shoe: hex('#efefef') });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.085, 0.1, 0.42, 0.6), { color: [1, 1, 1], tint: 1 }));   // long top
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: Math.random() < 0.5 ? 'pony' : 'long' });
    return L;
  },
  monk: () => { // maroon robe to the ankle, yellow under-shirt, right shoulder bare, shaved head
    const L = []; legs(L, { color: hex('#6e1a1f'), shoe: hex('#3a2a20') });
    torso(L, hex('#d9a227'));
    L.push(part(skirt(0.088, 0.145, 0.04, 0.62), { color: hex('#7a1d22') }));
    drape(L, hex('#7a1d22'), 0, -1, 0.2);
    arms(L, { bare: true });
    head(L, { hair: 'none' });
    return L;
  },
  sadhu: () => { // saffron lungi and shawl, bare chest painted with ash and tilak, matted hair piled up, long beard
    const L = []; legs(L, { color: [1, 1, 1], tint: 1, bareShin: true, shoe: [0.42, 0.3, 0.22] });
    torso(L, [0.62, 0.45, 0.36], 0, { shirt: false });
    L.push(part(skirt(0.088, 0.14, 0.05, 0.6), { color: [1, 1, 1], tint: 1 }));
    drape(L, [1, 1, 1], 1, 1, 0.14);
    arms(L, { bare: true });
    head(L, { hair: 'bun', beard: true });
    L.push(part(ball(0.03, 0.97, 0, -0.03, 1.2, 1.1, 1.2), { color: [0.12, 0.09, 0.07] }));            // jata piled on top
    L.push(part(box(0.03, 0.006, 0.004, 0.925, 0, 0.065), { color: [0.95, 0.95, 0.9] }));              // tripundra on the forehead
    return L;
  },
  priest: () => { // Bagmati aarati priest: ochre kurta over a white dhoti, red shawl, tilak
    const L = []; legs(L, { color: hex('#f3efe4'), bareShin: true, shoe: [0.42, 0.3, 0.22] });
    torso(L, [1, 1, 1], 1);
    L.push(part(skirt(0.088, 0.13, 0.3, 0.6), { color: [1, 1, 1], tint: 1 }));
    L.push(part(skirt(0.07, 0.11, 0.06, 0.32), { color: hex('#f3efe4') }));
    drape(L, hex('#b71c1c'), 0, 1, 0.11);
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: 'short' });
    L.push(part(box(0.006, 0.03, 0.004, 0.925, 0, 0.065), { color: [0.85, 0.1, 0.08] }));
    return L;
  },
  porter: () => { // everyday clothes, doko basket on the back held by a namlo strap across the forehead
    const L = []; legs(L, { color: hex('#3b3a36'), bareShin: true, shoe: hex('#4a3a2a') });
    torso(L, [1, 1, 1], 1);
    L.push(part(lathe([[0.07, 0.44], [0.12, 0.7], [0.14, 0.82]], 1.0, -0.17, 12), { color: hex('#8a6a3c') }));   // doko
    const g = new THREE.TorusGeometry(0.075 * S, 0.006 * S, 4, 16, Math.PI * 1.2); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI * 0.4); g.translate(0, 0.93 * S, -0.02 * S);
    L.push(part(g, { color: hex('#6a4a2a') }));
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { cap: 'topi', capColor: hex('#5a3b2b') });
    return L;
  },
};
// share of the crowd (monks get extra weight near the stupas)
const MIX = [['modernMan', 22], ['modernWoman', 17], ['kurta', 13], ['sari', 10], ['daura', 12], ['haku', 7], ['newarMan', 6], ['monk', 3], ['porter', 4]];
const GARMENT = {
  daura: ['#efeadf', '#e3ddcf', '#d7d9d4', '#d9cfb8', '#c9d1d6'],
  newarMan: ['#2b2d33', '#3d3a36', '#4a3f35', '#1f2a3a'],
  sari: ['#c2185b', '#d84315', '#f9a825', '#2e7d32', '#6a1b9a', '#ad1457', '#00838f', '#e65100'],
  haku: ['#a3161e', '#8e1b2b', '#b3262f'],
  kurta: ['#e57373', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#f06292', '#ffb74d', '#4db6ac', '#90a4ae'],
  modernMan: ['#ffffff', '#1e1e1e', '#3f51b5', '#8d6e63', '#607d8b', '#c62828', '#2e7d32', '#f5f5f5', '#455a64'],
  modernWoman: ['#ffffff', '#f8bbd0', '#1e1e1e', '#ffcc80', '#90caf9', '#a5d6a7', '#ce93d8', '#ef5350'],
  monk: ['#7a1d22'], priest: ['#f2b233', '#f0c75e', '#e9a92a'], sadhu: ['#ff8f00', '#f57c00', '#ffa000', '#e65100'], porter: ['#6d4c41', '#455a64', '#8d6e63', '#33691e'],
};

function crowdMaterial(uTime, uHoli, uSindoor) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uHoli = uHoli; sh.uniforms.uSindoor = uSindoor;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime;
        attribute float aPart; attribute float aTint; attribute float aSkinM;
        attribute float aPhase; attribute float aGait; attribute float aRate; attribute vec3 aSkin; attribute vec3 aGarment;
        varying vec3 vHoliPos; varying float vHoliSeed;
        vec3 swingX(vec3 p, float pivot, float a){ p.y -= pivot; float c = cos(a), s = sin(a); return vec3(p.x, c*p.y - s*p.z + pivot, s*p.y + c*p.z); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb = mix(vColor.rgb, vColor.rgb * aGarment, aTint);
        vColor.rgb = mix(vColor.rgb, aSkin, aSkinM);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aGait < -0.5) {
          // seated cross-legged: thighs forward along the ground, shins folded under them, hands in the lap
          if (aPart > 0.5 && aPart < 2.5) transformed = swingX(transformed, ${HIP.toFixed(4)}, -1.5);
          else if (aPart > 4.5 && aPart < 6.5) transformed = swingX(swingX(transformed, ${KNEE_H.toFixed(4)}, 2.9), ${HIP.toFixed(4)}, -1.5);
          else if (aPart > 2.5 && aPart < 4.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, -0.35);
          else if (aPart > 6.5) transformed = swingX(swingX(transformed, ${ELBOW_H.toFixed(4)}, -1.25), ${SHOULDER.toFixed(4)}, -0.35);
          else if (transformed.y < ${HIP.toFixed(4)}) transformed.y = ${HIP.toFixed(4)} - (${HIP.toFixed(4)} - transformed.y) * 0.12;   // skirt folds onto the ground
          transformed.y -= ${(0.43 * 0.215).toFixed(4)};
          transformed.y += sin(uTime * 0.7 + aPhase) * 0.0006;
        } else if (aGait < -0.1) {
          // standing offering (aarati): both arms raised in front, circling a lamp
          float sh = -1.15 + sin(uTime * 1.3 + aPhase) * 0.3;
          if (aPart > 2.5 && aPart < 4.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, sh);
          else if (aPart > 6.5) transformed = swingX(swingX(transformed, ${ELBOW_H.toFixed(4)}, -0.8), ${SHOULDER.toFixed(4)}, sh);
        }
        float cyc = uTime * aRate + aPhase;
        float gait = max(aGait, 0.0);
        float sw = sin(cyc) * 0.48 * gait;
        // knees bend while the leg swings forward; elbows stay softly bent
        float kneeL = (max(0.0, sin(cyc + 1.3)) * 0.85) * gait, kneeR = (max(0.0, sin(cyc + 1.3 + 3.14159)) * 0.85) * gait;
        if (aGait < -0.1) {} else if (aPart > 0.5 && aPart < 1.5) transformed = swingX(transformed, ${HIP.toFixed(4)}, sw);
        else if (aPart > 1.5 && aPart < 2.5) transformed = swingX(transformed, ${HIP.toFixed(4)}, -sw);
        else if (aPart > 4.5 && aPart < 5.5) transformed = swingX(swingX(transformed, ${KNEE_H.toFixed(4)}, -kneeL), ${HIP.toFixed(4)}, sw);
        else if (aPart > 5.5 && aPart < 6.5) transformed = swingX(swingX(transformed, ${KNEE_H.toFixed(4)}, -kneeR), ${HIP.toFixed(4)}, -sw);
        else if (aPart > 2.5 && aPart < 3.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, -sw * 0.75);
        else if (aPart > 3.5 && aPart < 4.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, sw * 0.75);
        else if (aPart > 6.5 && aPart < 7.5) transformed = swingX(swingX(transformed, ${ELBOW_H.toFixed(4)}, 0.3 + max(0.0, -sw) * 0.5), ${SHOULDER.toFixed(4)}, -sw * 0.75);
        else if (aPart > 7.5) transformed = swingX(swingX(transformed, ${ELBOW_H.toFixed(4)}, 0.3 + max(0.0, sw) * 0.5), ${SHOULDER.toFixed(4)}, sw * 0.75);
        transformed.y += (abs(cos(cyc)) - 0.6) * 0.004 * gait;
        transformed.x += sin(cyc) * 0.0012 * gait;   // slight sway from foot to foot
        vHoliPos = position; vHoliSeed = aPhase;`);
    // Holi: people get splashed with coloured powder (abir) when the festival is on
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uHoli; uniform float uSindoor; varying vec3 vHoliPos; varying float vHoliSeed;
        float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uHoli > 0.001) {
          vec3 q = floor(vHoliPos * 70.0 + vHoliSeed * 13.0);
          float n = hh(q), k = hh(q + 7.1);
          vec3 c = k < 0.2 ? vec3(1.0, 0.1, 0.55) : k < 0.4 ? vec3(0.1, 0.85, 0.25) : k < 0.6 ? vec3(1.0, 0.85, 0.05) : k < 0.8 ? vec3(0.2, 0.45, 1.0) : vec3(0.65, 0.2, 0.95);
          c = mix(c, k < 0.6 ? vec3(0.88, 0.06, 0.04) : k < 0.85 ? vec3(0.95, 0.22, 0.06) : vec3(0.75, 0.03, 0.08), uSindoor);   // sindoor: vermilion only
          float cover = 0.35 + 0.4 * hh(vec3(vHoliSeed * 91.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, step(1.0 - cover, n) * uHoli * 0.9);
        }`);
  };
  return m;
}

const rnd = (a, b) => a + Math.random() * (b - a);

/** where the hands of a figure in the standing offering pose are (figure-local y up, z forward) */
export function offeringHands(t, phase) {
  const sh = -1.15 + Math.sin(t * 1.3 + phase) * 0.3, a1 = -0.8;
  const y1 = Math.cos(a1) * (0.405 * S - ELBOW_H) + ELBOW_H, z1 = Math.sin(a1) * (0.405 * S - ELBOW_H);
  return { y: Math.cos(sh) * (y1 - SHOULDER) - Math.sin(sh) * z1 + SHOULDER, z: Math.sin(sh) * (y1 - SHOULDER) + Math.cos(sh) * z1 };
}

export class Pedestrians {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.walks = []; this.people = []; this.meshes = new Map(); this.max = 600; this.density = 1;
    this.uTime = { value: 0 }; this.uHoli = { value: 0 }; this.uSindoor = { value: 0 };
    this.mat = crowdMaterial(this.uTime, this.uHoli, this.uSindoor);
    this.geos = Object.fromEntries(Object.entries(TYPES).map(([k, f]) => [k, mergeGeometries(f())]));
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.d = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0); this.one = new THREE.Vector3(1, 1, 1);
    this.focus = new THREE.Vector3(); this.reseedTimer = 0;
    this.stupas = STUPAS.map(([la, lo]) => geoToThree(la, lo));
    this.real = new RealPeople(scene); // the nearest people as rigged, realistic characters
    this.masks = new WalkMasks();   // open ground per zone, so nobody walks into a wall
    this.masks.onLoad(() => {        // people already standing where a mask now says it's taken step out
      for (const per of this.people) if (per.linger && per.sq && this.masks.blocked(per.pos.x, per.pos.z)) {
        per.pos = this.inSquare(per.sq); per.goal = per.pos.clone(); per.show = null;
      }
    });
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0) + 0.03; }

  addWalks(streets, zone) {
    if (zone) this.masks.load(zone);
    for (const w of streets.walks) {
      const pts = w.pts.map(([x, y]) => { const v = blenderToThree(x, y, 0); v.y = this.ground(v.x, v.z); return v; });
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
      const len = cum[cum.length - 1];
      if (len > 1) this.walks.push({ pts, cum, len, w: w.w, mid: pts[pts.length >> 1], next: [[], []] });
    }
    this.connect();
    if (!this.legacySquares) {
      this.legacySquares = true;
      for (const [la, lo, r, ri = 0] of SQUARES) this.addSquare({ c: geoToThree(la, lo), u0: -r, u1: r, v0: -r, v1: r, ko: ri ? [[0, 0, ri]] : [] });
    }
    if (!this.people.length) this.rebuild();
  }

  connect() {
    // a grid of the walks by their middle: picking one near the view stays quick as the road layer adds thousands
    this.walkGrid = new Map();
    for (const w of this.walks) { const k = `${Math.floor(w.mid.x / 64)},${Math.floor(w.mid.z / 64)}`; if (!this.walkGrid.has(k)) this.walkGrid.set(k, []); this.walkGrid.get(k).push(w); }
    const key = (v) => `${Math.round(v.x / 0.5)},${Math.round(v.z / 0.5)}`;
    const nodes = new Map();
    const add = (k, e) => { if (!nodes.has(k)) nodes.set(k, []); nodes.get(k).push(e); };
    for (const w of this.walks) { add(key(w.pts[0]), { w, dir: 1 }); add(key(w.pts[w.pts.length - 1]), { w, dir: -1 }); }
    for (const w of this.walks) {
      w.next[0] = (nodes.get(key(w.pts[w.pts.length - 1])) || []).filter((e) => e.w !== w);
      w.next[1] = (nodes.get(key(w.pts[0])) || []).filter((e) => e.w !== w);
    }
  }

  setQuality(p) { this.real.setQuality(p); if (p.pedestrians !== this.max || !this.people.length) { this.max = p.pedestrians; this.rebuild(); } }
  setDensity(d) { this.density = d; }
  setFocus(v) { this.focus.copy(v); }

  pickType(pos) {
    const nearStupa = pos && this.stupas.some((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 25);
    const mix = MIX.map(([k, w]) => [k, k === 'monk' && nearStupa ? w * 8 : w]);
    let r = Math.random() * mix.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of mix) { r -= w; if (r <= 0) return k; }
    return 'modernMan';
  }

  /** an open place where people stand about: a rectangle (u0..u1, v0..v1) about c turned by rot (three.js xz;
   *  u along (cos rot, sin rot), v along (sin rot, -cos rot), i.e. Blender's frame), minus keep-out circles
   *  ko [[u, v, r]] (a temple, a statue, shrines). Capacity follows the open area. */
  addSquare(spec) {
    const sq = { rot: 0, ko: [], ...spec, n: 0 };
    sq.c = sq.c.clone(); sq.c.y = this.ground(sq.c.x, sq.c.z);
    const area = (sq.u1 - sq.u0) * (sq.v1 - sq.v0) - sq.ko.reduce((a, [, , r]) => a + Math.PI * r * r, 0);
    sq.cap = Math.max(4, Math.round(Math.max(area, 0.5) * LINGER_DENSITY));
    sq.cr = Math.cos(sq.rot); sq.sr = Math.sin(sq.rot);
    sq.r = Math.max(-sq.u0, sq.u1, -sq.v0, sq.v1);
    (this.squares ||= []).push(sq);
    return sq;
  }

  /** festival layers add plain { c, r } squares: give them the rectangle form addSquare makes */
  prepSquare(sq) {
    if (sq.cr !== undefined) return sq;
    const r = sq.r || 1;
    Object.assign(sq, { rot: 0, ko: sq.ko || [], u0: -r, u1: r, v0: -r, v1: r, cr: 1, sr: 0, n: sq.n || 0 });
    sq.cap = Math.max(4, Math.round(4 * r * r * LINGER_DENSITY));
    return sq;
  }

  /** a random standing spot in a square, near `from` when given, reachable without crossing a keep-out */
  inSquare(sq, from) {
    this.prepSquare(sq);
    const toL = (x, z) => { const dx = x - sq.c.x, dz = z - sq.c.z; return [dx * sq.cr + dz * sq.sr, dx * sq.sr - dz * sq.cr]; };
    const f = from ? toL(from.x, from.z) : null;
    let u = 0, v = 0, ok = false;
    for (let k = 0; k < 24 && !ok; k++) {
      if (f && k < 14) { u = f[0] + rnd(-1.0, 1.0); v = f[1] + rnd(-1.0, 1.0); }
      else { u = rnd(sq.u0, sq.u1); v = rnd(sq.v0, sq.v1); }
      if (u < sq.u0 || u > sq.u1 || v < sq.v0 || v > sq.v1) continue;
      if (sq.ko.some(([a, b, r]) => Math.hypot(u - a, v - b) < r)) continue;
      const wx = sq.c.x + u * sq.cr + v * sq.sr, wz = sq.c.z + u * sq.sr - v * sq.cr;
      if (this.masks.blocked(wx, wz)) continue;
      if (from && !this.masks.clear(from.x, from.z, wx, wz)) continue;
      if (f && sq.ko.some(([a, b, r]) => {   // the straight walk there must not cut through a keep-out
        const du = u - f[0], dv = v - f[1], L2 = du * du + dv * dv || 1;
        const t = Math.max(0, Math.min(1, ((a - f[0]) * du + (b - f[1]) * dv) / L2));
        return Math.hypot(f[0] + du * t - a, f[1] + dv * t - b) < r;
      })) continue;
      ok = true;
    }
    if (!ok && from) return from.clone();   // nowhere open nearby: stay put
    const p = new THREE.Vector3(sq.c.x + u * sq.cr + v * sq.sr, 0, sq.c.z + u * sq.sr - v * sq.cr);
    if (!ok) { const q = this.masks.nearestOpen(p.x, p.z, 1.0); if (q) p.set(q[0], 0, q[1]); }
    p.y = this.ground(p.x, p.z);
    return p;
  }

  /** choose a walk, preferring ones near the focus point */
  pickWalk(near, radius) {
    let cands = this.walks;
    if (near) {
      cands = [];
      const x0 = Math.floor((near.x - radius) / 64), x1 = Math.floor((near.x + radius) / 64), z0 = Math.floor((near.z - radius) / 64), z1 = Math.floor((near.z + radius) / 64);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const w of this.walkGrid?.get(`${x},${z}`) || []) if (Math.hypot(w.mid.x - near.x, w.mid.z - near.z) < radius) cands.push(w);
      if (cands.length < 5) cands = this.walks;
    }
    const total = cands.reduce((a, w) => a + w.len * w.w, 0);
    let r = Math.random() * total;
    for (const w of cands) { r -= w.len * w.w; if (r <= 0) return w; }
    return cands[0];
  }

  seed(per, near) {
    const linger = Math.random() < 0.3;
    per.linger = linger;
    if (linger) {
      // squares near the view that still have room, weighted by their open area
      const sqs = (near ? this.squares.filter((s) => s.c.distanceTo(near) < 120) : this.squares).map((s) => this.prepSquare(s)).filter((s) => s.n < s.cap);
      let r = Math.random() * sqs.reduce((a, s) => a + s.cap - s.n, 0), sq = null;
      for (const s of sqs) { r -= s.cap - s.n; if (r <= 0) { sq = s; break; } }
      if (!sq) per.linger = false;
      else {
        if (per.sq) per.sq.n--;
        per.sq = sq; sq.n++;
        per.pos = this.inSquare(sq);
        per.goal = per.pos.clone(); per.wait = Math.random() * 6;
      }
    }
    if (!per.linger) {
      if (per.sq) { per.sq.n--; per.sq = null; }
      const w = this.pickWalk(near, 110);
      per.w = w; per.s = Math.random() * w.len; per.dir = Math.random() < 0.5 ? 1 : -1; per.pause = 0;
    }
    per.show = null; // reset smoothing so a re-seeded person appears in place (off-screen)
  }

  rebuild() {
    if (!this.walks.length) return;
    for (const per of this.people) if (per.real) this.real.release(per);
    for (const mesh of this.meshes.values()) { this.scene.remove(mesh); mesh.dispose(); }
    this.meshes.clear();
    const n = this.max;
    this.people = [];
    if (this.squares) for (const s of this.squares) s.n = 0;
    const byType = new Map();
    for (let i = 0; i < n; i++) {
      const per = { phase: Math.random() * 10, speed: rnd(0.07, 0.12), gait: 0, off: rnd(-0.22, 0.22) };
      this.seed(per, null);
      per.type = this.pickType(per.linger ? per.pos : per.w.mid);
      if (!byType.has(per.type)) byType.set(per.type, []);
      byType.get(per.type).push(per);
      this.people.push(per);
    }
    const col = new THREE.Color();
    for (const [type, list] of byType) {
      const geo = this.geos[type].clone();
      const k = list.length;
      const attrs = {
        aPhase: new THREE.InstancedBufferAttribute(new Float32Array(k), 1),
        aGait: new THREE.InstancedBufferAttribute(new Float32Array(k), 1),
        aRate: new THREE.InstancedBufferAttribute(new Float32Array(k), 1),
        aSkin: new THREE.InstancedBufferAttribute(new Float32Array(k * 3), 3),
        aGarment: new THREE.InstancedBufferAttribute(new Float32Array(k * 3), 3),
      };
      for (const [a, v] of Object.entries(attrs)) geo.setAttribute(a, v);
      const mesh = new THREE.InstancedMesh(geo, this.mat, k);
      mesh.frustumCulled = false; mesh.userData.noAO = true; mesh.castShadow = false; mesh.receiveShadow = false;
      list.forEach((per, j) => {
        per.mesh = mesh; per.idx = j;
        attrs.aPhase.setX(j, per.phase);
        attrs.aRate.setX(j, Math.PI * 2 * (per.speed / 0.095) * 0.9);
        col.set(SKIN[(Math.random() * SKIN.length) | 0]); attrs.aSkin.setXYZ(j, col.r, col.g, col.b);
        const g = GARMENT[type]; col.set(g[(Math.random() * g.length) | 0]); attrs.aGarment.setXYZ(j, col.r, col.g, col.b);
      });
      mesh.userData.attrs = attrs;
      this.meshes.set(type, mesh);
      this.scene.add(mesh);
    }
  }

  /** Fixed groups of people (standing crowds, kora walkers) that share the crowd look and shader.
   *  items: [{ pos: Vector3, yaw, type?, gait? }] -> { items, meshes, set(i, pos, yaw, gait) } */
  makeGroup(items) {
    const byType = new Map(), col = new THREE.Color(), meshes = [];
    for (const it of items) { it.type = it.type || this.pickType(it.pos); if (!byType.has(it.type)) byType.set(it.type, []); byType.get(it.type).push(it); }
    for (const [type, list] of byType) {
      const geo = this.geos[type].clone(), k = list.length;
      const attrs = {
        aPhase: new THREE.InstancedBufferAttribute(new Float32Array(k), 1), aGait: new THREE.InstancedBufferAttribute(new Float32Array(k), 1),
        aRate: new THREE.InstancedBufferAttribute(new Float32Array(k), 1), aSkin: new THREE.InstancedBufferAttribute(new Float32Array(k * 3), 3),
        aGarment: new THREE.InstancedBufferAttribute(new Float32Array(k * 3), 3),
      };
      for (const [n, v] of Object.entries(attrs)) geo.setAttribute(n, v);
      const mesh = new THREE.InstancedMesh(geo, this.mat, k); mesh.frustumCulled = false; mesh.userData.noAO = true; mesh.userData.attrs = attrs;
      list.forEach((it, j) => {
        it.mesh = mesh; it.idx = j;
        attrs.aPhase.setX(j, Math.random() * 10); attrs.aRate.setX(j, Math.PI * 2 * 0.8); attrs.aGait.setX(j, it.gait ?? 0);
        col.set(SKIN[(Math.random() * SKIN.length) | 0]); attrs.aSkin.setXYZ(j, col.r, col.g, col.b);
        const g = GARMENT[type]; col.set(g[(Math.random() * g.length) | 0]); attrs.aGarment.setXYZ(j, col.r, col.g, col.b);
        this.q.setFromAxisAngle(this.up, it.yaw || 0); this.m.compose(it.pos, this.q, this.one); mesh.setMatrixAt(j, this.m);
      });
      this.scene.add(mesh); meshes.push(mesh);
    }
    const self = this;
    const grp = {
      items, meshes, visible: true,
      set(it, pos, yaw) {
        it.yaw = yaw; it.at.copy(pos);
        if (it.real) self.m.makeScale(0, 0, 0);            // drawn as a rigged character (RealPeople) instead
        else { self.q.setFromAxisAngle(self.up, yaw); self.m.compose(pos, self.q, self.one); }
        it.mesh.setMatrixAt(it.idx, self.m);
      },
      commit() { for (const m of meshes) { m.instanceMatrix.needsUpdate = true; m.userData.attrs.aGait.needsUpdate = true; } },
      setVisible(v) { grp.visible = v; for (const m of meshes) m.visible = v; },
    };
    for (const it of items) { it.grp = grp; it.at = it.pos.clone(); if (it.yaw === undefined) it.yaw = 0; }
    (this.groups ||= []).push(grp);
    return grp;
  }

  /** the standing and walking groups nearest the camera are drawn as rigged characters too */
  updateGroupsReal(dt, camera) {
    if (!this.groups || !camera) return;
    const changed = this.real.assignStatic(this.groups, camera.position);
    for (const it of changed) { it.grp.set(it, it.at, it.yaw); it.grp.commit(); }
    for (const g of this.groups) {
      if (!g.visible) continue;
      for (const it of g.items) if (it.real) this.real.pose(it, it.at, it.yaw, Math.max(0, it.gait ?? 0), it.speed ?? 0.07, dt);
    }
  }

  update(dt, t, camera) {
    if (!this.people.length) return;
    dt = Math.min(dt, 0.1);
    const n = this.people.length, active = Math.round(n * this.density);
    if (camera) this.real.assign(this.people, active, camera.position);
    // re-seed a few people that drifted far from the view onto paths near it
    this.reseedTimer -= dt;
    if (this.reseedTimer <= 0 && camera) {
      this.reseedTimer = 0.25;
      let budget = 12;
      for (let k = 0; k < n && budget > 0; k++) {
        const per = this.people[(this.rr = ((this.rr || 0) + 1) % n)];
        const pos = per.show || per.pos || this.focus;
        if (pos.distanceTo(this.focus) > 140) { this.seed(per, this.focus); budget--; }
      }
    }
    for (let i = 0; i < n; i++) {
      const per = this.people[i];
      const mesh = per.mesh, attrs = mesh.userData.attrs;
      if (i >= active) { this.m.makeScale(0, 0, 0); mesh.setMatrixAt(per.idx, this.m); continue; }
      let moving = true;
      if (per.linger) {
        const toGoal = this.d.subVectors(per.goal, per.pos); toGoal.y = 0; const dist = toGoal.length();
        if (dist < 0.04) {
          moving = false; per.wait -= dt;
          if (per.wait <= 0) {
            per.goal.copy(this.inSquare(per.sq, per.pos));
            per.wait = 3 + Math.random() * 9;
          }
        } else {
          toGoal.divideScalar(dist);
          per.pos.addScaledVector(toGoal, Math.min(dist, per.speed * 0.7 * dt));
          per.pos.y = this.ground(per.pos.x, per.pos.z);
          per.face = Math.atan2(toGoal.x, toGoal.z);
        }
        this.p.copy(per.pos);
      } else {
        const w = per.w;
        if (per.pause > 0) { per.pause -= dt; moving = false; }
        else {
          per.s += per.speed * per.dir * dt;
          if (per.s > w.len || per.s < 0) {
            const opts = w.next[per.s > w.len ? 0 : 1];
            if (opts.length && Math.random() < 0.85) {
              const e = opts[(Math.random() * opts.length) | 0];
              per.w = e.w; per.dir = e.dir; per.s = e.dir > 0 ? 0 : e.w.len;
            } else { per.dir = -per.dir; per.s = THREE.MathUtils.clamp(per.s, 0, w.len); per.pause = 1 + Math.random() * 2; }
          }
        }
        const W = per.w;
        let lo = 0, hi = W.cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (W.cum[m] <= per.s) lo = m; else hi = m; }
        const a = W.pts[lo], b = W.pts[hi];
        this.p.lerpVectors(a, b, THREE.MathUtils.clamp((per.s - W.cum[lo]) / Math.max(W.cum[hi] - W.cum[lo], 1e-6), 0, 1));
        this.d.subVectors(b, a); this.d.y = 0; this.d.normalize();
        // keep to one side of the path (people keep left), but never sideways into a wall: in a narrow
        // lane the walker closes in towards the middle
        let side = per.off * per.dir;
        for (let k = 0; k < 3; k++) {
          if (!this.masks.blocked(this.p.x - this.d.z * side, this.p.z + this.d.x * side)) break;
          side *= k < 1 ? 0.5 : 0;
        }
        this.p.x += -this.d.z * side; this.p.z += this.d.x * side;
        if (moving) per.face = Math.atan2(this.d.x * per.dir, this.d.z * per.dir);
      }
      // smooth the displayed position: corners and side changes ease instead of snapping
      if (!per.show) per.show = this.p.clone();
      else per.show.lerp(this.p, 1 - Math.exp(-dt * 6));
      per.gait += ((moving ? 1 : 0) - per.gait) * Math.min(1, dt * 4);
      attrs.aGait.setX(per.idx, per.gait);
      const target = per.face ?? 0;
      if (per.yaw === undefined) per.yaw = target;
      let df = target - per.yaw; df = Math.atan2(Math.sin(df), Math.cos(df));
      per.yaw += df * Math.min(1, dt * 4);
      if (camera && per.d2 < NEAR2 && camera.position.y - per.show.y < 1.5) { this.m.makeScale(0, 0, 0); mesh.setMatrixAt(per.idx, this.m); continue; }
      if (per.real) {
        this.real.pose(per, per.show, per.yaw, per.gait, per.speed, dt);
        this.m.makeScale(0, 0, 0); mesh.setMatrixAt(per.idx, this.m);
        continue;
      }
      this.q.setFromAxisAngle(this.up, per.yaw);
      this.m.compose(per.show, this.q, this.one);
      mesh.setMatrixAt(per.idx, this.m);
    }
    for (const mesh of this.meshes.values()) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.attrs.aGait.needsUpdate = true; }
    this.updateGroupsReal(dt, camera);
    this.uTime.value = t;
  }
}
