import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { store } from '../core/Store.js';

// Landmark registry: positions from structured data, pins in the label layer, fly-to + info card.
export class Landmarks {
  constructor({ data, terrain, labels, rig, streamer }) {
    this.list = data.landmarks;
    this.rig = rig; this.streamer = streamer;
    for (const l of this.list) {
      const p = geoToThree(l.lat, l.lon);
      p.y = terrain.heightAt(p.x, p.z);
      l.position = p;
      l.pin = labels.add({
        position: p.clone().add(new THREE.Vector3(0, 6, 0)),
        html: `<span class="pin-dot"></span><span class="pin-text">${l.name}</span>`,
        className: 'pin-landmark',
        minDist: 18,
        range: (cam) => 160 + Math.max(0, cam.position.y - p.y) * 7,
        onClick: () => this.select(l.id),
      });
    }
  }

  get(id) { return this.list.find((l) => l.id === id); }

  async select(id, { fly = true } = {}) {
    const l = this.get(id);
    if (!l) return;
    store.set('selected', { type: 'landmark', id });
    if (fly) {
      const c = l.camera || {};
      await this.rig.flyTo(l.position, { distance: c.distance ?? 40, elevation: c.elevation ?? 32, azimuth: c.azimuth ?? null });
    }
  }

  /** is this landmark's zone streamed in detail yet? */
  isApprox(l) {
    const z = this.streamer.zones.find((q) => q.id === l.zone);
    return !!(z && z.model === 'landmark');
  }

  isDetailed(l) {
    const z = this.streamer.zones.find((q) => q.id === l.zone);
    return !!(z && z.url);
  }
}
