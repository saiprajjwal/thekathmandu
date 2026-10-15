import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import { patchBuilding } from './CityMaterials.js';

// Valley-wide low-poly city: one instanced box per OSM building footprint (see pipeline/build_city_lod.py).
// Drawn everywhere except inside zones that are currently streamed in full detail, so the valley reads
// as a built-up city from the air and detailed zones have no hard edge.
const FACADES = ['#dbcca8', '#cc8c6b', '#b8bdb3', '#9eb3c2', '#e0bd80', '#854d38'];

export class CityLOD {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.group = new THREE.Group(); this.group.name = 'city-lod'; scene.add(this.group);
    this.hide = { value: Array.from({ length: 12 }, () => new THREE.Vector4()) };
    this.hideCount = { value: 0 };
    this.fraction = 1;
  }

  async load(base = 'assets/valley/city-lod') {
    const meta = await fetch(assetUrl(base + '.json'), { cache: 'no-cache' }).then((r) => r.json());
    // new data -> new URL; a dropped connection can deliver a truncated file, so check the size and retry
    const want = meta.count * meta.stride * 2;
    let buf = null;
    for (let tries = 0; tries < 3 && !buf; tries++) {
      try {
        const b = await fetch(assetUrl(base + '.bin') + '?v=' + meta.count + (tries ? '&r=' + tries : '')).then((r) => r.arrayBuffer());
        if (b.byteLength === want) buf = b; else console.warn('city-lod truncated', b.byteLength, want);
      } catch (e) { console.warn('city-lod fetch', e); }
    }
    if (!buf) { buf = new ArrayBuffer(0); meta.count = 0; meta.chunks = []; }   // carry on without the city layer
    this.meta = meta; this.data = new Int16Array(buf);
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    geo.deleteAttribute('uv');
    // drop the bottom face (never visible): BoxGeometry face order is +x,-x,+y,-y,+z,-z
    const ix = Array.from(geo.index.array); ix.splice(18, 6); geo.setIndex(ix); geo.clearGroups();
    this.geo = geo;
    this.mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
    patchBuilding(this.mat, { lod: true, hide: this.hide, hideCount: this.hideCount });
    this.build();
    return this;
  }

  setQuality(p) {
    const f = p.cityLod ?? 1;
    if (f !== this.fraction) { this.fraction = f; if (this.data) this.build(); }
  }

  build() {
    for (const m of this.group.children) m.dispose();
    this.group.clear();
    const { stride, scale, chunks } = this.meta;
    const D = this.data, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const col = new THREE.Color(), pal = FACADES.map((c) => new THREE.Color(c));
    let total = 0;
    for (const ch of chunks) {
      const idx = [];
      for (let i = 0; i < ch.count; i++) if (this.fraction >= 1 || ((i * 2654435761) >>> 0) / 4294967296 < this.fraction) idx.push(ch.offset + i);
      if (!idx.length) continue;
      const g = this.geo.clone();
      const aBase = new Float32Array(idx.length), aRoof = new Float32Array(idx.length);
      const im = new THREE.InstancedMesh(g, this.mat, idx.length);
      idx.forEach((k, j) => {
        const o = k * stride;
        const x = D[o] / scale.pos, z = D[o + 1] / scale.pos;
        const w = D[o + 2] / scale.size, d = D[o + 3] / scale.size, a = D[o + 4] / scale.angle, h = D[o + 5] / scale.size, c = D[o + 6];
        const y = this.terrain.heightAt(x, z) - 0.03;
        p.set(x, y, z); q.setFromAxisAngle(up, a); s.set(w, h, d);
        im.setMatrixAt(j, m.compose(p, q, s));
        im.setColorAt(j, col.copy(pal[c & 15] || pal[0]));
        aBase[j] = y; aRoof[j] = (c >> 4) & 1;
      });
      g.setAttribute('aBase', new THREE.InstancedBufferAttribute(aBase, 1));
      g.setAttribute('aRoof', new THREE.InstancedBufferAttribute(aRoof, 1));
      im.castShadow = false; im.receiveShadow = true;
      im.computeBoundingSphere();
      this.group.add(im);
      total += idx.length;
    }
    this.count = total;
  }

  /** rects in three space {minX,maxX,minZ,maxZ} of zones streamed in detail */
  setHidden(rects) {
    const n = Math.min(rects.length, 12);
    for (let i = 0; i < n; i++) { const r = rects[i]; this.hide.value[i].set(r.minX, r.minZ, r.maxX, r.maxZ); }
    this.hideCount.value = n;
  }
}
