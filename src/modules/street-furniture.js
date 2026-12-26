// What makes a street look used: zebra crossings and traffic lights at the junctions of the bigger roads,
// red-and-white bollards on the corners, billboards on steel frames, motorbikes and scooters parked in rows
// along the kerb, and litter in the gutter. Built per district from its traffic lanes (1 unit = 12 m).

export const ADS = [
  ['YAK NOODLES', 'तातो तातो, मिठो मिठो', '#d32f2f', '#ffeb3b'],
  ['HIMAL TEA', 'हरेक बिहानको साथी', '#1b5e20', '#fff8e1'],
  ['PEAK MOBILE 5G', 'Faster than the Himalayan wind', '#0d47a1', '#ffffff'],
  ['NAMASTE PAINTS', 'घरलाई नयाँ रंग', '#ff6f00', '#ffffff'],
  ['SHERPA BANK', 'तपाईंको भरोसा, हाम्रो प्रतिबद्धता', '#4a148c', '#ffd54f'],
  ['MOMO KING', 'Kathmandu\'s favourite since 1998', '#b71c1c', '#ffffff'],
  ['GURANS SCOOTERS', 'शहरको सजिलो सवारी', '#00695c', '#ffffff'],
  ['RARA MINERAL WATER', 'शुद्ध हिमाली पानी', '#0277bd', '#e1f5fe'],
];

function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Junctions: lane end points shared by three or more arms. Each arm carries its outward direction and width.
export function findJunctions(lanes, { snap = .02 } = {}) {
  const nodes = new Map();
  const key = p => Math.round(p.x / snap) + ',' + Math.round(p.z / snap);
  for (const l of lanes) {
    const pts = l.p || l.points; if (!pts || pts.length < 2) continue;
    const width = (l.widthMetres || (l.w >= 3 ? 7 : l.w >= 2 ? 5.5 : 4)) / 12;
    for (const [a, b] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) {
      const k = key(a), len = Math.hypot(b.x - a.x, b.z - a.z); if (len < 1e-4) continue;
      if (!nodes.has(k)) nodes.set(k, { x: a.x, z: a.z, arms: [] });
      const n = nodes.get(k);
      // one arm per direction (lanes can be split into many short pieces along a road)
      const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      if (!n.arms.some(r => r.dx * dx + r.dz * dz > .95)) n.arms.push({ dx, dz, width, len, lane: l });
    }
  }
  return [...nodes.values()].filter(n => n.arms.length >= 3).map(n => ({ ...n, maxWidth: Math.max(...n.arms.map(a => a.width)) }));
}

