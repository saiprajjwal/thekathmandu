import * as THREE from 'three';

// Lightweight HTML labels pinned to 3D positions (cheaper and crisper than text meshes).
export class LabelLayer {
  constructor(camera, container) {
    this.camera = camera;
    this.el = document.createElement('div');
    this.el.className = 'label-layer';
    container.appendChild(this.el);
    this.items = [];
    this.v = new THREE.Vector3();
  }

  add({ position, html, className = '', minDist = 0, maxDist = Infinity, range = null, onClick }) {
    const el = document.createElement('button');
    el.className = 'pin ' + className;
    el.innerHTML = html;
    el.tabIndex = 0;
    if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    this.el.appendChild(el);
    const item = { el, position, minDist, maxDist, range, visible: true, enabled: true };
    this.items.push(item);
    return item;
  }

  setVisible(v) { this.el.style.display = v ? '' : 'none'; }

  update() {
    const w = innerWidth, h = innerHeight, cam = this.camera;
    for (const it of this.items) {
      if (it.range) it.maxDist = it.range(cam);
      const d = cam.position.distanceTo(it.position);
      let show = it.enabled && d >= it.minDist && d <= it.maxDist;
      if (show) {
        this.v.copy(it.position).project(cam);
        show = this.v.z < 1 && Math.abs(this.v.x) < 1.15 && Math.abs(this.v.y) < 1.15;
        if (show) {
          const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h;
          it.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          const fadeFar = it.maxDist === Infinity ? 1 : THREE.MathUtils.clamp((it.maxDist - d) / (it.maxDist * 0.25), 0, 1);
          const fadeNear = it.minDist ? THREE.MathUtils.clamp((d - it.minDist) / (it.minDist * 0.5 + 1), 0, 1) : 1;
          it.el.style.opacity = (fadeFar * fadeNear).toFixed(2);
        }
      }
      if (show !== it.visible) { it.visible = show; it.el.classList.toggle('hidden', !show); }
    }
  }
}
