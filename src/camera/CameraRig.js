import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const D2R = Math.PI / 180;

// Orbit / pan / zoom (mouse + touch via OrbitControls), WASD/QE flying, cinematic fly-to arcs,
// and a terrain-aware clamp so the camera never dips under the ground.
export class CameraRig {
  constructor(camera, dom, terrain) {
    this.camera = camera; this.terrain = terrain;
    const c = this.controls = new OrbitControls(camera, dom);
    c.enableDamping = true; c.dampingFactor = 0.07;
    c.screenSpacePanning = false;
    c.minDistance = 3; c.maxDistance = 2600;
    c.maxPolarAngle = 86 * D2R;
    c.zoomSpeed = 1.1; c.rotateSpeed = 0.55; c.panSpeed = 0.9;
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    c.enabled = false;
    this.keys = new Set();
    this.flight = null;
    this.autoOrbit = 0;
    this.tmp = new THREE.Vector3(); this.fwd = new THREE.Vector3(); this.right = new THREE.Vector3();
    addEventListener('keydown', (e) => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) this.keys.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    c.addEventListener('start', () => { this.cancelFlight(); this.onUserInput?.(); });
  }

  get target() { return this.controls.target; }

  setEnabled(v) { this.controls.enabled = v; }

  /** position the camera around a target using distance/elevation/azimuth (degrees; azimuth 0 = north) */
  poseFor(target, distance, elevation = 35, azimuth = 200) {
    const el = elevation * D2R, az = azimuth * D2R;
    return new THREE.Vector3(
      target.x + Math.sin(az) * Math.cos(el) * distance,
      target.y + Math.sin(el) * distance,
      target.z - Math.cos(az) * Math.cos(el) * distance,
    );
  }

  /** cinematic arc: long flights climb so the valley reads as a map mid-flight */
  flyTo(target, { distance = 40, elevation = 32, azimuth = null, duration = null } = {}) {
    this.cancelFlight();
    const fromPos = this.camera.position.clone(), fromTgt = this.controls.target.clone();
    if (azimuth === null) {
      const v = fromPos.clone().sub(fromTgt);
      azimuth = Math.atan2(v.x, -v.z) / D2R;
    }
    const toTgt = target.clone();
    const toPos = this.poseFor(toTgt, distance, elevation, azimuth);
    const span = fromTgt.distanceTo(toTgt);
    const dur = duration ?? THREE.MathUtils.clamp(2.2 + span / 260, 2.4, 7.5);
    const lift = Math.min(span * 0.35, 650);
    return new Promise((resolve) => {
      this.flight = { t: 0, dur, fromPos, toPos, fromTgt, toTgt, lift, resolve };
    });
  }

  cancelFlight() {
    if (this.flight) { const r = this.flight.resolve; this.flight = null; r(false); }
  }

  update(dt) {
    const c = this.controls;
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.dur);
      const k = ease(f.t);
      c.target.lerpVectors(f.fromTgt, f.toTgt, k);
      this.camera.position.lerpVectors(f.fromPos, f.toPos, k);
      this.camera.position.y += Math.sin(Math.PI * k) * f.lift;
      if (f.t >= 1) { const r = f.resolve; this.flight = null; r(true); }
    } else if (c.enabled) {
      // keyboard flight (camera-relative, horizontal)
      const k = this.keys;
      const d = this.camera.position.distanceTo(c.target);
      const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? 2.6 : 1) * Math.max(8, d * 0.9) * dt;
      this.camera.getWorldDirection(this.fwd); this.fwd.y = 0; this.fwd.normalize();
      this.right.crossVectors(this.fwd, this.camera.up).normalize();
      this.tmp.set(0, 0, 0);
      if (k.has('KeyW') || k.has('ArrowUp')) this.tmp.add(this.fwd);
      if (k.has('KeyS') || k.has('ArrowDown')) this.tmp.sub(this.fwd);
      if (k.has('KeyD') || k.has('ArrowRight')) this.tmp.add(this.right);
      if (k.has('KeyA') || k.has('ArrowLeft')) this.tmp.sub(this.right);
      if (k.has('KeyE')) this.tmp.y += 0.7;
      if (k.has('KeyQ')) this.tmp.y -= 0.7;
      let mag = 1;
      const j = this.joy;
      if (j && (j.x || j.y || j.up)) {   // touch joystick: analog, camera-relative
        this.tmp.addScaledVector(this.fwd, j.y).addScaledVector(this.right, j.x); this.tmp.y += j.up * 0.7;
        mag = Math.min(1, Math.hypot(j.x, j.y, j.up * 0.7)); mag *= mag;
      }
      if (this.tmp.lengthSq() > 0) {
        this.tmp.normalize().multiplyScalar(speed * mag);
        c.target.add(this.tmp); this.camera.position.add(this.tmp);
      }
      if (this.autoOrbit) {
        const v = this.camera.position.clone().sub(c.target);
        v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.autoOrbit * dt);
        this.camera.position.copy(c.target).add(v);
      }
      c.update();
    }
    // keep target on the ground and camera above it
    if (this.terrain) {
      const gt = this.terrain.heightAt(c.target.x, c.target.z);
      if (!this.flight) c.target.y += (gt - c.target.y) * Math.min(1, dt * 3);
      const gc = this.terrain.heightAt(this.camera.position.x, this.camera.position.z) + 1.2;
      if (this.camera.position.y < gc) this.camera.position.y = gc;
    }
    this.camera.lookAt(c.target);
  }

  /** altitude of the camera above the terrain */
  altitude() {
    return this.camera.position.y - (this.terrain ? this.terrain.heightAt(this.camera.position.x, this.camera.position.z) : 0);
  }
}
