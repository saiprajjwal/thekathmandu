// Touch controls for phones and tablets:
//  - a thumb joystick (bottom left): push up to move forward, down to go back, left/right to slide sideways;
//    the further you push, the faster you go.
//  - two small buttons to rise and descend.
//  - double-tap anywhere on the city to glide there.
// Only shown on touch screens; the camera rig reads `rig.joy` every frame.

export function setupTouchControls(rig, { pick } = {}) {
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  rig.joy = { x: 0, y: 0, up: 0 };
  if (!touch) return;

  const css = document.createElement('style');
  css.textContent = `
    .joy { position: fixed; left: 18px; bottom: calc(236px + env(safe-area-inset-bottom)); width: 116px; height: 116px; border-radius: 50%;
      background: rgba(20,18,16,.32); border: 1px solid rgba(255,255,255,.22); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      touch-action: none; z-index: 30; display: none; }
    .joy.on { display: block; }
    .joy .knob { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
      background: rgba(255,255,255,.85); box-shadow: 0 2px 10px rgba(0,0,0,.35); transition: transform .12s ease-out; }
    .joy .knob.drag { transition: none; }
    .joy .hint { position: absolute; inset: 0; color: rgba(255,255,255,.55); font: 600 10px/1 system-ui; letter-spacing: .08em; pointer-events: none; }
    .joy .hint span { position: absolute; left: 50%; transform: translateX(-50%); }
    .joy .hint .f { top: 8px; } .joy .hint .b { bottom: 8px; }
    .joy-ud { position: fixed; left: 146px; bottom: calc(246px + env(safe-area-inset-bottom)); display: none; flex-direction: column; gap: 10px; z-index: 30; }
    .joy-ud.on { display: flex; }
    .joy-ud button { width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(255,255,255,.22); background: rgba(20,18,16,.32);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); color: #fff; font-size: 18px; touch-action: none; }
  `;
  document.head.appendChild(css);
  const pad = document.createElement('div'); pad.className = 'joy';
  pad.innerHTML = '<div class="hint"><span class="f">▲</span><span class="b">▼</span></div><div class="knob"></div>';
  const knob = pad.querySelector('.knob');
  const ud = document.createElement('div'); ud.className = 'joy-ud';
  ud.innerHTML = '<button aria-label="Rise">↑</button><button aria-label="Descend">↓</button>';
  document.body.append(pad, ud);

  let id = null, cx = 0, cy = 0;
  const R = 46;
  const move = (e) => {
    let dx = e.clientX - cx, dy = e.clientY - cy; const L = Math.hypot(dx, dy);
    if (L > R) { dx *= R / L; dy *= R / L; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    rig.joy.x = dx / R; rig.joy.y = -dy / R;
  };
  pad.addEventListener('pointerdown', (e) => {
    id = e.pointerId; pad.setPointerCapture(id); knob.classList.add('drag');
    const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e);
    rig.cancelFlight(); e.preventDefault(); e.stopPropagation();
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) { move(e); e.preventDefault(); } });
  const end = (e) => { if (e.pointerId !== id) return; id = null; knob.classList.remove('drag'); knob.style.transform = ''; rig.joy.x = rig.joy.y = 0; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);

  const [upB, downB] = ud.querySelectorAll('button');
  const hold = (b, v) => {
    b.addEventListener('pointerdown', (e) => { rig.joy.up = v; b.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    const off = () => { rig.joy.up = 0; };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  };
  hold(upB, 1); hold(downB, -1);

  // double-tap to glide to a spot
  let lastTap = 0, lx = 0, ly = 0;
  rig.controls.domElement.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') return;
    const now = performance.now();
    if (now - lastTap < 320 && Math.hypot(e.clientX - lx, e.clientY - ly) < 30 && pick) {
      const p = pick(e.clientX, e.clientY);
      if (p) {
        const d = Math.max(6, Math.min(rig.camera.position.distanceTo(rig.controls.target) * 0.6, 60));
        rig.flyTo(p, { distance: d, elevation: 30, duration: 1.4 });
      }
      lastTap = 0;
    } else { lastTap = now; lx = e.clientX; ly = e.clientY; }
  });

  return {
    setVisible(v) { pad.classList.toggle('on', v); ud.classList.toggle('on', v); },
  };
}
