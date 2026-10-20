import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { blenderToThree } from '../core/coords.js';

// FILM MODE: cinematic shots of every place, rendered frame by frame and saved as MP4 (H.264), for reels
// (9:16, 1080x1920) and YouTube (16:9, 1920x1080).
//
//   ?film=studio                         the shot list: pick places, shots, formats; render
//   ?film=boudhanath                     every shot of a place, both formats, one MP4 per shot
//   ?film=boudhanath:eyes&aspect=9:16    one shot
//   &reel=1                              all the place's shots joined into one film (dip to black between)
//   &preview=1                           play the shot in real time without recording
//   &fps=30|60  &ss=1.5 (supersampling)  &titles=0 (no place title / end card)
//
// Shots (data/film.json) are camera paths in Blender coordinates: keys of cam [x, y, h] and look [x, y, h]
// (h above the ground there), lens in mm (35 mm equivalent on the short side of the frame), focus on the look
// point with a depth of field (blur), the time of day, an experience, and the life the shot waits for.
// Rendering is deterministic: the whole world (people, pigeons, lamps, fires, festivals) steps exactly
// 1/fps per frame, so a slow computer gives the same smooth film as a fast one.

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.045 }, uVignette: { value: 0.32 }, uFade: { value: 0 }, uWarm: { value: 0.04 }, uExposure: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVignette, uFade, uWarm, uExposure; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 37.0) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      // gentle filmic grade: lifted blacks, warm highlights, a touch of contrast
      vec3 col = c.rgb * uExposure;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, col * vec3(1.0 + uWarm, 1.0 + uWarm * 0.35, 1.0 - uWarm), smoothstep(0.35, 0.9, l));
      col = mix(col, col * vec3(0.96, 1.0, 1.05), 1.0 - smoothstep(0.0, 0.35, l));
      col = (col - 0.5) * 1.06 + 0.5; col = max(col, 0.012);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      col *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q) * 1.15);
      col += (h(vUv * uRes) - 0.5) * uGrain;
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, c.a);
    }`,
};

// Depth of field from the frame's own depth buffer (the scene is not drawn again with a plain depth material,
// which would put the instanced houses and the crowds in the wrong place). Thin-lens circle of confusion,
// golden-angle gather (after Dennis Gustafsson's single-pass bokeh), background kept from bleeding over a
// sharp subject.
const DofShader = {
  uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.05 }, uFar: { value: 4000 }, uFocus: { value: 5 }, uBlur: { value: 8 }, uMax: { value: 16 }, uPx: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    #include <packing>
    uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uFocus, uBlur, uMax; uniform vec2 uPx; varying vec2 vUv;
    float zAt(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
    float coc(float z){ return clamp(uBlur * abs(1.0 - uFocus / z), 0.0, uMax); }
    void main(){
      float zc = zAt(vUv), cc = coc(zc);
      vec3 col = texture2D(tColor, vUv).rgb; float tot = 1.0;
      float r = 1.0;
      for (int i = 0; i < 160; i++) {
        if (r >= uMax) break;
        float a = float(i) * 2.39996323;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * uPx * r;
        vec3 sc = texture2D(tColor, uv).rgb; float zs = zAt(uv), cs = coc(zs);
        if (zs > zc) cs = clamp(cs, 0.0, cc * 2.0);
        float m = smoothstep(r - 0.5, r + 0.5, cs);
        col += mix(col / tot, sc, m); tot += 1.0;
        r += 1.0 / r;
      }
      gl_FragColor = vec4(col / tot, 1.0);
    }`,
};

class DofPass extends Pass {
  constructor() {
    super();
    this.mat = new THREE.ShaderMaterial({ ...DofShader, uniforms: THREE.UniformsUtils.clone(DofShader.uniforms), depthTest: false, depthWrite: false });
    this.uniforms = this.mat.uniforms; this.quad = new FullScreenQuad(this.mat); this.depth = null;
    // the blur goes to a target of its own: the composer target written next may hold the very depth texture
    // being read (a feedback loop), so the result is copied over afterwards
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const cm = new THREE.ShaderMaterial({ ...CopyShader, uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms), depthTest: false, depthWrite: false });
    cm.uniforms.tDiffuse.value = this.rt.texture; this.copy = new FullScreenQuad(cm);
  }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tColor.value = readBuffer.texture; this.uniforms.tDepth.value = this.depth;
    this.uniforms.uPx.value.set(1 / readBuffer.width, 1 / readBuffer.height);
    renderer.setRenderTarget(this.rt); this.quad.render(renderer);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.copy.render(renderer);
  }
}
// remembers which target the scene was drawn into this frame (its depth is the frame's depth)
class DepthGrab extends Pass {
  constructor(dof) { super(); this.dof = dof; this.needsSwap = false; }
  render(renderer, writeBuffer, readBuffer) { this.dof.depth = readBuffer.depthTexture; }
}

