import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import './ui/styles.css';

import { store } from './core/Store.js';
import { loadJSON } from './core/assets.js';
import { Quality } from './core/Quality.js';
import { geoToThree } from './core/coords.js';
import { U, setBlenderMaterials } from './world/CityMaterials.js';
import { Environment } from './world/Environment.js';
import { Terrain } from './world/Terrain.js';
import { WorldStreamer } from './world/WorldStreamer.js';
import { StreetLights } from './world/StreetLights.js';
import { CityLOD } from './world/CityLOD.js';
import { CameraRig } from './camera/CameraRig.js';
import { LabelLayer } from './ui/LabelLayer.js';
import { Landmarks } from './landmarks/Landmarks.js';
import { Discovery } from './discovery/Discovery.js';
import { ExperienceManager } from './experiences/ExperienceManager.js';
import { Tours } from './tours/Tours.js';
import { Traffic } from './traffic/Traffic.js';
import { Pedestrians } from './life/Pedestrians.js';
import { Pigeons, Aircraft, Clouds } from './life/Ambient.js';
import { AudioSystem } from './audio/AudioSystem.js';
import { Weather } from './weather/Weather.js';
import { Dashain } from './festivals/Dashain.js';
import { StaticPeople } from './life/StaticPeople.js';
import { setupTouchControls } from './ui/Joystick.js';
import { RoadLOD } from './world/RoadLOD.js';
import { Himalaya } from './world/Himalaya.js';
import { Trees } from './world/Trees.js';
import { Holi } from './festivals/Holi.js';
import { SindoorJatra } from './festivals/SindoorJatra.js';
import { Shivaratri } from './festivals/Shivaratri.js';
import { PashupatiLife } from './life/PashupatiLife.js';
import { SitesLife } from './life/SitesLife.js';
import { RoadLife } from './life/RoadLife.js';
import { IndraJatra } from './festivals/IndraJatra.js';
import { Tihar } from './festivals/Tihar.js';
import { UI } from './ui/UI.js';
import { MapSearch } from './ui/MapSearch.js';
import { Film } from './film/Film.js';

const $ = (s) => document.querySelector(s);
const setProgress = (f, msg) => { $('#progress-bar').style.width = `${Math.round(f * 100)}%`; if (msg) $('#loader-status').textContent = msg; };

