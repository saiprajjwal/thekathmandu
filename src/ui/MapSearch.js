import * as THREE from 'three';
import { store } from '../core/Store.js';
import { assetUrl } from '../core/assets.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Search and a minimap.
//  - Search (the magnifier, or "/"): landmarks, detailed areas, festivals and the discoveries already found, in
//    English or Nepali; picking one flies there (a festival also switches on, where it is built in 3D).
//  - Minimap: the valley's built-up area from the real houses and roads, the landmarks, the detailed areas, and
//    where the camera is and which way it looks; tap anywhere to fly there. "M" shows or hides it.
export class MapSearch {
  constructor(app, ui) {
    this.app = app; this.ui = ui;
    this.buildSearch();
    this.buildMap();
  }

  // ------------------------------------------------------------------ search
  buildSearch() {
    const tools = document.querySelector('.top-tools');
    const b = document.createElement('button');
    b.className = 'icon-btn'; b.id = 'search-btn'; b.title = 'Search (/)';
    b.innerHTML = '<span class="i-search" aria-hidden="true"></span><span class="lbl">Search</span>';
    tools.prepend(b);
    const box = document.createElement('div');
    box.className = 'search'; box.hidden = true;
    box.innerHTML = '<div class="search-in"><span class="i-search" aria-hidden="true"></span><input type="search" placeholder="Search temples, squares, festivals… (English or नेपाली)" aria-label="Search the valley" autocomplete="off" /><button class="close" aria-label="Close">×</button></div><div class="search-res" role="listbox"></div>';
    document.body.appendChild(box);
    this.box = box; this.input = box.querySelector('input'); this.res = box.querySelector('.search-res');
    b.onclick = () => this.openSearch();
    box.querySelector('.close').onclick = () => this.closeSearch();
    this.input.oninput = () => this.find(this.input.value);
    this.input.onkeydown = (e) => {
      const items = [...this.res.querySelectorAll('button')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, i + 1)]?.focus(); }
      if (e.key === 'Enter' && items[0]) { e.preventDefault(); items[0].click(); }
      if (e.key === 'Escape') this.closeSearch();
    };
    this.res.onkeydown = (e) => {
      const items = [...this.res.querySelectorAll('button')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, i + 1)]?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i <= 0 ? this.input : items[i - 1]).focus(); }
      if (e.key === 'Escape') this.closeSearch();
    };
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.key === '/') { e.preventDefault(); this.openSearch(); }
      if (e.key === 'm' || e.key === 'M') this.toggleMap();
    });
  }

  index() {
    const a = this.app, out = [];
    for (const l of a.landmarks.list) out.push({ kind: 'Landmark', t: l.name, local: l.local_name, s: l.subtitle, go: () => a.landmarks.select(l.id) });
    for (const z of a.streamer.zones) if (z.url) out.push({ kind: 'Area', t: z.name, s: z.subtitle, go: () => a.flyToZone(z) });
    for (const f of this.ui.fest?.festivals || []) {
      const day = new Date(f.start + 'T12:00:00');
      if (day < new Date(Date.now() - 864e5 * 20)) continue;
      out.push({ kind: 'Festival', t: f.name, local: f.local, s: `${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · ${f.where}`, go: () => {
        if (f.exp && a.experiences.get(f.exp) && a.experiences.active.festival !== f.exp) a.experiences.activate(f.exp);
        if (f.landmark) a.landmarks.select(f.landmark);
      } });
    }
    for (const p of a.discovery.points) if (a.discovery.found.has(p.id)) out.push({ kind: 'Discovery', t: p.name, s: p.text.slice(0, 70) + '…', go: () => { a.rig.flyTo(p.position.clone(), { distance: 14, elevation: 30 }); store.set('selected', { type: 'discovery', id: p.id }); } });
    return out;
  }

  openSearch() {
    this.items = this.index();
    this.box.hidden = false; this.input.value = ''; this.find(''); this.input.focus();
  }
  closeSearch() { this.box.hidden = true; }

  find(q) {
    q = q.trim().toLowerCase();
    const norm = (s) => String(s || '').toLowerCase();
    let list = this.items;
    if (q) {
      list = this.items.map((it) => {
        const t = norm(it.t), l = norm(it.local), s = norm(it.s);
        const score = t.startsWith(q) ? 0 : t.includes(q) ? 1 : l.includes(q) ? 1.5 : s.includes(q) ? 2 : t.split(/\s+/).some((w) => w.startsWith(q.slice(0, 3))) && q.length >= 3 ? 3 : 9;
        return { it, score };
      }).filter((r) => r.score < 9).sort((a, b) => a.score - b.score).map((r) => r.it);
    }
    this.res.innerHTML = list.slice(0, 12).map((it, i) => `<button data-i="${i}"><span class="k">${it.kind}</span><span><span class="t">${esc(it.t)}</span>${it.local ? ` <span class="loc">${esc(it.local)}</span>` : ''}<span class="s">${esc(it.s || '')}</span></span></button>`).join('')
      || '<p class="none">Nothing found. Try a temple, a square or a festival.</p>';
    this.res.querySelectorAll('button').forEach((b) => b.onclick = () => { const it = list[+b.dataset.i]; this.closeSearch(); this.ui.closeAll(); it.go(); });
  }

  // ------------------------------------------------------------------ minimap
  async buildMap() {
    const wrap = document.createElement('div');
    wrap.className = 'minimap glass';
    wrap.innerHTML = '<canvas width="360" height="330" aria-label="Map of the valley: tap to fly there"></canvas><button class="mm-x" aria-label="Hide map" title="Hide map (M)">×</button>';
    document.body.appendChild(wrap);
    const show = document.createElement('button');
    show.className = 'pill glass mm-show'; show.textContent = 'Map'; show.title = 'Show map (M)';
    document.querySelector('.right-tools')?.prepend(show);
    this.wrap = wrap; this.showBtn = show; this.cv = wrap.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    let on = !matchMedia('(max-width: 760px)').matches;
    try { const v = localStorage.getItem('ek.minimap'); if (v !== null) on = v === '1'; } catch { /* storage off */ }
    this.setMap(on);
    wrap.querySelector('.mm-x').onclick = () => this.setMap(false);
    show.onclick = () => this.setMap(true);
    store.on('phase', () => this.setMap(this.mapOn));
    // the built-up area of the valley, the same mask the terrain uses for its city ground
    try {
      const meta = await fetch(assetUrl('assets/valley/urban.json')).then((r) => r.json());
      const img = new Image(); img.src = assetUrl('assets/valley/urban.png') + '?v=' + (meta.v || 0);
      await img.decode();
      this.ext = meta; this.base = this.drawBase(img);
    } catch (e) { console.warn('minimap', e); return; }
    this.cv.onclick = (e) => {
      const r = this.cv.getBoundingClientRect();
      const p = this.unproj((e.clientX - r.left) / r.width * this.cv.width, (e.clientY - r.top) / r.height * this.cv.height);
      const v = new THREE.Vector3(p.x, 0, p.z); v.y = this.app.terrain.heightAt(v.x, v.z);
      this.app.rig.flyTo(v, { distance: Math.max(60, Math.min(400, this.app.rig.altitude() * 1.4)), elevation: 38 });
    };
    store.on('frame', () => { this.tick = (this.tick || 0) + 1; if (this.mapOn && this.tick % 4 === 0) this.draw(); });
  }

  setMap(on) {
    this.mapOn = on;
    const explore = store.get('phase') === 'explore';
    this.wrap.hidden = !on || !explore; this.showBtn.hidden = on || !explore;
    try { localStorage.setItem('ek.minimap', on ? '1' : '0'); } catch { /* storage off */ }
  }
  toggleMap() { this.setMap(!this.mapOn); }

  // map space: the urban mask's extent (three x, z) fitted into the canvas, north up
  proj(x, z) { const { x0, z0, x1, z1 } = this.ext, W = this.cv.width, H = this.cv.height; return [(x - x0) / (x1 - x0) * W, (z - z0) / (z1 - z0) * H]; }
  unproj(px, py) { const { x0, z0, x1, z1 } = this.ext, W = this.cv.width, H = this.cv.height; return { x: x0 + px / W * (x1 - x0), z: z0 + py / H * (z1 - z0) }; }

  drawBase(img) {
    const W = this.cv.width, H = this.cv.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#1d2a1f'; g.fillRect(0, 0, W, H);                // fields and forest
    // the built-up mask as warm city ground
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const tg = t.getContext('2d'); tg.drawImage(img, 0, 0, W, H);
    const d = tg.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const v = p[i] / 255; p[i] = 60 + 150 * v; p[i + 1] = 52 + 110 * v; p[i + 2] = 44 + 80 * v; p[i + 3] = 255 * Math.min(1, v * 1.6); }
    tg.putImageData(d, 0, 0); g.drawImage(t, 0, 0);
    // the detailed areas
    g.strokeStyle = 'rgba(231,166,74,0.35)'; g.lineWidth = 1;
    for (const z of this.app.streamer.zones) if (z.url) {
      const [ax, ay] = this.proj(z.rect.minX, z.rect.minZ), [bx, by] = this.proj(z.rect.maxX, z.rect.maxZ);
      g.strokeRect(ax, ay, bx - ax, by - ay);
    }
    return c;
  }

  draw() {
    if (!this.base) return;
    const g = this.ctx, a = this.app;
    g.drawImage(this.base, 0, 0);
    // landmarks
    g.font = '600 10px Manrope, system-ui, sans-serif';
    for (const l of a.landmarks.list) {
      const p = a.landmarks.positionOf ? a.landmarks.positionOf(l) : null;
      const v = p || this.geo(l.lat, l.lon);
      const [x, y] = this.proj(v.x, v.z);
      g.fillStyle = '#e7a64a'; g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill();
    }
    // the camera: where it is and which way it looks
    const cam = a.camera.position, tgt = a.rig.controls.target;
    const [cx, cy] = this.proj(tgt.x, tgt.z);
    const dir = Math.atan2(tgt.z - cam.z, tgt.x - cam.x), fov = 0.55;
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(cx, cy);
    g.arc(cx, cy, 34, dir - fov, dir + fov); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
    // north
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText('N', this.cv.width - 16, 16);
  }

  geo(lat, lon) {
    const x = (lon - 85.30617) * 98560 / 12, y = (lat - 27.70426) * 110900 / 12 + 1.9;
    return { x, z: -y };
  }
}
