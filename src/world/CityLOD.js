import * as THREE from 'three';
import { assetUrl } from '../core/assets.js';
import { U } from './CityMaterials.js';

// Kathmandu houses across the whole valley (see pipeline/build_city_lod.py): one record per house with its
// footprint, floors, style and street front. Every house is drawn the way Kathmandu houses actually look:
//  - painted concrete houses (pink, peach, yellow, mint, sky blue, lavender...) with the colour on the street
//    front, raw grey cement or exposed brick on the party walls, rows of aluminium windows with grilles and
//    curtains, rolling-shutter shops with signboards on the ground floor, cantilevered balconies with metal
//    railings, a roof parapet, the stair room on the roof with a black water tank, and rebar left sticking out
//    of the roof columns for the next floor;
//  - unplastered brick houses with the grey concrete frame showing;
//  - traditional Newar houses: dark red brick, carved wooden windows, a wide latticed window on the top floor,
//    wooden shop shutters and a tiled roof with deep eaves;
//  - plain plastered institutional blocks (schools, hospitals, offices).
// Near the visitor each house is a modelled prototype (balconies, parapet, stair room, tank, rebar, tiled
// roof); further away it is a single box drawn with the same facade shader.

const F = 0.42;                 // storey height (Blender scene scale)
const PAINT = ['#e9a3a6', '#f2c48a', '#ecd77c', '#a8d1b0', '#9ec3e0', '#c0aedb', '#efe6cc', '#f0efe9', '#e8975a', '#bcd36a', '#7fc4bf', '#d98a78'];

// ---------------------------------------------------------------- prototype geometry
// position.xz: fraction of the footprint (-0.5..0.5, stretched by the instance scale); position.y: absolute.
// aAbs.xz: absolute offsets (not stretched), so balconies, parapets and tanks keep their real size.
class Builder {
  constructor() { this.p = []; this.a = []; this.n = []; this.part = []; this.fl = []; }
  tri(P, part, fl) {
    // orient so the face points away from the piece's centre hint (P.c)
    const r = P.map((v) => [v.u[0] + v.a[0], v.y, v.u[1] + v.a[1]]);
    const e1 = r[1].map((x, i) => x - r[0][i]), e2 = r[2].map((x, i) => x - r[0][i]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const L = Math.hypot(...n) || 1; n = n.map((x) => x / L);
    const order = (n[0] * P.n[0] + n[1] * P.n[1] + n[2] * P.n[2]) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const k of order) {
      const v = P[k];
      this.p.push(v.u[0], v.y, v.u[1]); this.a.push(v.a[0], 0, v.a[1]);
      this.n.push(...P.n); this.part.push(part); this.fl.push(fl);
    }
  }
  quad(v0, v1, v2, v3, n, part, fl) { const A = [v0, v1, v2]; A.n = n; this.tri(A, part, fl); const B = [v0, v2, v3]; B.n = n; this.tri(B, part, fl); }
  // box: x = ux + ax, z = uz + az (u: footprint fraction, a: absolute), y absolute; no bottom face
  box([ux0, ax0, ux1, ax1], [uz0, az0, uz1, az1], y0, y1, part, fl = -1, faces = 'xXzZt') {
    const V = (xi, y, zi) => ({ u: [xi ? ux1 : ux0, zi ? uz1 : uz0], a: [xi ? ax1 : ax0, zi ? az1 : az0], y });
    if (faces.includes('X')) this.quad(V(1, y0, 0), V(1, y0, 1), V(1, y1, 1), V(1, y1, 0), [1, 0, 0], part, fl);
    if (faces.includes('x')) this.quad(V(0, y0, 0), V(0, y0, 1), V(0, y1, 1), V(0, y1, 0), [-1, 0, 0], part, fl);
    if (faces.includes('Z')) this.quad(V(0, y0, 1), V(1, y0, 1), V(1, y1, 1), V(0, y1, 1), [0, 0, 1], part, fl);
    if (faces.includes('z')) this.quad(V(0, y0, 0), V(1, y0, 0), V(1, y1, 0), V(0, y1, 0), [0, 0, -1], part, fl);
    if (faces.includes('t')) this.quad(V(0, y1, 0), V(1, y1, 0), V(1, y1, 1), V(0, y1, 1), [0, 1, 0], part, fl);
    if (faces.includes('b')) this.quad(V(0, y0, 0), V(1, y0, 0), V(1, y0, 1), V(0, y0, 1), [0, -1, 0], part, fl);
  }
  cyl([ux, ax], [uz, az], r, y0, y1, part, fl, seg = 8) {
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2, tm = (t0 + t1) / 2;
      const V = (t, y) => ({ u: [ux, uz], a: [ax + Math.cos(t) * r, az + Math.sin(t) * r], y });
      this.quad(V(t0, y0), V(t1, y0), V(t1, y1), V(t0, y1), [Math.cos(tm), 0, Math.sin(tm)], part, fl);
      const A = [{ u: [ux, uz], a: [ax, az], y: y1 }, V(t0, y1), V(t1, y1)]; A.n = [0, 1, 0]; this.tri(A, part, fl);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aAbs', new THREE.Float32BufferAttribute(this.a, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1));
    g.setAttribute('aFl', new THREE.Float32BufferAttribute(this.fl, 1));
    return g;
  }
}
const FULL = [-0.5, 0, 0.5, 0];

