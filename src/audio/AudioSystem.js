import { store } from '../core/Store.js';

// Procedural, zero-download ambience built with the Web Audio API. Layers fade by camera altitude,
// distance to the old city and time of day. Never starts without a user gesture; master volume is low.
// Recorded field audio can later replace any layer by giving it a `url` in AMBIENCES.
export class AudioSystem {
  constructor() { this.ctx = null; this.layers = {}; this.enabled = false; this.mix = { city: 0, night: 0, birds: 0, wind: 0, temple: 0 }; }

  start() {
    if (this.ctx) return;
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    const noise = (type = 'pink') => {
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
          else { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.6; }
        }
      }
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s;
    };
    const layer = (name, src, filterType, freq, q = 0.7) => {
      const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master);
      this.layers[name] = { g, f };
    };
    layer('city', noise('brown'), 'lowpass', 420);       // distant traffic rumble
    layer('night', noise('brown'), 'lowpass', 220);      // quiet night hum
    layer('wind', noise('pink'), 'bandpass', 520, 0.4);  // altitude wind
    layer('rain', noise('pink'), 'highpass', 1200, 0.5); // monsoon rain hiss
    layer('rainLow', noise('brown'), 'lowpass', 600);    // drops on roofs / gutters
    this.birdGain = ctx.createGain(); this.birdGain.gain.value = 0; this.birdGain.connect(this.master);
    this.templeGain = ctx.createGain(); this.templeGain.gain.value = 0; this.templeGain.connect(this.master);
    this.hornGain = ctx.createGain(); this.hornGain.gain.value = 0; this.hornGain.connect(this.master);
    this.nextBird = 0; this.nextBell = 2; this.nextHorn = 1;
  }

  setEnabled(v) {
    this.enabled = v;
    if (v) { this.start(); this.ctx.resume(); }
    if (this.ctx) this.master.gain.setTargetAtTime(v ? 0.55 : 0, this.ctx.currentTime, v ? 2.5 : 0.4);
    store.set('sound', v);
  }

  chirp(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const f0 = 2600 + Math.random() * 2200;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * (0.6 + Math.random() * 0.8), t + 0.09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(this.birdGain); o.start(t); o.stop(t + 0.15);
  }

  bell(t) {
    const c = this.ctx, base = 420 + Math.random() * 240;
    for (const [mul, amp, dec] of [[1, 0.12, 3.5], [2.76, 0.05, 2.2], [5.4, 0.03, 1.2], [8.9, 0.015, 0.6]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = base * mul; g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g); g.connect(this.templeGain); o.start(t); o.stop(t + dec + 0.1);
    }
  }

  horn(t) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    const fr = 380 + Math.random() * 260, dur = 0.12 + Math.random() * 0.25;
    o.type = 'square'; o2.type = 'square'; o.frequency.value = fr; o2.frequency.value = fr * 1.26;
    f.type = 'lowpass'; f.frequency.value = 1400;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.02); g.gain.setValueAtTime(0.025, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.hornGain); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }

  setRain(level) { this.rainLevel = level; }

  /** distant thunder: low rumble arriving `delay` seconds after the flash */
  thunder(delay = 3) {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx, t = c.currentTime + delay, len = 3.5;
    const buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 6; }
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + len);
  }

  noiseBurst(t, len, type, freq, peak) {
    const c = this.ctx, buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + len);
  }

  /** Tihar sky rocket: whistle up, then a boom and crackle; `delay` = distance lag in seconds */
  firework(delay = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx, t0 = c.currentTime, t = t0 + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(900, t0); o.frequency.exponentialRampToValueAtTime(2400, t0 + 0.7);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.025, t0 + 0.1); g.gain.linearRampToValueAtTime(0, t0 + 0.7);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 0.75);
    const vol = 0.35 / (1 + delay);
    this.noiseBurst(t + 0.2, 1.2, 'lowpass', 260, vol);
    for (let i = 0; i < 10; i++) this.noiseBurst(t + 0.35 + Math.random() * 0.9, 0.04, 'highpass', 2500, vol * 0.25);
  }

  /** dhime drum hit (Newar barrel drum) */
  dhime(v = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.18);
    g.gain.setValueAtTime(0.32 * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.25);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.3);
    this.noiseBurst(t, 0.03, 'bandpass', 900, 0.08 * v);
  }

  /** bhusya cymbals */
  bhusya(v = 0.5) {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst(this.ctx.currentTime, 0.35, 'highpass', 5000, 0.05 * v);
  }

  /** a string of firecrackers popping somewhere nearby */
  cracker() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime, n = 1 + ((Math.random() * 6) | 0), v = 0.06 + Math.random() * 0.1;
    for (let i = 0; i < n; i++) this.noiseBurst(t + i * (0.05 + Math.random() * 0.08), 0.06, 'bandpass', 1200 + Math.random() * 1500, v);
  }

  /** altitude: camera height above ground; cityProx: 0..1 closeness to a detailed zone; templeProx 0..1; night 0..1 */
  update(dt, { altitude, cityProx, templeProx, night, traffic = 1 }) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime, k = 0.6;
    const low = Math.max(0, 1 - altitude / 160);
    const set = (g, v) => g.gain.setTargetAtTime(v, now, k);
    set(this.layers.city.g, (0.12 + 0.55 * low * cityProx) * (1 - 0.7 * night) * traffic);
    set(this.layers.night.g, 0.25 * night * (0.4 + 0.6 * low));
    set(this.layers.wind.g, 0.06 + 0.3 * Math.min(1, altitude / 500) + 0.12 * (this.rainLevel || 0));
    const rl = this.rainLevel || 0;
    set(this.layers.rain.g, 0.32 * rl * (0.5 + 0.5 * low));
    set(this.layers.rainLow.g, 0.22 * rl * low);
    this.layers.wind.f.frequency.setTargetAtTime(380 + 300 * Math.sin(now * 0.13), now, 1.5);
    set(this.birdGain, 0.5 * (1 - night) * Math.max(0.2, low) * (1 - 0.85 * (this.rainLevel || 0)));
    set(this.templeGain, 0.7 * templeProx * low);
    set(this.hornGain, 0.8 * low * cityProx * (1 - 0.8 * night) * traffic);
    if (now > this.nextBird) { this.chirp(now + 0.02); if (Math.random() < 0.6) this.chirp(now + 0.16); this.nextBird = now + 0.4 + Math.random() * 2.6; }
    if (now > this.nextBell) { this.bell(now + 0.02); this.nextBell = now + 5 + Math.random() * 12; }
    if (now > this.nextHorn) { this.horn(now + 0.02); if (Math.random() < 0.3) this.horn(now + 0.35); this.nextHorn = now + 1.2 + Math.random() * 5; }
  }
}
