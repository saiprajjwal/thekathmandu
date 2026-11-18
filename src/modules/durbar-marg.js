// Durbar Marg (दरबारमार्ग), the "King's Way": Kathmandu's smartest street, running north to the gate of
// Narayanhiti Palace. Brand boutiques, cafés and fast food line both sides (Pizza Hut and KFC, Himalayan Java,
// Levi's, Puma, Woodland, Samsung Plaza...), the pavements are tree-lined, and at night the shopfronts glow.
// Shop names and points are from OpenStreetMap (city-places.json); each sign goes on the existing building at
// that point, on the side facing Durbar Marg, at shop level above a lit display window. Nothing is built where
// no building stands. Trees and lamps line both pavements where they are clear of buildings.
import { findFacade, buildingTopAt } from './venue-signs.js';

// [lat, lon, name, style]
export const DM_SHOPS = [
  [27.71086, 85.31728, 'Pizza Hut', 'fast'],
  [27.71082, 85.31727, 'KFC', 'fast'],
  [27.70991, 85.31703, 'Himalayan Java', 'cafe'],
  [27.70989, 85.31811, 'Bakery Cafe', 'cafe'],
  [27.71133, 85.31737, 'The Coffee Shop', 'cafe'],
  [27.71221, 85.31740, 'Little Italy', 'dine'],
  [27.71282, 85.31750, 'Mezze by Roadhouse', 'dine'],
  [27.71210, 85.31746, 'Trisara', 'dine'],
  [27.71176, 85.31741, 'Naulo', 'dine'],
  [27.71256, 85.31750, 'Royal Ostrich Thai', 'dine'],
  [27.70998, 85.31706, 'Bata', 'fashion'],
  [27.71003, 85.31707, 'Woodland', 'fashion'],
  [27.70973, 85.31707, 'PUMA', 'fashion'],
  [27.71258, 85.31793, 'PUMA', 'fashion'],
  [27.71286, 85.31796, "Levi's", 'fashion'],
  [27.71274, 85.31755, 'U.S. Polo Assn.', 'fashion'],
  [27.71255, 85.31791, 'Van Heusen', 'fashion'],
  [27.71219, 85.31784, 'Bossini', 'fashion'],
  [27.71005, 85.31763, 'Clarks · Reebok', 'fashion'],
  [27.71008, 85.31762, 'Lee', 'fashion'],
  [27.70965, 85.31736, 'John Players', 'fashion'],
  [27.70973, 85.31756, 'ZARA', 'fashion'],
  [27.71246, 85.31795, 'Big Apple', 'fashion'],
  [27.71128, 85.31795, 'Marigold Jewellers', 'jewel'],
  [27.71111, 85.31771, 'Samsung Plaza', 'tech'],
  [27.71304, 85.31760, 'Ncell', 'tech'],
  [27.71022, 85.31759, 'Thomas Cook', 'travel'],
];

export const DM_STYLE = {
  fast: { bg: '#c8102e', fg: '#ffffff' },
  cafe: { bg: '#3e2723', fg: '#f3e5c8' },
  dine: { bg: '#1b1b1b', fg: '#e6c77a' },
  fashion: { bg: '#111111', fg: '#ffffff' },
  jewel: { bg: '#5c0f1f', fg: '#e8c870' },
  tech: { bg: '#0b3d91', fg: '#ffffff' },
  travel: { bg: '#00695c', fg: '#ffffff' },
};

// Durbar Marg's own stretch: the street segments named Durbar Marg between its south end and the palace gate.
export const DM_EXTENT = { south: 27.7088, north: 27.7134 };

// Where a new sign may go on a facade: slid sideways along the facade from any sign already there.
export function freeSlot(f, taken, { gap = .34, tries = 6 } = {}) {
  const tx = -f.nz, tz = f.nx;
  for (let i = 0; i < tries; i++) {
    const k = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * gap, x = f.x + tx * k, z = f.z + tz * k;
    if (!taken.some(t => Math.hypot(t.x - x, t.z - z) < gap * .95)) return { x, z };
  }
  return null;
}

