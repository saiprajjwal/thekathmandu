import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// DASHAIN: the autumn festival as it looks around the valley.
//  - Kites (changa) over the rooftops near wherever the visitor is: flown from roof terraces on
//    long strings, swaying in the breeze.
//  - Linge ping: tall four-pole bamboo swings in open grounds (Tundikhel, Jawalakhel, Bhaktapur),
//    with someone swinging and a small crowd waiting their turn.
//  - Busy bazaars: extra stalls lining the streets of Asan, Indra Chowk and New Road, and a goat
//    market beside Tundikhel, with more people lingering in these places.
// Everything eases in and out with one `level` value and is removed when the festival is switched off.

const PINGS = [[27.7030, 85.3152], [27.7008, 85.3149], [27.6731, 85.3141], [27.6728, 85.4206]];
const MARKETS = [[27.70728, 85.31228, 6], [27.70602, 85.30961, 5], [27.70316, 85.31295, 7], [27.70250, 85.31155, 4]];
const GOATS = [27.7046, 85.3149];
const KITE_COLORS = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#ffffff', '#00acc1', '#d81b60', '#3949ab'];
const TARP = ['#1565c0', '#c62828', '#2e7d32', '#f9a825', '#6a1b9a', '#ef6c00', '#00838f'];
const GOODS = ['#e53935', '#fdd835', '#ff7043', '#8d6e63', '#43a047', '#ec407a', '#7e57c2', '#ffca28'];
const rnd = (a, b) => a + Math.random() * (b - a);

