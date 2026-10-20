import * as THREE from 'three';
import { loadGLB } from '../core/assets.js';
import { blenderToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// Instanced traffic on real OpenStreetMap streets (per streamed zone) plus the Blender arterial routes.
// One InstancedMesh per vehicle primitive; every vehicle is a point moving along a lane polyline and
// hopping to a connected lane at the end (or making a U-turn on dead ends).
const TYPES = [
  { key: 'BikeMesh', weight: 0.42, speed: [0.9, 1.4], small: true },
  { key: 'Veh_car', weight: 0.28, speed: [0.7, 1.1] },
  { key: 'Veh_taxi', weight: 0.12, speed: [0.7, 1.1] },
  { key: 'Veh_micro', weight: 0.07, speed: [0.6, 0.9] },
  { key: 'Veh_tempo', weight: 0.05, speed: [0.5, 0.8] },
  { key: 'Veh_sajha', weight: 0.06, speed: [0.5, 0.8], big: true },
];

class Lane {
  constructor(pts, width, oneway) {
    this.p = pts; this.w = width; this.oneway = oneway;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    this.len = this.cum[this.cum.length - 1];
    this.next = [[], []]; // connections at end (dir +1) and start (dir -1)
  }
  sample(s, out, dirOut) {
    const c = this.cum; let lo = 0, hi = c.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi];
    const t = (s - c[lo]) / Math.max(c[hi] - c[lo], 1e-6);
    out.lerpVectors(a, b, t);
    dirOut.subVectors(b, a).normalize();
  }
}

