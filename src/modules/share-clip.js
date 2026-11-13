// Share a moment: record six seconds of the view as a vertical clip (the camera drifting slowly round),
// ending on the place's name, ready to save or share to Reels / TikTok / Stories.
import { cropFor, placeName } from './photo-mode.js';

export const CLIP = { seconds: 6, fps: 30, width: 720, height: 1280, outro: 1.6 };

// The best recording format this browser has: MP4 (H.264) where possible so it posts anywhere, else WebM.
export function pickMime(isSupported = t => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(t)) {
  for (const t of ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) if (isSupported(t)) return t;
  return null;
}
export const extFor = mime => (/mp4/.test(mime || '') ? 'mp4' : 'webm');

// How far into the closing title we are (0 before it starts, 1 at the end).
export const outroAt = (t, total = CLIP.seconds, len = CLIP.outro) => Math.min(1, Math.max(0, (t - (total - len)) / len));

function drawFrame(g, src, t, name) {
  const { width: W, height: H } = g.canvas, c = cropFor(src.width, src.height, W / H);
  // a slow push-in over the clip
  const z = 1 + .06 * (t / CLIP.seconds), sw = c.sw / z, sh = c.sh / z;
  g.drawImage(src, c.sx + (c.sw - sw) / 2, c.sy + (c.sh - sh) / 2, sw, sh, 0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const o = outroAt(t), e = o * o * (3 - 2 * o);
  if (e > 0) {
    g.fillStyle = `rgba(6,4,2,${.45 * e})`; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = e; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.fillStyle = '#f4efe6';
    let size = 64; g.font = `500 ${size}px "Cormorant Garamond", Georgia, serif`;
    const tw = g.measureText(name).width; if (tw > W * .86) { size *= W * .86 / tw; g.font = `500 ${size}px "Cormorant Garamond", Georgia, serif`; }
    g.fillText(name, W / 2, H * .46 + (1 - e) * 14);
    g.fillStyle = '#d29a3a'; g.fillRect(W / 2 - 50, H * .46 + size * .7, 100, 2);
    g.fillStyle = '#f0c46a'; g.font = '600 24px system-ui, -apple-system, sans-serif'; g.fillText('Explore Kathmandu in 3D', W / 2, H * .46 + size * .7 + 40);
    g.restore();
  }
}

export function installShareClip(app, store, photo) {
  const bar = document.querySelector('.photo-bar');
  const mime = pickMime();
  if (!bar || !mime || !HTMLCanvasElement.prototype.captureStream) return null;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'pm-clip'; btn.textContent = '🎬 6-second clip';
  bar.querySelector('.pm-shoot').after(btn);
  const sheet = document.createElement('dialog');
  sheet.className = 'photo-sheet clip-sheet';
  sheet.innerHTML = `<video playsinline loop muted autoplay></video><div class="ps-row"><button type="button" class="ps-save">Save clip</button><button type="button" class="ps-share" hidden>Share…</button><button type="button" class="ps-back">Done</button></div>`;
  document.body.append(sheet);
  let busy = false, url = null;

  async function record() {
    if (busy) return; busy = true;
    const out = document.createElement('canvas'); out.width = CLIP.width; out.height = CLIP.height;
    const g = out.getContext('2d'), name = placeName(app), src = app.renderer.domElement;
    const stream = out.captureStream(CLIP.fps), chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 });
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    const orbit = app.rig.autoOrbit; app.rig.autoOrbit = .1;
    document.body.classList.add('clip-recording'); btn.disabled = true;
    const t0 = performance.now();
    const off = store.on('frame', () => {
      const t = (performance.now() - t0) / 1000;
      drawFrame(g, src, Math.min(t, CLIP.seconds), name);
      btn.textContent = `● Recording ${Math.max(0, Math.ceil(CLIP.seconds - t))}`;
      if (t >= CLIP.seconds && rec.state === 'recording') rec.stop();
    });
    rec.start(250);
    await done; off();
    app.rig.autoOrbit = orbit; document.body.classList.remove('clip-recording'); btn.disabled = false; btn.textContent = '🎬 6-second clip'; busy = false;
    const blob = new Blob(chunks, { type: mime.split(';')[0] });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    const fileName = `kathmandu-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${extFor(mime)}`;
    const file = typeof File === 'function' ? new File([blob], fileName, { type: blob.type }) : null;
    sheet.querySelector('video').src = url;
    const share = sheet.querySelector('.ps-share');
    share.hidden = !(file && navigator.canShare?.({ files: [file] }));
    share.onclick = () => navigator.share({ files: [file], title: name, text: 'Explore Kathmandu in 3D' }).catch(() => {});
    sheet.querySelector('.ps-save').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.append(a); a.click(); a.remove(); };
    sheet.querySelector('.ps-back').onclick = () => sheet.close();
    sheet.showModal();
    return { bytes: blob.size, type: blob.type, name: fileName };
  }
  btn.onclick = () => record();
  return { record, mime };
}
