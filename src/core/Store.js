// Tiny global state + event bus. Systems subscribe to keys instead of calling each other directly,
// which keeps world / experiences / audio / UI decoupled.
export class Store {
  constructor(initial = {}) {
    this.state = { ...initial };
    this.listeners = new Map();
  }
  get(key) { return this.state[key]; }
  set(key, value) {
    const prev = this.state[key];
    if (prev === value) return;
    this.state[key] = value;
    this.emit(key, value, prev);
  }
  patch(obj) { for (const k in obj) this.set(k, obj[k]); }
  on(key, fn) {
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key).add(fn);
    return () => this.listeners.get(key).delete(fn);
  }
  emit(key, ...args) {
    const set = this.listeners.get(key);
    if (set) for (const fn of [...set]) fn(...args);
    const any = this.listeners.get('*');
    if (any) for (const fn of [...any]) fn(key, ...args);
  }
}

export const store = new Store({
  phase: 'loading',        // loading | intro | explore | tour
  time: 0.30,              // 0..1 fraction of a day (0.25 sunrise, 0.5 noon, 0.75 sunset)
  timeTarget: 0.42,
  experiences: { time: 'day', weather: null, festival: null, realm: null },
  quality: 'balanced',
  sound: false,
  selected: null,          // landmark / discovery id
  panel: null,             // which UI panel is open
});
