import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blenderToThree, geoToThree } from '../core/coords.js';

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

const S = 0.215; // figure height in world units (matches the stylised scale of the city)
const HIP = 0.47 * S, SHOULDER = 0.79 * S;
const SKIN = ['#8d5a3b', '#9c6a46', '#a8754f', '#b5835c', '#c4946b', '#7d4f33', '#b07850'];
const HAIR = [0.04, 0.035, 0.03];

const SQUARES = [
  [27.70430, 85.30640, 5.5], [27.70350, 85.30700, 4.5], [27.70600, 85.30960, 2.5], [27.70728, 85.31228, 2.5],
  [27.70060, 85.31180, 3.5], [27.70610, 85.31520, 3.0], [27.67345, 85.32504, 4.0], [27.67208, 85.42813, 4.0],
  [27.67141, 85.42937, 3.0], [27.72139, 85.36204, 5.5], [27.71494, 85.29039, 3.5], [27.71058, 85.34828, 1.1], [27.71003, 85.34921, 0.7],
];
const STUPAS = [[27.72139, 85.36204], [27.71494, 85.29039]];

// --- geometry helpers -------------------------------------------------------------------------
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function part(geo, { color = [1, 1, 1], part = 0, tint = 0, skin = 0 }) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), pa = new Float32Array(n).fill(part), ti = new Float32Array(n).fill(tint), sk = new Float32Array(n).fill(skin);
  for (let i = 0; i < n; i++) col.set(color, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1));
  g.setAttribute('aTint', new THREE.BufferAttribute(ti, 1));
  g.setAttribute('aSkinM', new THREE.BufferAttribute(sk, 1));
  return g;
}
const cyl = (rt, rb, h, y, x = 0, z = 0, seg = 8) => new THREE.CylinderGeometry(rt * S, rb * S, h * S, seg).translate(x * S, (y + h / 2) * S, z * S);
const box = (w, h, d, y, x = 0, z = 0) => new THREE.BoxGeometry(w * S, h * S, d * S).translate(x * S, (y + h / 2) * S, z * S);
const sph = (r, y, x = 0, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r * S, 8, 6).scale(sx, sy, sz).translate(x * S, y * S, z * S);

function head(list, { hair = 'short', cap = null, capColor }) {
  list.push(part(sph(0.075, 0.885), { skin: 1 }));
  list.push(part(cyl(0.035, 0.04, 0.06, 0.78), { skin: 1 })); // neck
  if (hair === 'short') list.push(part(sph(0.078, 0.905, 0, -0.008, 1, 0.75, 1), { color: HAIR }));
  if (hair === 'bun') { list.push(part(sph(0.079, 0.9, 0, -0.01, 1, 0.8, 1), { color: HAIR })); list.push(part(sph(0.04, 0.9, 0, -0.08), { color: HAIR })); }
  if (hair === 'long') { list.push(part(sph(0.079, 0.9, 0, -0.01, 1, 0.8, 1), { color: HAIR })); list.push(part(box(0.13, 0.2, 0.04, 0.66, 0, -0.06), { color: HAIR })); }
  if (cap === 'topi') { // Nepali topi: slightly taller at the front, tilted
    const g = cyl(0.074, 0.08, 0.075, 0.93); g.rotateX(-0.12);
    list.push(part(g, { color: capColor }));
  }
}
function arms(list, { sleeve, tint = 0, bare = false }) {
  for (const [s, p] of [[-1, 3], [1, 4]]) {
    list.push(part(cyl(0.032, 0.028, bare ? 0.12 : 0.27, SHOULDER / S - (bare ? 0.12 : 0.27), s * 0.135), bare ? { skin: 1, part: p } : { color: sleeve, part: p, tint }));
    if (!bare) list.push(part(cyl(0.024, 0.022, 0.09, SHOULDER / S - 0.36, s * 0.135), { skin: 1, part: p }));
    else list.push(part(cyl(0.026, 0.022, 0.21, SHOULDER / S - 0.33, s * 0.135), { skin: 1, part: p }));
  }
}
function legs(list, { color, tint = 0, shoe = [0.08, 0.07, 0.06] }) {
  for (const [s, p] of [[-1, 1], [1, 2]]) {
    list.push(part(cyl(0.045, 0.036, 0.45, 0.03, s * 0.055), { color, part: p, tint }));
    list.push(part(box(0.07, 0.035, 0.12, 0.0, s * 0.055, 0.02), { color: shoe, part: p }));
  }
}

