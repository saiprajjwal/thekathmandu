// Photo mode: hide everything but the view, frame it (screen, square or story), take the picture straight from
// the 3D view (no labels or buttons), add a postcard border if wanted, then save it or share it from the phone.
const SHAPES = { screen: null, square: 1, story: 9 / 16 };

// The largest centered crop of a w×h image at a width/height ratio.
export function cropFor(w, h, ratio) {
  if (!ratio) return { sx: 0, sy: 0, sw: w, sh: h };
  if (w / h > ratio) { const sw = Math.round(h * ratio); return { sx: Math.round((w - sw) / 2), sy: 0, sw, sh: h }; }
  const sh = Math.round(w / ratio); return { sx: 0, sy: Math.round((h - sh) / 2), sw: w, sh };
}

export function placeName(app) {
  const t = app.rig.controls.target;
  let best = null, bd = 30;
  for (const l of app.landmarks?.list || []) { const d = l.position ? Math.hypot(l.position.x - t.x, l.position.z - t.z) : 1e9; if (d < bd) { bd = d; best = l; } }
  return best?.name || document.querySelector('#zone-name')?.textContent?.trim() || 'Kathmandu Valley';
}

export function installPhotoMode(app, store) {
  let frame = 'postcard', shape = 'screen', open = false, lastUrl = null;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'icon-btn photo-btn'; btn.title = 'Photo mode';
  btn.innerHTML = '<span aria-hidden="true">📷</span><span class="lbl">Photo</span>';
  const tools = document.querySelector('.top-tools') || document.querySelector('#topbar');
  tools.querySelector('.walk-btn') ? tools.querySelector('.walk-btn').after(btn) : tools.prepend(btn);

  const guide = document.createElement('div'); guide.className = 'photo-guide'; guide.hidden = true; document.body.append(guide);
  const bar = document.createElement('section');
  bar.className = 'photo-bar'; bar.hidden = true; bar.setAttribute('aria-label', 'Photo mode');
  bar.innerHTML = `<div class="pm-group" role="group" aria-label="Shape">
      <button data-shape="screen" aria-pressed="true">Screen</button><button data-shape="square" aria-pressed="false">Square</button><button data-shape="story" aria-pressed="false">Story</button></div>
    <div class="pm-group" role="group" aria-label="Frame">
      <button data-frame="postcard" aria-pressed="true">Postcard</button><button data-frame="clean" aria-pressed="false">Clean</button></div>
    <button class="pm-shoot" type="button">📸 Take photo</button>
    <button class="pm-close" type="button" aria-label="Leave photo mode">✕</button>
    <p class="pm-hint">Drag to frame your shot. Labels and buttons are left out of the photo.</p>`;
  document.body.append(bar);
  const sheet = document.createElement('dialog');
  sheet.className = 'photo-sheet';
  sheet.innerHTML = `<img alt="Your photo of Kathmandu"><div class="ps-row"><button type="button" class="ps-save">Save photo</button><button type="button" class="ps-share" hidden>Share…</button><button type="button" class="ps-back">Take another</button></div>`;
  document.body.append(sheet);

  const pressed = (sel, attr, value) => bar.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === value)));
  const drawGuide = () => {
    const r = SHAPES[shape]; guide.hidden = !open || !r;
    if (!r) return;
    const c = cropFor(innerWidth, innerHeight, r);
    Object.assign(guide.style, { left: c.sx + 'px', top: c.sy + 'px', width: c.sw + 'px', height: c.sh + 'px' });
  };
  bar.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { shape = b.dataset.shape; pressed('[data-shape]', 'shape', shape); drawGuide(); });
  bar.querySelectorAll('[data-frame]').forEach(b => b.onclick = () => { frame = b.dataset.frame; pressed('[data-frame]', 'frame', frame); });
  addEventListener('resize', drawGuide);

  function enter() { open = true; document.body.classList.add('photo-mode'); bar.hidden = false; app.rig.autoOrbit = 0; drawGuide(); }
  function leave() { open = false; document.body.classList.remove('photo-mode'); bar.hidden = true; guide.hidden = true; if (sheet.open) sheet.close(); }
  btn.onclick = () => open ? leave() : enter();
  bar.querySelector('.pm-close').onclick = leave;
  addEventListener('keydown', e => { if (e.key === 'Escape' && open && !sheet.open) leave(); });

  // The view is only readable right after it is drawn, so take it in the frame event that follows the render.
  const grab = () => new Promise(resolve => { const off = store.on('frame', () => { off(); const src = app.renderer.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); resolve(c); }); });

  async function shoot() {
    const view = await grab();
    const { sx, sy, sw, sh } = cropFor(view.width, view.height, SHAPES[shape]);
    const name = placeName(app), post = frame === 'postcard';
    const pad = post ? Math.round(Math.min(sw, sh) * .035) : 0, band = post ? Math.round(Math.min(sw, sh) * .16) : 0;
    const out = document.createElement('canvas'); out.width = sw + pad * 2; out.height = sh + pad * 2 + band;
    const g = out.getContext('2d');
    g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, out.width, out.height);
    g.drawImage(view, sx, sy, sw, sh, pad, pad, sw, sh);
    if (post) {
      const u = band / 100, x = pad, y = pad + sh;
      g.fillStyle = '#2a1f14'; g.textBaseline = 'middle';
      g.font = `600 ${Math.round(34 * u)}px "Cormorant Garamond", Georgia, serif`; g.fillText(name, x + 6 * u, y + band * .42, sw * .7);
      g.fillStyle = '#8a7a66'; g.font = `500 ${Math.round(15 * u)}px system-ui, -apple-system, sans-serif`;
      const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      g.fillText(`Explore Kathmandu in 3D · ${day}`, x + 6 * u, y + band * .74, sw * .7);
      g.fillStyle = '#c2862c'; g.fillRect(out.width - pad - 46 * u, y + band * .3, 40 * u, 3 * u);   // a small gold rule
    }
    const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', .92));
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);
    const file = typeof File === 'function' ? new File([blob], `kathmandu-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`, { type: 'image/jpeg' }) : null;
    sheet.querySelector('img').src = lastUrl;
    const share = sheet.querySelector('.ps-share');
    share.hidden = !(file && navigator.canShare?.({ files: [file] }));
    share.onclick = () => navigator.share({ files: [file], title: name }).catch(() => {});
    sheet.querySelector('.ps-save').onclick = () => { const a = document.createElement('a'); a.href = lastUrl; a.download = file?.name || 'kathmandu.jpg'; document.body.append(a); a.click(); a.remove(); };
    sheet.querySelector('.ps-back').onclick = () => sheet.close();
    sheet.showModal();
    return { width: out.width, height: out.height, bytes: blob.size, name };
  }
  bar.querySelector('.pm-shoot').onclick = () => shoot();
  return { enter, leave, shoot, get open() { return open; } };
}