function modernHouse(k) {
  const B = new Builder(), H = k * F;
  B.box(FULL, FULL, 0, H, 0);                                              // body
  const P = 0.075, T = 0.016;                                              // parapet
  B.box(FULL, [0.5, -T, 0.5, 0], H, H + P, 3, -1, 'xXzZt');
  B.box(FULL, [-0.5, 0, -0.5, T], H, H + P, 3, -1, 'xXzZt');
  B.box([-0.5, 0, -0.5, T], [-0.5, T, 0.5, -T], H, H + P, 3, -1, 'xXzZt');
  B.box([0.5, -T, 0.5, 0], [-0.5, T, 0.5, -T], H, H + P, 3, -1, 'xXzZt');
  // shop awning over the ground floor
  B.box([-0.5, 0.004, 0.5, -0.004], [0.5, 0, 0.5, 0.075], F * 0.74, F * 0.74 + 0.014, 1, 50, 'xXZtb');
  // balconies on the upper floors of the street front (some removed per house in the shader)
  for (let f = 1; f < k; f++) {
    const y = f * F;
    B.box([-0.36, 0, 0.36, 0], [0.5, 0, 0.5, 0.105], y - 0.022, y + 0.008, 1, f, 'xXZtb');
    B.box([-0.36, 0, 0.36, 0], [0.5, 0.098, 0.5, 0.105], y + 0.008, y + 0.13, 2, f, 'xXZzt');
    B.box([-0.36, 0, -0.36, 0.007], [0.5, 0, 0.5, 0.098], y + 0.008, y + 0.13, 2, f, 'xXt');
    B.box([0.36, -0.007, 0.36, 0], [0.5, 0, 0.5, 0.098], y + 0.008, y + 0.13, 2, f, 'xXt');
  }
  // stair room ("mumty") at the back with the water tank on top
  B.box([-0.5, 0.02, -0.5, 0.22], [-0.5, 0.02, -0.5, 0.25], H, H + 0.32, 4, 100);
  B.cyl([-0.5, 0.12], [-0.5, 0.135], 0.058, H + 0.32, H + 0.44, 5, 100);
  // a second tank on a steel stand on some houses
  B.cyl([0.5, -0.09], [-0.5, 0.1], 0.05, H + 0.07, H + 0.17, 5, 101);
  // rebar left out of the roof columns
  for (const [ux, ax] of [[-0.5, 0.012], [0.5, -0.012]]) for (const [uz, az] of [[-0.5, 0.012], [0.5, -0.012]]) {
    B.box([ux, ax - 0.004, ux, ax + 0.004], [uz, az - 0.004, uz, az + 0.004], H + P, H + P + 0.12, 6, 200, 'xXzZ');
  }
  return B.geometry();
}

function newarHouse(k) {
  const B = new Builder(), H = k * F, O = 0.07, R = 0.17;
  B.box(FULL, FULL, 0, H, 0, -1, 'xXzZ');
  // gable ends (brick)
  for (const s of [-1, 1]) {
    const A = [{ u: [s * 0.5, -0.5], a: [0, 0], y: H }, { u: [s * 0.5, 0.5], a: [0, 0], y: H }, { u: [s * 0.5, 0], a: [0, 0], y: H + R }];
    A.n = [s, 0, 0]; B.tri(A, 0, -1);
  }
  // tiled roof: two slopes facing the street and the back, ridge parallel to the street, deep eaves
  for (const s of [-1, 1]) {
    const e0 = { u: [-0.5, s * 0.5], a: [-0.012, s * O], y: H - 0.05 }, e1 = { u: [0.5, s * 0.5], a: [0.012, s * O], y: H - 0.05 };   // eaves front and back; flush with the party walls
    const r0 = { u: [-0.5, 0], a: [-0.012, 0], y: H + R + 0.01 }, r1 = { u: [0.5, 0], a: [0.012, 0], y: H + R + 0.01 };
    B.quad(e0, e1, r1, r0, [0, 0.8, s * 0.6], 7, -1);
    B.quad(e0, e1, r1, r0, [0, -0.8, -s * 0.6], 8, -1);                   // underside of the eaves (wood)
    B.quad({ ...e0 }, { ...e1 }, { ...e1, y: H - 0.075 }, { ...e0, y: H - 0.075 }, [0, 0, s], 8, -1);   // fascia
  }
  // carved wooden cornice band under the eaves
  B.box([-0.5, -0.008, 0.5, 0.008], [0.5, 0, 0.5, 0.018], H - 0.07, H - 0.03, 8, -1, 'xXZtb');
  return B.geometry();
}

