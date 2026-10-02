import * as THREE from 'three';
import { blenderToThree } from '../core/coords.js';
import { U } from './CityMaterials.js';

// Sodium-orange street lamps generated along OSM streets; glow sprites (bloom does the rest).
// One draw call per zone; fades in with uNight.
export class StreetLights {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain; this.zones = new Map(); this.density = 1;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uNight: U.uNight, uScale: { value: innerHeight * 0.5 } },
      vertexShader: /* glsl */`
        uniform float uScale; attribute float aSeed; varying float vSeed;
        void main(){ vSeed = aSeed; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.9 / -mv.z, 1.0, 34.0); }`,
      fragmentShader: /* glsl */`
        uniform float uNight; varying float vSeed;
        void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.18, 0.0, d); float halo = smoothstep(0.5, 0.0, d) * 0.35;
          vec3 c = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.88, 0.7), step(0.7, vSeed));
          gl_FragColor = vec4(c * (core * 3.0 + halo), (core + halo) * uNight); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
  }

  addZone(id, streets, density = 1) {
    const pos = [], seed = [];
    for (const r of streets.roads.concat(streets.walks.filter((w) => w.w >= 2))) {
      const P = r.pts.map(([x, y]) => blenderToThree(x, y, 0));
      const step = r.w >= 3 ? 3.2 : 4.5;
      let carry = Math.random() * step, side = 1;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = a.distanceTo(b);
        const d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.z, 0, d.x);
        for (let s = carry; s < L; s += step) {
          if (Math.random() > density) continue;
          const p = a.clone().addScaledVector(d, s).addScaledVector(n, side * (0.35 + r.w * 0.12));
          p.y = Math.max(this.terrain.heightAt(p.x, p.z), 0) + 0.5;
          pos.push(p.x, p.y, p.z); seed.push(Math.random()); side = -side;
        }
        carry = (carry - L) % step; if (carry < 0) carry += step;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
    const pts = new THREE.Points(g, this.mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.zones.set(id, pts);
    return pos.length / 3;
  }

  removeZone(id) {
    const p = this.zones.get(id); if (!p) return;
    this.scene.remove(p); p.geometry.dispose(); this.zones.delete(id);
  }

  resize() { this.mat.uniforms.uScale.value = innerHeight * 0.5; }
}
