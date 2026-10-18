import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';
import { U } from '../world/CityMaterials.js';
import { offeringHands } from './Pedestrians.js';

// PASHUPATINATH, alive: what happens around the temple every day.
//  - Cremation pyres burning on the Arya / Bhasmeshwar ghat platforms, with rising smoke.
//  - The evening Bagmati aarati at dusk: priests on the west ghat swinging great brass lamps,
//    bells and drums, the crowd seated on the east-bank steps in front of the Shivalayas.
//  - Sadhus sitting by the Shivalayas, pilgrims queueing at the west gate, puja stalls on the approach.
//  - Monkeys on the Shivalaya terrace and the Mrigasthali stairs, deer in the forest, incense smoke.
// Positions come from the zone's relief data (exported from the Blender build).

const rnd = (a, b) => a + Math.random() * (b - a);
const B = (x, y, z = 0) => blenderToThree(x, y, z);

function merge(geos) {
  const pos = [];
  for (const g of geos) pos.push(...(g.index ? g.toNonIndexed() : g).attributes.position.array);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}
const personGeo = () => merge([new THREE.CylinderGeometry(0.018, 0.026, 0.1, 6).translate(0, 0.05, 0), new THREE.SphereGeometry(0.016, 6, 5).translate(0, 0.118, 0)]);
const seatedGeo = () => merge([new THREE.CylinderGeometry(0.04, 0.045, 0.025, 7).translate(0, 0.012, 0), new THREE.CylinderGeometry(0.018, 0.026, 0.06, 6).translate(0, 0.055, 0), new THREE.SphereGeometry(0.016, 6, 5).translate(0, 0.1, 0)]);

