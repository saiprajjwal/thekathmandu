// Sounds of each place, made live in the browser (no audio files): every place has a signature that fades in
// as you come near and fades out as you leave or fly up. Continuous beds (river, crowd, chant, wheels) are
// shared nodes whose level follows how close the nearest matching place is; one-off sounds (bells, bowls,
// conch, pigeons, monkeys, shutters, prayer-wheel creaks) are scheduled at random intervals while near.

// [id, lat, lon, radius in world units (1 = 12 m), profile]
export const SOUND_PLACES = [
  ['boudhanath', 27.72139, 85.36204, 12, 'stupa'],
  ['swayambhunath', 27.71494, 85.29039, 12, 'hillStupa'],
  ['pashupatinath', 27.71046, 85.34867, 13, 'ghat'],
  ['kathmandu-durbar', 27.70429, 85.30656, 13, 'square'],
  ['patan-durbar', 27.67345, 85.32504, 11, 'square'],
  ['bhaktapur-durbar', 27.67208, 85.42813, 11, 'square'],
  ['nyatapola', 27.67141, 85.42937, 8, 'square'],
  ['dattatreya-square', 27.67353, 85.43523, 7, 'square'],
  ['pottery-square', 27.66989, 85.42773, 5, 'pottery'],
  ['thimi', 27.67592, 85.38532, 6, 'pottery'],
  ['asan', 27.70728, 85.31228, 7, 'market'],
  ['indra-chowk', 27.70602, 85.30961, 6, 'market'],
  ['new-road', 27.70316, 85.31295, 9, 'market'],
  ['budhanilkantha', 27.77806, 85.36222, 8, 'water'],
  ['gokarna', 27.73934, 85.38783, 8, 'water'],
  ['dakshinkali', 27.60526, 85.26349, 9, 'forest'],
  ['changunarayan', 27.71635, 85.42790, 8, 'forest'],
  ['kirtipur', 27.67948, 85.27650, 8, 'square'],
  ['thamel', 27.71530, 85.31230, 9, 'thamel'],
  ['basantapur', 27.70345, 85.30745, 4, 'bazaar'],
  ['freak-street', 27.70290, 85.30800, 3, 'bazaar'],
  ['mangal-bazaar', 27.67250, 85.32480, 3, 'bazaar'],
];

// What each profile is made of: continuous beds (0..1 level) and one-off events (mean seconds between).
export const PROFILES = {
  stupa:     { beds: { chant: .8, crowd: .35 },           events: { bowl: 7, wheel: 4, bell: 14 } },
  hillStupa: { beds: { chant: .45, crowd: .25 },          events: { bowl: 9, monkey: 6, bell: 12, pigeon: 10 } },
  ghat:      { beds: { river: .8, crowd: .3 },            events: { bell: 3.5, conch: 26 } },
  square:    { beds: { crowd: .7 },                       events: { pigeon: 5, bell: 9, flutter: 12 } },
  pottery:   { beds: { crowd: .35, wheel: .7 },           events: { tap: 1.6, pigeon: 14 } },
  market:    { beds: { crowd: 1 },                        events: { shutter: 9, bell: 20, hawker: 7, horn: 9, sizzle: 14, clink: 16 } },
  bazaar:    { beds: { crowd: .85 },                      events: { sizzle: 5, clink: 6, hawker: 8, pigeon: 7, bell: 16 } },     // street food and tea
  thamel:    { beds: { crowd: .9 },                       events: { horn: 5, music: 16, hawker: 9, sizzle: 9, clink: 11, bowl: 20 } },
  water:     { beds: { river: .55, crowd: .2 },           events: { bell: 8 } },
  forest:    { beds: { river: .25 },                      events: { bell: 10, bird: 3 } },
};

// How near a place you are, 0..1: full inside half the radius, fading to nothing at the radius,
// and fading with height (nothing above ~60 units, about 700 m).
export function nearness(dist, radius, altitude) {
  const d = Math.max(0, Math.min(1, (radius - dist) / (radius * .5)));
  const h = Math.max(0, Math.min(1, 1 - (altitude - 6) / 54));
  return d * h;
}

// The level of every bed and the rate of every event at a point: the strongest matching place wins.
export function mixAt(places, x, z, altitude) {
  const beds = {}, events = {};
  for (const p of places) {
    const k = nearness(Math.hypot(p.x - x, p.z - z), p.radius, altitude);
    if (k <= 0) continue;
    const prof = PROFILES[p.profile];
    for (const [b, v] of Object.entries(prof.beds)) beds[b] = Math.max(beds[b] || 0, v * k);
    for (const [e, mean] of Object.entries(prof.events)) events[e] = Math.max(events[e] || 0, k / mean);   // events per second
  }
  return { beds, events };
}

