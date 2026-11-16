// Falcha (फल्चा) bus stops. Since 2024 Kathmandu Metropolitan City has been turning bus stops into
// traditional-style falchas: an open shelter on carved timber posts under a tiered, pagoda-style tiled roof,
// with rows of benches inside (the first at Bijulibazaar, May 2024; about two dozen done by early 2026).
// We put one at each of the valley's busiest stops, on the walkway edge with its back to the buildings and
// open to the road, with a name board and people waiting. Points are approximate stop locations placed on the named road (checked against the mapped streets); each shelter
// is snapped to the nearest mapped walkway and skipped if it would stand inside a building.

// [lat, lon, Nepali name, English name]
export const BUS_STOPS = [
  [27.70600, 85.31405, 'रत्नपार्क', 'Ratnapark'],          // Kanti Path at Ratna Park
  [27.70820, 85.31440, 'जमल', 'Jamal'],                    // Kanti Path just south of the Jamal footbridge
  [27.70040, 85.31200, 'सुन्धारा', 'Sundhara'],
  [27.70580, 85.31950, 'बागबजार', 'Bagbazar'],
  [27.70450, 85.32255, 'पुतलीसडक', 'Putalisadak'],
  [27.70790, 85.31950, 'कमलादी', 'Kamaladi'],
  [27.71340, 85.31875, 'दरबारमार्ग', 'Durbar Marg'],       // OSM node 4824360524
  [27.69420, 85.31414, 'त्रिपुरेश्वर', 'Tripureshwor'],     // south end of Kanti Path
  [27.69900, 85.31760, 'भद्रकाली', 'Bhadrakali'],
  [27.69500, 85.32070, 'माइतीघर', 'Maitighar'],
  [27.71690, 85.31580, 'लैनचौर', 'Lainchaur'],
  [27.69052, 85.32811, 'बिजुलीबजार', 'Bijulibazaar'],     // the first falcha bus stop (2024)
  [27.71692, 85.33037, 'टंगाल', 'Tangal'],                 // OSM node 1898593311
  [27.66700, 85.32330, 'लगनखेल', 'Lagankhel'],
  [27.67300, 85.31400, 'जावलाखेल', 'Jawalakhel'],
  [27.67810, 85.31640, 'पुल्चोक', 'Pulchowk'],
];

export const PHALCHA = { length: .44, depth: .18, posts: 4, eave: .2, plinth: .014 };   // ~5.3 m × 2.2 m, eaves at 2.4 m

// Where a shelter goes: on the nearest walkway within reach, set back from its centre line toward the side
// with buildings (so the open front faces the road), long side along the walkway. null if nothing fits.
export function placeStop(px, pz, walks, blocked, { reach = .9, back = .1, kerb = .02 } = {}) {
  let best = null;
  for (const w of walks) for (let i = 1; i < w.pts.length; i++) {
    const a = w.pts[i - 1], b = w.pts[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    if (L2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / L2)), x = a.x + dx * t, z = a.z + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < reach && (!best || d < best.d)) { const L = Math.sqrt(L2); best = { d, x, z, ux: dx / L, uz: dz / L, half: w.half || 0 }; }
  }
  if (!best) return null;
  const { x, z, ux, uz } = best, setBack = best.half ? best.half + PHALCHA.depth / 2 + kerb : back, sideOf = s => { let n = 0; for (let k = (best.half || 0) + .1; k <= (best.half || 0) + .7; k += .05) if (blocked(x - uz * k * s, z + ux * k * s)) n++; return n; };
  const pref = sideOf(1) >= sideOf(-1) ? 1 : -1;               // the side with buildings is the back
  const { length: Lh, depth: D } = PHALCHA;
  // on a road, stand just past the kerb; on a walkway, a little back from its centre line. If a building is
  // in the way, slide along the street a little, then try the other side.
  for (const s of [pref, -pref]) for (const slide of [0, .15, -.15, .3, -.3, .45, -.45, .6, -.6]) {
    const cx = x + ux * slide - uz * setBack * s, cz = z + uz * slide + ux * setBack * s;
    if ([[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]].some(([a, b]) => blocked(cx + ux * Lh * a - uz * D * b * s, cz + uz * Lh * a + ux * D * b * s))) continue;
    const fx = uz * s, fz = -ux * s;                              // the open front faces the road
    return { x: cx, z: cz, yaw: Math.atan2(fx, fz), face: { x: fx, z: fz }, along: { x: ux, z: uz } };
  }
  return null;
}

function boardTexture(THREE, ne, en) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#3b2216'; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#c9a13b'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
  g.fillStyle = '#f3e6c8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 46px "Noto Sans Devanagari", "Mukta", sans-serif'; g.fillText(`${ne} बस बिसौनी`, 256, 48, 480);
  g.font = '600 30px "Helvetica Neue", Arial, sans-serif'; g.fillText(`${en.toUpperCase()} BUS STOP`, 256, 98, 480);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}

