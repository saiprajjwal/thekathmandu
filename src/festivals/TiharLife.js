import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// The life of Tihar beyond the lights (used by Tihar.js):
//  - Bazaars: stalls in Asan, Indra Chowk, New Road and Khichapokhari heaped with sayapatri
//    (marigold) and makhamali garlands, diyas, sel roti, fireworks and strings of lights, with crowds.
//  - Gamala: potted marigolds at doorsteps; Laxmi's red footprints (paila) leading in from rangoli.
//  - Deusi-bhailo groups gathered in front of houses.
//  - Kukur Tihar: dogs wearing marigold garlands; Gai Tihar: garlanded cows; Kaag Tihar: crows on rooftops.
//  - At night: children's jhirjhire (sparklers), charkhi (ground spinners) and fireworks over the city,
//    with crackle and pop sounds when sound is on.

const rnd = (a, b) => a + Math.random() * (b - a);
const MARKETS = [[27.70728, 85.31228, 6], [27.70602, 85.30961, 5], [27.70316, 85.31295, 7], [27.70250, 85.31155, 4]];
const GOODS = ['#ff8c1a', '#ffc21a', '#ff8c1a', '#7b1fa2', '#c2185b', '#ffb300', '#e65100', '#8d6e63', '#d84315', '#fff3e0'];
const TARP = ['#c62828', '#f9a825', '#1565c0', '#2e7d32', '#ef6c00'];
const ORANGE = new THREE.Color('#ff8c1a'), YELLOW = new THREE.Color('#ffc21a');