const TYPES = {
  daura: () => { // daura-suruwal, waistcoat, dhaka topi
    const L = []; legs(L, { color: [1, 1, 1], tint: 1 });
    L.push(part(cyl(0.11, 0.15, 0.42, 0.33), { color: [1, 1, 1], tint: 1 }));          // daura skirt to the knee
    L.push(part(cyl(0.115, 0.12, 0.3, 0.48), { color: hex('#2b2d33') }));             // waistcoat (istakot)
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { cap: 'topi', capColor: hex('#9b3b2e') });
    return L;
  },
  newarMan: () => { // white tapālan / suruwal with a black topi
    const L = []; legs(L, { color: hex('#e9e4d8') });
    L.push(part(cyl(0.11, 0.14, 0.4, 0.36), { color: hex('#eee9dc') }));
    L.push(part(cyl(0.12, 0.125, 0.28, 0.5), { color: [1, 1, 1], tint: 1 }));          // jacket
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { cap: 'topi', capColor: hex('#16161a') });
    return L;
  },
  sari: () => {
    const L = []; legs(L, { color: hex('#6b4a3a') });
    L.push(part(cyl(0.11, 0.17, 0.5, 0.02), { color: [1, 1, 1], tint: 1 }));           // pleated sari to the ankle
    L.push(part(cyl(0.1, 0.11, 0.27, 0.52), { color: [1, 1, 1], tint: 1 }));
    { const g = box(0.06, 0.36, 0.2, 0.44, 0.06, 0); g.rotateZ(0.45); L.push(part(g, { color: [0.85, 0.85, 0.85], tint: 1 })); } // pallu over the shoulder
    arms(L, { bare: true });
    head(L, { hair: 'bun' });
    return L;
  },
  haku: () => { // Newar haku patasi: black sari with a red border, red shawl
    const L = []; legs(L, { color: hex('#2a2222') });
    L.push(part(cyl(0.11, 0.165, 0.42, 0.1), { color: hex('#141215') }));
    L.push(part(cyl(0.166, 0.17, 0.08, 0.02), { color: hex('#a3161e') }));             // red border at the hem
    L.push(part(cyl(0.1, 0.11, 0.27, 0.52), { color: hex('#141215') }));
    { const g = box(0.24, 0.16, 0.16, 0.6, 0, 0); L.push(part(g, { color: [1, 1, 1], tint: 1 })); } // shawl (red/maroon)
    arms(L, { sleeve: hex('#141215') });
    head(L, { hair: 'bun' });
    return L;
  },
  kurta: () => { // kurta-suruwal with dupatta
    const L = []; legs(L, { color: hex('#e6dccb') });
    L.push(part(cyl(0.1, 0.14, 0.42, 0.33), { color: [1, 1, 1], tint: 1 }));
    L.push(part(cyl(0.1, 0.11, 0.28, 0.5), { color: [1, 1, 1], tint: 1 }));
    { const g = box(0.27, 0.05, 0.18, 0.74, 0, 0.0); L.push(part(g, { color: hex('#f2efe6') })); } // dupatta across the shoulders
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: 'long' });
    return L;
  },
  modernMan: () => {
    const L = []; legs(L, { color: hex('#2c3e5c'), shoe: hex('#d8d8d8') });               // jeans + trainers
    L.push(part(cyl(0.11, 0.115, 0.34, 0.45), { color: [1, 1, 1], tint: 1 }));          // t-shirt / jacket
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: 'short' });
    return L;
  },
  modernWoman: () => {
    const L = []; legs(L, { color: hex('#2a3550') });
    L.push(part(cyl(0.1, 0.115, 0.34, 0.45), { color: [1, 1, 1], tint: 1 }));
    arms(L, { sleeve: [1, 1, 1], tint: 1 });
    head(L, { hair: 'long' });
    return L;
  },
  monk: () => { // maroon robes, shaved head
    const L = []; legs(L, { color: hex('#6e1a1f') });
    L.push(part(cyl(0.11, 0.16, 0.52, 0.02), { color: hex('#7a1d22') }));
    L.push(part(cyl(0.1, 0.12, 0.27, 0.52), { color: hex('#7a1d22') }));
    { const g = box(0.08, 0.34, 0.21, 0.46, -0.05, 0); g.rotateZ(-0.4); L.push(part(g, { color: hex('#d9a227') })); } // saffron sash
    arms(L, { bare: true });
    head(L, { hair: 'none' });
    return L;
  },
  porter: () => { // everyday clothes + doko basket on the back with a namlo strap
    const L = []; legs(L, { color: hex('#3b3a36') });
    L.push(part(cyl(0.11, 0.115, 0.34, 0.45), { color: [1, 1, 1], tint: 1 }));
    L.push(part(cyl(0.14, 0.08, 0.38, 0.42, 0, -0.17, 10), { color: hex('#8a6a3c') }));   // doko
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
  monk: ['#7a1d22'], porter: ['#6d4c41', '#455a64', '#8d6e63', '#33691e'],
};

