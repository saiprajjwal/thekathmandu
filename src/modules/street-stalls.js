// Everyday street life, the way Kathmandu shops, eats and sits out in the open:
//  - offering stalls outside temples (marigold garlands, red powder, brass lamps), the handicraft sellers of
//    Basantapur, the fabric, pot and vegetable sellers of Asan, Indra Chowk and New Road, and Thamel's
//    pashmina, singing-bowl and trekking shops;
//  - street food: momo steamers, pani puri carts, chiya (tea) and coffee stalls and café parasols, each with a
//    cook and a few customers round it;
//  - prayer-flag strings across the lanes of Thamel, Asan and Boudha;
//  - people sitting on the stepped temple plinths of the Durbar Squares with their tea, as they do every day.
// Stalls stand at the edge of a mapped walkway with a building just behind (never inside one or out in the road).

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
  [27.71530, 85.31230, 5, 'thamel'],     // Thamel: pashmina, bowls, trekking gear
  [27.70345, 85.30745, 2.4, 'food'],     // Basantapur: momo, pani puri, chiya and coffee
  [27.70290, 85.30800, 1.8, 'food'],     // Freak Street (Jhochhen) cafés
  [27.70700, 85.31200, 2.6, 'food'],     // Asan street food
  [27.70250, 85.31250, 3, 'food'],       // New Road snacks
  [27.71560, 85.31180, 3.6, 'food'],     // Thamel cafés and momo
  [27.67250, 85.32480, 2, 'food'],       // Patan, Mangal Bazaar
  [27.67180, 85.42880, 1.8, 'food'],     // Bhaktapur, juju dhau and chiya
  [27.72110, 85.36180, 2.4, 'food'],     // Boudha, butter tea and momo
];

// Lanes strung with prayer flags overhead: [lat, lon, radius]
export const FLAG_ZONES = [
  [27.71530, 85.31230, 5],     // Thamel
  [27.70728, 85.31228, 2.4],   // Asan
  [27.72139, 85.36204, 3.6],   // Boudhanath
  [27.71494, 85.29039, 2.6],   // Swayambhu
];

// Stepped temple plinths where people sit: [lat, lon, radius]
export const SEAT_SITES = [
  [27.70429, 85.30656, 15],    // Kathmandu Durbar Square and Basantapur (Maju Dega, Trailokya Mohan...)
  [27.67345, 85.32504, 7],     // Patan Durbar Square
  [27.67208, 85.42813, 7],     // Bhaktapur Durbar Square
  // Nyatapola: five terraces that the walk surfaces don't include, given here as boxes from the Blender model
  // (world x, z ranges and rise above the square); nobody sits on the staircase up the west face.
  [27.67141, 85.42937, 2.2, { tiers: [[1010.26, 300.05, 1013.54, 303.33, .23], [1010.49, 300.28, 1013.31, 303.1, .46], [1010.71, 300.5, 1013.09, 302.88, .69], [1010.94, 300.73, 1012.86, 302.65, .92], [1011.16, 300.95, 1012.64, 302.43, 1.15]], exclude: [1010.1, 300.85, 1011.5, 301.85], base: 1.78, limit: 70 }],
];

// Goods colours per kind (a stall picks one main colour and a second).
export const GOODS = {
  market: ['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#6a1b9a', '#ef6c00', '#8d6e63', '#00838f', '#d81b60'],
  curio: ['#b8860b', '#b87333', '#8b5a2b', '#c9a13b', '#7b1f1f', '#1f3a7b', '#a0522d'],
  puja: ['#ff9800', '#ffb300', '#ffc107', '#d32f2f', '#e65100', '#c9a13b'],
  stupa: ['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#ffffff', '#b8860b', '#7b1f1f'],   // prayer flags, bowls, incense
  thamel: ['#8e244d', '#1b5e20', '#0d47a1', '#e65100', '#4a148c', '#b71c1c', '#c9a13b', '#006064', '#f57f17'],   // pashmina, bowls, jackets
  food: ['#f5deb3', '#e8c38a', '#ffe0b2', '#d7a86e', '#fff3e0'],     // momos, puris, glasses of tea
};
export const TARPS = {
  market: ['#1e88e5', '#e53935', '#fdd835', '#43a047', '#8e24aa'], curio: ['#6d4c41', '#c62828', '#37474f'],
  puja: ['#ffb300', '#e53935', '#ff7043'], stupa: ['#8d1c1c', '#f9a825', '#1e88e5'],
  thamel: ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#37474f'], food: ['#e53935', '#1e88e5', '#fdd835', '#ffffff', '#43a047'],
};
export const FLAG_COLOURS = ['#1565c0', '#f5f5f5', '#c62828', '#2e7d32', '#f9a825'];   // sky, air, fire, water, earth

