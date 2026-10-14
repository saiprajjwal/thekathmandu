import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';

// INDRA JATRA — the eight-day festival of Indra, king of heaven, centred on Kathmandu Durbar Square.
//  - Yosin (linga): the tall sal-wood pole raised in front of Hanuman Dhoka, flying Indra's banner (Indradhwaja).
//  - Kumari Jatra: the chariots of Ganesh, Bhairav and the living goddess Kumari, hauled by rope
//    through the old city (Basantapur → Makhan → Indra Chowk → Kel Tole → Asan and back), with crowds.
//  - Lakhey dancers (red demon masks, wild manes) and Pulu Kisi (the white elephant) in the square.
//  - Swet Bhairav's huge gilded mask uncovered at Hanuman Dhoka; Indra displayed with outstretched arms.
//  - Dabali (stage) with masked Dasavatar dancers; dhime drums and bhusya cymbals.
//  - Colourful bunting across the route by day; rows of butter lamps (dagin) along it at night.

const rnd = (a, b) => a + Math.random() * (b - a);
const ROUTE = [[27.70372, 85.30722], [27.70420, 85.30690], [27.70470, 85.30740], [27.70530, 85.30820], [27.70602, 85.30961], [27.70660, 85.31090], [27.70728, 85.31228]];
const YOSIN = [27.70446, 85.30688];
const BHAIRAV = [27.70462, 85.30712];
const INDRA = [27.70398, 85.30640];
const DABALI = [27.70415, 85.30608];
const SQ_BASANTAPUR = [27.70350, 85.30700];
const BUNTING = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#ffffff', '#fb8c00', '#8e24aa'];

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
function merge(geos) {
  const pos = [];
  for (const g of geos) pos.push(...(g.index ? g.toNonIndexed() : g).attributes.position.array);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

// a tiered pagoda-roof chariot (ratha); s = overall scale
function chariot(s, kumari) {
  const g = new THREE.Group();
  const wood = mat(0x5a3b22), red = mat(0xb3121c), gold = mat(0xd4a43a, { metalness: 0.7, roughness: 0.35 }), copper = mat(0xa8652f, { metalness: 0.5, roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.3), wood); base.position.y = 0.11; g.add(base);
  for (const [x, z] of [[0.12, 0.17], [-0.12, 0.17], [0.12, -0.17], [-0.12, -0.17]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 14).rotateX(Math.PI / 2), wood); w.position.set(x, 0.085, z); g.add(w);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), mat(0xf5f0e0)); eye.position.set(x, 0.085, z + Math.sign(z) * 0.019); if (z < 0) eye.rotation.y = Math.PI; g.add(eye);
  }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.55, 6).rotateZ(Math.PI / 2), wood); shaft.position.set(0.42, 0.1, 0); g.add(shaft);
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.2), red); shrine.position.y = 0.24; g.add(shrine);
  for (const [x, z] of [[0.1, 0.09], [-0.1, 0.09], [0.1, -0.09], [-0.1, -0.09]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.018), gold); p.position.set(x, 0.245, z); g.add(p); }
  let y = 0.35;
  for (const [r, h] of [[0.24, 0.1], [0.18, 0.09], [0.12, 0.08]]) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4), copper); roof.position.y = y + h / 2; g.add(roof);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(r * 0.8, 0.04, r * 0.8), red); neck.position.y = y + h + 0.02; g.add(neck);
    y += h + 0.04;
  }
  const gajur = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 8), gold); gajur.position.y = y + 0.07; g.add(gajur);
  // leafy branches / greenery around the base of the roof (as on the real chariots)
  const leaves = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 5, 12).rotateX(Math.PI / 2), mat(0x2e6b2a, { roughness: 1 })); leaves.position.y = 0.355; g.add(leaves);
  // white cloth streamers from the top
  for (const a of [0, 1.6, 3.1, 4.7]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.36), mat(0xf4f1ea, { side: THREE.DoubleSide })); c.position.set(Math.cos(a) * 0.12, y - 0.12, Math.sin(a) * 0.12); c.rotation.set(0.25 * Math.cos(a), a, 0.25 * Math.sin(a)); g.add(c); }
  if (kumari) { // the living goddess seated inside, in red with gold
    const k = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 8), red); body.position.y = 0.035; k.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), mat(0xc58c5e)); head.position.y = 0.085; k.add(head);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.03, 8), gold); crown.position.y = 0.11; k.add(crown);
    k.position.set(0.112, 0.14, 0); g.add(k);
  }
  g.scale.setScalar(s);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