function crowdMaterial(uTime, uHoli) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uHoli = uHoli;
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
        float cyc = uTime * aRate + aPhase;
        float sw = sin(cyc) * 0.5 * aGait;
        if (aPart > 0.5 && aPart < 1.5) transformed = swingX(transformed, ${HIP.toFixed(4)}, sw);
        else if (aPart > 1.5 && aPart < 2.5) transformed = swingX(transformed, ${HIP.toFixed(4)}, -sw);
        else if (aPart > 2.5 && aPart < 3.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, -sw * 0.7);
        else if (aPart > 3.5) transformed = swingX(transformed, ${SHOULDER.toFixed(4)}, sw * 0.7);
        transformed.y += (abs(cos(cyc)) - 0.6) * 0.0025 * aGait;
        vHoliPos = position; vHoliSeed = aPhase;`);
    // Holi: people get splashed with coloured powder (abir) when the festival is on
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uHoli; varying vec3 vHoliPos; varying float vHoliSeed;
        float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uHoli > 0.001) {
          vec3 q = floor(vHoliPos * 70.0 + vHoliSeed * 13.0);
          float n = hh(q), k = hh(q + 7.1);
          vec3 c = k < 0.2 ? vec3(1.0, 0.1, 0.55) : k < 0.4 ? vec3(0.1, 0.85, 0.25) : k < 0.6 ? vec3(1.0, 0.85, 0.05) : k < 0.8 ? vec3(0.2, 0.45, 1.0) : vec3(0.65, 0.2, 0.95);
          float cover = 0.35 + 0.4 * hh(vec3(vHoliSeed * 91.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, step(1.0 - cover, n) * uHoli * 0.9);
        }`);
  };
  return m;
}

const rnd = (a, b) => a + Math.random() * (b - a);

