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
  // neighbours modelled from Street View (pipeline/house/street.py), each on its city-layer footprint
  neighbours: [
    { node: 'N_south', x: 85.5, z: -245.94, length: .59, width: .8, yaw: 1.2, W: 7.1, D: 9.6, lane: 1 },
    { node: 'N_north', x: 85.88, z: -247.31, length: .51, width: .82, yaw: 1.42, W: 6.1, D: 9.8, lane: 1 },
    { node: 'N_east', x: 87.31, z: -246.69, length: .74, width: .915, yaw: -1.77, W: 8.9, D: 11.0, lane: -1, back: .13 },   // set back so its garden wall meets the lane edge
  ],
  lane: 'Saibaba Sadak',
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
export function installSamakhusi({ THREE, scene, loadGLB, ground, fetchJSON, onStreets, uNight }) {
  const uNightRef = uNight || { value: 0 };
  const A = SAMAKHUSI, group = new THREE.Group(); group.name = 'samakhusi'; scene.add(group);
  let house = null, houseLoading = null, streets = null, streetsLoading = null, neighboursLoading = null;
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

  function placeNeighbours(root) {
    root.updateMatrixWorld(true);
    for (const n of A.neighbours) {
      const src = root.getObjectByName(n.node); if (!src) continue;
      // meshopt geometry is quantized, with the dequantizing scale/offset on the node: bake it in
      const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, src.material); mesh.position.set(-n.W / 24, 0, n.D / 24);
      mesh.castShadow = true; mesh.receiveShadow = true;
      const body = new THREE.Group(); body.add(mesh);
      body.rotation.y = facingYaw(n, { x: n.x + n.lane * .9, z: n.z });
      const fy = body.rotation.y, bx = n.x - Math.sin(fy) * (n.back || 0), bz = n.z - Math.cos(fy) * (n.back || 0);
      body.position.set(bx, ground(bx, bz), bz);
      group.add(body);
    }
  }

  // Saibaba Sadak as it is: fresh asphalt with a yellow line along each edge, a narrow concrete gutter strip,
  // solar street lights on the house side, and the bundle of cables strung on poles along the far side.
  function dressLane(d) {
    const road = d.roads.find(r => r.name === A.lane); if (!road) return;
    let pts = road.pts.map(([x, y]) => ({ x, z: -y }));
    const half = (road.widthMetres || 4.5) / 24;
    // the mapped centreline runs a couple of metres off the real lane: shift it so the lane edge meets the
    // house's compound wall, which stands on the lane (Street View)
    {
      const yaw = facingYaw(A.house, { x: A.centre.x - .12, z: A.centre.z }), wall = { x: A.house.x + Math.sin(yaw) * .69, z: A.house.z + Math.cos(yaw) * .69 };
      let best = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; if (!L2) continue;
        const t = Math.max(0, Math.min(1, ((wall.x - a.x) * dx + (wall.z - a.z) * dz) / L2)), qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(wall.x - qx, wall.z - qz);
        if (!best || d < best.d) best = { d, ux: (wall.x - qx) / (d || 1), uz: (wall.z - qz) / (d || 1) };
      }
      if (best) { const k = best.d - (half + .03); pts = pts.map(p => ({ x: p.x + best.ux * k, z: p.z + best.uz * k })); }
    }
    const strip = (off, w, lift, colour, rough = .7) => {
      const pos = [], idx = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-4) continue;
        const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, steps = Math.max(1, Math.ceil(L / .1));
        for (let k = 0; k < steps; k++) {
          const t0 = k / steps, t1 = (k + 1) / steps, base = pos.length / 3;
          for (const [t, o] of [[t0, off - w / 2], [t0, off + w / 2], [t1, off + w / 2], [t1, off - w / 2]]) {
            const x = a.x + (b.x - a.x) * t + nx * o, z = a.z + (b.z - a.z) * t + nz * o;
            pos.push(x, ground(x, z) + lift, z);
          }
          idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.count && g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }   // face up
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: rough, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.receiveShadow = true; group.add(m); return m;
    };
    strip(0, half * 2 - .01, .016, 0x4a4b4e, .85);                 // the lane's own dark asphalt
    for (const side of [1, -1]) {
      strip(side * (half - .02), .014, .024, 0xe2b81f, .6);         // yellow edge line, ~15 cm
      strip(side * (half + .02), .04, .02, 0x8a877f, .95);          // concrete gutter strip
    }
    // solar street lights on the west (house) side, every ~40 m
    const steel = new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: .5, metalness: .6 }), panel = new THREE.MeshStandardMaterial({ color: 0x1b2a44, roughness: .2, metalness: .3 });
    const bulb = new THREE.ShaderMaterial({ uniforms: { uNight: uNightRef }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uNight; void main(){ gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * (0.3 + 8.0 * uNight), 1.0); }' });
    let run = 0, wireBase = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-4) continue;
      const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, nx = -uz, nz = ux;
      // which normal points to the house side (west)?
      const west = nx < 0 ? 1 : -1;
      for (let t = (3.4 - run % 3.4) % 3.4 * .1; t < L; t += .34) {
        const x = a.x + ux * t + nx * west * (half + .06), z = a.z + uz * t + nz * west * (half + .06), y = ground(x, z);
        const lamp = new THREE.Group(); lamp.position.set(x, y, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(.004, .006, .58, 6).translate(0, .29, 0), steel); lamp.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.004, .004, .1).translate(0, .55, .05), steel); lamp.add(arm);
        const pan = new THREE.Mesh(new THREE.BoxGeometry(.06, .004, .1), panel); pan.position.set(0, .6, 0); pan.rotation.x = -.5; lamp.add(pan);
        const head = new THREE.Mesh(new THREE.BoxGeometry(.03, .008, .014).translate(0, .545, .095), steel); lamp.add(head);
        const led = new THREE.Mesh(new THREE.PlaneGeometry(.026, .01).rotateX(Math.PI / 2).translate(0, .54, .095), bulb); lamp.add(led);
        lamp.rotation.y = Math.atan2(-nx * west, -nz * west);
        lamp.traverse(o => { if (o.isMesh) o.castShadow = true; });
        group.add(lamp);
      }
      // concrete poles for the cables on the east side, every ~30 m
      const east = -west;
      for (let t = .1; t < L; t += .26) wireBase.push({ x: a.x + ux * t + nx * east * (half + .045), z: a.z + uz * t + nz * east * (half + .045) });
      run += L * 10;
    }
    const conc = new THREE.MeshStandardMaterial({ color: 0x9a978e, roughness: .9 });
    const wires = [];
    wireBase.forEach((p, i) => {
      const y = ground(p.x, p.z), pole = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0065, .72, 6).translate(0, .36, 0), conc);
      pole.position.set(p.x, y, p.z); pole.castShadow = true; group.add(pole); p.y = y;
      const q = wireBase[i + 1]; if (!q) return;
      // a bundle of sagging cables between this pole and the next
      for (let k = 0; k < 8; k++) {
        const h0 = .5 + k * .025, sag = .03 + (k % 3) * .012, off = (k % 2 ? .006 : -.006);
        for (let s2 = 0; s2 < 12; s2++) {
          const t0 = s2 / 12, t1 = (s2 + 1) / 12, f = t => 4 * t * (1 - t) * sag;
          wires.push(p.x + (q.x - p.x) * t0 + off, (p.y + h0) + ((ground(q.x, q.z) + h0) - (p.y + h0)) * t0 - f(t0), p.z + (q.z - p.z) * t0,
                     p.x + (q.x - p.x) * t1 + off, (p.y + h0) + ((ground(q.x, q.z) + h0) - (p.y + h0)) * t1 - f(t1), p.z + (q.z - p.z) * t1);
        }
      }
    });
    if (wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a1a1a }))); }
  }

  // footprints of the modelled buildings (their body, not the yard) as walk colliders, world units
  function footprint(n, W, D, back = 0) {
    const yaw = facingYaw(n, { x: n.x + (n.lane ?? 1) * .9, z: n.z }), c = Math.cos(yaw), s2 = Math.sin(yaw);
    const cx = n.x - s2 * back, cz = n.z - c * back, hw = W / 24, hd = D / 24;
    // local x -> (cos, -sin), local z -> (sin, cos); the body spans local z from -hd (back) to +hd (front wall)
    const outer = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => ({ x: cx + lx * c + lz * s2, z: cz - lx * s2 + lz * c }));
    const xs = outer.map(p => p.x), zs = outer.map(p => p.z), y = ground(cx, cz);
    return { id: 'samakhusi-' + (n.node || 'house'), bounds: [Math.min(...xs), Math.min(...zs), y - .05, Math.max(...xs), Math.max(...zs), y + 1.15]   /* collision-world order: x0, z0, y0, x1, z1, y1 */, footprint: { outer } };
  }

  const api = {
    group, area: A,
    colliders() {
      return [footprint({ ...A.house, lane: 1 }, 9.2, 11.8), ...A.neighbours.map(n => footprint(n, n.W, n.D, n.back || 0))];
    },
    // city-layer buildings replaced by the models (matched by centre), plus any whose core clashes with them
    replacedIds(H, stride = 8) {
      const want = [A.house, ...A.neighbours], ids = new Set();
      for (let i = 0; i < H.length; i += stride) {
        if (Math.abs(H[i] - A.house.x) > 2 || Math.abs(H[i + 1] - A.house.z) > 2) continue;
        if (want.some(w => Math.abs(H[i] - w.x) < .02 && Math.abs(H[i + 1] - w.z) < .02)) ids.add(i / stride);
      }
      for (const r of api.clashes(H, stride)) for (let i = 0; i < H.length; i += stride) if (Math.abs(H[i] - (r.minX + .05)) < 1e-6 && Math.abs(H[i + 1] - (r.minZ + .05)) < 1e-6) ids.add(i / stride);
      return [...ids];
    },
    get house() { return house; }, get streets() { return streets; },
    // the city-layer block on the house's footprint is left out of the city render (it still blocks walking)
    hideRect: { minX: A.house.x - .15, maxX: A.house.x + .15, minZ: A.house.z - .15, maxZ: A.house.z + .15 },
    neighbourRects: A.neighbours.map(n => ({ minX: n.x - .05, maxX: n.x + .05, minZ: n.z - .05, maxZ: n.z + .05 })),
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
      streetsLoading ||= fetchJSON('data/streets-samakhusi.json').then(d => { streets = d; dressLane(d); return onStreets?.(d); }).catch(e => console.warn('samakhusi streets', e));
      neighboursLoading ||= loadGLB('assets/props/samakhusi-street.glb').then(g => placeNeighbours(g.scene)).catch(e => console.warn('samakhusi neighbours', e));
      await Promise.all([houseLoading, streetsLoading, neighboursLoading]);
      return api;
    },
    update(focus) {
      if (!neighboursLoading && near(focus, 60)) neighboursLoading = loadGLB('assets/props/samakhusi-street.glb').then(g => placeNeighbours(g.scene)).catch(e => console.warn('samakhusi neighbours', e));
      if (!houseLoading && near(focus, 60)) houseLoading = loadGLB('assets/props/samakhusi-house.glb').then(g => (house = placeHouse(g.scene))).catch(e => console.warn('samakhusi house', e));
      if (!streetsLoading && near(focus, 26)) api.ensure();
    },
  };
  return api;
}