export class Dashain {
  constructor({ scene, terrain, pedestrians, streetsFor }) {
    this.scene = scene; this.terrain = terrain; this.pedestrians = pedestrians; this.streetsFor = streetsFor;
    this.group = new THREE.Group(); this.group.name = 'festival:dashain'; this.group.visible = false;
    scene.add(this.group);
    this.level = 0; this.target = 0; this.built = false;
    this.kiteCenter = new THREE.Vector3(1e9, 0, 0);
    this.maxKites = 140;
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0); }

  setQuality(p) { this.maxKites = p.kites ?? (p.label === 'Mobile' ? 80 : 200); if (this.built) this.buildKites(this.kiteCenter); }

  enable() {
    this.target = 1;
    if (!this.built) this.build();
    this.group.visible = true;
    this.addCrowds();
  }

  disable() { this.target = 0; this.removeCrowds(); }

  // ---------------------------------------------------------------- build
  build() {
    this.built = true;
    this.buildPings();
    this.buildGoats();
  }

  buildPings() {
    const bamboo = new THREE.MeshStandardMaterial({ color: 0xb59a5a, roughness: 0.8 });
    const rope = new THREE.MeshStandardMaterial({ color: 0x8a6f45, roughness: 1 });
    this.swings = [];
    for (const [la, lo] of PINGS) {
      const base = geoToThree(la, lo); base.y = this.ground(base.x, base.z);
      const g = new THREE.Group(); g.position.copy(base); g.rotation.y = Math.random() * Math.PI;
      const H = 3.4, half = 0.9;
      const apex = new THREE.Vector3(0, H, 0);
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const foot = new THREE.Vector3(sx * half, 0, sz * half * 0.55);
        const len = foot.distanceTo(apex);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, len * 1.06, 6), bamboo);
        pole.position.copy(foot).add(apex).multiplyScalar(0.5);
        pole.lookAt(apex); pole.rotateX(Math.PI / 2);
        g.add(pole);
      }
      // garland of leaves/flowers at the lashing point
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: 0xff8f00, roughness: 0.9 }));
      tie.position.set(0, H - 0.05, 0); tie.rotation.x = Math.PI / 2; g.add(tie);
      // the swing: two ropes, a seat and a rider, pivoting from the apex
      const pivot = new THREE.Group(); pivot.position.copy(apex); g.add(pivot);
      const L = H - 0.45;
      for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L, 4), rope); r.position.set(s * 0.12, -L / 2, 0); pivot.add(r); }
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.1), bamboo); seat.position.set(0, -L, 0); pivot.add(seat);
      pivot.add(rider(-L));
      this.swings.push({ pivot, phase: Math.random() * 6, amp: rnd(0.55, 0.8) });
      this.group.add(g);
    }
  }

  buildMarkets() {
    // stalls lining the streets near each bazaar point (placed along OSM footways)
    const walks = this.pedestrians.walks;
    const stalls = [];
    for (const [la, lo, r] of MARKETS) {
      const c = geoToThree(la, lo);
      const near = walks.filter((w) => w.pts.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < r));
      for (const w of near) {
        for (let i = 0; i < w.pts.length - 1; i++) {
          const a = w.pts[i], b = w.pts[i + 1], L = a.distanceTo(b), d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
          for (let s = 0.3; s < L; s += 0.42) {
            const p = a.clone().addScaledVector(d, s);
            if (Math.hypot(p.x - c.x, p.z - c.z) > r || Math.random() < 0.35) continue;
            const side = Math.random() < 0.5 ? -1 : 1;
            p.addScaledVector(n, side * rnd(0.32, 0.42));
            stalls.push({ p, ang: Math.atan2(d.x, d.z) });
          }
        }
      }
    }
    this.stallCount = stalls.length;
    if (!stalls.length) return;
    const n = stalls.length;
    const table = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.12, 0.2).translate(0, 0.06, 0), new THREE.MeshStandardMaterial({ color: 0x6d4c31, roughness: 0.9 }), n);
    const goods = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.05, 0.16).translate(0, 0.145, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
    const tarp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.012, 0.3).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), n);
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4).translate(0.18, 0.15, 0.13), new THREE.MeshStandardMaterial({ color: 0x444444 }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    stalls.forEach((s, i) => {
      s.p.y = this.ground(s.p.x, s.p.z) + 0.03;
      q.setFromAxisAngle(up, s.ang);
      m.compose(s.p, q, one);
      table.setMatrixAt(i, m); goods.setMatrixAt(i, m); tarp.setMatrixAt(i, m); pole.setMatrixAt(i, m);
      goods.setColorAt(i, col.set(GOODS[(Math.random() * GOODS.length) | 0]));
      tarp.setColorAt(i, col.set(TARP[(Math.random() * TARP.length) | 0]));
    });
    for (const im of [table, goods, tarp, pole]) { im.castShadow = true; im.receiveShadow = true; this.group.add(im); }
  }

  buildGoats() {
    const c = geoToThree(...GOATS); c.y = this.ground(c.x, c.z);
    const body = new THREE.BoxGeometry(0.11, 0.06, 0.04).translate(0, 0.07, 0);
    const head = new THREE.BoxGeometry(0.035, 0.035, 0.03).translate(0.065, 0.1, 0);
    const legsG = [[0.04, 0.012], [0.04, -0.012], [-0.04, 0.012], [-0.04, -0.012]].map(([x, z]) => new THREE.BoxGeometry(0.01, 0.045, 0.01).translate(x, 0.022, z));
    const geo = mergeAll([body, head, ...legsG]);
    const n = 36;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(2, 2, 2), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const p = c.clone().add(new THREE.Vector3(rnd(-2.2, 2.2), 0, rnd(-1.4, 1.4)));
      q.setFromAxisAngle(up, Math.random() * Math.PI * 2);
      im.setMatrixAt(i, m.compose(p, q, s));
      im.setColorAt(i, col.set(['#2b2522', '#f2efe9', '#6b4a32', '#3b302a', '#a07850'][(Math.random() * 5) | 0]));
    }
    im.castShadow = true;
    this.goats = im;
    this.group.add(im);
  }

  buildKites(center) {
    if (this.kites) { this.group.remove(this.kites, this.strings); this.kites.geometry.dispose(); this.strings.geometry.dispose(); }
    this.kiteCenter.copy(center);
    const n = this.maxKites;
    const kite = new THREE.BufferGeometry();
    // diamond kite (two triangles) + a short tail
    kite.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.22, 0, -0.16, 0.04, 0, 0, -0.18, 0,
      0, 0.22, 0, 0, -0.18, 0, 0.16, 0.04, 0,
      -0.015, -0.18, 0, 0.015, -0.18, 0, 0, -0.42, 0,
    ], 3));
    kite.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 });
    this.kites = new THREE.InstancedMesh(kite, mat, n);
    this.kites.frustumCulled = false;
    this.kiteData = [];
    const col = new THREE.Color(), wind = new THREE.Vector3(0.8, 0, -0.6).normalize();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 110;
      const anchor = new THREE.Vector3(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r);
      anchor.y = this.ground(anchor.x, anchor.z) + rnd(1.0, 2.4);      // a roof terrace
      const len = rnd(4, 9);
      const off = wind.clone().multiplyScalar(len * 0.6).add(new THREE.Vector3(rnd(-1.5, 1.5), len * 0.8, rnd(-1.5, 1.5)));
      this.kiteData.push({ anchor, off, phase: Math.random() * 10, sp: rnd(0.6, 1.4) });
      this.kites.setColorAt(i, col.set(KITE_COLORS[(Math.random() * KITE_COLORS.length) | 0]));
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    this.strings = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
    this.strings.frustumCulled = false;
    this.group.add(this.kites, this.strings);
  }

  // ---------------------------------------------------------------- crowds
  addCrowds() {
    const P = this.pedestrians;
    if (!P.squares || this.extra) return;
    this.extra = [];
    for (const [la, lo, r] of MARKETS) { const c = geoToThree(la, lo); c.y = P.ground(c.x, c.z); this.extra.push({ c, r: r * 0.5 }); }
    for (const [la, lo] of PINGS) { const c = geoToThree(la, lo); c.y = P.ground(c.x, c.z); this.extra.push({ c, r: 2.2 }); }
    { const c = geoToThree(...GOATS); c.y = P.ground(c.x, c.z); this.extra.push({ c, r: 3 }); }
    P.squares.push(...this.extra);
    // send part of the crowd to the bazaars and swings
    for (const per of P.people) if (per.linger && Math.random() < 0.6) { per.sq = this.extra[(Math.random() * this.extra.length) | 0]; per.goal.copy(per.sq.c); }
  }

  removeCrowds() {
    const P = this.pedestrians;
    if (!this.extra) return;
    P.squares = P.squares.filter((s) => !this.extra.includes(s));
    for (const per of P.people) if (per.linger && this.extra.includes(per.sq)) { per.sq = P.squares[(Math.random() * P.squares.length) | 0]; per.goal.copy(per.sq.c); }
    this.extra = null;
  }

  // ---------------------------------------------------------------- update
  update(dt, t, focus) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.8);
    if (this.level < 0.01 && this.target === 0) { this.group.visible = false; return; }
    if (!this.kites || focus.distanceTo(this.kiteCenter) > 90) this.buildKites(focus);
    // markets and crowds need the street data, which streams in after the zone geometry
    if (!this.marketsBuilt && this.pedestrians.walks.length) { this.marketsBuilt = true; this.buildMarkets(); }
    if (this.target === 1 && !this.extra) this.addCrowds();
    const k = this.level;
    // kites rise in/out with the level and sway
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1.8 * k, 1.8 * k, 1.8 * k);
    const sp = this.strings.geometry.attributes.position;
    for (let i = 0; i < this.kiteData.length; i++) {
      const d = this.kiteData[i];
      const sway = Math.sin(t * d.sp + d.phase), sway2 = Math.cos(t * d.sp * 0.7 + d.phase * 1.3);
      p.copy(d.anchor).addScaledVector(d.off, k);
      p.x += sway * 0.6; p.z += sway2 * 0.5; p.y += Math.sin(t * d.sp * 1.3 + d.phase) * 0.25;
      e.set(-0.5 + sway2 * 0.15, Math.atan2(d.off.x, d.off.z) + Math.PI, sway * 0.5);
      q.setFromEuler(e);
      this.kites.setMatrixAt(i, m.compose(p, q, s));
      sp.setXYZ(i * 2, d.anchor.x, d.anchor.y, d.anchor.z);
      sp.setXYZ(i * 2 + 1, p.x, p.y - 0.3 * k, p.z);
    }
    this.kites.instanceMatrix.needsUpdate = true; sp.needsUpdate = true;
    this.strings.material.opacity = 0.35 * k;
    for (const sw of this.swings) sw.pivot.rotation.x = Math.sin(t * 1.1 + sw.phase) * sw.amp * k;
    // stalls and goats scale in
    this.group.children.forEach((c) => { if (c.isInstancedMesh && c !== this.kites) c.visible = k > 0.05; });
    void U;
  }
}

function rider(seatY) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: ['#c2185b', '#1565c0', '#f9a825', '#2e7d32'][(Math.random() * 4) | 0], roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9c6a46, roughness: 0.8 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x0a0908 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.1, 6), cloth); body.position.y = seatY + 0.07; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), skin); head.position.y = seatY + 0.145; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), hair); cap.position.y = seatY + 0.148; g.add(cap);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 4), skin); arm.position.set(s * 0.1, seatY + 0.11, 0); arm.rotation.z = s * 0.15; g.add(arm);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.1, 4), cloth); leg.position.set(s * 0.02, seatY - 0.04, 0.03); leg.rotation.x = 0.4; g.add(leg);
  }
  return g;
}

function mergeAll(geos) {
  const pos = [];
  for (const g of geos) { const p = (g.index ? g.toNonIndexed() : g).attributes.position.array; pos.push(...p); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}