function adAtlas(THREE) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  const W = 512, H = 256, DEVA = '"Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI",sans-serif';
  ADS.forEach(([title, line, bg, fg], i) => {
    const x = (i % 4) * W, y = Math.floor(i / 4) * H;
    const gr = g.createLinearGradient(x, y, x + W, y + H); gr.addColorStop(0, bg); gr.addColorStop(1, '#111'); g.fillStyle = gr; g.fillRect(x, y, W, H);
    g.fillStyle = fg; g.globalAlpha = .18; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + W * (.7 + k * .05), y + H * .5, H * (.2 + k * .12), 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'left'; g.font = `900 ${H * .26}px "Helvetica Neue",Arial,sans-serif`;
    let s = H * .26; while (g.measureText(title).width > W * .86 && s > 20) { s -= 4; g.font = `900 ${s}px "Helvetica Neue",Arial,sans-serif`; }
    g.fillText(title, x + W * .07, y + H * .45);
    g.font = `600 ${H * .11}px ${DEVA}`; g.fillText(line, x + W * .07, y + H * .68, W * .86);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + W * .07, y + H * .78, W * .3, H * .07);
    g.fillStyle = bg; g.font = `700 ${H * .05}px Arial,sans-serif`; g.fillText('www.' + title.toLowerCase().replace(/[^a-z]/g, '') + '.com.np', x + W * .08, y + H * .835);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function installStreetFurniture({ THREE, scene, uNight, loadParked }) {
  const zones = new Map();
  const uTime = { value: 0 };
  const std = (color, r = .7, m = 0) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m });
  const M = {
    paint: new THREE.MeshStandardMaterial({ color: 0xe6e3da, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    steel: std(0x2f3336, .5, .6), grey: std(0x7d8084, .6, .4), vc: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }),
  };
  let ads = null;
  const adMat = () => (M.ad ||= new THREE.MeshStandardMaterial({ map: (ads ||= adAtlas(THREE)), roughness: .55, emissive: 0xffffff, emissiveMap: ads, emissiveIntensity: 0 }));
  // traffic signal lamps: red / amber / green, timed by uTime with a phase per arm
  const lampMat = colour => new THREE.ShaderMaterial({
    uniforms: { uTime, uNight },
    vertexShader: 'attribute float aPhase; varying float vPhase; void main(){ vPhase = aPhase; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uNight; varying float vPhase;
      void main(){ float t = mod(uTime + vPhase * 15.0, 30.0); float on = ${colour === 0 ? 'step(15.0, t)' : colour === 1 ? 'step(12.0, t) * step(t, 15.0)' : 'step(t, 12.0)'};
        vec3 c = ${colour === 0 ? 'vec3(1.0, 0.08, 0.04)' : colour === 1 ? 'vec3(1.0, 0.55, 0.05)' : 'vec3(0.1, 1.0, 0.45)'};
        gl_FragColor = vec4(c * mix(0.06, 2.5 + 5.0 * uNight, on), 1.0); }` });
  const lamps = [0, 1, 2].map(lampMat);
  const disc = new THREE.CircleGeometry(.0028, 12);

  function build(id, lanes, height, blocked) {
    const r = rnd(id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    const group = new THREE.Group(); group.name = 'street-furniture:' + id;
    const junctions = findJunctions(lanes).filter(j => j.maxWidth >= 6 / 12), crossingsAt = junctions.filter(j => j.maxWidth >= 8 / 12);
    const stripes = [], poles = [], heads = [], lampAt = [[], [], []], bollards = [], boards = [];
    const free = (x, z) => !blocked(x, z, height(x, z) + .05);
    for (const j of junctions) {
      const big = j.maxWidth >= 9 / 12;
      const zebra = j.maxWidth >= 8 / 12;
      j.arms.forEach((a, ai) => {
        if (a.width < 5.5 / 12 || a.len < .15) return;
        const d0 = j.maxWidth / 2 + .1, px = -a.dz, pz = a.dx, half = a.width / 2;
        // zebra stripes: 50 cm bars every metre across the arm, 3 m long
        if (zebra && a.width >= 7 / 12) for (let s = -half + .03; s <= half - .03; s += .083) {
          const x = j.x + a.dx * d0 + px * s, z = j.z + a.dz * d0 + pz * s;
          stripes.push({ x, z, y: height(x, z) + .0015, yaw: Math.atan2(a.dx, a.dz) });
        }
        // a signal on the near-side kerb of each arm of a big junction, facing the oncoming traffic
        if (big) {
          const x = j.x + a.dx * (d0 + .04) - px * (half + .025), z = j.z + a.dz * (d0 + .04) - pz * (half + .025);
          if (free(x, z)) {
            const y = height(x, z), yaw = Math.atan2(a.dx, a.dz);
            poles.push({ x, y, z, yaw }); heads.push({ x, y: y + .3, z, yaw });
            [0, 1, 2].forEach(k => lampAt[k].push({ x: x + a.dx * .0042, y: y + .3 + (1 - k) * .0068, z: z + a.dz * .0042, yaw, phase: ai % 2 }));
          }
        }
        // bollards along the corners of the big junctions
        if (big) for (let k = 0; k < 4; k++) {
          const t = d0 - .02 - k * .045, x = j.x + a.dx * t + px * (half + .012), z = j.z + a.dz * t + pz * (half + .012);
          if (free(x, z)) bollards.push({ x, y: height(x, z), z });
        }
      });
      // a billboard on one corner of the big junctions
      if (big && r() < .7 && j.arms.length) {
        const a = j.arms[Math.floor(r() * j.arms.length)], px = -a.dz, pz = a.dx, off = a.width / 2 + .09;
        const x = j.x + a.dx * (j.maxWidth / 2 + .2) + px * off, z = j.z + a.dz * (j.maxWidth / 2 + .2) + pz * off;
        if (free(x, z) && free(x + a.dx * .25, z + a.dz * .25) && free(x - a.dx * .25, z - a.dz * .25)) boards.push({ x, y: height(x, z), z, yaw: Math.atan2(-px, -pz), ad: Math.floor(r() * ADS.length) });
      }
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const inst = (geo, mat, list, f) => {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((o, i) => { f ? f(o, m4) : (q.setFromAxisAngle(up, o.yaw || 0), m4.compose(P.set(o.x, o.y, o.z), q, S)); mesh.setMatrixAt(i, m4); });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.receiveShadow = true; group.add(mesh); return mesh;
    };
    inst(new THREE.PlaneGeometry(.042, .25).rotateX(-Math.PI / 2), M.paint, stripes);
    inst(new THREE.CylinderGeometry(.0018, .0024, .32, 6).translate(0, .16, 0), M.steel, poles).castShadow = true;
    const head = inst(new THREE.BoxGeometry(.008, .024, .007), M.steel, heads); head && (head.castShadow = true);
    lamps.forEach((mat, k) => {
      const mesh = inst(disc, mat, lampAt[k]);
      if (mesh) mesh.geometry = disc.clone(), mesh.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(lampAt[k].map(o => o.phase)), 1));
    });
    // bollards: white-red-white posts (vertex colours), 1 m tall
    {
      const b = new THREE.CylinderGeometry(.0028, .0032, .085, 8, 3).translate(0, .0425, 0), col = [], P2 = b.attributes.position;
      for (let i = 0; i < P2.count; i++) { const y = P2.getY(i); const red = y > .03 && y < .06; col.push(...(red ? [.75, .06, .05] : [.92, .92, .9])); }
      b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      inst(b, M.vc, bollards);
    }
    // billboards: two steel legs, a frame and the printed face, lit at night
    if (boards.length) {
      const legs = [], faces = [];
      for (const o of boards) { const sx = Math.cos(o.yaw), sz = -Math.sin(o.yaw); for (const k of [-1, 1]) legs.push({ x: o.x + sx * k * .17, y: o.y, z: o.z + sz * k * .17 }); faces.push(o); }
      inst(new THREE.CylinderGeometry(.006, .007, .46, 6).translate(0, .23, 0), M.steel, legs).castShadow = true;
      inst(new THREE.BoxGeometry(.52, .27, .012).translate(0, .6, -.008), M.steel, faces).castShadow = true;
      const faceGeo = new THREE.PlaneGeometry(.5, .25).translate(0, .6, 0), uv = faceGeo.attributes.uv, mesh = new THREE.InstancedMesh(faceGeo, adMat(), faces.length);
      faceGeo.setAttribute('aAd', new THREE.InstancedBufferAttribute(new Float32Array(faces.map(o => o.ad)), 1));
      mesh.material.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAd;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (uv + vec2(mod(aAd, 4.0), 1.0 - floor(aAd / 4.0))) / vec2(4.0, 2.0);\n#ifdef USE_EMISSIVEMAP\nvEmissiveMapUv = vMapUv;\n#endif');
      };
      mesh.material.customProgramCacheKey = () => 'billboard-atlas';
      faces.forEach((o, i) => { q.setFromAxisAngle(up, o.yaw); m4.compose(P.set(o.x, o.y, o.z), q, S); mesh.setMatrixAt(i, m4); });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); group.add(mesh); M.adFaces = true;
      void uv;
    }
    // litter in the gutter and parked two-wheelers along the kerb of ordinary streets
    const litter = [], parked = [];
    const nearJunction = (x, z) => junctions.some(j => Math.hypot(j.x - x, j.z - z) < j.maxWidth / 2 + .3);
    for (const l of lanes) {
      const pts = l.p || l.points; if (!pts) continue;
      const width = (l.widthMetres || (l.w >= 3 ? 7 : l.w >= 2 ? 5.5 : 4)) / 12, half = width / 2;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z); if (len < 1e-3) continue;
        const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len, px = -dz, pz = dx;
        for (let s = 0; s < len; s += .035) if (litter.length < 12000 && r() < .1) {
          const side = r() < .5 ? 1 : -1, off = half - .004 - r() * .01, x = a.x + dx * s + px * off * side, z = a.z + dz * s + pz * off * side;
          litter.push({ x, y: height(x, z) + .0006, z, yaw: r() * 6.28, c: r() });
        }
        if (width < 4.5 / 12 || width > 14 / 12) continue;
        // two-wheelers parked in rows against the shop fronts: from the lane edge, find the building line and
        // park just in front of it, nose out toward the street
        for (let s = .05; s < len - .05 && parked.length < 600; s += .45) {
          if (r() > .35) continue;
          const side = r() < .5 ? 1 : -1, n = 3 + Math.floor(r() * 5), ang = (r() < .5 ? 1 : -1) * (.9 + r() * .3);
          for (let k = 0; k < n && s + k * .068 < len; k++) {
            const t = s + k * .068, cx = a.x + dx * t, cz = a.z + dz * t;
            let wall = null;
            for (let o = half + .02; o <= half + .4; o += .02) if (!free(cx + px * o * side, cz + pz * o * side)) { wall = o; break; }
            if (wall === null || wall - half < .1) continue;                // no frontage close by, or no room to park
            const off = wall - .045, x = cx + px * off * side, z = cz + pz * off * side;
            if (nearJunction(x, z) || !free(x, z)) continue;
            const fx = -px * side, fz = -pz * side, yaw = Math.atan2(-fz, fx) + ang * .5 + (r() - .5) * .2;
            parked.push({ x, y: height(x, z), z, yaw, model: Math.floor(r() * 8), lean: .1 + r() * .05 });
          }
        }
      }
    }
    if (litter.length) {
      const g = new THREE.PlaneGeometry(.006, .004).rotateX(-Math.PI / 2), mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), litter.length), c = new THREE.Color();
      const pal = ['#e8e4d8', '#c62828', '#1565c0', '#2e2e2e', '#f9a825', '#9e9e9e', '#6d4c41', '#ffffff'];
      litter.forEach((o, i) => { q.setFromAxisAngle(up, o.yaw); const sc = .6 + o.c * 1.2; m4.compose(P.set(o.x, o.y, o.z), q, S.set(sc, 1, sc)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, c.set(pal[Math.floor(o.c * 97) % pal.length])); });
      S.set(1, 1, 1); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere(); group.add(mesh);
    }
    if (parked.length && loadParked) loadParked().then(models => {
      if (!zones.has(id) || zones.get(id) !== group) return;
      const by = {};
      parked.forEach(o => (by[o.model] ||= []).push(o));
      const e = new THREE.Euler();
      for (const [k, list] of Object.entries(by)) {
        const src = models[k % models.length]; if (!src) continue;
        const mesh = new THREE.InstancedMesh(src.geometry, src.material, list.length);
        list.forEach((o, i) => { e.set(o.lean, o.yaw, 0, 'YXZ'); q.setFromEuler(e); m4.compose(P.set(o.x, o.y, o.z), q, S); mesh.setMatrixAt(i, m4); });
        mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.shared = true; group.add(mesh);
      }
    });
    scene.add(group);
    void crossingsAt; group.userData.summary = { junctions: junctions.length, crossings: stripes.length, signals: poles.length, bollards: bollards.length, billboards: boards.length, parked: parked.length, litter: litter.length };
    return group;
  }

  return {
    zones,
    get spots() { const out = []; for (const g of zones.values()) for (const o of g.userData.parked || []) out.push({ x: o.x, z: o.z, r: .09 }); return out; },
    addZone(id, lanes, height, blocked) { this.removeZone(id); const g = build(id, lanes, height, blocked); zones.set(id, g); return g.userData.summary; },
    removeZone(id) {
      const g = zones.get(id); if (!g) return; zones.delete(id); scene.remove(g);
      g.traverse(o => { if (!o.isInstancedMesh) return; o.dispose?.(); if (!o.userData.shared && o.geometry !== disc) o.geometry.dispose(); });
    },
    update(dt) { uTime.value += dt; if (M.ad) M.ad.emissiveIntensity = .9 * uNight.value; },
  };
}
