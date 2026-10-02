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

function personGeometry() {
  const legs = new THREE.CylinderGeometry(0.022, 0.026, 0.085, 5).translate(0, 0.0425, 0);
  const body = new THREE.CylinderGeometry(0.026, 0.03, 0.085, 6).translate(0, 0.125, 0);
  const head = new THREE.SphereGeometry(0.021, 6, 4).translate(0, 0.19, 0);
  const tone = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  // vertex colour = multiplier: legs dark, body = instance colour, head = skin
  return mergeGeometries([tone(legs, [0.35, 0.33, 0.32]), tone(body, [1, 1, 1]), tone(head, [0.62, 0.45, 0.33])]).scale(1.15, 1.15, 1.15);
}

export class Pedestrians {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.walks = []; this.people = []; this.max = 600; this.density = 1;
    this.geo = personGeometry();
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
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
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, n);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false;
    const total = this.walks.reduce((a, w) => a + w.len * w.w, 0);
    const col = new THREE.Color();
    this.people = [];
    for (let i = 0; i < n; i++) {
      const linger = i % 3 === 0;
      const per = { linger, phase: Math.random() * 10, speed: THREE.MathUtils.randFloat(0.12, 0.22), off: THREE.MathUtils.randFloatSpread(0.5), order: Math.random() };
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
      const bob = moving ? Math.abs(Math.sin(t * 9 + per.phase)) * 0.012 : 0;
      this.p.y += bob;
      this.q.setFromAxisAngle(this.up, per.face || 0);
      this.m.compose(this.p, this.q, this.one);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
