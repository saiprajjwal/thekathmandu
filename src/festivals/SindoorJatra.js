import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';
import { loadJSON } from '../core/assets.js';

// SINDOOR JATRA at Madhyapur Thimi, on the second day of the Nepali New Year (Bisket).
//  - The khats: palanquins carrying the deities of Thimi's neighbourhoods, each a small gilded pagoda shrine
//    with a parasol on a frame of long poles, shouldered by a team of young men who swing and spin it.
//    They gather at the Balkumari square and are carried round the temple, one after another.
//  - Clouds of sindoor (vermilion) thrown over the khats and the crowd, everyone and the paving turning red.
//  - Dhime and dhaa drums and the crowd's roar; crowds packing the square and the roofs round it.
// Positions come from data/sites-life.json ("thimi").

const rnd = (a, b) => a + Math.random() * (b - a);
const B = (x, y) => blenderToThree(x, y, 0);
const REDS = [[0.92, 0.07, 0.05], [0.98, 0.24, 0.06], [0.8, 0.03, 0.08], [1.0, 0.45, 0.1]];

export class SindoorJatra {
  constructor({ scene, terrain, pedestrians, streamer, audio, rig }) {
    Object.assign(this, { scene, terrain, pedestrians, streamer, audio, rig });
    this.group = new THREE.Group(); this.group.name = 'festival:sindoor'; this.group.visible = false; scene.add(this.group);
    this.level = 0; this.target = 0; this.built = false;
    this.uLevel = { value: 0 };
    this.uScale = { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) };
    this.next = 0.3; this.beat = 0;
    loadJSON('data/sites-life.json').then((d) => { this.data = d.thimi; }).catch(() => {});
  }

  h(x, z) { return this.terrain.heightAt(x, z); }
  setQuality(p) { this.mobile = p.label === 'Mobile'; }
  resize() { this.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
  enable() {
    this.target = 1; this.group.visible = true; if (this.built) this.addCrowds();
    const T = B(650.12, -260.02);   // the Balkumari square (known before the zone loads)
    this.rig?.flyTo(T.setY(this.h(T.x, T.z)), { distance: 9, elevation: 30, azimuth: 215 });
  }
  disable() { this.target = 0; this.removeCrowds(); }

  build() {
    this.built = true;
    const d = this.data;
    this.c = B(...d.landmark); this.c.y = this.h(this.c.x, this.c.z);
    this.buildKhats();
    this.buildPowder();
    this.buildStains();
    this.addCrowds();
  }

  // ---------------------------------------------------------------- khats and their bearers
  buildKhats() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a63c, metalness: 0.75, roughness: 0.3 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.85 });
    const red = new THREE.MeshStandardMaterial({ color: 0xb3150f, roughness: 0.8 });
    const make = () => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {   // the long carrying poles and their cross bars
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.62, 5).rotateX(Math.PI / 2), wood); pole.position.set(s * 0.07, 0.145, 0); g.add(pole);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 5).rotateZ(Math.PI / 2), wood); bar.position.set(0, 0.145, s * 0.24); g.add(bar);
      }
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.15), wood); base.position.y = 0.165; g.add(base);
      const shrine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.1), red); shrine.position.y = 0.225; g.add(shrine);
      for (let k = 0; k < 2; k++) {   // two gilded roofs
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.1 - k * 0.03, 0.05, 4).rotateY(Math.PI / 4), gold); roof.position.y = 0.29 + k * 0.05; g.add(roof);
      }
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 6), gold); top.position.y = 0.37; g.add(top);
      const para = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.025, 12), red); para.position.set(0.0, 0.43, -0.06); g.add(para);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.1, 4), gold); stick.position.set(0, 0.39, -0.06); g.add(stick);
      g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      return g;
    };
    const N = this.mobile ? 6 : 10;
    this.khats = [];
    const MIX = ['newarMan', 'newarMan', 'modernMan', 'kurta', 'daura'];
    const bearers = [];
    for (let i = 0; i < N; i++) {
      const g = make(); this.group.add(g);
      const k = { g, phase: (i / N) * Math.PI * 2, spin: 0, spinT: rnd(4, 12), sway: rnd(0, 6), bearers: [] };
      for (let j = 0; j < 8; j++) { const it = { pos: this.c.clone(), yaw: 0, gait: 0.9, type: MIX[(Math.random() * MIX.length) | 0] }; k.bearers.push(it); bearers.push(it); }
      this.khats.push(k);
    }
    this.bearerGrp = this.pedestrians.makeGroup(bearers); this.bearerGrp.commit();
    this.R = 1.15;   // the round about the temple
  }

  stepKhats(dt, t) {
    const off = [[-0.07, -0.2], [0.07, -0.2], [-0.07, 0.2], [0.07, 0.2], [-0.1, -0.08], [0.1, -0.08], [-0.1, 0.08], [0.1, 0.08]];
    const up = new THREE.Vector3(0, 1, 0);
    for (const k of this.khats) {
      k.phase += dt * 0.07;                                  // slowly round the temple, clockwise from above
      k.spinT -= dt;
      if (k.spinT < 0) { k.spin = Math.PI * 2; k.spinT = rnd(6, 14); }    // the bearers spin the khat round
      const ds = Math.min(k.spin, dt * 2.5); k.spin -= ds; k.extra = (k.extra || 0) + ds;
      const a = -k.phase, R = this.R + Math.sin(k.phase * 3 + k.sway) * 0.12;
      const x = this.c.x + Math.cos(a) * R, z = this.c.z + Math.sin(a) * R, y = this.h(x, z);
      const yaw = Math.atan2(-Math.sin(a), Math.cos(a)) + (k.extra || 0);
      const bob = Math.abs(Math.sin(t * 5 + k.sway)) * 0.015;
      k.g.position.set(x, y + bob, z); k.g.rotation.set(Math.sin(t * 2.3 + k.sway) * 0.12, yaw, Math.cos(t * 1.9 + k.sway) * 0.1);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      k.bearers.forEach((it, j) => {
        const [ox, oz] = off[j];
        const p = new THREE.Vector3(x + ox * cy + oz * sy, 0, z - ox * sy + oz * cy); p.y = this.h(p.x, p.z);
        this.bearerGrp.set(it, p, yaw + Math.PI / 2 + (j < 4 ? 0 : (j % 2 ? 0.6 : -0.6)));
      });
    }
    this.bearerGrp.commit();
  }

  // ---------------------------------------------------------------- vermilion clouds
  buildPowder() {
    const Bn = 24, N = 80;
    this.bursts = Array.from({ length: Bn }, () => ({ start: -100 }));
    const pos = new Float32Array(Bn * N * 3), dir = new Float32Array(Bn * N * 3), bi = new Float32Array(Bn * N), seed = new Float32Array(Bn * N);
    for (let b = 0; b < Bn; b++) for (let i = 0; i < N; i++) {
      const k = b * N + i, a = Math.random() * Math.PI * 2;
      dir.set([Math.cos(a) * rnd(0.4, 1), rnd(0.3, 1.2), Math.sin(a) * rnd(0.4, 1)], k * 3); bi[k] = b; seed[k] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(bi, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.pU = { uTime: U.uTime, uLevel: this.uLevel, uScale: this.uScale,
      uC: { value: this.bursts.map(() => new THREE.Vector4(0, -999, 0, -100)) }, uCol: { value: this.bursts.map(() => new THREE.Vector3(0.9, 0.07, 0.05)) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.pU, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; uniform vec4 uC[${Bn}]; uniform vec3 uCol[${Bn}];
        attribute vec3 aDir; attribute float aB; attribute float aSeed; varying vec3 vCol; varying float vA;
        void main(){ int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          float spread = 1.0 - exp(-t * 2.2);
          vec3 p = c.xyz + aDir * spread * 0.36 + vec3(sin(t * 0.7 + aSeed * 9.0) * 0.05 + t * 0.03, t * 0.06, cos(t * 0.6 + aSeed * 5.0) * 0.05);
          vA = (t > 0.0 && t < 5.0) ? smoothstep(0.0, 0.15, t) * (1.0 - t / 5.0) : 0.0;
          vCol = uCol[b] * (0.85 + aSeed * 0.3);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (0.09 + spread * 0.18) / -mv.z, 1.0, 140.0); }`,
      fragmentShader: /* glsl */`uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol, smoothstep(0.5, 0.05, d) * vA * uLevel * 0.6); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
  }

  // ---------------------------------------------------------------- the paving turns red
  buildStains() {
    const list = [];
    for (let i = 0; i < (this.mobile ? 70 : 160); i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 2.1;
      list.push({ p: this.c.clone().add(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d)), r: rnd(0.06, 0.2) });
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
          float edge = 0.78 + 0.1 * sin(a * 3.0 + vS * 20.0) + 0.07 * sin(a * 7.0 + vS * 7.0);
          vec3 c = mix(vec3(0.8, 0.05, 0.04), vec3(0.95, 0.25, 0.06), fract(vS * 7.0));
          gl_FragColor = vec4(c, smoothstep(edge, edge - 0.15, r) * (0.6 + 0.3 * h(floor(vUv * 6.0) + vS)) * uLevel); }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const im = new THREE.InstancedMesh(geo, m, list.length), mt = new THREE.Matrix4();
    list.forEach((s, i) => { s.p.y = this.h(s.p.x, s.p.z) + 0.034; mt.makeScale(s.r, 1, s.r).setPosition(s.p); im.setMatrixAt(i, mt); });
    im.frustumCulled = false; this.group.add(im);
  }

  // ---------------------------------------------------------------- the crowd packs the square
  addCrowds() {
    const P = this.pedestrians;
    if (!P.squares || this.extra || !this.c) return;
    this.extra = [P.prepSquare({ c: this.c.clone(), r: 2.0, ko: [[0, 0, 0.8]], cap: 140 })];
    P.squares.push(...this.extra);
    for (const per of P.people) if (per.linger && per.pos?.distanceTo(this.c) < 60 && Math.random() < 0.8) { per.sq = this.extra[0]; per.goal.copy(P.inSquare(per.sq, per.pos)); }
  }
  removeCrowds() {
    const P = this.pedestrians;
    if (!this.extra || !P.squares) return;
    P.squares = P.squares.filter((s) => !this.extra.includes(s));
    for (const per of P.people) if (per.linger && this.extra.includes(per.sq)) { per.sq = P.squares[(Math.random() * P.squares.length) | 0]; if (per.sq) per.goal.copy(P.inSquare(per.sq, per.pos)); }
    this.extra = null;
  }

  // ---------------------------------------------------------------- per frame
  update(dt, t, focus) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.8);
    this.uLevel.value = this.level;
    const P = this.pedestrians;
    P.uSindoor.value = this.level;
    P.uHoli.value = Math.max(P.uHoli.value, this.level);
    if (this.level < 0.01 && this.target === 0) { this.group.visible = false; this.bearerGrp?.setVisible(false); return; }
    if (!this.built) { if (this.data && this.streamer.zones.some((z) => z.id === 'thimi' && z.state === 'loaded')) this.build(); else return; }
    const near = this.c.distanceTo(focus) < 80;
    this.bearerGrp.setVisible(near && this.level > 0.2);
    for (const k of this.khats) k.g.visible = near && this.level > 0.2;
    if (!near) return;
    this.stepKhats(dt, t);
    // handfuls of sindoor thrown over the khats and the crowd
    this.next -= dt;
    if (this.next <= 0 && this.level > 0.3) {
      this.next = rnd(0.08, 0.35);
      const b = this.bursts.reduce((a, x) => (x.start < a.start ? x : a)); const i = this.bursts.indexOf(b);
      let x, z, y;
      if (Math.random() < 0.6) { const k = this.khats[(Math.random() * this.khats.length) | 0].g.position; x = k.x + rnd(-0.15, 0.15); z = k.z + rnd(-0.15, 0.15); y = k.y + 0.35; }
      else { const a = Math.random() * 6.283, d = rnd(0.9, 2.0); x = this.c.x + Math.cos(a) * d; z = this.c.z + Math.sin(a) * d; y = this.h(x, z) + 0.15; }
      b.start = t; this.pU.uC.value[i].set(x, y, z, t);
      const c = REDS[(Math.random() * REDS.length) | 0]; this.pU.uCol.value[i].set(...c);
    }
    // dhime and dhaa
    if (this.audio?.ctx && this.audio.enabled && this.level > 0.5) {
      const vol = THREE.MathUtils.clamp(1 - this.c.distanceTo(focus) / 40, 0, 1);
      this.beat -= dt;
      if (vol > 0.02 && this.beat <= 0) { this.step = ((this.step || 0) + 1) % 12; const pat = [1, 0, 0.6, 0, 1, 0.5, 0, 0.7, 1, 0, 0.5, 0.4]; if (pat[this.step]) this.audio.dhime?.(pat[this.step] * vol); this.beat = 0.14; }
    }
  }
}