function lakhey() {
  const g = new THREE.Group();
  const red = mat(0xc4161c), robe = mat(0x7a1418), hair = mat(0x2a1a12, { roughness: 1 }), white = mat(0xf2ede0);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.12, 8), robe); body.position.y = 0.06; g.add(body);
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).scale(1, 1.1, 0.9), hair); mane.position.set(-0.012, 0.15, 0); g.add(mane);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.045), red); face.position.set(0.035, 0.15, 0); g.add(face);
  for (const z of [-0.013, 0.013]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), white); eye.position.set(0.054, 0.162, z); g.add(eye);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.014, 4).rotateZ(Math.PI), white); fang.position.set(0.053, 0.128, z * 0.8); g.add(fang);
  }
  const arms = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), robe); arms.position.y = 0.1; g.add(arms);
  g.userData.arms = arms;
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

function puluKisi() {
  const g = new THREE.Group(), white = mat(0xefe9dc, { roughness: 1 }), red = mat(0xb3121c);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8).scale(1.4, 0.9, 0.85), white); body.position.y = 0.17; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), white); head.position.set(0.15, 0.2, 0); g.add(head);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.14, 6).rotateZ(-0.35), white); trunk.position.set(0.2, 0.13, 0); g.add(trunk);
  for (const z of [-0.055, 0.055]) { const ear = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), white); ear.material.side = THREE.DoubleSide; ear.position.set(0.13, 0.21, z); g.add(ear); }
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.18), red); saddle.position.y = 0.26; g.add(saddle);
  // the two dancers' legs underneath the cloth
  for (const [x, z] of [[0.07, 0.03], [0.07, -0.03], [-0.07, 0.03], [-0.07, -0.03]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), mat(0x3b2a1e)); l.position.set(x, 0.045, z); g.add(l); }
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

function bhairavMask() {
  const g = new THREE.Group();
  const gold = mat(0xd9a93c, { metalness: 0.85, roughness: 0.3 }), blue = mat(0x1d3f8a), white = mat(0xf2ede0), red = mat(0xb3121c);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.5), mat(0x3a2414)); frame.position.y = 0.25; g.add(frame);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24).rotateY(Math.PI / 2), gold); face.position.set(0.032, 0.25, 0); g.add(face);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 5).rotateZ(0), gold); crown.position.set(0.033, 0.45, 0); g.add(crown);
  for (const z of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), white); eye.position.set(0.04, 0.3, z); g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), blue); pupil.position.set(0.066, 0.3, z); g.add(pupil);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 5).rotateZ(Math.PI), white); fang.position.set(0.05, 0.16, z * 0.6); g.add(fang);
  }
  const third = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), white); third.position.set(0.045, 0.37, 0); g.add(third);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.16), red); mouth.position.set(0.04, 0.19, 0); g.add(mouth);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 5).rotateZ(Math.PI / 2), gold); pipe.position.set(0.1, 0.19, 0); g.add(pipe);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.006, 5, 4), mat(0xf4e7c1, { transparent: true, opacity: 0.8 })); f.position.set(0.16, 0.19 - i * 0.022, 0); f.userData.k = i; g.add(f); g.userData.flow = (g.userData.flow || []).concat(f); }
  return g;
}

