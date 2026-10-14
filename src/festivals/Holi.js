import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// HOLI (Fagu Purnima) — the festival of colours as Kathmandu plays it.
//  - The Chir: a tall pole hung with strips of coloured cloth, raised at Basantapur a week before Holi
//    and burned on the night of the full moon (Chir Dahan).
//  - Crowds in Basantapur, Thamel, Patan and Bhaktapur Durbar Squares throwing abir (coloured powder):
//    bursts of pink, green, yellow, blue and violet clouds drifting over the squares.
//  - Lola: water balloons lobbed from the rooftops, bursting in splashes on the streets.
//  - People get coloured (the crowd shader is splashed with powder) and the squares' paving is stained.
//  - Dhol and drums near the crowds when sound is on.

const rnd = (a, b) => a + Math.random() * (b - a);
const SQUARES = [[27.70350, 85.30700, 3.4], [27.71530, 85.31230, 1.8], [27.67345, 85.32504, 2.4], [27.67208, 85.42813, 2.4], [27.70420, 85.31150, 1.6]];
const CHIR = [27.70395, 85.30680];
const COLORS = ['#ff1f8e', '#21d64a', '#ffd60a', '#2f6bff', '#a330ff', '#ff6a00', '#ff3b3b'];
const STRIPS = ['#e53935', '#fdd835', '#43a047', '#ffffff', '#1e88e5', '#fb8c00', '#8e24aa'];

