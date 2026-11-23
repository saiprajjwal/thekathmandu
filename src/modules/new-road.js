// New Road's Pipal Bot (पिपलबोट): the old peepal tree in the middle of New Road, opposite Ranjana Galli,
// where Kathmandu has sat for decades to drink tea, read the papers and argue politics. Since 2018 a low metal
// fence rings the trunk with metal benches round it, and one book and newspaper stall is left at its foot
// (Kathmandu Post, "A tree grows in New Road", 2018). The point is approximate (opposite Ranjana Galli);
// the tree is set on open ground next to the road, never inside a building.

export const PIPAL_BOT = { lat: 27.70359, lon: 85.31059, height: 1.45, ring: .2 };   // ~17 m tree, ~2.4 m fence ring

// Open ground for the tree: the point itself if clear, else the nearest clear point toward the road.
export function openSpot(px, pz, blocked, road, { clear = .12 } = {}) {
  const free = (x, z) => !blocked(x, z) && [0, 1, 2, 3, 4, 5].every(i => !blocked(x + Math.cos(i) * clear, z + Math.sin(i) * clear));
  if (free(px, pz)) return { x: px, z: pz };
  if (!road) return null;
  const dx = road.x - px, dz = road.z - pz, L = Math.hypot(dx, dz) || 1;
  for (let t = .02; t <= L + .3; t += .02) { const x = px + dx / L * t, z = pz + dz / L * t; if (free(x, z)) return { x, z }; }
  return null;
}

// The statue of Juddha Shumsher Rana, the prime minister who built New Road after the 1934 earthquake (it was
// first called Juddha Sadak), stands on the road's westernmost roundabout. We find that roundabout from the
// mapped New Road lanes (the small loop at its west end) and set the statue in its middle: a bronze figure in
// Rana court dress with the plumed crown, on a stone pedestal inside a low railing.
export function westRoundabout(lanes, name = 'New Road') {
  const pts = lanes.filter(l => l.name === name).flatMap(l => l.p);
  if (pts.length < 3) return null;
  const w = pts.reduce((a, p) => (p.x < a.x ? p : a));
  // the roundabout is the ring of unnamed lanes the road runs into at its west end
  const ring = lanes.filter(l => !l.name).flatMap(l => l.p).filter(p => Math.hypot(p.x - w.x, p.z - w.z) < 2.2);
  if (ring.length >= 8) {
    // the middle of the ring's extent (its points are not evenly spaced round it)
    const xs = ring.map(p => p.x), zs = ring.map(p => p.z), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
    const r = ring.reduce((a, p) => a + Math.hypot(p.x - x, p.z - z), 0) / ring.length;
    if (r > .2 && r < 1.8) return { x, z, r: Math.max(.08, Math.min(.3, r - .4)) };
  }
  const end = pts.filter(p => p.x < w.x + 1.2);
  const x = end.reduce((a, p) => a + p.x, 0) / end.length, z = end.reduce((a, p) => a + p.z, 0) / end.length;
  return { x, z, r: .1 };
}

