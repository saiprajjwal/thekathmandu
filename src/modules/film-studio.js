// Kathmandu Studio: the ?film=studio page. A preview stage on the left (or top on phones) and a panel with
// the one-click promo short, ready-made films and every shot, each previewable before rendering to MP4.
// Drives the existing film renderer (frameCanvas / setScene / ready / applyCamera / renderJobs) and never
// changes how a frame is drawn, so studio renders and ?film= URL renders are identical.
import {DEFAULT_CAPTIONS, composeFrame, drawCaptions, shotTime, timelapseAt, styleActive} from './film-styles.js';

const CSS = `
body.film.studio{--panel:clamp(330px,34vw,420px);--ink:#f4efe6;--mute:#a59d90;--line:rgba(255,255,255,.09);--card:#15130f;--gold:#e7b551;--gold2:#c98a2b;background:#0b0a08}
body.film.studio #scene{inset:0 var(--panel) 0 0!important;margin:auto!important;border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.06)}
body.film.studio .film-ui{display:none!important}
/* film mode hides every body child but the canvas; the studio's own elements win by id */
body.film.studio>#ks-panel{display:flex!important}body.film.studio>#ks-now{display:block!important}body.film.studio>#ks-now[hidden]{display:none!important}
.ks{position:fixed;z-index:60;top:0;right:0;bottom:0;width:var(--panel);display:flex;flex-direction:column;background:linear-gradient(180deg,#14110d,#0d0b09);border-left:1px solid var(--line);color:var(--ink);font:14px/1.45 ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif}
.ks *{box-sizing:border-box}
.ks-head{padding:22px 22px 14px;border-bottom:1px solid var(--line)}
.ks-brand{display:flex;align-items:center;gap:10px}
.ks-logo{width:34px;height:34px;border-radius:9px;background:radial-gradient(circle at 30% 30%,#ffd98a,#c98a2b 60%,#7a4a12);box-shadow:0 0 18px rgba(231,181,81,.35)}
.ks-title{font:600 19px/1.1 Georgia,'Times New Roman',serif;letter-spacing:.2px}
.ks-sub{color:var(--mute);font-size:12.5px;margin-top:3px}
.ks-body{flex:1;overflow:auto;padding:16px 18px 24px;scrollbar-width:thin}
.ks-hero{position:relative;border-radius:16px;padding:18px;background:linear-gradient(135deg,rgba(231,181,81,.18),rgba(160,40,30,.16) 60%,rgba(20,18,15,.2)),#17140f;border:1px solid rgba(231,181,81,.28);overflow:hidden}
.ks-hero h2{margin:0 0 4px;font:600 21px/1.15 Georgia,serif}
.ks-hero p{margin:0 0 12px;color:#d8cfbf;font-size:13px}
.ks-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;margin:0 6px 6px 0;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--ink);font-size:12.5px;cursor:pointer;user-select:none}
.ks-chip[aria-pressed=true]{background:var(--gold);border-color:var(--gold);color:#1a1209;font-weight:600}
.ks-field{display:block;margin:8px 0 0}
.ks-field span{display:block;color:var(--mute);font-size:11.5px;letter-spacing:.4px;text-transform:uppercase;margin-bottom:4px}
.ks-field input{width:100%;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:#0e0c0a;color:var(--ink);font:14px system-ui,sans-serif}
.ks-field input:focus{outline:2px solid rgba(231,181,81,.5);border-color:transparent}
.ks-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 16px;border-radius:12px;border:0;cursor:pointer;font:600 14px system-ui,sans-serif;color:#1a1209;background:linear-gradient(180deg,#f2c76a,#d39634);box-shadow:0 6px 20px rgba(211,150,52,.3)}
.ks-btn:hover{filter:brightness(1.07)}.ks-btn:disabled{opacity:.45;cursor:default;filter:none}
.ks-btn.ghost{background:rgba(255,255,255,.06);color:var(--ink);box-shadow:none;border:1px solid var(--line)}
.ks-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.ks-sec{margin:22px 2px 8px;color:var(--mute);font-size:11.5px;letter-spacing:1.2px;text-transform:uppercase}
.ks-film,.ks-place{border:1px solid var(--line);background:var(--card);border-radius:14px;margin-bottom:10px;overflow:hidden}
.ks-film{display:flex;align-items:center;gap:12px;padding:12px 14px}
.ks-film b{font:600 15px Georgia,serif}.ks-film small{display:block;color:var(--mute)}
.ks-ph{display:flex;align-items:center;gap:12px;padding:12px 14px;cursor:pointer}
.ks-ph .dev{font-family:'Noto Sans Devanagari','Kohinoor Devanagari',sans-serif;color:var(--gold);font-size:12.5px}
.ks-ph b{font:600 15px Georgia,serif;display:block}
.ks-ph .n{margin-left:auto;color:var(--mute);font-size:12px}
.ks-shots{display:none;padding:0 10px 10px}
.ks-place.open .ks-shots{display:block}
.ks-shot{display:flex;align-items:center;gap:10px;padding:8px 8px;border-radius:10px}
.ks-shot:hover{background:rgba(255,255,255,.04)}
.ks-shot.playing{background:rgba(231,181,81,.12)}
.ks-shot label{flex:1;display:flex;gap:9px;align-items:center;cursor:pointer}
.ks-shot input,.ks-film input{accent-color:var(--gold);width:16px;height:16px}
.ks-shot .d{color:var(--mute);font-size:12px}
.ks-play{width:30px;height:30px;border-radius:50%;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer;display:grid;place-items:center;font-size:11px}
.ks-play:hover{background:var(--gold);color:#1a1209}
.ks-foot{padding:14px 18px 18px;border-top:1px solid var(--line);background:rgba(0,0,0,.25)}
.ks-set{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.ks-set select{background:#0e0c0a;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:5px 10px;font-size:12.5px}
.ks-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin:10px 0 6px;display:none}
.ks-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d39634,#f2c76a);transition:width .25s}
.ks-status{color:var(--mute);font-size:12.5px;min-height:18px}
.ks-status b{color:var(--ink)}
.ks-now{position:fixed;z-index:61;left:18px;top:16px;padding:7px 12px;border-radius:999px;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);color:#f4efe6;font:12.5px system-ui,sans-serif;border:1px solid rgba(255,255,255,.08)}
.ks-now i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e04b3a;margin-right:7px;vertical-align:1px;box-shadow:0 0 8px #e04b3a}
.ks.busy .ks-body,.ks.busy .ks-set{pointer-events:none;opacity:.42;filter:saturate(.6)}
.ks-btn.stop{background:linear-gradient(180deg,#e0705f,#b8432f);color:#fff;box-shadow:0 6px 20px rgba(184,67,47,.3)}
.ks-res{margin-top:8px;display:grid;gap:6px}
.ks-res div{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04);font-size:12.5px}
.ks-res .ok b{color:#9fd08a}.ks-res .bad b{color:#f08a74}.ks-res .off b{color:var(--mute)}
.ks-res a{margin-left:auto;color:var(--gold);text-decoration:none;font-weight:600;white-space:nowrap}
.ks-res span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body.film.studio>#ks-layer{display:block!important;position:fixed;z-index:59;pointer-events:none}
.ks-sec .n{float:right;text-transform:none;letter-spacing:0;color:var(--gold)}
.ks-text{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:4px 14px 14px}
.ks-reel{border:1px solid rgba(231,181,81,.28);background:#17140f;border-radius:14px;padding:10px;overflow:hidden}
.ks-reel ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.ks-reel li{display:flex;align-items:center;gap:6px;min-width:0;padding:7px 8px;border-radius:10px;background:rgba(255,255,255,.04);font-size:13px}
.ks-reel li.drag{opacity:.4}.ks-reel li.over{outline:2px dashed var(--gold)}
.ks-reel li .h{cursor:grab;color:var(--mute);user-select:none;padding:0 2px}
.ks-reel li .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ks-reel li .t small{color:var(--mute)}
.ks-reel li input[type=number]{width:48px;flex:none;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:#0e0c0a;color:var(--ink);font:12.5px system-ui}
.ks-mini{flex:none;width:24px;height:24px;border-radius:8px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);cursor:pointer;font-size:12px;display:grid;place-items:center}
.ks-mini:hover{background:var(--gold);color:#1a1209}
.ks-empty{color:var(--mute);font-size:12.5px;padding:10px 4px}
.ks-add{width:26px;height:26px;border-radius:8px;border:1px solid rgba(231,181,81,.45);background:transparent;color:var(--gold);cursor:pointer;font-weight:700}
.ks-add:hover{background:var(--gold);color:#1a1209}
.ks-est{color:var(--mute);font-size:12px;margin:2px 0 8px}
body.film.studio>#ks-guide{display:block!important;position:fixed;z-index:60;pointer-events:none}
body.film.studio>#ks-guide[hidden]{display:none!important}
body.film.studio>#ks-tools{display:flex!important;position:fixed;z-index:61;top:16px;right:calc(var(--panel) + 18px);gap:8px}
#ks-tools button{padding:7px 12px;border-radius:999px;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);color:#f4efe6;font:12.5px system-ui,sans-serif;border:1px solid rgba(255,255,255,.12);cursor:pointer}
#ks-tools button[aria-pressed=true]{background:var(--gold);color:#1a1209;border-color:var(--gold)}
#ks-tools button:disabled{opacity:.4}
#ks-guide i{position:absolute;background:rgba(224,75,58,.18);border:1px dashed rgba(255,170,150,.75)}
#ks-guide b{position:absolute;font:600 10.5px system-ui;color:#ffd2c8;text-shadow:0 1px 2px #000;padding:3px 5px}
#ks-panel textarea{width:100%;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:#0e0c0a;color:var(--ink);font:14px/1.4 system-ui,sans-serif;resize:vertical}
.ks-styles{padding-top:12px}.ks-styles .ks-chip{margin:0 6px 8px 0}
.ks-styles small{display:block;color:var(--mute);font-size:12px;margin:2px 0 4px}
.ks-reel li .ks-mini.has{background-size:cover;background-position:center;color:transparent;border-color:var(--gold)}
@media (max-width:760px){
 body.film.studio{--panel:0px}
 body.film.studio>#ks-tools{top:auto;bottom:calc(56vh + 10px);right:12px}
 body.film.studio #scene{inset:0 0 56vh 0!important;border-radius:0 0 14px 14px}
 .ks{top:auto;left:0;width:auto;height:56vh;border-left:0;border-top:1px solid var(--line);border-radius:18px 18px 0 0}
}`;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clipLength = (data, clips) => clips.reduce((t, c) => t + (c[2] || data.places[c[0]]?.shots.find(s => s.id === c[1])?.dur || 0), 0);