function farBox() {
  const B = new Builder();
  B.box(FULL, FULL, 0, 1, 0);
  return B.geometry();
}

// ---------------------------------------------------------------- material
const VERT_HEAD = /* glsl */`
attribute vec3 aAbs; attribute float aPart; attribute float aFl; attribute vec4 aInfo;
uniform vec4 uNear;
varying vec3 vLoc; varying vec3 vLN; varying vec3 vSc; varying float vPart; varying vec4 vInfo; varying float vFl;
float hh(float a){ return fract(sin(a) * 43758.5453); }
`;
const VERT_BODY = /* glsl */`
vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
float seed = aInfo.z, style = aInfo.x;
bool gone = false;
if (aFl > 0.5 && aFl < 40.0) gone = hh(seed * 91.7 + aFl * 17.3) < 0.3 || style > 2.5;           // balconies
if (aFl > 49.5 && aFl < 50.5) gone = style > 2.5 || hh(seed * 13.1) < 0.25;                         // awning
if (aFl > 99.5 && aFl < 100.5) gone = hh(seed * 7.7) < 0.12;                                         // stair room + tank
if (aFl > 100.5 && aFl < 101.5) gone = hh(seed * 5.3) < 0.6;                                         // second tank
if (aFl > 199.5) gone = !(style > 1.5 && style < 2.5) && hh(seed * 3.9) > 0.35;                      // rebar
${'#ifdef FAR_BOX'}
vec2 ic = (modelMatrix * instanceMatrix[3]).xz;
if (uNear.w > 0.5 && distance(ic, uNear.xy) < uNear.z) gone = true;
${'#endif'}
if (gone) transformed = vec3(0.0, -50.0, 0.0);
transformed.xz += aAbs.xz / sc.xz;
vLoc = transformed * sc; vLN = normal; vSc = sc; vPart = aPart; vInfo = aInfo; vFl = aFl;
`;
const FRAG_HEAD = /* glsl */`
uniform float uNight; uniform float uDay; uniform float uWet; uniform vec3 uPaint[12];
varying vec3 vLoc; varying vec3 vLN; varying vec3 vSc; varying float vPart; varying vec4 vInfo; varying float vFl;
float h1(float a){ return fract(sin(a) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float box2(vec2 p, vec2 a, vec2 b){ return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.y) * step(p.y, b.y); }
vec3 bricks(vec2 p, vec3 base, float fade){
  float row = floor(p.y / 0.0125); vec2 q = vec2(p.x / 0.034 + mod(row, 2.0) * 0.5, p.y / 0.0125);
  vec2 f = fract(q); float mortar = max(step(f.x, 0.08), step(f.y, 0.16));
  vec3 b = base * (0.82 + 0.3 * h2(floor(q) + 3.1));
  return mix(mix(b, vec3(0.62, 0.58, 0.52), mortar), base * 0.93, fade);
}
`;
const FRAG_BODY = /* glsl */`
vec3 houseEmit = vec3(0.0);
{
  vec3 n = normalize(vLN);
  float style = vInfo.x, seed = vInfo.z, Ht = vInfo.w;
  vec3 paint = uPaint[int(vInfo.y)];
  paint = mix(paint, vec3(dot(paint, vec3(0.33))) * 0.95, 0.15 + 0.3 * h1(seed * 2.1));            // faded paint
  if (style > 2.5) paint = mix(paint, vec3(0.93, 0.91, 0.86), 0.75);
  bool top = n.y > 0.5, under = n.y < -0.5;
  bool front = n.z > 0.5, back = n.z < -0.5, side = abs(n.x) > 0.5;
  float u = side ? vLoc.z : vLoc.x, W = side ? vSc.z : vSc.x;
  float y = vLoc.y, fi = floor(y / ${F}), fy = fract(y / ${F});
  float fade = clamp((fwidth(u) + fwidth(y) - 0.002) * 120.0, 0.0, 1.0);
  float rawKind = h1(seed * 4.3);                    // party walls: 0..0.3 grey cement, ..0.62 brick, else painted
  vec3 cement = vec3(0.6, 0.59, 0.56) * (0.9 + 0.15 * vn(vec2(u, y) * 9.0));
  vec3 brickC = vec3(0.56, 0.29, 0.21);
  vec3 c = paint;
  float part = vPart;
  if (part < 0.5 || part > 2.5 && part < 3.5) {
    // ---------------- walls (and parapet)
    bool isNewar = style > 0.5 && style < 1.5, isBrick = style > 1.5 && style < 2.5;
    bool rawSide = side && style < 0.5 && rawKind < 0.62 || back && style < 0.5 && rawKind < 0.15;
    if (isNewar) c = bricks(vec2(u, y), vec3(0.5, 0.21, 0.15), fade);
    else if (isBrick || rawSide && rawKind > 0.3) {
      c = (isBrick && (front && h1(seed * 8.1) < 0.45)) ? cement : bricks(vec2(u, y), brickC, fade);
      float nc = max(1.0, floor(W / 0.34 + 0.5)), cu = fract((u + W * 0.5) / (W / nc));
      float frame = max(step(min(cu, 1.0 - cu), 0.045 / (W / nc)), step(0.93, fy) + step(fy, 0.06));
      c = mix(c, vec3(0.63, 0.62, 0.59), frame);     // grey concrete columns and beams
    } else if (rawSide) c = cement;
    if (top) {
      c = isNewar ? vec3(0.52, 0.25, 0.16) : vec3(0.56, 0.55, 0.52) * (0.85 + 0.25 * vn(vLoc.xz * 14.0));
    } else if (part < 0.5 && y < Ht - 0.01) {
      // ---------------- openings
      bool shopFloor = front && fi < 0.5 && style < 2.5 && !(style > 0.5 && style < 1.5 && h1(seed * 6.6) < 0.3);
      if (isNewar) {
        if (shopFloor) {
          float ns = max(1.0, floor(W / 0.2 + 0.4)), cu = (u + W * 0.5) / (W / ns), cf = fract(cu), ci = floor(cu);
          float door = box2(vec2(cf, fy), vec2(0.14, 0.0), vec2(0.86, 0.74));
          vec3 wood = vec3(0.2, 0.12, 0.08) * (0.8 + 0.3 * step(0.5, fract(cf * 9.0)));
          bool open = h2(vec2(ci, seed)) < 0.5;
          vec3 inside = vec3(0.12, 0.08, 0.05) + 0.25 * vec3(vn(vec2(cf * 6.0, fy * 5.0)), vn(vec2(cf * 5.0 + 3.0, fy * 4.0)), 0.2);
          c = mix(c, open ? inside : wood, door);
          if (open) houseEmit += vec3(1.0, 0.65, 0.35) * door * uNight * 0.9;
        } else {
          bool topFloor = fi > Ht / ${F} - 1.5;
          if (topFloor && (front || back) && W > 0.12) {
            // sanjhya: wide latticed window across the top floor
            float m = box2(vec2(u / W + 0.5, fy), vec2(0.1, 0.22), vec2(0.9, 0.84));
            vec2 lp = vec2(u, y) * 70.0; float lat = step(0.72, max(abs(fract(lp.x + lp.y) - 0.5), abs(fract(lp.x - lp.y) - 0.5)) * 2.0);
            c = mix(c, mix(vec3(0.07, 0.05, 0.04), vec3(0.26, 0.16, 0.1), lat), m);
            houseEmit += vec3(1.0, 0.6, 0.3) * m * (1.0 - lat) * uNight * step(0.5, h1(seed * 9.9)) * 0.8;
          } else if (!side || h1(seed + fi) < 0.3) {
            float nw = max(1.0, floor(W / 0.17 + 0.3)), cu = (u + W * 0.5) / (W / nw), cf = fract(cu), ci = floor(cu);
            float fr = box2(vec2(cf, fy), vec2(0.26, 0.24), vec2(0.74, 0.8));
            float gl = box2(vec2(cf, fy), vec2(0.34, 0.33), vec2(0.66, 0.72));
            float carve = 0.75 + 0.35 * vn(vec2(cf * 20.0, fy * 20.0));
            c = mix(c, vec3(0.19, 0.11, 0.07) * carve, fr);
            float lattice = step(0.5, fract(cf * 14.0)) * step(0.5, fract(fy * 14.0));
            c = mix(c, mix(vec3(0.05, 0.04, 0.035), vec3(0.22, 0.14, 0.09), lattice * 0.7), gl);
            houseEmit += vec3(1.0, 0.62, 0.3) * gl * uNight * step(0.7, h2(vec2(ci + fi * 7.0, seed))) * 1.2;
          }
          c = mix(c, vec3(0.18, 0.11, 0.07), step(fy, 0.055));   // wooden floor band
        }
      } else if (shopFloor) {
        // ---------------- rolling-shutter shops with signboards
        float ns = max(1.0, floor(W / 0.24 + 0.4)), cu = (u + W * 0.5) / (W / ns), cf = fract(cu), ci = floor(cu);
        float r = h2(vec2(ci, seed * 3.7));
        float sh = box2(vec2(cf, fy), vec2(0.05, 0.0), vec2(0.95, 0.68));
        float sign = box2(vec2(cf, fy), vec2(0.03, 0.75), vec2(0.97, 0.94));
        vec3 metal = mix(vec3(0.55, 0.57, 0.58), vec3(0.32, 0.45, 0.4), step(0.6, r)) * (0.85 + 0.15 * sin(y * 900.0));
        bool open = r < 0.55;
        vec3 goods = vec3(0.13, 0.1, 0.08) + 0.45 * vec3(vn(vec2(cf * 7.0, fy * 6.0) + r * 9.0), vn(vec2(cf * 6.0, fy * 7.0) + 5.0), vn(vec2(cf * 8.0, fy * 5.0) + 2.0)) * step(0.15, fy);
        c = mix(c, open ? goods : metal, sh);
        vec3 board = vec3[5](vec3(0.75, 0.12, 0.1), vec3(0.12, 0.3, 0.65), vec3(0.92, 0.75, 0.15), vec3(0.95, 0.95, 0.92), vec3(0.15, 0.5, 0.25))[int(h2(vec2(ci, seed)) * 4.99)];
        float txt = step(0.55, vn(vec2(cf * 26.0, fy * 9.0 + ci))) * box2(vec2(cf, fy), vec2(0.12, 0.79), vec2(0.88, 0.9));
        board = mix(board, dot(board, vec3(0.33)) > 0.5 ? vec3(0.1) : vec3(0.97), txt);
        c = mix(c, board, sign);
        houseEmit += (open ? vec3(1.0, 0.82, 0.55) * sh * 1.1 : vec3(0.0)) * uNight + board * sign * uNight * 0.35;
      } else if (!side || style > 2.5 || h1(seed * 3.3 + fi + floor(u * 3.0)) < 0.28) {
        // ---------------- windows
        float wsp = style > 2.5 ? 0.3 : side ? 0.26 : 0.19;
        float nw = max(1.0, floor(W / wsp + 0.3)), cu = (u + W * 0.5) / (W / nw), cf = fract(cu), ci = floor(cu);
        vec2 a = style > 2.5 ? vec2(0.08, 0.3) : side ? vec2(0.32, 0.38) : vec2(0.2, 0.3);
        vec2 b = style > 2.5 ? vec2(0.92, 0.8) : side ? vec2(0.68, 0.76) : vec2(0.8, 0.82);
        float fr = box2(vec2(cf, fy), a, b);
        float gl = box2(vec2(cf, fy), a + vec2(0.05, 0.05), b - vec2(0.05, 0.05));
        float sill = box2(vec2(cf, fy), vec2(a.x - 0.04, a.y - 0.04), vec2(b.x + 0.04, a.y));
        float r = h2(vec2(ci + fi * 13.0, seed + float(front) * 3.0));
        vec3 frameC = h1(seed * 5.1) < 0.6 ? vec3(0.78, 0.78, 0.75) : vec3(0.25, 0.16, 0.1);
        vec3 glass = mix(vec3(0.07, 0.1, 0.13), vec3(0.32, 0.4, 0.48), smoothstep(a.y, b.y, fy) * 0.6);
        vec3 curtain = vec3[4](vec3(0.75, 0.25, 0.25), vec3(0.85, 0.75, 0.45), vec3(0.35, 0.5, 0.7), vec3(0.85, 0.85, 0.8))[int(r * 3.99)];
        glass = mix(glass, curtain * 0.7, step(0.55, r) * step(0.5, abs(fract(cf * 2.0 - 0.5) - 0.5) * 2.0 + 0.2));
        float grill = step(0.62, fract(cf * 16.0)) * step(h1(seed * 7.3), 0.45);
        glass = mix(glass, vec3(0.08), grill);
        c = mix(c, vec3(0.75, 0.74, 0.7), sill);
        c = mix(c, frameC, fr); c = mix(c, glass, gl);
        float lit = step(0.62, h2(vec2(ci * 1.7 + fi * 5.0, seed + 1.0)));
        houseEmit += mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.86, 0.62), r) * gl * lit * uNight * (1.1 + r);
      }
      // weathering of the plaster and paint: patchy fading and old stains (large), rain streaks running down from
      // the parapet and the slab edges, a fine sand-cement grain that fades out with distance
      if (!isNewar && !isBrick) {
        float stain = smoothstep(0.55, 0.85, vn(vec2(u, y) * 5.0 + seed * 7.0));
        c = mix(c, c * vec3(0.84, 0.82, 0.79), stain * 0.55);
        float streak = vn(vec2(u * 70.0, seed)) * (1.0 - smoothstep(0.0, 0.35, Ht - y)) + vn(vec2(u * 55.0, fi + seed)) * smoothstep(0.4, 0.95, fy) * 0.5;
        c *= 1.0 - 0.16 * streak;
        c *= mix(0.94 + 0.1 * vn(vec2(u, y) * 160.0), 1.0, fade);
      }
      // grime: streaks below windows and damp near the ground
      c *= 0.9 + 0.1 * vn(vec2(u * 40.0, y * 3.0));
      c *= mix(0.78, 1.0, smoothstep(0.0, 0.18, y));
      if (front && !isNewar && !isBrick) c = mix(c, c * 0.86, step(fy, 0.05) * step(0.5, fi));      // slab edge
    }
  } else if (part < 1.5) {                                                       // balcony slab / awning
    c = under ? paint * 0.45 : mix(paint, vec3(0.85, 0.84, 0.8), 0.35 + 0.4 * step(vFl, 49.0) * h1(seed));
    if (vFl > 49.5) c = vec3[4](vec3(0.15, 0.35, 0.6), vec3(0.7, 0.2, 0.15), vec3(0.85, 0.85, 0.82), vec3(0.2, 0.5, 0.3))[int(h1(seed * 9.1) * 3.99)];
  } else if (part < 2.5) {                                                       // balcony railing
    float ry = fract(vLoc.y / ${F}) * ${F} - 0.008;
    bool bars = h1(seed * 2.9) < 0.6;
    float topRail = step(0.105, ry);
    if (bars) {
      float b = step(0.55, fract(u * 55.0));
      vec3 metal = h1(seed * 4.4) < 0.5 ? vec3(0.1) : vec3(0.75, 0.73, 0.68);
      c = mix(paint * 0.35, metal, max(b, topRail));
    } else c = mix(paint, vec3(0.9), 0.2) * (1.0 - 0.15 * topRail);
  } else if (part < 4.5) {                                                       // stair room
    c = h1(seed * 6.2) < 0.5 ? paint : cement;
    if (top) c = vec3(0.55, 0.54, 0.51);
    if (front) c = mix(c, vec3(0.3, 0.32, 0.36), box2(vec2(fract(vLoc.x * 6.0), y - Ht), vec2(0.2, 0.0), vec2(0.8, 0.24)));
  } else if (part < 5.5) {                                                       // water tank
    float r = h1(seed * 8.8 + vFl);
    c = r < 0.6 ? vec3(0.06, 0.06, 0.065) : r < 0.85 ? vec3(0.1, 0.25, 0.55) : vec3(0.85, 0.8, 0.55);
    c *= 0.85 + 0.25 * step(0.5, fract(y * 60.0));
  } else if (part < 6.5) c = vec3(0.3, 0.17, 0.1);                               // rebar
  else if (part < 7.5) {                                                         // tiled roof
    vec2 t = vec2(vLoc.x * 55.0, length(vec2(vLoc.y, vLoc.z)) * 80.0);
    float row = step(0.82, fract(t.y)), col = step(0.9, fract(t.x + floor(t.y) * 0.5));
    c = vec3(0.5, 0.23, 0.14) * (0.85 + 0.25 * h2(floor(t))) * (1.0 - 0.3 * max(row, col));
    c = mix(c, vec3(0.25, 0.24, 0.14), smoothstep(0.65, 0.9, vn(vLoc.xz * 8.0)) * 0.3);       // moss
  } else c = vec3(0.17, 0.1, 0.07) * (0.8 + 0.3 * vn(vec2(u, y) * 60.0));        // carved wood
  c *= 1.0 - 0.14 * uWet;
  diffuseColor.rgb = c;
}
`;