export function installNewRoad({ THREE, scene, toWorld, ground, building, roads, loadTree, pedestrians, lanes = () => [] }) {
  const group = new THREE.Group(); group.name = 'new-road-pipal-bot'; scene.add(group);
  const w = toWorld(PIPAL_BOT.lat, PIPAL_BOT.lon), state = { done: false, tries: 0, at: null, target: { x: w.x, z: w.z } };
  const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };
  const std = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const M = { iron: std('#2f3b3a', .45, .6), bench: std('#3d5a52', .5, .5), wood: std('#6b4a2e', .8), tarp: std('#1e5aa8', .7), stone: std('#8f8a80', .9) };
  const nearestRoad = (x, z) => {
    let best = null, bd = 2;
    for (const r of roads(x, z)) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)) : 0, qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(qx - x, qz - z);
      if (d < bd) { bd = d; best = { x: qx, z: qz, d, half: r.half || .25 }; }
    }
    return best;
  };

  async function build() {
    const blocked = (x, z) => building(x, z) !== null;
    let spot = openSpot(w.x, w.z, blocked, nearestRoad(w.x, w.z));
    if (!spot) return false;
    // off the carriageway: if the road is too close, step back from it until the fence clears the kerb
    const rd = nearestRoad(spot.x, spot.z), need = rd ? rd.half + PIPAL_BOT.ring + .06 : 0;
    if (rd && rd.d < need) {
      const L = rd.d || 1e-6, ux = (spot.x - rd.x) / L, uz = (spot.z - rd.z) / L, x = rd.x + ux * need, z = rd.z + uz * need;
      if (blocked(x, z)) return false;
      spot = { x, z };
    }
    const y = ground(spot.x, spot.z), root = new THREE.Group();
    root.position.set(spot.x, y, spot.z); group.add(root);
    // the tree: the valley's broadleaf model, grown to the size of an old peepal, with a thick buttressed trunk
    try {
      const tree = (await loadTree()).clone(true), box = new THREE.Box3().setFromObject(tree), h = box.max.y - box.min.y || 1;
      const k = PIPAL_BOT.height / h; tree.scale.setScalar(k); tree.position.y = -box.min.y * k; tree.scale.x *= 1.35; tree.scale.z *= 1.35;   // a wide old crown
      tree.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const m = o.material; if (/Leaf/i.test(m?.name || '')) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; m.depthWrite = true; } });
      root.add(tree);
    } catch (e) { console.warn('pipal bot tree', e); }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.045, .085, .32, 12), std('#5a4a3a', .95));
    trunk.position.y = .16; trunk.castShadow = true; root.add(trunk);
    // stone kerb and the low metal fence round the trunk
    const kerb = new THREE.Mesh(new THREE.CylinderGeometry(PIPAL_BOT.ring + .01, PIPAL_BOT.ring + .015, .012, 32), M.stone); kerb.position.y = .006; root.add(kerb);
    for (const yy of [.03, .07]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(PIPAL_BOT.ring, .0025, 4, 48), M.iron); rail.rotation.x = Math.PI / 2; rail.position.y = yy; root.add(rail); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, p = new THREE.Mesh(new THREE.BoxGeometry(.004, .075, .004), M.iron); p.position.set(Math.cos(a) * PIPAL_BOT.ring, .0375, Math.sin(a) * PIPAL_BOT.ring); root.add(p); }
    // metal benches round the fence, facing out to the street
    const people = [], seat = .036, benches = 5, R = PIPAL_BOT.ring + .07;
    for (let i = 0; i < benches; i++) {
      const a = i / benches * Math.PI * 2 + .3, b = new THREE.Group();
      b.add(at(new THREE.Mesh(new THREE.BoxGeometry(.13, .006, .035), M.bench), 0, seat, 0));
      b.add(at(new THREE.Mesh(new THREE.BoxGeometry(.13, .03, .004), M.bench), 0, seat + .02, -.017));
      for (const sx of [-.055, .055]) b.add(at(new THREE.Mesh(new THREE.BoxGeometry(.006, seat, .03), M.iron), sx, seat / 2, 0));
      b.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); b.rotation.y = Math.PI / 2 - a; root.add(b);
      // one or two people on each bench: reading the paper, drinking tea
      for (const off of i % 2 ? [-.03, .03] : [0]) {
        const lx = Math.cos(a) * R - Math.sin(a) * off, lz = Math.sin(a) * R + Math.cos(a) * off;
        people.push({ pos: new THREE.Vector3(spot.x + lx, y + seat + .004, spot.z + lz), yaw: Math.atan2(Math.cos(a), Math.sin(a)), gait: -1, type: ['daura', 'modernMan', 'kurta', 'newarMan', 'modernWoman', 'sari'][(i * 2 + (off > 0 ? 1 : 0)) % 6] });
      }
    }
    // the last book and newspaper stall at the tree's foot
    const sa = -.6, stall = new THREE.Group();
    stall.add(at(new THREE.Mesh(new THREE.BoxGeometry(.12, .055, .06), M.wood), 0, .0275, 0));
    const books = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .004, .022), std('#ffffff', .8), 18), m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < 18; i++) { m4.makeTranslation(-.05 + (i % 6) * .02, .058 + Math.floor(i / 6) * .0045, -.015 + (i % 3) * .015); books.setMatrixAt(i, m4); books.setColorAt(i, col.set(['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#eeeeee', '#6a1b9a'][i % 6])); }
    stall.add(books);
    stall.add(at(new THREE.Mesh(new THREE.BoxGeometry(.16, .004, .1), M.tarp), 0, .17, 0));
    for (const sx of [-.07, .07]) stall.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .17, 4), M.iron), sx, .085, -.04));
    const sr = R + .12; stall.position.set(Math.cos(sa) * sr, 0, Math.sin(sa) * sr); stall.rotation.y = Math.PI / 2 - sa; root.add(stall);
    people.push({ pos: new THREE.Vector3(spot.x + Math.cos(sa) * (sr - .05), y, spot.z + Math.sin(sa) * (sr - .05)), yaw: Math.atan2(Math.cos(sa), Math.sin(sa)), gait: 0, type: 'newarMan' });
    // a knot of people standing and talking, as there always is
    for (let i = 0; i < 6; i++) {
      const a = 2.2 + i * .35, r = R + .14 + (i % 2) * .06, x = spot.x + Math.cos(a) * r, z = spot.z + Math.sin(a) * r;
      if (!blocked(x, z)) people.push({ pos: new THREE.Vector3(x, ground(x, z), z), yaw: Math.atan2(spot.x - x, spot.z - z) + (i % 3 - 1) * .8, gait: 0, type: ['modernMan', 'daura', 'modernWoman', 'kurta', 'modernMan', 'sari'][i] });
    }
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    pedestrians?.makeGroup?.(people).commit();
    state.at = { x: spot.x, y, z: spot.z };
    return true;
  }
  function buildStatue() {
    const c = westRoundabout(lanes()); if (!c) return false;
    const y = ground(c.x, c.z), root = new THREE.Group(); root.position.set(c.x, y, c.z);
    const stone = std('#a49d90', .85), dark = std('#6f6a62', .9), bronze = std('#5a4a2c', .45, .75), gilt = std('#b08a3c', .35, .85), rail = std('#2b2b2b', .5, .5);
    const m = (geo, mat, x, yy, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, yy, z); o.castShadow = true; o.receiveShadow = true; root.add(o); return o; };
    // round kerb with flowers, a stepped pedestal and the column
    m(new THREE.CylinderGeometry(c.r, c.r + .006, .012, 32), dark, 0, .006, 0);
    m(new THREE.TorusGeometry(c.r * .78, .012, 6, 32), std('#d9822b', .9), 0, .016, 0).rotation.x = Math.PI / 2;   // marigolds
    for (const [w, h, yy] of [[.085, .02, .022], [.07, .02, .042], [.05, .2, .152]]) m(new THREE.BoxGeometry(w, h, w), stone, 0, yy, 0);
    m(new THREE.BoxGeometry(.058, .012, .058), stone, 0, .258, 0);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; m(new THREE.CylinderGeometry(.0018, .0018, .03, 4), rail, Math.cos(a) * c.r * .92, .027, Math.sin(a) * c.r * .92); }
    m(new THREE.TorusGeometry(c.r * .92, .0016, 4, 40), rail, 0, .04, 0).rotation.x = Math.PI / 2;
    // the figure (about 2.2 m): legs, long court coat, sash, arms, head, plumed crown
    const f = .264;
    for (const s of [-1, 1]) m(new THREE.CylinderGeometry(.0065, .0075, .07, 10), bronze, s * .009, f + .035, 0);
    m(new THREE.CylinderGeometry(.016, .022, .085, 14), bronze, 0, f + .105, 0);
    m(new THREE.CylinderGeometry(.017, .016, .04, 14), bronze, 0, f + .165, 0);
    m(new THREE.BoxGeometry(.004, .05, .036), gilt, .006, f + .155, .01).rotation.z = .6;                         // sash
    for (const s of [-1, 1]) { const arm = m(new THREE.CylinderGeometry(.005, .0045, .07, 8), bronze, s * .022, f + .15, s > 0 ? .008 : 0); arm.rotation.z = s * .12; if (s > 0) arm.rotation.x = -.25; }
    m(new THREE.SphereGeometry(.011, 12, 10), bronze, 0, f + .198, 0);
    m(new THREE.CylinderGeometry(.012, .011, .012, 12), gilt, 0, f + .212, 0);                                   // crown
    const plume = m(new THREE.ConeGeometry(.007, .05, 8), gilt, -.004, f + .24, -.004); plume.rotation.z = .35;   // the bird-of-paradise plume
    root.rotation.y = Math.PI / 2;     // facing east, down New Road
    group.add(root); state.statue = { x: c.x, z: c.z };
    return true;
  }
  let timer = 2, busy = false, statueTries = 0;
  return {
    group, state,
    update(dt = .016) {
      if (!state.statue && lanes().length && statueTries++ < 400) buildStatue();
      if (state.done || busy || (timer -= dt) > 0) return;
      timer = 2;
      if (!building.ready() || state.tries++ > 300) return;
      busy = true;
      build().then(ok => { state.done = ok; }).catch(e => { console.warn('new road', e); group.clear(); }).finally(() => { busy = false; });
    },
  };
}
