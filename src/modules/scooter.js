// Riding a scooter through Kathmandu, as half the city does: when walking in scooter gear you sit a little
// lower, see your own handlebars, mirrors and speedometer, lean into the turns, and hear a small two-stroke
// engine rise and fall with your speed.

export const SCOOTER = { gear: 4, eye: .118, walkEye: .15, maxLean: .16 };

// How far to lean for a turn: turning rate (radians a second) times speed, capped.
export function leanFor(turnRate, speed, max = SCOOTER.maxLean) {
  return Math.max(-max, Math.min(max, -turnRate * speed * .035)) + 0;
}
// Engine note for a speed in m/s: idles near 48 Hz, climbs with speed, with a gear change every 14 km/h.
export function engineHz(speed) {
  const kmh = speed * 3.6, gearSpan = 14, inGear = (kmh % gearSpan) / gearSpan;
  return 48 + Math.min(kmh, 60) * .9 + inGear * 28;
}

function dialTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const draw = kmh => {
    const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
    g.fillStyle = '#111'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 54, Math.PI * .8, Math.PI * 2.2); g.stroke();
    const a = Math.PI * .8 + Math.min(kmh, 60) / 60 * Math.PI * 1.4;
    g.strokeStyle = '#ff6a3d'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(Math.round(kmh)), 64, 100);
    g.font = '600 12px system-ui, sans-serif'; g.fillStyle = '#aaa'; g.fillText('km/h', 64, 116);
    map.needsUpdate = true;
  };
  draw(0);
  return { map, draw };
}

export function installScooter({ THREE, scene, camera, rig, audio }) {
  if (!camera.parent) scene.add(camera);                    // so what the camera carries is drawn
  const cockpit = new THREE.Group(); cockpit.name = 'scooter-cockpit'; cockpit.visible = false; camera.add(cockpit);
  // always drawn over the street, like your own hands are
  const mat = (color, rough = .5, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, depthTest: false });
  const body = mat('#b3261e', .35, .1), black = mat('#1a1a1a', .6), chrome = mat('#cfd3d6', .2, .9), glass = mat('#9fd3ff', .1, .3);
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.renderOrder = 999; cockpit.add(o); return o; };
  // handlebar, grips, headset with the speedometer, mirrors on stalks, front panel; laid out to sit along the
  // bottom of a 42° view (the camera's field), the way you see your own bars when riding
  add(new THREE.CylinderGeometry(.0008, .0008, .062, 10), chrome, 0, -.0205, -.06, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(.0013, .0013, .01, 10), black, s * .029, -.0205, -.06, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(.00035, .00035, .009, 6), chrome, s * .024, -.016, -.061, 0, 0, s * .4);
    add(new THREE.CircleGeometry(.0019, 18), glass, s * .027, -.0115, -.0615, -.1, s * -.25, 0);
    add(new THREE.RingGeometry(.0019, .0023, 18), black, s * .027, -.0115, -.0614, -.1, s * -.25, 0);
  }
  add(new THREE.BoxGeometry(.014, .004, .008), body, 0, -.0225, -.059, -.3);
  const dial = dialTexture(THREE);
  add(new THREE.CircleGeometry(.0027, 24), new THREE.MeshBasicMaterial({ map: dial.map, depthTest: false, transparent: true }), 0, -.0205, -.0575, -.55);
  add(new THREE.BoxGeometry(.036, .014, .005), body, 0, -.031, -.066, -.35);          // the front panel below
  cockpit.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });

  let on = false, last = null, lastYaw = null, lean = 0, speed = 0, dialT = 0, engine = null;
  const fwd = new THREE.Vector3();
  function startEngine() {
    const ctx = audio?.ctx, out = audio?.master; if (!ctx || !out || engine) return;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.value = 0;
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); o.start(); o2.start();
    engine = { o, o2, lp, g, ctx };
  }
  function setEngine(level, hz) {
    if (!engine) return;
    const t = engine.ctx.currentTime;
    engine.o.frequency.setTargetAtTime(hz, t, .12); engine.o2.frequency.setTargetAtTime(hz * .5, t, .12);
    engine.lp.frequency.setTargetAtTime(380 + hz * 4, t, .2); engine.g.gain.setTargetAtTime(level, t, .15);
  }
  return {
    cockpit,
    get riding() { return on; },
    update(dt = .016) {
      const riding = !!rig.walkMode && (rig.walkGear || 1) >= SCOOTER.gear;
      if (riding !== on) {
        on = riding; cockpit.visible = on; rig.eyeHeight = on ? SCOOTER.eye : SCOOTER.walkEye;
        if (on) startEngine(); else setEngine(0, 48);
        last = null; lastYaw = null; lean = 0;
      }
      if (!on || dt <= 0) return;
      const p = camera.position;
      if (last) { const v = Math.hypot(p.x - last.x, p.z - last.z) * 12 / dt; speed += (Math.min(v, 30) - speed) * Math.min(1, dt * 4); }
      last = { x: p.x, z: p.z };
      camera.getWorldDirection(fwd); const yaw = Math.atan2(fwd.x, fwd.z);
      let turn = 0; if (lastYaw !== null) { let d = yaw - lastYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); turn = d / dt; }
      lastYaw = yaw;
      lean += (leanFor(turn, speed) - lean) * Math.min(1, dt * 5);
      camera.rotateZ(lean);
      // a gentle road judder that grows with speed
      cockpit.position.y = Math.sin(performance.now() * .045) * .00025 * Math.min(1, speed / 8);
      if ((dialT -= dt) <= 0) { dialT = .2; dial.draw(speed * 3.6); }
      setEngine(audio?.enabled ? .022 + Math.min(speed / 12, 1) * .03 : 0, engineHz(speed));
    },
  };
}
