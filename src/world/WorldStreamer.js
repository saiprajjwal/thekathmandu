import * as THREE from 'three';
import { loadGLB } from '../core/assets.js';
import { blenderRectToThree } from '../core/coords.js';
import { prepareZoneMaterials } from './CityMaterials.js';
import { store } from '../core/Store.js';

// Streams geographic zones in and out around the camera focus.
// Prediction: the focus point is extrapolated ~2.5 s along its current velocity, so zones ahead of a
// camera flight start loading before the camera arrives.
export class WorldStreamer {
  constructor(scene, manifest) {
    this.scene = scene;
    this.zones = manifest.zones.map((z) => ({ ...z, rect: blenderRectToThree(z.bbox_blender), state: 'idle', root: null }));
    this.group = new THREE.Group(); this.group.name = 'zones'; scene.add(this.group);
    this.loadRadius = 320; this.unloadRadius = 460;
    this.prev = null; this.vel = new THREE.Vector3(); this.pred = new THREE.Vector3();
    this.timer = 0;
  }

  setQuality(p) { this.loadRadius = p.loadRadius; this.unloadRadius = p.unloadRadius; this.boostMax = p.altitudeBoost ?? 400; }

  dist(rect, p) {
    const dx = Math.max(rect.minX - p.x, 0, p.x - rect.maxX);
    const dz = Math.max(rect.minZ - p.z, 0, p.z - rect.maxZ);
    return Math.hypot(dx, dz);
  }

  zoneAt(p) { return this.zones.find((z) => this.dist(z.rect, p) === 0) || null; }

  /** focus: camera target; height: camera altitude above ground (higher camera = wider radius) */
  update(dt, focus, height) {
    if (this.prev) this.vel.lerp(focus.clone().sub(this.prev).divideScalar(Math.max(dt, 1e-3)), 0.1);
    this.prev = focus.clone();
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.5;
    this.pred.copy(focus).addScaledVector(this.vel, 2.5);
    const boost = Math.min(height * 0.6, this.boostMax ?? 400);
    for (const z of this.zones) {
      if (!z.url) continue;
      const d = Math.min(this.dist(z.rect, focus), this.dist(z.rect, this.pred));
      if (z.state === 'idle' && d < this.loadRadius + boost) this.load(z);
      else if (z.state === 'loaded' && d > this.unloadRadius + boost) this.unload(z);
    }
  }

  async load(z) {
    z.state = 'loading';
    store.emit('zone:loading', z);
    try {
      const gltf = await loadGLB(z.url);
      if (z.state !== 'loading') return;
      z.root = gltf.scene;
      z.root.name = 'zone:' + z.id;
      prepareZoneMaterials(z.root);
      this.group.add(z.root);
      z.state = 'loaded';
      store.emit('zone:loaded', z);
    } catch (e) {
      console.warn('zone load failed', z.id, e);
      z.state = 'idle';
    }
  }

  unload(z) {
    if (!z.root) { z.state = 'idle'; return; }
    this.group.remove(z.root);
    z.root.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        for (const m of [].concat(o.material)) m.dispose();
      }
    });
    z.root = null; z.state = 'idle';
    store.emit('zone:unloaded', z);
  }

  /** load a zone immediately (used for the first-visit zone so the intro has something to show) */
  async ensure(id) {
    const z = this.zones.find((q) => q.id === id);
    if (z && z.url && z.state === 'idle') await this.load(z);
    return z;
  }

  loadedRects() { return this.zones.filter((z) => z.state === 'loaded').map((z) => z.rect); }

  loadedMeshes(category) {
    const out = [];
    for (const z of this.zones) if (z.root) z.root.traverse((o) => { if (o.isMesh && (!category || o.userData.category === category)) out.push(o); });
    return out;
  }
}