function indraFigure() {
  const g = new THREE.Group(), red = mat(0xb3121c), gold = mat(0xd9a93c, { metalness: 0.7, roughness: 0.35 }), skin = mat(0xd9b48f);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.4), mat(0x8a5a3a)); plinth.position.y = 0.07; g.add(plinth);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8), red); body.position.y = 0.22; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skin); head.position.y = 0.33; g.add(head);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 8), gold); crown.position.y = 0.39; g.add(crown);
  const arms = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.22), skin); arms.position.y = 0.27; g.add(arms);   // arms outstretched
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 4, 12).rotateX(Math.PI / 2), mat(0xe8dcc0)); rope.position.y = 0.26; g.add(rope); // Indra bound
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5), gold); p.position.set(x, 0.32, z); g.add(p); }
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.1, 4).rotateY(Math.PI / 4), red); canopy.position.y = 0.55; g.add(canopy);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

function yosin() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 1.25, 8), mat(0x6b4a2b)); pole.position.y = 0.625; g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.34, 6, 8), new THREE.MeshStandardMaterial({ color: 0xf5c518, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(0.11, 1.05, 0); g.add(flag); g.userData.flag = flag;
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), mat(0xd9a93c, { metalness: 0.7, roughness: 0.3 })); top.position.y = 1.29; g.add(top);
  // guy ropes and a base of bricks with offerings
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4, foot = new THREE.Vector3(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45), tip = new THREE.Vector3(0, 0.9, 0);
    const len = foot.distanceTo(tip), r = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, len, 3), mat(0xcfc3a5));
    r.position.copy(foot).add(tip).multiplyScalar(0.5); r.lookAt(tip); r.rotateX(Math.PI / 2); g.add(r);
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 8), mat(0x9c4a2a)); base.position.y = 0.03; g.add(base);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

// simple people for rope pullers / musicians: body + head + dhaka topi
function personGeo() {
  return merge([new THREE.CylinderGeometry(0.018, 0.026, 0.1, 6).translate(0, 0.05, 0), new THREE.SphereGeometry(0.016, 6, 5).translate(0, 0.118, 0), new THREE.BoxGeometry(0.026, 0.012, 0.03).translate(0, 0.137, 0)]);
}

