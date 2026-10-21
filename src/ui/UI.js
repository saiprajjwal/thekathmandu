import { store } from '../core/Store.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

export class UI {
  constructor(app) {
    this.app = app;
    this.panel = $('#panel'); this.card = $('#card');
    fetch('data/festivals.json').then((r) => r.json()).then((f) => { this.fest = f; if (store.get('panel') === 'experiences') this.render('experiences'); }).catch(() => {});
    fetch('data/visit.json').then((r) => r.json()).then((v) => { this.visit = v; if (this.sel?.type === 'landmark' && !this.card.hidden) this.showCard(this.sel); }).catch(() => {});
    document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => this.togglePanel(b.dataset.panel)));
    document.querySelectorAll('[data-action="overview"]').forEach((b) => b.addEventListener('click', () => { this.closeAll(); app.overview(); }));
    $('#sound').addEventListener('click', () => app.audio.setEnabled(!store.get('sound')));
    store.on('sound', (v) => { const b = $('#sound'); b.setAttribute('aria-pressed', v); b.querySelector('.lbl').textContent = v ? 'Sound on' : 'Sound off'; });

    // time of day
    const slider = $('#time-slider');
    slider.addEventListener('input', () => { const t = slider.value / 1000; store.set('time', t); store.set('timeTarget', t); });
    // the slider must not keep focus: arrow keys fly the camera and the wheel zooms, neither should
    // change the time of day by accident
    const release = () => slider.blur();
    slider.addEventListener('change', release); slider.addEventListener('pointerup', release);
    slider.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { e.preventDefault(); release(); } });
    $('#timebar').addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
    const clock = $('#tb-clock'), phase = $('#tb-phase'), icon = $('#tb-icon');
    const PHASES = [[0.21, 'Night'], [0.3, 'Sunrise'], [0.46, 'Morning'], [0.7, 'Afternoon'], [0.79, 'Sunset'], [1.01, 'Night']];
    document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => {
      const t = parseFloat(b.dataset.time);
      store.set('timeTarget', t);
      app.experiences.activate(t > 0.8 || t < 0.22 ? 'night' : 'day');
      store.set('timeTarget', t);
    }));
    store.on('time', (t) => {
      if (document.activeElement !== slider) slider.value = Math.round(t * 1000);
      const mins = Math.round(t * 24 * 60) % (24 * 60), h = Math.floor(mins / 60), m = mins % 60;
      clock.textContent = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
      phase.textContent = PHASES.find(([lim]) => t < lim)[1];
      icon.classList.toggle('moon', t < 0.24 || t > 0.79);
      const near = [...document.querySelectorAll('[data-time]')].reduce((a, b) => (Math.abs(b.dataset.time - t) < Math.abs(a.dataset.time - t) ? b : a));
      document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('active', b === near));
    });

    store.on('selected', (sel) => this.showCard(sel));
    store.on('toast', (msg) => this.toast(msg));
    store.on('discovery:found', (p, n, total) => { this.toast(`Discovered <b>${esc(p.name)}</b> · ${n} / ${total}`); this.updateBadge(n); if (store.get('panel') === 'discover') this.render('discover'); });
    store.on('discovery:progress', (n) => this.updateBadge(n));
    store.on('experiences', () => { if (store.get('panel') === 'experiences') this.render('experiences'); });
    store.on('quality', () => { if (store.get('panel') === 'explore') this.render('explore'); });
    store.on('zone:current', (z) => { $('#zone-name').textContent = z ? z.name : ''; });

    // tours
    store.on('tour:start', (t) => { $('#tourbar').hidden = false; $('#tour-name').textContent = t.name; this.closePanel(); });
    store.on('tour:stop', (t, i) => { $('#tour-step').textContent = `Stop ${i + 1} of ${t.stops.length}`; });
    store.on('tour:pause', (p) => { $('#tour-pause').textContent = p ? 'Resume' : 'Pause'; });
    store.on('tour:end', () => { $('#tourbar').hidden = true; $('#tour-pause').textContent = 'Pause'; });
    $('#tour-pause').addEventListener('click', () => app.tours.togglePause());
    $('#tour-exit').addEventListener('click', () => app.tours.stop());

    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAll();
      if (e.key === 'o' || e.key === 'O') app.overview();
    });
  }

  updateBadge(n) { $('#disc-badge').textContent = n; }

  showHUD() { $('#topbar').hidden = false; $('#bottombar').hidden = false; }

  toast(html, ms = 3600) {
    const t = $('#toast'); t.innerHTML = html; t.hidden = false;
    clearTimeout(this._tt); this._tt = setTimeout(() => { t.hidden = true; }, ms);
  }

  closeAll() { this.closePanel(); this.closeCard(); }
  closePanel() { this.panel.hidden = true; store.set('panel', null); document.querySelectorAll('[data-panel]').forEach((b) => b.classList.remove('active')); }
  closeCard() { this.card.hidden = true; if (store.get('selected')) store.set('selected', null); }

  togglePanel(id) {
    if (store.get('panel') === id) return this.closePanel();
    this.closeCard();
    store.set('panel', id);
    document.querySelectorAll('[data-panel]').forEach((b) => b.classList.toggle('active', b.dataset.panel === id));
    this.render(id);
  }

  render(id) {
    const a = this.app, p = this.panel;
    let html = `<button class="close" aria-label="Close">×</button>`;
    if (id === 'explore') {
      const q = store.get('quality');
      html += `<p class="eyebrow">Free exploration</p><h2>Explore</h2>
        <p class="lede">Drag to look around, scroll or pinch to zoom, and fly anywhere in the valley. Click a landmark or a golden glimmer to learn its story.</p>
        <h3>Controls</h3>
        <div class="help-grid">
          <span>Orbit</span><span>Left-drag · one finger</span>
          <span>Pan</span><span>Right-drag · two fingers</span>
          <span>Zoom</span><span>Scroll · pinch</span>
          <span>Fly</span><span><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> move · <span class="kbd">Q</span><span class="kbd">E</span> down/up · <span class="kbd">Shift</span> faster</span>
          <span>Overview</span><span><span class="kbd">O</span> · close panels <span class="kbd">Esc</span></span>
        </div>
        <h3>Quality</h3>
        <div class="quality">${Object.entries(a.quality.profiles).map(([k, v]) => `<button data-q="${k}" class="${k === q ? 'active' : ''}">${v.label}</button>`).join('')}</div>
        <p class="small">Chosen automatically for this device${a.quality.gpu ? ` (${esc(a.quality.gpu)})` : ''}. It steps down by itself if motion becomes choppy.</p>
        <h3>Detailed areas</h3>
        ${a.streamer.zones.map((z) => `<button class="item ${z.url ? '' : 'disabled'}" data-zone="${z.id}"><span class="ic">${z.url ? '◉' : '○'}</span><span><div class="t">${esc(z.name)}</div><div class="s">${esc(z.subtitle)}</div></span><span class="tag ${z.url ? 'live' : ''}">${z.url ? (z.state === 'loaded' ? 'Loaded' : 'Ready') : 'Soon'}</span></button>`).join('')}`;
    } else if (id === 'experiences') {
      const act = a.experiences.active;
      const row = (d) => `<button class="item ${a.experiences.isAvailable(d) ? '' : 'disabled'} ${act[d.layer] === d.id ? 'active' : ''}" data-exp="${d.id}">
          <span class="ic">${d.icon}</span><span><div class="t">${esc(d.label)}</div><div class="s">${esc(d.description)}</div></span>
          <span class="tag ${d.status === 'live' ? 'live' : ''}">${act[d.layer] === d.id ? 'On' : d.status === 'live' ? 'Live' : d.status === 'preview' ? 'Preview' : 'Soon'}</span></button>`;
      html += `<p class="eyebrow">Transform the valley</p><h2>Experiences</h2>
        <p class="lede">Change the light, the weather and the season without leaving the city. Layers combine, so Night can join a festival or the monsoon.</p>
        ${this.calendarHTML()}
        <h3>Light</h3>${a.experiences.list('time').map(row).join('')}
        <h3>Weather</h3>${a.experiences.list('weather').map(row).join('')}
        <h3>Festivals</h3>${a.experiences.list('festival').map(row).join('')}
        <p class="small">Festivals and the monsoon are being researched and built zone by zone so that every detail is specifically Nepali.</p>`;
    } else if (id === 'tours') {
      html += `<p class="eyebrow">Sit back</p><h2>Tours</h2><p class="lede">Cinematic journeys across the valley. Pause any time, or move the camera to take over.</p>
        ${a.tours.list.map((t) => `<button class="item" data-tour="${t.id}"><span class="ic">▶</span><span><div class="t">${esc(t.name)}</div><div class="s">${esc(t.description)}</div></span><span class="tag ${t.status === 'live' ? 'live' : ''}">${t.status === 'live' ? `${t.stops.length} stops` : 'Preview'}</span></button>`).join('')}
        <p class="small">Preview tours fly over areas whose detailed 3D models are still being prepared.</p>`;
    } else if (id === 'landmarks') {
      html += `<p class="eyebrow">Fifteen places</p><h2>Landmarks</h2><p class="lede">Fly to the temples, stupas and royal squares of the valley.</p>
        ${a.landmarks.list.map((l) => `<button class="item" data-lm="${l.id}"><span class="ic">◈</span><span><div class="t">${esc(l.name)}</div><div class="s">${esc(l.subtitle)}</div></span><span class="tag ${a.landmarks.isDetailed(l) ? 'live' : ''}">${a.landmarks.isApprox(l) ? 'Model' : a.landmarks.isDetailed(l) ? 'Detailed' : 'Overview'}</span></button>`).join('')}`;
    } else if (id === 'discover') {
      const d = a.discovery, n = d.count;
      html += `<p class="eyebrow">Kathmandu Discovery</p><h2>${n} / ${d.total}</h2>
        <div class="meter"><span style="width:${(n / d.total * 100).toFixed(1)}%"></span></div>
        <p class="lede">Golden glimmers are hidden across the city. Get close to one to unlock its story. Progress is saved on this device.</p>
        ${d.points.map((p) => { const f = d.found.has(p.id); return `<button class="item ${f ? '' : 'disabled'}" data-disc="${p.id}"><span class="ic">${f ? '✦' : '·'}</span><span><div class="t">${f ? esc(p.name) : 'Undiscovered'}</div><div class="s">${f ? esc(p.text.slice(0, 80)) + '…' : 'Somewhere in the old city'}</div></span><span class="tag">${f ? 'Found' : ''}</span></button>`; }).join('')}
        <p class="small">${d.total - d.points.length} more discoveries arrive as new areas of the valley open. <button class="link" data-reset>Reset progress</button></p>`;
    } else if (id === 'about') {
      html += `<p class="eyebrow">About</p><h2>The Living Valley</h2>
        <p class="lede">An interactive portrait of the Kathmandu Valley, built in Blender from real map data — OpenStreetMap building footprints and streets, with landmarks placed from surveyed coordinates — and brought to the browser with Three.js.</p>
        <h3>What you can see now</h3><p class="small">The whole valley floor with its real streets and houses, thirteen detailed areas from Kathmandu Durbar Square to Bhaktapur, Kirtipur and Dakshinkali, and the Himalaya on the northern horizon. More detail arrives as each place is studied.</p>
        <h3>Facts &amp; sources</h3><p class="small">Every landmark and discovery card lists its sources. Content is kept in editable data files and is being reviewed; if you spot a mistake, please tell us.</p>
        <h3>Credits</h3><p class="small">Map data © OpenStreetMap contributors (ODbL). 3D world and code: The Kathmandu project.<br>Kaal Bhairav: photogrammetry scan “kal bhairav kathmandu” by Raj Bikram Maharjan, CC BY 4.0 (via Sketchfab / Zenodo 10.5281/zenodo.10243127), placed and backed in the scene. Seto Bhairav mask: relief from the photograph “Sweta Bhairav at Basantapur Durbar Area (NP-KHP-39)” by Nirmal Dulal, CC BY-SA 3.0 (Wikimedia Commons). Surface textures and the tree: Poly Haven (CC0). People: MakeHuman / MPFB assets (CC0).</p>`;
    }
    p.innerHTML = html; p.hidden = false; p.scrollTop = 0;
    p.querySelector('.close').onclick = () => this.closePanel();
    p.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => a.quality.choose(b.dataset.q));
    p.querySelectorAll('[data-exp]').forEach((b) => b.onclick = () => a.experiences.activate(b.dataset.exp));
    p.querySelectorAll('[data-flm]').forEach((b) => b.onclick = () => {
      const exp = b.dataset.fexp;
      if (exp && a.experiences.active[a.experiences.get(exp)?.layer] !== exp) a.experiences.activate(exp);
      this.closePanel(); a.landmarks.select(b.dataset.flm);
    });
    p.querySelector('[data-calall]')?.addEventListener('click', () => { this.calAll = !this.calAll; this.render('experiences'); });
    p.querySelectorAll('[data-tour]').forEach((b) => b.onclick = () => a.tours.start(b.dataset.tour));
    p.querySelectorAll('[data-lm]').forEach((b) => b.onclick = () => { this.closePanel(); a.landmarks.select(b.dataset.lm); });
    p.querySelectorAll('[data-disc]').forEach((b) => b.onclick = () => { if (a.discovery.found.has(b.dataset.disc)) { this.closePanel(); a.discovery.open(b.dataset.disc, true); } });
    p.querySelectorAll('[data-zone]').forEach((b) => b.onclick = () => { const z = a.streamer.zones.find((q) => q.id === b.dataset.zone); if (z?.url) { this.closePanel(); a.flyToZone(z); } });
    p.querySelector('[data-reset]')?.addEventListener('click', () => { a.discovery.reset(); this.render('discover'); });
  }

  /** what is on in the valley: festivals now and coming up (data/festivals.json), each a way into the place */
  calendarHTML() {
    const F = this.fest?.festivals; if (!F) return '';
    const day = (d) => new Date(d + 'T12:00:00');
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const fmt = (d, o = { day: 'numeric', month: 'short' }) => day(d).toLocaleDateString('en-GB', o);
    const range = (f) => (f.start === f.end ? fmt(f.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmt(f.start)} – ${fmt(f.end, { day: 'numeric', month: 'short', year: 'numeric' })}`);
    const up = F.filter((f) => day(f.end) >= today).sort((a, b) => day(a.start) - day(b.start));
    const all = this.calAll ? up : up.slice(0, 6);
    const row = (f) => {
      const on = day(f.start) <= today && day(f.end) >= today;
      const days = Math.round((day(f.start) - today) / 864e5);
      const when = on ? 'On now' : days === 1 ? 'Tomorrow' : days < 31 ? `In ${days} days` : '';
      return `<div class="fest ${on ? 'on' : ''}">
        <div class="fdate"><span>${day(f.start).toLocaleDateString('en-GB', { day: 'numeric' })}</span>${day(f.start).toLocaleDateString('en-GB', { month: 'short' })}</div>
        <div class="fbody"><div class="t">${esc(f.name)} <span class="loc">${esc(f.local || '')}</span>${when ? `<span class="when">${when}</span>` : ''}</div>
          <div class="s">${range(f)}${f.approx ? ' · date approximate' : ''} · ${esc(f.where)}</div>
          ${f.peak ? `<div class="s">Main day ${fmt(f.peak)}: ${esc(f.peakName)}</div>` : ''}
          <p>${esc(f.text)}</p>
          <div class="facts">${f.exp && this.app.experiences.get(f.exp) ? `<button data-fexp="${f.exp}" data-flm="${f.landmark}">Experience it in 3D</button>` : ''}${f.landmark ? `<button data-flm="${f.landmark}" class="ghost">Go to ${esc(this.app.landmarks.get(f.landmark)?.name || 'the place')}</button>` : ''}</div>
        </div></div>`;
    };
    return `<h3>What's on in the valley</h3>${all.map(row).join('')}
      ${up.length > 6 ? `<button class="link" data-calall>${this.calAll ? 'Show fewer' : `Show the whole year (${up.length})`}</button>` : ''}
      <p class="small">Festival days follow the Nepali lunar calendar; check the exact dates nearer the time. Sources: ${this.fest.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(' · ')}</p>`;
  }

  /** practical visitor information: tickets, hours, best time, how long, tips (data/visit.json) */
  visitHTML(id) {
    const V = this.visit?.sites?.[id];
    if (!V) return '';
    return `<details class="visit" open><summary>Plan your visit</summary>
      <table class="tickets">${V.tickets.map(([who, p]) => `<tr><td>${esc(who)}</td><td>${esc(p)}</td></tr>`).join('')}</table>
      <dl>
        <dt>Hours</dt><dd>${esc(V.hours)}</dd>
        <dt>Best time</dt><dd>${esc(V.best)}</dd>
        <dt>Allow</dt><dd>${esc(V.time)}</dd>
      </dl>
      ${V.tips?.length ? `<ul class="tips">${V.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <p class="meta">Prices checked ${esc(this.visit.checked)}; they change, so confirm at the ticket counter. Sources: ${V.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(' · ')}</p>
    </details>`;
  }

  showCard(sel) {
    this.sel = sel;
    if (!sel) { this.card.hidden = true; return; }
    const a = this.app;
    let html = `<button class="close" aria-label="Close">×</button>`;
    if (sel.type === 'landmark') {
      const l = a.landmarks.get(sel.id);
      html += `${l.local_name ? `<p class="local">${esc(l.local_name)}</p>` : ''}<h2>${esc(l.name)}</h2><p class="sub">${esc(l.subtitle)}</p>
        ${!a.landmarks.isDetailed(l) ? `<p class="note">The detailed 3D model of this area is still being prepared. You are seeing it on the valley terrain.</p>` : a.landmarks.isApprox(l) ? `<p class="note">A simplified first model of this site. A more detailed version is on the way.</p>` : ''}
        ${l.image ? `<img src="${esc(l.image)}" alt="" style="width:100%;border-radius:14px;margin-bottom:16px" />` : ''}
        <p class="summary">${esc(l.summary)}</p>
        <ul>${l.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        ${this.visitHTML(l.id)}
        <p class="meta">Sources: ${l.sources.map((s) => `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(host(s))}</a>`).join(' · ')}${l.verified ? '' : ' · <span title="Awaiting human review">pending review</span>'}</p>`;
    } else if (sel.type === 'discovery') {
      const d = a.discovery.points.find((q) => q.id === sel.id);
      html += `<p class="local">Discovery · ${a.discovery.count} / ${a.discovery.total}</p><h2>${esc(d.name)}</h2><p class="sub">Kathmandu old city</p>
        <p class="summary">${esc(d.text)}</p>
        <p class="meta">${d.sources.length ? 'Sources: ' + d.sources.map((s) => `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(host(s))}</a>`).join(' · ') : ''}${d.verified ? '' : ' · pending review'}</p>`;
    }
    this.closePanel();
    this.card.innerHTML = html; this.card.hidden = false; this.card.scrollTop = 0;
    this.card.querySelector('.close').onclick = () => this.closeCard();
  }
}
