import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blenderToThree, geoToThree } from '../core/coords.js';

// Lightweight crowds: one InstancedMesh of a low-poly figure with per-instance clothing colour.
// Walkers follow OSM footways/streets; "lingerers" mill around squares and temple plinths.
const CLOTH = ['#b23a2e', '#d98c2b', '#2f5d8a', '#e8e1d0', '#4b6b3a', '#7a2e5a', '#1f1f24', '#c9b27c', '#8a3b1f', '#3c8c86', '#e0a3b0', '#5b4a8a'];
const SQUARES = [
  [27.70430, 85.30640, 5.5], // Basantapur / Maju Dega
  [27.70350, 85.30700, 4.5], // Basantapur Dabali
  [27.70600, 85.30960, 2.5], // Indra Chowk
  [27.70728, 85.31228, 2.5], // Asan
  [27.70060, 85.31180, 3.5], // Dharahara plaza
  [27.70610, 85.31520, 3.0], // Ratna Park
];

// Figure parts are tagged (aPart) so the vertex shader can swing legs and arms around hip/shoulder.
// 0 = torso/head, 1 = left leg, 2 = right leg, 3 = left arm, 4 = right arm.
const HIP = 0.088, SHOULDER = 0.162;
function personGeometry() {
  const tag = (g, c, part) => {
    const n = g.attributes.position.count, a = new Float32Array(n * 3), pa = new Float32Array(n).fill(part);
    for (let i = 0; i < n; i++) a.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1));
    return g.toNonIndexed ? g : g;
  };
  const trouser = [0.3, 0.29, 0.28], skin = [0.62, 0.45, 0.33];
  const legL = new THREE.CylinderGeometry(0.011, 0.009, HIP, 5).translate(-0.012, HIP / 2, 0);
  const legR = new THREE.CylinderGeometry(0.011, 0.009, HIP, 5).translate(0.012, HIP / 2, 0);
  const body = new THREE.CylinderGeometry(0.022, 0.026, 0.082, 7).translate(0, HIP + 0.04, 0);
  const head = new THREE.SphereGeometry(0.018, 7, 5).translate(0, 0.192, 0);
  const armL = new THREE.CylinderGeometry(0.007, 0.006, 0.07, 4).translate(-0.03, SHOULDER - 0.035, 0);
  const armR = new THREE.CylinderGeometry(0.007, 0.006, 0.07, 4).translate(0.03, SHOULDER - 0.035, 0);
  const parts = [tag(legL, trouser, 1), tag(legR, trouser, 2), tag(body, [1, 1, 1], 0), tag(head, skin, 0), tag(armL, [0.92, 0.92, 0.92], 3), tag(armR, [0.92, 0.92, 0.92], 4)];
  return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)).scale(1.15, 1.15, 1.15);
}

