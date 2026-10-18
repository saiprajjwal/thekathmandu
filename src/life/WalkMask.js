import { assetUrl } from '../core/assets.js';

// Walk masks: one bit per ~0.7 m cell for each zone with streets, set where something stands on the ground
// (houses, temples, walls, shrines). Built offline by pipeline/walkmask/build_walkmask.py from the house layer
// and the zone models. People check it so they keep to open ground: walkers don't step sideways into a wall,
// people standing about in a square don't pick a spot inside a temple or walk through one to get there.
export class WalkMasks {
  constructor() { this.masks = []; this.index = null; this.pending = new Map(); this.listeners = []; }

  onLoad(fn) { this.listeners.push(fn); }

  async load(zone) {
    if (this.pending.has(zone)) return this.pending.get(zone);
    const job = (async () => {
      try {
        if (!this.index) this.index = await fetch(assetUrl('data/walkmask/index.json')).then((r) => r.json());
        const m = this.index[zone]; if (!m) return null;
        let buf = new Uint8Array(await fetch(assetUrl(`data/walkmask/${zone}.bits.gz`)).then((r) => r.arrayBuffer()));
        if (buf[0] === 0x1f && buf[1] === 0x8b) {   // still gzipped (the server didn't decode it for us)
          const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
          buf = new Uint8Array(await new Response(s).arrayBuffer());
        }
        const mask = { zone, ...m, bits: buf, x1: m.x0 + m.w * m.res, z1: m.z0 + m.h * m.res };
        this.masks.push(mask);
        for (const fn of this.listeners) fn(mask);
        return mask;
      } catch (e) { console.info('no walk mask for', zone, e?.message); return null; }
    })();
    this.pending.set(zone, job);
    return job;
  }

  /** true where the ground is taken (unknown ground counts as open) */
  blocked(x, z) {
    for (const m of this.masks) {
      if (x < m.x0 || x >= m.x1 || z < m.z0 || z >= m.z1) continue;
      const i = ((z - m.z0) / m.res | 0) * m.w + ((x - m.x0) / m.res | 0);
      return (m.bits[i >> 3] >> (i & 7) & 1) === 1;
    }
    return false;
  }

  /** is the straight line from a to b (three.js x/z) open all the way? */
  clear(ax, az, bx, bz, step = 0.06) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k <= n; k++) if (this.blocked(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false;
    return true;
  }

  /** nearest open spot within r of (x, z), or null */
  nearestOpen(x, z, r = 0.4) {
    if (!this.blocked(x, z)) return [x, z];
    for (let d = 0.06; d <= r; d += 0.06) {
      const n = Math.max(6, Math.round(d * 40));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        if (!this.blocked(px, pz)) return [px, pz];
      }
    }
    return null;
  }
}
