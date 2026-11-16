// Name signs on the city's well-known malls and cinemas, the way Bishal Bazaar and Civil Mall carry theirs:
// each sign goes on the existing building at the venue's mapped point, on the facade facing the street,
// just under the roofline. Points are from OpenStreetMap (city-places.json) unless marked approximate.
// No building is invented: if no building stands at the point, the venue gets no sign.

// [lat, lon, sign text, kind]
export const VENUES = [
  // New Road, Sundhara and Tripureshwor
  [27.7015283, 85.3129522, 'THE KATHMANDU MALL', 'mall'],
  [27.7018187, 85.3104195, "PEOPLE'S PLAZA", 'mall'],
  [27.7036099, 85.3105271, 'KESHA PLAZA', 'mall'],
  [27.7035932, 85.3079670, 'BASANTPUR PLAZA', 'mall'],
  [27.6981225, 85.3130367, 'CHINA TOWN SHOPPING CENTER', 'mall'],
  [27.6978851, 85.3129584, 'CIVIL TRADE CENTRE', 'mall'],
  [27.6941718, 85.3132270, 'UNITED WORLD TRADE CENTRE', 'mall'],
  [27.6942138, 85.3128937, 'BHAT-BHATENI', 'super'],
  [27.6920262, 85.3161443, 'BLUEBIRD MALL', 'mall'],
  [27.6944412, 85.3229310, 'BABAR MAHAL REVISITED', 'mall'],
  // Durbar Marg, Kamaladi and Kamalpokhari
  [27.7106301, 85.3178588, 'SHERPA MALL', 'mall'],
  [27.7103737, 85.3176291, 'TIMES SQUARE MALL', 'mall'],
  [27.7099614, 85.3191834, 'RISING MALL', 'mall'],
  [27.7098167, 85.3186838, "Q'S CINEMAS", 'cinema'],
  [27.7134656, 85.3216874, 'QFX JAI NEPAL', 'cinema'],
  [27.7092116, 85.3156292, 'BISHWA JYOTI CINEPLEX', 'cinema'],
  [27.7095119, 85.3265756, 'CITY CENTRE', 'mall'],
  [27.7096113, 85.3267190, 'BIG MOVIES', 'cinema'],
  [27.7091975, 85.3252656, 'QFX KUMARI', 'cinema'],
  [27.7069505, 85.3230445, 'STAR MALL', 'mall'],
  // Thamel
  [27.7155632, 85.3132654, 'CHHAYA CENTER', 'mall'],
  [27.7154084, 85.3134458, 'QFX CHHAYA CINEMA', 'cinema'],
  // Naxal
  [27.7186018, 85.3311523, 'BHAT-BHATENI SUPERMARKET', 'super'],
  // Pulchowk, Lalitpur (approximate point)
  [27.6776, 85.3165, 'LABIM MALL', 'mall'],
  [27.6774, 85.3167, 'QFX LABIM', 'cinema'],
];

export const SIGN_STYLE = {
  mall: { bg: '#20262b', fg: '#efe9d8', rule: '#c9a13b' },
  cinema: { bg: '#8e1414', fg: '#ffffff', rule: '#ffd54f' },
  super: { bg: '#f2c230', fg: '#1d2a5a', rule: '#c62828' },
};

// The facade of the building at a point: the nearest solid spot to the point, then outward toward the
// street (the nearest walkway point) until open air. Returns where the facade is and which way it faces.
export function findFacade(px, pz, blocked, street, { search = .45, step = .03 } = {}) {
  let core = null, best = Infinity;
  for (let dx = -search; dx <= search + 1e-9; dx += step) for (let dz = -search; dz <= search + 1e-9; dz += step) {
    const d = Math.hypot(dx, dz);
    if (d < best && d <= search && blocked(px + dx, pz + dz)) { best = d; core = { x: px + dx, z: pz + dz }; }
  }
  if (!core) return null;
  // no mapped road near (a mall set back in its own compound): face the most open side instead
  if (!street) {
    let open = null;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      let t = 0; while (t < 4 && blocked(core.x + dx * t, core.z + dz * t)) t += .02;
      if (t >= 4) continue;
      let run = 0; while (run < 1.2 && !blocked(core.x + dx * (t + run), core.z + dz * (t + run))) run += .05;
      if (run >= .3 && (!open || t - run * .2 < open.score)) open = { score: t - run * .2, x: core.x + dx * (t + 1), z: core.z + dz * (t + 1) };
    }
    if (!open) return null;
    street = open;
  }
  let nx = street.x - core.x, nz = street.z - core.z;
  const L = Math.hypot(nx, nz); if (L < 1e-6) return null;
  nx /= L; nz /= L;
  for (let t = 0; t < 4; t += .01) {
    const x = core.x + nx * t, z = core.z + nz * t;
    if (!blocked(x, z)) return { x, z, nx, nz, core, yaw: Math.atan2(nx, nz) };
  }
  return null;
}

