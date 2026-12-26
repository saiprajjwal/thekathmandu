// Samakhusi, north Kathmandu: a neighbourhood outside the hand-built districts, brought to street level. Its lanes
// come from the valley road layer (data/streets-samakhusi.json), so traffic, people, lamps and street furniture run
// there like in the districts; and one house on Saibaba Sadak is modelled from Street View (May 2024) in place of
// the generic city block that stood on its footprint (pipeline/house).

export const SAMAKHUSI = {
  id: 'samakhusi', name: 'Samakhusi',
  centre: { x: 86.74, z: -246.23 },            // Saibaba Sadak, at the Street View point
  radius: 18,
  // the city-layer building the model replaces: centre, length/width (units) and yaw, from city-lod
  house: { x: 85.75, z: -246.69, length: .768, width: .981, yaw: 1.298 },
};

// Which way the house faces: of the building's two short-side normals (either yaw convention), the one pointing
// at the lane. Returns the rotation about Y that turns the model's front (+Z) to that direction.
export function facingYaw(house, lane) {
  const want = Math.atan2(lane.x - house.x, lane.z - house.z);
  let best = null;
  for (const s of [1, -1]) for (const k of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
    const a = s * house.yaw + k, dx = Math.cos(a), dz = Math.sin(a), yaw = Math.atan2(dx, dz);
    const diff = Math.abs(Math.atan2(Math.sin(yaw - want), Math.cos(yaw - want)));
    if (!best || diff < best.diff) best = { yaw, diff };
  }
  return best.diff < .5 ? best.yaw : want;
}

/**
 * loadGLB(url) -> gltf; ground(x, z) -> height; onStreets(data) is called once with the street data when the
 * camera first comes near (the app adds traffic, walkers, lamps and furniture from it).
 */
export function installSamakhusi({ THREE, scene, loadGLB, ground, fetchJSON, onStreets }) {
  const A = SAMAKHUSI, group = new THREE.Group(); group.name = 'samakhusi'; scene.add(group);
  let house = null, houseLoading = null, streets = null, streetsLoading = null;
  const near = (p, r) => Math.hypot(p.x - A.centre.x, p.z - A.centre.z) < r;

  function placeHouse(root) {
    // model: metres/12, front wall at z = 0 facing +Z, body x 0..9.2, depth z 0..-11.8 (Blender y -> -z)
    const body = new THREE.Group(); root.position.set(-9.2 / 24, 0, 11.8 / 24); body.add(root);
    const lane = { x: A.centre.x - .12, z: A.centre.z };
    body.rotation.y = facingYaw(A.house, lane);
    body.position.set(A.house.x, ground(A.house.x, A.house.z), A.house.z);
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = .5; } });
    group.add(body);
    return body;
  }

  const api = {
    group, area: A,
    get house() { return house; }, get streets() { return streets; },
    // the city-layer block on the house's footprint is left out of the city render (it still blocks walking)
    hideRect: { minX: A.house.x - .15, maxX: A.house.x + .15, minZ: A.house.z - .15, maxZ: A.house.z + .15 },
    // city-layer neighbours whose core would stand inside the modelled house or its compound (OSM footprints are a
    // few metres off): left out too, so nothing pokes through the walls. H: city-lod [x, z, length, width, yaw, ...]
    clashes(H, stride = 8) {
      const yaw = facingYaw(A.house, { x: A.centre.x - .12, z: A.centre.z }), xl = [Math.cos(yaw), -Math.sin(yaw)], zl = [Math.sin(yaw), Math.cos(yaw)];
      const out = [];
      for (let i = 0; i < H.length; i += stride) {
        const dx = H[i] - A.house.x, dz = H[i + 1] - A.house.z;
        if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5 || (Math.abs(dx) < .02 && Math.abs(dz) < .02) || !H[i + 2]) continue;
        const lx = dx * xl[0] + dz * xl[1], lz = dx * zl[0] + dz * zl[1], r = Math.min(H[i + 2], H[i + 3]) * .45;
        // model footprint: x -0.41..0.44 (facade), z -0.49..0.69 (back wall to the compound wall on the lane)
        const cx = Math.max(-.41, Math.min(.44, lx)), cz = Math.max(-.49, Math.min(.69, lz));
        if (Math.hypot(lx - cx, lz - cz) < r) out.push({ minX: H[i] - .05, maxX: H[i] + .05, minZ: H[i + 1] - .05, maxZ: H[i + 1] + .05 });
      }
      return out;
    },
    async ensure() {
      houseLoading ||= loadGLB('assets/props/samakhusi-house.glb').then(g => (house = placeHouse(g.scene))).catch(e => console.warn('samakhusi house', e));
      streetsLoading ||= fetchJSON('data/streets-samakhusi.json').then(d => { streets = d; return onStreets?.(d); }).catch(e => console.warn('samakhusi streets', e));
      await Promise.all([houseLoading, streetsLoading]);
      return api;
    },
    update(focus) {
      if (!houseLoading && near(focus, 60)) houseLoading = loadGLB('assets/props/samakhusi-house.glb').then(g => (house = placeHouse(g.scene))).catch(e => console.warn('samakhusi house', e));
      if (!streetsLoading && near(focus, 26)) api.ensure();
    },
  };
  return api;
}