// What a food stall is, by its random number: momo steamer, pani puri cart, chiya stall or café parasol.
export const foodVariant = r => (r < .3 ? 'momo' : r < .55 ? 'panipuri' : r < .8 ? 'chiya' : 'cafe');
export const variantFor = s => (s.kind === 'food' ? foodVariant(s.r) : 'stall');

// Seeded random, so stalls stay where they are between visits.
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Distance from a point to a walkway segment.
export function segDist(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)) : 0;
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
}
export const walkNear = (w, zone) => w.pts.some((p, i) => i && segDist(zone.x, zone.z, w.pts[i - 1], p) < zone.radius);

// Stall spots along walkway segments inside a zone: every ~0.36 units on alternating sides, skipping a share
// so it reads as a real street, and skipping anything a check function says is blocked.
export function planStalls(walks, zones, { spacing = .36, keep = .55, offset = .13, blocked = () => false, wallBehind = null, limit = 70, seed = 7, avoid = [] } = {}) {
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
          if (blocked(sx, sz) || mine.some(m => Math.hypot(m.x - sx, m.z - sz) < .2) || avoid.some(m => Math.hypot(m.x - sx, m.z - sz) < .2)) continue;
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

// Prayer-flag strings across lanes: every ~0.8 units along a walkway, a string from the wall on one side to
// the wall on the other, where both walls are close (a lane, not a wide road). Returns the string ends.
export function planFlags(walks, zone, { spacing = .5, maxHalf = .5, blocked = () => false, limit = 120 } = {}) {
  const out = [];
  for (const w of walks) {
    if (!walkNear(w, zone)) continue;
    for (let i = 0; i < w.pts.length - 1; i++) {
      const a = w.pts[i], b = w.pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 1e-3) continue;
      const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      for (let d = spacing / 2; d < len; d += spacing) {
        const x = a.x + dx * d, z = a.z + dz * d;
        if (Math.hypot(x - zone.x, z - zone.z) > zone.radius || blocked(x, z)) continue;
        const wall = side => { for (let k = .04; k <= maxHalf; k += .02) if (blocked(x - dz * k * side, z + dx * k * side)) return k - .01; return null; };
        const l = wall(1), rr = wall(-1);
        if (l === null || rr === null || l + rr < .12) continue;
        const p = { a: { x: x - dz * l, z: z + dx * l }, b: { x: x + dz * rr, z: z - dx * rr } };
        if (out.some(o => Math.hypot((o.a.x + o.b.x) / 2 - x, (o.a.z + o.b.z) / 2 - z) < spacing * .6)) continue;
        out.push(p);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

// Places to sit on stepped plinths: the outer edge of each step (a raised flat surface with a drop just
// beyond it), facing out over the drop, spaced like people who came separately or in twos.
export function planSeats(heightAt, site, { step = .05, minRise = .045, maxHeight = 1.1, spacing = .075, keep = .5, limit = 80, seed = 3 } = {}) {
  const r = rng(seed), cand = [];
  const R = site.radius, ground = site.ground ?? 0;
  for (let x = site.x - R; x <= site.x + R; x += step) for (let z = site.z - R; z <= site.z + R; z += step) {
    if (Math.hypot(x - site.x, z - site.z) > R) continue;
    const h = heightAt(x, z) - ground;
    if (h < minRise || h > maxHeight) continue;
    let best = null;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const drop = h - (heightAt(x + nx * step * 1.2, z + nz * step * 1.2) - ground);
      if (drop >= minRise * .8 && drop < .25 && (!best || drop > best.drop)) best = { drop, nx, nz };
    }
    // a flat top: the step continues a little behind the edge
    const flat = (u, v) => Math.abs(heightAt(u, v) - ground - h) < .01;
    // room to sit: the step runs on behind the edge (not a narrow ledge)
    if (best && flat(x - best.nx * step, z - best.nz * step) && flat(x - best.nx * .05, z - best.nz * .05)) cand.push({ x, z, y: h + ground, face: { x: best.nx, z: best.nz } });
  }
  // spread across every plinth in the site, not just the first ones scanned
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const out = [];
  for (const c of cand) {
    if (r() > keep || out.some(o => Math.hypot(o.x - c.x, o.z - c.z) < spacing)) continue;
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

// Height over stepped boxes [minX, minZ, maxX, maxZ, rise]: the highest box under the point, else the ground.
export const tierHeight = (tiers, ground, exclude) => (x, z) => {
  if (exclude && x >= exclude[0] && x <= exclude[2] && z >= exclude[1] && z <= exclude[3]) return ground - 1;   // never a seat here
  let h = 0;
  for (const [x0, z0, x1, z1, r] of tiers) if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && r > h) h = r;
  return ground + h;
};

const TOURIST = ['modernMan', 'modernWoman'];
const LOCAL = ['sari', 'kurta', 'daura', 'haku', 'newarMan', 'modernMan', 'modernWoman', 'sari', 'modernWoman'];

export function installStreetStalls({ THREE, scene, pedestrians, toWorld, collision, viewer = () => null }) {
  const mk = ([lat, lon, radius, kind]) => { const w = toWorld(lat, lon); return { x: w.x, z: w.z, radius, kind, done: false }; };
  const zones = STALL_ZONES.map(mk);
  const flagZones = FLAG_ZONES.map(z => ({ ...mk(z), kind: 'flags' }));
  const seatSites = SEAT_SITES.map(z => ({ ...mk(z), ...(z[3] || {}), kind: 'seats', tries: 0 }));
  const group = new THREE.Group(); group.name = 'street-stalls'; scene.add(group);
  let total = 0, flags = 0, seated = 0, timer = 0, lastWalks = -1, seatTimer = 2;
  const placed = [];
  const std = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const M = { wood: std('#6b4a2e'), tint: std('#ffffff', .8), tint2: std('#ffffff', .6), cloth: std('#ffffff', .9), tarp: new THREE.MeshStandardMaterial({ roughness: .7, side: THREE.DoubleSide }), pole: std('#444444'), steel: std('#c9ccd0', .35, .8), black: std('#2a2623', .6, .3), glass: new THREE.MeshStandardMaterial({ color: '#d9eef5', roughness: .1, transparent: true, opacity: .35 }), cart: std('#1f6fb2', .6), white: std('#f4f1ea', .5), flag: new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), brass: std('#c9a13b', .35, .7), sack: std('#b89a6a', .95), crate: std('#9c7a4c', .9), momo: std('#f3ead8', .7) };
  const B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const Cy = (r1, r2, h, x = 0, y = 0, z = 0, seg = 10) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y, z);
  // [geometry, material, colour list for per-stall tint or null]
  const PL = (w, d, x = 0, y = 0, z = 0, tilt = 0) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2 + tilt).translate(x, y, z);
  // A market stall the way they stand on New Road and Asan: a plank table on four legs with a cloth skirt, goods
  // heaped in rows on top, a back rack with things hanging from it, and a sloping tarp on bamboo poles.
  const stallParts = () => {
    const parts = [], rr = rng(11);
    for (const [lx, lz] of [[-.068, -.04], [.068, -.04], [-.068, .04], [.068, .04]]) parts.push([B(.006, .07, .006, lx, .035, lz), M.wood]);
    parts.push([B(.15, .007, .092, 0, .072), M.wood]);                                  // table top
    parts.push([B(.152, .05, .002, 0, .047, .047), M.cloth, 'goods3']);                  // skirt at the front
    parts.push([B(.002, .05, .09, -.075, .047, 0), M.cloth, 'goods3'], [B(.002, .05, .09, .075, .047, 0), M.cloth, 'goods3']);
    // goods: 3 rows of heaps, front lower than back, two goods colours with a little shade variation
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const w = .019 + rr() * .006, h = .008 + rr() * .01 + row * .006, x = -.06 + i * .024 + (rr() - .5) * .004, z = .028 - row * .028;
      const g = rr() < .4 ? new THREE.SphereGeometry(w * .62, 7, 5).scale(1, h / w * 1.4, 1).translate(x, .0755 + h * .4, z) : B(w, h, .022, x, .0755 + h / 2, z);
      parts.push([g, M.tint, (i + row) % 3 ? 'goods' : 'goods2', .8 + rr() * .4]);
    }
    // back rack: two poles and two bars, with cloth / garlands / bags hanging
    parts.push([Cy(.0025, .0025, .2, -.072, .1, -.046, 5), M.pole], [Cy(.0025, .0025, .2, .072, .1, -.046, 5), M.pole]);
    parts.push([new THREE.CylinderGeometry(.002, .002, .146, 5).rotateZ(Math.PI / 2).translate(0, .175, -.046), M.pole]);
    for (let i = 0; i < 9; i++) {
      const x = -.064 + i * .016, len = .04 + rr() * .035;
      parts.push([B(.012, len, .003, x, .175 - len / 2, -.045), M.cloth, i % 2 ? 'goods3' : 'goods', .85 + rr() * .3]);
    }
    // sloping tarp, high at the back and low at the front, with a valance strip along the front edge
    parts.push([PL(.19, .15, 0, .198, .012, -.22), M.tarp, 'tarp']);
    parts.push([B(.19, .014, .002, 0, .175, .085), M.tarp, 'tarp', .85]);
    parts.push([Cy(.002, .002, .175, -.088, .0875, .08, 4), M.pole], [Cy(.002, .002, .175, .088, .0875, .08, 4), M.pole]);
    // a sack and a crate beside the table
    parts.push([new THREE.SphereGeometry(.016, 8, 6).scale(1, 1.25, 1).translate(.092, .019, .02), M.sack]);
    parts.push([B(.03, .025, .03, -.09, .0125, .025), M.crate]);
    return parts;
  };
  const VARIANTS = {
    stall: stallParts(),
    momo: [
      [B(.12, .058, .07, 0, .029), M.wood], [B(.122, .004, .072, 0, .06), M.steel], [Cy(.017, .02, .03, -.025, .077, 0), M.black],
      [Cy(.021, .021, .013, -.025, .099, 0), M.steel], [Cy(.021, .021, .013, -.025, .113, 0), M.steel], [Cy(.021, .021, .013, -.025, .127, 0), M.steel], [Cy(.012, .021, .008, -.025, .137, 0), M.steel],
      [B(.05, .006, .04, .03, .065), M.steel], ...[0, 1, 2, 3, 4, 5].map(k => [new THREE.SphereGeometry(.0055, 6, 4).scale(1, .8, 1).translate(.014 + (k % 3) * .015, .071, -.008 + Math.floor(k / 3) * .016), M.momo]),
      [B(.16, .004, .12, 0, .175, .01), M.tarp, 'tarp'], [B(.16, .012, .002, 0, .167, .07), M.tarp, 'tarp', .85], [Cy(.0035, .0035, .175, .07, .0875, -.045, 4), M.pole], [Cy(.0035, .0035, .175, -.07, .0875, -.045, 4), M.pole],
      [B(.09, .025, .022, 0, .0125, .075), M.wood],                // bench
    ],
    panipuri: [
      [B(.11, .05, .06, 0, .05), M.cart], [new THREE.CylinderGeometry(.02, .02, .006, 12).rotateZ(Math.PI / 2).translate(.058, .02, 0), M.black], [new THREE.CylinderGeometry(.02, .02, .006, 12).rotateZ(Math.PI / 2).translate(-.058, .02, 0), M.black],
      [B(.08, .02, .04, 0, .085), M.tint, 'goods'],     // puris behind the glass
      [Cy(.012, .012, .02, .045, .085, 0), M.steel],                // the pani pot
      [Cy(.0025, .0025, .12, -.05, .12, 0, 4), M.pole], [new THREE.ConeGeometry(.07, .03, 10).translate(-.05, .19, 0), M.tarp, 'tarp'],
    ],
    chiya: [
      [B(.11, .058, .07, 0, .029), M.wood], [new THREE.SphereGeometry(.013, 10, 8).scale(1, .9, 1).translate(-.03, .072, 0), M.brass],
      [Cy(.008, .009, .02, .0, .068, .01), M.black], ...[0, 1, 2, 3, 4].map(k => [Cy(.003, .0025, .008, .018 + k * .008, .062, .015, 6), M.white]),
      [B(.1, .03, .028, 0, .015, .09), M.wood],                     // the bench in front
      [B(.15, .004, .11, 0, .17, .02), M.tarp, 'tarp'], [Cy(.0035, .0035, .17, .065, .085, -.04, 4), M.pole], [Cy(.0035, .0035, .17, -.065, .085, -.04, 4), M.pole],
    ],
    cafe: [
      [Cy(.028, .028, .006, 0, .058, 0, 14), M.white], [Cy(.004, .006, .058, 0, .029, 0, 6), M.pole],
      [Cy(.003, .003, .19, 0, .095, 0, 4), M.pole], [new THREE.ConeGeometry(.1, .035, 12).translate(0, .2, 0), M.tarp, 'tarp'],
      [Cy(.012, .012, .035, .05, .0175, .02, 8), M.wood], [Cy(.012, .012, .035, -.05, .0175, -.02, 8), M.wood],   // stools
      [B(.012, .012, .012, .008, .067, 0), M.white],                // two cups
    ],
  };
  // The panipuri cart's glass box stays its own see-through mesh; everything else in a variant is merged.
  const GLASS = { panipuri: [B(.09, .04, .05, 0, .095), M.glass] };
  const pick = (list, t) => list[Math.floor(t * list.length) % list.length];
  const colourOf = (key, s) => ({ goods: pick(GOODS[s.kind], s.r), goods2: pick(GOODS[s.kind], (s.r * 7.3) % 1), goods3: pick(GOODS[s.kind], (s.r * 3.1) % 1), tarp: pick(TARPS[s.kind], (s.r * 5.7) % 1) })[key];
  const blockedAt = (x, z) => !!collision?.blocked?.(x, z, pedestrians.ground(x, z) + .05);
  const typeFor = (kind, t) => (kind === 'thamel' || (kind === 'food' && t < .25) ? pick(TOURIST, t * 3 % 1) : pick(LOCAL, t));

  // One merged geometry per variant: each part's colour baked into vertex colours, and tinted parts marked by
  // slot (1 goods, 2 goods2, 3 goods3, 4 tarp) so every stall gets its own colours from per-instance attributes.
  const SLOTS = { goods: 1, goods2: 2, goods3: 3, tarp: 4 };
  const merged = {};
  function mergedFor(name) {
    if (merged[name]) return merged[name];
    const pos = [], nor = [], col = [], slot = [], c = new THREE.Color();
    for (const [g0, mat, tint, shadeK = 1] of VARIANTS[name]) {
      const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal;
      c.copy(tint ? new THREE.Color(1, 1, 1) : mat.color).multiplyScalar(shadeK);
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); slot.push(tint ? SLOTS[tint] : 0); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aSlot', new THREE.Float32BufferAttribute(slot, 1));
    geo.computeBoundingSphere();
    return (merged[name] = geo);
  }
  const stallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide });
  stallMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSlot; attribute vec3 iT1; attribute vec3 iT2; attribute vec3 iT3; attribute vec3 iT4;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aSlot < 0.5 ? vec3(1.0) : aSlot < 1.5 ? iT1 : aSlot < 2.5 ? iT2 : aSlot < 3.5 ? iT3 : iT4;');
  };
  stallMat.customProgramCacheKey = () => 'stall-merged';

  function addVariant(name, spots) {
    const n = spots.length; if (!n) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const geo = mergedFor(name).clone();
    const tints = [1, 2, 3, 4].map(() => new Float32Array(n * 3));
    const mesh = new THREE.InstancedMesh(geo, stallMat, n);
    spots.forEach((s, i) => {
      P.set(s.x, pedestrians.ground(s.x, s.z), s.z); q.setFromAxisAngle(up, s.yaw); m4.compose(P, q, S); mesh.setMatrixAt(i, m4);
      ['goods', 'goods2', 'goods3', 'tarp'].forEach((k, j) => { col.set(colourOf(k, s)); tints[j].set([col.r, col.g, col.b], i * 3); });
    });
    tints.forEach((t, j) => geo.setAttribute('iT' + (j + 1), new THREE.InstancedBufferAttribute(t, 3)));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.variant = name; group.add(mesh);
    for (const [g, mat] of GLASS[name] ? [GLASS[name]] : []) {
      const glass = new THREE.InstancedMesh(g, mat, n);
      for (let i = 0; i < n; i++) { mesh.getMatrixAt(i, m4); glass.setMatrixAt(i, m4); }
      glass.instanceMatrix.needsUpdate = true; group.add(glass);
    }
  }

  // The seller behind the stall, and the customers in front of it (more of them round food).
  function peopleFor(s) {
    const out = [], at = (dx, dz) => { const x = s.x + dx, z = s.z + dz; return new THREE.Vector3(x, pedestrians.ground(x, z), z); };
    const v = variantFor(s), fx = s.face.x, fz = s.face.z, sx = -fz, sz = fx;   // face and sideways
    const facing = (p, tx, tz) => Math.atan2(tx - p.x, tz - p.z);
    if (v === 'cafe') {
      for (const k of [1, -1]) { const p = at(sx * .05 * k + fx * .02 * k, sz * .05 * k + fz * .02 * k); p.y += .035; out.push({ pos: p, yaw: facing(p, s.x, s.z), gait: -1, type: typeFor(s.kind, (s.r * (k > 0 ? 11 : 13)) % 1) }); }
      return out;
    }
    const seller = at(-fx * .07, -fz * .07);
    out.push({ pos: seller, yaw: Math.atan2(fx, fz), gait: 0, type: s.kind === 'thamel' || s.kind === 'curio' ? pick(['newarMan', 'kurta', 'daura', 'modernMan'], s.r) : pick(['sari', 'kurta', 'daura', 'newarMan', 'haku'], s.r) });
    const n = s.kind === 'food' ? 2 + Math.floor(s.r * 7) % 3 : s.r < .45 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * .055, t = (s.r * (17 + i * 5)) % 1;
      if (v === 'chiya' && i < 2) { const p = at(fx * .09 + sx * spread * 1.2, fz * .09 + sz * spread * 1.2); p.y += .03; out.push({ pos: p, yaw: Math.atan2(fx, fz) + (t - .5) * .6, gait: -1, type: typeFor(s.kind, t) }); continue; }
      const p = at(fx * (.1 + t * .03) + sx * spread, fz * (.1 + t * .03) + sz * spread);
      out.push({ pos: p, yaw: facing(p, s.x, s.z) + (t - .5) * .4, gait: 0, type: typeFor(s.kind, t) });
    }
    return out;
  }

  function buildZone(zone, zi) {
    const v = viewer(), keepClear = v ? [...placed, ...[0, 1, 2, 3, 4, 5, 6].map(k => ({ x: v.x + Math.cos(k) * .1 * (k > 0), z: v.z + Math.sin(k) * .1 * (k > 0) }))] : placed;
    const spots = planStalls(pedestrians.walks, [zone], { blocked: blockedAt, wallBehind: blockedAt, seed: 7 + zi * 31, avoid: keepClear, keep: zone.kind === 'food' ? .45 : .55, limit: zone.kind === 'food' ? 26 : 70 });
    zone.done = true;
    if (!spots.length) return 0;
    placed.push(...spots);
    const by = {};
    for (const s of spots) (by[variantFor(s)] ||= []).push(s);
    for (const [name, list] of Object.entries(by)) addVariant(name, list);
    const people = spots.flatMap(peopleFor);
    if (pedestrians.makeGroup && people.length) pedestrians.makeGroup(people).commit();
    return spots.length;
  }

  function buildFlags(zone) {
    zone.done = true;
    const strings = planFlags(pedestrians.walks, zone, { blocked: blockedAt });
    const items = [];
    for (const s of strings) {
      const len = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z), n = Math.max(3, Math.round(len / .034)), yaw = Math.atan2(s.b.x - s.a.x, s.b.z - s.a.z);
      const h0 = Math.max(pedestrians.ground(s.a.x, s.a.z), pedestrians.ground(s.b.x, s.b.z)) + .36;
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, x = s.a.x + (s.b.x - s.a.x) * t, z = s.a.z + (s.b.z - s.a.z) * t;
        items.push({ x, y: h0 - Math.sin(Math.PI * t) * .05, z, yaw, c: FLAG_COLOURS[i % FLAG_COLOURS.length] });   // the string sags in the middle
      }
    }
    if (!items.length) return 0;
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.026, .03).translate(0, -.015, 0), M.flag, items.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), e = new THREE.Euler(), col = new THREE.Color();
    items.forEach((f, i) => { e.set((Math.random() - .5) * .5, f.yaw + Math.PI / 2, 0, 'YXZ'); q.setFromEuler(e); P.set(f.x, f.y, f.z); m4.compose(P, q, S); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.set(f.c)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.userData.variant = 'flags'; group.add(mesh);
    return strings.length;
  }

  function buildSeats(site, si) {
    const ground = site.base ?? (site.tiers ? Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => pedestrians.ground(site.x + a * site.radius, site.z + b * site.radius))) : pedestrians.ground(site.x, site.z));
    const surface = (x, z) => collision?.surfaceHeight ? collision.surfaceHeight(x, z) : pedestrians.ground(x, z);
    const heightAt = site.tiers ? tierHeight(site.tiers, ground, site.exclude) : surface;
    const seats = planSeats(heightAt, { ...site, ground }, { seed: 3 + si * 13, limit: site.limit ?? Math.round(site.radius * 14) });
    site.seats = seats;
    if (!seats.length) return 0;
    site.done = true;
    const people = seats.map((s, i) => {
      const t = ((i * 0.618) + si * .21) % 1, inset = .035;   // sit back from the edge, folded legs on the step, not over it
      const x = s.x - s.face.x * inset, z = s.z - s.face.z * inset;
      return { pos: new THREE.Vector3(x, heightAt(x, z) + .003, z), yaw: Math.atan2(s.face.x, s.face.z) + (t - .5) * .7, gait: -1, type: t < .3 ? pick(TOURIST, t * 3) : pick(LOCAL, t) };
    });
    if (pedestrians.makeGroup) pedestrians.makeGroup(people).commit();
    return people.length;
  }

  return {
    group, zones, flagZones, seatSites, spots: placed,
    get count() { return total; }, get flags() { return flags; }, get seated() { return seated; },
    // Walkways arrive area by area as the valley loads; build a zone's stalls once its walkways are in.
    update(dt = .016) {
      // seats need the walk surfaces (stepped plinths), which load once; retry a few times until they are in
      if ((seatTimer -= dt) <= 0) {
        seatTimer = 2;
        seatSites.forEach((s, i) => { if (!s.done && s.tries++ < 30) seated += buildSeats(s, i); });
      }
      const walks = pedestrians.walks?.length || 0;
      if (walks !== lastWalks) { lastWalks = walks; timer = .8; return; }   // wait for a batch of walkways to settle
      if (timer > 0) { timer -= dt; return; }
      // look again in a second, not every frame: until its area loads, a zone's check scans every walkway
      timer = 1;
      if (zones.every(z => z.done) && flagZones.every(z => z.done)) timer = 1e9;
      zones.forEach((z, i) => { if (!z.done && pedestrians.walks.some(w => walkNear(w, z))) total += buildZone(z, i); });
      flagZones.forEach(z => { if (!z.done && pedestrians.walks.some(w => walkNear(w, z))) flags += buildFlags(z); });
    },
  };
}
