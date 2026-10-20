import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';

// The Himalaya on the northern horizon, built from real elevation data (pipeline/build_himalaya.py):
// Ganesh Himal, Langtang Lirung, the Jugal range with Dorje Lakpa, Gauri Shankar and the Rolwaling, and the
// green hills between them and the valley. Heights are true (1 unit = 12 m) and the earth's curvature with
// normal refraction is applied, so from the valley floor the peaks stand as low on the horizon as they really do.
// The mesh skips what the valley terrain already covers. Snow, rock and forest come from height and slope; the
// air thickens the colour toward the haze of the valley with distance (less so for the high summits).

const LON0 = 85.30617, LAT0 = 27.70426, BASE_M = 1310, R_EFF = 7.32e6;

export class Himalaya {
  constructor(scene) {
    this.scene = scene;
    this.uHaze = { value: new THREE.Color(0xc4ccd2) };
    this.uK = { value: 0.00007 };
    this.sky = new THREE.Color(0x9fb6d4);
    this.ready = this.load().catch((e) => console.warn('himalaya', e));
  }

  async load() {
    const [meta, buf] = await Promise.all([
      fetch(assetUrl('assets/valley/himalaya.json')).then((r) => r.json()),
      fetch(assetUrl('assets/valley/himalaya.bin')).then((r) => r.arrayBuffer()),
    ]);
    const { lon0, lat0, d, nx, ny, hole } = meta;
    const E = new Int16Array(buf);
    const pos = new Float32Array(nx * ny * 3), elev = new Float32Array(nx * ny);
    const kx = 98560 / 12 / Math.cos(LAT0 * Math.PI / 180);
    for (let j = 0; j < ny; j++) {
      const lat = lat0 + j * d, cl = Math.cos(lat * Math.PI / 180);
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i, lon = lon0 + i * d;
        const x = (lon - LON0) * kx * cl, yb = (lat - LAT0) * 110900 / 12 + 1.9;
        const dm = Math.hypot(x, yb) * 12, drop = dm * dm / (2 * R_EFF);
        const h = E[k];
        pos[k * 3] = x; pos[k * 3 + 1] = (h - BASE_M - drop) / 12; pos[k * 3 + 2] = -yb;
        elev[k] = h;
      }
    }
    const inHole = (i, j) => { const lon = lon0 + i * d, lat = lat0 + j * d; return lon > hole[0] && lon < hole[2] && lat > hole[1] && lat < hole[3]; };
    const idx = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (inHole(i, j) && inHole(i + 1, j) && inHole(i, j + 1) && inHole(i + 1, j + 1)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1;
      idx.push(a, b, c, b, e, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aElev', new THREE.BufferAttribute(elev, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();

    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uHaze = this.uHaze; sh.uniforms.uK = this.uK;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aElev; varying float vElev; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvElev = aElev; vWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec3 uHaze; uniform float uK; varying float vElev; varying vec3 vWP; varying vec3 vWN;
float hh2(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh2(i), hh2(i + vec2(1, 0)), f.x), mix(hh2(i + vec2(0, 1)), hh2(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
  float up = clamp(vWN.y, 0.0, 1.0);
  float n = (vn2(vWP.xz / 14.0) * 0.65 + vn2(vWP.xz / 4.0) * 0.35) * 320.0 - 160.0;   // a ragged snow line
  float snow = smoothstep(4600.0, 5200.0, vElev + n) * smoothstep(0.12, 0.42, up);
  snow = max(snow, smoothstep(5500.0, 6300.0, vElev) * 0.9);        // the high faces hold snow and ice even when steep
  float meadow = smoothstep(3300.0, 4100.0, vElev + n * 0.6);
  vec3 forest = vec3(0.10, 0.16, 0.09), alpine = vec3(0.30, 0.27, 0.19), rock = vec3(0.27, 0.26, 0.26), ice = vec3(1.0, 1.0, 1.0);
  vec3 base = mix(forest, alpine, meadow);
  base = mix(base, rock, smoothstep(4200.0, 4900.0, vElev) * (1.0 - snow));
  base = mix(base, ice, snow);
  vec4 diffuseColor = vec4( base, opacity );`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float dist = length(vWP - cameraPosition);
  float thin = exp(-max(vWP.y, 0.0) / 300.0);                        // thin air over the summits
  float haze = 1.0 - exp(-dist * uK * (0.25 + 0.75 * thin));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, clamp(haze, 0.0, 0.92));`);
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.name = 'himalaya';
    this.mesh.frustumCulled = false;
    this.mesh.userData.noAO = true;
    this.mesh.renderOrder = -1;
    this.scene.add(this.mesh);
  }

  /** follow the valley haze; thicker in rain and at night the haze takes the night sky colour */
  update(fogColor, wet = 0) {
    if (!this.mesh) return;
    // the far air leans to the sky's blue on a clear day, to the valley's own haze colour at dawn, dusk and night
    const l = fogColor.r * 0.3 + fogColor.g * 0.6 + fogColor.b * 0.1;
    this.uHaze.value.copy(fogColor).lerp(this.sky, 0.45 * THREE.MathUtils.smoothstep(l, 0.45, 0.75) * (1 - wet));
    this.uK.value = 0.00007 * (1 + 6 * wet);
  }
}
