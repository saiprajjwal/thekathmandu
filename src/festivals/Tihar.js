import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';
import { TiharLife } from './TiharLife.js';

// TIHAR, the festival of lights, and much more (see TiharLife.js for bazaars, gamala, animals, fireworks).
//  - Strings of fairy lights (jhilimili) along the rooflines of houses around the visitor.
//  - Diyas flickering along the doorsteps, rangoli at the doors, rings of diyas around temples.
//  - Marigold strands over ground-floor doorways.
// Everything regenerates around the camera as it moves and fades with the festival level.

const rnd = (a, b) => a + Math.random() * (b - a);
const THEMES = [
  ['#fff2d6', '#ffe8b8'],                                   // warm white
  ['#ffcf5a', '#ffb02e'],                                   // gold
  ['#ff3b3b', '#3bff6f', '#3b8bff', '#ffd23b', '#ff4fd8'],  // multicolour
  ['#fff2d6', '#ff9a2e'],                                   // white + marigold
];

const POINT_VERT = /* glsl */`
  uniform float uTime; uniform float uScale; uniform float uSize;
  attribute vec3 aColor; attribute float aPhase; attribute float aMode;
  varying vec3 vColor; varying float vB;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.65 + 0.35 * sin(uTime * 2.6 + aPhase * 6.2831);
    float chase = step(0.45, fract(aPhase * 7.0 - uTime * 0.7));
    float flick = 0.75 + 0.25 * sin(uTime * 13.0 + aPhase * 40.0) * sin(uTime * 7.3 + aPhase * 17.0);
    vB = aMode < 0.5 ? tw : (aMode < 1.5 ? mix(0.35, 1.0, chase) : flick);
    vColor = aColor;
    gl_PointSize = clamp(uScale * uSize / -mv.z, 1.0, 28.0);
  }`;
const POINT_FRAG = /* glsl */`
  uniform float uNight; uniform float uLevel;
  varying vec3 vColor; varying float vB;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.22, 0.0, d), halo = smoothstep(0.5, 0.0, d) * 0.35;
    float vis = uLevel * (0.12 + 0.88 * uNight);
    gl_FragColor = vec4(vColor * (core * 2.6 + halo) * vB, (core + halo) * vis);
  }`;

export class Tihar {
  constructor({ scene, terrain, pedestrians, cityLod, landmarks, discovery, audio }) {
    Object.assign(this, { scene, terrain, pedestrians, cityLod, landmarks, discovery, audio });
    this.group = new THREE.Group(); this.group.name = 'festival:tihar'; this.group.visible = false;
    scene.add(this.group);
    this.level = 0; this.target = 0;
    this.center = new THREE.Vector3(1e9, 0, 0);
    this.radius = 150; this.maxBuildings = 2200;
    this.uLevel = { value: 0 };
    this.mats = [];
    this.life = new TiharLife({ group: this.group, terrain, pedestrians, audio, uLevel: this.uLevel });
  }

  setQuality(p) {
    const mobile = p.label === 'Mobile';
    this.radius = mobile ? 90 : 150; this.maxBuildings = mobile ? 700 : 2200;
    this.center.set(1e9, 0, 0);
  }

