// Hero models for landmarks that the district export only roughed in. Each hero is a Blender model
// (pipeline/landmarks) placed on its real spot; the rough geometry it replaces is stripped from the zone as the
// zone loads (stripCrudeLandmarks), and its footprint is added to collision.

export const HEROES = [
  {
    id: 'dharahara', name: 'Dharahara', zone: 'kathmandu-core', glb: 'assets/props/dharahara.glb',
    // 27.7007 N, 85.3119 E; the 2015 stump of the old tower stands just west of the new one
    nodes: [{ node: 'Dharahara', x: 47.06, z: 31.0, yaw: 0 }, { node: 'OldStump', x: 43.46, z: 30.4, yaw: 0 }],
    strip: [
      { outer: { cx: 47.06, cz: 31.0, r: 2.6 } },                                              // the stacked-cylinder stand-in
      { outer: { cx: 43.46, cz: 30.4, r: .8 } },                                                // and the netted drum for the stump
      { mat: /W_Glass_Window/, inner: { cx: 47.06, cz: 31.0, r: 3.5 }, ymin: .05 },            // its window slots and glass screens
    ],
    colliders: [
      { id: 'hero:dharahara', x: 47.06, z: 31.0, half: .82, h: 6.1 },
      { id: 'hero:dharahara-stump', x: 43.46, z: 30.4, half: .38, h: .9 },
    ],
    night: .28,
  },
  {
    id: 'ghanta-ghar', name: 'Ghanta Ghar', zone: 'kathmandu-core', glb: 'assets/props/ghanta-ghar.glb',
    // the Trichandra clock tower, its door facing east to Kantipath and Rani Pokhari
    nodes: [{ node: 'GhantaGhar', x: 70.14, z: -31.57, yaw: Math.PI / 2 }],
    strip: [
      { outer: { x0: 69.3, x1: 71.0, z0: -32.4, z1: -30.75 } },
      { mat: /ClockFace|DarkWood/, inner: { x0: 69.55, x1: 70.9, z0: -32.3, z1: -30.85 }, ymin: 2 },
    ],
    colliders: [{ id: 'hero:ghanta-ghar', x: 70.14, z: -31.57, half: .31, h: 2.9 }],
    night: .32,
  },
  {
    id: 'rani-pokhari', name: 'Balgopaleshwar, Rani Pokhari', zone: 'kathmandu-core', glb: 'assets/props/balgopaleshwar.glb',
    // the temple on its island in the middle of the pond; the model's z = 0 is the water line
    nodes: [{ node: 'Balgopaleshwar', x: 76.63, z: -36.47, y: .305, yaw: 0 }],
    // the old temple and its causeway were one mesh, the causeway level with the water (it flickered): both go,
    // and a raised white causeway with low rails runs north from the island to the bank
    strip: [{ mesh: /^ground_/, outer: { x0: 75.9, x1: 77.35, z0: -37.25, z1: -32.0 } }],
    decks: [{ x: 76.63, z0: -35.92, z1: -32.1, w: .2, top: .345, depth: .06, rail: .07, color: 0xe9e6df }],
    colliders: [{ id: 'hero:balgopaleshwar', x: 76.63, z: -36.47, half: .32, h: 1.9 }],
    night: .3,
  },
];

const inside = (R, x, z) => R.r != null ? Math.hypot(x - R.cx, z - R.cz) < R.r : x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1;

/** Remove the rough stand-ins from a freshly loaded zone root. Returns how many meshes/triangles were dropped. */
export function stripCrudeLandmarks(root, zone, heroes = HEROES) {
  const rules = heroes.filter(h => h.zone === zone).flatMap(h => h.strip);
  if (!rules.length) return { meshes: 0, tris: 0 };
  root.updateMatrixWorld(true);
  const hide = [], v = [0, 0, 0], stats = { meshes: 0, tris: 0 };
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || !rules.some(r => (r.mesh || /^landmarks_/).test(mesh.name))) return;
    const g = mesh.geometry, P = g.attributes.position; if (!P) return;
    const I = g.index, n = I ? I.count / 3 : P.count / 3, e = mesh.matrixWorld.elements, matName = [].concat(mesh.material)[0]?.name || '';
    const world = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      v[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; return v; };
    const cent = new Float32Array(n * 3), corners = new Float32Array(n * 9);
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const w = world(I ? I.getX(3 * t + k) : 3 * t + k); cent[3 * t] += w[0] / 3; cent[3 * t + 1] += w[1] / 3; cent[3 * t + 2] += w[2] / 3; corners.set(w, 9 * t + 3 * k); }
    const allIn = (R, t) => inside(R, corners[9 * t], corners[9 * t + 2]) && inside(R, corners[9 * t + 3], corners[9 * t + 5]) && inside(R, corners[9 * t + 6], corners[9 * t + 8]);
    // a mesh that lies wholly inside an outer region is the stand-in itself
    for (const r of rules) if (r.outer && (r.mesh || /^landmarks_/).test(mesh.name)) { let all = true; for (let t = 0; t < n && all; t++) all = inside(r.outer, cent[3 * t], cent[3 * t + 2]); if (all) { hide.push(mesh); stats.meshes++; return; } }
    const drop = new Uint8Array(n); let dropped = 0;
    for (const r of rules) if (r.inner && (r.mesh || /^landmarks_/).test(mesh.name) && (!r.mat || r.mat.test(matName)))
      for (let t = 0; t < n; t++) if (!drop[t] && cent[3 * t + 1] > (r.ymin ?? -1e9) && (r.whole ? allIn(r.inner, t) : inside(r.inner, cent[3 * t], cent[3 * t + 2]))) { drop[t] = 1; dropped++; }
    if (!dropped) return;
    const keep = []; for (let t = 0; t < n; t++) if (!drop[t]) for (let k = 0; k < 3; k++) keep.push(I ? I.getX(3 * t + k) : 3 * t + k);
    const ng = g.clone(); ng.setIndex(keep); ng.clearGroups(); mesh.geometry = ng; stats.tris += dropped;
  });
  for (const m of hide) m.removeFromParent();
  return stats;
}

