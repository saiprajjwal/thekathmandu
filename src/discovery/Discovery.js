import * as THREE from 'three';
import { geoToThree } from '../core/coords.js';
import { store } from '../core/Store.js';

const KEY = 'ek.discovered';

// Hidden discovery points. A point is "found" when the camera comes close to it (or the visitor
// clicks its glimmer). Progress is kept in localStorage on this device only.
export class Discovery {
  constructor({ data, terrain, scene, labels, rig }) {
    this.data = data; this.rig = rig;
    this.points = data.points;
    this.total = data.total_planned || this.points.length;
    try { this.found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { this.found = new Set(); }

    const tex = makeGlowTexture();
    this.group = new THREE.Group(); this.group.name = 'discoveries'; scene.add(this.group);
    for (const p of this.points) {
      const pos = geoToThree(p.lat, p.lon);
      pos.y = terrain.heightAt(pos.x, pos.z) + 0.9;
      p.position = pos;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffd38a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.position.copy(pos); s.scale.setScalar(1.6);
      s.userData.point = p;
      this.group.add(s);
      p.sprite = s;
      p.pin = labels.add({
        position: pos.clone().add(new THREE.Vector3(0, 0.9, 0)),
        html: `<span class="pin-spark"></span><span class="pin-text">${this.found.has(p.id) ? p.name : 'Undiscovered'}</span>`,
        className: 'pin-discovery', maxDist: 34,
        onClick: () => this.open(p.id, true),
      });
    }
    this.refresh();
  }

  get count() { return this.found.size; }

  refresh() {
    for (const p of this.points) {
      const f = this.found.has(p.id);
      p.sprite.material.color.set(f ? 0x9fd7ff : 0xffd38a);
      p.pin.el.querySelector('.pin-text').textContent = f ? p.name : 'Undiscovered';
      p.pin.el.classList.toggle('found', f);
    }
    store.emit('discovery:progress', this.count, this.total);
  }

  discover(id) {
    if (this.found.has(id)) return false;
    this.found.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...this.found])); } catch { /* ignore */ }
    this.refresh();
    const p = this.points.find((q) => q.id === id);
    store.emit('discovery:found', p, this.count, this.total);
    return true;
  }

  async open(id, fly) {
    const p = this.points.find((q) => q.id === id);
    if (!p) return;
    if (fly) await this.rig.flyTo(p.position, { distance: 14, elevation: 28 });
    this.discover(id);
    store.set('selected', { type: 'discovery', id });
  }

  reset() { this.found.clear(); try { localStorage.removeItem(KEY); } catch { /* ignore */ } this.refresh(); }

  update(dt, t, cameraPos) {
    for (const p of this.points) {
      const s = p.sprite;
      s.material.opacity = 0.55 + 0.35 * Math.sin(t * 2.4 + p.position.x);
      s.position.y = p.position.y + Math.sin(t * 1.3 + p.position.z) * 0.12;
      if (!this.found.has(p.id) && store.get('phase') === 'explore' && cameraPos.distanceTo(p.position) < 9) this.discover(p.id);
    }
  }
}

function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,240,200,0.8)'); r.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
