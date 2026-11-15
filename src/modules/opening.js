// The opening. A short pre-rendered film of the valley at its best (lamps at dusk, carved windows, pagodas),
// graded and letterboxed, that cross-fades into the live 3D view over Durbar Square. If the film can't play
// (data saver, autoplay blocked, slow network), the same kind of close-up cuts are flown live in the 3D view.
// Tapping Enter brings in the score: a drone that swells and a temple bell.

// Live close-ups at Durbar Square, from the film shots (film coords: [x, y, height above ground]).
export const LIVE_CUTS = [
  { secs: 4.2, time: .31, lens: [32, 45], keys: [{ cam: [2.65, .7, .35], look: [2.65, 3, .8] }, { cam: [2.65, 1.6, .75], look: [2.65, 3, .95] }] },
  { secs: 4.2, time: .3, lens: [20, 24], keys: [{ cam: [3.15, 1.5, .08], look: [.03, 1.93, 1.3] }, { cam: [2.85, 1.75, .75], look: [.03, 1.93, 1.8] }] },
  { secs: 5.2, time: .32, lens: [28, 35], keys: [{ cam: [-7, -10, 5.5], look: [.03, 1.93, .8] }, { cam: [3.5, -6, 3.4], look: [6, 2.5, 1] }, { cam: [9.5, -6.5, 4.6], look: [14.68, 7.83, 1.8] }] },
];
export const FILM = {
  landscape: 'media/opening5-16x9.mp4', landscapeHD: 'media/opening5-16x9-hd.mp4', landscapeQHD: 'media/opening5-16x9-qhd.mp4',
  portrait: 'media/opening5-9x16.mp4', portraitHD: 'media/opening5-9x16-hd.mp4', portraitQHD: 'media/opening5-9x16-qhd.mp4',
  poster: 'media/opening-poster-day.jpg',
};

// From 4K masters: 1440p for sharp screens, 1080p for ordinary ones, 720p for slow or data-saving
// connections. px is the screen's short side in real pixels.
export function filmSource({ width, height, dpr = 1, effectiveType, saveData = false }) {
  const portrait = height > width * 1.05;
  const fast = !effectiveType || effectiveType === '4g';
  if (saveData || !fast) return portrait ? FILM.portrait : FILM.landscape;
  const px = (portrait ? width : height) * dpr;
  if (px >= 1100) return portrait ? FILM.portraitQHD : FILM.landscapeQHD;
  if (px >= 600) return portrait ? FILM.portraitHD : FILM.landscapeHD;
  return portrait ? FILM.portrait : FILM.landscape;
}



const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

// Camera at progress u (0..1) through a cut: positions eased along the keys, lens zooming.
export function shotPose(shot, u, heightAt = () => 0) {
  const k = shot.keys, s = smooth(Math.min(1, Math.max(0, u))) * (k.length - 1), i = Math.min(k.length - 2, Math.floor(s)), f = s - i;
  const at = (p, q) => { const x = lerp(p[0], q[0], f), y = lerp(p[1], q[1], f), h = lerp(p[2], q[2], f); return [x, heightAt(x, -y) + h, -y]; };
  const lens = Array.isArray(shot.lens) ? lerp(shot.lens[0], shot.lens[1], smooth(u)) : shot.lens;
  return { cam: at(k[i].cam, k[i + 1].cam), look: at(k[i].look, k[i + 1].look), fov: 2 * Math.atan(12 / lens) * 180 / Math.PI };
}

// Which cut is on screen at t seconds, and how far through it.
export function cutAt(cuts, t) {
  let start = 0;
  for (let i = 0; i < cuts.length; i++) {
    if (t < start + cuts[i].secs) return { index: i, u: (t - start) / cuts[i].secs, local: t - start };
    start += cuts[i].secs;
  }
  return { index: cuts.length - 1, u: 1, local: cuts[cuts.length - 1].secs, done: true };
}
export const cutsLength = cuts => cuts.reduce((t, c) => t + c.secs, 0);

// Film when it can play; live cuts when the visitor saves data or the film never starts.
export function chooseMode({ saveData = false, reducedMotion = false, canPlayMp4 = true } = {}) {
  if (reducedMotion) return 'none';
  return saveData || !canPlayMp4 ? 'live' : 'film';
}