export function installStudio(film) {
  const {data} = film, places = data.places, films = data.films || {};
  document.body.classList.add('studio');
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const panelWidth = () => (innerWidth <= 760 ? 0 : Math.min(420, Math.max(330, innerWidth * .34)));
  // keep the frame inside the stage, not under the panel
  const original = film.frameCanvas.bind(film);
  film.frameCanvas = aspect => {
    original(aspect);
    const {w, h} = film.size(aspect), mobile = innerWidth <= 760;
    const aw = innerWidth - panelWidth() - (mobile ? 16 : 56), ah = (mobile ? innerHeight * .44 : innerHeight) - (mobile ? 16 : 56);
    const k = Math.min(aw / w, ah / h);
    Object.assign(film.app.renderer.domElement.style, {width: `${Math.floor(w * k)}px`, height: `${Math.floor(h * k)}px`});
  };

  const el = document.createElement('aside'); el.className = 'ks'; el.id = 'ks-panel';
  const now = document.createElement('div'); now.className = 'ks-now'; now.id = 'ks-now'; now.hidden = true;
  const promo = films.promo;
  const state = {aspects: new Set(['9:16']), playing: null, token: 0, busy: false, style: {hook: false, captions: false, timelapse: false, split: false}};
  el.innerHTML = `
  <div class="ks-head"><div class="ks-brand"><div class="ks-logo"></div><div><div class="ks-title">Kathmandu Studio</div>
  <div class="ks-sub">Cinematic shots of the valley, rendered to MP4</div></div></div></div>
  <div class="ks-body">
   ${promo ? `<section class="ks-hero">
     <h2>Promo short</h2>
     <p>${promo.clips.length} fast cuts · ${Math.round(clipLength(data, promo.clips))}s · made for Reels, TikTok and Shorts</p>
     <div class="ks-row"><button class="ks-btn" id="ks-promo">Render promo short</button><button class="ks-btn ghost" id="ks-promo-play">▶ Preview cuts</button></div>
   </section>` : ''}
   <div class="ks-sec">Style <span class="n">for the promo and your reel</span></div>
   <div class="ks-text ks-styles">
     <span class="ks-chip" data-st="hook" aria-pressed="false">⚡ Fast hook &amp; speed ramps</span>
     <span class="ks-chip" data-st="captions" aria-pressed="false">💬 Creator captions</span>
     <span class="ks-chip" data-st="timelapse" aria-pressed="false">🌇 Day → night</span>
     <span class="ks-chip" data-st="split" aria-pressed="false">◧ Real vs 3D</span>
     <small id="ks-st-help">Mix any of these. Videos are silent so you can add your voiceover or a sound.</small>
     <label class="ks-field" id="ks-cap-f" hidden><span>Captions · one line per beat</span><textarea id="ks-captions" rows="6"></textarea></label>
     <small id="ks-split-help" hidden>Add your real photo to each shot with 📷 in My reel (and on promo shots you also put in your reel). Shots without a photo stay full 3D.</small>
   </div>
   <div class="ks-sec">On-screen text <span class="n">used by the promo and your reel</span></div>
   <div class="ks-text">
     <label class="ks-field"><span>Opening hook</span><input id="ks-hook" maxlength="60" value="${esc(promo?.name || '')}"></label>
     <label class="ks-field"><span>Under the hook</span><input id="ks-tag" maxlength="60" value="${esc(promo?.tagline || '')}"></label>
     <label class="ks-field"><span>End card</span><input id="ks-end" maxlength="60" value="${esc(data.endcard?.title)}"></label>
     <label class="ks-field"><span>End card line (your handle)</span><input id="ks-endsub" maxlength="60" value="${esc(data.endcard?.sub)}" placeholder="Follow @yourhandle"></label>
   </div>
   <div class="ks-sec">My reel <span class="n" id="ks-reel-len"></span></div>
   <div class="ks-reel">
     <ol id="ks-reel-list"></ol>
     <div class="ks-row" style="margin-top:10px"><button class="ks-btn" id="ks-reel-go">Render my reel</button><button class="ks-btn ghost" id="ks-reel-play">▶ Preview</button><button class="ks-btn ghost" id="ks-reel-clear">Clear</button></div>
   </div>
   <div class="ks-sec">Films</div>
   ${Object.entries(films).filter(([k]) => k !== 'promo').map(([k, f]) => `<div class="ks-film"><button class="ks-play ks-fplay" data-f="${esc(k)}" title="Preview">▶</button><input type="checkbox" class="ks-f" data-f="${esc(k)}" id="ksf-${esc(k)}">
     <label for="ksf-${esc(k)}" style="flex:1;cursor:pointer"><b>${esc(f.name)}</b><small>${f.clips.length} shots · ${Math.round(clipLength(data, f.clips))}s · ${esc(f.tagline || '')}</small></label></div>`).join('')}
   <div class="ks-sec">Places &amp; shots</div>
   ${Object.entries(places).map(([k, p]) => `<div class="ks-place" data-p="${esc(k)}">
     <div class="ks-ph"><div><b>${esc(p.name)}</b><span class="dev">${esc(p.local || '')}</span></div><span class="n">${p.shots.length} shot${p.shots.length > 1 ? 's' : ''} ▾</span></div>
     <div class="ks-shots">${p.shots.map(s => `<div class="ks-shot" data-p="${esc(k)}" data-s="${esc(s.id)}">
       <button class="ks-play" title="Preview">▶</button><button class="ks-add" title="Add to my reel">+</button>
       <label><input type="checkbox" class="ks-s" data-p="${esc(k)}" data-s="${esc(s.id)}"> ${esc(s.title || s.id)}</label><span class="d">${s.dur}s</span></div>`).join('')}</div></div>`).join('')}
  </div>
  <div class="ks-foot">
   <div class="ks-set">
    <span class="ks-chip" data-a="9:16" aria-pressed="true">▯ 9:16 Reels</span><span class="ks-chip" data-a="16:9" aria-pressed="false">▭ 16:9 YouTube</span>
    <select id="ks-fps" title="Frame rate"><option value="30">30 fps</option><option value="60">60 fps</option></select>
    <select id="ks-slow" title="Pace"><option value="1">normal pace</option><option value="1.5">slower ×1.5</option></select>
    <select id="ks-quality" title="Render quality"><option value="1.5">Final quality</option><option value="1">Draft (faster)</option></select>
    <span class="ks-chip" id="ks-titles" aria-pressed="${film.titles ? 'true' : 'false'}">Aa titles</span>
   </div>
   <div class="ks-est" id="ks-est"></div>
   <button class="ks-btn" id="ks-go" style="width:100%">Render selected</button>
   <button class="ks-btn stop" id="ks-cancel" style="width:100%;display:none">Cancel render</button>
   <div class="ks-bar"><i></i></div><div class="ks-status">Pick a shot to preview it, or render the promo short.</div><div class="ks-res"></div>
  </div>`;
  // titles, hook and end card drawn over the preview exactly as the renderer draws them into the video
  const layer = document.createElement('canvas'); layer.id = 'ks-layer'; const lctx = layer.getContext('2d');
  // where Instagram / TikTok put their own buttons and captions over a 9:16 video (preview only, never rendered)
  const guide = document.createElement('div'); guide.id = 'ks-guide'; guide.hidden = true;
  guide.innerHTML = '<i style="left:0;right:0;top:0;height:12%"></i><b style="left:0;top:0">app header</b>' +
    '<i style="left:0;right:0;bottom:0;height:22%"></i><b style="left:0;bottom:0">caption · username · music</b>' +
    '<i style="right:0;width:15%;bottom:22%;height:38%"></i><b style="right:0;bottom:60%">buttons</b>';
  const tools = document.createElement('div'); tools.id = 'ks-tools';
  tools.innerHTML = '<button id="ks-guide-chip" aria-pressed="false" title="Show where Instagram and TikTok cover the video">▢ Safe area</button><button id="ks-cover" title="Save this frame as a cover image">📷 Save cover</button>';
  document.body.append(el, now, layer, guide, tools);
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
  const status = $('.ks-status'), bar = $('.ks-bar'), fill = $('.ks-bar i');

  // the renderer reports progress through film.say(): show it in the panel, with a progress bar
  film.say = html => {
    status.innerHTML = html.replace(/<h3>|<\/h3>/g, ' ').replace(/<br>/g, ' · ');
    const m = /frame (\d+) \/ (\d+)/.exec(html), c = /clip (\d+)\/(\d+)/.exec(html), j = /Rendering (\d+)\/(\d+)/.exec(html);
    if (m) {
      bar.style.display = 'block';
      const clip = c ? (+c[1] - 1 + +m[1] / +m[2]) / +c[2] : +m[1] / +m[2], job = j ? (+j[1] - 1 + clip) / +j[2] : clip;
      fill.style.width = `${Math.min(100, job * 100)}%`;
    }
  };

  const aspect = () => [...state.aspects][0] || '9:16';
  function placeLayer() {
    const r = film.app.renderer.domElement.getBoundingClientRect();
    Object.assign(layer.style, {left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`});
    if (layer.width !== film.w || layer.height !== film.h) { layer.width = film.w; layer.height = film.h; }
    Object.assign(guide.style, layer.style ? {left: layer.style.left, top: layer.style.top, width: layer.style.width, height: layer.style.height} : {});
    guide.hidden = !(state.guide && aspect() === '9:16');
  }
  function drawLayer(job, clips, index, frame, frames, sec = 0, total = 0) {
    placeLayer(); const st = job.style || {};
    const {place: pl} = clips[index], fd = job.film ? films[job.film] : null, fps = film.fps;
    // whip cuts and photo splits replace the picture itself: draw the whole frame here, as the renderer does
    if (st.whip || (st.split && job.photos?.[index])) composeFrame(lctx, film.app.renderer.domElement, {w: layer.width, h: layer.height, fps, style: st, photo: job.photos?.[index], clipIndex: index, clipCount: clips.length, frame, frames});
    else lctx.clearRect(0, 0, layer.width, layer.height);
    const h = st.whip ? 0 : Math.round((fd?.fade ?? .5) * fps), openFade = fd?.openFade ?? 8, last = index === clips.length - 1;
    let w = 0;
    if (h > 0 && clips.length > 1) { if (index > 0 && frame < h) w = 1 - frame / h; if (!last && frame > frames - h) w = (frame - (frames - h)) / h; }
    if (index === 0 && frame < openFade) w = Math.max(w, 1 - frame / openFade);
    if (last && frame > frames - 12) w = Math.max(w, (frame - (frames - 12)) / 12);
    if (w > 0) { lctx.fillStyle = `rgba(0,0,0,${Math.min(1, w)})`; lctx.fillRect(0, 0, layer.width, layer.height); }
    const saved = film.ctx; film.ctx = lctx;
    try {
      if (st.captions?.length) drawCaptions(lctx, layer.width, layer.height, st.captions, sec, total);
      else { film.tSec = sec; film.drawTitles(job, pl, frame, frames, index === 0, last, index > 0 && clips[index - 1].place !== pl); }
    } finally { film.ctx = saved; }
  }
  async function preview(place, shots, label, job = {}) {
    const token = ++state.token; state.playing = label; film.session = (film.session || 0) + 1;
    $$('.ks-shot').forEach(r => r.classList.toggle('playing', `${r.dataset.p}:${r.dataset.s}` === label));
    settings(); film.ss = PREVIEW_SCALE; film.frameCanvas(aspect());
    let i = 0;
    const st = job.style || {}, slow = film.slow || 1, total = shots.reduce((t, c) => t + c.shot.dur * slow, 0);
    while (token === state.token) {
      const index = i % shots.length, {place: pl, shot} = shots[index];
      const before = shots.slice(0, index).reduce((t, c) => t + c.shot.dur * slow, 0);
      film.place = places[pl]; shot._cam = null; shot._look = null; film.setScene(shot); film.app.film.driving = true;
      state.cur = {job, pl, index};
      now.hidden = false; now.innerHTML = `<i></i>${esc(places[pl].name)} · ${esc(shot.title || shot.id)}`;
      const ok = await film.ready(shot);
      if (!ok || token !== state.token) return;
      const dur = shot.dur * (film.slow || 1), frames = Math.round(dur * film.fps); let t = 0, last = performance.now();
      await new Promise(done => {
        const step = () => {
          if (token !== state.token) return done();
          const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; t += dt;
          const v = Math.min(1, t / dur), u = shotTime(shot, v, st);
          const c0 = performance.now(); film.applyCamera(shot, u);
          if (st.timelapse) { const tl = timelapseAt((before + Math.min(t, dur)) / total); film.app.store.set('time', tl); film.app.store.set('timeTarget', tl); }
          film.app.frame(dt); state.frameMs = state.frameMs ? state.frameMs * .95 + (performance.now() - c0) * .05 : performance.now() - c0;
          drawLayer(job, shots, index, Math.min(frames - 1, Math.round(t * film.fps)), frames, before + Math.min(t, dur), total);
          if (t >= dur && shots.length > 1) return done();
          if (t >= dur) { t = 0; }
          requestAnimationFrame(step);
        };
        step();
      });
      i++;
    }
  }
  const PREVIEW_SCALE = .5;
  const stop = () => { state.token++; film.session = (film.session || 0) + 1; now.hidden = true; lctx.clearRect(0, 0, layer.width, layer.height); $$('.ks-shot').forEach(r => r.classList.remove('playing')); };

  $$('.ks-ph').forEach(h => h.onclick = () => h.parentElement.classList.toggle('open'));
  $$('.ks-play').forEach(b => b.onclick = e => {
    e.stopPropagation(); const r = b.closest('.ks-shot');
    if (state.busy) return;
    preview(r.dataset.p, [{place: r.dataset.p, shot: places[r.dataset.p].shots.find(s => s.id === r.dataset.s)}], `${r.dataset.p}:${r.dataset.s}`, {place: r.dataset.p});
  });
  $$('.ks-chip[data-a]').forEach(c => c.onclick = () => {
    if (state.busy) return;
    const on = c.getAttribute('aria-pressed') !== 'true';
    if (!on && state.aspects.size === 1) return;
    c.setAttribute('aria-pressed', on); on ? state.aspects.add(c.dataset.a) : state.aspects.delete(c.dataset.a);
    if (state.playing && !state.busy) film.frameCanvas(aspect());
  });
  $('#ks-titles').onclick = e => { if (state.busy) return; const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); };

  // ---- my reel: a film built from any shots, same pacing and text as the promo
  const reel = films.myreel = {name: '', local: promo?.local || '', tagline: '', hookAt: .05, hookUntil: 2.7, fade: 0, openFade: 0, speed: 1.8, clips: []};
  const shotOf = (p, id) => places[p]?.shots.find(s => s.id === id);
  function renderReel() {
    const list = $('#ks-reel-list');
    list.innerHTML = reel.clips.length ? reel.clips.map(([p, id, d], k) => `<li draggable="true" data-k="${k}"><span class="h" title="Drag to reorder">⋮⋮</span>
      <span class="t">${esc(places[p].name)} <small>· ${esc(shotOf(p, id)?.title || id)}</small></span>
      <input type="number" min="1" max="12" step="0.2" value="${d}" title="Seconds" data-k="${k}">
      ${state.style.split ? `<button class="ks-mini${photos.has(`${p}:${id}`) ? ' has' : ''}" data-ph="${k}" title="Add your real photo of this view" style="${photos.has(`${p}:${id}`) ? `background-image:url(${photos.get(`${p}:${id}`).url})` : ''}">📷</button>` : ''}<button class="ks-mini" data-up="${k}" title="Move up">↑</button><button class="ks-mini" data-x="${k}" title="Remove">✕</button></li>`).join('')
      : '<div class="ks-empty">Tap <b style="color:var(--gold)">+</b> next to any shot below to add it. 6–8 shots of 2–3 s make a good reel.</div>';
    const total = reel.clips.reduce((t, c) => t + c[2], 0) * (+$('#ks-slow').value || 1);
    $('#ks-reel-len').textContent = reel.clips.length ? `${reel.clips.length} shots · ${total.toFixed(1)} s` : '';
    $$('#ks-reel-list input').forEach(i => i.onchange = () => { reel.clips[+i.dataset.k][2] = Math.min(12, Math.max(1, +i.value || 2.5)); save(); renderReel(); });
    $$('#ks-reel-list [data-up]').forEach(b => b.onclick = () => { const k = +b.dataset.up; if (k > 0) { [reel.clips[k - 1], reel.clips[k]] = [reel.clips[k], reel.clips[k - 1]]; save(); renderReel(); } });
    $$('#ks-reel-list [data-ph]').forEach(b => b.onclick = () => pickPhoto(reel.clips[+b.dataset.ph]));
    $$('#ks-reel-list [data-x]').forEach(b => b.onclick = () => { reel.clips.splice(+b.dataset.x, 1); save(); renderReel(); });
    let from = -1;
    $$('#ks-reel-list li').forEach(li => {
      li.ondragstart = () => { from = +li.dataset.k; li.classList.add('drag'); };
      li.ondragend = () => li.classList.remove('drag');
      li.ondragover = e => { e.preventDefault(); li.classList.add('over'); };
      li.ondragleave = () => li.classList.remove('over');
      li.ondrop = e => { e.preventDefault(); li.classList.remove('over'); const to = +li.dataset.k; if (from >= 0 && from !== to) { const [c] = reel.clips.splice(from, 1); reel.clips.splice(to, 0, c); save(); renderReel(); } };
    });
    estimate();
  }
  function estimate() {
    const q = +$('#ks-quality').value, fps = +$('#ks-fps').value, slow = +$('#ks-slow').value || 1, ms = state.frameMs || 25;
    // preview frames are measured at the light preview scale; a render draws (q / preview scale)^2 the pixels, plus encoding
    const secs = clips => clips.reduce((t, c) => t + c[2], 0) * slow, perFrame = ms * Math.max(1, (q / PREVIEW_SCALE) ** 2 * .5) / 1000 + .006;
    const est = clips => clips.length ? Math.round(secs(clips) * fps * perFrame + clips.length * 6) : 0;
    const fmt = s => s < 90 ? `${s} s` : `${Math.round(s / 60)} min`;
    const parts = [];
    if (promo) parts.push(`promo ≈ ${fmt(est(promo.clips) * state.aspects.size)}`);
    if (reel.clips.length) parts.push(`my reel ≈ ${fmt(est(reel.clips) * state.aspects.size)}`);
    $('#ks-est').textContent = parts.length ? `Render time on this computer: ${parts.join(' · ')}` : '';
  }

  // ---- remember settings and the reel on this device (localStorage can be unavailable: then nothing is kept)
  const KEY = 'kathmandu-studio-v1';
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({hook: $('#ks-hook').value, tag: $('#ks-tag').value, end: $('#ks-end').value, endsub: $('#ks-endsub').value,
        reel: reel.clips, aspects: [...state.aspects], fps: $('#ks-fps').value, slow: $('#ks-slow').value, quality: $('#ks-quality').value,
        titles: $('#ks-titles').getAttribute('aria-pressed'), guide: !!state.guide, style: state.style, captions: $('#ks-captions').value}));
    } catch {}
  }
  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
    if (!saved) return;
    for (const [id, k] of [['#ks-hook', 'hook'], ['#ks-tag', 'tag'], ['#ks-end', 'end'], ['#ks-endsub', 'endsub'], ['#ks-fps', 'fps'], ['#ks-slow', 'slow'], ['#ks-quality', 'quality']])
      if (typeof saved[k] === 'string' && $(id)) $(id).value = saved[k];
    if (Array.isArray(saved.reel)) reel.clips = saved.reel.filter(c => Array.isArray(c) && shotOf(c[0], c[1])).map(([p, id, d]) => [p, id, Math.min(12, Math.max(1, +d || 2.5))]);
    if (Array.isArray(saved.aspects) && saved.aspects.length) {
      state.aspects = new Set(saved.aspects.filter(a => a === '9:16' || a === '16:9'));
      if (!state.aspects.size) state.aspects.add('9:16');
      $$('.ks-chip[data-a]').forEach(c => c.setAttribute('aria-pressed', state.aspects.has(c.dataset.a)));
    }
    if (saved.titles) $('#ks-titles').setAttribute('aria-pressed', saved.titles);
    state.guide = !!saved.guide; document.getElementById('ks-guide-chip').setAttribute('aria-pressed', state.guide);
    if (saved.style && typeof saved.style === 'object') for (const k of Object.keys(state.style)) state.style[k] = !!saved.style[k];
    if (typeof saved.captions === 'string' && saved.captions.trim()) $('#ks-captions').value = saved.captions;
  }

  const settings = () => {
    film.fps = +$('#ks-fps').value; film.slow = +$('#ks-slow').value; film.titles = $('#ks-titles').getAttribute('aria-pressed') === 'true';
    const hook = $('#ks-hook').value.trim(), tag = $('#ks-tag').value.trim();
    for (const f of [promo, reel]) if (f) { if (hook) f.name = hook; f.tagline = tag; }
    data.endcard = {...(data.endcard || {}), title: $('#ks-end').value.trim(), sub: $('#ks-endsub').value.trim()};
  };
  async function render(jobs) {
    if (!jobs.length || state.busy) { if (!jobs.length) status.textContent = 'Select at least one shot or film.'; return; }
    // Chrome: write the MP4 straight into a folder the person picks. Large films then never go through a
    // browser download (which can fail at the end with a network error). Elsewhere: a normal download.
    film.saveDir = null;
    if (typeof window.showDirectoryPicker === 'function') {
      try { film.saveDir = await window.showDirectoryPicker({id: 'kathmandu-films', mode: 'readwrite', startIn: 'videos'}); }
      catch (error) { if (error?.name === 'AbortError') { status.textContent = 'Pick a folder to save the video in.'; return; } }
    }
    settings(); stop(); film.ss = +$('#ks-quality').value || 1.5; state.busy = true; el.classList.add('busy');
    $$('input,select,button').forEach(b => { if (b.id !== 'ks-cancel') b.disabled = true; }); tools.querySelectorAll('button').forEach(b => b.disabled = true);
    $('#ks-go').style.display = 'none'; $('#ks-cancel').style.display = ''; $('#ks-cancel').disabled = false;
    bar.style.display = 'block'; fill.style.width = '0'; $('.ks-res').innerHTML = '';
    now.hidden = false; now.innerHTML = '<i></i>Rendering · keep this tab in front';
    let results = [];
    try { results = await film.renderJobs(jobs) || []; }
    catch (error) { results = [{name: 'render', ok: false, error: error?.message || String(error)}]; }
    finally {
      state.busy = false; el.classList.remove('busy'); now.hidden = true;
      $$('input,select,button').forEach(b => b.disabled = false); tools.querySelectorAll('button').forEach(b => b.disabled = false);
      $('#ks-go').style.display = ''; $('#ks-cancel').style.display = 'none';
    }
    const good = results.filter(r => r.ok), where = film.saveDir ? `the “${esc(film.saveDir.name)}” folder` : 'your Downloads folder';
    fill.style.width = good.length ? '100%' : '0';
    status.innerHTML = good.length === results.length ? `<b>Done.</b> Saved to ${where}.`
      : good.length ? `<b>Partly done.</b> ${good.length} of ${results.length} saved to ${where}.`
      : results.every(r => r.cancelled) ? '<b>Cancelled.</b> Nothing was saved.' : '<b>Render failed.</b> Nothing was saved.';
    $('.ks-res').innerHTML = results.map((r, k) => r.ok
      ? `<div class="ok"><b>✓</b><span>${esc(r.name)} · ${(r.size / 1e6).toFixed(1)} MB</span><a href="#" data-k="${k}">Open</a></div>`
      : `<div class="${r.cancelled ? 'off' : 'bad'}"><b>${r.cancelled ? '–' : '✕'}</b><span>${esc(r.name)} · ${esc(r.cancelled ? 'cancelled' : r.error)}</span></div>`).join('');
    $$('.ks-res a').forEach(a => a.onclick = e => {
      e.preventDefault(); const r = results[+a.dataset.k];
      const link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(r.file), download: r.name, target: '_blank'});
      document.body.appendChild(link); link.click(); link.remove();
    });
  }
  // ---- styles: fast hook, captions, day → night, real vs 3D
  const photos = new Map();   // 'place:shot' -> {img, url, blob}; kept on this device in IndexedDB
  const db = (() => { try { return new Promise((ok, no) => { const r = indexedDB.open('kathmandu-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } catch (error) { return Promise.reject(error); } })();
  db.catch(() => {});
  const idb = async (mode, fn) => { try { const d = await db; return await new Promise((ok, no) => { const tx = d.transaction('photos', mode), r = fn(tx.objectStore('photos')); tx.oncomplete = () => ok(r?.result); tx.onerror = () => no(tx.error); }); } catch { return null; } };
  async function addPhoto(key, blob, store = true) {
    try {
      const img = await createImageBitmap(blob), old = photos.get(key);
      if (old) URL.revokeObjectURL(old.url);
      photos.set(key, {img, blob, url: URL.createObjectURL(blob)});
      if (store) await idb('readwrite', o => o.put(blob, key));
    } catch { status.textContent = 'That photo could not be opened. Try a JPG or PNG.'; }
  }
  const picker = Object.assign(document.createElement('input'), {type: 'file', accept: 'image/*'});
  function pickPhoto(clip) {
    if (!clip || state.busy) return;
    picker.value = ''; picker.onchange = async () => { const f = picker.files[0]; if (f) { await addPhoto(`${clip[0]}:${clip[1]}`, f); renderReel(); } };
    picker.click();
  }
  idb('readonly', o => o.getAllKeys()).then(async keys => {
    for (const key of keys || []) { const blob = await idb('readonly', o => o.get(key)); if (blob) await addPhoto(key, blob, false); }
    if (keys?.length) renderReel();
  });
  const captionLines = () => $('#ks-captions').value.split('\n').map(l => l.trim()).filter(Boolean);
  function showStyle() {
    $$('.ks-chip[data-st]').forEach(c => c.setAttribute('aria-pressed', !!state.style[c.dataset.st]));
    $('#ks-cap-f').hidden = !state.style.captions; $('#ks-split-help').hidden = !state.style.split;
  }
  $$('.ks-chip[data-st]').forEach(c => c.onclick = () => {
    if (state.busy) return; state.style[c.dataset.st] = !state.style[c.dataset.st]; showStyle(); save(); renderReel();
    if (state.playing === 'promo' && promo) $('#ks-promo-play').click(); else if (state.playing === 'myreel' && reel.clips.length) $('#ks-reel-play').click();
  });
  // a film's clips and render options with the chosen styles applied
  function styled(clips) {
    const st = state.style, dive = shotOf('boudhanath', 'dive');
    let out = clips;
    if (st.hook && dive && !['dive', 'opening'].includes(clips[0]?.shot.id)) out = [{place: 'boudhanath', shot: {...dive, _cam: null, _look: null}}, ...out];
    if (st.hook) out = out.map(c => ({...c, shot: {...c.shot, linear: true}}));
    const style = {ramp: st.hook, whip: st.hook, timelapse: st.timelapse, split: st.split, captions: st.captions ? captionLines() : null};
    return {clips: out, style, photos: st.split ? out.map(c => photos.get(`${c.place}:${c.shot.id}`)?.img || null) : null};
  }
  $$('.ks-fplay').forEach(b => b.onclick = () => { if (state.busy) return; const k = b.dataset.f; settings(); preview(null, film.clipsOf(films[k]), k, {film: k}); });
  $$('.ks-add').forEach(b => b.onclick = e => {
    e.stopPropagation(); if (state.busy) return;
    const r = b.closest('.ks-shot'); reel.clips.push([r.dataset.p, r.dataset.s, 2.6]); save(); renderReel();
    b.textContent = '✓'; setTimeout(() => { b.textContent = '+'; }, 700);
  });
  $('#ks-reel-go').onclick = () => { if (!reel.clips.length) { status.textContent = 'Add some shots to your reel first.'; return; } settings(); render([...state.aspects].map(a => ({film: 'myreel', aspect: a, ...styled(film.clipsOf(reel))}))); };
  $('#ks-reel-play').onclick = () => { if (state.busy || !reel.clips.length) return; settings(); const j = styled(film.clipsOf(reel)); preview(null, j.clips, 'myreel', {film: 'myreel', ...j}); };
  $('#ks-reel-clear').onclick = () => { if (state.busy) return; reel.clips = []; save(); renderReel(); };
  document.getElementById('ks-guide-chip').onclick = e => { state.guide = !state.guide; e.currentTarget.setAttribute('aria-pressed', state.guide); placeLayer(); save(); };
  document.getElementById('ks-cover').onclick = async () => {
    if (state.busy) return;
    // the current preview frame at full output size, with the text exactly as it shows
    const keep = film.ss; film.ss = 1; film.frameCanvas(aspect());
    film.app.composer.render();
    const out = document.createElement('canvas'); out.width = film.w; out.height = film.h;
    const g = out.getContext('2d'), photo = state.cur?.job?.photos?.[state.cur.index];
    composeFrame(g, film.app.renderer.domElement, {w: film.w, h: film.h, fps: film.fps, style: {split: !!photo}, photo, clipIndex: 0, clipCount: 1, frame: 0, frames: 1});
    // a clean cover: no cut fade or end card, just the opening title over the frame
    const {job = {}, pl = null} = state.cur || {}, fd = job.film ? films[job.film] : places[pl];
    if (job.style?.captions?.length) drawCaptions(g, film.w, film.h, job.style.captions.slice(0, 1), 9, 10);
    else if (fd) {
      const mid = ((fd.hookAt ?? .6) + (fd.hookUntil ?? 4.2)) / 2, saved = film.ctx; film.ctx = g;
      try { film.drawTitles(job, pl, Math.round(mid * film.fps), 1e6, true, false, false); } finally { film.ctx = saved; }
    }
    film.ss = keep; film.frameCanvas(aspect());
    const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', .92));
    const name = `cover_${(state.playing || 'frame').replace(/[^a-z0-9-]+/gi, '-')}_${aspect().replace(':', 'x')}.jpg`;
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: name}); document.body.appendChild(a); a.click(); a.remove();
    status.innerHTML = `<b>Cover saved.</b> ${esc(name)} is in your Downloads folder.`;
  };
  for (const id of ['#ks-hook', '#ks-tag', '#ks-end', '#ks-endsub']) $(id).addEventListener('input', save);
  for (const id of ['#ks-fps', '#ks-slow', '#ks-quality']) $(id).addEventListener('change', () => { save(); renderReel(); });
  $('#ks-titles').addEventListener('click', save);
  $$('.ks-chip[data-a]').forEach(c => c.addEventListener('click', () => { save(); estimate(); }));
  setInterval(() => { if (!state.busy) estimate(); }, 3000);
  $('#ks-captions').value = DEFAULT_CAPTIONS.join('\n'); $('#ks-captions').addEventListener('input', save);
  restore(); showStyle(); renderReel();
  $('#ks-cancel').onclick = () => { $('#ks-cancel').disabled = true; status.textContent = 'Cancelling…'; film.cancelRender(); };
  if (promo) {
    $('#ks-promo').onclick = () => { settings(); render([...state.aspects].map(a => ({film: 'promo', aspect: a, ...styled(film.clipsOf(promo))}))); };
    $('#ks-promo-play').onclick = () => { if (state.busy) return; settings(); const j = styled(film.clipsOf(promo)); preview(null, j.clips, 'promo', {film: 'promo', ...j}); };
  }
  $('#ks-go').onclick = () => {
    const jobs = [];
    for (const a of state.aspects) {
      for (const c of $$('.ks-s:checked')) jobs.push({place: c.dataset.p, clips: [{place: c.dataset.p, shot: places[c.dataset.p].shots.find(s => s.id === c.dataset.s)}], aspect: a});
      for (const c of $$('.ks-f:checked')) jobs.push({film: c.dataset.f, clips: film.clipsOf(films[c.dataset.f]), aspect: a});
    }
    render(jobs);
  };
  addEventListener('resize', () => { if (!state.busy) film.frameCanvas(aspect()); });
  // open on a moving shot rather than an empty stage
  const first = promo ? film.clipsOf(promo) : [{place: 'valley', shot: places.valley?.shots[0]}];
  if (first[0]?.shot) { if (promo) { const j = styled(first); preview(null, j.clips, 'promo', {film: 'promo', ...j}); } else preview(null, first, 'promo', {}); }
}
