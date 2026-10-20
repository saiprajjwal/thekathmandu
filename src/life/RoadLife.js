import * as THREE from 'three';
import { Traffic } from '../traffic/Traffic.js';

// Life on the roads between the detailed places. The valley-wide road layer (RoadLOD, every OSM road from
// trunk to residential lane) gets vehicles and walkers around wherever the visitor is looking, so the city
// between Thamel and Boudha or Patan and Bhaktapur is as busy as the squares:
//  - vehicles: a second traffic system that drives on the road layer's lanes near the focus (the zones keep
//    their own street traffic), re-laid when the focus moves on; more on the ring road and arterials;
//  - walkers: road-layer lanes and streets near the focus are handed to the crowd as walks (sides of the road),
//    so its usual re-seeding brings people onto them.

const LANE_W = [5, 3.5, 2, 0.8];          // by road class: trunk/primary, secondary, tertiary, residential (also how busy)
const ROAD_W = [0.9, 0.7, 0.5, 0.3];      // the road layer's ribbon widths
const WALK_CLASSES = new Set([1, 2, 3]);

class RoadTraffic extends Traffic {
  constructor(scene, terrain, models) {
    super(scene, terrain);
    this.group.name = 'road-traffic';
    this.models = models;
    this.buildHeadlights();
  }
  /** new lanes round a moved focus. Vehicles on a road that is still in the set stay where they are; the rest
   *  move to roads in the outer ring, where a car appearing is not noticed (no rebuild, nothing jumps). */
  setLanes(lanes, focus) {
    const old = new Map();
    for (const v of this.vehicles) if (v.lane?.road != null) old.set(v, { road: v.lane.road, s: v.s, dir: v.dir });
    this.lanes = [];
    for (const l of lanes) { const lane = this.addLane(l.pts, l.w, false); if (lane) { lane.off = l.off; lane.road = l.road; } }
    if (!this.lanes.length) {
      for (const m of this.meshes) { this.group.remove(m); m.dispose(); }
      this.meshes = []; this.vehicles = []; this.headGeo.setDrawRange(0, 0);
      return;
    }
    this.connect();
    if (this.vehicles.length !== this.max || !this.meshes.length) { this.rebuild(); return; }
    const byRoad = new Map(this.lanes.map((l) => [l.road, l]));
    const outer = this.lanes.filter((l) => { const m = l.p[l.p.length >> 1]; return Math.hypot(m.x - focus.x, m.z - focus.z) > 70; });
    const pool = outer.length ? outer : this.lanes;
    const total = pool.reduce((a, l) => a + l.len * l.w, 0);
    for (const v of this.vehicles) {
      const o = old.get(v), keep = o && byRoad.get(o.road);
      if (keep) { v.lane = keep; v.s = Math.min(o.s, keep.len); v.dir = o.dir; continue; }
      let r = Math.random() * total, lane = pool[0];
      for (const l of pool) { r -= l.len * l.w; if (r <= 0) { lane = l; break; } }
      v.lane = lane; v.s = Math.random() * lane.len; v.dir = Math.random() < 0.5 ? 1 : -1;
    }
  }
}

export class RoadLife {
  constructor({ scene, terrain, traffic, pedestrians, streamer, roadLod }) {
    Object.assign(this, { scene, terrain, traffic, pedestrians, streamer, roadLod });
    this.roads = []; this.grid = new Map(); this.cell = 60;
    this.at = new THREE.Vector3(1e9, 0, 1e9);
    this.walked = new Set();
    this.radius = 230; this.max = 120; this.timer = 0;
  }

  /** read the road layer once it has loaded */
  init() {
    const D = this.roadLod.data, S = this.roadLod.meta?.scale;
    if (!D || !this.traffic.models) return false;
    for (let i = 0; i < D.length;) {
      const c = D[i], n = D[i + 1]; i += 2;
      const pts = [];
      for (let k = 0; k < n; k++, i += 2) pts.push([D[i] / S, D[i + 1] / S]);
      if (pts.length < 2) continue;
      let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      if (len < 1.2) continue;
      const m = pts[pts.length >> 1];
      const r = { id: this.roads.length, c, pts, len, mx: m[0], mz: m[1] };
      this.roads.push(r);
      const key = `${Math.floor(m[0] / this.cell)},${Math.floor(m[1] / this.cell)}`;
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(r);
    }
    this.cars = new RoadTraffic(this.scene, this.terrain, this.traffic.models);
    this.ready = true;
    return true;
  }

  setQuality(p) {
    this.max = Math.round((p.vehicles || 150) * 0.55);
    this.radius = p.label === 'Mobile' ? 150 : 230;
    if (this.cars) { this.cars.max = this.max; this.cars.rebuild(); }
  }
  setDensity(d) { this.cars?.setDensity(d); }

  near(focus, R) {
    const out = [], c = this.cell, x0 = Math.floor((focus.x - R) / c), x1 = Math.floor((focus.x + R) / c), z0 = Math.floor((focus.z - R) / c), z1 = Math.floor((focus.z + R) / c);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const L = this.grid.get(`${x},${z}`); if (!L) continue;
      for (const r of L) if (Math.hypot(r.mx - focus.x, r.mz - focus.z) < R) out.push(r);
    }
    return out;
  }

  inZone(r, rects) {
    for (const q of rects) if (r.mx > q.minX && r.mx < q.maxX && r.mz > q.minZ && r.mz < q.maxZ) return true;
    return false;
  }

  lift(pts, dy) {
    return pts.map(([x, z]) => new THREE.Vector3(x, Math.max(this.terrain.heightAt(x, z), 0) + dy, z));
  }

  /** re-lay the roads round a new focus */
  relay(focus) {
    this.at.copy(focus);
    const rects = this.streamer.loadedRects();
    const roads = this.near(focus, this.radius).filter((r) => !this.inZone(r, rects));
    // vehicles: the big roads always, lanes only close in
    const d = (r) => Math.hypot(r.mx - focus.x, r.mz - focus.z);
    const lanes = roads.filter((r) => (r.c <= 1 && d(r) < this.radius * 0.6) || (r.c === 2 && d(r) < this.radius * 0.4) || d(r) < this.radius * 0.25)
      .map((r) => ({ pts: this.lift(r.pts, 0.035), w: LANE_W[r.c], off: ROAD_W[r.c] * 0.24, road: r.id }));
    this.cars.max = lanes.length ? this.max : 0;
    this.cars.setLanes(lanes, focus);
    // walkers: hand the crowd the streets and lanes it has not been given yet
    const P = this.pedestrians, add = [];
    for (const r of roads) {
      if (!WALK_CLASSES.has(r.c) || this.walked.has(r.id)) continue;
      this.walked.add(r.id);
      const pts = this.lift(r.pts, 0.03);
      const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + pts[k].distanceTo(pts[k - 1]));
      add.push({ pts, cum, len: cum[cum.length - 1], w: r.c === 3 ? 1 : 2, mid: pts[pts.length >> 1], next: [[], []], road: true });
    }
    if (add.length) { P.walks.push(...add); P.connect(); }   // the crowd itself is built when the first zone arrives
  }

  update(dt, focus, altitude) {
    if (!this.ready && !this.init()) return;
    this.timer -= dt;
    const moved = Math.hypot(focus.x - this.at.x, focus.z - this.at.z);
    if (this.timer <= 0 && moved > this.radius * 0.2) { this.timer = 1.5; this.relay(focus); }
    // high above the valley the cars are specks: let them rest
    this.cars.group.visible = altitude < 260;
    if (this.cars.group.visible) this.cars.update(dt);
  }
}
