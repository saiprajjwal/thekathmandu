import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { store } from '../core/Store.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);

// Time-of-day lighting: sky, sun/moon, hemisphere light, fog, stars and the environment map.
// Everything is driven by store.time (0..1); nothing is reloaded when time changes.
export class Environment {
  constructor(renderer, scene, camera, uniforms) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.U = uniforms;
    this.sunDir = new THREE.Vector3();
    this.lastEnvTime = -1; this.lastEnvCloud = -1;
    this.cloud = 0;      // 0 clear .. 1 monsoon overcast (set by Weather)
    this.flash = 0;      // lightning flash 0..1
    this.cStorm = new THREE.Color('#7d848c'); this.cStormNight = new THREE.Color('#0a0d12');

    this.sky = new Sky();
    this.sky.scale.setScalar(20000);
    const su = this.sky.material.uniforms;
    su.turbidity.value = 5.5; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.86;
    scene.add(this.sky);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = false;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    const sc = this.sun.shadow.camera;
    sc.left = -90; sc.right = 90; sc.top = 90; sc.bottom = -90; sc.near = 1; sc.far = 900;
    scene.add(this.sun, this.sun.target);

    this.moon = new THREE.DirectionalLight(0x8fa8ff, 0);
    scene.add(this.moon, this.moon.target);

    this.hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6b5a45, 1.0);
    scene.add(this.hemi);

    scene.fog = new THREE.FogExp2(0xbfc8d0, 0.00035);

    // stars
    const n = 2600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random(), v = Math.random() * 0.92 + 0.08;
      const th = u * Math.PI * 2, ph = Math.acos(1 - v);
      pos.set([Math.sin(ph) * Math.cos(th) * 9000, Math.cos(ph) * 9000, Math.sin(ph) * Math.sin(th) * 9000], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.stars = new THREE.Points(sg, this.starMat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -1;
    scene.add(this.stars);

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envSky = new Sky(); this.envSky.scale.setScalar(1000); this.envScene.add(this.envSky);

    this.cDayFog = C('#c4ccd2'); this.cDuskFog = C('#d9a27a'); this.cNightFog = C('#0b1020');
    this.cSunWarm = C('#ffb070'); this.cSunNoon = C('#fff4e6');
    this.cHemiDay = C('#cfe0ff'); this.cHemiNight = C('#25304d');
    this.cGroundDay = C('#7a6650'); this.cGroundNight = C('#141210');
    this.tmp = new THREE.Color();
  }

  setQuality(p) {
    this.sun.castShadow = p.shadows > 0;
    if (p.shadows > 0) {
      this.sun.shadow.mapSize.set(p.shadows, p.shadows);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    this.useEnv = p.envMap;
    if (!p.envMap) this.scene.environment = null;
    this.lastEnvTime = -1;
  }

  /** returns values other systems use (night factor etc.) */
  update(dt, focus) {
    const t = store.get('time');
    const ang = (t - 0.25) * Math.PI * 2;
    const elev = Math.sin(ang) * THREE.MathUtils.degToRad(64);
    const az = THREE.MathUtils.degToRad(90 + (t - 0.25) * 360);
    this.sunDir.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
    const h = this.sunDir.y;
    const day = smooth(-0.08, 0.2, h);
    const dusk = Math.max(0, 1 - Math.abs(h - 0.02) / 0.22) * smooth(-0.2, -0.02, h);
    const night = 1 - smooth(-0.16, 0.04, h);
    this.U.uNight.value = night;
    this.U.uDay.value = day;

    const su = this.sky.material.uniforms;
    su.sunPosition.value.copy(this.sunDir);
    const cl = this.cloud;
    su.rayleigh.value = (0.6 + 1.2 * day + dusk * 1.5) * (1 - 0.7 * cl);
    su.turbidity.value = 4 + dusk * 6 + cl * 14;
    su.mieCoefficient.value = 0.006 + cl * 0.03;
    this.sky.visible = night < 0.995;

    // sun
    const f = focus || new THREE.Vector3();
    this.sun.intensity = 2.3 * day * (1 - 0.85 * cl);
    this.sun.color.copy(this.cSunNoon).lerp(this.cSunWarm, Math.min(1, dusk * 1.3 + (1 - smooth(0.05, 0.45, h)) * 0.6));
    this.sun.position.copy(f).addScaledVector(this.sunDir, 400);
    this.sun.target.position.copy(f);
    // the shadow map hugs the camera: at street level ~14 units (170 m) across gives ~5 cm texels and crisp
    // contact shadows under eaves, struts and feet; from the air it widens back to the whole district
    const ext = THREE.MathUtils.clamp(this.camera.position.distanceTo(f) * 1.3 + 9, 14, 90);
    const sc = this.sun.shadow.camera;
    if (Math.abs(ext - sc.right) / sc.right > 0.08) {
      sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix();
      this.sun.shadow.normalBias = Math.max(0.012, 5 * ext / (this.sun.shadow.mapSize.x || 2048)); // ~2.5 texels: no acne on grazing paving and steps
    }
    // moon (opposite side, cool)
    this.moon.intensity = 0.35 * night;
    this.moon.position.copy(f).add(new THREE.Vector3(-0.4, 0.8, 0.3).multiplyScalar(400));
    this.moon.target.position.copy(f);

    // sky fill: with the sun low (morning, late afternoon) most of the light in the shade is the bright sky
    // itself, so shadowed paving and steps stay readable instead of going black
    const lowSun = day * (1 - smooth(0.15, 0.55, h));
    this.lowSun = lowSun;
    this.hemi.intensity = (0.2 + 0.5 * day + 0.45 * lowSun) * (1 + 0.25 * cl) + this.flash * 4.0;
    this.hemi.color.copy(this.cHemiNight).lerp(this.cHemiDay, day);
    this.hemi.groundColor.copy(this.cGroundNight).lerp(this.cGroundDay, day);

    this.tmp.copy(this.cNightFog).lerp(this.cDayFog, day).lerp(this.cDuskFog, dusk * 0.75);
    this.tmp.lerp(this.cStormNight.clone().lerp(this.cStorm, day), cl * 0.85);
    if (this.flash > 0) this.tmp.lerp(this.cHemiDay, this.flash * 0.6);
    this.scene.fog.color.copy(this.tmp);
    this.scene.fog.density = 0.0008 + 0.0002 * night + 0.00025 * dusk + 0.0011 * cl; // valley haze: ~15% at 5 km, most of the far rim softened
    this.renderer.toneMappingExposure = 0.5 + 0.25 * night;

    this.starMat.opacity = night * 0.95;
    this.stars.position.copy(this.camera.position);

    if (this.useEnv && (Math.abs(t - this.lastEnvTime) > 0.012 || Math.abs(cl - this.lastEnvCloud) > 0.1)) {
      this.lastEnvTime = t; this.lastEnvCloud = cl;
      const eu = this.envSky.material.uniforms;
      for (const k of ['sunPosition', 'rayleigh', 'turbidity', 'mieCoefficient', 'mieDirectionalG']) {
        if (eu[k].value.copy) eu[k].value.copy(su[k].value); else eu[k].value = su[k].value;
      }
      if (this.envRT) this.envRT.dispose();
      this.envRT = this.pmrem.fromScene(this.envScene, 0, 1, 2000);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = (0.1 + 0.36 * day + 0.7 * (this.lowSun || 0)) * (1 - 0.4 * cl) + 0.15 * cl;
    }
    return { day, dusk, night, cloud: cl, sunDir: this.sunDir };
  }
}