/** Collision footprints for collision.loadDetailed: square boxes, bounds [x0, z0, y0, x1, z1, y1]. */
export function heroColliders(ground, heroes = HEROES) {
  return heroes.flatMap(h => h.colliders.map(c => { const y = c.y ?? ground(c.x, c.z), s = c.half;
    return { id: c.id, bounds: [c.x - s, c.z - s, y - .1, c.x + s, c.z + s, y + c.h],
      footprint: { outer: [{ x: c.x - s, z: c.z - s }, { x: c.x + s, z: c.z - s }, { x: c.x + s, z: c.z + s }, { x: c.x - s, z: c.z + s }] } }; }));
}

/** Loads each hero once the camera comes within `radius`, places its nodes, and floodlights it at night. */
export function installLandmarkHeroes({ THREE, scene, loadGLB, ground, uNight, heroes = HEROES, radius = 160 }) {
  const group = new THREE.Group(); group.name = 'landmark-heroes'; scene.add(group);
  const state = new Map(), lit = [];
  function place(hero, gltf) {
    const root = gltf.scene; root.updateMatrixWorld(true);
    for (const n of hero.nodes) {
      const src = root.getObjectByName(n.node); if (!src) continue;
      const holder = new THREE.Group(); holder.name = 'hero:' + hero.id + ':' + n.node;
      // keep the meshopt dequantize transform: re-parent the node with its world matrix intact
      const body = src.clone(true); src.matrixWorld.decompose(body.position, body.quaternion, body.scale);
      holder.add(body); holder.position.set(n.x, n.y ?? ground(n.x, n.z), n.z); holder.rotation.y = n.yaw || 0;
      body.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
        const ms = [].concat(o.material).map(m => { const c = m.clone(); if (!/gold/.test(c.name)) { c.emissive = new THREE.Color(1, .9, .74); c.emissiveIntensity = 0; lit.push({ m: c, k: hero.night || .25 }); } else c.envMapIntensity = .9; return c; });
        o.material = Array.isArray(o.material) ? ms : ms[0]; });
      group.add(holder);
    }
    for (const d of hero.decks || []) {
      const len = Math.abs(d.z1 - d.z0), cz = (d.z0 + d.z1) / 2, mat = new THREE.MeshStandardMaterial({ color: d.color, roughness: .85 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.depth, len), mat); deck.position.set(d.x, d.top - d.depth / 2, cz);
      deck.castShadow = deck.receiveShadow = true; group.add(deck);
      for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.012, d.rail, len), mat); r.position.set(d.x + sx * (d.w / 2 - .006), d.top + d.rail / 2, cz); r.castShadow = true; group.add(r); }
      lit.push({ m: mat, k: hero.night || .25 }); mat.emissive = new THREE.Color(1, .9, .74); mat.emissiveIntensity = 0;
    }
  }
  function ensure(hero) {
    if (state.has(hero.id)) return state.get(hero.id);
    const p = loadGLB(hero.glb).then(g => { place(hero, g); return g; }).catch(e => { console.warn('landmark hero', hero.id, e); });
    state.set(hero.id, p); return p;
  }
  let lastNight = -1;
  return {
    group, heroes,
    ensure: id => { const h = heroes.find(x => x.id === id); return h ? ensure(h) : Promise.resolve(null); },
    update(focus) {
      if (focus) for (const h of heroes) if (!state.has(h.id)) { const n = h.nodes[0]; if (Math.hypot(focus.x - n.x, focus.z - n.z) < radius) ensure(h); }
      const night = uNight?.value || 0;
      if (Math.abs(night - lastNight) > .01) { lastNight = night; for (const l of lit) l.m.emissiveIntensity = night * l.k; }
    },
  };
}