export class Pedestrians {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.walks = []; this.people = []; this.meshes = new Map(); this.max = 600; this.density = 1;
    this.uTime = { value: 0 }; this.uHoli = { value: 0 };
    this.mat = crowdMaterial(this.uTime, this.uHoli);
    this.geos = Object.fromEntries(Object.entries(TYPES).map(([k, f]) => [k, mergeGeometries(f())]));
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.d = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0); this.one = new THREE.Vector3(1, 1, 1);
    this.focus = new THREE.Vector3(); this.reseedTimer = 0;
    this.stupas = STUPAS.map(([la, lo]) => geoToThree(la, lo));
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0) + 0.03; }

  addWalks(streets) {
    for (const w of streets.walks) {
      const pts = w.pts.map(([x, y]) => { const v = blenderToThree(x, y, 0); v.y = this.ground(v.x, v.z); return v; });
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
      const len = cum[cum.length - 1];
      if (len > 1) this.walks.push({ pts, cum, len, w: w.w, mid: pts[pts.length >> 1], next: [[], []] });
    }
    this.connect();
    if (!this.squares) this.squares = SQUARES.map(([la, lo, r]) => { const c = geoToThree(la, lo); c.y = this.ground(c.x, c.z); return { c, r }; });
    if (!this.people.length) this.rebuild();
  }

  connect() {
    const key = (v) => `${Math.round(v.x / 0.5)},${Math.round(v.z / 0.5)}`;
    const nodes = new Map();
    const add = (k, e) => { if (!nodes.has(k)) nodes.set(k, []); nodes.get(k).push(e); };
    for (const w of this.walks) { add(key(w.pts[0]), { w, dir: 1 }); add(key(w.pts[w.pts.length - 1]), { w, dir: -1 }); }
    for (const w of this.walks) {
      w.next[0] = (nodes.get(key(w.pts[w.pts.length - 1])) || []).filter((e) => e.w !== w);
      w.next[1] = (nodes.get(key(w.pts[0])) || []).filter((e) => e.w !== w);
    }
  }

  setQuality(p) { if (p.pedestrians !== this.max || !this.people.length) { this.max = p.pedestrians; this.rebuild(); } }
  setDensity(d) { this.density = d; }
  setFocus(v) { this.focus.copy(v); }

  pickType(pos) {
    const nearStupa = pos && this.stupas.some((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 25);
    const mix = MIX.map(([k, w]) => [k, k === 'monk' && nearStupa ? w * 8 : w]);
    let r = Math.random() * mix.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of mix) { r -= w; if (r <= 0) return k; }
    return 'modernMan';
  }

  /** choose a walk, preferring ones near the focus point */
  pickWalk(near, radius) {
    let cands = this.walks;
    if (near) {
      cands = this.walks.filter((w) => Math.hypot(w.mid.x - near.x, w.mid.z - near.z) < radius);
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
      const sqs = near ? this.squares.filter((s) => s.c.distanceTo(near) < 120) : this.squares;
      const pool = sqs.length ? sqs : this.squares;
      const sq = pool[(Math.random() * pool.length) | 0];
      per.sq = sq;
      per.pos = sq.c.clone().add(new THREE.Vector3(rnd(-sq.r, sq.r), 0, rnd(-sq.r, sq.r)));
      per.pos.y = this.ground(per.pos.x, per.pos.z);
      per.goal = per.pos.clone(); per.wait = Math.random() * 6;
    } else {
      const w = this.pickWalk(near, 110);
      per.w = w; per.s = Math.random() * w.len; per.dir = Math.random() < 0.5 ? 1 : -1; per.pause = 0;
    }
    per.show = null; // reset smoothing so a re-seeded person appears in place (off-screen)
  }

  rebuild() {
    if (!this.walks.length) return;
    for (const mesh of this.meshes.values()) { this.scene.remove(mesh); mesh.dispose(); }
    this.meshes.clear();
    const n = this.max;
    this.people = [];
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
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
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
      const mesh = new THREE.InstancedMesh(geo, this.mat, k); mesh.frustumCulled = false; mesh.userData.attrs = attrs;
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
    return {
      items, meshes,
      set(it, pos, yaw) { self.q.setFromAxisAngle(self.up, yaw); self.m.compose(pos, self.q, self.one); it.mesh.setMatrixAt(it.idx, self.m); },
      commit() { for (const m of meshes) { m.instanceMatrix.needsUpdate = true; m.userData.attrs.aGait.needsUpdate = true; } },
      setVisible(v) { for (const m of meshes) m.visible = v; },
    };
  }

  update(dt, t, camera) {
    if (!this.people.length) return;
    dt = Math.min(dt, 0.1);
    const n = this.people.length, active = Math.round(n * this.density);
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
            per.goal.copy(per.sq.c).add(new THREE.Vector3(rnd(-per.sq.r, per.sq.r), 0, rnd(-per.sq.r, per.sq.r)));
            per.goal.y = this.ground(per.goal.x, per.goal.z);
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
        // keep to one side of the path; the side is relative to walking direction (people keep left)
        const side = per.off * per.dir;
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
      this.q.setFromAxisAngle(this.up, per.yaw);
      this.m.compose(per.show, this.q, this.one);
      mesh.setMatrixAt(per.idx, this.m);
    }
    for (const mesh of this.meshes.values()) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.attrs.aGait.needsUpdate = true; }
    this.uTime.value = t;
  }
}