export class Traffic {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.group = new THREE.Group(); this.group.name = 'traffic'; scene.add(this.group);
    this.lanes = []; this.vehicles = []; this.meshes = [];
    this.max = 150; this.density = 1;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(1, 1, 1);
    this.pos = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.side = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
  }

  async init(world, url) {
    const gltf = await loadGLB(url);
    gltf.scene.updateMatrixWorld(true);
    this.models = {};
    for (const node of gltf.scene.children) {
      const parts = [];
      node.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: o.matrixWorld.clone() }); });
      this.models[node.name] = parts;
    }
    // Blender arterial routes (Ring Road, Araniko, New Road, Kanti Path)
    for (const [, r] of Object.entries(world.routes)) {
      const pts = r.points.map(([x, y, z]) => blenderToThree(x, y, z + 0.02));
      if (r.cyclic) pts.push(pts[0].clone());
      this.addLane(pts, 3, false);
    }
    this.buildHeadlights();
  }

  addLane(pts, w, oneway) {
    if (pts.length < 2) return;
    const l = new Lane(pts, w, oneway);
    if (l.len < 1.5) return;
    this.lanes.push(l);
    return l;
  }

  /** add OSM street lanes for a zone (streets-<zone>.json) */
  addStreets(streets) {
    const h = (x, z) => Math.max(this.terrain.heightAt(x, z), 0) + 0.035;
    const before = this.lanes.length;
    for (const r of streets.roads) {
      const pts = r.pts.map(([x, y]) => { const v = blenderToThree(x, y, 0); v.y = h(v.x, v.z); return v; });
      this.addLane(pts, r.w, r.oneway);
    }
    this.connect();
    this.rebuild();
    return this.lanes.length - before;
  }

  connect() {
    const key = (v) => `${Math.round(v.x / 0.6)},${Math.round(v.z / 0.6)}`;
    const nodes = new Map();
    const add = (k, e) => { if (!nodes.has(k)) nodes.set(k, []); nodes.get(k).push(e); };
    this.lanes.forEach((l) => { add(key(l.p[0]), { l, dir: 1 }); if (!l.oneway) add(key(l.p[l.p.length - 1]), { l, dir: -1 }); });
    for (const l of this.lanes) {
      l.next[0] = (nodes.get(key(l.p[l.p.length - 1])) || []).filter((e) => e.l !== l);
      l.next[1] = (nodes.get(key(l.p[0])) || []).filter((e) => e.l !== l);
    }
  }

  setQuality(p) { this.max = p.vehicles; this.rebuild(); }
  setDensity(d) { this.density = d; }

  rebuild() {
    if (!this.models || !this.lanes.length) return;
    for (const m of this.meshes) { this.group.remove(m); m.dispose(); }
    this.meshes = []; this.vehicles = [];
    const total = this.lanes.reduce((a, l) => a + l.len * l.w, 0);
    const n = this.max;
    const pick = () => { let r = Math.random() * total; for (const l of this.lanes) { r -= l.len * l.w; if (r <= 0) return l; } return this.lanes[0]; };
    const byModel = new Map();
    for (let i = 0; i < n; i++) {
      let r = Math.random(), t = TYPES[0];
      for (const ty of TYPES) { r -= ty.weight; if (r <= 0) { t = ty; break; } }
      const names = Object.keys(this.models).filter((k) => k.startsWith(t.key));
      const model = names[(Math.random() * names.length) | 0];
      if (!model) continue;
      const lane = pick();
      const dir = lane.oneway ? 1 : (Math.random() < 0.5 ? 1 : -1);
      const v = { lane, dir, s: Math.random() * lane.len, speed: THREE.MathUtils.randFloat(...t.speed), model, idx: 0, order: Math.random() };
      if (!byModel.has(model)) byModel.set(model, []);
      byModel.get(model).push(v);
      this.vehicles.push(v);
    }
    this.vehicles.sort((a, b) => a.order - b.order);
    for (const [model, list] of byModel) {
      const insts = this.models[model].map((p) => {
        const im = new THREE.InstancedMesh(p.geo, p.mat, list.length);
        im.frustumCulled = false; im.castShadow = true; im.receiveShadow = false;
        im.userData.local = p.local;
        this.group.add(im); this.meshes.push(im);
        return im;
      });
      list.forEach((v, i) => { v.idx = i; v.insts = insts; });
    }
    this.headPos = new Float32Array(this.vehicles.length * 3);
    this.headGeo.setAttribute('position', new THREE.BufferAttribute(this.headPos, 3));
    this.headGeo.setDrawRange(0, this.vehicles.length);
  }

  buildHeadlights() {
    this.headGeo = new THREE.BufferGeometry();
    this.headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uNight: U.uNight, uScale: { value: innerHeight * 0.5 } },
      vertexShader: `uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.5 / -mv.z, 1.5, 22.0); }`,
      fragmentShader: `uniform float uNight; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0,0.92,0.75) * 2.2, a * uNight); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.headlights = new THREE.Points(this.headGeo, mat);
    this.headlights.frustumCulled = false;
    this.group.add(this.headlights);
  }

  update(dt) {
    if (!this.vehicles.length) return;
    const active = Math.round(this.vehicles.length * this.density);
    const counts = new Map();
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const on = i < active;
      if (!on) { this.hide(v); continue; }
      v.s += v.speed * v.dir * dt;
      if (v.s > v.lane.len || v.s < 0) this.hop(v);
      v.lane.sample(THREE.MathUtils.clamp(v.s, 0, v.lane.len), this.pos, this.dir);
      if (v.dir < 0) this.dir.negate();
      this.side.crossVectors(this.dir, this.up);
      const off = v.lane.oneway ? 0 : (v.lane.off ?? 0.12 + v.lane.w * 0.07);
      this.pos.addScaledVector(this.side, off);
      this.q.setFromAxisAngle(this.up, Math.atan2(-this.dir.z, this.dir.x));
      this.m.compose(this.pos, this.q, this.s);
      for (const im of v.insts) {
        im.setMatrixAt(v.idx, this._tmp.multiplyMatrices(this.m, im.userData.local));
        im.instanceMatrix.needsUpdate = true;
      }
      this.headPos[i * 3] = this.pos.x + this.dir.x * 0.35;
      this.headPos[i * 3 + 1] = this.pos.y + 0.12;
      this.headPos[i * 3 + 2] = this.pos.z + this.dir.z * 0.35;
      counts.set(v.model, (counts.get(v.model) || 0) + 1);
    }
    this.headGeo.attributes.position.needsUpdate = true;
    this.headGeo.setDrawRange(0, active);
  }

  hide(v) {
    this.m.makeScale(0, 0, 0);
    for (const im of v.insts) { im.setMatrixAt(v.idx, this.m); im.instanceMatrix.needsUpdate = true; }
  }

  hop(v) {
    const atEnd = v.s > v.lane.len;
    const opts = v.lane.next[atEnd ? 0 : 1];
    if (opts && opts.length) {
      const e = opts[(Math.random() * opts.length) | 0];
      v.lane = e.l; v.dir = e.dir; v.s = e.dir > 0 ? 0.01 : e.l.len - 0.01;
    } else if (!v.lane.oneway) {
      v.dir = -v.dir; v.s = THREE.MathUtils.clamp(v.s, 0, v.lane.len);
    } else {
      v.s = 0.01;
    }
  }
}
Traffic.prototype._tmp = new THREE.Matrix4();
