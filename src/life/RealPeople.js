import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadGLB } from '../core/assets.js';

// Realism pass: the people nearest the camera are drawn as rigged, skinned characters (MakeHuman / MPFB CC0
// bodies, skins, hair and clothes, built by pipeline_scripts/build_people.py) walking with a keyed gait, instead of
// the instanced crowd figures. The crowd keeps deciding where everyone goes; this layer only takes over the
// drawing of the closest few and hands them back when they walk out of range.

const STRIDE_SPEED = 0.098;      // units/s the walk clip covers at timeScale 1 (~1.2 m/s)
const FEMALE = /Woman|kurta|sari|haku/i;
export const NEAR2 = 0.32 * 0.32; // people closer than this (horizontally) to the camera are not drawn

export class RealPeople {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group(); this.group.name = 'real-people'; scene.add(this.group);
    this.variants = [];          // { root, walk, idle, female }
    this.pool = [];              // free slots
    this.max = 28; this.radius = 9; // units (~110 m)
    this.enabled = true;
    this.loading = null;         // loaded the first time someone is close enough to need it
  }

  setQuality(p) {
    this.max = p.realPeople ?? (p.shadows >= 4096 ? 32 : p.shadows > 0 ? 20 : 0);
    this.enabled = this.max > 0;
  }

  async load() {
    const gltf = await loadGLB('assets/people/people.glb');
    const clips = new Map(gltf.animations.map((a) => [a.name, a]));
    for (const root of [...gltf.scene.children]) {
      if (!root.getObjectByProperty('type', 'SkinnedMesh') && !root.isSkinnedMesh) continue;
      const id = root.name;
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        for (const m of [].concat(o.material)) prepMaterial(m);
      });
      this.variants.push({ id, root, walk: clips.get(id + '_walk'), idle: clips.get(id + '_idle'), female: id.startsWith('f_') });
    }
    if (!this.variants.length) throw new Error('no characters in people.glb');
  }

  slotFor(per) {
    let s = this.pool.find((q) => q.v.female === per.female);
    if (s) { this.pool.splice(this.pool.indexOf(s), 1); }
    else {
      const vs = this.variants.filter((v) => v.female === per.female);
      const v = (vs.length ? vs : this.variants)[(per.vi ??= (Math.random() * 1e6) | 0) % (vs.length || this.variants.length)];
      const obj = cloneSkinned(v.root);
      const mixer = new THREE.AnimationMixer(obj);
      const walk = v.walk ? mixer.clipAction(v.walk) : null, idle = v.idle ? mixer.clipAction(v.idle) : null;
      walk?.play(); idle?.play();
      s = { v, obj, mixer, walk, idle };
    }
    s.walk?.setEffectiveWeight(1); s.idle?.setEffectiveWeight(0);
    if (s.walk) s.walk.time = Math.random() * s.walk.getClip().duration;
    s.obj.visible = true;
    this.group.add(s.obj);
    return s;
  }

  release(per) {
    const s = per.real; per.real = null;
    if (!s) return;
    this.group.remove(s.obj);
    this.pool.push(s);
  }

  /** pick who is drawn for real this frame: the nearest people within range, keeping current ones while they stay */
  assign(people, active, cam) {
    if (!this.enabled) {
      for (const per of people) { if (per.real) this.release(per); per.d2 = per.show ? (per.show.x - cam.x) ** 2 + (per.show.z - cam.z) ** 2 : 1e9; }
      return;
    }
    const r2 = this.radius * this.radius, keep2 = r2 * 1.3;
    const cand = [];
    let used = 0;
    for (let i = 0; i < people.length; i++) {
      const per = people[i], p = per.show;
      if (!p || i >= active) { if (per.real) this.release(per); continue; }
      const d2 = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2;
      per.d2 = d2;
      if (d2 < NEAR2) { if (per.real) this.release(per); continue; }   // nobody walks through the lens
      if (per.real) { if (d2 > keep2) this.release(per); else used++; }
      else if (d2 < r2) cand.push(per);
    }
    if (!this.variants.length) {
      if (cand.length && !this.loading) this.loading = this.load().catch((e) => { console.warn('real people', e); this.enabled = false; });
      return;
    }
    cand.sort((a, b) => a.d2 - b.d2);
    for (const per of cand) {
      if (used >= this.max) break;
      per.female ??= FEMALE.test(per.type || '');
      per.real = this.slotFor(per); used++;
    }
  }

  /** standing groups and kora walkers (Pedestrians.makeGroup): the nearest few within range are drawn for real.
   *  Seated or otherwise posed figures (gait < 0) stay with the crowd shader. Returns the items whose drawing changed. */
  assignStatic(groups, cam) {
    const changed = [], cand = [];
    const r2 = (this.radius * 0.8) ** 2, keep2 = r2 * 1.3, cap = this.enabled ? Math.ceil(this.max * 0.5) : 0;
    let used = 0, any = false;
    for (const g of groups) for (const it of g.items) {
      const ok = g.visible && !it.hidden && (it.gait ?? 0) >= 0;
      const d2 = ok ? (it.at.x - cam.x) ** 2 + (it.at.z - cam.z) ** 2 : 1e9;
      it.d2 = d2;
      if (it.real) {
        if (!ok || d2 > keep2 || d2 < NEAR2 || used >= cap) { this.release(it); changed.push(it); }
        else used++;
      } else if (ok && d2 < r2 && d2 >= NEAR2) { cand.push(it); any = true; }
    }
    if (!this.variants.length) {
      if (any && this.enabled && !this.loading) this.loading = this.load().catch((e) => { console.warn('real people', e); this.enabled = false; });
      return changed;
    }
    cand.sort((a, b) => a.d2 - b.d2);
    for (const it of cand) {
      if (used >= cap) break;
      it.female ??= FEMALE.test(it.type || '');
      it.real = this.slotFor(it); used++; changed.push(it);
    }
    return changed;
  }

  /** place and animate one person (called by the crowd for everyone it hands over) */
  pose(per, pos, yaw, gait, speed, dt) {
    const s = per.real;
    s.obj.position.copy(pos);   // the crowd's ground height already sits on the paving of squares and streets
    s.obj.rotation.set(0, yaw, 0);
    s.obj.scale.setScalar(1 / 12);   // characters are built in metres; the world is 12 m to the unit
    if (s.walk && s.idle) {
      s.walk.setEffectiveWeight(gait); s.idle.setEffectiveWeight(1 - gait);
      s.walk.timeScale = Math.max(0.6, speed / STRIDE_SPEED);
    }
    s.mixer.update(dt);
  }
}

function prepMaterial(m) {
  const n = (m.name || '').toLowerCase();
  m.envMapIntensity = 0.8;
  // MakeHuman's materials all export as alpha BLEND: draw them opaque (cut-out where there is real alpha),
  // otherwise skin sorts over clothes
  m.transparent = false; m.depthWrite = true; m.alphaTest = 0.5; m.side = THREE.FrontSide;
  if (/hair|braid|ponytail|bob|short0|long0|bun/.test(n)) {
    m.color?.setRGB(0.22, 0.19, 0.17);      // Kathmandu: dark hair
    m.alphaTest = 0.4; m.side = THREE.DoubleSide;
    m.roughness = 0.55;
  } else if (/brow|lash/.test(n)) {
    m.color?.setRGB(0.15, 0.13, 0.12); m.alphaTest = 0.3;
  } else if (/skin|generic|body|proxy/.test(n)) {
    m.color?.setRGB(0.86, 0.72, 0.62);      // warmer, browner skin under the valley sun
    m.roughness = 0.62; m.metalness = 0; m.alphaTest = 0;
  } else {
    m.roughness = Math.max(m.roughness ?? 0.8, 0.7); m.metalness = 0;
  }
}