  enable() { this.target = 1; this.group.visible = true; }
  disable() { this.target = 0; }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0); }

  pointsMaterial(size) {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uLevel: this.uLevel, uScale: { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) }, uSize: { value: size } },
      vertexShader: POINT_VERT, fragmentShader: POINT_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.mats.push(m);
    return m;
  }

  clear() {
    this.life.removeCrowds();
    for (const c of [...this.group.children]) { this.group.remove(c); c.geometry?.dispose(); c.material?.dispose(); }
    this.mats = [];
  }

  /** (re)build everything around a point */
  build(center) {
    this.center.copy(center);
    this.clear();
    this.buildHouseLights(center);
    this.buildStreetDiyasAndRangoli(center);
    this.buildTempleDiyas();
    this.life.build(center, this.radius, this.sites);
  }

  // fairy lights along rooflines (from the OSM building boxes of the city layer)
  buildHouseLights(c) {
    const L = this.cityLod; if (!L?.data) return;
    const { stride, scale } = L.meta, D = L.data, n = D.length / stride;
    const R2 = this.radius * this.radius;
    const near = [];
    for (let i = 0; i < n; i++) {
      const x = D[i * stride] / scale.pos, z = D[i * stride + 1] / scale.pos;
      const d2 = (x - c.x) ** 2 + (z - c.z) ** 2;
      if (d2 < R2) near.push([d2, i]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const pos = [], col = [], ph = [], mode = [], tmp = new THREE.Color();
    const marigold = [], mcol = [], mph = [], mmode = [];
    for (const [, i] of near.slice(0, this.maxBuildings)) {
      if (Math.random() < 0.25) continue; // not every house is decorated
      const o = i * stride;
      const x = D[o] / scale.pos, z = D[o + 1] / scale.pos, w = D[o + 2] / scale.size, d = D[o + 3] / scale.size, a = D[o + 4] / scale.angle, h = D[o + 5] / scale.size;
      const y0 = this.ground(x, z) - 0.03, top = y0 + h + 0.03;
      const ca = Math.cos(a), sa = Math.sin(a);
      const corner = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca]; // matches Y-rotation by a
      const C = [corner(-w / 2 - 0.02, -d / 2 - 0.02), corner(w / 2 + 0.02, -d / 2 - 0.02), corner(w / 2 + 0.02, d / 2 + 0.02), corner(-w / 2 - 0.02, d / 2 + 0.02)];
      const theme = THEMES[(Math.random() * THEMES.length) | 0];
      const m = theme.length > 2 ? 1 : 0;
      const step = 0.16;
      for (let e = 0; e < 4; e++) {
        const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4];
        const len = Math.hypot(bx - ax, bz - az), k = Math.max(2, Math.round(len / step));
        for (let j = 0; j < k; j++) {
          const t = j / k;
          const sag = Math.sin(t * Math.PI) * 0.03;
          pos.push(ax + (bx - ax) * t, top - sag, az + (bz - az) * t);
          tmp.set(theme[(j + e) % theme.length]); col.push(tmp.r, tmp.g, tmp.b);
          ph.push((pos.length / 3) * 0.013 % 1); mode.push(m);
        }
      }
      // hanging strands down two corners on some houses
      if (Math.random() < 0.45) {
        for (const k of [0, 2]) {
          const [sx, sz] = C[k];
          for (let yy = top - 0.14; yy > y0 + 0.25; yy -= 0.14) {
            pos.push(sx, yy, sz); tmp.set(theme[(Math.random() * theme.length) | 0]); col.push(tmp.r, tmp.g, tmp.b);
            ph.push(Math.random()); mode.push(0);
          }
        }
      }
      // marigold strand over the ground-floor front
      {
        const [ax, az] = C[0], [bx, bz] = C[1];
        for (let j = 0; j <= 8; j++) {
          const t = j / 8, sag = Math.sin(t * Math.PI) * 0.06;
          marigold.push(ax + (bx - ax) * t, y0 + 0.42 - sag, az + (bz - az) * t);
          tmp.set(j % 2 ? '#ff8c1a' : '#ffc21a'); mcol.push(tmp.r, tmp.g, tmp.b); mph.push(Math.random()); mmode.push(0);
        }
      }
    }
    this.addPoints(pos, col, ph, mode, 0.55);
    this.addPoints(marigold, mcol, mph, mmode, 0.7);
    this.houseLightCount = pos.length / 3;
  }

  // diyas along doorsteps and rangoli mandalas on the ground
  buildStreetDiyasAndRangoli(c) {
    const walks = this.pedestrians.walks.filter((w) => w.pts.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < this.radius));
    const pos = [], col = [], ph = [], mode = [], tmp = new THREE.Color();
    const rangoli = []; this.sites = [];
    for (const w of walks) {
      for (let i = 0; i < w.pts.length - 1; i++) {
        const a = w.pts[i], b = w.pts[i + 1], L = a.distanceTo(b), d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
        for (let s = Math.random() * 0.3; s < L; s += 0.32) {
          const p = a.clone().addScaledVector(d, s);
          if (Math.hypot(p.x - c.x, p.z - c.z) > this.radius) continue;
          for (const side of [-1, 1]) {
            if (Math.random() < 0.35) continue;
            const q = p.clone().addScaledVector(n, side * rnd(0.42, 0.5));
            pos.push(q.x, this.ground(q.x, q.z) + 0.03, q.z);
            if (Math.random() < 0.5) this.sites.push({ x: q.x, y: this.ground(q.x, q.z) + 0.03, z: q.z, dir: n.clone().multiplyScalar(side) });
            tmp.setHSL(rnd(0.07, 0.11), 1, rnd(0.55, 0.65)); col.push(tmp.r, tmp.g, tmp.b);
            ph.push(Math.random()); mode.push(2);
            if (Math.random() < 0.05) rangoli.push({ p: p.clone().addScaledVector(n, side * 0.3), r: rnd(0.1, 0.17) });
          }
        }
      }
    }
    this.addPoints(pos, col, ph, mode, 0.32);
    this.diyaCount = pos.length / 3;
    if (rangoli.length) this.addRangoli(rangoli);
  }

  buildTempleDiyas() {
    const pos = [], col = [], ph = [], mode = [], tmp = new THREE.Color();
    const sites = [...(this.landmarks?.list || []).map((l) => [l.position, 6]), ...(this.discovery?.points || []).map((p) => [p.position, 2.2])];
    for (const [c, r] of sites) {
      if (!c || Math.hypot(c.x - this.center.x, c.z - this.center.z) > this.radius * 2) continue;
      for (const rr of [r, r * 0.8]) {
        const n = Math.round(rr * 16);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr;
          pos.push(x, this.ground(x, z) + 0.05, z);
          tmp.setHSL(rnd(0.08, 0.11), 1, 0.6); col.push(tmp.r, tmp.g, tmp.b); ph.push(Math.random()); mode.push(2);
        }
      }
    }
    this.addPoints(pos, col, ph, mode, 0.36);
  }

  addPoints(pos, col, ph, mode, size) {
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
    g.setAttribute('aMode', new THREE.Float32BufferAttribute(mode, 1));
    const p = new THREE.Points(g, this.pointsMaterial(size));
    p.frustumCulled = false;
    this.group.add(p);
  }

  addRangoli(list) {
    const geo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uLevel: this.uLevel, uNight: U.uNight },
      vertexShader: /* glsl */`
        attribute float aSeed; varying vec2 vUv; varying float vSeed;
        void main(){ vUv = position.xz; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform float uLevel; uniform float uNight; varying vec2 vUv; varying float vSeed;
        vec3 pal(float t){ return 0.55 + 0.45 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
        void main(){
          float r = length(vUv), a = atan(vUv.y, vUv.x);
          float petals = 6.0 + floor(vSeed * 4.0) * 2.0;
          float ring = floor(r * 4.0);
          float petal = abs(cos(a * petals * 0.5 + ring * 0.5));
          float band = fract(r * 4.0);
          vec3 c = pal(vSeed + ring * 0.21 + step(0.5, petal) * 0.37);
          c = mix(c, vec3(1.0), step(0.86, band) * 0.8);                 // white chalk outlines
          float alpha = smoothstep(1.0, 0.94, r) * uLevel;
          gl_FragColor = vec4(c * (0.75 + 0.6 * uNight), alpha);
        }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const seeds = new Float32Array(list.length);
    const m = new THREE.Matrix4();
    list.forEach((r, i) => {
      r.p.y = this.ground(r.p.x, r.p.z) + 0.035;
      m.makeScale(r.r, 1, r.r).setPosition(r.p);
      im.setMatrixAt(i, m); seeds[i] = Math.random();
    });
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    im.frustumCulled = false;
    this.group.add(im);
    this.rangoliCount = list.length;
  }

  update(dt, t, focus) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.8);
    this.uLevel.value = this.level;
    if (this.level < 0.01 && this.target === 0) { if (this.group.visible) { this.group.visible = false; this.clear(); this.center.set(1e9, 0, 0); } return; }
    if (!this.pedestrians.walks.length) return; // street data still streaming
    if (focus.distanceTo(this.center) > this.radius * 0.6) this.build(focus);
    this.life.update(dt, t, this.level, U.uNight.value);
  }

  resize() { for (const m of this.mats) m.uniforms.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
}
