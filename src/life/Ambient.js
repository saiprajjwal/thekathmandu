import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';

// Pigeons of Basantapur, an aircraft on approach to Tribhuvan International Airport, and drifting clouds.

export class Pigeons {
  constructor(scene, terrain, center = [27.70415, 85.30625]) {
    const c = geoToThree(...center); c.y = terrain.heightAt(c.x, c.z);
    this.center = c; this.scene = scene; this.n = 0;
    const g = new THREE.BufferGeometry();
    // body + two wings (wings flap via per-instance scale on Y)
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0.05, -0.012, 0, -0.04, 0.012, 0, -0.04,
      0, 0, 0.01, -0.07, 0.0, -0.01, 0, 0, -0.025,
      0, 0, 0.01, 0, 0, -0.025, 0.07, 0.0, -0.01,
    ], 3));
    g.computeVertexNormals();
    this.geo = g;
    this.mat = new THREE.MeshStandardMaterial({ color: 0x8a8d96, roughness: 0.8, side: THREE.DoubleSide });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.state = 0; // 0 sitting -> 1 flying
    this.clock = 0;
  }

  setQuality(p) {
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); }
    this.n = p.pigeons;
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, this.n);
    this.mesh.frustumCulled = false;
    this.birds = Array.from({ length: this.n }, () => ({
      r: 2 + Math.random() * 5, a: Math.random() * Math.PI * 2, h: 1.5 + Math.random() * 3.5, sp: 0.5 + Math.random() * 0.5,
      gx: THREE.MathUtils.randFloatSpread(9), gz: THREE.MathUtils.randFloatSpread(7), ph: Math.random() * 6,
    }));
    this.scene.add(this.mesh);
  }

  update(dt, t, activity = 1) {
    if (!this.mesh) return;
    this.clock += dt;
    const cycle = (this.clock % 40) / 40; // fly for 60% of the cycle, rest on the square for 40%
    const target = activity > 0.3 && cycle < 0.6 ? 1 : 0;
    this.state += (target - this.state) * Math.min(1, dt * 0.6);
    const f = this.state, c = this.center;
    for (let i = 0; i < this.n; i++) {
      const b = this.birds[i];
      b.a += b.sp * dt * f;
      const fx = c.x + Math.cos(b.a) * b.r, fz = c.z + Math.sin(b.a) * b.r, fy = c.y + b.h + Math.sin(t + b.ph) * 0.3;
      const gx = c.x + b.gx, gz = c.z + b.gz, gy = c.y + 0.03;
      this.p.set(gx + (fx - gx) * f, gy + (fy - gy) * f, gz + (fz - gz) * f);
      const flap = f > 0.2 ? 0.3 + Math.abs(Math.sin(t * 18 + b.ph)) : 0.15;
      this.e.set(0, f > 0.2 ? -b.a : b.ph, 0);
      this.q.setFromEuler(this.e);
      this.s.set(1, 1 + flap * 3, 1);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Aircraft {
  // TIA runway 02/20: centred on the OSM aerodrome position, 3,350 m long on a 022° heading (approximate).
  constructor(scene, terrain) {
    this.scene = scene;
    const a = geoToThree(27.6799, 85.3518), b = geoToThree(27.7079, 85.3646);
    a.y = terrain.heightAt(a.x, a.z) + 0.05; b.y = terrain.heightAt(b.x, b.z) + 0.05;
    this.a = a; this.b = b;
    const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
    this.dir = dir;
    // runway strip
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(4.2, len), new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.95 }));
    rw.rotation.x = -Math.PI / 2; rw.rotation.z = -Math.atan2(dir.x, -dir.z);
    rw.position.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.02, 0));
    rw.receiveShadow = true;
    scene.add(rw);
    this.plane = buildPlane();
    scene.add(this.plane);
    this.t = Math.random();
    this.headRot = Math.atan2(dir.x, dir.z);
  }

  update(dt) {
    // 0..0.55 approach from the south, 0.55..0.7 rollout, 0.7..1 departure to the north
    this.t = (this.t + dt / 120) % 1;
    const t = this.t, p = this.plane.position, a = this.a, d = this.dir, L = this.a.distanceTo(this.b);
    if (t < 0.55) {
      const k = t / 0.55; const dist = (1 - k) * 900;
      p.copy(a).addScaledVector(d, -dist); p.y = a.y + 0.5 + dist * Math.tan(THREE.MathUtils.degToRad(3.2));
      this.plane.rotation.set(0, this.headRot, 0);
    } else if (t < 0.7) {
      const k = (t - 0.55) / 0.15; const s = L * (1 - (1 - k) * (1 - k)) * 0.75;
      p.copy(a).addScaledVector(d, s); p.y = a.y + 0.5;
    } else {
      const k = (t - 0.7) / 0.3; const s = L * 0.75 + k * 1100;
      p.copy(a).addScaledVector(d, s); p.y = a.y + 0.5 + Math.max(0, s - L * 0.75) * Math.tan(THREE.MathUtils.degToRad(7));
      this.plane.rotation.set(0, this.headRot, 0); this.plane.rotateX(-THREE.MathUtils.degToRad(Math.min(8, k * 80)));
    }
  }
}

function buildPlane() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.4, metalness: 0.2 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xb3202a, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 2.6, 4, 10), white); body.rotation.x = Math.PI / 2; g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 0.5), white); wing.position.set(0, -0.05, 0.1); g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.3), white); tail.position.set(0, 0.05, -1.3); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.4), accent); fin.position.set(0, 0.32, -1.35); g.add(fin);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8), white); e.rotation.x = Math.PI / 2; e.position.set(0.7 * s, -0.15, 0.25); g.add(e); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Clouds {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const px = 30 + Math.random() * 68, py = 44 + Math.random() * 40, r = 18 + Math.random() * 26;
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
  }
  setQuality(p) {
    this.group.clear();
    for (let i = 0; i < p.clouds; i++) {
      const m = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, opacity: 0.8, color: 0xffffff, fog: false });
      const s = new THREE.Sprite(m);
      s.position.set(THREE.MathUtils.randFloatSpread(3000), 260 + Math.random() * 160, THREE.MathUtils.randFloatSpread(3000));
      s.scale.set(220 + Math.random() * 200, 80 + Math.random() * 60, 1);
      this.group.add(s);
    }
  }
  update(dt, day, cover = 0.2) {
    for (const s of this.group.children) {
      s.position.x += dt * 2.2; if (s.position.x > 1400) s.position.x = -1400;
      s.material.opacity = cover * (0.4 + 0.6 * day) + 0.05;
      s.material.color.setScalar(0.25 + 0.75 * day);
    }
  }
}
