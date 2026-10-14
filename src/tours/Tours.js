import { store } from '../core/Store.js';

// Guided cinematic tours: a sequence of fly-tos with a slow orbit while dwelling.
// Pausable, and any manual camera input (or Exit) returns to free exploration.
export class Tours {
  constructor({ data, rig, landmarks, discovery }) {
    this.list = data.tours; this.rig = rig; this.landmarks = landmarks; this.discovery = discovery;
    this.current = null; this.paused = false; this.token = 0;
  }

  async start(id) {
    const tour = this.list.find((t) => t.id === id);
    if (!tour) return;
    const token = ++this.token;
    this.current = tour; this.paused = false;
    store.set('phase', 'tour');
    store.emit('tour:start', tour);
    for (let i = 0; i < tour.stops.length; i++) {
      if (token !== this.token) return;
      const stop = tour.stops[i];
      store.emit('tour:stop', tour, i);
      if (stop.landmark) await this.landmarks.select(stop.landmark);
      else await this.discovery.open(stop.discovery, true);
      if (token !== this.token) return;
      this.rig.autoOrbit = 0.08;
      let t = 0;
      while (t < stop.dwell) {
        await new Promise((r) => setTimeout(r, 100));
        if (token !== this.token) return;
        if (!this.paused) t += 0.1;
      }
      this.rig.autoOrbit = 0;
    }
    if (token === this.token) this.stop(true);
  }

  togglePause() { this.paused = !this.paused; this.rig.autoOrbit = this.paused ? 0 : 0.08; store.emit('tour:pause', this.paused); }

  stop(finished = false) {
    if (!this.current) return;
    this.token++; this.current = null; this.rig.autoOrbit = 0; this.rig.cancelFlight();
    store.set('phase', 'explore');
    store.emit('tour:end', finished);
  }
}