export class Film {
  constructor(app) {
    this.app = app;                       // { renderer, composer, scene, camera, rig, terrain, streamer, store, frame, film, experiences, cityLod, ... }
    this.qp = new URLSearchParams(location.search);
    this.active = this.qp.has('film');
    if (!this.active) return;
    const { composer, scene, camera } = app;
    // the cinema passes: depth of field after the AO (before bloom, so highlights bloom into soft discs) and a
    // film grade after the output pass. The composer's targets get depth textures for the depth of field.
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType);
    this.dof = new DofPass(); this.dof.enabled = false;
    composer.insertPass(new DepthGrab(this.dof), 1);
    const bi = composer.passes.indexOf(app.bloom);
    composer.insertPass(this.dof, bi < 0 ? composer.passes.length - 1 : bi);
    this.grade = new ShaderPass(GradeShader);
    composer.addPass(this.grade);
    document.body.classList.add('film');
    const st = document.createElement('style');
    st.textContent = `body.film > *:not(#scene):not(.film-ui) { display: none !important; }
      body.film { background: #050505; } body.film #scene { position: fixed; inset: 0; margin: auto; }
      .film-ui { position: fixed; z-index: 50; left: 12px; bottom: 12px; font: 13px/1.5 system-ui, sans-serif; color: #eee; background: rgba(0,0,0,.72); padding: 10px 14px; border-radius: 10px; max-width: min(560px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; }
      .film-ui h3 { margin: 0 0 6px; font-size: 15px; } .film-ui label { display: inline-block; margin: 2px 10px 2px 0; } .film-ui button { margin: 6px 6px 0 0; padding: 6px 12px; border-radius: 7px; border: 0; background: #d9a441; color: #111; font-weight: 600; cursor: pointer; }
      .film-ui .place { margin: 8px 0 2px; font-weight: 600; } .film-ui .muted { opacity: .7; font-size: 12px; }`;
    document.head.appendChild(st);
    this.ui = document.createElement('div'); this.ui.className = 'film-ui'; document.body.appendChild(this.ui);
    this.fps = +(this.qp.get('fps') || 30);
    this.ss = +(this.qp.get('ss') || 1.5);
    this.titles = this.qp.get('titles') !== '0';
    this.slow = +(this.qp.get('slow') || 1);   // longer, slower shots (room to talk over them)
    addEventListener('keydown', (e) => { if (e.key === 'h') this.ui.hidden = !this.ui.hidden; });
    if (this.qp.has('clean')) this.ui.hidden = true;
    window.__film = this; window.__THREE = THREE;
  }

  // ---------------------------------------------------------------- setup
  async start() {
    if (!this.active) return;
    this.data = await fetch('data/film.json', { cache: 'no-cache' }).then((r) => r.json());
    const f = this.qp.get('film');
    if (f === 'studio' || !f) return this.studio();
    const aspects = (this.qp.get('aspect') || 'both') === 'both' ? ['9:16', '16:9'] : [this.qp.get('aspect')];
    const [place, shot] = f.split(':');
    if (place === 'movie') {   // ?film=movie:kathmandu – a film of many places (data/film.json "films")
      const F = (this.data.films || {})[shot];
      if (!F) { this.say(`No film "${shot}" in film.json`); return; }
      await this.renderJobs(aspects.map((a) => ({ film: shot, clips: this.clipsOf(F), aspect: a })));
      return;
    }
    const P = this.data.places[place];
    if (!P) { this.say(`No place "${place}" in film.json`); return; }
    const shots = shot ? P.shots.filter((s) => s.id === shot) : P.shots;
    if (this.qp.has('preview')) return this.preview(place, shots[0], aspects[0]);
    const jobs = [];
    if (this.qp.get('reel') === '1') for (const a of aspects) jobs.push({ place, clips: shots.map((s) => ({ place, shot: s })), aspect: a, reel: true });
    else for (const a of aspects) for (const s of shots) jobs.push({ place, clips: [{ place, shot: s }], aspect: a });
    await this.renderJobs(jobs);
  }

  /** a film's clips: [place, shot, seconds?] -> {place, shot} (a shorter cut keeps the middle of the move) */
  clipsOf(F) {
    return F.clips.map(([p, id, dur]) => {
      const base = this.data.places[p]?.shots.find((x) => x.id === id);
      if (!base) throw new Error(`film clip ${p}:${id} not found`);
      const shot = { ...base, _cam: null, _look: null };
      if (dur && dur < base.dur) { const k = (1 - dur / base.dur) / 2; shot.dur = dur; shot.cut = [k, 1 - k]; }
      return { place: p, shot };
    });
  }

  say(html) { this.ui.innerHTML = html; }

  studio() {
    const P = this.data.places;
    let html = `<h3>Film studio</h3><div class="muted">Pick shots and formats, then Render. Each film downloads as an MP4. Keep this tab in front while it renders.</div>
      <label><input type="checkbox" id="fa916" checked> Reels 9:16 (1080×1920)</label><label><input type="checkbox" id="fa169" checked> YouTube 16:9 (1920×1080)</label><br>
      <label><input type="checkbox" id="freel"> join each place's shots into one film</label><label><input type="checkbox" id="ftitles" ${this.titles ? 'checked' : ''}> titles</label>
      <label>fps <select id="ffps"><option>30</option><option>60</option></select></label>
      <label>length <select id="fslow"><option value="1">normal</option><option value="1.5">long ×1.5</option><option value="2">extra long ×2</option></select></label>`;
    for (const [id, p] of Object.entries(P)) {
      html += `<div class="place"><label><input type="checkbox" class="fplace" data-p="${id}"> ${p.name}</label></div>`;
      for (const s of p.shots) html += `<label class="muted"><input type="checkbox" class="fshot" data-p="${id}" data-s="${s.id}"> ${s.title || s.id} (${s.dur}s)</label>`;
    }
    const films = Object.entries(this.data.films || {});
    if (films.length) {
      html += `<div class="place">Films (many places in one)</div>`;
      for (const [id, F] of films) html += `<label><input type="checkbox" class="ffilm" data-f="${id}"> ${F.name} (${F.clips.reduce((a, c) => a + (c[2] || this.data.places[c[0]].shots.find((x) => x.id === c[1]).dur), 0)}s)</label>`;
    }
    html += `<br><button id="fgo">Render selected</button><button id="fall">Select all</button><div id="fstat" class="muted"></div>`;
    this.say(html);
    const q = (s) => this.ui.querySelector(s), qa = (s) => [...this.ui.querySelectorAll(s)];
    qa('.fplace').forEach((c) => c.onchange = () => qa(`.fshot[data-p="${c.dataset.p}"]`).forEach((x) => { x.checked = c.checked; }));
    q('#fall').onclick = () => qa('.fplace,.fshot,.ffilm').forEach((x) => { x.checked = true; });
    q('#fgo').onclick = async () => {
      this.fps = +q('#ffps').value; this.titles = q('#ftitles').checked; this.slow = +q('#fslow').value;
      const aspects = [q('#fa916').checked && '9:16', q('#fa169').checked && '16:9'].filter(Boolean);
      const sel = qa('.fshot:checked').map((x) => [x.dataset.p, x.dataset.s]);
      const jobs = [];
      const byPlace = new Map(); for (const [p, s] of sel) { if (!byPlace.has(p)) byPlace.set(p, []); byPlace.get(p).push(P[p].shots.find((x) => x.id === s)); }
      for (const a of aspects) for (const [p, shots] of byPlace) {
        if (q('#freel').checked) jobs.push({ place: p, clips: shots.map((s) => ({ place: p, shot: s })), aspect: a, reel: true });
        else for (const s of shots) jobs.push({ place: p, clips: [{ place: p, shot: s }], aspect: a });
      }
      for (const a of aspects) for (const x of qa('.ffilm:checked')) jobs.push({ film: x.dataset.f, clips: this.clipsOf(this.data.films[x.dataset.f]), aspect: a });
      await this.renderJobs(jobs);
    };
  }

  size(aspect) {
    const [w, h] = aspect === '9:16' ? [1080, 1920] : [1920, 1080];
    return { w, h };
  }

  /** set the canvas to the film size (supersampled), shown fitted in the window */
  frameCanvas(aspect) {
    const { renderer, composer, camera } = this.app;
    const { w, h } = this.size(aspect);
    const W = Math.round(w * this.ss), H = Math.round(h * this.ss);
    renderer.setPixelRatio(1); composer.setPixelRatio(1);
    renderer.setSize(W, H, false); composer.setSize(W, H);
    const k = Math.min(innerWidth / w, innerHeight / h);
    Object.assign(renderer.domElement.style, { width: `${w * k}px`, height: `${h * k}px` });
    camera.aspect = w / h; camera.near = 0.05; camera.far = 20000; camera.updateProjectionMatrix();
    this.grade.uniforms.uRes.value.set(W, H);
    this.out = Object.assign(this.out || document.createElement('canvas'), { width: w, height: h });
    this.ctx = this.out.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingQuality = 'high';
    this.w = w; this.h = h; this.aspect = aspect;
  }

  // ---------------------------------------------------------------- the camera of a shot at time t (0..1)
  // a point: [x, y, h] in Blender coordinates, or {r, a, h} round the place's centre (a in degrees, 0 = east,
  // 90 = north); h is the height above the ground there
  P(p, c) {
    const xy = Array.isArray(p) ? p : [c[0] + Math.cos(THREE.MathUtils.degToRad(p.a || 0)) * (p.r || 0), c[1] + Math.sin(THREE.MathUtils.degToRad(p.a || 0)) * (p.r || 0), p.h];
    const v = blenderToThree(xy[0], xy[1], 0);
    if (!Array.isArray(p) && p.z !== undefined) { v.y = p.z; return v; }   // {z}: an absolute height (hilltops, roofs)
    v.y = this.groundAt(v.x, v.z) + (xy[2] ?? p.h ?? 0); return v;
  }

  /** a camera point that ended up inside a platform, plinth or step (an upward-facing top surface just above
   *  it) is lifted onto that top */
  free(v) {
    this._ray ||= new THREE.Raycaster();
    for (let k = 0; k < 3; k++) {
      this._ray.set(new THREE.Vector3(v.x, v.y + 0.6, v.z), new THREE.Vector3(0, -1, 0)); this._ray.far = 0.6;
      const hit = this._ray.intersectObject(this.app.streamer.group, true).find((h) => h.object.visible && h.object.isMesh && h.face && !h.object.material?.transparent);
      if (!hit) return v;
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (n.y < 0.7) return v;
      v.y = hit.point.y + 0.12;
    }
    return v;
  }

  /** the walkable surface at x, z: the streamed zone's paving, plinths and steps where there are any, else the
   *  terrain (a point meant for open ground that lands on a roof shows up at once in the frame) */
  groundAt(x, z) {
    const tg = this.app.terrain.heightAt(x, z);
    this._ray ||= new THREE.Raycaster();
    this._ray.set(new THREE.Vector3(x, tg + 60, z), new THREE.Vector3(0, -1, 0)); this._ray.far = 64;
    const hit = this._ray.intersectObject(this.app.streamer.group, true).find((h) => h.object.visible && h.object.isMesh && !h.object.isInstancedMesh && !h.object.isSkinnedMesh && !h.object.material?.transparent);
    return hit && hit.point.y - tg < 0.45 ? Math.max(tg, hit.point.y) : tg;   // paving, steps, low plinths; never roofs
  }

  evalShot(shot, t) {
    const k = shot.linear ? t : ease(t);
    if (!shot._cam) {
      const c = shot.c || this.place.c;
      if (shot.orbit) {   // round a centre: {r:[r0,r1], h:[h0,h1], a:[deg0,deg1], look:{r,h,da} | [x,y,h]}
        const o = shot.orbit, N = 32, oc = o.c || c, L = o.look || { r: 0, h: 0 };
        const pts = Array.from({ length: N + 1 }, (_, i) => {
          const s = i / N, a = lerp(o.a[0], o.a[1], s);
          const cam = this.free(this.P(o.z ? { r: lerp(o.r[0], o.r[1], s), a, z: lerp(o.z[0], o.z[1], s) } : { r: lerp(o.r[0], o.r[1], s), a, h: lerp(o.h[0], o.h[1], s) }, oc));
          const lh = Array.isArray(L.h) ? lerp(L.h[0], L.h[1], s) : L.h;
          const look = Array.isArray(L) ? this.P(L, oc) : this.P(L.z !== undefined ? { r: L.r || 0, a: a + (L.da || 0), z: L.z } : { r: L.r || 0, a: a + (L.da || 0), h: lh }, oc);
          return [cam, look];
        });
        shot._cam = pts.map((q) => q[0]); shot._look = pts.map((q) => q[1]);
      } else {
        shot._cam = shot.keys.map((q) => this.free(this.P(q.cam, c)));
        shot._look = shot.keys.map((q) => this.P(q.look, c));
      }
    }
    const cam = shot._cam.length > 1 ? new THREE.CatmullRomCurve3(shot._cam, false, 'centripetal').getPoint(k) : shot._cam[0].clone();
    const look = shot._look.length > 1 ? new THREE.CatmullRomCurve3(shot._look, false, 'centripetal').getPoint(k) : shot._look[0].clone();
    const lens = Array.isArray(shot.lens) ? lerp(shot.lens[0], shot.lens[1], k) : (shot.lens || 35);
    return { cam, look, lens };
  }

  applyCamera(shot, t) {
    const { camera, rig } = this.app;
    const { cam, look, lens } = this.evalShot(shot, t);
    if (shot.timeTo !== undefined) { const tv = lerp(shot.time ?? 0.42, shot.timeTo, t); this.app.store.set('time', tv); this.app.store.set('timeTarget', tv); }
    // the floor: never below the ground
    const g = this.app.terrain.heightAt(cam.x, cam.z) + 0.04; if (cam.y < g) cam.y = g;
    camera.position.copy(cam); camera.up.set(0, 1, 0); camera.lookAt(look);
    if (shot.roll) camera.rotateZ(THREE.MathUtils.degToRad(lerp(shot.roll[0], shot.roll[1], ease(t))));
    // 35 mm equivalent on the short side of the frame (24 mm)
    const short = Math.min(this.w, this.h), long = Math.max(this.w, this.h);
    const fovShort = 2 * Math.atan(12 / lens);
    camera.fov = THREE.MathUtils.radToDeg(this.h <= this.w ? fovShort : 2 * Math.atan(Math.tan(fovShort / 2) * long / short));
    camera.updateProjectionMatrix();
    rig.controls.target.copy(look);
    this.grade.uniforms.uExposure.value = shot.exposure ?? 1;
    // focus on the look point (or a set distance); blur grows the closer the subject
    const fd = shot.focus ?? cam.distanceTo(look);
    const blur = shot.blur ?? 0.5;
    // blur: the size of the background blur as a share of the frame height (0.5 ~ a 50 mm lens at f/2)
    const near = shot.near ?? 0.05;
    if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
    const u = this.dof.uniforms, H = this.h * this.ss;
    u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = fd;
    u.uBlur.value = blur * 0.012 * H; u.uMax.value = Math.min(28 * this.ss, Math.max(2, blur * 0.02 * H));
    this.dof.enabled = blur > 0.01;
  }

  setScene(shot) {
    const { store, experiences } = this.app;
    const time = shot.time ?? 0.42;
    store.set('time', time); store.set('timeTarget', time);
    const want = shot.exp || null;
    if (experiences.active.festival !== want) {
      experiences.deactivate('festival');
      if (want) experiences.activate(want);
      store.set('time', time); store.set('timeTarget', time);   // a festival sets its own time; the shot wins
    }
    if (shot.weather !== undefined || experiences.active.weather) {
      if (experiences.active.weather !== (shot.weather || null)) { experiences.deactivate('weather'); if (shot.weather) experiences.activate(shot.weather); }
    }
  }

  /** wait until the place has streamed in (zones, house layer near the camera, the site's life) */
  async ready(shot) {
    const { streamer, frame, rig } = this.app;
    this.applyCamera(shot, 0);
    const t0 = performance.now();
    for (;;) {
      frame(1 / this.fps);
      const loading = streamer.zones.some((z) => z.state === 'loading');
      const want = streamer.zones.filter((z) => z.url && streamer.dist(z.rect, rig.controls.target) < 40);
      if (!loading && want.every((z) => z.state === 'loaded') && performance.now() - t0 > 1500) break;
      if (performance.now() - t0 > 90000) break;
      await sleep(30);
    }
    shot._cam = null; shot._look = null;   // the paths again, now on the zone's real ground
    // let the life settle: people find their places, pigeons land, lamps and fires catch
    const settle = Math.round((shot.settle ?? 6) * this.fps);
    for (let i = 0; i < settle; i++) { this.applyCamera(shot, 0); frame(1 / this.fps); if (i % 10 === 0) await sleep(0); }
  }

  // ---------------------------------------------------------------- preview (real time)
  async preview(place, shot, aspect) {
    this.place = this.data.places[place];
    this.frameCanvas(aspect); this.setScene(shot);
    this.app.film.driving = true;
    await this.ready(shot);
    this.say(`<b>${this.data.places[place].name}</b> · ${shot.title || shot.id} · ${aspect} <span class="muted">(preview)</span>`);
    const T = shot.dur; let t = 0, last = performance.now();
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      t = this.peek != null ? this.peek * T : this.qp.has('still') ? +this.qp.get('still') * T : (t + dt) % T;
      this.applyCamera(shot, t / T); this.app.frame(dt);
      requestAnimationFrame(tick);
    };
    tick();
  }

  // ---------------------------------------------------------------- record
  async encoderFor(w, h) {
    const cands = ['avc1.640034', 'avc1.640033', 'avc1.640032', 'avc1.64002A', 'avc1.4D0034', 'avc1.42E034'];
    for (const codec of cands) {
      const cfg = { codec, width: w, height: h, bitrate: 14e6 * (this.fps / 30), framerate: this.fps, latencyMode: 'quality', avc: { format: 'avc' } };
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s.supported) return cfg; } catch (_) {}
    }
    throw new Error('this browser cannot encode H.264 video (use Chrome or Edge)');
  }

  // titles: the opening card (the place, or the film), a small place caption when a film moves to a new place,
  // and the end card
  drawTitles(job, place, i, frames, first, last, newPlace) {
    if (!this.titles) return;
    const c = this.ctx, w = this.w, h = this.h, P = job.film ? this.data.films[job.film] : this.data.places[place];
    const vertical = h > w, s = vertical ? w / 1080 : h / 1080;
    const t = i / this.fps, end = frames / this.fps;
    const alpha = (a, b, fade = 0.6) => Math.max(0, Math.min(1, (t - a) / fade, (b - t) / fade));
    c.save(); c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 18 * s;
    if (first) {   // English and Nepali, in the upper third (clear of reels captions)
      const a = alpha(0.6, 4.2);
      if (a > 0) {
        c.globalAlpha = a; c.fillStyle = '#fff';
        const y = vertical ? h * 0.2 : h * 0.16, big = job.film ? 96 : 74;
        this.fit(c, P.name, `600 {}px Georgia, 'Times New Roman', serif`, big * s, w * 0.86); c.fillText(P.name, w / 2, y);
        if (P.local) { c.font = `${Math.round(46 * s)}px 'Noto Sans Devanagari', 'Kohinoor Devanagari', sans-serif`; c.fillText(P.local, w / 2, y + 64 * s); }
        c.globalAlpha = a * 0.85; c.font = `${Math.round(30 * s)}px system-ui, sans-serif`; c.fillText((P.tagline || '').toUpperCase(), w / 2, y + (P.local ? 118 : 60) * s);
      }
    } else if (job.film && newPlace) {   // which place this is: a quiet caption
      const a = alpha(0.7, 3.6), Q = this.data.places[place];
      if (a > 0) {
        c.globalAlpha = a * 0.92; c.fillStyle = '#fff'; c.textAlign = vertical ? 'center' : 'left';
        const x = vertical ? w / 2 : 90 * s, y = vertical ? h * 0.16 : h - 120 * s;
        this.fit(c, Q.name, '600 {}px Georgia, serif', 46 * s, w * 0.86); c.fillText(Q.name, x, y);
        c.globalAlpha = a * 0.8; c.font = `${Math.round(34 * s)}px 'Noto Sans Devanagari', 'Kohinoor Devanagari', sans-serif`; c.fillText(Q.local || '', x, y + 46 * s);
      }
    }
    if (last) {    // end card (data/film.json "endcard"; the line under it only when one is set)
      const E = this.data.endcard || { title: 'Explore Kathmandu in 3D' };
      const a = alpha(end - 3.2, end + 1);
      if (a > 0 && E.title) {
        c.globalAlpha = a; c.fillStyle = '#fff'; c.textAlign = 'center';
        const y = vertical ? h * 0.62 : h * 0.72;
        this.fit(c, E.title, '600 {}px Georgia, serif', 58 * s, w * 0.86); c.fillText(E.title, w / 2, y);
        if (E.sub) { c.font = `${Math.round(36 * s)}px system-ui, sans-serif`; c.fillStyle = '#f0c46a'; c.fillText(E.sub, w / 2, y + 60 * s); }
      }
    }
    c.restore();
  }

  /** set the font so the text fits the width */
  fit(c, text, font, size, maxW) {
    c.font = font.replace('{}', Math.round(size));
    const m = c.measureText(text).width;
    if (m > maxW) c.font = font.replace('{}', Math.floor(size * maxW / m));
  }

  async renderJobs(jobs) {
    const done = [];
    for (let j = 0; j < jobs.length; j++) {
      const job = jobs[j];
      try {
        const blob = await this.renderJob(job, `${j + 1}/${jobs.length}`);
        const name = `${job.film ? job.film + '-film' : job.place + (job.reel ? '-reel' : '-' + job.clips[0].shot.id)}_${job.aspect.replace(':', 'x')}.mp4`;
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
        document.body.appendChild(a); a.click(); a.remove();
        done.push(`${name} (${(blob.size / 1e6).toFixed(1)} MB)`);
        this.lastBlob = blob; this.lastName = name;
      } catch (e) { console.error(e); done.push(`${job.film || job.place} ${job.aspect}: failed – ${e.message}`); }
      await sleep(400);
    }
    this.say(`<h3>Done</h3>${done.join('<br>')}<br><span class="muted">The films are in your Downloads folder.</span>`);
    this.app.film.driving = false;
    window.__filmDone = done;
  }

  async renderJob(job, label) {
    const { clips, aspect } = job;
    this.frameCanvas(aspect);
    const cfg = await this.encoderFor(this.w, this.h);
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: this.w, height: this.h, frameRate: this.fps }, fastStart: 'in-memory' });
    let err = null;
    const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { err = e; } });
    enc.configure(cfg);
    this.app.film.driving = true;
    let n = 0;
    const dip = Math.round(0.5 * this.fps);
    const shots = clips.map((c) => c.shot);
    for (let si = 0; si < clips.length; si++) {
      const { place, shot } = clips[si];
      const newPlace = si > 0 && clips[si - 1].place !== place;
      this.place = this.data.places[place];
      shot._cam = null; shot._look = null;
      this.setScene(shot);
      this.say(`Rendering ${label} · <b>${this.data.places[place].name}</b> · ${shot.title || shot.id} · ${aspect} · clip ${si + 1}/${clips.length}<br><span class="muted">getting the place ready…</span>`);
      await this.ready(shot);
      const frames = Math.round(shot.dur * this.slow * this.fps);
      for (let i = 0; i < frames; i++) {
        if (err) throw err;
        const u = i / (frames - 1), t = shot.cut ? lerp(shot.cut[0], shot.cut[1], u) : u;
        this.applyCamera(shot, t);
        // dip to black between the shots of a reel, fade in and out at the ends
        let fade = 0;
        if (shots.length > 1) {
          if (si > 0 && i < dip) fade = 1 - i / dip;
          if (si < shots.length - 1 && i > frames - dip) fade = (i - (frames - dip)) / dip;
        }
        if (si === 0 && i < 8) fade = Math.max(fade, 1 - i / 8);
        if (si === shots.length - 1 && i > frames - 12) fade = Math.max(fade, (i - (frames - 12)) / 12);
        this.grade.uniforms.uFade.value = fade;
        this.grade.uniforms.uTime.value = (n % 997) * 0.37;
        this.app.frame(1 / this.fps);
        this.ctx.drawImage(this.app.renderer.domElement, 0, 0, this.w, this.h);
        this.drawTitles(job, place, i, frames, si === 0, si === shots.length - 1, newPlace);
        const vf = new VideoFrame(this.out, { timestamp: Math.round(n * 1e6 / this.fps), duration: Math.round(1e6 / this.fps) });
        enc.encode(vf, { keyFrame: n % (this.fps * 2) === 0 });
        vf.close(); n++;
        if (enc.encodeQueueSize > 6) await new Promise((r) => { const w = () => (enc.encodeQueueSize > 2 ? setTimeout(w, 5) : r()); w(); });
        if (i % 15 === 0) { this.say(`Rendering ${label} · <b>${this.data.places[place].name}</b> · ${shot.title || shot.id} · ${aspect}<br>frame ${i + 1} / ${frames}`); await sleep(0); }
      }
    }
    await enc.flush(); enc.close();
    this.grade.uniforms.uFade.value = 0;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }
}
