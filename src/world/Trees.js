import * as THREE from 'three';
import { loadGLB, loadJSON } from '../core/assets.js';

// Realistic trees (realism pass): one broadleaf tree built from Poly Haven's CC0 Jacaranda (decimated trunk and
// branches, alpha-cut leaf cards rendered from its real leaves; pipeline/realism/build_tree.py), instanced where the
// old sphere-canopy trees stood (public/data/trees.json, from ktm_trees.py for the core and ktm_trees_sites.py for
// Patan, Bhaktapur, Pashupatinath, Boudha and Swayambhu), each sized to the crown it replaces and turned at random.
// Trees are grouped in cells; by distance a cell draws the full tree (wood + all leaf cards), then the leaves alone,
// then a light crown (one leaf card in eight, enlarged to keep the crown's cover), then nothing. Loaded the first time the camera
// comes near any of them.

const REF_HEIGHT_M = 19;   // the source tree's height in metres
const CELL = 16, WOOD = 70, FULL = 170, MID = 420;    // units (1 = 12 m)
const WOOD_MAX = 90, FULL_MAX = 350;                   // trees drawn with wood / with every leaf card

/** every eighth leaf card (two triangles), grown about its centre so the crown keeps its density from afar */
function lightCrown(geo, keep = 10, grow = 2.0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv;
  const cards = Math.floor(P.count / 6), out = Math.ceil(cards / keep);
  const pos = new Float32Array(out * 18), nor = new Float32Array(out * 18), uv = new Float32Array(out * 12);
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  let o = 0;
  for (let k = 0; k < cards; k += keep) {
    c.set(0, 0, 0);
    for (let i = 0; i < 6; i++) c.add(v.fromBufferAttribute(P, k * 6 + i));
    c.multiplyScalar(1 / 6);
    for (let i = 0; i < 6; i++) {
      const s = k * 6 + i;
      v.fromBufferAttribute(P, s).sub(c).multiplyScalar(grow).add(c);
      pos.set([v.x, v.y, v.z], o * 3);
      if (N) nor.set([N.getX(s), N.getY(s), N.getZ(s)], o * 3);
      if (T) uv.set([T.getX(s), T.getY(s)], o * 2);
      o++;
    }
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, o * 3), 3));
  r.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, o * 3), 3));
  if (T) r.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, o * 2), 2));
  return r;
}

export class Trees {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.group = new THREE.Group(); this.group.name = 'trees'; scene.add(this.group);
    this.state = 'idle';
  }

  async index() {
    this.state = 'indexing';
    try {
      this.data = await loadJSON('data/trees.json');
      const seen = new Map();
      for (const [x, y] of this.data.trees) {
        const k = `${Math.floor(x / 80)},${Math.floor(y / 80)}`;
        if (!seen.has(k)) seen.set(k, [x, -y]);
      }
      this.spots = [...seen.values()];
      this.state = 'indexed';
    } catch (e) { console.warn('trees', e); this.state = 'failed'; }
  }

  async load() {
    this.state = 'loading';
    try {
      const gltf = await loadGLB('assets/trees/tree_broadleaf.glb');
      const parts = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o); });   // node transforms carry the dequantisation
      const list = this.data.trees;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const mats = list.map(([x, y, w, top], i) => {
        p.set(x, 0, -y); p.y = this.terrain.heightAt(p.x, p.z);
        // size from the crown it replaces (its height and its spread), within what a real pipal or jacaranda reaches
        const hm = THREE.MathUtils.clamp(Math.max((top - p.y) * 12, w * 12 * 0.85), 8, 26);
        const k = (hm / REF_HEIGHT_M) * (0.92 + 0.16 * Math.abs(Math.sin(i * 12.9898)));
        q.setFromAxisAngle(up, (i * 2.399) % (Math.PI * 2));
        s.setScalar(k / 12);                                              // metres -> world units
        return m.clone().compose(p, q, s);
      });
      const cells = new Map();
      mats.forEach((mx) => {
        const e = mx.elements, k = `${Math.floor(e[12] / CELL)},${Math.floor(e[14] / CELL)}`;
        if (!cells.has(k)) cells.set(k, { c: new THREE.Vector3((Math.floor(e[12] / CELL) + 0.5) * CELL, e[13], (Math.floor(e[14] / CELL) + 0.5) * CELL), list: [] });
        cells.get(k).list.push(mx);
      });
      for (const src of parts) {
        const mat = src.material;
        if (/Leaf/i.test(mat.name)) {
          mat.transparent = false; mat.alphaTest = 0.45; mat.side = THREE.DoubleSide; mat.depthWrite = true;
          mat.roughness = 0.75; mat.metalness = 0;
        }
        mat.envMapIntensity = 0.8;
      }
      const leafSrc = parts.find((o) => /Leaf/i.test(o.material.name));
      const crown = leafSrc ? lightCrown(leafSrc.geometry) : null;
      this.cells = [];
      for (const cell of cells.values()) {
        const wood = [], full = [], mid = [];
        const add = (geo, mat, srcMatrix, into, shadow) => {
          const inst = new THREE.InstancedMesh(geo, mat, cell.list.length);
          cell.list.forEach((mx, j) => inst.setMatrixAt(j, mx.clone().multiply(srcMatrix)));
          inst.castShadow = shadow; inst.receiveShadow = true;
          inst.computeBoundingSphere();
          inst.userData.noAO = /Leaf/i.test(mat.name);
          inst.visible = false;
          into.push(inst); this.group.add(inst);
        };
        for (const src of parts) add(src.geometry, src.material, src.matrixWorld, /Leaf/i.test(src.material.name) ? full : wood, true);
        if (crown) add(crown, leafSrc.material, leafSrc.matrixWorld, mid, false);   // far crowns: no shadow pass
        this.cells.push({ c: cell.c, n: cell.list.length, wood, full, mid, d: 0 });
      }
      this.state = 'loaded';
      this.tick = 7;
    } catch (e) { console.warn('trees', e); this.state = 'failed'; }
  }

  /** load once the camera comes near any tree; then switch each cell between full, light and hidden */
  update(focus, camera) {
    if (this.state === 'idle') { this.index(); return; }
    if (this.state === 'indexed' && focus && this.spots.some(([x, z]) => Math.abs(focus.x - x) < 180 && Math.abs(focus.z - z) < 180)) this.load();
    if (this.state !== 'loaded' || !camera) return;
    if (((this.tick = (this.tick || 0) + 1) & 7) !== 0) return;
    // nearest cells first, within a tree budget: dense forests (Swayambhu, Mrigasthali) stay affordable
    const p = camera.position;
    for (const c of this.cells) c.d = Math.hypot(c.c.x - p.x, c.c.z - p.z);
    const order = this.order || (this.order = [...this.cells]);
    order.sort((a, b) => a.d - b.d);
    let nWood = 0, nFull = 0;
    for (const c of order) {
      const full = c.d < FULL && nFull + c.n <= FULL_MAX, wood = full && c.d < WOOD && nWood + c.n <= WOOD_MAX;
      if (wood) nWood += c.n;
      if (full) nFull += c.n;
      for (const w of c.wood) w.visible = wood;
      for (const w of c.full) w.visible = full;
      for (const w of c.mid) w.visible = !full && c.d < MID;
    }
  }
}