async function boot() {
  const canvas = $('#scene');
  const filmMode = new URLSearchParams(location.search).has('film');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: filmMode });
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.3, 30000);

  setProgress(0.03, 'Reading the map…');
  const [manifest, qualityData, landmarkData, experienceData, tourData, discoveryData, worldData] = await Promise.all([
    loadJSON('data/zones.json'), loadJSON('data/quality.json'), loadJSON('data/landmarks.json'),
    loadJSON('data/experiences.json'), loadJSON('data/tours.json'), loadJSON('data/discoveries.json'), loadJSON('data/world-data.json'),
  ]);

  const quality = new Quality(qualityData.profiles, renderer);
  const env = new Environment(renderer, scene, camera, U);

  setProgress(0.08, 'Raising the valley…');
  setBlenderMaterials(await loadJSON('data/blender-materials.json').catch(() => ({})));
  const terrain = await new Terrain(scene).load(manifest.terrain.url);

  setProgress(0.11, 'Laying out the city…');
  const cityLod = await new CityLOD(scene, terrain).load();
  const roadLod = new RoadLOD(scene, terrain, cityLod.hide, cityLod.hideCount); roadLod.load();
  const himalaya = new Himalaya(scene);
  const trees = new Trees(scene, terrain);   // realistic instanced trees in the core zone
  const streamer = new WorldStreamer(scene, manifest);
  streamer.terrain = terrain;
  const rig = new CameraRig(camera, canvas, terrain);
  // phones: joystick to move forward/back/sideways, rise/descend buttons, double-tap to glide to a spot
  const pickRay = new THREE.Raycaster(), pickNdc = new THREE.Vector2();
  const touchUI = setupTouchControls(rig, { pick: (x, y) => {
    pickNdc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); pickRay.setFromCamera(pickNdc, camera);
    const hit = pickRay.intersectObjects([streamer.group, terrain.group], true)[0];
    return hit ? hit.point : null;
  } });
  store.on('phase', (ph) => touchUI?.setVisible(ph === 'explore'));
  const labels = new LabelLayer(camera, document.body);
  labels.setVisible(false);
  const landmarks = new Landmarks({ data: landmarkData, terrain, labels, rig, streamer });
  const discovery = new Discovery({ data: discoveryData, terrain, scene, labels, rig });
  const experiences = new ExperienceManager(experienceData);
  const tours = new Tours({ data: tourData, rig, landmarks, discovery });
  const traffic = new Traffic(scene, terrain);
  const pedestrians = new Pedestrians(scene, terrain);
  const lights = new StreetLights(scene, terrain);
  const pigeons = new Pigeons(scene, terrain);
  const aircraft = new Aircraft(scene, terrain);
  const clouds = new Clouds(scene);
  const audio = new AudioSystem();
  const weather = new Weather(scene, camera, env, audio);
  const dashain = new Dashain({ scene, terrain, pedestrians });
  const staticPeople = new StaticPeople({ pedestrians, terrain });
  loadJSON('data/static-people.json').then((d) => staticPeople.init(d)).catch((e) => console.warn('static people', e));
  const holi = new Holi({ scene, terrain, pedestrians, streamer, audio });
  const sindoor = new SindoorJatra({ scene, terrain, pedestrians, streamer, audio, rig });
  const pashupati = new PashupatiLife({ scene, terrain, streamer, pedestrians, audio });
  const sitesLife = new SitesLife({ scene, terrain, streamer, pedestrians });
  const roadLife = new RoadLife({ scene, terrain, traffic, pedestrians, streamer, roadLod });
  const shivaratri = new Shivaratri({ scene, terrain, pedestrians, pashupati, rig, audio });
  const indra = new IndraJatra({ scene, terrain, pedestrians, streamer, audio });
  const tihar = new Tihar({ scene, terrain, pedestrians, cityLod, landmarks, discovery, audio });

  // post-processing (bloom only on desktop profiles)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // ambient occlusion: contact shadows in corners, under eaves and between buildings (desktop profiles)
  const ao = new GTAOPass(scene, camera, innerWidth, innerHeight, undefined, { radius: 0.22, distanceExponent: 1.4, thickness: 0.6, scale: 1.0, samples: 12 }, { radius: 6, rings: 2, samples: 12 });
  ao.blendIntensity = 0.85;
  // the AO pre-pass draws everything with a plain normal material, which knows nothing about the vertex
  // shaders of the house layer and the crowds (prototype offsets, hidden pieces, walk cycle); leave those out
  const aoHide = ao.overrideVisibility.bind(ao);
  // (sprites and see-through effects too: drawn opaque in that pass they cast dark AO slabs)
  ao.overrideVisibility = () => {
    aoHide();
    scene.traverse((o) => {
      if (o.userData.noAO || o.isSprite) { o.visible = false; return; }
      const m = o.material;
      if (m && !Array.isArray(m) && (m.transparent || m.depthWrite === false) && !o.userData.category) o.visible = false;
    });
  };
  composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.38, 0.5, 1.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // film mode (?film=...): a cinema camera that renders shots of each place to MP4 (src/film/Film.js)
  const filmState = { driving: false };
  const film = new Film({ renderer, composer, scene, camera, rig, terrain, streamer, store, experiences, labels, discovery, bloom, film: filmState, frame: (dt) => frame(dt) });
  if (film.active) store.set('quality', 'high');

  const applyQuality = () => {
    const p = quality.profile;
    renderer.setPixelRatio(Math.min(devicePixelRatio, p.pixelRatio));
    composer.setPixelRatio(Math.min(devicePixelRatio, p.pixelRatio));
    bloom.enabled = p.bloom; ao.enabled = !!p.ao;
    if (film.active && film.w) film.frameCanvas(film.aspect);
    env.setQuality(p); streamer.setQuality(p); cityLod.setQuality(p); roadLod.setQuality(p); traffic.setQuality(p); pedestrians.setQuality(p); pigeons.setQuality(p); clouds.setQuality(p); weather.setQuality(p); dashain.setQuality(p); tihar.setQuality(p); indra.setQuality(p); holi.setQuality(p); sindoor.setQuality(p); roadLife.setQuality(p);
  };
  store.on('quality', applyQuality);

  // streamed zones bring their streets, lamps and crowds with them
  const streetsCache = new Map();
  store.on('zone:loaded', async (z) => {
    try {
      const s = streetsCache.get(z.id) || await loadJSON(`data/streets-${z.id}.json`);
      streetsCache.set(z.id, s);
      if (!z.streetsAdded) { traffic.addStreets(s); pedestrians.addWalks(s, z.id); z.streetsAdded = true; }
      lights.addZone(z.id, s, quality.profile.streetlights);
    } catch (e) { console.info('no street data for', z.id); }
  });
  store.on('zone:unloaded', (z) => { lights.removeZone(z.id); cityLod.setHidden(streamer.loadedRects()); if (z?.relief) cityLod.refreshBases(z.rect); });
  store.on('zone:loaded', (z) => { cityLod.setHidden(streamer.loadedRects()); if (z?.relief) cityLod.refreshBases(z.rect); });

  setProgress(0.15, 'Building the old city…');
  await traffic.init(worldData, manifest.vehicles.url);
  const core = streamer.zones.find((z) => z.id === 'kathmandu-core');
  const coreBytes = core.bytes || 6e6;
  const fakeTick = setInterval(() => { const cur = parseFloat($('#progress-bar').style.width) / 100; if (cur < 0.9) setProgress(cur + (0.9 - cur) * 0.04); }, 200);
  await streamer.ensure('kathmandu-core');
  clearInterval(fakeTick);
  applyQuality();
  setProgress(1, 'Welcome to the valley');
  console.info(`[explore-kathmandu] core zone ${(coreBytes / 1e6).toFixed(1)} MB, quality ${store.get('quality')}`);

  const app = {
    renderer, scene, camera, rig, terrain, streamer, landmarks, discovery, experiences, tours, quality, audio,
    overview: () => {
      tours.stop();
      const c = geoToThree(27.695, 85.335); c.y = terrain.heightAt(c.x, c.z);
      rig.flyTo(c, { distance: 1500, elevation: 46, azimuth: 195, duration: 4 });
    },
    flyToZone: (z) => {
      const [x0, y0, x1, y1] = z.bbox_blender;
      const c = new THREE.Vector3((x0 + x1) / 2, 0, -(y0 + y1) / 2); c.y = terrain.heightAt(c.x, c.z);
      rig.flyTo(c, { distance: Math.max(x1 - x0, y1 - y0) * 0.9, elevation: 40 });
    },
  };
  const ui = new UI(app);
  app.mapSearch = new MapSearch(app, ui);
  rig.onUserInput = () => { if (tours.current) tours.stop(); };

  // experiences registry: densities follow the time layer; further systems register here
  experiences.register('traffic', { enable: () => {}, disable: () => {} });
  experiences.register('rain', { enable: (p) => weather.enable(p), disable: () => weather.disable() });
  for (const name of ['kites', 'pings', 'marketCrowds']) experiences.register(name, { enable: () => dashain.enable(), disable: () => dashain.disable() });
  for (const name of ['holiCrowds', 'colourPowder', 'colourGround']) experiences.register(name, { enable: () => holi.enable(), disable: () => holi.disable() });
  for (const name of ['khats', 'sindoorPowder', 'sindoorCrowds']) experiences.register(name, { enable: () => sindoor.enable(), disable: () => sindoor.disable() });
  for (const name of ['sadhuCamps', 'dhuniFires', 'shivaratriCrowds', 'shivaratriLights']) experiences.register(name, { enable: () => shivaratri.enable(), disable: () => shivaratri.disable() });
  for (const name of ['festivalCrowds', 'yosinPole', 'chariots', 'lakhey', 'musicians', 'festivalLights']) experiences.register(name, { enable: () => indra.enable(), disable: () => indra.disable() });
  for (const name of ['diyas', 'houseLights', 'rangoli', 'marigolds', 'bazaars', 'fireworks']) experiences.register(name, { enable: () => tihar.enable(), disable: () => tihar.disable() });
  store.on('selected', (s) => { if (!s && store.get('phase') === 'explore') rig.autoOrbit = 0; });

  // ---------------------------------------------------------------- intro
  const basantapur = geoToThree(27.70415, 85.3066); basantapur.y = terrain.heightAt(basantapur.x, basantapur.z);
  const introFrom = rig.poseFor(basantapur, 2600, 34, 210);
  camera.position.copy(introFrom); rig.controls.target.copy(basantapur);
  camera.lookAt(basantapur);
  store.set('time', 0.31); store.set('timeTarget', 0.42);

  let introT = 0; const INTRO = 11;
  const introTo = rig.poseFor(basantapur, 90, 30, 160);
  store.set('phase', 'intro');
  $('#loader').classList.add('done');
  setTimeout(() => { if (store.get('phase') === 'intro') $('#intro').hidden = false; }, 3200);

  const enter = (withSound) => {
    $('#intro').classList.add('leaving');
    setTimeout(() => { $('#intro').hidden = true; }, 1200);
    if (withSound) audio.setEnabled(true);
    store.set('phase', 'explore');
    ui.showHUD(); labels.setVisible(true);
    rig.setEnabled(true);
    rig.flyTo(basantapur, { distance: 46, elevation: 30, azimuth: 205, duration: 3.6 });
  };
  $('#enter').addEventListener('click', () => enter(true));
  $('#enter-quiet').addEventListener('click', () => enter(false));

  // deep links: ?t=0.93 (time of day), ?skipintro&d=46&el=30&az=205, ?landmark=<id>
  const qp = new URLSearchParams(location.search);
  if (qp.get('weather') === 'monsoon') experiences.activate('monsoon');
  if (qp.has('festival')) experiences.activate(qp.get('festival'));
  if (qp.has('t')) { const tv = parseFloat(qp.get('t')); store.set('time', tv); store.set('timeTarget', tv); }
  if (qp.has('skipintro') || qp.has('landmark')) {
    enter(false); rig.cancelFlight();
    rig.controls.target.copy(basantapur);
    camera.position.copy(rig.poseFor(basantapur, +(qp.get('d') || 46), +(qp.get('el') || 30), +(qp.get('az') || 205)));
    if (qp.has('landmark')) landmarks.select(qp.get('landmark'));
  }

  // ---------------------------------------------------------------- loop
  const clock = new THREE.Clock();
  let elapsed = 0, lastZone;
  const coreRect = core.rect;
  const frame = (dt) => {
    renderer.info.reset();
    elapsed += dt;
    U.uTime.value = elapsed;
    if (!film.active) quality.sample(dt);

    // time of day eases forward toward its target (never pops)
    const t = store.get('time'), tt = store.get('timeTarget');
    let delta = (tt - t + 1) % 1;
    if (delta > 0.0005) {
      const step = Math.min(delta, dt * (0.04 + delta * 0.25));
      store.set('time', (t + step) % 1);
    }

    if (filmState.driving) {
      // the film director has placed the camera for this frame
    } else if (store.get('phase') === 'intro') {
      introT = Math.min(INTRO, introT + dt);
      const k = introT / INTRO, e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(introFrom, introTo, e);
      if (k >= 1) { const v = camera.position.clone().sub(basantapur).applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.03); camera.position.copy(basantapur).add(v); }
      camera.lookAt(basantapur);
    } else {
      rig.update(dt);
    }

    const focus = rig.controls.target;
    const altitude = rig.altitude();
    const e = env.update(dt, focus);
    streamer.update(dt, focus, altitude);
    const zone = streamer.zoneAt(focus);
    if (zone !== lastZone) { lastZone = zone; store.emit('zone:current', zone && zone.url ? zone : { name: 'Kathmandu Valley' }); }

    weather.update(dt, focus, altitude, e.night);
    himalaya.update(scene.fog.color, weather.level);
    // festival / life layers must never stop the render loop
    for (const [name, fn] of [['dashain', () => dashain.update(dt, elapsed, focus)], ['indra', () => indra.update(dt, elapsed, focus)],
      ['pashupati', () => pashupati.update(dt, elapsed, focus, store.get('time'))], ['shivaratri', () => shivaratri.update(dt, elapsed, focus)], ['sites', () => sitesLife.update(dt, elapsed, focus)], ['tihar', () => tihar.update(dt, elapsed, focus)], ['holi', () => holi.update(dt, elapsed, focus)], ['sindoor', () => sindoor.update(dt, elapsed, focus)]]) {
      try { fn(); } catch (err) { if (!loop.warned?.[name]) { (loop.warned ||= {})[name] = 1; console.error(name, err); } }
    }
    const wl = weather.level;
    const dens = THREE.MathUtils.lerp(1, 0.4, e.night) * (1 - 0.25 * wl);
    traffic.setDensity(dens); pedestrians.setDensity(THREE.MathUtils.lerp(1, 0.35, e.night) * (1 - 0.55 * wl));
    traffic.update(dt);
    roadLife.setDensity(dens);
    try { roadLife.update(dt, focus, altitude); } catch (err) { if (!loop.warnedRL) { loop.warnedRL = 1; console.error('roads', err); } }
    pedestrians.setFocus(focus);
    pedestrians.update(dt, elapsed, camera);
    cityLod.update(camera, rig.controls.target);
    trees.update(rig.controls.target, camera);
    staticPeople.update(dt, focus);
    pigeons.update(dt, elapsed, (1 - e.night) * (1 - wl));
    aircraft.update(dt);
    clouds.update(dt, e.day * (1 - 0.6 * wl), 0.32 + 0.6 * wl, e.sunDir, e.dusk, camera);
    discovery.update(dt, elapsed, camera.position);
    labels.update();

    const dCore = Math.hypot(Math.max(coreRect.minX - focus.x, 0, focus.x - coreRect.maxX), Math.max(coreRect.minZ - focus.z, 0, focus.z - coreRect.maxZ));
    let templeProx = 0;
    for (const p of discovery.points) templeProx = Math.max(templeProx, 1 - Math.min(1, p.position.distanceTo(focus) / 12));
    audio.update(dt, { altitude, cityProx: 1 - Math.min(1, dCore / 150), templeProx, night: e.night, traffic: dens });

    if (bloom.enabled || ao.enabled || film.active) composer.render(); else renderer.render(scene, camera);
    store.emit('frame');
  };
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (!filmState.driving) frame(dt);   // while filming, the director steps the world frame by frame
    requestAnimationFrame(loop);
  };
  loop();
  if (film.active) {
    $('#loader').classList.add('done'); $('#intro').hidden = true;
    store.set('phase', 'film'); labels.setVisible(false); discovery.group.visible = false; rig.setEnabled(false);
    film.start().catch((e) => { console.error(e); film.say(`Film mode failed: ${e.message}`); });
  }

  addEventListener('resize', () => {
    if (film.active) { if (film.w) film.frameCanvas(film.aspect); return; }
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    lights.resize(); tihar.resize(); indra.resize(); pashupati.resize(); holi.resize(); sindoor.resize(); shivaratri.resize(); sitesLife.resize();
  });

  if (qp.has('stats')) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:8px;top:80px;z-index:99;font:11px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 8px;border-radius:6px;pointer-events:none';
    document.body.appendChild(el);
    let frames = 0, acc = 0;
    const tick = () => { frames++; };
    store.on('frame', tick);
    setInterval(() => { const i = renderer.info; el.textContent = `${frames} fps · ${i.render.calls} calls · ${(i.render.triangles / 1e3).toFixed(0)}k tris · ${store.get('quality')}`; frames = 0; }, 1000);
  }
  app.traffic = traffic; app.pedestrians = pedestrians; app.weather = weather; app.dashain = dashain; app.tihar = tihar; app.indra = indra; app.pashupati = pashupati; app.holi = holi; app.sindoor = sindoor; app.shivaratri = shivaratri; app.sitesLife = sitesLife; app.staticPeople = staticPeople;
  window.__ek = app; app.THREE_V = THREE.Vector3; app.cityLod = cityLod; app.himalaya = himalaya; app.roadLife = roadLife; // handy for debugging in the console
}

boot().catch((e) => {
  console.error(e);
  $('#loader-status').textContent = 'Something went wrong while loading the valley. Please refresh.';
});