function merge(geos) {
  const pos = [];
  for (const g of geos) pos.push(...(g.index ? g.toNonIndexed() : g).attributes.position.array);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

export class TiharLife {
  constructor({ group, terrain, pedestrians, audio, uLevel }) {
    Object.assign(this, { group, terrain, pedestrians, audio, uLevel });
    this.bursts = Array.from({ length: 10 }, () => ({ start: -100, c: new THREE.Vector3(), col: new THREE.Color() }));
    this.nextBurst = 1; this.nextPop = 0.5;
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0); }

  /** everything that is regenerated around the camera; `sites` = doorstep positions from the diya pass */
  build(center, radius, sites) {
    this.center = center.clone(); this.radius = radius;
    this.buildMarkets();
    this.buildGamalaAndPaila(sites);
    this.buildAnimals(center, radius);
    this.buildFireworks();
    this.buildSparklers(sites);
    this.addCrowds(sites);
  }

  // ------------------------------------------------------------------ bazaars
  buildMarkets() {
    const walks = this.pedestrians.walks, stalls = [];
    for (const [la, lo, r] of MARKETS) {
      const c = geoToThree(la, lo);
      if (c.distanceTo(this.center) > this.radius * 1.5) continue;
      for (const w of walks) {
        if (!w.pts.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < r)) continue;
        for (let i = 0; i < w.pts.length - 1; i++) {
          const a = w.pts[i], b = w.pts[i + 1], L = a.distanceTo(b), d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
          for (let s = 0.3; s < L; s += 0.4) {
            const p = a.clone().addScaledVector(d, s);
            if (Math.hypot(p.x - c.x, p.z - c.z) > r || Math.random() < 0.3) continue;
            p.addScaledVector(n, (Math.random() < 0.5 ? -1 : 1) * rnd(0.32, 0.42));
            stalls.push({ p, ang: Math.atan2(d.x, d.z) });
          }
        }
      }
    }
    this.stallCount = stalls.length;
    if (!stalls.length) return;
    const n = stalls.length;
    const mk = (geo, color) => new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), n);
    const table = mk(new THREE.BoxGeometry(0.3, 0.12, 0.2).translate(0, 0.06, 0), 0x6d4c31);
    // goods: a heap (marigold garlands, makhamali, diyas, sel roti...)
    const heap = mk(new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.55, 0.85).translate(0, 0.12, 0), 0xffffff);
    const tarp = mk(new THREE.BoxGeometry(0.42, 0.012, 0.3).translate(0, 0.32, 0), 0xffffff);
    tarp.material.side = THREE.DoubleSide;
    // hanging garland strands under the awning
    const strand = merge([-0.15, -0.075, 0, 0.075, 0.15].map((x) => new THREE.CylinderGeometry(0.012, 0.012, 0.14, 5).translate(x, 0.24, 0.13)));
    const garlands = mk(strand, 0xffffff);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    stalls.forEach((s, i) => {
      s.p.y = this.ground(s.p.x, s.p.z) + 0.03;
      q.setFromAxisAngle(up, s.ang); m.compose(s.p, q, one);
      for (const im of [table, heap, tarp, garlands]) im.setMatrixAt(i, m);
      heap.setColorAt(i, col.set(GOODS[(Math.random() * GOODS.length) | 0]));
      tarp.setColorAt(i, col.set(TARP[(Math.random() * TARP.length) | 0]));
      garlands.setColorAt(i, Math.random() < 0.7 ? ORANGE : YELLOW);
    });
    for (const im of [table, heap, tarp, garlands]) { im.castShadow = true; this.group.add(im); }
    this.marketSquares = MARKETS.map(([la, lo, r]) => { const c = geoToThree(la, lo); c.y = this.ground(c.x, c.z); return { c, r: r * 0.5 }; });
  }

  // ------------------------------------------------------------------ gamala + Laxmi paila
  buildGamalaAndPaila(sites) {
    const pots = sites.filter(() => Math.random() < 0.22).slice(0, 2500);
    if (pots.length) {
      const pot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.025, 0.06, 8).translate(0, 0.03, 0), new THREE.MeshStandardMaterial({ color: 0x9c4a2a, roughness: 0.9 }), pots.length);
      const flw = new THREE.InstancedMesh(merge([new THREE.SphereGeometry(0.03, 7, 5).translate(0, 0.085, 0), new THREE.SphereGeometry(0.022, 6, 4).translate(0.025, 0.075, 0.01), new THREE.SphereGeometry(0.022, 6, 4).translate(-0.022, 0.078, -0.012)]), new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: 0x331100 }), pots.length);
      const m = new THREE.Matrix4();
      pots.forEach((p, i) => {
        m.makeTranslation(p.x, p.y - 0.02, p.z); pot.setMatrixAt(i, m); flw.setMatrixAt(i, m);
        flw.setColorAt(i, Math.random() < 0.65 ? ORANGE : (Math.random() < 0.5 ? YELLOW : new THREE.Color('#8e24aa')));
      });
      this.group.add(pot, flw);
    }
    // red footprints leading from the street to the door (a few per street)
    const steps = [];
    for (const p of sites) {
      if (Math.random() > 0.035 || !p.dir) continue;
      for (let k = 0; k < 4; k++) {
        const side = k % 2 ? 0.018 : -0.018;
        steps.push({ x: p.x - p.dir.x * (0.06 + k * 0.05) + -p.dir.z * side, z: p.z - p.dir.z * (0.06 + k * 0.05) + p.dir.x * side, a: Math.atan2(p.dir.x, p.dir.z) });
      }
    }
    if (steps.length) {
      const g = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2).scale(0.012, 1, 0.024);
      const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xc8102e, polygonOffset: true, polygonOffsetFactor: -3 }), steps.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      steps.forEach((s, i) => { q.setFromAxisAngle(up, s.a); m.compose(new THREE.Vector3(s.x, this.ground(s.x, s.z) + 0.036, s.z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); });
      this.group.add(im);
    }
  }

  // ------------------------------------------------------------------ dogs, cows, crows
  buildAnimals(center, radius) {
    const walks = this.pedestrians.walks.filter((w) => Math.hypot(w.mid.x - center.x, w.mid.z - center.z) < radius);
    if (!walks.length) return;
    const dogGeo = merge([
      new THREE.BoxGeometry(0.1, 0.045, 0.04).translate(0, 0.07, 0),
      new THREE.BoxGeometry(0.04, 0.038, 0.035).translate(0.065, 0.095, 0),
      new THREE.BoxGeometry(0.02, 0.012, 0.016).translate(0.09, 0.09, 0),
      new THREE.BoxGeometry(0.035, 0.008, 0.008).rotateZ(0.6).translate(-0.062, 0.095, 0),
      ...[[0.035, 0.013], [0.035, -0.013], [-0.035, 0.013], [-0.035, -0.013]].map(([x, z]) => new THREE.BoxGeometry(0.012, 0.05, 0.012).translate(x, 0.025, z)),
    ]);
    const garland = new THREE.TorusGeometry(0.024, 0.008, 5, 10).rotateY(Math.PI / 2).translate(0.048, 0.085, 0);
    const nDogs = Math.min(60, walks.length * 2);
    this.dogs = new THREE.InstancedMesh(dogGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), nDogs);
    this.dogGarlands = new THREE.InstancedMesh(garland, new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.8 }), nDogs);
    this.dogData = [];
    const col = new THREE.Color();
    for (let i = 0; i < nDogs; i++) {
      const w = walks[(Math.random() * walks.length) | 0];
      this.dogData.push({ w, s: Math.random() * w.len, dir: Math.random() < 0.5 ? 1 : -1, speed: rnd(0.05, 0.12), pause: Math.random() * 4, off: rnd(-0.3, 0.3), yaw: 0 });
      this.dogs.setColorAt(i, col.set(['#5a3a22', '#c8a27a', '#1e1a18', '#e8dccb', '#8b5a2b'][(Math.random() * 5) | 0]));
    }
    this.dogs.castShadow = true;
    this.group.add(this.dogs, this.dogGarlands);

    // a few garlanded cows standing in the streets and squares
    const cowGeo = merge([
      new THREE.BoxGeometry(0.26, 0.11, 0.1).translate(0, 0.16, 0),
      new THREE.BoxGeometry(0.08, 0.07, 0.065).translate(0.16, 0.2, 0),
      new THREE.BoxGeometry(0.01, 0.04, 0.01).rotateZ(0.4).translate(0.17, 0.25, 0.025), new THREE.BoxGeometry(0.01, 0.04, 0.01).rotateZ(0.4).translate(0.17, 0.25, -0.025),
      ...[[0.09, 0.035], [0.09, -0.035], [-0.09, 0.035], [-0.09, -0.035]].map(([x, z]) => new THREE.BoxGeometry(0.025, 0.11, 0.025).translate(x, 0.055, z)),
    ]);
    const nCows = 8;
    const cows = new THREE.InstancedMesh(cowGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), nCows);
    const cg = new THREE.InstancedMesh(new THREE.TorusGeometry(0.05, 0.014, 5, 12).rotateY(Math.PI / 2).translate(0.13, 0.17, 0), new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.8 }), nCows);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < nCows; i++) {
      const w = walks[(Math.random() * walks.length) | 0], p = w.pts[(Math.random() * w.pts.length) | 0].clone();
      p.y = this.ground(p.x, p.z) + 0.03; q.setFromAxisAngle(up, Math.random() * Math.PI * 2);
      m.compose(p, q, one); cows.setMatrixAt(i, m); cg.setMatrixAt(i, m);
      cows.setColorAt(i, col.set(['#f2efe9', '#d9c7a8', '#8b6b4a'][i % 3]));
    }
    cows.castShadow = true;
    this.group.add(cows, cg);

    // crows perched on roof edges around the camera
    const crowGeo = merge([new THREE.BoxGeometry(0.05, 0.022, 0.018).translate(0, 0.02, 0), new THREE.BoxGeometry(0.018, 0.018, 0.016).translate(0.03, 0.034, 0), new THREE.BoxGeometry(0.014, 0.004, 0.006).translate(0.045, 0.032, 0)]);
    const nCrows = 70;
    const crows = new THREE.InstancedMesh(crowGeo, new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.6 }), nCrows);
    for (let i = 0; i < nCrows; i++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * radius * 0.6;
      const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
      const p = new THREE.Vector3(x, this.ground(x, z) + rnd(0.9, 2.2), z);
      q.setFromAxisAngle(up, Math.random() * Math.PI * 2); m.compose(p, q, one); crows.setMatrixAt(i, m);
    }
    this.group.add(crows);
  }

  // ------------------------------------------------------------------ fireworks, sparklers, ground spinners (GPU)
  buildFireworks() {
    const N = 160, B = this.bursts.length;
    const pos = new Float32Array(N * B * 3), dir = new Float32Array(N * B * 3), bi = new Float32Array(N * B);
    for (let b = 0; b < B; b++) for (let i = 0; i < N; i++) {
      const k = b * N + i, u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      dir.set([s * Math.cos(th), u, s * Math.sin(th)], k * 3); bi[k] = b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(bi, 1));
    this.fwU = { uTime: U.uTime, uNight: U.uNight, uLevel: this.uLevel, uScale: { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) },
      uC: { value: this.bursts.map(() => new THREE.Vector4(0, -999, 0, -100)) }, uCol: { value: this.bursts.map(() => new THREE.Vector3(1, 0.8, 0.4)) } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.fwU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uTime; uniform float uScale; uniform vec4 uC[10]; uniform vec3 uCol[10];
        attribute vec3 aDir; attribute float aB; varying vec3 vCol; varying float vA;
        void main(){
          int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          vec3 p = c.xyz + aDir * (3.2 * (1.0 - exp(-t * 2.2))) + vec3(0.0, -0.9 * t * t, 0.0);
          vA = (t > 0.0 && t < 2.2) ? (1.0 - t / 2.2) : 0.0;
          vCol = uCol[b];
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.5 / -mv.z, 1.0, 10.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float uNight; uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * uLevel * smoothstep(0.3, 0.8, uNight);
          gl_FragColor = vec4(vCol * 2.5, a); }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
    this.group.add(pts);
  }

  buildSparklers(sites) {
    // jhirjhire held at doorsteps (sparks around a hand-height point) and charkhi spinning on the ground
    const emitters = sites.filter(() => Math.random() < 0.06).slice(0, 220);
    const S = 28, n = emitters.length * S;
    if (!n) return;
    const pos = new Float32Array(n * 3), seed = new Float32Array(n), kind = new Float32Array(n);
    emitters.forEach((e, j) => {
      const isSpinner = Math.random() < 0.35;
      const y = isSpinner ? e.y + 0.01 : e.y + 0.12;
      for (let i = 0; i < S; i++) { const k = j * S + i; pos.set([e.x, y, e.z], k * 3); seed[k] = Math.random(); kind[k] = isSpinner ? 1 : 0; }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uLevel: this.uLevel, uScale: { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uTime; uniform float uScale; attribute float aSeed; attribute float aKind; varying float vA; varying float vK;
        float h(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          vec3 p = position; float cyc = 0.35 + aSeed * 0.25; float t = fract(uTime / cyc + aSeed * 7.0);
          float id = floor(uTime / cyc + aSeed * 7.0) + aSeed * 100.0;
          // on/off: each emitter is lit for part of a slow cycle
          float on = step(0.35, fract(uTime * 0.05 + h(floor(position.x * 13.0 + position.z * 7.0))));
          if (aKind < 0.5) { vec3 d = normalize(vec3(h(id) - 0.5, h(id + 1.0) - 0.3, h(id + 2.0) - 0.5)); p += d * t * 0.09 + vec3(0.0, -0.05 * t * t, 0.0); }
          else { float a = uTime * 18.0 + aSeed * 6.2831; p += vec3(cos(a), 0.0, sin(a)) * (0.02 + t * 0.07) + vec3(0.0, 0.02 * t, 0.0); }
          vA = (1.0 - t) * on; vK = aKind;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.16 / -mv.z, 1.0, 6.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float uNight; uniform float uLevel; varying float vA; varying float vK;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.92, 0.7), vec3(1.0, 0.6, 0.2), vK);
          gl_FragColor = vec4(c * 3.0, smoothstep(0.5, 0.0, d) * vA * uLevel * smoothstep(0.4, 0.85, uNight)); }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
    this.group.add(pts);
    this.sparklerCount = emitters.length;
  }

  // ------------------------------------------------------------------ crowds: bazaars + deusi-bhailo groups
  addCrowds(sites) {
    const P = this.pedestrians;
    if (!P.squares) return;
    this.removeCrowds();
    this.extra = [...(this.marketSquares || [])];
    // deusi-bhailo: small groups clustered at a few doorsteps
    for (const s of sites.filter(() => Math.random() < 0.01).slice(0, 14)) this.extra.push({ c: new THREE.Vector3(s.x, s.y, s.z), r: 0.22 });
    P.squares.push(...this.extra);
    for (const per of P.people) if (per.linger && Math.random() < 0.55) { per.sq = this.extra[(Math.random() * this.extra.length) | 0]; per.goal.copy(per.sq.c); }
  }

  removeCrowds() {
    const P = this.pedestrians;
    if (!this.extra || !P.squares) return;
    P.squares = P.squares.filter((s) => !this.extra.includes(s));
    for (const per of P.people) if (per.linger && this.extra.includes(per.sq)) { per.sq = P.squares[(Math.random() * P.squares.length) | 0]; per.goal.copy(per.sq.c); }
    this.extra = null;
  }

  // ------------------------------------------------------------------ per frame
  update(dt, t, level, night) {
    // dogs wander along the streets with pauses
    if (this.dogs) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), d = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      this.dogData.forEach((g, i) => {
        if (g.pause > 0) g.pause -= dt;
        else { g.s += g.speed * g.dir * dt; if (g.s < 0 || g.s > g.w.len) { g.dir *= -1; g.pause = rnd(1, 5); g.s = Math.max(0, Math.min(g.w.len, g.s)); } else if (Math.random() < dt * 0.05) g.pause = rnd(2, 8); }
        const W = g.w; let lo = 0, hi = W.cum.length - 1;
        while (hi - lo > 1) { const k = (lo + hi) >> 1; if (W.cum[k] <= g.s) lo = k; else hi = k; }
        p.lerpVectors(W.pts[lo], W.pts[hi], Math.min(1, Math.max(0, (g.s - W.cum[lo]) / Math.max(W.cum[hi] - W.cum[lo], 1e-6))));
        d.subVectors(W.pts[hi], W.pts[lo]).setY(0).normalize().multiplyScalar(g.dir);
        p.x += -d.z * g.off; p.z += d.x * g.off;
        const target = Math.atan2(-d.z, d.x); let df = target - g.yaw; df = Math.atan2(Math.sin(df), Math.cos(df)); g.yaw += df * Math.min(1, dt * 3);
        q.setFromAxisAngle(up, g.yaw); m.compose(p, q, one);
        this.dogs.setMatrixAt(i, m); this.dogGarlands.setMatrixAt(i, m);
      });
      this.dogs.instanceMatrix.needsUpdate = true; this.dogGarlands.instanceMatrix.needsUpdate = true;
    }
    // fireworks at night
    if (this.fwU && night > 0.5 && level > 0.5) {
      this.nextBurst -= dt;
      if (this.nextBurst <= 0) {
        this.nextBurst = rnd(0.6, 2.2);
        const b = this.bursts.reduce((a, x) => (x.start < a.start ? x : a));
        const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * this.radius * 0.7;
        b.c.set(this.center.x + Math.cos(a) * r, 0, this.center.z + Math.sin(a) * r);
        b.c.y = this.ground(b.c.x, b.c.z) + rnd(8, 16); b.start = t;
        b.col.setHSL(Math.random(), 0.9, 0.6);
        const k = this.bursts.indexOf(b);
        this.fwU.uC.value[k].set(b.c.x, b.c.y, b.c.z, t); this.fwU.uCol.value[k].set(b.col.r, b.col.g, b.col.b);
        this.audio?.firework?.(Math.min(2.5, b.c.distanceTo(this.center) / 60));
      }
      this.nextPop -= dt;
      if (this.nextPop <= 0) { this.nextPop = rnd(0.3, 1.6); this.audio?.cracker?.(); }
    }
  }

  dispose() { this.removeCrowds(); this.dogs = null; }
}