export class Holi {
  constructor({ scene, terrain, pedestrians, streamer, audio }) {
    Object.assign(this, { scene, terrain, pedestrians, streamer, audio });
    this.group = new THREE.Group(); this.group.name = 'festival:holi'; this.group.visible = false;
    scene.add(this.group);
    this.level = 0; this.target = 0; this.built = false;
    this.uLevel = { value: 0 };
    this.uScale = { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) };
    this.ray = new THREE.Raycaster();
    this.squares = SQUARES.map(([la, lo, r]) => { const c = geoToThree(la, lo); c.y = this.ground(c.x, c.z); return { c, r }; });
    this.next = 0.5; this.nextLola = 1; this.beat = 0;
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0); }
  setQuality(p) { this.mobile = p.label === 'Mobile'; }
  enable() { this.target = 1; this.group.visible = true; if (this.built) this.addCrowds(); }
  disable() { this.target = 0; this.removeCrowds(); }

  openSpot(la, lo, maxR = 2) {
    const c = geoToThree(la, lo);
    for (let r = 0; r <= maxR; r += 0.25) {
      const n = r === 0 ? 1 : Math.round(r * 10);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, g = this.ground(x, z);
        this.ray.set(new THREE.Vector3(x, g + 8, z), new THREE.Vector3(0, -1, 0)); this.ray.far = 9;
        const hit = this.ray.intersectObject(this.streamer.group, true)[0];
        if (!hit || hit.point.y - g < 0.04) return new THREE.Vector3(x, g, z);
      }
    }
    c.y = this.ground(c.x, c.z); return c;
  }

  build() {
    this.built = true;
    this.buildChir();
    this.buildPowder();
    this.buildLola();
    this.buildStains();
    this.addCrowds();
  }

  // ---------------------------------------------------------------- the Chir
  buildChir() {
    const p = this.openSpot(...CHIR);
    const g = new THREE.Group(); g.position.copy(p);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.95, 8), wood); pole.position.y = 0.475; g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x9c4a2a, roughness: 0.9 })); base.position.y = 0.03; g.add(base);
    // three tiers of cloth strips hanging from rings
    const pos = [], col = [], c = new THREE.Color();
    [[0.9, 0.16, 0.28], [0.72, 0.13, 0.24], [0.56, 0.1, 0.2]].forEach(([y, r, len], t) => {
      const n = 30;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.7) / n) * Math.PI * 2;
        const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
        const s = 1.08;
        pos.push(x0, y, z0, x1, y, z1, x1 * s, y - len, z1 * s, x0, y, z0, x1 * s, y - len, z1 * s, x0 * s, y - len, z0 * s);
        c.set(STRIPS[(i + t) % STRIPS.length]); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 4, 24).rotateX(Math.PI / 2), wood); ring.position.y = y; g.add(ring);
    });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sg.computeVertexNormals();
    this.strips = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }));
    g.add(this.strips);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), new THREE.MeshStandardMaterial({ color: 0xd9a93c, metalness: 0.6, roughness: 0.3 })); top.position.y = 0.99; g.add(top);
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    this.group.add(g); this.chir = g;
    // Chir Dahan: fire at the foot of the pole on the night of the full moon
    const N = 160, fp = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { fp.set([p.x, p.y, p.z], i * 3); seed[i] = Math.random(); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const fire = new THREE.Points(fg, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uLevel: this.uLevel, uScale: this.uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; varying float vT;
        float h(float x){ return fract(sin(x) * 43758.5453); }
        void main(){ float t = fract(uTime * (0.7 + aSeed * 0.6) + aSeed * 11.0); vT = t; float id = floor(uTime * (0.7 + aSeed * 0.6) + aSeed * 11.0) + aSeed * 40.0;
          float r = 0.12 * (1.0 - t * 0.7);
          vec3 p = position + vec3((h(id) - 0.5) * r * 2.0, t * 0.9, (h(id + 2.0) - 0.5) * r * 2.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.35 * (1.0 - t * 0.5) / -mv.z, 1.0, 80.0); }`,
      fragmentShader: /* glsl */`uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
          gl_FragColor = vec4(c * 2.4, smoothstep(0.5, 0.0, d) * (1.0 - vT) * uLevel * smoothstep(0.6, 0.85, uNight)); }`,
    }));
    fire.frustumCulled = false; this.group.add(fire);
  }

  // ---------------------------------------------------------------- abir clouds (GPU particle pool)
  buildPowder() {
    const B = 28, N = 90;
    this.bursts = Array.from({ length: B }, () => ({ start: -100 }));
    const pos = new Float32Array(B * N * 3), dir = new Float32Array(B * N * 3), bi = new Float32Array(B * N), seed = new Float32Array(B * N);
    for (let b = 0; b < B; b++) for (let i = 0; i < N; i++) {
      const k = b * N + i, a = Math.random() * Math.PI * 2, up = Math.random();
      dir.set([Math.cos(a) * (0.4 + Math.random() * 0.6), 0.3 + up * 0.9, Math.sin(a) * (0.4 + Math.random() * 0.6)], k * 3); bi[k] = b; seed[k] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(bi, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.pU = { uTime: U.uTime, uLevel: this.uLevel, uScale: this.uScale, uDay: { value: 1 },
      uC: { value: this.bursts.map(() => new THREE.Vector4(0, -999, 0, -100)) }, uCol: { value: this.bursts.map(() => new THREE.Vector3(1, 0.2, 0.6)) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.pU, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; uniform vec4 uC[${B}]; uniform vec3 uCol[${B}];
        attribute vec3 aDir; attribute float aB; attribute float aSeed; varying vec3 vCol; varying float vA;
        void main(){ int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          float spread = 1.0 - exp(-t * 2.5);
          vec3 p = c.xyz + aDir * spread * 0.32 + vec3(sin(t * 0.7 + aSeed * 9.0) * 0.04 + t * 0.03, t * 0.05, cos(t * 0.6 + aSeed * 5.0) * 0.04);
          vA = (t > 0.0 && t < 4.0) ? smoothstep(0.0, 0.15, t) * (1.0 - t / 4.0) : 0.0;
          vCol = uCol[b] * (0.85 + aSeed * 0.3);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (0.08 + spread * 0.16) / -mv.z, 1.0, 120.0); }`,
      fragmentShader: /* glsl */`uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol, smoothstep(0.5, 0.05, d) * vA * uLevel * 0.55); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
  }

  // ---------------------------------------------------------------- lola: water balloons from the rooftops
  buildLola() {
    this.lolas = Array.from({ length: 10 }, () => ({ active: false }));
    this.lolaMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.3 }), this.lolas.length);
    const c = new THREE.Color();
    for (let i = 0; i < this.lolas.length; i++) this.lolaMesh.setColorAt(i, c.set(COLORS[i % COLORS.length]));
    this.lolaMesh.frustumCulled = false; this.group.add(this.lolaMesh);
    // splashes: little pool of water droplets
    const S = 10, N = 40, pos = new Float32Array(S * N * 3), dir = new Float32Array(S * N * 3), bi = new Float32Array(S * N);
    for (let b = 0; b < S; b++) for (let i = 0; i < N; i++) { const k = b * N + i, a = Math.random() * 6.283; dir.set([Math.cos(a) * Math.random(), 0.4 + Math.random(), Math.sin(a) * Math.random()], k * 3); bi[k] = b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3)); g.setAttribute('aB', new THREE.BufferAttribute(bi, 1));
    this.sU = { uTime: U.uTime, uLevel: this.uLevel, uScale: this.uScale, uC: { value: Array.from({ length: S }, () => new THREE.Vector4(0, -999, 0, -100)) } };
    this.splashI = 0;
    const m = new THREE.ShaderMaterial({
      uniforms: this.sU, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; uniform vec4 uC[${S}]; attribute vec3 aDir; attribute float aB; varying float vA;
        void main(){ vec4 c = uC[int(aB + 0.5)]; float t = uTime - c.w; vec3 p = c.xyz + vec3(aDir.x * t * 0.35, aDir.y * t * 0.35 - 2.0 * t * t, aDir.z * t * 0.35);
          p.y = max(p.y, c.y); vA = (t > 0.0 && t < 0.6) ? 1.0 - t / 0.6 : 0.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.025 / -mv.z, 1.0, 10.0); }`,
      fragmentShader: /* glsl */`uniform float uLevel; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.75, 0.88, 1.0, smoothstep(0.5, 0.0, d) * vA * uLevel); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
  }

  // ---------------------------------------------------------------- colour stains on the paving
  buildStains() {
    const list = [];
    for (const s of this.squares) for (let i = 0; i < (this.mobile ? 50 : 120); i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * s.r * 1.1;
      const p = s.c.clone().add(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d));
      list.push({ p, r: rnd(0.05, 0.16) });
    }
    const geo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
    const seeds = new Float32Array(list.length); list.forEach((_, i) => { seeds[i] = Math.random(); });
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uLevel: this.uLevel },
      vertexShader: /* glsl */`attribute float aSeed; varying vec2 vUv; varying float vS;
        void main(){ vUv = position.xz; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`uniform float uLevel; varying vec2 vUv; varying float vS;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
          float edge = 0.78 + 0.1 * sin(a * 3.0 + vS * 20.0) + 0.07 * sin(a * 7.0 + vS * 7.0) + 0.05 * sin(a * 17.0 + vS * 3.0);
          float k = fract(vS * 7.0);
          vec3 c = k < 0.2 ? vec3(1.0, 0.12, 0.55) : k < 0.4 ? vec3(0.12, 0.8, 0.3) : k < 0.6 ? vec3(1.0, 0.82, 0.1) : k < 0.8 ? vec3(0.25, 0.45, 1.0) : vec3(0.6, 0.2, 0.9);
          float alpha = smoothstep(edge, edge - 0.15, r) * (0.55 + 0.35 * h(floor(vUv * 6.0) + vS)) * uLevel;
          gl_FragColor = vec4(c, alpha); }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const im = new THREE.InstancedMesh(geo, m, list.length), mt = new THREE.Matrix4();
    list.forEach((s, i) => { s.p.y = this.ground(s.p.x, s.p.z) + 0.034; mt.makeScale(s.r, 1, s.r).setPosition(s.p); im.setMatrixAt(i, mt); });
    im.frustumCulled = false; this.group.add(im);
  }

  // ---------------------------------------------------------------- crowds
  addCrowds() {
    const P = this.pedestrians;
    if (!P.squares || this.extra) return;
    this.extra = this.squares.map((s) => ({ c: s.c.clone(), r: s.r * 0.8 }));
    P.squares.push(...this.extra);
    for (const per of P.people) if (per.linger && Math.random() < 0.7) { per.sq = this.extra[(Math.random() * this.extra.length) | 0]; per.goal.copy(per.sq.c); }
  }
  removeCrowds() {
    const P = this.pedestrians;
    if (!this.extra || !P.squares) return;
    P.squares = P.squares.filter((s) => !this.extra.includes(s));
    for (const per of P.people) if (per.linger && this.extra.includes(per.sq)) { per.sq = P.squares[(Math.random() * P.squares.length) | 0]; per.goal.copy(per.sq.c); }
    this.extra = null;
  }

  // ---------------------------------------------------------------- per frame
  update(dt, t, focus) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.8);
    this.uLevel.value = this.level;
    this.pedestrians.uHoli.value = this.level;
    if (this.level < 0.01 && this.target === 0) { this.group.visible = false; return; }
    if (!this.built) { if (this.streamer.zones.some((z) => z.id === 'kathmandu-core' && z.state === 'loaded')) this.build(); else return; }
    const day = 1 - U.uNight.value;
    const near = this.squares.filter((s) => s.c.distanceTo(focus) < 120);
    // throw powder in the squares near the visitor (mostly by day)
    this.next -= dt;
    if (near.length && this.next <= 0 && day > 0.3) {
      this.next = rnd(0.12, 0.5) / Math.max(near.length, 1);
      const s = near[(Math.random() * near.length) | 0];
      const b = this.bursts.reduce((a, x) => (x.start < a.start ? x : a)); const k = this.bursts.indexOf(b);
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * s.r;
      const x = s.c.x + Math.cos(a) * d, z = s.c.z + Math.sin(a) * d;
      b.start = t; this.pU.uC.value[k].set(x, this.ground(x, z) + 0.12, z, t);
      const c = new THREE.Color(COLORS[(Math.random() * COLORS.length) | 0]); this.pU.uCol.value[k].set(c.r, c.g, c.b);
    }
    // water balloons
    this.nextLola -= dt;
    const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), hide = new THREE.Vector3(0, -999, 0);
    if (near.length && this.nextLola <= 0 && day > 0.3) {
      this.nextLola = rnd(0.8, 2.5);
      const L = this.lolas.find((l) => !l.active);
      if (L) {
        const s = near[(Math.random() * near.length) | 0], a = Math.random() * 6.283, d = s.r * rnd(0.9, 1.4);
        const from = s.c.clone().add(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d)); from.y = this.ground(from.x, from.z) + rnd(0.5, 0.9);
        const to = s.c.clone().add(new THREE.Vector3(rnd(-s.r, s.r) * 0.6, 0, rnd(-s.r, s.r) * 0.6)); to.y = this.ground(to.x, to.z) + 0.03;
        Object.assign(L, { active: true, from, to, t: 0, dur: rnd(0.9, 1.4) });
      }
    }
    this.lolas.forEach((L, i) => {
      if (!L.active) { m.compose(hide, q, one); this.lolaMesh.setMatrixAt(i, m); return; }
      L.t += dt / L.dur;
      if (L.t >= 1) {
        L.active = false; const k = this.splashI++ % this.sU.uC.value.length; this.sU.uC.value[k].set(L.to.x, L.to.y, L.to.z, t);
        m.compose(hide, q, one); this.lolaMesh.setMatrixAt(i, m); return;
      }
      const p = L.from.clone().lerp(L.to, L.t); p.y += Math.sin(L.t * Math.PI) * 0.35;
      m.compose(p, q, one); this.lolaMesh.setMatrixAt(i, m);
    });
    this.lolaMesh.instanceMatrix.needsUpdate = true;
    // dhol rhythm near the crowds
    if (this.audio?.ctx && this.audio.enabled && this.level > 0.5 && near.length) {
      const dist = Math.min(...near.map((s) => s.c.distanceTo(focus)));
      const vol = THREE.MathUtils.clamp(1 - dist / 50, 0, 1);
      this.beat -= dt;
      if (vol > 0.02 && this.beat <= 0) { this.step = ((this.step || 0) + 1) % 8; const pat = [1, 0, 0.5, 0.8, 0, 0.5, 1, 0.4]; if (pat[this.step]) this.audio.dhime?.(pat[this.step] * vol); this.beat = 0.16; }
    }
  }

  resize() { this.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
}
