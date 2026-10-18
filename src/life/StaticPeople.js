import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';

// The crowds that used to be baked into the Blender scenes (plain static figures in Asan, Basantapur,
// Durbar Square, Indra Chowk, Patan and Taumadhi, and the kora rings at Boudha) are now made of the same
// Nepali crowd as the walking people: daura-suruwal, Newari dress, saris, kurtas, monks, porters.
//  - Standing groups chat, turned towards each other, and every so often someone shifts their weight.
//  - At Boudha, pilgrims walk the kora clockwise around the stupa.

const rnd = (a, b) => a + Math.random() * (b - a);
const KORA_MIX = ['monk', 'monk', 'monk', 'sari', 'kurta', 'modernWoman', 'modernMan', 'daura', 'haku'];

export class StaticPeople {
  constructor({ pedestrians, terrain }) { this.P = pedestrians; this.terrain = terrain; this.ready = false; }

  ground(x, z) { return Math.max(this.terrain.heightAt(x, z), 0) + 0.03; }

  init(data) {
    // standing crowds
    const items = [];
    for (const [name, list] of Object.entries(data.stand)) {
      if (name === 'Crowd_Pashupati') continue; // Pashupatinath has its own life layer
      for (const [x, y] of list) {
        const pos = blenderToThree(x, y, 0); pos.x += rnd(-0.03, 0.03); pos.z += rnd(-0.03, 0.03); pos.y = this.ground(pos.x, pos.z);
        items.push({ pos, yaw: Math.random() * Math.PI * 2, gait: 0 });
      }
    }
    // turn each person towards their nearest neighbour, as in a conversation
    for (const it of items) {
      let best = null, bd = 0.35;
      for (const o of items) { if (o === it) continue; const d = o.pos.distanceTo(it.pos); if (d < bd) { bd = d; best = o; } }
      if (best) it.yaw = Math.atan2(best.pos.x - it.pos.x, best.pos.z - it.pos.z) + rnd(-0.3, 0.3);
    }
    this.stand = this.P.makeGroup(items);
    this.stand.commit();
    // kora walkers around Boudha
    const walkers = [];
    for (const ring of data.kora) {
      const c = blenderToThree(ring.c[0], ring.c[1], 0);
      for (let i = 0; i < ring.n; i++) {
        const th = (i / ring.n) * Math.PI * 2 + rnd(-0.05, 0.05), r = ring.r + rnd(-0.07, 0.07);
        walkers.push({ c, r, th, w: rnd(0.055, 0.085) / r, pos: new THREE.Vector3(), type: KORA_MIX[(Math.random() * KORA_MIX.length) | 0], gait: 1 });
      }
    }
    for (const k of walkers) { k.pos.set(k.c.x + Math.cos(k.th) * k.r, 0, k.c.z + Math.sin(k.th) * k.r); k.pos.y = this.ground(k.pos.x, k.pos.z); k.yaw = 0; }
    this.kora = this.P.makeGroup(walkers);
    this.kora.commit();
    this.koraCentre = walkers[0]?.c;
    this.ready = true;
    this.cull(); this.P.masks.onLoad(() => this.cull());
  }

  /** standing figures baked where something now stands (a wall, a house) step out to open ground, or go */
  cull() {
    const M = this.P.masks; let moved = 0;
    for (const it of this.stand.items) {
      if (it.hidden || !M.blocked(it.pos.x, it.pos.z)) continue;
      const q = M.nearestOpen(it.pos.x, it.pos.z, 0.45);
      if (q) { it.pos.set(q[0], 0, q[1]); it.pos.y = this.ground(q[0], q[1]); }
      else { it.hidden = true; it.pos.y = -50; }
      this.stand.set(it, it.pos, it.yaw); moved++;
    }
    if (moved) this.stand.commit();
  }

  update(dt, focus) {
    if (!this.ready) return;
    // standing groups: occasionally someone turns a little
    if (Math.random() < dt * 2) {
      const it = this.stand.items[(Math.random() * this.stand.items.length) | 0];
      it.yaw += rnd(-0.6, 0.6); this.stand.set(it, it.pos, it.yaw); this.stand.commit();
    }
    // kora: clockwise around the stupa (only animated when the visitor is nearby)
    if (this.koraCentre && focus.distanceTo(this.koraCentre) < 160) {
      for (const k of this.kora.items) {
        k.th += k.w * dt;
        k.pos.set(k.c.x + Math.cos(k.th) * k.r, 0, k.c.z + Math.sin(k.th) * k.r); k.pos.y = this.ground(k.pos.x, k.pos.z);
        this.kora.set(k, k.pos, Math.atan2(-Math.sin(k.th), Math.cos(k.th)));
      }
      this.kora.commit();
    }
  }
}