function houseMaterial(far, uNear) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  if (far) m.defines = { FAR_BOX: 1 };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: U.uNight, uDay: U.uDay, uWet: U.uWet, uNear, uPaint: { value: PAINT.map((c) => new THREE.Color(c)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_BODY)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += houseEmit;');
  };
  m.customProgramCacheKey = () => 'house' + (far ? 'F' : 'N');
  return m;
}

export class CityLOD {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.group = new THREE.Group(); this.group.name = 'city-lod'; this.group.userData.noAO = true; scene.add(this.group);
    // hide rects: still used by the road layer (detailed zones carry their own streets)
    this.hide = { value: Array.from({ length: 12 }, () => new THREE.Vector4()) };
    this.hideCount = { value: 0 };
    this.fraction = 1; this.nearR = 60; this.nearMax = 9000; this.shadows = true;
    this.uNear = { value: new THREE.Vector4(0, 0, 0, 0) };
    this.nearCentre = new THREE.Vector2(1e9, 1e9);
    this.protos = new Map();
  }

  async load(base = 'assets/valley/city-lod') {
    const meta = await fetch(assetUrl(base + '.json'), { cache: 'no-cache' }).then((r) => r.json());
    const want = meta.count * meta.stride * 2;
    let buf = null;
    for (let tries = 0; tries < 3 && !buf; tries++) {
      try {
        const b = await fetch(assetUrl(base + '.bin') + '?v=' + meta.count + '-' + meta.stride + (tries ? '&r=' + tries : '')).then((r) => r.arrayBuffer());
        if (b.byteLength === want) buf = b; else console.warn('city-lod truncated', b.byteLength, want);
      } catch (e) { console.warn('city-lod fetch', e); }
    }
    if (!buf) { buf = new ArrayBuffer(0); meta.count = 0; meta.chunks = []; }
    this.meta = meta; this.data = new Int16Array(buf);
    try { this.erase = (await fetch((import.meta.env.BASE_URL || '/') + 'data/city-erase.json', { cache: 'no-cache' }).then((r) => r.json())).rects; } catch { this.erase = []; }
    this.decode();
    this.farGeo = farBox();
    this.farMat = houseMaterial(true, this.uNear);
    this.nearMat = houseMaterial(false, this.uNear);
    this.build();
    return this;
  }

  // unpack the records once (positions, sizes, ground height, style)
  decode() {
    const { stride, scale, count } = this.meta, D = this.data, bs = this.meta.baseScale || 500;
    this.H = new Float32Array(count * 8);   // x, z, w, d, a, h, y0, info
    this.onTerrain = new Uint8Array(count);  // ground height taken from the terrain (re-read when a zone brings its own relief)
    for (let i = 0; i < count; i++) {
      const o = i * stride, x = D[o] / scale.pos, z = D[o + 1] / scale.pos;
      const b = stride > 7 ? D[o + 7] : -32768;
      if (b === -32768) this.onTerrain[i] = 1;
      const y0 = b === -32768 ? this.terrain.heightAt(x, z) - 0.03 : b / bs - 0.01;
      this.H.set([x, z, D[o + 2] / scale.size, D[o + 3] / scale.size, D[o + 4] / scale.angle, D[o + 5] / scale.size, y0, D[o + 6]], i * 8);
      // houses where the real square is open or a hand-built landmark stands (data/city-erase.json): drawn at zero size
      for (const [x0, y0e, x1, y1e] of this.erase || []) if (x > x0 && x < x1 && -z > y0e && -z < y1e) { this.H[i * 8 + 2] = 0; this.H[i * 8 + 3] = 0; this.H[i * 8 + 5] = 0; }
    }
  }

  /** a zone added or removed a relief patch (e.g. the Pashupati gorge): stand the houses inside it on the new ground */
  refreshBases(rect) {
    if (!this.H) return;
    const H = this.H; let n = 0;
    for (let i = 0; i < this.meta.count; i++) {
      if (!this.onTerrain[i]) continue;
      const o = i * 8, x = H[o], z = H[o + 1];
      if (rect && (x < rect.minX || x > rect.maxX || z < rect.minZ || z > rect.maxZ)) continue;
      H[o + 6] = this.terrain.heightAt(x, z) - 0.03; n++;
    }
    if (n) { this.build(); this.nearCentre.set(1e9, 1e9); this.uNear.value.w = 0; }
  }

  setQuality(p) {
    const f = p.cityLod ?? 1;
    const mobile = p.label === 'Mobile';
    this.nearR = mobile ? 30 : p.label === 'Balanced' ? 44 : 54;
    this.nearMax = mobile ? 2500 : p.label === 'Balanced' ? 5000 : 7000;
    this.shadows = !mobile;
    this.nearCentre.set(1e9, 1e9);
    if (f !== this.fraction) { this.fraction = f; if (this.data) this.build(); }
  }

  info(i, out) {
    const H = this.H, o = i * 8, c = H[o + 7];
    return out.set(c & 15, (c >> 4) & 15, ((i * 2654435761) >>> 0) / 4294967296 * 100, Math.max(1, Math.round(H[o + 5] / F)) * F);
  }

  build() {
    for (const m of [...this.group.children]) { if (m.userData.far) { this.group.remove(m); m.dispose(); } }
    const H = this.H, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v4 = new THREE.Vector4();
    // group the 50-unit chunks into 200-unit blocks for fewer draw calls
    const blocks = new Map();
    for (const ch of this.meta.chunks) {
      const key = Math.floor(ch.cx / 200) + ',' + Math.floor(ch.cz / 200);
      if (!blocks.has(key)) blocks.set(key, []);
      for (let i = 0; i < ch.count; i++) {
        const k = ch.offset + i;
        if (this.fraction >= 1 || ((k * 2654435761) >>> 0) / 4294967296 < this.fraction) blocks.get(key).push(k);
      }
    }
    let total = 0;
    for (const idx of blocks.values()) {
      if (!idx.length) continue;
      const g = this.farGeo.clone();
      const info = new Float32Array(idx.length * 4);
      const im = new THREE.InstancedMesh(g, this.farMat, idx.length);
      idx.forEach((k, j) => {
        const o = k * 8;
        p.set(H[o], H[o + 6], H[o + 1]); q.setFromAxisAngle(up, H[o + 4]);
        s.set(H[o + 2], Math.max(1, Math.round(H[o + 5] / F)) * F + 0.03, H[o + 3]);
        im.setMatrixAt(j, m.compose(p, q, s));
        this.info(k, v4); info.set([v4.x, v4.y, v4.z, v4.w], j * 4);
      });
      g.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
      im.castShadow = false; im.receiveShadow = true; im.userData.far = true;
      im.computeBoundingSphere();
      this.group.add(im);
      total += idx.length;
    }
    this.count = total;
  }

  proto(key) {
    let P = this.protos.get(key);
    if (!P) {
      const k = +key.slice(1);
      const geo = key[0] === 'n' ? newarHouse(k) : modernHouse(k);
      P = { geo, cap: 0, mesh: null };
      this.protos.set(key, P);
    }
    return P;
  }

  // modelled houses around the visitor
  updateNear(cx, cz) {
    const R = this.nearR, R2 = R * R, H = this.H;
    const cand = [];
    for (const ch of this.meta.chunks) {
      if (Math.abs(ch.cx - cx) > R + 26 || Math.abs(ch.cz - cz) > R + 26) continue;
      for (let i = 0; i < ch.count; i++) {
        const k = ch.offset + i, o = k * 8;
        const d2 = (H[o] - cx) ** 2 + (H[o + 1] - cz) ** 2;
        if (d2 < R2) cand.push(d2, k);
      }
    }
    let list = [];
    for (let i = 0; i < cand.length; i += 2) list.push([cand[i], cand[i + 1]]);
    let r = R;
    if (list.length > this.nearMax) { list.sort((a, b) => a[0] - b[0]); list = list.slice(0, this.nearMax); r = Math.sqrt(list[list.length - 1][0]); }
    const groups = new Map();
    for (const [, k] of list) {
      const o = k * 8, style = H[o + 7] & 15, fl = Math.max(1, Math.round(H[o + 5] / F));
      const key = style === 1 ? 'n' + Math.min(fl, 6) : 'm' + Math.min(fl, 12);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(k);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v4 = new THREE.Vector4();
    for (const [key, P] of this.protos) if (!groups.has(key) && P.mesh) P.mesh.count = 0;
    for (const [key, ks] of groups) {
      const P = this.proto(key);
      if (P.cap < ks.length) {
        if (P.mesh) { this.group.remove(P.mesh); P.mesh.dispose(); }
        P.cap = Math.ceil(ks.length * 1.5 + 16);
        const g = P.geo.clone();
        g.setAttribute('aInfo', new THREE.InstancedBufferAttribute(new Float32Array(P.cap * 4), 4));
        P.mesh = new THREE.InstancedMesh(g, this.nearMat, P.cap);
        P.mesh.frustumCulled = false; P.mesh.receiveShadow = true;
        this.group.add(P.mesh);
      }
      const mesh = P.mesh, info = mesh.geometry.attributes.aInfo;
      mesh.castShadow = this.shadows;
      ks.forEach((k, j) => {
        const o = k * 8;
        p.set(H[o], H[o + 6], H[o + 1]); q.setFromAxisAngle(up, H[o + 4]); s.set(H[o + 2], 1, H[o + 3]);
        mesh.setMatrixAt(j, m.compose(p, q, s));
        this.info(k, v4); info.setXYZW(j, v4.x, v4.y, v4.z, v4.w);
      });
      mesh.count = ks.length;
      mesh.instanceMatrix.needsUpdate = true; info.needsUpdate = true;
    }
    this.uNear.value.set(cx, cz, r, 1);
  }

  /** call every frame; the modelled set follows the point the visitor is looking at */
  update(camera, target) {
    if (!this.H || !this.meta.count) return;
    const f = target || camera.position;
    if (camera.position.distanceTo(f) > this.nearR * 2.2) {     // high above the valley: boxes only
      if (this.uNear.value.w) { this.uNear.value.w = 0; for (const P of this.protos.values()) if (P.mesh) P.mesh.count = 0; this.nearCentre.set(1e9, 1e9); }
      return;
    }
    if (this.uNear.value.w && Math.hypot(f.x - this.nearCentre.x, f.z - this.nearCentre.y) < this.nearR * 0.15) return;
    this.nearCentre.set(f.x, f.z);
    this.updateNear(f.x, f.z);
  }

  /** rects in three space {minX,maxX,minZ,maxZ} of zones streamed in detail (used by the road layer) */
  setHidden(rects) {
    const n = Math.min(rects.length, 12);
    for (let i = 0; i < n; i++) { const r = rects[i]; this.hide.value[i].set(r.minX, r.minZ, r.maxX, r.maxZ); }
    this.hideCount.value = n;
  }
}
