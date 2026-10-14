import { store } from '../core/Store.js';

// Experiences are data (public/data/experiences.json). Each occupies a layer slot
// (time / weather / festival / realm), so layers combine: Night + Monsoon, Tihar + Night, ...
// Systems named in `activates` are resolved through a registry, so new experiences — including a
// future "realm" such as RUDRA — plug in without touching the rest of the app.
export class ExperienceManager {
  constructor(data) {
    this.defs = data.experiences;
    this.registry = new Map();   // systemName -> { enable(params), disable() }
    this.active = { time: 'day', weather: null, festival: null, realm: null };
  }

  register(name, impl) { this.registry.set(name, impl); }
  get(id) { return this.defs.find((d) => d.id === id); }
  list(layer) { return this.defs.filter((d) => d.layer === layer && !d.hidden); }
  isAvailable(def) { return def && (def.status === 'live' || def.status === 'preview'); }

  /** toggle an experience; experiences in the same layer replace each other */
  activate(id) {
    const def = this.get(id);
    if (!this.isAvailable(def)) { store.emit('toast', `${def ? def.label : id} is being built — coming in a later update`); return false; }
    const layer = def.layer;
    const prevId = this.active[layer];
    if (prevId === id && layer !== 'time') { this.deactivate(layer); return true; }
    if (prevId) this.toggleSystems(this.get(prevId), false);
    this.active[layer] = id;
    this.toggleSystems(def, true);
    if (def.params && def.params.time !== undefined) store.set('timeTarget', def.params.time);
    store.set('experiences', { ...this.active });
    return true;
  }

  deactivate(layer) {
    const id = this.active[layer];
    if (!id) return;
    this.toggleSystems(this.get(id), false);
    this.active[layer] = null;
    store.set('experiences', { ...this.active });
  }

  toggleSystems(def, on) {
    for (const name of def.activates || []) {
      const s = this.registry.get(name);
      if (!s) continue;
      if (on) s.enable?.(def.params || {}); else s.disable?.();
    }
  }

  /** combined numeric parameter across active layers (multiplicative for densities) */
  param(name, fallback = 1) {
    let v = fallback;
    for (const id of Object.values(this.active)) {
      const d = id && this.get(id);
      if (d && d.params && d.params[name] !== undefined) v *= d.params[name] / (fallback || 1);
    }
    return v;
  }
}
