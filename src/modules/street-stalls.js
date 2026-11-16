// Everyday street stalls, the way Kathmandu shops in the open: offering stalls outside temples (marigold
// garlands, red powder, brass lamps), the handicraft sellers of Basantapur, and the fabric, pot and vegetable
// sellers of Asan, Indra Chowk and New Road. Each stall is about 1.7 m wide with a tarp over it, set at the
// edge of a mapped walkway (never inside a building), with a vendor beside it and sometimes a shopper.

// [lat, lon, radius (units, 1 = 12 m), kind]
export const STALL_ZONES = [
  [27.70316, 85.31295, 6, 'market'],     // New Road
  [27.70728, 85.31228, 4, 'market'],     // Asan
  [27.70602, 85.30961, 3.5, 'market'],   // Indra Chowk
  [27.70370, 85.30700, 2.6, 'curio'],    // Basantapur handicraft market
  [27.71070, 85.34834, 2.6, 'puja'],     // Pashupatinath, west gate
  [27.72139, 85.36204, 3.4, 'stupa'],    // Boudhanath kora
  [27.71494, 85.29039, 3, 'stupa'],      // Swayambhu
  [27.67141, 85.42937, 2.4, 'puja'],     // Taumadhi, Bhaktapur
  [27.70429, 85.30656, 2.2, 'puja'],     // Kathmandu Durbar Square
];

// Goods colours per kind (a stall picks one main colour and a second).
export const GOODS = {
  market: ['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#6a1b9a', '#ef6c00', '#8d6e63', '#00838f', '#d81b60'],
  curio: ['#b8860b', '#b87333', '#8b5a2b', '#c9a13b', '#7b1f1f', '#1f3a7b', '#a0522d'],
  puja: ['#ff9800', '#ffb300', '#ffc107', '#d32f2f', '#e65100', '#c9a13b'],
  stupa: ['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#ffffff', '#b8860b', '#7b1f1f'],   // prayer flags, bowls, incense
};
export const TARPS = { market: ['#1e88e5', '#e53935', '#fdd835', '#43a047', '#8e24aa'], curio: ['#6d4c41', '#c62828', '#37474f'], puja: ['#ffb300', '#e53935', '#ff7043'], stupa: ['#8d1c1c', '#f9a825', '#1e88e5'] };

// Seeded random, so stalls stay where they are between visits.
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Stall spots along walkway segments inside a zone: every ~0.36 units on alternating sides, skipping a share
// so it reads as a real street, and skipping anything a check function says is blocked.
// Distance from a point to a walkway segment.
export function segDist(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)) : 0;
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
}
export const walkNear = (w, zone) => w.pts.some((p, i) => i && segDist(zone.x, zone.z, w.pts[i - 1], p) < zone.radius);

export function planStalls(walks, zones, { spacing = .36, keep = .55, offset = .13, blocked = () => false, wallBehind = null, limit = 70, seed = 7 } = {}) {
  const out = [];
  zones.forEach((zone, zi) => {
    const r = rng(seed + zi * 97), mine = [];
    for (const w of walks) {
      const pts = w.pts;
      if (!walkNear(w, zone)) continue;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len < 1e-3) continue;
        const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
        for (let d = spacing / 2; d < len; d += spacing) {
          const x = a.x + dx * d, z = a.z + dz * d;
          if (Math.hypot(x - zone.x, z - zone.z) > zone.radius || r() > keep) continue;
          const side = r() < .5 ? -1 : 1, sx = x - dz * offset * side, sz = z + dx * offset * side;
          if (blocked(sx, sz) || mine.some(m => Math.hypot(m.x - sx, m.z - sz) < .2)) continue;
          // only against a building: something solid within ~4 m behind the stall (not out in the road)
          if (wallBehind && ![.12, .2, .28, .36].some(k => wallBehind(sx - dz * k * side, sz + dx * k * side))) continue;
          // the stall faces the walkway
          mine.push({ x: sx, z: sz, yaw: Math.atan2(dz * side, -dx * side) - Math.PI / 2, face: { x: dz * side, z: -dx * side }, kind: zone.kind, r: r() });
          if (mine.length >= limit) break;
        }
        if (mine.length >= limit) break;
      }
      if (mine.length >= limit) break;
    }
    out.push(...mine);
  });
  return out;
}