// The top of whatever building stands at a point (a mapped city block or a detailed model), or null.
// Uses the collision world's own building index, so walk-mask "no entry" areas don't count as buildings.
export function buildingTopAt(C, x, z) {
  if (!C) return null;
  let top = null;
  for (const item of C.detailedGrid?.get(Math.floor(x / 4) + ',' + Math.floor(z / 4)) || []) {
    const b = item.bounds;
    if (x > b[0] && x < b[3] && z > b[1] && z < b[4] && b[5] - b[2] > .1) top = Math.max(top ?? -Infinity, b[5]);
  }
  const H = C.city?.H;
  if (H && C.chunkGrid) for (const i of C.buildingCandidates(x, z)) {
    const k = i * 8, w = H[k + 2], d = H[k + 3]; if (w <= 0 || d <= 0) continue;
    const dx = x - H[k], dz = z - H[k + 1], c = Math.cos(H[k + 4]), s = Math.sin(H[k + 4]);
    if (Math.abs(c * dx - s * dz) < w / 2 && Math.abs(s * dx + c * dz) < d / 2) top = Math.max(top ?? -Infinity, H[k + 6] + H[k + 5]);
  }
  return top;
}

// How tall the building is just inside a facade: climb until open air.
export function roofHeight(x, z, ground, blockedAt, { max = 8, step = .02 } = {}) {
  let top = null;
  for (let y = ground + .05; y < ground + max; y += step) { if (blockedAt(x, z, y)) top = y; else if (top !== null) break; }
  return top;
}

function signTexture(THREE, text, kind) {
  const st = SIGN_STYLE[kind] || SIGN_STYLE.mall, c = document.createElement('canvas');
  c.width = 1024; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = st.bg; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = st.rule; g.fillRect(0, 0, 1024, 8); g.fillRect(0, 152, 1024, 8);
  g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 92; g.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`;
  const w = g.measureText(text).width; if (w > 960) { size *= 960 / w; g.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`; }
  g.fillText(text, 512, 84);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { map, aspect: Math.min(1024, g.measureText(text).width + 120) / 160 };
}

export function installVenueSigns({ THREE, scene, toWorld, collision, ground, roads }) {
  const group = new THREE.Group(); group.name = 'venue-signs'; scene.add(group);
  const items = VENUES.map(([lat, lon, text, kind]) => { const w = toWorld(lat, lon); return { x: w.x, z: w.z, text, kind, done: false, tries: 0 }; });
  const placed = [];
  let timer = 1.5;
  const nearestWalk = (x, z) => {
    let best = null, bd = 2.5;
    for (const w of roads(x, z)) for (let i = 1; i < w.pts.length; i++) {
      const a = w.pts[i - 1], b = w.pts[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)) : 0, qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(qx - x, qz - z);
      if (d < bd) { bd = d; best = { x: qx, z: qz }; }
    }
    return best;
  };
  function build(v) {
    const g0 = ground(v.x, v.z), C = collision(), blocked = (x, z) => buildingTopAt(C, x, z) !== null;
    const f = findFacade(v.x, v.z, blocked, nearestWalk(v.x, v.z), { search: .9 });
    if (!f) return false;
    const top = buildingTopAt(C, f.x - f.nx * .03, f.z - f.nz * .03);
    if (top === null || top - g0 < .15) return false;      // not a shopping building, just a wall or a shed
    // two signs for one building (a mall and its cinema): stack the second below the first
    const twin = placed.filter(p => Math.hypot(p.x - f.x, p.z - f.z) < .35).length;
    const { map, aspect } = signTexture(THREE, v.text, v.kind), h = v.kind === 'cinema' ? .075 : .085, w = Math.min(h * aspect, 1.6);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: .55, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .25 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(f.x + f.nx * .012, top - .06 - twin * .11, f.z + f.nz * .012);
    mesh.rotation.y = f.yaw; mesh.userData.venue = v.text; group.add(mesh);
    placed.push({ x: f.x, z: f.z });
    v.sign = { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, top };
    return true;
  }
  return {
    group, items,
    get count() { return items.filter(v => v.sign).length; },
    update(dt = .016) {
      if ((timer -= dt) > 0) return;
      timer = 2;
      if (!collision()?.chunkGrid) return;
      for (const v of items) if (!v.done && v.tries++ < 300) v.done = build(v);
    },
  };
}
