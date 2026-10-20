import * as THREE from 'three';
import { loadGLB, loadJSON } from '../core/assets.js';

// Realistic trees for the core zone (realism pass): one broadleaf tree built from Poly Haven's CC0 Jacaranda
// (decimated trunk and branches, alpha-cut leaf cards rendered from its real leaves; pipeline/realism/build_tree.py),
// instanced where the old sphere-canopy trees stood (public/data/trees.json, from ktm_trees.py), each sized to the
// crown it replaces and turned at random. Loaded the first time the camera comes near.

const REF_HEIGHT_M = 19;   // the source tree's height in metres

export class Trees {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.group = new THREE.Group(); this.group.name = 'trees'; scene.add(this.group);
    this.state = 'idle';
  }

  async load() {
    this.state = 'loading';
    try {
      const [gltf, data] = await Promise.all([loadGLB('assets/trees/tree_broadleaf.glb'), loadJSON('data/trees.json')]);
      const parts = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o); });   // node transforms carry the dequantisation
      const list = data.trees, n = list.length;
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
      // trees grouped in cells so each cell is culled with the view; the wood (most of the triangles) is drawn only
      // near the camera, far crowns are their leaf cards alone
      const CELL = 24, cells = new Map();
      mats.forEach((mx, i) => {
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
      this.cells = [];
      for (const cell of cells.values()) {
        const wood = [];
        for (const src of parts) {
          const inst = new THREE.InstancedMesh(src.geometry, src.material, cell.list.length);
          cell.list.forEach((mx, j) => inst.setMatrixAt(j, mx.clone().multiply(src.matrixWorld)));
          inst.castShadow = true; inst.receiveShadow = true;
          inst.computeBoundingSphere();
          const leaf = /Leaf/i.test(src.material.name);
          inst.userData.noAO = leaf;
          if (!leaf) wood.push(inst);
          this.group.add(inst);
        }
        this.cells.push({ c: cell.c, wood });
      }
      this.state = 'loaded';
    } catch (e) { console.warn('trees', e); this.state = 'failed'; }
  }

  /** load once the camera is near the core zone */
  update(focus, camera) {
    if (this.state === 'idle' && focus && Math.abs(focus.x - 40) < 140 && Math.abs(focus.z - 10) < 140) this.load();
    if (this.state !== 'loaded' || !camera) return;
    if (((this.tick = (this.tick || 0) + 1) & 7) !== 0) return;
    const p = camera.position;
    for (const c of this.cells) {
      const near = Math.hypot(c.c.x - p.x, c.c.z - p.z) < 70;
      for (const w of c.wood) w.visible = near;
    }
  }
}
