// Social-video styles for the film renderer and the studio preview. Pure 2D-canvas drawing over the
// rendered 3D frame, so the preview and the MP4 are drawn by the same code.
//   ramp      fast–slow–fast speed ramp inside every cut (camera moves linearly underneath)
//   whip      whip-pan / zoom-blur transitions at every cut instead of fades
//   captions  bold word-by-word creator captions (one line per beat) instead of the serif titles
//   timelapse day → night across the whole video
//   split     real photo vs 3D, top/bottom (9:16) or side by side (16:9), per clip that has a photo
export const DEFAULT_CAPTIONS = [
  'I built all of Kathmandu in 3D',
  'Every temple',
  'Every courtyard',
  'Every street',
  'Even the evening aarati',
  'Follow for the full tour',
];
export const TIMELAPSE = [.7, .875];

export const styleActive = st => !!(st && (st.whip || st.split || (st.captions && st.captions.length)));

// clip progress v (0..1) -> camera progress along the shot (and its cut slice)
export function shotTime(shot, v, st = {}) {
  let u = v;
  if (shot.dive) u = 1 - Math.pow(1 - v, 2.4);                                  // drop fast, settle on the subject
  else if (st.ramp) u = v + .55 * Math.sin(2 * Math.PI * v) / (2 * Math.PI);   // speed 1.55 → .45 → 1.55
  return shot.cut ? shot.cut[0] + (shot.cut[1] - shot.cut[0]) * u : u;
}
export const timelapseAt = p => TIMELAPSE[0] + (TIMELAPSE[1] - TIMELAPSE[0]) * Math.min(1, Math.max(0, p));