export function installBusPhalchas({ THREE, scene, toWorld, building, ground, roads, pedestrians }) {
  const group = new THREE.Group(); group.name = 'bus-phalchas'; scene.add(group);
  const stops = BUS_STOPS.map(([lat, lon, ne, en]) => { const w = toWorld(lat, lon); return { x: w.x, z: w.z, ne, en, done: false, tries: 0 }; });
  const { length: L, depth: D, eave: E, plinth: P } = PHALCHA;
  const std = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const M = { brick: std('#9a4b34', .9), stone: std('#8d8a83', .9), wood: std('#4a2c1a', .7), carved: std('#5b3420', .65), tile: std('#5e2f22', .85), gold: std('#d4a63a', .35, .8), bench: std('#6d4a30', .7) };
  const B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  // a hipped roof tier: a square frustum stretched to the shelter's footprint
  const roof = (w, d, h, y, top = .45) => new THREE.CylinderGeometry(top, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(w / 1.414, h, d / 1.414).translate(0, y + h / 2, 0);
  const parts = [
    [B(L + .02, P, D + .02, 0, P / 2), M.stone],                       // stone plinth
    [B(L + .03, .004, D + .03, 0, .002), M.brick],                      // brick apron
    [B(L, .014, .012, 0, E + .007, D / 2 - .006), M.carved],            // front beam
    [B(L, .014, .012, 0, E + .007, -D / 2 + .006), M.carved],           // back beam
    [B(.012, .014, D, -L / 2 + .006, E + .007, 0), M.carved], [B(.012, .014, D, L / 2 - .006, E + .007, 0), M.carved],
    [roof(L + .14, D + .14, .055, E + .014), M.tile],                   // the wide lower roof
    [B(L * .55, .03, D * .55, 0, E + .085), M.wood],                    // the upper tier's drum
    [roof(L * .7, D * .7, .045, E + .1, .12), M.tile],                  // the upper roof
    [new THREE.ConeGeometry(.01, .04, 8).translate(0, E + .165, 0), M.gold],   // gajur finial
    [B(L - .05, .007, .03, 0, .042, -D / 2 + .035), M.bench], [B(L - .05, .007, .03, 0, .042, .01), M.bench],   // two rows of benches
    [B(L - .05, .03, .005, 0, .06, -D / 2 + .02), M.bench],             // back rest
  ];
  // carved posts with bracket capitals, front and back, and a diagonal strut under the eave from each
  for (const zSide of [1, -1]) for (let i = 0; i < PHALCHA.posts; i++) {
    const x = -L / 2 + .012 + i * (L - .024) / (PHALCHA.posts - 1), z = zSide * (D / 2 - .008);
    parts.push([B(.012, E - P, .012, x, P + (E - P) / 2, z), M.wood]);
    parts.push([B(.032, .008, .014, x, E - .004, z), M.carved]);
    parts.push([B(.006, .07, .006, 0, 0, 0).rotateX(zSide * .75).translate(x, E - .02, z + zSide * .025), M.carved]);
  }
  for (const xs of [-1, 0, 1]) for (const zSide of [1, -1]) parts.push([B(.008, .01, .01, xs * .06, .042 - .025, zSide === 1 ? .01 : -D / 2 + .035), M.bench]);   // bench legs
  // merge parts by material into one instanced mesh each
  const byMat = new Map();
  for (const [geo, mat] of parts) { if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat).push(geo); }
  const merged = [...byMat].map(([mat, geos]) => [mergeGeos(THREE, geos), mat]);

  function build(s) {
    const blocked = (x, z) => building(x, z) !== null;
    const p = placeStop(s.x, s.z, roads(s.x, s.z), blocked, { reach: 1.2 });
    if (!p) return false;
    const y = ground(p.x, p.z), obj = new THREE.Group();
    for (const [geo, mat] of merged) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; obj.add(m); }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), new THREE.MeshStandardMaterial({ map: boardTexture(THREE, s.ne, s.en), roughness: .6 }));
    board.position.set(0, E - .03, D / 2 + .002); obj.add(board);
    obj.position.set(p.x, y, p.z); obj.rotation.y = p.yaw; obj.userData.stop = s.en; group.add(obj);
    // people waiting: some sitting on the benches, a couple standing at the kerb looking for their bus
    const people = [], n = 3 + Math.floor(Math.random() * 4), loc = (ax, az) => ({ x: p.x + p.along.x * ax + p.face.x * az, z: p.z + p.along.z * ax + p.face.z * az });
    for (let i = 0; i < n; i++) {
      const sit = i < n - 2, t = (i + .5) / n, q = sit ? loc((t - .5) * (L - .08), i % 2 ? -D / 2 + .035 : .01) : loc((t - .5) * L, D / 2 + .05);
      people.push({ pos: new THREE.Vector3(q.x, y + (sit ? .045 + P : 0), q.z), yaw: Math.atan2(p.face.x, p.face.z) + (Math.random() - .5) * (sit ? .5 : 1.4), gait: sit ? -1 : 0, type: ['modernMan', 'modernWoman', 'kurta', 'sari', 'modernWoman', 'daura'][i % 6] });
    }
    pedestrians?.makeGroup?.(people).commit();
    s.at = p;
    return true;
  }
  let timer = 2;
  return {
    group, stops,
    get count() { return stops.filter(s => s.at).length; },
    update(dt = .016) {
      if ((timer -= dt) > 0) return;
      timer = 2;
      if (!building.ready()) return;
      for (const s of stops) if (!s.done && s.tries++ < 300) s.done = build(s);
    },
  };
}

// Join several geometries into one (positions, normals, uvs), so a whole shelter is a few draw calls.
function mergeGeos(THREE, geos) {
  const parts = geos.map(g => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of parts) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
