import { store } from './Store.js';

const KEY = 'ek.quality';

export class Quality {
  constructor(profiles, renderer) {
    this.profiles = profiles;
    this.renderer = renderer;
    this.samples = [];
    this.userChosen = false;
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage unavailable */ }
    const forced = new URLSearchParams(location.search).get('q');
    if (forced && profiles[forced]) { this.userChosen = true; store.set('quality', forced); }
    else if (saved && profiles[saved]) { this.userChosen = true; store.set('quality', saved); }
    else store.set('quality', this.detect());
  }

  detect() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const small = Math.min(screen.width, screen.height) < 820;
    const ua = navigator.userAgent;
    if ((touch && small) || /Android|iPhone|iPad|Mobile/i.test(ua)) return 'mobile';
    let gpu = '';
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    } catch { /* ignore */ }
    this.gpu = gpu;
    if (/Intel|Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(gpu) && !/Arc/i.test(gpu)) return 'balanced';
    if ((navigator.hardwareConcurrency || 4) <= 4) return 'balanced';
    return 'high';
  }

  get profile() { return this.profiles[store.get('quality')]; }

  choose(id) {
    this.userChosen = true;
    try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
    store.set('quality', id);
  }

  /** feed frame times; automatically steps down once if performance is poor */
  sample(dt) {
    if (this.userChosen || store.get('phase') === 'loading') return;
    this.samples.push(dt);
    if (this.samples.length < 240) return;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    this.samples.length = 0;
    const fps = 1 / avg;
    const q = store.get('quality');
    if (fps < 32 && q !== 'mobile') {
      const next = q === 'high' ? 'balanced' : 'mobile';
      store.set('quality', next);
      store.emit('toast', `Switched to ${this.profiles[next].label} for smoother motion`);
    }
  }
}
