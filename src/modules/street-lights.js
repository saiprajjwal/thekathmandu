// Street lighting that reaches the ground: a pole under every lamp and a warm pool of light on the street
// below it, plus headlight beams on the road ahead of vehicles. Pools are additive decals whose strength
// follows the night uniform, so they cost nothing by day.
const POOL_FRAG = `uniform float uNight; uniform vec3 uColor; uniform float uGain; varying vec2 vUv;
void main(){ vec2 p = vUv * 2.0 - 1.0; float r = dot(p, p); float a = (1.0 - smoothstep(0.0, 1.0, r)); a *= a;
  gl_FragColor = vec4(uColor * a * uGain * uNight, 1.0); }`;
const POOL_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = `uniform float uNight; varying vec2 vUv;
void main(){ vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y); float side = 1.0 - smoothstep(0.15 + p.y * 0.55, 0.25 + p.y * 0.75, abs(p.x));
  float along = smoothstep(0.0, 0.12, p.y) * (1.0 - smoothstep(0.35, 1.0, p.y)); float a = side * along;
  gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a * 0.55 * uNight, 1.0); }`;

export function poolMaterial(THREE, uNight, color = [1, .72, .42], gain = .5) {
  return new THREE.ShaderMaterial({ uniforms: { uNight, uColor: { value: new THREE.Color(...color) }, uGain: { value: gain } }, vertexShader: POOL_VERT, fragmentShader: POOL_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

/** lamps: [{x, y (lamp height), z, ground, nx, nz}] where (nx, nz) points from the lamp toward the road centre. */
export function buildStreetLights(THREE, lamps, uNight) {
  const group = new THREE.Group(); group.name = 'street-lights';
  const n = lamps.length; if (!n) return group;
  const pole = new THREE.CylinderGeometry(.0035, .005, 1, 6, 1).translate(0, .5, 0);
  const arm = new THREE.BoxGeometry(.06, .004, .004).translate(.03, 0, 0);
  const metal = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: .55, metalness: .6 });
  const poles = new THREE.InstancedMesh(pole, metal, n), arms = new THREE.InstancedMesh(arm, metal, n);
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(plane, poolMaterial(THREE, uNight), n);
  // the lamp head: a housing with a bright bulb face underneath that glows (and blooms) at night
  const head = new THREE.BoxGeometry(.026, .006, .012), bulb = new THREE.PlaneGeometry(.02, .008).rotateX(Math.PI / 2).translate(0, -.0031, 0);
  const heads = new THREE.InstancedMesh(head, metal, n);
  const bulbMat = new THREE.ShaderMaterial({ uniforms: { uNight }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uNight; void main(){ gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * (0.35 + 9.0 * uNight), 1.0); }', toneMapped: true });
  const bulbs = new THREE.InstancedMesh(bulb, bulbMat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  lamps.forEach((l, i) => {
    const h = Math.max(.05, l.y - l.ground), yaw = Math.atan2(-l.nz, l.nx);
    p.set(l.x - l.nx * .055, l.ground, l.z - l.nz * .055); q.identity(); s.set(1, h, 1); poles.setMatrixAt(i, m.compose(p, q, s));
    p.set(l.x - l.nx * .055, l.y + .004, l.z - l.nz * .055); q.setFromAxisAngle(up, yaw); s.set(1, 1, 1); arms.setMatrixAt(i, m.compose(p, q, s));
    p.set(l.x + l.nx * .008, l.y + .001, l.z + l.nz * .008); heads.setMatrixAt(i, m.compose(p, q, s)); bulbs.setMatrixAt(i, m);
    const r = .5 + h * .3, cx = l.x + l.nx * .08, cz = l.z + l.nz * .08, top = l.groundAt ? Math.max(l.ground, ...[[0, 0], [r * .4, 0], [-r * .4, 0], [0, r * .4], [0, -r * .4]].map(([dx, dz]) => l.groundAt(cx + dx, cz + dz))) : l.ground;
    p.set(cx, top + .004, cz); q.identity(); s.set(r, 1, r); pools.setMatrixAt(i, m.compose(p, q, s));
  });
  for (const mesh of [poles, arms, pools, heads, bulbs]) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; group.add(mesh); }
  poles.castShadow = true; pools.renderOrder = 2;
  return group;
}

/** Headlight beams: an instanced ground decal per vehicle, placed by the traffic update. */
export function buildBeams(THREE, uNight, count) {
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5).rotateY(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ uniforms: { uNight }, vertexShader: POOL_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.InstancedMesh(plane, mat, Math.max(1, count)); mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 2;
  return mesh;
}

/** At night the few lamps nearest the camera become real point lights, so the street, facades, people and
 * vehicles around you are lit by them. A fixed number of lights (no shader recompiles); off by day. */
export function createLampLights(THREE, scene, count = 6) {
  const lights = [], group = new THREE.Group(); group.name = 'lamp-lights';
  for (let i = 0; i < count; i++) { const l = new THREE.PointLight(0xffb873, 0, 3.2, 1.6); l.castShadow = false; lights.push(l); group.add(l); }
  scene.add(group);
  let timer = 0, chosen = [];
  return {
    group,
    update(dt, cam, lampSets, night, active = true) {
      const on = active && night > .05;
      timer -= dt;
      if (on && timer <= 0) {
        timer = .4;
        const near = [];
        for (const lamps of lampSets) for (const l of lamps) { const d = (l.x - cam.x) ** 2 + (l.z - cam.z) ** 2; if (d < 36) near.push([d, l]); }
        near.sort((a, b) => a[0] - b[0]); chosen = near.slice(0, count).map(n => n[1]);
      }
      lights.forEach((light, i) => {
        const l = chosen[i];
        // lights stay in the scene once added (toggling them would recompile every material); off = zero intensity
        if (!on || !l) { light.intensity = 0; return; }
        light.position.set(l.x, l.y - .01, l.z); light.intensity = 1.5 * night;
      });
    },
  };
}