export function installStreetStalls({ THREE, scene, pedestrians, toWorld, collision }) {
  const zones = STALL_ZONES.map(([lat, lon, radius, kind]) => { const w = toWorld(lat, lon); return { x: w.x, z: w.z, radius, kind, done: false }; });
  const group = new THREE.Group(); group.name = 'street-stalls'; scene.add(group);
  let total = 0, timer = 0, lastWalks = -1;
  const std = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const mats = { table: std('#6b4a2e'), goods: std('#ffffff', .8), goods2: std('#ffffff', .6), hang: std('#ffffff', .9), tarp: new THREE.MeshStandardMaterial({ roughness: .7, side: THREE.DoubleSide }), poles: std('#444444') };
  const geos = {
    table: new THREE.BoxGeometry(.14, .062, .085).translate(0, .031, 0),
    goods: new THREE.BoxGeometry(.13, .02, .075).translate(0, .072, 0),
    goods2: new THREE.BoxGeometry(.05, .03, .04).translate(.03, .095, -.01),
    hang: new THREE.BoxGeometry(.12, .04, .004).translate(0, .14, -.042),        // garlands, flags or cloth at the back
    tarp: new THREE.BoxGeometry(.18, .004, .13).translate(0, .175, .01),
    poles: new THREE.CylinderGeometry(.0035, .0035, .175, 4).translate(.08, .0875, -.05),
  };
  const pick = (list, t) => list[Math.floor(t * list.length) % list.length];

  function buildZone(zone, zi) {
    const blocked = (x, z) => !!collision?.blocked?.(x, z, pedestrians.ground(x, z) + .05);
    const spots = planStalls(pedestrians.walks, [zone], { blocked, wallBehind: blocked, seed: 7 + zi * 31 });
    zone.done = true;
    if (!spots.length) return 0;
    const n = spots.length, meshes = {};
    for (const k of Object.keys(geos)) meshes[k] = new THREE.InstancedMesh(geos[k], mats[k], n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const people = [];
    spots.forEach((s, i) => {
      P.set(s.x, pedestrians.ground(s.x, s.z), s.z); Q.setFromAxisAngle(up, s.yaw); M.compose(P, Q, S);
      for (const m of Object.values(meshes)) m.setMatrixAt(i, M);
      meshes.goods.setColorAt(i, col.set(pick(GOODS[s.kind], s.r)));
      meshes.goods2.setColorAt(i, col.set(pick(GOODS[s.kind], (s.r * 7.3) % 1)));
      meshes.hang.setColorAt(i, col.set(pick(GOODS[s.kind], (s.r * 3.1) % 1)));
      meshes.tarp.setColorAt(i, col.set(pick(TARPS[s.kind], (s.r * 5.7) % 1)));
      // the vendor stands behind the stall facing the street; now and then a shopper in front of it
      const bx = s.x - s.face.x * .07, bz = s.z - s.face.z * .07;
      people.push({ pos: new THREE.Vector3(bx, pedestrians.ground(bx, bz), bz), yaw: Math.atan2(s.face.x, s.face.z), gait: 0 });
      if (s.r < .45) { const fx = s.x + s.face.x * .1, fz = s.z + s.face.z * .1; people.push({ pos: new THREE.Vector3(fx, pedestrians.ground(fx, fz), fz), yaw: Math.atan2(-s.face.x, -s.face.z), gait: 0 }); }
    });
    for (const m of Object.values(meshes)) { m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; group.add(m); }
    if (pedestrians.makeGroup && people.length) pedestrians.makeGroup(people).commit();
    return n;
  }
  return {
    group, zones,
    get count() { return total; },
    // Walkways arrive area by area as the valley loads; build a zone's stalls once its walkways are in.
    update(dt = .016) {
      const walks = pedestrians.walks?.length || 0;
      if (walks !== lastWalks) { lastWalks = walks; timer = .8; return; }   // wait for a batch of walkways to settle
      if (timer > 0) { timer -= dt; return; }
      zones.forEach((z, i) => {
        if (z.done) return;
        if (pedestrians.walks.some(w => walkNear(w, z))) total += buildZone(z, i);
      });
    },
  };
}
