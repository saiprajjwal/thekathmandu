import * as THREE from 'three';
import { U } from '../world/CityMaterials.js';

// Monsoon weather layer: overcast sky, rain streaks around the camera (GPU-animated, no per-frame
// CPU work), wet glossy streets with puddles, mist banks on the valley rim and occasional distant
// lightning. Everything eases in and out through one `level` value, so it combines with any time of day.
export class Weather {
  constructor(scene, camera, env, audio) {
    this.scene = scene; this.camera = camera; this.env = env; this.audio = audio;
    this.level = 0; this.target = 0; this.count = 6000;
    this.nextFlash = 6; this.flashT = 0;
    this.rainU = { uTime: U.uTime, uCenter: { value: new THREE.Vector3() }, uLevel: { value: 0 }, uBox: { value: new THREE.Vector3(30, 20, 30) }, uNight: U.uNight };
    this.buildMist();
  }

  setQuality(p) { this.count = p.rain ?? 6000; this.buildRain(); }

  enable(params = {}) { this.target = params.rain ?? 1; }
  disable() { this.target = 0; }

  buildRain() {
    if (this.rain) { this.scene.remove(this.rain); this.rain.geometry.dispose(); }
    const n = this.count, pos = new Float32Array(n * 2 * 3), seed = new Float32Array(n * 2), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random(), s = Math.random();
      pos.set([x, y, z, x, y, z], i * 6);
      seed[i * 2] = seed[i * 2 + 1] = s;
      end[i * 2] = 0; end[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: this.rainU, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        uniform float uTime; uniform vec3 uCenter; uniform vec3 uBox; uniform float uLevel;
        attribute float aSeed; attribute float aEnd; varying float vA;
        void main(){
          float speed = 9.0 + aSeed * 4.0;
          vec3 B2 = uBox * 2.0;
          vec3 base = position * B2;                       // world-anchored drop position in a repeating cell
          base.y -= uTime * speed;
          vec3 rel = mod(base - uCenter + uBox, B2) - uBox; // wrap around the camera so rain never runs out
          vec3 wp = uCenter + rel;
          wp.x += aEnd * 0.08; wp.y += aEnd * (0.32 + aSeed * 0.2);   // streak with a slight wind slant
          vA = step(aSeed, uLevel) * (0.25 + 0.35 * aEnd);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float uNight; varying float vA;
        void main(){ vec3 c = mix(vec3(0.78, 0.82, 0.88), vec3(0.35, 0.4, 0.5), uNight); gl_FragColor = vec4(c, vA); }`,
    });
    this.rain = new THREE.LineSegments(g, m);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
  }

  buildMist() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const px = 20 + Math.random() * 216, py = 50 + Math.random() * 40, r = 20 + Math.random() * 40;
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 256, 128);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.mist = new THREE.Group();
    // ring of mist banks along the hills around the valley floor
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + Math.random() * 0.2, r = 900 + Math.random() * 450;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xdfe4ea }));
      s.position.set(60 + Math.cos(a) * r, 35 + Math.random() * 45, 150 + Math.sin(a) * r);
      s.scale.set(520 + Math.random() * 300, 110 + Math.random() * 60, 1);
      this.mist.add(s);
    }
    this.scene.add(this.mist);
  }

  update(dt, focus, altitude, night) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.35);
    if (Math.abs(this.level - this.target) < 0.002) this.level = this.target;
    const L = this.level;
    this.env.cloud = Math.min(1, L * 1.1);
    U.uWet.value = THREE.MathUtils.smoothstep(L, 0.15, 0.85);

    // rain volume follows the camera; it thins out above the clouds' base
    const show = L > 0.01 && altitude < 420;
    this.rain.visible = show;
    if (show) {
      this.rainU.uCenter.value.copy(this.camera.position);
      const b = THREE.MathUtils.clamp(altitude * 0.7, 18, 70);
      this.rainU.uBox.value.set(b, b * 0.7, b);
      this.rainU.uLevel.value = L * (1 - THREE.MathUtils.smoothstep(altitude, 160, 420));
    }
    for (const s of this.mist.children) {
      s.material.opacity = L * 0.75;
      s.material.color.setScalar(0.25 + 0.65 * (1 - night));
      s.position.x += dt * 1.5; if (s.position.x > 1600) s.position.x -= 3000;
    }

    // occasional distant lightning, then thunder a few seconds later
    this.env.flash = Math.max(0, this.env.flash - dt * 6);
    if (L > 0.6) {
      this.nextFlash -= dt;
      if (this.nextFlash <= 0) {
        this.env.flash = 0.6 + Math.random() * 0.4;
        this.flashT = 0.12 + Math.random() * 0.15;  // a second, smaller pulse
        this.audio?.thunder?.(1.5 + Math.random() * 4);
        this.nextFlash = 9 + Math.random() * 22;
      }
      if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.env.flash = Math.max(this.env.flash, 0.4); }
    }
    this.audio?.setRain?.(L);
  }
}