function cover(ctx, img, x, y, w, h, zoom = 1) {
  const iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
  if (!iw || !ih) return;
  const k = Math.max(w / iw, h / ih) * zoom, dw = iw * k, dh = ih * k;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore();
}
function label(ctx, text, x, y, u) {
  ctx.save(); ctx.font = `800 ${Math.round(30 * u)}px system-ui, -apple-system, sans-serif`;
  const pw = ctx.measureText(text).width + 34 * u, ph = 52 * u;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, pw, ph, ph / 2) : ctx.rect(x, y, pw, ph); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, x + 17 * u, y + ph / 2 + 1); ctx.restore();
}
// the 3D frame next to the person's real photo
function drawSplit(ctx, src, photo, w, h, p) {
  const portrait = h > w, u = portrait ? w / 1080 : h / 1080, sw = src.width, sh = src.height;
  if (portrait) {
    cover(ctx, photo, 0, 0, w, h / 2, 1.04 + .08 * p);
    const ch = sw * (h / 2) / w; ctx.drawImage(src, 0, (sh - ch) / 2, sw, ch, 0, h / 2, w, h / 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, h / 2 - 3 * u, w, 6 * u);
    label(ctx, 'REAL', 40 * u, h / 2 - 82 * u, u); label(ctx, '3D', 40 * u, h / 2 + 30 * u, u);
  } else {
    cover(ctx, photo, 0, 0, w / 2, h, 1.04 + .08 * p);
    const cw = sh * (w / 2) / h; ctx.drawImage(src, (sw - cw) / 2, 0, cw, sh, w / 2, 0, w / 2, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(w / 2 - 3 * u, 0, 6 * u, h);
    label(ctx, 'REAL', 40 * u, 40 * u, u); label(ctx, '3D', w / 2 + 40 * u, 40 * u, u);
  }
}
let scratch = null;
// o: {w, h, fps, style, photo, clipIndex, clipCount, frame, frames}
export function composeFrame(ctx, src, o) {
  const {w, h, style: st = {}, photo} = o, p = o.frames > 1 ? o.frame / (o.frames - 1) : 0;
  const T = Math.max(3, Math.round(.2 * (o.fps || 30)));
  let k = 0, dir = 1;
  if (st.whip) {
    if (o.clipIndex < o.clipCount - 1 && o.frame > o.frames - 1 - T) { k = ((o.frame - (o.frames - 1 - T)) / T) ** 2; dir = o.clipIndex % 2 ? -1 : 1; }
    else if (o.clipIndex > 0 && o.frame < T) { k = (1 - o.frame / T) ** 2; dir = (o.clipIndex - 1) % 2 ? 1 : -1; }
  }
  const target = k > .001 ? (scratch ||= document.createElement('canvas')) : ctx.canvas;
  if (target !== ctx.canvas && (target.width !== w || target.height !== h)) { target.width = w; target.height = h; }
  const g = target === ctx.canvas ? ctx : target.getContext('2d');
  if (st.split && photo) drawSplit(g, src, photo, w, h, p); else g.drawImage(src, 0, 0, w, h);
  if (target !== ctx.canvas) {
    // whip: a zoom punch smeared sideways, averaged over a few offsets (motion blur)
    const n = 7, z = 1 + .28 * k;
    for (let j = 0; j < n; j++) {
      const off = dir * k * w * .22 * (j / (n - 1) - .3), dw = w * z, dh = h * z;
      ctx.globalAlpha = 1 / (j + 1); ctx.drawImage(target, (w - dw) / 2 + off, (h - dh) / 2, dw, dh);
    }
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(255,255,255,${.22 * k * k})`; ctx.fillRect(0, 0, w, h);
  }
}

// bold creator captions, revealed word by word, the newest word popping in yellow
export function drawCaptions(ctx, w, h, lines, sec, total) {
  lines = (lines || []).map(l => String(l).trim()).filter(Boolean);
  if (!lines.length || total <= 0) return;
  // a short video keeps the first lines and always the last (the call to action), at least ~1.4 s each
  const fit = Math.max(1, Math.floor(total / 1.4));
  if (lines.length > fit) lines = fit === 1 ? lines.slice(0, 1) : [...lines.slice(0, fit - 1), lines[lines.length - 1]];
  const seg = total / lines.length, i = Math.min(lines.length - 1, Math.max(0, Math.floor(sec / seg))), local = sec - i * seg;
  const words = lines[i].split(/\s+/), per = Math.min(.3, seg * .5 / words.length);
  const shown = Math.min(words.length, Math.floor(local / per) + 1), age = local - (shown - 1) * per;
  const portrait = h > w, u = portrait ? w / 1080 : h / 1080, size = Math.round((portrait ? 86 : 70) * u), maxW = w * (portrait ? .8 : .7);
  ctx.save();
  ctx.font = `900 ${size}px "Arial Black", "Helvetica Neue", system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  const space = ctx.measureText(' ').width, rows = [[]]; let rw = 0;
  for (let j = 0; j < words.length; j++) {
    const ww = ctx.measureText(words[j]).width;
    if (rows[rows.length - 1].length && rw + space + ww > maxW) { rows.push([]); rw = 0; }
    rows[rows.length - 1].push({j, ww}); rw += (rw ? space : 0) + ww;
  }
  const lh = size * 1.18, y0 = (portrait ? h * .6 : h * .78) - (rows.length - 1) * lh / 2;
  rows.forEach((row, r) => {
    const width = row.reduce((t, x) => t + x.ww, 0) + space * (row.length - 1);
    let x = (w - width) / 2; const y = y0 + r * lh;
    for (const {j, ww} of row) {
      if (j < shown) {
        const current = j === shown - 1, s = current ? 1 + .25 * Math.max(0, 1 - age / .12) : 1;
        ctx.save(); ctx.translate(x + ww / 2, y); ctx.scale(s, s);
        ctx.lineWidth = size * .2; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText(words[j], -ww / 2, 0);
        ctx.fillStyle = current ? '#ffd23f' : '#fff'; ctx.fillText(words[j], -ww / 2, 0); ctx.restore();
      }
      x += ww + space;
    }
  });
  ctx.restore();
}

// Calm lines for a film: short serif phrases that rise and fade in the middle of the frame at set times
// in the whole film (beats: [{at, until, text, sub?}] in seconds).
export function drawBeats(ctx, w, h, beats, sec) {
  if (!beats?.length) return;
  const portrait = h > w, u = portrait ? w / 1080 : h / 1080;
  for (const b of beats) {
    const fadeIn = 1.1, fadeOut = .9;
    const a = Math.max(0, Math.min(1, (sec - b.at) / fadeIn, (b.until - sec) / fadeOut));
    if (a <= 0) continue;
    const ease = a * a * (3 - 2 * a), rise = (1 - Math.min(1, (sec - b.at) / fadeIn)) * 18 * u;
    const y = (portrait ? h * .47 : h * .5) + rise;
    ctx.save();
    ctx.globalAlpha = ease; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24 * u; ctx.fillStyle = '#fff';
    let size = (portrait ? 74 : 66) * u;
    ctx.font = `italic 500 ${Math.round(size)}px Georgia, 'Times New Roman', serif`;
    const max = w * .84, tw = ctx.measureText(b.text).width;
    if (tw > max) { size *= max / tw; ctx.font = `italic 500 ${Math.round(size)}px Georgia, 'Times New Roman', serif`; }
    ctx.fillText(b.text, w / 2, y);
    if (b.sub) { ctx.globalAlpha = ease * .85; ctx.fillStyle = '#f0c46a'; ctx.font = `${Math.round(30 * u)}px system-ui, -apple-system, sans-serif`; ctx.fillText(b.sub, w / 2, y + size * .95); }
    ctx.restore();
  }
}