function walkMaterial(uTime) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; attribute float aPart; attribute float aPhase; attribute float aGait; attribute float aRate;
        vec3 swingX(vec3 p, float pivot, float a){ p.y -= pivot; float c = cos(a), s = sin(a); p = vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z); p.y += pivot; return p; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float cyc = uTime * aRate + aPhase;
        float sw = sin(cyc) * 0.55 * aGait;
        if (aPart > 0.5 && aPart < 1.5) transformed = swingX(transformed, ${(HIP * 1.15).toFixed(4)}, sw);
        else if (aPart > 1.5 && aPart < 2.5) transformed = swingX(transformed, ${(HIP * 1.15).toFixed(4)}, -sw);
        else if (aPart > 2.5 && aPart < 3.5) transformed = swingX(transformed, ${(SHOULDER * 1.15).toFixed(4)}, -sw * 0.8);
        else if (aPart > 3.5) transformed = swingX(transformed, ${(SHOULDER * 1.15).toFixed(4)}, sw * 0.8);
        transformed.y += abs(cos(cyc)) * 0.0035 * aGait;`);
  };
  return m;
}

export class Pedestrians {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.walks = []; this.people = []; this.max = 600; this.density = 1;
    this.geo = personGeometry();
    this.mat = walkMaterial(this.uTime = { value: 0 });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.d = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0); this.one = new THREE.Vector3(1, 1, 1);
  }

  addWalks(streets) {
    const h = (x, z) => Math.max(this.terrain.heightAt(x, z), 0) + 0.03;
    for (const w of streets.walks) {
      const pts = w.pts.map(([x, y]) => { const v = blenderToThree(x, y, 0); v.y = h(v.x, v.z); return v; });
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
      if (cum[cum.length - 1] > 1) this.walks.push({ pts, cum, len: cum[cum.length - 1], w: w.w });
    }
    this.squares = SQUARES.map(([la, lo, r]) => { const c = geoToThree(la, lo); c.y = h(c.x, c.z); return { c, r }; });
    this.rebuild();
  }

  setQuality(p) { this.max = p.pedestrians; this.rebuild(); }
  setDensity(d) { this.density = d; }

  rebuild() {
    if (!this.walks.length) return;
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); }
    const n = this.max;
    this.geo = personGeometry();
    this.aPhase = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.aGait = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.aRate = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.geo.setAttribute('aPhase', this.aPhase); this.geo.setAttribute('aGait', this.aGait); this.geo.setAttribute('aRate', this.aRate);
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, n);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false;
    const total = this.walks.reduce((a, w) => a + w.len * w.w, 0);
    const col = new THREE.Color();
    this.people = [];
    for (let i = 0; i < n; i++) {
      const linger = i % 3 === 0;
      const per = { linger, phase: Math.random() * 10, speed: THREE.MathUtils.randFloat(0.08, 0.13), gait: 0, off: THREE.MathUtils.randFloatSpread(0.5), order: Math.random() };
      if (linger) {
        const sq = this.squares[(Math.random() * this.squares.length) | 0];
        per.sq = sq; per.pos = sq.c.clone().add(new THREE.Vector3(THREE.MathUtils.randFloatSpread(sq.r * 2), 0, THREE.MathUtils.randFloatSpread(sq.r * 2)));
        per.goal = per.pos.clone(); per.wait = Math.random() * 6;
      } else {
        let r = Math.random() * total; let w = this.walks[0];
        for (const q of this.walks) { r -= q.len * q.w; if (r <= 0) { w = q; break; } }
        per.w = w; per.s = Math.random() * w.len; per.dir = Math.random() < 0.5 ? 1 : -1;
      }
      col.set(CLOTH[(Math.random() * CLOTH.length) | 0]);
      this.mesh.setColorAt(i, col);
      this.aPhase.setX(i, per.phase);
      this.aRate.setX(i, Math.PI * 2 * 0.95 * (per.speed / 0.105));
      this.people.push(per);
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.scene.add(this.mesh);
  }

  update(dt, t) {
    if (!this.mesh) return;
    const n = this.people.length, active = Math.round(n * this.density);
    for (let i = 0; i < n; i++) {
      const per = this.people[i];
      if (i >= active) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); continue; }
      let moving = true;
      if (per.linger) {
        const toGoal = this.d.subVectors(per.goal, per.pos); const dist = toGoal.length();
        if (dist < 0.05) {
          moving = false; per.wait -= dt;
          if (per.wait <= 0) { per.goal.copy(per.sq.c).add(new THREE.Vector3(THREE.MathUtils.randFloatSpread(per.sq.r * 2), 0, THREE.MathUtils.randFloatSpread(per.sq.r * 2))); per.wait = 2 + Math.random() * 8; }
        } else { toGoal.divideScalar(dist); per.pos.addScaledVector(toGoal, Math.min(dist, per.speed * 0.6 * dt)); per.face = Math.atan2(toGoal.x, toGoal.z); }
        this.p.copy(per.pos);
      } else {
        const w = per.w; per.s += per.speed * per.dir * dt;
        if (per.s > w.len || per.s < 0) { per.dir = -per.dir; per.s = THREE.MathUtils.clamp(per.s, 0, w.len); }
        let lo = 0, hi = w.cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (w.cum[m] <= per.s) lo = m; else hi = m; }
        const a = w.pts[lo], b = w.pts[hi];
        this.p.lerpVectors(a, b, (per.s - w.cum[lo]) / Math.max(w.cum[hi] - w.cum[lo], 1e-6));
        this.d.subVectors(b, a).normalize().multiplyScalar(per.dir);
        this.p.x += -this.d.z * per.off; this.p.z += this.d.x * per.off;
        per.face = Math.atan2(this.d.x, this.d.z);
      }
      per.gait += ((moving ? 1 : 0) - per.gait) * Math.min(1, dt * 5);
      this.aGait.setX(i, per.gait);
      const target = per.face || 0;
      let df = target - (per.yaw ?? target); df = Math.atan2(Math.sin(df), Math.cos(df));
      per.yaw = (per.yaw ?? target) + df * Math.min(1, dt * 6);
      this.q.setFromAxisAngle(this.up, per.yaw);
      this.m.compose(this.p, this.q, this.one);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aGait.needsUpdate = true;
    this.uTime.value = t;
  }
}