export function installPlaceSounds(audio, toWorld) {
  const places = SOUND_PLACES.map(([id, lat, lon, radius, profile]) => { const w = toWorld(lat, lon); return { id, x: w.x, z: w.z, radius, profile }; });
  let built = null;
  const noise = (ctx, kind = 'pink', seconds = 4) => {
    const n = ctx.sampleRate * seconds, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, br = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { br = (br + .02 * w) / 1.02; d[i] = br * 3.2; }
      else { b0 = .997 * b0 + w * .0296; b1 = .985 * b1 + w * .0325; b2 = .95 * b2 + w * .048; d[i] = (b0 + b1 + b2 + w * .05) * .6; }
    }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s;
  };
  function build() {
    const ctx = audio.ctx, out = ctx.createGain(); out.gain.value = .9; out.connect(audio.master);
    const bed = (name, node, level0 = 0) => { const g = ctx.createGain(); g.gain.value = level0; node.connect(g); g.connect(out); return [name, g]; };
    // river: brown noise, gently moving lowpass
    const river = ctx.createBiquadFilter(); river.type = 'lowpass'; river.frequency.value = 900; noise(ctx, 'brown').connect(river);
    // crowd babble: pink noise through a few speech bands, each slowly swelling and fading
    const crowd = ctx.createGain(); crowd.gain.value = 1;
    for (const [f, q] of [[380, 2.2], [700, 2.4], [1150, 2.8], [1900, 3]]) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const am = ctx.createGain(); am.gain.value = .5;
      const lfo = ctx.createOscillator(); lfo.frequency.value = .7 + Math.random() * 1.6; const lg = ctx.createGain(); lg.gain.value = .45; lfo.connect(lg); lg.connect(am.gain); lfo.start();
      noise(ctx).connect(bp); bp.connect(am); am.connect(crowd);
    }
    // monks' chant: low voices (root and fifth) through an "om" vowel, breathing slowly
    const chant = ctx.createGain(); chant.gain.value = 0;
    const vowel = ctx.createBiquadFilter(); vowel.type = 'bandpass'; vowel.frequency.value = 480; vowel.Q.value = 1.4;
    const nasal = ctx.createBiquadFilter(); nasal.type = 'lowpass'; nasal.frequency.value = 900;
    for (const [hz, g] of [[98, .5], [98.6, .4], [147, .25], [196, .12]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(vowel); o.start(); }
    vowel.connect(nasal); nasal.connect(chant);
    const breath = ctx.createOscillator(); breath.frequency.value = .11; const bg = ctx.createGain(); bg.gain.value = .35; breath.connect(bg); bg.connect(chant.gain); breath.start();
    const chantBase = ctx.createConstantSource ? ctx.createConstantSource() : null; if (chantBase) { chantBase.offset.value = .55; chantBase.connect(chant.gain); chantBase.start(); }
    // potter's wheel: a low hum with a slow wobble
    const wheel = ctx.createGain(); wheel.gain.value = 1;
    const hum = ctx.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 58; const wob = ctx.createOscillator(); wob.frequency.value = 2.2; const wg = ctx.createGain(); wg.gain.value = 4; wob.connect(wg); wg.connect(hum.frequency); hum.start(); wob.start();
    const hl = ctx.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 300; hum.connect(hl); hl.connect(wheel);
    built = { ctx, out, beds: Object.fromEntries([bed('river', river), bed('crowd', crowd), bed('chant', chant), bed('wheel', wheel)]), next: {} };
  }

  // one-off sounds
  const env = (g, t, peak, attack, decay) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(1e-4, t + attack + decay); };
  const tone = (t, hz, type, peak, attack, decay, dest, glide) => { const { ctx } = built, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); if (glide) o.frequency.exponentialRampToValueAtTime(hz * glide, t + attack + decay); env(g, t, peak, attack, decay); o.connect(g); g.connect(dest || built.out); o.start(t); o.stop(t + attack + decay + .05); };
  const burst = (t, dur, f, q, peak) => { const { ctx } = built, s = noise(ctx, 'pink', .5), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; env(g, t, peak, .005, dur); s.connect(bp); bp.connect(g); g.connect(built.out); s.stop(t + dur + .1); };
  const EVENTS = {
    bell: (t, k) => { const f = 380 + Math.random() * 380; for (const [m, a, d] of [[1, .1, 3], [2.76, .045, 2], [5.4, .025, 1.1], [8.9, .012, .5]]) tone(t, f * m, 'sine', a * k, .004, d); },
    bowl: (t, k) => { const f = 220 + Math.random() * 140; for (const [m, a, d] of [[1, .09, 7], [1.004, .07, 7], [2.71, .035, 4.5], [5.1, .012, 2.2]]) tone(t, f * m, 'sine', a * k, .05, d); },
    conch: (t, k) => { const { ctx } = built, o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(270, t); o.frequency.linearRampToValueAtTime(300, t + .9); o.frequency.setValueAtTime(300, t + 2.6); o.frequency.linearRampToValueAtTime(240, t + 3.1); lp.type = 'lowpass'; lp.frequency.value = 1300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * k, t + .5); g.gain.setValueAtTime(.05 * k, t + 2.7); g.gain.linearRampToValueAtTime(0, t + 3.2); o.connect(lp); lp.connect(g); g.connect(built.out); o.start(t); o.stop(t + 3.3); },
    pigeon: (t, k) => { const f = 330 + Math.random() * 60; for (let i = 0; i < 3; i++) tone(t + i * .32, f * (i === 1 ? 1.08 : 1), 'sine', .05 * k, .04, .22, null, .82); },
    flutter: (t, k) => { for (let i = 0; i < 9; i++) burst(t + i * .07 + Math.random() * .02, .05, 900 + Math.random() * 600, 1.2, .05 * k); },
    monkey: (t, k) => { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) tone(t + i * .14, 1100 + Math.random() * 900, 'triangle', .03 * k, .01, .1, null, 1.6); },
    wheel: (t, k) => { for (let i = 0; i < 2; i++) burst(t + i * .18, .09, 700 + Math.random() * 300, 6, .035 * k); },   // prayer-wheel creak
    tap: (t, k) => { burst(t, .06, 240, 3, .06 * k); burst(t + .02, .04, 1600, 4, .02 * k); },                            // clay being shaped
    shutter: (t, k) => { const n = 14; for (let i = 0; i < n; i++) burst(t + i * .045, .035, 1900 + i * 25, 2, .035 * k * (1 - i / n)); },
    hawker: (t, k) => { const base = 190 + Math.random() * 80, n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) { const { ctx } = built, o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * (i % 2 ? 1.12 : 1), t + i * .34); bp.type = 'bandpass'; bp.frequency.value = 800 + Math.random() * 500; bp.Q.value = 3; env(g, t + i * .34, .022 * k, .03, .26); o.connect(bp); bp.connect(g); g.connect(built.out); o.start(t + i * .34); o.stop(t + i * .34 + .35); } },
    // oil and steam at a food stall: a hiss that rises and settles
    sizzle: (t, k) => { const { ctx } = built, src = noise(ctx, 'pink', 2), hp = ctx.createBiquadFilter(), g = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 3200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035 * k, t + .15); g.gain.exponentialRampToValueAtTime(1e-4, t + 1.6); src.connect(hp); hp.connect(g); g.connect(built.out); src.stop(t + 1.8); },
    // tea glasses set down and stirred
    clink: (t, k) => { const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const f = 2800 + Math.random() * 1400; tone(t + i * .13, f, 'sine', .022 * k, .002, .25); tone(t + i * .13, f * 2.4, 'sine', .008 * k, .002, .12); } },
    // a motorbike horn somewhere down the lane, one or two beeps
    horn: (t, k) => { const n = 1 + (Math.random() * 2 | 0), f = 380 + Math.random() * 120; for (let i = 0; i < n; i++) { tone(t + i * .22, f, 'square', .012 * k, .01, .14); tone(t + i * .22, f * 1.26, 'square', .008 * k, .01, .14); } },
    // a few notes of a song from a shop doorway (a bansuri-like pentatonic phrase)
    music: (t, k) => { const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2], base = 392; let at = t; for (let i = 0; i < 7; i++) { const d = .32 + Math.random() * .3; tone(at, base * scale[Math.random() * scale.length | 0], 'sine', .02 * k, .06, d); at += d * .85; } },
    bird: (t, k) => { const f = 2400 + Math.random() * 1800; for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) tone(t + i * .11, f * (1 + i * .06), 'sine', .025 * k, .01, .07, null, .7); },
  };

  return {
    places,
    update(dt, { x, z, altitude }) {
      if (!audio.ctx || !audio.enabled) return;
      if (!built) build();
      const { beds, events } = mixAt(places, x, z, altitude), t = built.ctx.currentTime;
      for (const [name, g] of Object.entries(built.beds)) {
        const peak = { river: .22, crowd: .16, chant: .1, wheel: .12 }[name];
        g.gain.setTargetAtTime((beds[name] || 0) * peak, t, .8);
      }
      for (const [name, rate] of Object.entries(events)) {
        if (rate <= 0) continue;
        built.next[name] ??= t + Math.random() / rate;
        if (t >= built.next[name]) {
          EVENTS[name]?.(t + .02, Math.min(1, rate * 3 + .3));
          built.next[name] = t + (.4 + Math.random() * 1.2) / rate;      // a random gap around the mean
        }
      }
      for (const name of Object.keys(built.next)) if (!events[name]) delete built.next[name];
      return { beds, events };
    },
  };
}