export class PashupatiLife {
  constructor({ scene, terrain, streamer, pedestrians, audio }) {
    Object.assign(this, { scene, terrain, streamer, pedestrians, audio });
    this.group = new THREE.Group(); this.group.name = 'life:pashupati'; this.group.visible = false;
    scene.add(this.group);
    this.built = false; this.aarati = 0; this.bellT = 0; this.beat = 0;
    this.uScale = { value: innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2) };
    this.uAarati = { value: 0 };
  }

  h(x, z) { return this.terrain.heightAt(x, z); }

  build(r) {
    this.built = true; this.r = r;
    this.temple = B(r.temple[0], r.temple[1], 0);
    this.gate = B(r.gate_w[0], r.gate_w[1], 0); this.gate.y = this.h(this.gate.x, this.gate.z);
    this.riverGate = B(r.river_gate[0], r.river_gate[1], 0);
    const toRiver = this.riverGate.clone().sub(this.temple).setY(0).normalize();
    this.pyres = r.pyres.map(([x, y, z]) => B(x, y, z));
    this.shiv = r.shivalaya.map(([x, y]) => { const v = B(x, y, 0); v.y = this.h(v.x, v.z); return v; });
    this.hillPath = r.hill_path.map(([x, y, z]) => B(x, y, z));
    this.buildFires();
    this.buildGlow();
    this.aar = r.aarati; this.approach = r.approach;
    // the temple courtyard, Pancha Devalaya and Guhyeshwari: open courts where people stand about
    if (!this.squaresAdded) {
      this.squaresAdded = true;
      for (const q of r.squares || []) this.pedestrians.addSquare({ ...q, c: B(q.c[0], q.c[1], 0) });
    }
    this.buildAarati(toRiver);
    this.buildPeople(toRiver);
    this.buildMonkeys();
    this.buildStalls();
  }

  // ---------------------------------------------------------------- pyres: flames + smoke (GPU particles)
  buildFires() {
    const F = 70, S = 46, n = this.pyres.length;
    this.burning = this.pyres.map((_, i) => (i % 2 === 0 ? 1 : 0));
    this.uBurn = { value: this.burning.slice() };
    const mk = (count, per, size, frag, vertExtra, blending) => {
      const pos = new Float32Array(count * 3), seed = new Float32Array(count), id = new Float32Array(count);
      for (let i = 0; i < count; i++) { const p = this.pyres[Math.floor(i / per)]; pos.set([p.x, p.y, p.z], i * 3); seed[i] = Math.random(); id[i] = Math.floor(i / per); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
      g.setAttribute('aId', new THREE.BufferAttribute(id, 1));
      const m = new THREE.ShaderMaterial({
        uniforms: { uTime: U.uTime, uNight: U.uNight, uScale: this.uScale, uBurn: this.uBurn, uSize: { value: size } },
        transparent: true, depthWrite: false, blending,
        vertexShader: /* glsl */`
          uniform float uTime; uniform float uScale; uniform float uSize; uniform float uBurn[${n}];
          attribute float aSeed; attribute float aId; varying float vT; varying float vOn;
          float h(float x){ return fract(sin(x) * 43758.5453); }
          void main(){
            vOn = uBurn[int(aId + 0.5)];
            ${vertExtra}
            vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uScale * uSize * sz / -mv.z, 1.0, 90.0);
          }`,
        fragmentShader: frag,
      });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
      return m;
    };
    // flames: short-lived, rising and shrinking, yellow core -> red
    mk(n * F, F, 0.3, /* glsl */`
      uniform float uNight; varying float vT; varying float vOn;
      void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
        gl_FragColor = vec4(c * (2.2 + uNight * 1.5), smoothstep(0.5, 0.0, d) * (1.0 - vT) * vOn * 0.9); }`,
      /* glsl */`float t = fract(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0); vT = t;
        float id2 = floor(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0) + aSeed * 50.0;
        vec3 p = position + vec3((h(id2) - 0.5) * 0.12, t * 0.22, (h(id2 + 3.0) - 0.5) * 0.12);
        float sz = 1.0 - t * 0.6;`, THREE.AdditiveBlending);
    // smoke: long-lived, drifting up and with the breeze, grey and soft
    mk(n * S, S, 0.5, /* glsl */`
      uniform float uNight; varying float vT; varying float vOn;
      void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(0.62, 0.6, 0.58), vec3(0.2, 0.2, 0.22), uNight);
        gl_FragColor = vec4(c, smoothstep(0.5, 0.1, d) * (1.0 - vT) * smoothstep(0.0, 0.08, vT) * vOn * 0.35); }`,
      /* glsl */`float t = fract(uTime * (0.05 + aSeed * 0.04) + aSeed * 7.0); vT = t;
        vec3 p = position + vec3(t * 0.9 + sin(uTime * 0.3 + aSeed * 20.0) * 0.08 * t, 0.15 + t * 2.2, -t * 0.4 + cos(uTime * 0.27 + aSeed * 9.0) * 0.08 * t);
        float sz = 0.5 + t * 2.5;`, THREE.NormalBlending);
  }

  // ---------------------------------------------------------------- night glow: halos over the pyres, oil lamps along the ghats
  buildGlow() {
    const pos = [], kind = [], seed = [];
    this.pyres.forEach((p, i) => { pos.push(p.x, p.y + 0.12, p.z); kind.push(i); seed.push(Math.random()); });
    const nP = this.pyres.length;
    // lamps along the top of the ghat steps (both banks) and in front of each Shivalaya
    const r = this.reliefPts || [];
    for (const s of this.shiv) for (let k = -1; k <= 1; k++) { pos.push(s.x + k * 0.08, s.y + 0.08, s.z); kind.push(-1); seed.push(Math.random()); }
    for (const p of this.pyres) for (let k = 0; k < 6; k++) { const q = p.clone().add(new THREE.Vector3(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4)); q.y = this.h(q.x, q.z) + 0.04; pos.push(q.x, q.y, q.z); kind.push(-1); seed.push(Math.random()); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uNight: U.uNight, uScale: this.uScale, uBurn: this.uBurn }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; uniform float uBurn[${nP}]; attribute float aKind; attribute float aSeed; varying float vA; varying float vHalo;
        void main(){ vHalo = aKind >= 0.0 ? 1.0 : 0.0; float on = aKind >= 0.0 ? uBurn[int(aKind + 0.5)] : 1.0;
          vA = on * (0.8 + 0.2 * sin(uTime * (vHalo > 0.5 ? 7.0 : 13.0) + aSeed * 30.0));
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (vHalo > 0.5 ? 1.6 : 0.12) / -mv.z, 1.0, 400.0); }`,
      fragmentShader: /* glsl */`uniform float uNight; varying float vA; varying float vHalo;
        void main(){ float d = length(gl_PointCoord - 0.5);
          float a = vHalo > 0.5 ? pow(smoothstep(0.5, 0.0, d), 2.2) * 0.55 : smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * (vHalo > 0.5 ? 1.2 : 2.6), a * vA * (0.15 + 0.85 * uNight)); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.group.add(pts);
  }

  // ---------------------------------------------------------------- evening aarati
  buildAarati(toRiver) {
    // the aarati is held on the east bank, opposite the temple: priests on raised platforms at the water's edge
    // facing the temple across the river, the crowd on the stone steps behind them (and some across on the terrace)
    const A = this.aar || { centre: [352.96, 56.67], along: [0.548, 0.837], east: [0.837, -0.548], priests: 3 };
    const base = B(A.centre[0], A.centre[1], 0);
    const along = new THREE.Vector3(A.along[0], 0, -A.along[1]).normalize();
    const east = new THREE.Vector3(A.east[0], 0, -A.east[1]).normalize();
    const faceT = this.temple.clone().sub(base).setY(0).normalize();
    this.priests = [];
    const robe = new THREE.MeshStandardMaterial({ color: 0xf2e6c8, roughness: 0.9 }), skin = new THREE.MeshStandardMaterial({ color: 0x9a6b48, roughness: 0.8 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a043, metalness: 0.8, roughness: 0.35 });
    const flamePos = [];
    const NP = A.priests || 3;
    const stone = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.9 });
    // the stone aarati ghat: a long platform at the water's edge
    const ghat = new THREE.Mesh(new THREE.BoxGeometry(0.62 * NP + 0.3, 0.06, 0.5), stone);
    ghat.position.copy(base); ghat.position.y = this.h(base.x, base.z) + 0.03; ghat.rotation.y = Math.atan2(along.x, along.z) + Math.PI / 2; this.group.add(ghat);
    for (let i = 0; i < NP; i++) {
      const p = base.clone().addScaledVector(along, (i - (NP - 1) / 2) * 0.62); p.y = this.h(base.x, base.z) + 0.06;
      const g = new THREE.Group(); g.position.copy(p); g.rotation.y = Math.atan2(faceT.x, faceT.z);
      const plat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.34), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.9 })); plat.position.y = 0.045; g.add(plat);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.01, 0.36), cloth); top.position.y = 0.095; g.add(top);
      // tall stand with the 54-wick lamp tree beside each priest
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.2, 6), brass); stand.position.set(0.12, 0.2, -0.08); g.add(stand);
      this.group.add(g);
      // the priest: a full figure of the crowd in the standing offering pose, arms circling the lamp
      p.y += 0.1;
      this.priests.push({ g, pos: p.clone(), yaw: g.rotation.y, lamp: null, ph: i * 0.4 });
    }
    this.priestGrp = this.pedestrians.makeGroup(this.priests.map((pr) => ({ pos: pr.pos, yaw: pr.yaw, gait: -0.3, type: 'priest' })));
    this.priestGrp.commit(); this.priestGrp.setVisible(false);
    this.priests.forEach((pr, i) => {
      const it = this.priestGrp.items[i];
      pr.phase = it.mesh.userData.attrs.aPhase.getX(it.idx);
      const lamp = new THREE.Group();
      for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03 - k * 0.006, 0.025 - k * 0.006, 0.007, 12), brass); t.position.y = 0.012 + k * 0.018; lamp.add(t); }   // five tiers of wicks
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 4), brass); handle.position.y = -0.015; lamp.add(handle);
      lamp.visible = false; this.group.add(lamp); pr.lamp = lamp;
      flamePos.push(lamp);
    });
    // lamp flames as points that follow the lamps (updated each frame)
    const N = NP * 24, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) seed[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.lampFlames = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uScale: this.uScale, uA: this.uAarati }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; varying float vB;
        void main(){ vB = 0.7 + 0.3 * sin(uTime * 17.0 + aSeed * 40.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.2 / -mv.z, 1.0, 40.0); }`,
      fragmentShader: /* glsl */`uniform float uA; varying float vB; void main(){ float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(1.0, 0.7, 0.3) * 3.0 * vB, smoothstep(0.5, 0.0, d) * uA); }`,
    }));
    this.lampFlames.frustumCulled = false; this.group.add(this.lampFlames);
    this.aaratiCentre = base;
    // seated audience: rows on the east-bank steps behind the priests (clear of the Shivalaya shrines), and a
    // smaller crowd watching from the temple terrace across the river
    const crowd = [], faces = [];
    for (let row = 0; row < 7; row++) {
      const off = 0.45 + row * 0.2, span = 1.4 + row * 0.35;
      for (let s = -span; s <= span; s += 0.13) {
        const p = base.clone().addScaledVector(east, off + rnd(-0.04, 0.04)).addScaledVector(along, s + rnd(-0.03, 0.03));
        if (this.shiv.some((q) => q.distanceTo(p) < 0.32) || Math.random() < 0.12) continue;
        p.y = this.h(p.x, p.z); crowd.push(p); faces.push(Math.atan2(-east.x, -east.z));
      }
    }
    const across = this.riverGate.clone();
    for (let k = 0; k < 70; k++) {
      const p = across.clone().addScaledVector(along, rnd(-1.6, 1.6)).addScaledVector(east, rnd(-0.6, 0.15)); p.y = this.h(p.x, p.z);
      crowd.push(p); faces.push(Math.atan2(east.x, east.z));
    }
    // the same Nepali crowd as everywhere else, seated cross-legged
    const MIXA = ['sari', 'sari', 'kurta', 'haku', 'daura', 'newarMan', 'modernWoman', 'modernMan', 'sari', 'kurta'];
    this.audienceGrp = this.pedestrians.makeGroup(crowd.map((p, i) => ({ pos: p.clone().setY(p.y + 0.005), yaw: faces[i] + rnd(-0.3, 0.3), gait: -1, type: MIXA[(Math.random() * MIXA.length) | 0] })));
    this.audienceGrp.commit(); this.audienceGrp.setVisible(false);
    this.audience = { visible: false };
  }

  // ---------------------------------------------------------------- sadhus and pilgrims
  buildPeople(toRiver) {
    const along = new THREE.Vector3(-toRiver.z, 0, toRiver.x);
    // sadhus: saffron robes, sitting along the Shivalaya terrace
    const sad = [];
    for (let i = 0; i < 8; i++) { const s = this.shiv[(i * 2) % this.shiv.length]; const p = s.clone().addScaledVector(toRiver, -0.22).addScaledVector(along, 0.16); p.y = this.h(p.x, p.z); sad.push(p); }
    this.sadhuGrp = this.pedestrians.makeGroup(sad.map((p) => ({ pos: p, yaw: Math.atan2(-toRiver.x, -toRiver.z) + rnd(-0.6, 0.6), gait: -1, type: 'sadhu' })));
    this.sadhuGrp.commit();
    // pilgrims queueing at the west gate (the line shuffles forward)
    const out = this.gate.clone().sub(this.temple).setY(0).normalize();
    this.queueDir = out; this.queueN = 46;
    // the queue runs back from the gate along the approach lane (or straight out if the lane is unknown)
    const lane = (this.approach?.west || []).map(([x, y]) => B(x, y, 0)).reverse();
    this.queuePath = lane.length > 1 ? [this.gate.clone(), ...lane] : [this.gate.clone(), this.gate.clone().addScaledVector(out, 8)];
    this.queueCum = [0]; for (let i = 1; i < this.queuePath.length; i++) this.queueCum.push(this.queueCum[i - 1] + this.queuePath[i].distanceTo(this.queuePath[i - 1]));
    const QM = ['sari', 'sari', 'kurta', 'daura', 'haku', 'newarMan', 'modernWoman', 'modernMan', 'sadhu'];
    this.queueGrp = this.pedestrians.makeGroup(Array.from({ length: this.queueN }, () => ({ pos: this.gate.clone(), yaw: 0, gait: 0.15, type: QM[(Math.random() * QM.length) | 0] })));
    // incense smoke at the four doors of the temple
    const N = 4 * 30, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = Math.floor(i / 30) * Math.PI / 2 + Math.atan2(out.z, out.x);
      const p = this.temple.clone().add(new THREE.Vector3(Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62));
      pos.set([p.x, p.y, p.z], i * 3); seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const sm = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uScale: this.uScale }, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`uniform float uTime; uniform float uScale; attribute float aSeed; varying float vT;
        void main(){ float t = fract(uTime * 0.12 + aSeed * 5.0); vT = t; vec3 p = position + vec3(sin(t * 6.0 + aSeed * 9.0) * 0.03, t * 0.5, cos(t * 5.0 + aSeed * 7.0) * 0.03);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * (0.05 + t * 0.15) / -mv.z, 1.0, 40.0); }`,
      fragmentShader: /* glsl */`varying float vT; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.85), smoothstep(0.5, 0.1, d) * (1.0 - vT) * 0.25); }`,
    }));
    sm.frustumCulled = false; this.group.add(sm);
  }

  // ---------------------------------------------------------------- monkeys and deer
  buildMonkeys() {
    const geo = merge([
      new THREE.SphereGeometry(0.025, 7, 5).scale(1.3, 0.9, 0.9).translate(0, 0.035, 0),
      new THREE.SphereGeometry(0.016, 7, 5).translate(0.03, 0.055, 0),
      new THREE.CylinderGeometry(0.004, 0.003, 0.06, 4).rotateZ(1.0).translate(-0.045, 0.05, 0),
      ...[[0.015, 0.012], [0.015, -0.012], [-0.015, 0.012], [-0.015, -0.012]].map(([x, z]) => new THREE.CylinderGeometry(0.004, 0.004, 0.03, 4).translate(x, 0.015, z)),
    ]);
    const spots = [];
    for (const s of this.shiv) spots.push(s);
    for (const p of this.hillPath) spots.push(p);
    this.monkeyData = [];
    const n = 34;
    this.monkeys = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x7a6650, roughness: 0.95 }), n);
    for (let i = 0; i < n; i++) {
      const home = spots[(Math.random() * spots.length) | 0].clone();
      this.monkeyData.push({ home, pos: home.clone().add(new THREE.Vector3(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4))), goal: home.clone(), wait: Math.random() * 5, yaw: 0, hop: 0 });
    }
    this.monkeys.frustumCulled = false; this.group.add(this.monkeys);
    // spotted deer of Mrigasthali, grazing between the trees
    const dgeo = merge([new THREE.BoxGeometry(0.11, 0.05, 0.04).translate(0, 0.09, 0), new THREE.BoxGeometry(0.03, 0.05, 0.025).rotateZ(-0.5).translate(0.065, 0.125, 0),
      ...[[0.04, 0.012], [0.04, -0.012], [-0.04, 0.012], [-0.04, -0.012]].map(([x, z]) => new THREE.BoxGeometry(0.01, 0.07, 0.01).translate(x, 0.035, z))]);
    const deer = new THREE.InstancedMesh(dgeo, new THREE.MeshStandardMaterial({ color: 0xa0683a, roughness: 0.9 }), 7);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    const top = this.hillPath[this.hillPath.length - 1];
    for (let i = 0; i < 7; i++) {
      const p = top.clone().add(new THREE.Vector3(rnd(-6, -1), 0, rnd(-2, 4))); p.y = this.h(p.x, p.z);
      q.setFromAxisAngle(up, Math.random() * 6); m.compose(p, q, one); deer.setMatrixAt(i, m);
    }
    this.group.add(deer);
  }

  // ---------------------------------------------------------------- puja shops on the approach to the west gate
  buildStalls() {
    // the lanes to the west gate and the north stair are lined with puja stalls in front of the shop-houses:
    // marigold garlands, flowers, incense, rudraksha beads, vermilion, brass lamps
    const stalls = [];
    for (const line of Object.values(this.approach || {})) {
      const pts = line.map(([x, y]) => B(x, y, 0));
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], L = a.distanceTo(b); if (L < 0.05) continue;
        const d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
        for (let s = 0.12; s < L; s += 0.27) {
          for (const side of [-1, 1]) {
            if (Math.random() < 0.18) continue;
            const p = a.clone().addScaledVector(d, s + rnd(-0.03, 0.03)).addScaledVector(n, side * rnd(0.16, 0.2));
            if (p.distanceTo(this.gate) < 0.45) continue;
            stalls.push({ p, ang: side > 0 ? Math.atan2(d.z, -d.x) : Math.atan2(-d.z, d.x) });
          }
        }
      }
    }
    if (!stalls.length) return;
    const n = stalls.length, M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const table = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.1, 0.18).translate(0, 0.05, 0), M(0x6d4c31), n);
    const goods = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.5, 0.85).translate(0, 0.1, 0), M(0xffffff), n);
    const tarp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.01, 0.16).rotateX(-0.25).translate(0, 0.3, -0.05), M(0xffffff), n);   // awning sloping down towards the lane
    const GOODS = ['#ff8c1a', '#ffc21a', '#c8102e', '#6d4c41', '#ff8c1a', '#f5f5f5', '#8d6e63'], TARP = ['#c62828', '#f9a825', '#1565c0', '#ef6c00'];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    stalls.forEach((s, i) => {
      s.p.y = this.h(s.p.x, s.p.z) + 0.02; q.setFromAxisAngle(up, s.ang); m.compose(s.p, q, one);
      table.setMatrixAt(i, m); goods.setMatrixAt(i, m); tarp.setMatrixAt(i, m);
      goods.setColorAt(i, c.set(GOODS[i % GOODS.length])); tarp.setColorAt(i, c.set(TARP[(Math.random() * TARP.length) | 0]));
    });
    for (const im of [table, goods, tarp]) { im.castShadow = true; this.group.add(im); }
    this.stallCount = n;
  }

  // ---------------------------------------------------------------- per frame
  update(dt, t, focus, timeOfDay) {
    const z = this.streamer.zones.find((q) => q.id === 'pashupatinath');
    const loaded = z && z.state === 'loaded' && z.reliefData;
    if (!loaded) { this.group.visible = false; return; }
    if (!this.built) { if (!this.pedestrians.walks.length) return; this.build(z.reliefData); }
    const d = focus.distanceTo(this.temple);
    if (this.stallCount === undefined && (this.stallTry = (this.stallTry || 0) - dt) <= 0) { this.stallTry = 3; this.buildStalls(); }
    this.group.visible = d < 90;
    this.sadhuGrp?.setVisible(this.group.visible);
    if (!this.group.visible) { this.audienceGrp?.setVisible(false); this.queueGrp?.setVisible(false); return; }

    // pyres: each burns for a while, then another is lit
    this.burnT = (this.burnT || 0) - dt;
    if (this.burnT <= 0) { this.burnT = rnd(20, 45); const i = (Math.random() * this.burning.length) | 0; this.burning[i] = this.burning[i] ? 0 : 1; }
    for (let i = 0; i < this.burning.length; i++) this.uBurn.value[i] += (this.burning[i] - this.uBurn.value[i]) * Math.min(1, dt * 0.5);

    // aarati: dusk into early night (time-of-day 0.72 .. 0.86)
    const tod = timeOfDay ?? 0.5;
    const on = tod > 0.72 && tod < 0.86 ? 1 : 0;
    this.aarati += (on - this.aarati) * Math.min(1, dt * 0.6);
    this.uAarati.value = this.aarati;
    this.audience.visible = this.aarati > 0.1;
    this.audienceGrp?.setVisible(this.group.visible && this.audience.visible);
    const fp = this.lampFlames.geometry.attributes.position, wp = new THREE.Vector3();
    this.priestGrp?.setVisible(this.group.visible && this.aarati > 0.05);
    const pt = this.pedestrians.uTime.value;
    this.priests.forEach((pr, i) => {
      // the lamp sits in the priest's hands, which circle with the offering pose
      const hnd = offeringHands(pt, pr.phase);
      pr.lamp.position.set(pr.pos.x + Math.sin(pr.yaw) * hnd.z, pr.pos.y + hnd.y, pr.pos.z + Math.cos(pr.yaw) * hnd.z);
      pr.lamp.visible = this.aarati > 0.05;
      pr.lamp.getWorldPosition(wp);
      for (let k = 0; k < 24; k++) { const r = (k % 8) / 8 * Math.PI * 2, tier = Math.floor(k / 8); fp.setXYZ(i * 24 + k, wp.x + Math.cos(r) * (0.028 - tier * 0.008), wp.y + 0.03 + tier * 0.025, wp.z + Math.sin(r) * (0.028 - tier * 0.008)); }
    });
    fp.needsUpdate = true;
    if (this.audio?.ctx && this.audio.enabled && this.aarati > 0.5 && d < 40) {
      this.beat -= dt;
      if (this.beat <= 0) { this.beat = 0.42; this.step = ((this.step || 0) + 1) % 4; this.audio.dhime?.(this.step === 0 ? 0.5 : 0.25); if (this.step % 2 === 0) this.audio.bell?.(this.audio.ctx.currentTime); }
    }
    // temple bells now and then whenever near
    if (this.audio?.ctx && this.audio.enabled && d < 25) { this.bellT -= dt; if (this.bellT <= 0) { this.bellT = rnd(2, 7); this.audio.bell?.(this.audio.ctx.currentTime); } }

    // pilgrims' queue shuffling towards the gate, along the lane, keeping to its north side
    if (this.queueGrp) {
      const P = this.queuePath, C = this.queueCum, shuffle = (t * 0.04) % 0.12, p = new THREE.Vector3(), d = new THREE.Vector3();
      this.queueGrp.items.forEach((it, i) => {
        const s = Math.min(0.35 + i * 0.12 - shuffle, C[C.length - 1] - 0.01);
        let k = 1; while (k < C.length - 1 && C[k] < s) k++;
        const f = (s - C[k - 1]) / Math.max(1e-4, C[k] - C[k - 1]);
        p.lerpVectors(P[k - 1], P[k], f); d.subVectors(P[k - 1], P[k]).setY(0).normalize();
        p.addScaledVector(new THREE.Vector3(-d.z, 0, d.x), 0.08 + Math.sin(i * 1.7) * 0.02);
        p.y = this.h(p.x, p.z) + 0.01;
        this.queueGrp.set(it, p, Math.atan2(d.x, d.z));
      });
      this.queueGrp.commit();
      this.queueGrp.setVisible(this.group.visible);
    }
    // monkeys scamper between spots, pause, scratch
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
      this.monkeyData.forEach((k, i) => {
        if (k.wait > 0) k.wait -= dt;
        else {
          v.subVectors(k.goal, k.pos).setY(0);
          const L = v.length();
          if (L < 0.03) { k.wait = rnd(1, 8); k.goal = k.home.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6))); }
          else { v.multiplyScalar(1 / L); k.pos.addScaledVector(v, Math.min(L, 0.25 * dt)); k.yaw = Math.atan2(-v.z, v.x); k.hop += dt * 14; }
        }
        k.pos.y = this.h(k.pos.x, k.pos.z) + (k.wait > 0 ? 0 : Math.abs(Math.sin(k.hop)) * 0.02);
        q.setFromAxisAngle(up, k.yaw); m.compose(k.pos, q, one); this.monkeys.setMatrixAt(i, m);
      });
      this.monkeys.instanceMatrix.needsUpdate = true;
    }
  }

  resize() { this.uScale.value = innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 2); }
}
