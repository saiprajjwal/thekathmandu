import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import { U } from './CityMaterials.js';

// Valley-wide road network (OpenStreetMap) drawn as flat ribbons on the terrain, so the places between the
// detailed zones are connected by real streets: ring road, arterials, lanes. Hidden inside streamed zones
// (they carry their own detailed roads) using the same rects as the city layer.

const WIDTH = [0.9, 0.7, 0.5, 0.3];
const COLOR = [0x3b3b3e, 0x434346, 0x4c4a48, 0x6e665e];

export class RoadLOD {
  constructor(scene, terrain, hide, hideCount) {
    Object.assign(this, { scene, terrain, hide, hideCount });
    this.group = new THREE.Group(); this.group.name = 'road-lod'; scene.add(this.group);
    this.maxClass = 3;
  }

  async load(base = 'assets/valley/road-lod') {
    try {
      const meta = await fetch(assetUrl(base + '.json'), { cache: 'no-cache' }).then((r) => r.json());
      const buf = await fetch(assetUrl(base + '.bin') + '?v=' + meta.values).then((r) => r.arrayBuffer());
      if (buf.byteLength !== meta.values * 2) throw new Error('road-lod truncated');
      this.meta = meta; this.data = new Int16Array(buf);
      this.build();
    } catch (e) { console.warn('road layer skipped', e); }
    return this;
  }

  setQuality(p) { const m = p.label === 'Mobile' ? 2 : 3; if (m !== this.maxClass) { this.maxClass = m; if (this.data) this.build(); } }

  material(c) {
    const m = new THREE.MeshStandardMaterial({ color: COLOR[c], roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 - c, polygonOffsetUnits: -2 - c });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHide = this.hide; sh.uniforms.uHideCount = this.hideCount; sh.uniforms.uWet = U.uWet;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW; uniform vec4 uHide[12]; uniform int uHideCount; uniform float uWet;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          for (int i = 0; i < 12; i++) { if (i >= uHideCount) break; vec4 r = uHide[i];
            if (vRW.x > r.x && vRW.x < r.z && vRW.z > r.y && vRW.z < r.w) discard; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.15, uWet); diffuseColor.rgb *= 1.0 - 0.3 * uWet;');
    };
    return m;
  }

  build() {
    for (const c of [...this.group.children]) { this.group.remove(c); c.geometry.dispose(); c.material.dispose(); }
    const D = this.data, S = this.meta.scale;
    const pos = [[], [], [], []];
    const h = (x, z) => this.terrain.heightAt(x, z) + 0.015;
    for (let i = 0; i < D.length;) {
      const c = D[i], n = D[i + 1]; i += 2;
      const pts = [];
      for (let k = 0; k < n; k++, i += 2) pts.push([D[i] / S, D[i + 1] / S]);
      if (c > this.maxClass) continue;
      const w = WIDTH[c] / 2, P = pos[c];
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
        const L = Math.hypot(bx - ax, bz - az); if (L < 1e-4) continue;
        const nx = -(bz - az) / L * w, nz = (bx - ax) / L * w;
        const steps = Math.max(1, Math.ceil(L / 2));   // follow the terrain on long segments
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps, t1 = (s + 1) / steps;
          const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
          // extend each piece slightly so consecutive pieces overlap at the joints
          const ex = (bx - ax) / L * w * 0.6, ez = (bz - az) / L * w * 0.6;
          const sx = s === 0 ? x0 - ex : x0, sz = s === 0 ? z0 - ez : z0, tx = s === steps - 1 ? x1 + ex : x1, tz = s === steps - 1 ? z1 + ez : z1;
          const y0 = h(x0, z0), y1 = h(x1, z1);
          P.push(sx + nx, y0, sz + nz, tx + nx, y1, tz + nz, sx - nx, y0, sz - nz,
            sx - nx, y0, sz - nz, tx + nx, y1, tz + nz, tx - nx, y1, tz - nz);   // counter-clockwise from above
        }
      }
    }
    pos.forEach((P, c) => {
      if (!P.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.material(c));
      m.receiveShadow = true; m.renderOrder = -1;
      this.group.add(m);
    });
  }
}
