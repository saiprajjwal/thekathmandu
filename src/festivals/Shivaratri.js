import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// MAHA SHIVARATRI at Pashupatinath — the great night of Shiva.
//  - Sadhus from all over Nepal and India camp round the temple: seated circles round their dhuni fires on
//    the open ground of both banks, smoke drifting up into the night.
//  - Devotees pack the courtyard round the temple and the terraces across the Bagmati; the queue to the
//    west gate runs double file back up the lanes.
//  - Thousands of butter lamps along the Shivalaya terrace, the ghats, the courtyard and the stair to
//    Mrigasthali; the temple itself strung with lights from its golden pinnacle to the eaves.
//  - Bells and drums all night.
// Positions come from Pashupatinath's relief data (PashupatiLife); every spot is checked against the walk
// mask, so nobody sits or stands inside a wall.

const rnd = (a, b) => a + Math.random() * (b - a);
const B = (x, y) => blenderToThree(x, y, 0);
const DEVOTEES = ['sari', 'sari', 'sari', 'kurta', 'haku', 'daura', 'newarMan', 'modernWoman', 'modernMan', 'sari', 'kurta', 'daura'];

function pointsMaterial(uScale, uLevel) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uNight: U.uNight, uScale, uLevel }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; attribute float aSize; attribute vec3 aCol;
      varying vec3 vC; varying float vA;
      void main(){ vC = aCol; vA = 0.75 + 0.25 * sin(uTime * (9.0 + aSeed * 6.0) + aSeed * 40.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uScale * aSize / -mv.z, 1.0, 60.0); }`,
    fragmentShader: /* glsl */`uniform float uNight; uniform float uLevel; varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vC * 2.4, smoothstep(0.5, 0.0, d) * vA * uLevel * (0.25 + 0.75 * uNight)); }`,
  });
}

export class Shivaratri {
  constructor({ scene, terrain, pedestrians, pashupati, rig, audio }) {
    Object.assign(this, { scene, terrain, pedestrians, pashupati, rig, audio });
    this.group = new THREE.Group(); this.group.name = 'festival:shivaratri'; this.group.visible = false;
    scene.add(this.group);
    this.on = false; this.level = 0; this.built = false; this.groups = [];
    this.uLevel = { value: 0 };
    this.uScale = { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) };
    this.beat = 0; this.bellT = 0;
  }

  h(x, z) { return this.terrain.heightAt(x, z); }
  get M() { return this.pedestrians.masks; }
  resize() { this.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }

  enable() {
    this.on = true; this.group.visible = true;
    const T = this.pashupati.temple?.clone() || B(349.03, 59.24);   // the temple (known before its zone loads)
    this.rig?.flyTo(T.setY(this.h(T.x, T.z)), { distance: 16, elevation: 30, azimuth: 225 });
  }
  disable() { this.on = false; }

  /** open ground round (x, z): the spot and a ring of radius r all clear of walls, on dry land */
  open(x, z, r = 0) {
    if (this.M.blocked(x, z) || this.h(x, z) < -0.12) return false;
    for (let k = 0; k < 8 && r > 0; k++) { const a = k * Math.PI / 4; if (this.M.blocked(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; }
    return true;
  }

  build() {
    const P = this.pashupati, r = P.r;
    if (!r || !P.temple) return;
    this.built = true;
    const T = P.temple.clone(); T.y = this.h(T.x, T.z);
    const C = r.courtyard;
    const Ut = new THREE.Vector3(C.U[0], 0, -C.U[1]), Vt = new THREE.Vector3(C.V[0], 0, -C.V[1]);
    const W = (u, v) => T.clone().addScaledVector(Ut, u).addScaledVector(Vt, v);
    const inRing = (p) => { const d = p.clone().sub(T); const u = d.dot(Ut), v = d.dot(Vt); return u > C.CU0 - C.DEP - 0.4 && u < C.CU1 + 0.6 && Math.abs(v) < C.CV + C.DEP + 0.4; };
    const fires = [], lamps = [], lights = [];

    // ---- sadhu camps round dhuni fires on the open ground of both banks
    const sadhus = [];
    for (let tries = 0; tries < 900 && fires.length < 16; tries++) {
      const a = Math.random() * Math.PI * 2, d = rnd(3.8, 12);
      const c = T.clone().add(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d));
      if (inRing(c) || !this.open(c.x, c.z, 0.45) || fires.some((f) => f.distanceTo(c) < 1.3)) continue;
      const hc = this.h(c.x, c.z); if ([0, 1, 2, 3].some((k) => Math.abs(this.h(c.x + Math.cos(k * 1.57) * 0.4, c.z + Math.sin(k * 1.57) * 0.4) - hc) > 0.1)) continue;
      c.y = hc; fires.push(c);
      const n = 5 + (Math.random() * 5 | 0);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2 + rnd(-0.15, 0.15), rr = rnd(0.24, 0.32);
        const p = c.clone().add(new THREE.Vector3(Math.cos(t) * rr, 0, Math.sin(t) * rr));
        if (!this.open(p.x, p.z)) continue;
        p.y = this.h(p.x, p.z) + 0.005;
        sadhus.push({ pos: p, yaw: Math.atan2(c.x - p.x, c.z - p.z), gait: -1, type: 'sadhu' });
      }
    }
    // a line of sadhus seated along the Shivalaya terrace too
    for (const s of P.shiv) for (const k of [-0.16, 0.16]) {
      const p = s.clone().add(new THREE.Vector3(k, 0, 0)).addScaledVector(P.riverGate.clone().sub(s).setY(0).normalize(), 0.3);
      if (this.open(p.x, p.z)) { p.y = this.h(p.x, p.z); sadhus.push({ pos: p, yaw: Math.random() * 6.28, gait: -1, type: 'sadhu' }); }
    }
    this.add(sadhus);

    // ---- devotees packing the courtyard round the temple (facing it) and the terrace across the river
    const crowd = [];
    for (let tries = 0; tries < 4000 && crowd.length < 170; tries++) {
      const u = rnd(C.CU0 + 0.15, C.CU1 - 0.12), v = rnd(-C.CV + 0.18, C.CV - 0.18);
      if (Math.hypot(u, v) < 1.6 || (u > -2.45 && u < -1.65 && Math.abs(v) < 0.3)) continue;
      const p = W(u, v); if (!this.open(p.x, p.z) || crowd.some((q) => q.pos.distanceTo(p) < 0.1)) continue;
      p.y = this.h(p.x, p.z);
      crowd.push({ pos: p, yaw: Math.atan2(T.x - p.x, T.z - p.z) + rnd(-0.4, 0.4), gait: 0, type: DEVOTEES[(Math.random() * DEVOTEES.length) | 0] });
    }
    const across = (P.aaratiCentre || P.riverGate).clone();
    const alongA = P.aar ? new THREE.Vector3(P.aar.along[0], 0, -P.aar.along[1]).normalize() : new THREE.Vector3(1, 0, 0);
    const eastA = P.aar ? new THREE.Vector3(P.aar.east[0], 0, -P.aar.east[1]).normalize() : new THREE.Vector3(0, 0, 1);
    for (let tries = 0; tries < 2500 && crowd.length < 300; tries++) {
      const p = across.clone().addScaledVector(alongA, rnd(-3.5, 3.5)).addScaledVector(eastA, rnd(0.4, 1.8));
      if (!this.open(p.x, p.z) || P.shiv.some((s) => s.distanceTo(p) < 0.3) || crowd.some((q) => q.pos.distanceTo(p) < 0.11)) continue;
      p.y = this.h(p.x, p.z);
      crowd.push({ pos: p, yaw: Math.atan2(T.x - p.x, T.z - p.z) + rnd(-0.5, 0.5), gait: Math.random() < 0.5 ? -1 : 0, type: DEVOTEES[(Math.random() * DEVOTEES.length) | 0] });
    }
    this.add(crowd);

    // ---- the queue: double file from the west gate back up the approach lanes, shuffling forward
    const lane = (r.approach?.west || []).map(([x, y]) => B(x, y)).reverse();
    const north = (r.approach?.north || []).map(([x, y]) => B(x, y)).reverse();
    this.qPaths = [lane, north].filter((l) => l.length > 1).map((pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum }; });
    this.queue = [];
    for (const [pi, path] of this.qPaths.entries()) {
      const n = Math.min(150, Math.floor(path.cum[path.cum.length - 1] / 0.09) * 2);
      for (let i = 0; i < n; i++) this.queue.push({ path, s: (i >> 1) * 0.09 + 0.4 + (pi ? 0 : 0.2), side: i & 1 ? 1 : -1, pos: new THREE.Vector3(), yaw: 0, gait: 0.12, type: DEVOTEES[(Math.random() * DEVOTEES.length) | 0] });
    }
    this.qGrp = this.add(this.queue);

    // ---- butter lamps
    const lamp = (p, sz = 0.07) => { lamps.push(p.x, p.y + 0.03, p.z); };
    for (const s of P.shiv) for (let k = -3; k <= 3; k++) { const p = s.clone().add(new THREE.Vector3(k * 0.05, 0, 0)).addScaledVector(P.riverGate.clone().sub(s).setY(0).normalize(), 0.22); p.y = this.h(p.x, p.z); lamp(p); }
    for (const q of P.hillPath) for (const sd of [-0.2, 0.2]) { const p = q.clone().add(new THREE.Vector3(sd, 0, sd * 0.5)); if (this.open(p.x, p.z)) { p.y = this.h(p.x, p.z); lamp(p); } }
    // round the temple plinth and along the courtyard ring
    for (let k = 0; k < 4; k++) for (let s = -1.15; s <= 1.15; s += 0.08) {
      const n = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], p = W(n[0] * 1.22 + n[1] * s, n[1] * 1.22 - n[0] * s); p.y = this.h(p.x, p.z) + 0.25; lamp(p);
    }
    for (let u = C.CU0 + 0.1; u < C.CU1 - 0.1; u += 0.12) for (const v of [C.CV - 0.06, -C.CV + 0.06]) { const p = W(u, v); p.y = this.h(p.x, p.z); lamp(p); }
    for (const pp of P.pyres) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, p = pp.clone().add(new THREE.Vector3(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55)); if (this.open(p.x, p.z)) { p.y = this.h(p.x, p.z); lamp(p); } }
    const lg = new THREE.BufferGeometry(), nL = lamps.length / 3;
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
    lg.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: nL }, () => Math.random()), 1));
    lg.setAttribute('aSize', new THREE.Float32BufferAttribute(new Array(nL).fill(0.09), 1));
    lg.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: nL }, () => [1.0, 0.62, 0.22]).flat(), 3));
    const lp = new THREE.Points(lg, pointsMaterial(this.uScale, this.uLevel)); lp.frustumCulled = false; this.group.add(lp);

    // ---- the temple strung with lights: round both eaves and in swags from the pinnacle to the corners
    const yT = T.y, eaves = [[1.242, 1.08], [0.891, 1.98]], top = [0, 2.95];
    const COLS = [[1, 0.85, 0.5], [1, 0.55, 0.15], [1, 0.95, 0.8], [1, 0.3, 0.1]];
    const L2 = (p, k) => { lights.push(p.x, p.y, p.z); this._lc.push(...COLS[((k % COLS.length) + COLS.length) % COLS.length]); };
    this._lc = [];
    for (const [e, y] of eaves) for (let k = 0; k < 4; k++) for (let s = -e; s < e; s += 0.06) {
      const n = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], p = W(n[0] * e + n[1] * s, n[1] * e - n[0] * s); p.y = yT + y - 0.03; L2(p, Math.round((s + e) / 0.06));
    }
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [e, y] of eaves) for (let t = 0; t <= 1; t += 0.04) {
      const p = W(sx * e * t, sy * e * t); p.y = yT + top[1] + (y - top[1]) * t - Math.sin(t * Math.PI) * 0.25; L2(p, Math.round(t * 25));
    }
    // the gate and the ring roofs
    const G = B(r.gate_w[0], r.gate_w[1]);
    for (let s = -0.7; s <= 0.7; s += 0.05) { const p = G.clone().addScaledVector(Vt, s).addScaledVector(Ut, 0.3); p.y = this.h(p.x, p.z) + 1.08; L2(p, Math.round(s * 20)); }
    for (let u = C.CU0 - C.DEP; u < C.CU1; u += 0.08) for (const v of [C.CV + C.DEP / 2, -C.CV - C.DEP / 2]) { const p = W(u, v); p.y = this.h(p.x, p.z) + 1.1; L2(p, Math.round(u * 12)); }
    const sg = new THREE.BufferGeometry(), nS = lights.length / 3;
    sg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    sg.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: nS }, () => Math.random()), 1));
    sg.setAttribute('aSize', new THREE.Float32BufferAttribute(new Array(nS).fill(0.12), 1));
    sg.setAttribute('aCol', new THREE.Float32BufferAttribute(this._lc, 3));
    const sp = new THREE.Points(sg, pointsMaterial(this.uScale, this.uLevel)); sp.frustumCulled = false; this.group.add(sp);

    // ---- dhuni fires: flames, embers' glow and smoke
    this.fires = fires;
    const F = 50, S = 30, nF = fires.length;
    const mk = (count, per, size, frag, vert, blending) => {
      const pos = new Float32Array(count * 3), seed = new Float32Array(count);
      for (let i = 0; i < count; i++) { const p = fires[Math.floor(i / per)]; pos.set([p.x, p.y, p.z], i * 3); seed[i] = Math.random(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
      const m = new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uNight: U.uNight, uScale: this.uScale, uLevel: this.uLevel, uSize: { value: size } }, transparent: true, depthWrite: false, blending,
        vertexShader: /* glsl */`uniform float uTime; uniform float uScale; uniform float uSize; attribute float aSeed; varying float vT;
          float h(float x){ return fract(sin(x) * 43758.5453); }
          void main(){ ${vert} vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * uSize * sz / -mv.z, 1.0, 90.0); }`,
        fragmentShader: frag,
      });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
    };
    if (nF) {
      mk(nF * F, F, 0.22, /* glsl */`uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
          gl_FragColor = vec4(c * (2.0 + uNight * 1.5), smoothstep(0.5, 0.0, d) * (1.0 - vT) * uLevel * 0.9); }`,
        /* glsl */`float t = fract(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0); vT = t; float id = floor(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0) + aSeed * 50.0;
          vec3 p = position + vec3((h(id) - 0.5) * 0.09, 0.02 + t * 0.16, (h(id + 3.0) - 0.5) * 0.09); float sz = 1.0 - t * 0.6;`, THREE.AdditiveBlending);
      mk(nF * S, S, 0.45, /* glsl */`uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(0.6, 0.58, 0.56), vec3(0.22, 0.21, 0.23), uNight);
          gl_FragColor = vec4(c, smoothstep(0.5, 0.1, d) * (1.0 - vT) * smoothstep(0.0, 0.1, vT) * uLevel * 0.3); }`,
        /* glsl */`float t = fract(uTime * (0.05 + aSeed * 0.04) + aSeed * 7.0); vT = t;
          vec3 p = position + vec3(t * 0.5 + sin(uTime * 0.3 + aSeed * 20.0) * 0.06 * t, 0.12 + t * 1.6, -t * 0.25); float sz = 0.5 + t * 2.2;`, THREE.NormalBlending);
      // a soft halo of firelight on the ground round each dhuni
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(fires.flatMap((f) => [f.x, f.y + 0.08, f.z]), 3));
      hg.setAttribute('aSeed', new THREE.Float32BufferAttribute(fires.map(() => Math.random()), 1));
      hg.setAttribute('aSize', new THREE.Float32BufferAttribute(fires.map(() => 1.2), 1));
      hg.setAttribute('aCol', new THREE.Float32BufferAttribute(fires.flatMap(() => [0.5, 0.22, 0.06]), 3));
      const halo = new THREE.Points(hg, pointsMaterial(this.uScale, this.uLevel)); halo.frustumCulled = false; this.group.add(halo);
    }
  }

  add(items) {
    if (!items.length) return null;
    const g = this.pedestrians.makeGroup(items); g.commit(); g.setVisible(false); this.groups.push(g); return g;
  }

  update(dt, t, focus) {
    const P = this.pashupati;
    if (this.on && !this.built && P.built) {
      // place everyone once Pashupatinath's walk mask is in (or after a short wait without one)
      this.wait = (this.wait || 0) + dt;
      if (this.M.masks.some((m) => m.zone === 'pashupatinath') || this.wait > 10) this.build();
    }
    const target = this.on ? 1 : 0;
    this.level += (target - this.level) * Math.min(1, dt * 1.5);
    this.uLevel.value = this.level;
    const near = P.temple && focus.distanceTo(P.temple) < 90;
    const vis = this.level > 0.02 && near;
    this.group.visible = vis;
    for (const g of this.groups) g.setVisible(vis && this.on);
    if (vis && this.on) P.queueGrp?.setVisible(false);   // the festival queue replaces the everyday one
    if (!vis || !this.built) return;
    // the queue shuffles forward, double file, keeping to open ground
    if (this.qGrp) {
      const shuffle = (t * 0.03) % 0.09, d = new THREE.Vector3();
      for (const it of this.queue) {
        const { pts, cum } = it.path, s = Math.min(Math.max(it.s - shuffle, 0), cum[cum.length - 1] - 0.01);
        let k = 1; while (k < cum.length - 1 && cum[k] < s) k++;
        const f = (s - cum[k - 1]) / Math.max(1e-4, cum[k] - cum[k - 1]);
        it.pos.lerpVectors(pts[k - 1], pts[k], f); d.subVectors(pts[k - 1], pts[k]).setY(0).normalize();
        let side = it.side * 0.06;
        if (this.M.blocked(it.pos.x - d.z * side, it.pos.z + d.x * side)) side = 0;
        it.pos.x += -d.z * side; it.pos.z += d.x * side; it.pos.y = this.h(it.pos.x, it.pos.z) + 0.01;
        this.qGrp.set(it, it.pos, Math.atan2(d.x, d.z));
      }
      this.qGrp.commit();
    }
    // bells and drums through the night
    const dT = P.temple ? focus.distanceTo(P.temple) : 99;
    if (this.audio?.ctx && this.audio.enabled && this.on && dT < 40) {
      this.beat -= dt; this.bellT -= dt;
      if (this.beat <= 0) { this.beat = 0.38; this.step = ((this.step || 0) + 1) % 8; this.audio.dhime?.(this.step % 4 === 0 ? 0.5 : 0.22); }
      if (this.bellT <= 0) { this.bellT = rnd(0.4, 1.6); this.audio.bell?.(this.audio.ctx.currentTime); }
    }
  }
}