function canvasSign(THREE, text, style) {
  const st = DM_STYLE[style] || DM_STYLE.fashion, c = document.createElement('canvas'); c.width = 768; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = st.bg; g.fillRect(0, 0, 768, 128);
  g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const serif = style === 'dine' || style === 'jewel' || style === 'cafe';
  let size = 76; const font = s => `${serif ? '600' : '800'} ${s}px ${serif ? 'Georgia, "Times New Roman", serif' : '"Helvetica Neue", Arial, sans-serif'}`;
  g.font = font(size); const w = g.measureText(text).width; if (w > 700) { size *= 700 / w; g.font = font(size); }
  g.fillText(text, 384, 68);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return map;
}
// A lit shop window: warm light, a display shelf line and a few shapes of goods.
function windowTexture(THREE, seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#fff3d6'); grd.addColorStop(1, '#d9b98a'); g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 7; i++) { g.fillStyle = `hsl(${Math.floor(r() * 360)},45%,${30 + r() * 30}%)`; const x = 12 + i * 34, h = 30 + r() * 50; g.fillRect(x, 118 - h, 22, h); }
  g.fillStyle = 'rgba(40,30,20,.6)'; g.fillRect(0, 118, 256, 10);
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 128); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 128); g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}

export function installDurbarMarg({ THREE, scene, toWorld, ground, collision, roads, lanes, loadTree }) {
  const group = new THREE.Group(); group.name = 'durbar-marg'; scene.add(group);
  const shops = DM_SHOPS.map(([lat, lon, name, style]) => { const w = toWorld(lat, lon); return { x: w.x, z: w.z, name, style, done: false, tries: 0 }; });
  const south = toWorld(DM_EXTENT.south, 85.3175).z, north = toWorld(DM_EXTENT.north, 85.3175).z;
  const taken = [], state = { shops: 0, trees: 0, lamps: 0, avenue: false, tries: 0 };
  const C = () => collision();
  const isBuilding = (x, z) => buildingTopAt(C(), x, z) !== null;
  // Durbar Marg's own segments, nearest to a point
  const dmSegs = () => lanes().filter(l => l.name === 'Durbar Marg' && l.p.every(p => p.z <= Math.max(south, north) + .5 && p.z >= Math.min(south, north) - .5));
  const nearestOn = (segs, x, z, reach = 2.5) => {
    let best = null, bd = reach;
    for (const l of segs) for (let i = 1; i < l.p.length; i++) {
      const a = l.p[i - 1], b = l.p[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)) : 0, qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(qx - x, qz - z);
      if (d < bd) { bd = d; best = { x: qx, z: qz }; }
    }
    return best;
  };

  function buildShop(s) {
    const street = nearestOn(dmSegs(), s.x, s.z) || nearestOn(roads(s.x, s.z).map(r => ({ p: r.pts })), s.x, s.z);
    const f = findFacade(s.x, s.z, isBuilding, street, { search: .5 });
    if (!f) return false;
    const slot = freeSlot(f, taken); if (!slot) return true;      // facade full: skip quietly
    const y0 = ground(slot.x, slot.z), map = canvasSign(THREE, s.name, s.style), w = .3, h = .05;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .5, roughness: .5 }));
    sign.position.set(slot.x + f.nx * .014, y0 + .255, slot.z + f.nz * .014); sign.rotation.y = f.yaw; sign.userData.shop = s.name;
    const wm = windowTexture(THREE, taken.length + 1);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * .92, .17), new THREE.MeshStandardMaterial({ map: wm, emissiveMap: wm, emissive: 0xffffff, emissiveIntensity: .35, roughness: .15, metalness: .1 }));
    win.position.set(slot.x + f.nx * .011, y0 + .115, slot.z + f.nz * .011); win.rotation.y = f.yaw;
    // a slim canopy over the window, in the sign's colour
    const can = new THREE.Mesh(new THREE.BoxGeometry(w, .006, .04), new THREE.MeshStandardMaterial({ color: DM_STYLE[s.style]?.bg || '#111', roughness: .5 }));
    can.position.set(slot.x + f.nx * .03, y0 + .215, slot.z + f.nz * .03); can.rotation.y = f.yaw;
    group.add(sign, win, can); taken.push(slot); s.at = slot; state.shops++;
    return true;
  }

  // Tree-lined pavements and paired lanterns on both sides of the street.
  async function buildAvenue() {
    const segs = dmSegs(); if (!segs.length) return false;
    const spots = [];
    for (const l of segs) for (let i = 1; i < l.p.length; i++) {
      const a = l.p[i - 1], b = l.p[i], len = Math.hypot(b.x - a.x, b.z - a.z); if (len < .05) continue;
      const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, half = (l.widthMetres || 9) / 24 + .09;
      for (let d = .3; d < len; d += .55) for (const side of [-1, 1]) {
        const x = a.x + ux * d - uz * half * side, z = a.z + uz * d + ux * half * side;
        if (isBuilding(x, z) || spots.some(p => Math.hypot(p.x - x, p.z - z) < .4)) continue;
        // keep off the carriageway of any Durbar Marg lane
        if (nearestOn(segs, x, z, half - .02)) continue;
        spots.push({ x, z, k: spots.length });
      }
    }
    if (!spots.length) return false;
    const lampSpots = spots.filter(p => p.k % 2 === 0), treeSpots = spots.filter(p => p.k % 2 === 1);
    // lanterns: black poles with a cross arm and two warm glass lanterns
    const iron = new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: .4, metalness: .6 }), glow = new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffcf70', emissiveIntensity: 1.1, roughness: .3 });
    const parts = [[new THREE.CylinderGeometry(.005, .008, .34, 8).translate(0, .17, 0), iron], [new THREE.BoxGeometry(.09, .006, .006).translate(0, .33, 0), iron], [new THREE.BoxGeometry(.018, .028, .018).translate(-.042, .31, 0), glow], [new THREE.BoxGeometry(.018, .028, .018).translate(.042, .31, 0), glow], [new THREE.CylinderGeometry(.014, .014, .02, 8).translate(0, .01, 0), iron]];
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    for (const [geo, mat] of parts) {
      const m = new THREE.InstancedMesh(geo, mat, lampSpots.length);
      lampSpots.forEach((p, i) => { P.set(p.x, ground(p.x, p.z), p.z); q.setFromAxisAngle(up, (i % 4) * Math.PI / 2); M.compose(P, q, S); m.setMatrixAt(i, M); });
      m.instanceMatrix.needsUpdate = true; m.castShadow = true; group.add(m);
    }
    state.lamps = lampSpots.length;
    // street trees, in a ring of stone
    try {
      const src = await loadTree(), box = new THREE.Box3().setFromObject(src), h = box.max.y - box.min.y || 1, k = .62 / h;
      const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .05, .015, 16).translate(0, .0075, 0), new THREE.MeshStandardMaterial({ color: '#9b958a', roughness: .9 }), treeSpots.length);
      treeSpots.forEach((p, i) => {
        const t = src.clone(true), y = ground(p.x, p.z); t.scale.setScalar(k * (.9 + (i % 3) * .08)); t.position.set(p.x, y - box.min.y * k, p.z); t.rotation.y = i * 2.4;
        t.traverse(o => { if (o.isMesh) { o.castShadow = true; const m = o.material; if (/Leaf/i.test(m?.name || '')) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; } } });
        group.add(t); P.set(p.x, y, p.z); M.compose(P, q.identity(), S); ring.setMatrixAt(i, M);
      });
      ring.instanceMatrix.needsUpdate = true; group.add(ring);
      state.trees = treeSpots.length;
    } catch (e) { console.warn('durbar marg trees', e); }
    return true;
  }

  let timer = 2, busy = false;
  return {
    group, shops, state,
    update(dt = .016) {
      if ((timer -= dt) > 0 || busy) return;
      timer = 2;
      if (!C()?.chunkGrid || !lanes().length) return;
      for (const s of shops) if (!s.done && s.tries++ < 200) s.done = buildShop(s);
      if (!state.avenue && state.tries++ < 200) { busy = true; buildAvenue().then(ok => { state.avenue = ok; }).catch(e => console.warn('durbar marg', e)).finally(() => { busy = false; }); }
    },
  };
}