// The score: a warm drone (root, fifth, octave) that opens up and swells, then settles under the ambience.
export function playSwell(ctx, dest, { root = 110, at = ctx.currentTime + .05, rise = 4.5, hold = 3, fall = 9, level = .16 } = {}) {
  const out = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, at); lp.frequency.exponentialRampToValueAtTime(2600, at + rise); lp.frequency.exponentialRampToValueAtTime(700, at + rise + hold + fall);
  out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(level, at + rise); out.gain.setValueAtTime(level, at + rise + hold); out.gain.exponentialRampToValueAtTime(1e-4, at + rise + hold + fall);
  lp.connect(out); out.connect(dest);
  const end = at + rise + hold + fall + .1;
  for (const [ratio, gain, detune] of [[1, .5, -4], [1, .5, 4], [1.5, .32, 2], [2, .26, -3], [3, .1, 5], [.5, .4, 0]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = ratio === .5 ? 'sine' : 'sawtooth'; o.frequency.value = root * ratio; o.detune.value = detune; g.gain.value = gain * (ratio === .5 ? 1 : .35);
    o.connect(g); g.connect(lp); o.start(at); o.stop(end);
  }
  return end;
}

// A temple bell struck once, ringing long.
export function strikeBell(ctx, dest, at = ctx.currentTime + .05, pitch = 392, level = .22) {
  for (const [ratio, gain, decay] of [[1, 1, 6], [2.76, .45, 3.5], [5.4, .25, 2], [8.9, .12, 1.1], [.5, .3, 7]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = pitch * ratio; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * gain, at + .008); g.gain.exponentialRampToValueAtTime(1e-4, at + decay);
    o.connect(g); g.connect(dest); o.start(at); o.stop(at + decay + .1);
  }
}

// The film element, the grade, and the fallback decision. Returns a controller the intro loop drives.
export function installOpening({ reducedMotion = false } = {}) {
  const forced = new URLSearchParams(location.search).get('opening');   // ?opening=live|film for testing
  const mode0 = ['live', 'film'].includes(forced) && !reducedMotion ? forced : chooseMode({ saveData: !!navigator.connection?.saveData, reducedMotion, canPlayMp4: !!document.createElement('video').canPlayType?.('video/mp4') });
  const grade = document.createElement('div'); grade.className = 'opening-grade'; grade.setAttribute('aria-hidden', 'true');
  document.body.append(grade);
  const ctl = { mode: mode0, playing: false, ended: false, video: null, grade, onEnd: null, onFail: null };
  if (mode0 !== 'film') return ctl;
  const v = document.createElement('video');
  v.className = 'opening-film'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true'); v.poster = FILM.poster; v.src = filmSource({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio || 1, effectiveType: navigator.connection?.effectiveType, saveData: !!navigator.connection?.saveData });
  document.body.append(v); ctl.video = v;
  // If the full-HD file won't play, try the lighter one before falling back to the live cuts.
  const giveUp = () => { if (ctl.mode !== 'film' || ctl.playing) return; ctl.mode = 'live'; v.remove(); ctl.video = null; ctl.onFail?.(); };
  const fail = () => {
    if (ctl.mode !== 'film' || ctl.playing) return;
    const step = { [FILM.landscapeQHD]: FILM.landscapeHD, [FILM.landscapeHD]: FILM.landscape, [FILM.portraitQHD]: FILM.portraitHD, [FILM.portraitHD]: FILM.portrait };
    const lighter = Object.entries(step).find(([from]) => v.src.endsWith(from))?.[1] ?? null;
    if (lighter) { v.src = lighter; v.play().catch(giveUp); arm(); return; }
    giveUp();
  };
  // a big file gets time to arrive; a hidden page (minimised window) never gives up
  let timer = 0;
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => (document.hidden ? arm() : fail()), 10000); };
  arm();
  v.addEventListener('playing', () => { clearTimeout(timer); ctl.playing = true; v.classList.add('on'); }, { once: true });
  v.addEventListener('error', fail);
  v.addEventListener('ended', () => { ctl.ended = true; ctl.onEnd?.(); });
  v.play().catch(() => { if (!document.hidden) fail(); });
  ctl.time = () => v.currentTime;
  ctl.duration = () => v.duration || 18;
  ctl.fadeOut = () => { v.classList.add('out'); setTimeout(() => { v.pause(); v.remove(); }, 2000); };
  return ctl;
}