export class IndraJatra {
  constructor({ scene, terrain, pedestrians, streamer, audio }) {
    Object.assign(this, { scene, terrain, pedestrians, streamer, audio });
    this.group = new THREE.Group(); this.group.name = 'festival:indra-jatra'; this.group.visible = false;
    scene.add(this.group);
    this.level = 0; this.target = 0; this.built = false;
    this.ray = new THREE.Raycaster(); this.beat = 0;
  }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0); }
  setQuality() {}

  enable() { this.target = 1; this.group.visible = true; if (this.built) this.addCrowds(); }
  disable() { this.target = 0; this.removeCrowds(); }

  /** height of whatever is under (x,z): ground, or a roof/plinth from the detailed zone meshes */
  surface(x, z) {
    const g = this.ground(x, z);
    this.ray.set(new THREE.Vector3(x, g + 8, z), new THREE.Vector3(0, -1, 0)); this.ray.far = 9;
    const hit = this.ray.intersectObject(this.streamer.group, true)[0];
    return hit ? Math.max(g, hit.point.y) : g;
  }

  /** nearest spot to a geo point that is open ground (not inside a temple or building) */
  openSpot(la, lo, maxR = 2) {
    const c = geoToThree(la, lo);
    for (let r = 0; r <= maxR; r += 0.25) {
      const n = r === 0 ? 1 : Math.round(r * 10);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, g = this.ground(x, z);
        if (this.surface(x, z) - g < 0.04) return new THREE.Vector3(x, g, z);
      }
    }
    c.y = this.ground(c.x, c.z); return c;
  }

  // ---------------------------------------------------------------- build (once the old-city zone and streets exist)
  build() {
    this.built = true;
    const add = (o, p, yaw = 0) => { o.position.copy(p); o.rotation.y = yaw; this.group.add(o); return o; };

    this.yosin = add(yosin(), this.openSpot(...YOSIN));
    const bp = this.openSpot(...BHAIRAV, 1.5);
    this.mask = add(bhairavMask(), bp, Math.atan2(-(this.yosin.position.z - bp.z), this.yosin.position.x - bp.x));
    add(indraFigure(), this.openSpot(...INDRA), Math.random() * 6);

    // dabali stage with masked Dasavatar dancers
    const dp = this.openSpot(...DABALI);
    const stage = add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.5), mat(0x7a4a2a)), dp.clone().setY(dp.y + 0.05));
    stage.castShadow = stage.receiveShadow = true;
    this.dancers = [];
    for (let i = 0; i < 3; i++) { const d = lakhey(); d.scale.setScalar(0.85); d.traverse((m) => { if (m.isMesh && m.material.color.getHex() === 0xc4161c) m.material = mat([0x1d3f8a, 0xe8c547, 0x2e7d32][i]); }); add(d, dp.clone().add(new THREE.Vector3(-0.2 + i * 0.2, 0.1, 0))); this.dancers.push({ g: d, ph: i * 2, home: d.position.clone() }); }

    // Lakhey and Pulu Kisi roaming Basantapur
    const sq = geoToThree(...SQ_BASANTAPUR); sq.y = this.ground(sq.x, sq.z);
    this.square = sq;
    this.roamers = [];
    for (let i = 0; i < 4; i++) { const l = lakhey(); l.scale.setScalar(1.25); this.roamers.push({ g: add(l, sq.clone()), spin: true, ph: Math.random() * 6 }); }
    { const e = puluKisi(); e.scale.setScalar(1.3); this.roamers.push({ g: add(e, sq.clone()), spin: false, ph: 0 }); }
    for (const r of this.roamers) { r.goal = this.randomIn(sq, 2.2); r.g.position.copy(this.randomIn(sq, 2.2)); }

    this.buildRoute();
    this.buildChariots();
    this.buildBunting();
    this.buildLamps();
    this.addCrowds();
  }

  randomIn(c, r) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; return new THREE.Vector3(x, this.ground(x, z), z); }

  // chariot route: waypoints through the old city, resampled and pulled onto the nearest street centreline
  buildRoute() {
    const wps = ROUTE.map(([la, lo]) => geoToThree(la, lo));
    let out = [wps[0].clone()];
    for (let i = 1; i < wps.length; i++) {
      const a = wps[i - 1], b = wps[i], d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0.1; s < d; s += 0.1) out.push(a.clone().lerp(b, s / d));
      out.push(b.clone());
    }
    // street vertices near the route (walks densified to 0.1)
    const lo = new THREE.Vector2(1e9, 1e9), hi = new THREE.Vector2(-1e9, -1e9);
    for (const p of out) { lo.min(new THREE.Vector2(p.x - 1, p.z - 1)); hi.max(new THREE.Vector2(p.x + 1, p.z + 1)); }
    const street = [];
    for (const w of this.pedestrians.walks) for (let k = 1; k < w.pts.length; k++) {
      const a = w.pts[k - 1], b = w.pts[k], L = a.distanceTo(b);
      for (let s = 0; s < L; s += 0.1) { const p = a.clone().lerp(b, s / L); if (p.x > lo.x && p.x < hi.x && p.z > lo.y && p.z < hi.y) street.push(p); }
    }
    if (street.length) {
      for (const p of out) {
        let best = null, bd = 0.9;
        for (const q of street) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
        if (best) { p.x = best.x; p.z = best.z; }
      }
      for (let pass = 0; pass < 6; pass++) { // smooth out the kinks from snapping
        const prev = out.map((p) => p.clone());
        for (let k = 2; k < out.length - 2; k++) { out[k].x = (prev[k - 2].x + prev[k - 1].x + prev[k].x + prev[k + 1].x + prev[k + 2].x) / 5; out[k].z = (prev[k - 2].z + prev[k - 1].z + prev[k].z + prev[k + 1].z + prev[k + 2].z) / 5; }
      }
    }
    out = out.filter((p, k) => k === 0 || p.distanceTo(out[k - 1]) > 0.01);
    for (const p of out) p.y = this.ground(p.x, p.z);
    const cum = [0]; for (let k = 1; k < out.length; k++) cum.push(cum[k - 1] + out[k].distanceTo(out[k - 1]));
    this.route = { pts: out, cum, len: cum[cum.length - 1] };
  }

  at(s, p, d) {
    const R = this.route; s = THREE.MathUtils.clamp(s, 0, R.len);
    let lo = 0, hi = R.cum.length - 1;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (R.cum[k] <= s) lo = k; else hi = k; }
    const t = (s - R.cum[lo]) / Math.max(R.cum[hi] - R.cum[lo], 1e-6);
    p.lerpVectors(R.pts[lo], R.pts[hi], t);
    d.subVectors(R.pts[hi], R.pts[lo]).setY(0).normalize();
  }

  buildChariots() {
    this.chariots = [[1.05, false], [1.1, false], [1.4, true]].map(([s, k], i) => ({ g: chariot(s, k), lag: i * 1.9 }));
    for (const c of this.chariots) this.group.add(c.g);
    this.s = 2.8; this.dir = 1;
    // rope pullers: two lines ahead of each chariot
    const per = 14, n = per * this.chariots.length;
    this.pullers = new THREE.InstancedMesh(personGeo(), mat(0xffffff, { roughness: 0.9 }), n);
    const cols = ['#f4f1ea', '#f4f1ea', '#b3121c', '#2b2b2b', '#e8dcc0', '#1d3f8a'], col = new THREE.Color();
    for (let i = 0; i < n; i++) this.pullers.setColorAt(i, col.set(cols[(Math.random() * cols.length) | 0]));
    this.pullers.castShadow = true; this.pullers.frustumCulled = false;
    this.ropes = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.chariots.length * 2 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xcfc3a5 }));
    this.ropes.frustumCulled = false;
    this.group.add(this.pullers, this.ropes);
    // the crowd that walks along with the procession (moving pedestrian "squares")
    this.movingSquares = this.chariots.map(() => ({ c: new THREE.Vector3(), r: 0.7 }));
    // drummers and cymbal players walking just behind the last chariot
    this.band = new THREE.InstancedMesh(personGeo(), mat(0xf4f1ea, { roughness: 0.9 }), 8);
    this.band.castShadow = true; this.band.frustumCulled = false;
    this.group.add(this.band);
  }

  buildBunting() {
    // strings of small triangular flags zig-zagging across the route every ~1.2 units
    const R = this.route, tri = [], col = [], c = new THREE.Color(), p = new THREE.Vector3(), d = new THREE.Vector3();
    for (let s = 0.6; s < R.len; s += 1.2) {
      this.at(s, p, d);
      const n = new THREE.Vector3(-d.z, 0, d.x), y = p.y + 0.42, half = 0.45;
      const A = p.clone().addScaledVector(n, -half).setY(y), B = p.clone().addScaledVector(n, half).setY(y);
      const k = 12;
      for (let j = 0; j < k; j++) {
        const t0 = j / k, t1 = (j + 0.8) / k, sag = (t) => Math.sin(t * Math.PI) * 0.06;
        const P0 = A.clone().lerp(B, t0), P1 = A.clone().lerp(B, t1); P0.y -= sag(t0); P1.y -= sag(t1);
        const tip = P0.clone().lerp(P1, 0.5); tip.y -= 0.05;
        tri.push(P0.x, P0.y, P0.z, P1.x, P1.y, P1.z, tip.x, tip.y, tip.z);
        c.set(BUNTING[(j + Math.round(s)) % BUNTING.length]); for (let v = 0; v < 3; v++) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.bunting = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }));
    this.group.add(this.bunting);
  }

  buildLamps() {
    // dagin: butter lamps along both sides of the route, glowing at night
    const R = this.route, pos = [], ph = [], p = new THREE.Vector3(), d = new THREE.Vector3();
    for (let s = 0; s < R.len; s += 0.22) {
      this.at(s, p, d);
      const n = new THREE.Vector3(-d.z, 0, d.x);
      for (const side of [-1, 1]) { const q = p.clone().addScaledVector(n, side * 0.4); pos.push(q.x, this.ground(q.x, q.z) + 0.03, q.z); ph.push(Math.random()); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
    this.lampU = { uTime: U.uTime, uNight: U.uNight, uLevel: { value: 0 }, uScale: { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.lampU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aPhase; varying float vB;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          vB = 0.75 + 0.25 * sin(uTime * 13.0 + aPhase * 40.0) * sin(uTime * 7.3 + aPhase * 17.0);
          gl_PointSize = clamp(uScale * 0.35 / -mv.z, 1.0, 20.0); }`,
      fragmentShader: /* glsl */`uniform float uNight; uniform float uLevel; varying float vB;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = (smoothstep(0.22, 0.0, d) + smoothstep(0.5, 0.0, d) * 0.35) * uLevel * uNight;
          gl_FragColor = vec4(vec3(1.0, 0.68, 0.3) * 2.4 * vB, a); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    this.group.add(pts);
  }

  // ---------------------------------------------------------------- crowds
  addCrowds() {
    const P = this.pedestrians;
    if (!P.squares || this.extra) return;
    const yc = this.yosin.position;
    this.extra = [{ c: this.square.clone(), r: 2.6 }, { c: yc.clone(), r: 1.2 }, { c: this.mask.position.clone(), r: 0.8 }, ...(this.movingSquares || [])];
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
    if (this.level < 0.01 && this.target === 0) { this.group.visible = false; return; }
    if (!this.built) {
      const zoneReady = this.streamer.zones.some((z) => z.id === 'kathmandu-core' && z.state === 'loaded');
      if (zoneReady && this.pedestrians.walks.length) this.build(); else return;
    }
    if (this.lampU) this.lampU.uLevel.value = this.level;
    const near = focus.distanceTo(this.square) < 140;
    if (!near) return; // nothing to animate when the visitor is far away

    const p = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
    // the procession inches forward, pauses now and then, and turns back at each end
    this.pause = (this.pause || 0) - dt;
    if (this.pause <= 0) {
      this.s += this.dir * 0.07 * dt;
      if (Math.random() < dt * 0.03) this.pause = rnd(4, 10);
      const maxLag = this.chariots[this.chariots.length - 1].lag;
      if (this.s > this.route.len - 0.3) { this.dir = -1; this.pause = 12; }
      if (this.s < maxLag + 0.3) { this.dir = 1; this.pause = 12; }
    }
    const rope = this.ropes.geometry.attributes.position;
    const per = 14;
    this.chariots.forEach((c, i) => {
      const s = this.s - c.lag * this.dir;
      this.at(s, p, d); d.multiplyScalar(this.dir);
      const wob = this.pause > 0 ? 0 : Math.sin(t * 1.7 + i) * 0.02;
      c.g.position.copy(p).setY(p.y + Math.abs(Math.sin(t * 3 + i)) * (this.pause > 0 ? 0 : 0.004));
      c.g.rotation.set(wob, Math.atan2(-d.z, d.x), wob * 0.5);
      this.movingSquares[i].c.copy(p);
      // rope from the shaft tip forward, with pullers along it
      const sc = c.g.scale.x, tip = p.clone().addScaledVector(d, 0.68 * sc).setY(p.y + 0.1), end = p.clone().addScaledVector(d, 0.68 * sc + 0.9).setY(p.y + 0.08);
      rope.setXYZ(i * 2, tip.x, tip.y, tip.z); rope.setXYZ(i * 2 + 1, end.x, end.y, end.z);
      const n = new THREE.Vector3(-d.z, 0, d.x);
      for (let j = 0; j < per; j++) {
        const k = i * per + j, along = 0.08 + (j >> 1) * 0.12, side = (j % 2 ? 1 : -1) * 0.04;
        const pp = tip.clone().lerp(end, along / 0.98).addScaledVector(n, side);
        pp.y = this.ground(pp.x, pp.z) + (this.pause > 0 ? 0 : Math.abs(Math.sin(t * 5 + k)) * 0.008);
        q.setFromAxisAngle(up, Math.atan2(-d.z, d.x)); m.compose(pp, q, one); this.pullers.setMatrixAt(k, m);
      }
    });
    rope.needsUpdate = true; this.pullers.instanceMatrix.needsUpdate = true;
    // the band behind the last chariot
    {
      const last = this.chariots[this.chariots.length - 1];
      this.at(this.s - (last.lag + 0.6) * this.dir, p, d); d.multiplyScalar(this.dir);
      const n = new THREE.Vector3(-d.z, 0, d.x);
      for (let j = 0; j < 8; j++) {
        const pp = p.clone().addScaledVector(d, -(j >> 1) * 0.1).addScaledVector(n, ((j % 2) - 0.5) * 0.1);
        pp.y = this.ground(pp.x, pp.z) + Math.abs(Math.sin(t * 6 + j)) * 0.01;
        q.setFromAxisAngle(up, Math.atan2(-d.z, d.x)); m.compose(pp, q, one); this.band.setMatrixAt(j, m);
      }
      this.band.instanceMatrix.needsUpdate = true;
      this.bandPos = p.clone();
    }
    // Lakhey spin and leap around the square; Pulu Kisi lumbers after them
    for (const r of this.roamers) {
      const to = r.goal.clone().sub(r.g.position); to.y = 0;
      if (to.length() < 0.1) r.goal = this.randomIn(this.square, 2.2);
      to.normalize();
      r.g.position.addScaledVector(to, (r.spin ? 0.12 : 0.06) * dt);
      r.g.position.y = this.ground(r.g.position.x, r.g.position.z) + (r.spin ? Math.abs(Math.sin(t * 4 + r.ph)) * 0.03 : 0);
      r.g.rotation.y = r.spin ? r.g.rotation.y + dt * (1.5 + Math.sin(t * 0.7 + r.ph) * 2.5) : Math.atan2(-to.z, to.x);
      if (r.g.userData.arms) r.g.userData.arms.rotation.x = Math.sin(t * 5 + r.ph) * 0.5;
    }
    for (const dn of this.dancers) {
      dn.g.rotation.y = Math.sin(t * 0.9 + dn.ph) * 1.6;
      dn.g.position.y = dn.home.y + Math.abs(Math.sin(t * 3 + dn.ph)) * 0.02;
      dn.g.userData.arms.rotation.x = Math.sin(t * 4 + dn.ph) * 0.6;
    }
    // Indra's banner flutters; jand flows from Swet Bhairav's mouth
    if (this.yosin) {
      const f = this.yosin.userData.flag.geometry.attributes.position;
      if (!this._flag0) this._flag0 = f.array.slice();
      for (let i = 0; i < f.count; i++) { const x0 = this._flag0[i * 3] + 0.11; f.setZ(i, Math.sin(t * 4 + x0 * 22) * 0.03 * (x0 / 0.22)); }
      f.needsUpdate = true;
      for (const b of this.mask.userData.flow) b.position.y = 0.19 - ((b.userData.k / 9 + t * 0.8) % 1) * 0.2;
    }
    // dhime drums and bhusya cymbals when near the band or the square
    if (this.audio && this.level > 0.5) {
      const dist = Math.min(focus.distanceTo(this.bandPos || this.square), focus.distanceTo(this.square));
      const vol = THREE.MathUtils.clamp(1 - dist / 60, 0, 1);
      this.beat -= dt;
      if (vol > 0.02 && this.beat <= 0) {
        this.step = ((this.step || 0) + 1) % 8;
        const pattern = [1, 0, 0.6, 1, 0, 0.6, 0.8, 0.4];
        if (pattern[this.step]) this.audio.dhime?.(pattern[this.step] * vol);
        if (this.step % 2 === 0) this.audio.bhusya?.(0.6 * vol);
        this.beat = 0.19;
      }
    }
  }

  resize() { if (this.lampU) this.lampU.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
}
