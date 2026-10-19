import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';
import { loadJSON } from '../core/assets.js';

// Life round the great stupas and Budhanilkantha.
//  - Swayambhu, the "monkey temple": troops of rhesus monkeys on the great stair, the parapets and round the
//    stupa, scampering between spots, sitting, scratching.
//  - Pigeons on the plazas of Boudha and Swayambhu: pecking about, and now and then the whole flock takes off,
//    wheels round the stupa and settles again.
//  - Butter lamps round the stupas and the tank of Budhanilkantha, glowing at dusk and through the night.
// Positions come from data/sites-life.json (pipeline/sites/*_grand.py); spots are checked against the walk mask.

const rnd = (a, b) => a + Math.random() * (b - a);
const B = (x, y) => blenderToThree(x, y, 0);

function merge(geos) {
  const pos = [];
  for (const g of geos) pos.push(...(g.index ? g.toNonIndexed() : g).attributes.position.array);
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals();
  return out;
}

export class SitesLife {
  constructor({ scene, terrain, streamer, pedestrians }) {
    Object.assign(this, { scene, terrain, streamer, pedestrians });
    this.group = new THREE.Group(); this.group.name = 'life:sites'; scene.add(this.group);
    this.sites = []; this.ready = false;
    this.uScale = { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) };
    loadJSON('data/sites-life.json').then((d) => { this.data = d; }).catch((e) => console.info('sites life', e?.message));
  }

  h(x, z) { return this.terrain.heightAt(x, z); }
  get M() { return this.pedestrians.masks; }
  resize() { this.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
  loaded(id) { const z = this.streamer.zones.find((q) => q.id === id); return z && z.state === 'loaded' && (!z.relief || z.reliefData); }

  // ---------------------------------------------------------------- monkeys
  monkeys(spots, n, home) {
    const geo = merge([
      new THREE.SphereGeometry(0.025, 7, 5).scale(1.3, 0.9, 0.9).translate(0, 0.035, 0),
      new THREE.SphereGeometry(0.016, 7, 5).translate(0.03, 0.055, 0),
      new THREE.CylinderGeometry(0.004, 0.003, 0.07, 4).rotateZ(1.0).translate(-0.045, 0.05, 0),
      ...[[0.015, 0.012], [0.015, -0.012], [-0.015, 0.012], [-0.015, -0.012]].map(([x, z]) => new THREE.CylinderGeometry(0.004, 0.004, 0.03, 4).translate(x, 0.015, z)),
    ]);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a7158, roughness: 0.95 }), n);
    mesh.frustumCulled = false; mesh.userData.noAO = true; this.group.add(mesh);
    const data = [];
    for (let i = 0; i < n; i++) {
      const s = spots[(Math.random() * spots.length) | 0].clone();
      data.push({ home: s, pos: s.clone(), goal: s.clone(), wait: Math.random() * 6, yaw: Math.random() * 6, hop: 0 });
    }
    return { mesh, data, spots, home };
  }

  stepMonkeys(m, dt) {
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    m.data.forEach((k, i) => {
      if (k.wait > 0) k.wait -= dt;
      else {
        v.subVectors(k.goal, k.pos).setY(0); const L = v.length();
        if (L < 0.03) {
          k.wait = rnd(1.5, 9);
          // next spot: near where it sits, or now and then another spot of the troop's range; never inside a wall
          for (let t = 0; t < 8; t++) {
            const base = Math.random() < 0.2 ? m.spots[(Math.random() * m.spots.length) | 0] : k.home;
            const g = base.clone().add(new THREE.Vector3(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5)));
            if (!this.M.blocked(g.x, g.z) && this.M.clear(k.pos.x, k.pos.z, g.x, g.z, 0.08)) { k.goal = g; if (base !== k.home && Math.random() < 0.5) k.home = base; break; }
          }
        } else { v.multiplyScalar(1 / L); k.pos.addScaledVector(v, Math.min(L, 0.3 * dt)); k.yaw = Math.atan2(-v.z, v.x); k.hop += dt * 14; }
      }
      k.pos.y = this.h(k.pos.x, k.pos.z) + (k.wait > 0 ? 0 : Math.abs(Math.sin(k.hop)) * 0.02);
      q.setFromAxisAngle(up, k.yaw); mat.compose(k.pos, q, one); m.mesh.setMatrixAt(i, mat);
    });
    m.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- pigeons
  pigeons(centre, rIn, rOut, n) {
    const geo = merge([
      new THREE.SphereGeometry(0.012, 6, 4).scale(1.5, 1, 1).translate(0, 0.014, 0),
      new THREE.SphereGeometry(0.008, 6, 4).translate(0.016, 0.024, 0),
      new THREE.BoxGeometry(0.014, 0.002, 0.03).translate(-0.004, 0.02, 0),
    ]);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x7d8290, roughness: 0.9 }), n);
    mesh.frustumCulled = false; mesh.userData.noAO = true; this.group.add(mesh);
    const birds = [];
    for (let i = 0; i < n; i++) {
      let p = null;
      for (let t = 0; t < 20 && !p; t++) {
        const a = Math.random() * Math.PI * 2, r = rnd(rIn, rOut), c = centre.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        if (!this.M.blocked(c.x, c.z)) p = c;
      }
      p ||= centre.clone().add(new THREE.Vector3(rOut, 0, 0));
      birds.push({ g: p, pos: p.clone(), ph: Math.random() * 6, yaw: Math.random() * 6, peck: Math.random() * 3 });
    }
    return { mesh, birds, centre, rIn, rOut, fly: 0, flyT: rnd(15, 40) };
  }

  stepPigeons(f, dt, t) {
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1);
    f.flyT -= dt;
    if (f.flyT <= 0 && f.fly === 0) f.fly = 0.0001;
    if (f.fly > 0) { f.fly += dt; if (f.fly > 14) { f.fly = 0; f.flyT = rnd(20, 50); } }
    const air = f.fly > 0 ? Math.sin(Math.min(1, f.fly / 14) * Math.PI) : 0;   // up, wheel, down
    f.birds.forEach((b, i) => {
      if (air > 0.01) {
        const a = b.ph + f.fly * 0.7, r = (f.rIn + f.rOut) / 2 + Math.sin(b.ph * 3) * 0.6;
        const ax = f.centre.x + Math.cos(a) * r, az = f.centre.z + Math.sin(a) * r;
        b.pos.set(b.g.x + (ax - b.g.x) * air, 0, b.g.z + (az - b.g.z) * air);
        b.pos.y = this.h(b.g.x, b.g.z) + air * (1.6 + Math.sin(b.ph * 5) * 0.4) + 0.01;
        b.yaw = -a - Math.PI / 2;
        s.set(1, 1 + Math.abs(Math.sin(t * 18 + b.ph)) * 0.6, 1);
      } else {
        b.peck -= dt;
        if (b.peck < 0) { b.peck = rnd(0.6, 3); b.g.add(new THREE.Vector3(rnd(-0.06, 0.06), 0, rnd(-0.06, 0.06))); if (this.M.blocked(b.g.x, b.g.z)) b.g.copy(b.pos); b.yaw += rnd(-1, 1); }
        b.pos.lerp(b.g, Math.min(1, dt * 3));
        b.pos.y = this.h(b.pos.x, b.pos.z) + Math.max(0, Math.sin(t * 9 + b.ph)) * 0.004;
        s.set(1, 1, 1);
      }
      q.setFromAxisAngle(up, b.yaw); mat.compose(b.pos, q, s); f.mesh.setMatrixAt(i, mat);
    });
    f.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- butter lamps
  lamps(points) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap((p) => [p.x, p.y + 0.03, p.z]), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(points.map(() => Math.random()), 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uScale: this.uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; varying float vA;
        void main(){ vA = 0.75 + 0.25 * sin(uTime * (10.0 + aSeed * 6.0) + aSeed * 40.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.07 / -mv.z, 1.0, 40.0); }`,
      fragmentShader: /* glsl */`uniform float uNight; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * 2.6, smoothstep(0.5, 0.0, d) * vA * uNight); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
    return pts;
  }

  /** the height of the top of whatever stands at (x, z) in a zone (the stupa's pinnacle) */
  topAt(id, x, z) {
    const zone = this.streamer.zones.find((q) => q.id === id); if (!zone?.root) return null;
    const rc = new THREE.Raycaster(new THREE.Vector3(x, 400, z), new THREE.Vector3(0, -1, 0), 0, 500);
    const hit = rc.intersectObject(zone.root, true).find((h) => h.object.isMesh);
    return hit ? hit.point.y : null;
  }

  /** strings of lights from the pinnacle down to the edge of the plaza (as the prayer flags run), night only */
  strings(c, topY, r, n = 16) {
    const pts = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, ex = c.x + Math.cos(a) * r, ez = c.z + Math.sin(a) * r, ey = this.h(ex, ez) + 0.5;
      for (let t = 0.04; t <= 1; t += 0.035) {
        const y = topY + (ey - topY) * t - Math.sin(t * Math.PI) * 0.35 * (r / 4);
        pts.push(new THREE.Vector3(c.x + (ex - c.x) * t, y, c.z + (ez - c.z) * t));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(pts.map(() => Math.random()), 1));
    const COLS = [[1, 0.85, 0.45], [1, 0.4, 0.15], [0.5, 0.8, 1], [1, 0.95, 0.85], [0.6, 1, 0.5]];
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => COLS[i % COLS.length]), 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uScale: this.uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; attribute vec3 aCol; varying vec3 vC; varying float vA;
        void main(){ vC = aCol; vA = 0.7 + 0.3 * sin(uTime * 3.0 + aSeed * 30.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.11 / -mv.z, 1.0, 30.0); }`,
      fragmentShader: /* glsl */`uniform float uNight; varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * 2.2, smoothstep(0.5, 0.0, d) * vA * smoothstep(0.35, 0.8, uNight)); }`,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p);
    return p;
  }

  ring(c, r, step) {
    const out = [];
    for (let a = 0; a < Math.PI * 2; a += step / r) {
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (!this.M.blocked(x, z)) out.push(new THREE.Vector3(x, this.h(x, z), z));
    }
    return out;
  }

  // ---------------------------------------------------------------- build per site when its zone is in
  buildSwayambhu(d) {
    const c = B(...d.stupa); c.y = this.h(c.x, c.z);
    const east = d.east.map(([x, y]) => B(x, y));
    const summit = d.summit.map(([x, y]) => B(x, y));
    const spots = [];
    for (let i = 0; i < east.length; i += 2) {   // both parapets of the great stair
      const a = east[i], b = east[Math.min(i + 1, east.length - 1)], dir = b.clone().sub(a).setY(0).normalize(), n = new THREE.Vector3(-dir.z, 0, dir.x);
      for (const s of [-0.22, 0.22]) { const p = a.clone().addScaledVector(n, s); if (!this.M.blocked(p.x, p.z)) spots.push(p); }
    }
    for (let k = 0; k < 40; k++) {   // the hilltop round the stupa and among the shrines
      const a = Math.random() * Math.PI * 2, r = rnd(1.4, 3.0), p = c.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      if (!this.M.blocked(p.x, p.z)) spots.push(p);
    }
    for (const p of summit) if (!this.M.blocked(p.x, p.z)) spots.push(p);
    const site = { id: 'swayambhu', c, group: new THREE.Group() };
    site.monkeys = this.monkeys(spots, 46);
    site.pigeons = this.pigeons(c, 1.25, 2.2, 60);
    site.lamps = this.lamps(this.ring(c, 1.2, 0.05));
    const top = this.topAt('swayambhu', c.x, c.z); if (top) site.strings = this.strings(c, top - 0.05, 2.6, 14);
    return site;
  }

  buildBoudha(d) {
    const c = B(...d.centre); c.y = this.h(c.x, c.z);
    const site = { id: 'boudha', c };
    site.pigeons = this.pigeons(c, d.kora_r - 0.15, d.plaza_r - 0.12, 90);
    site.lamps = this.lamps([...this.ring(c, d.kora_r - 0.32, 0.05), ...this.ring(c, d.plaza_r - 0.1, 0.09)]);
    const top = this.topAt('boudha', c.x, c.z); if (top) site.strings = this.strings(c, top - 0.05, d.plaza_r - 0.15, 20);
    return site;
  }

  buildBudhanilkantha(d) {
    const c = B(...d.tank); c.y = this.h(c.x, c.z);
    const a = -d.angle, u = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), v = new THREE.Vector3(-u.z, 0, u.x);
    const pts = [];
    for (const [hl, hw] of [[0.86, 0.6]]) for (let s = -hl; s <= hl; s += 0.06) for (const sg of [-1, 1]) {
      pts.push(c.clone().addScaledVector(u, s).addScaledVector(v, sg * hw)); if (Math.abs(s) < hw) pts.push(c.clone().addScaledVector(v, s).addScaledVector(u, sg * hl));
    }
    for (const p of pts) p.y = this.h(p.x, p.z) + 0.03;
    return { id: 'budhanilkantha', c, lamps: this.lamps(pts) };
  }

  // Gokarna: devotees standing about the courtyard among the stone gods, lamps round the temple at night
  buildGokarna(d) {
    const c = B(...d.landmark); c.y = this.h(c.x, c.z);
    const rot = -d.angle;
    const ko = [[0, 0, 1.05], ...d.statues.map(([x, y]) => { const q = B(x, y), dx = q.x - c.x, dz = q.z - c.z; return [dx * Math.cos(rot) + dz * Math.sin(rot), dx * Math.sin(rot) - dz * Math.cos(rot), 0.14]; })];
    this.pedestrians.addSquare({ c, rot, u0: -2.1, u1: 2.1, v0: -0.7, v1: 2.6, ko });
    return { id: 'gokarna', c, lamps: this.lamps(this.ring(c, 0.95, 0.07)) };
  }

  // Dakshinkali: the twin queue of devotees from the north gate to the shrine, shuffling forward; lamps; bells
  buildDakshinkali(d) {
    const c = B(...d.shrine); c.y = this.h(c.x, c.z);
    const a = -d.angle, u = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), v = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
    const C = B(...d.court);
    const gate = C.clone().addScaledVector(u, 0.7).addScaledVector(v, 0.85), end = c.clone().addScaledVector(v, 0.44);
    const items = [];
    for (const s of [-0.09, 0.09]) {
      for (let k = 0; k < 9; k++) {
        const p = gate.clone().lerp(end, k / 8).addScaledVector(u, s); p.y = this.h(p.x, p.z) + 0.01;
        items.push({ pos: p, yaw: Math.atan2(end.x - gate.x, end.z - gate.z), gait: 0.08, type: ['sari', 'sari', 'kurta', 'haku', 'daura', 'modernWoman', 'modernMan'][(Math.random() * 7) | 0] });
      }
    }
    const grp = this.pedestrians.makeGroup(items); grp.commit();
    this.pedestrians.addSquare({ c: C, rot: a, u0: -1.1, u1: 1.1, v0: -0.75, v1: 0.75, ko: [[0.15, 0, 0.5], [-0.85, 0.45, 0.25], [-0.85, -0.5, 0.2]] });
    return { id: 'dakshinkali', c, queue: grp, lamps: this.lamps(this.ring(c, 0.42, 0.05)) };
  }

  // Changu Narayan: people about the court, pigeons, lamps round the temple at night
  buildChangu(d) {
    const c = B(...d.landmark); c.y = this.h(c.x, c.z);
    const rot = -d.angle, [u0, u1, v0, v1] = d.court;
    this.pedestrians.addSquare({ c, rot, u0: u0 + 0.15, u1: u1 - 0.15, v0: v0 + 0.15, v1: v1 - 0.15, ko: [[0, 0, 0.95], [-1.15, 0, 0.25], [-1.25, 0.55, 0.12], [-1.25, -0.55, 0.12], [-0.95, -0.75, 0.32], [1.0, 1.25, 0.35], [1.05, -1.0, 0.28]] });
    return { id: 'changunarayan', c, pigeons: this.pigeons(c, 1.0, 1.4, 40), lamps: this.lamps(this.ring(c, 0.9, 0.07)) };
  }

  // Kirtipur: people about the Bagh Bhairab court and round Chilancho stupa, pigeons, lamps, the stupa's light strings
  buildKirtipur(d) {
    const loc = (c, rot, x, y) => { const q = B(x, y), dx = q.x - c.x, dz = q.z - c.z; return [dx * Math.cos(rot) + dz * Math.sin(rot), dx * Math.sin(rot) - dz * Math.cos(rot)]; };
    const cb = B(...d.bagh); cb.y = this.h(cb.x, cb.z);
    const rb = -d.angle, [tu, tv] = loc(cb, rb, ...d.landmark);
    this.pedestrians.addSquare({ c: cb, rot: rb, u0: -1.15, u1: 1.15, v0: -1.15, v1: 1.15, ko: [[tu, tv, 0.62]] });
    const cc = B(...d.chilancho); cc.y = this.h(cc.x, cc.z);
    const rc = -d.chilancho_angle, ko = [[0, 0, 0.6]];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) ko.push([0.78 * sx, -0.78 * sy, 0.2]);
    this.pedestrians.addSquare({ c: cc, rot: rc, u0: -0.85, u1: 0.85, v0: -0.85, v1: 0.85, ko });
    const ct = B(...d.landmark); ct.y = this.h(ct.x, ct.z);
    const site = { id: 'kirtipur', c: ct, pigeons: this.pigeons(cb, 0.7, 1.15, 36), lamps: this.lamps([...this.ring(ct, 0.62, 0.07), ...this.ring(cc, 0.62, 0.06)]) };
    const top = this.topAt('kirtipur', cc.x, cc.z); if (top) site.strings = this.strings(cc, top - 0.05, 0.95, 12);
    return site;
  }

  // Thimi: people about the Balkumari square, pigeons, lamps round the temple; potters at their wheels and kilns
  buildThimi(d) {
    const c = B(...d.landmark); c.y = this.h(c.x, c.z);
    const rot = -d.angle;
    const loc = (x, y) => { const q = B(x, y), dx = q.x - c.x, dz = q.z - c.z; return [dx * Math.cos(rot) + dz * Math.sin(rot), dx * Math.sin(rot) - dz * Math.cos(rot)]; };
    const [pu, pv] = loc(...d.pond);
    this.pedestrians.addSquare({ c, rot, u0: -1.3, u1: 1.5, v0: -1.9, v1: 2.1, ko: [[0, 0, 0.75], [1.05, 0, 0.12], [0.75, 1.35, 0.3], [pu, pv, 0.85]] });
    const MIX = ['sari', 'haku', 'newarMan', 'daura', 'kurta', 'sari'];
    const items = [];
    d.yards.forEach(([x, y], i) => {   // a potter squatting at each yard, someone setting out pots
      const q = B(x, y); q.y = this.h(q.x, q.z);
      items.push({ pos: q.clone().add(new THREE.Vector3(0.25, 0, 0.3)), yaw: rnd(0, 6.28), gait: -1, type: i % 2 ? 'newarMan' : 'haku' });
      items.push({ pos: q.clone().add(new THREE.Vector3(-0.35, 0, -0.15)), yaw: rnd(0, 6.28), gait: 0, type: MIX[i % MIX.length] });
    });
    const grp = this.pedestrians.makeGroup(items); grp.commit();
    return { id: 'thimi', c, queue: grp, pigeons: this.pigeons(c, 0.85, 1.4, 30), lamps: this.lamps(this.ring(c, 0.7, 0.07)) };
  }

  // Bhaktapur's Dattatreya Square (people about, its famous pigeons, lamps) and Pottery Square (the potters)
  buildBhaktapurEast(d) {
    const c = B(...d.dattatreya); c.y = this.h(c.x, c.z);
    const rot = -d.angle, m = B(...d.bhimsen);
    const mid = c.clone().lerp(m, 0.5); mid.y = this.h(mid.x, mid.z);
    const half = c.distanceTo(m) / 2;
    this.pedestrians.addSquare({ c: mid, rot, u0: -half + 0.5, u1: half - 0.7, v0: -0.6, v1: 0.55, ko: [[half - 0.15, 0, 0.95], [half - 1.55, 0, 0.18]] });
    const ps = B(...d.pottery); ps.y = this.h(ps.x, ps.z);
    const items = [];
    for (const [dx, dz, g, ty] of [[-0.3, -0.95, -1, 'newarMan'], [0.35, -0.98, -1, 'haku'], [0.6, 0.2, 0, 'sari'], [-0.7, 0.1, 0, 'newarMan'], [1.1, -0.1, -1, 'haku'], [-1.1, 0.4, 0, 'daura']]) {
      const q = ps.clone().add(new THREE.Vector3(dx, 0, dz)); q.y = this.h(q.x, q.z);
      items.push({ pos: q, yaw: rnd(0, 6.28), gait: g, type: ty });
    }
    const grp = this.pedestrians.makeGroup(items); grp.commit();
    return { id: 'bhaktapur', c: mid, queue: grp, pigeons: this.pigeons(mid, 0.3, 1.4, 70), lamps: this.lamps(this.ring(c, 0.8, 0.06)) };
  }

  update(dt, t, focus) {
    if (!this.data) return;
    for (const [id, fn, key] of [['swayambhu', 'buildSwayambhu', 'swayambhu'], ['boudha', 'buildBoudha', 'boudha'], ['budhanilkantha', 'buildBudhanilkantha', 'budhanilkantha'], ['gokarna', 'buildGokarna', 'gokarna'], ['dakshinkali', 'buildDakshinkali', 'dakshinkali'], ['changunarayan', 'buildChangu', 'changunarayan'], ['kirtipur', 'buildKirtipur', 'kirtipur'], ['thimi', 'buildThimi', 'thimi'], ['bhaktapur', 'buildBhaktapurEast', 'bhaktapur_east']]) {
      if (!this.sites.some((s) => s.id === id) && this.loaded(id) && this.M.masks.some((m) => m.zone === id) && this.data[key]) this.sites.push(this[fn](this.data[key]));
    }
    for (const s of this.sites) {
      const near = s.c.distanceTo(focus) < 60;
      for (const o of [s.monkeys?.mesh, s.pigeons?.mesh, s.lamps]) if (o) o.visible = near;
      s.queue?.setVisible(near);
      if (s.strings) s.strings.visible = s.c.distanceTo(focus) < 260;   // the lit stupa is seen from across the city
      if (!near) continue;
      if (s.monkeys) this.stepMonkeys(s.monkeys, dt);
      if (s.pigeons) this.stepPigeons(s.pigeons, dt, t);
    }
  }
}
