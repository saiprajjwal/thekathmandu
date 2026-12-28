import '../i18n.js';
// Features the first view doesn't need are fetched on first use, or while the browser is idle after the valley
// appears: photo mode, share clip, narrator, place sounds, scooter, night fixtures (film tools: loadFilmModules).
const whenIdle = f => (window.requestIdleCallback || (cb => setTimeout(cb, 300)))(f, { timeout: 4000 });
let narratorModule = null;
const loadNarrator = () => import('../narrator.js').then(m => narratorModule = m);
const loadNightFixtures = () => import('../night-fixtures.js');
// stands in for a per-frame module until it has loaded; `want` says when to start fetching it
function lazyUpdater(load, want = () => !1) {
  let real = null, pending = null;
  const ensure = () => pending ||= load().then(r => real = r).catch(error => { pending = null; console.warn("module unavailable", error); });
  return { ensure, get real() { return real; }, get riding() { return !!real?.riding; }, update(...args) { if (real) return real.update(...args); want() && ensure(); } };
}
import { installOpening, LIVE_CUTS, shotPose, cutAt, cutsLength, strikeBell, playSwell } from '../opening.js';
import {setRiverAaratiLights} from '../river-water.js';
import {refineRiversideRoofs} from '../riverside-roofs.js';
import {naturalSurface,earthShader,stoneShader,asphaltShader} from '../natural-surfaces.js';
import {insideFootprint} from '../district-layout.js';
import {installCityLife} from '../city-life.js';
import {installLiveTime} from '../live-time.js';
import {installStreetStalls} from '../street-stalls.js';
import {installVenueSigns,buildingTopAt} from '../venue-signs.js';
// Road centre lines near a point with their half-width (world units), from the valley-wide road network
// (class 0 = main road ... 3 = lane) plus the detailed streets' traffic lanes (the network leaves out the
// streets of the detailed districts, such as New Road).
const ROAD_HALF=[.45,.35,.25,.15];   // half of the road LOD widths
function streetLines(x,z,r=6){const all=globalThis.__ek?.roadLife?.roads||[];const lod=all.filter(o=>Math.abs(o.mx-x)<r+8&&Math.abs(o.mz-z)<r+8).map(o=>({pts:o.pts.map(([px,pz])=>({x:px,z:pz})),half:ROAD_HALF[o.c]??.22,c:o.c}));const lanes=(globalThis.__ek?.traffic?.lanes||[]).filter(l=>!l.bridge&&!(l.layer>0)&&Math.abs(l.p[0].x-x)<r+8&&Math.abs(l.p[0].z-z)<r+8).map(l=>({pts:l.p,half:(l.widthMetres||9)/24}));return lod.concat(lanes);}
import {installBusPhalchas} from '../bus-phalcha.js';
import {installNewRoad} from '../new-road.js';
import {installDurbarMarg} from '../durbar-marg.js';
import {installDecorCull} from '../decor-cull.js';
let newRoadTree=null;
import {bestView} from '../camera-framing.js';
// Film tools load only in film mode (?film): nothing on a normal visit needs them.
let installStudio, composeFrame, drawCaptions, drawBeats, shotTime, timelapseAt;
const loadFilmModules = () => Promise.all([import('../film-studio.js'), import('../film-styles.js')]).then(([studio, styles]) => {
  ({installStudio} = studio); ({composeFrame, drawCaptions, drawBeats, shotTime, timelapseAt} = styles);
});
import {refineGuardians,refineVajra,refineShrineCaps} from '../guardian-detail.js';
import {cameraKey,allowsSceneShortcut} from '../navigation-input.js';
const STATIC_ASSETS=Object.freeze(await fetch("/asset-map.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}));
import {adaptiveProfile,nextPixelRatio,minPixelRatio} from "../render-budget.js";
import {geographicToRenderer} from "../world-units.js";
import {buildRoadLanes} from "../road-network.js";
let roadWorker = null, roadSeq = 0;
const roadJobs = new Map(),
  roadLanesOffThread = roads => {
    try {
      roadWorker ||= Object.assign(new Worker(new URL("../road-worker.js", import.meta.url), { type: "module" }), {
        onmessage: event => { const job = roadJobs.get(event.data.id); roadJobs.delete(event.data.id); job && (event.data.error ? job.reject(new Error(event.data.error)) : job.resolve(event.data.lanes)); },
        onerror: () => { for (const job of roadJobs.values()) job.reject(new Error("road worker failed")); roadJobs.clear(), roadWorker = null; }
      });
    } catch (error) { return Promise.reject(error); }
    const id = ++roadSeq;
    return new Promise((resolve, reject) => { roadJobs.set(id, { resolve, reject }), roadWorker.postMessage({ id, roads }); });
  };
import {CollisionWorld, groundTriangles} from "../collision-world.js";
import { buildStreetLights, buildBeams, createLampLights } from "../street-lights.js";
import { detailAsphalt, buildLaneMarkings } from "../road-detail.js";
import { makeShopAtlases } from "../shop-atlas.js";
import { GRADE_SHADER } from "../post-grade.js";
import { installStreetFurniture } from "../street-furniture.js";
import { installSamakhusi } from "../samakhusi.js";
import { installLandmarkHeroes, stripCrudeLandmarks, heroColliders } from "../landmark-heroes.js";
import {installPlatform,getPreferences} from "../platform.js";
// Recovered from the working production artifact; not the original authored source.
import { installTrafficSafety, roadOverlapsRect, boxesOverlap } from "../advanced-traffic.js";
import { polishHeritage } from "../heritage-polish.js";
import { createMacaqueModel } from "../macaque-model.js";
import { refineMajuPinnacle } from "../basantapur-geometry.js";
import { cleanHeritageGround } from "../basantapur-cleanup.js";
import { refinePashupati } from "../pashupati-heritage.js";
import { PedestrianSpacing } from "../pedestrian-spacing.js";
import { stepMacaque } from "../macaque-motion.js";
import { finishHeritagePaving } from "../heritage-paving.js";
import { calibrateFeet, footCorrection } from "../character-grounding.js";
import { AssetQueue, prepareAsset, disposeAsset } from "../asset-preparation.js";
import { KTX2Loader } from "../ktx2-loader.js";
import { refineNandi } from "../nandi-detail.js";
import { refineSiteMaterials } from "../site-materials.js";
import { createBirdFlight, sampleBirdFlight } from "../bird-flight.js";
import { createPigeonModel } from "../pigeon-model-v2.js";
import { M as E, O as Bn, B as J, F as G, S as ae, U as pt, V as re, W as ps, H as ms, N as Bt, C as In, a as Vector3, b as Matrix4, D as Un, R as vs, c as Ro, A as ba, Z as ga, d as Gi, e as Hi, f as Do, g as Color, h as Gn, i as Fo, j as Lo, k as Fa, l as No, m as Oo, n as $e, o as us, p as jo, q as hi, r as Bo, L as Io, s as Uo, t as Go, u as Hn, v as Ho, w as qo, T as Wo, x as di, y as qn, z as H, E as Vo, G as ia, I as Wn, J as Rt, K as Ht, P as Zt, Q as Ko, X as $o, Y as ui, _ as ne, $ as Quaternion, a0 as Ke, a1 as Ha, a2 as Vn, a3 as Xo, a4 as Qo, a5 as Ti, a6 as Yo, a7 as Zo, a8 as Jo, a9 as La, aa as er, ab as Kn, ac as $n, ad as Qa, ae as Ai, af as I, ag as nt, ah as tr, ai as sr, aj as qa, ak as ar, al as ir, am as Ee, an as oe, ao as Xn, ap as ue, aq as nr, ar as or, as as rr, at as lr, au as Qn, av as cr, aw as qi, ax as Wi, ay as Vi, az as Ki, aA as Yn, aB as hr, aC as ki, aD as dr, aE as ur, aF as ct, aG as Zn, aH as B, aI as fr, aJ as pr, aK as mr, aL as Jn, aM as br, aN as gr, aO as Ns, aP as Xt, aQ as $i, aR as vr, aS as wr, aT as eo, aU as to, aV as so, aW as xr, aX as Jt, aY as yr, aZ as CylinderGeometry, a_ as SphereGeometry, a$ as Euler, b0 as Ci, b1 as Mr, b2 as Sr, b3 as Is, b4 as it, b5 as xs, b6 as io, b7 as Tr, b8 as Ar, b9 as Xi, ba as kr, bb as Cr } from "./three-BRjHDDbF.js";
(function () {
  const e = document.createElement("link").relList;
  if (e && e.supports && e.supports("modulepreload")) return;
  for (const a of document.querySelectorAll('link[rel="modulepreload"]')) s(a);
  new MutationObserver(a => {
    for (const i of a) if (i.type === "childList") for (const n of i.addedNodes) n.tagName === "LINK" && n.rel === "modulepreload" && s(n);
  }).observe(document, {
    childList: !0,
    subtree: !0
  });
  function t(a) {
    const i = {};
    return a.integrity && (i.integrity = a.integrity), a.referrerPolicy && (i.referrerPolicy = a.referrerPolicy), a.crossOrigin === "use-credentials" ? i.credentials = "include" : a.crossOrigin === "anonymous" ? i.credentials = "omit" : i.credentials = "same-origin", i;
  }
  function s(a) {
    if (a.ep) return;
    a.ep = !0;
    const i = t(a);
    fetch(a.href, i);
  }
})();
const bs = {
  name: "CopyShader",
  uniforms: {
    tDiffuse: {
      value: null
    },
    opacity: {
      value: 1
    }
  },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`
};
class qt {
  constructor() {
    this.isPass = !0, this.enabled = !0, this.needsSwap = !0, this.clear = !1, this.renderToScreen = !1;
  }
  setSize() {}
  render() {
    console.error("THREE.Pass: .render() must be implemented in derived pass.");
  }
  dispose() {}
}
const Pr = new Bn(-1, 1, 1, -1, 0, 1);
class _r extends J {
  constructor() {
    super(), this.setAttribute("position", new G([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)), this.setAttribute("uv", new G([0, 2, 0, 0, 2, 0], 2));
  }
}
const Er = new _r();
class Us {
  constructor(e) {
    this._mesh = new E(Er, e);
  }
  dispose() {
    this._mesh.geometry.dispose();
  }
  render(e) {
    e.render(this._mesh, Pr);
  }
  get material() {
    return this._mesh.material;
  }
  set material(e) {
    this._mesh.material = e;
  }
}
class no extends qt {
  constructor(e, t) {
    super(), this.textureID = t !== void 0 ? t : "tDiffuse", e instanceof ae ? (this.uniforms = e.uniforms, this.material = e) : e && (this.uniforms = pt.clone(e.uniforms), this.material = new ae({
      name: e.name !== void 0 ? e.name : "unspecified",
      defines: Object.assign({}, e.defines),
      uniforms: this.uniforms,
      vertexShader: e.vertexShader,
      fragmentShader: e.fragmentShader
    })), this.fsQuad = new Us(this.material);
  }
  render(e, t, s) {
    this.uniforms[this.textureID] && (this.uniforms[this.textureID].value = s.texture), this.fsQuad.material = this.material, this.renderToScreen ? (e.setRenderTarget(null), this.fsQuad.render(e)) : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this.fsQuad.render(e));
  }
  dispose() {
    this.material.dispose(), this.fsQuad.dispose();
  }
}
class Qi extends qt {
  constructor(e, t) {
    super(), this.scene = e, this.camera = t, this.clear = !0, this.needsSwap = !1, this.inverse = !1;
  }
  render(e, t, s) {
    const a = e.getContext(),
      i = e.state;
    i.buffers.color.setMask(!1), i.buffers.depth.setMask(!1), i.buffers.color.setLocked(!0), i.buffers.depth.setLocked(!0);
    let n, o;
    this.inverse ? (n = 0, o = 1) : (n = 1, o = 0), i.buffers.stencil.setTest(!0), i.buffers.stencil.setOp(a.REPLACE, a.REPLACE, a.REPLACE), i.buffers.stencil.setFunc(a.ALWAYS, n, 4294967295), i.buffers.stencil.setClear(o), i.buffers.stencil.setLocked(!0), e.setRenderTarget(s), this.clear && e.clear(), e.render(this.scene, this.camera), e.setRenderTarget(t), this.clear && e.clear(), e.render(this.scene, this.camera), i.buffers.color.setLocked(!1), i.buffers.depth.setLocked(!1), i.buffers.color.setMask(!0), i.buffers.depth.setMask(!0), i.buffers.stencil.setLocked(!1), i.buffers.stencil.setFunc(a.EQUAL, 1, 4294967295), i.buffers.stencil.setOp(a.KEEP, a.KEEP, a.KEEP), i.buffers.stencil.setLocked(!0);
  }
}
class zr extends qt {
  constructor() {
    super(), this.needsSwap = !1;
  }
  render(e) {
    e.state.buffers.stencil.setLocked(!1), e.state.buffers.stencil.setTest(!1);
  }
}
class Rr {
  constructor(e, t) {
    if (this.renderer = e, this._pixelRatio = e.getPixelRatio(), t === void 0) {
      const s = e.getSize(new re());
      this._width = s.width, this._height = s.height, t = new ps(this._width * this._pixelRatio, this._height * this._pixelRatio, {
        type: ms
      }), t.texture.name = "EffectComposer.rt1";
    } else this._width = t.width, this._height = t.height;
    this.renderTarget1 = t, this.renderTarget2 = t.clone(), this.renderTarget2.texture.name = "EffectComposer.rt2", this.writeBuffer = this.renderTarget1, this.readBuffer = this.renderTarget2, this.renderToScreen = !0, this.passes = [], this.copyPass = new no(bs), this.copyPass.material.blending = Bt, this.clock = new In();
  }
  swapBuffers() {
    const e = this.readBuffer;
    this.readBuffer = this.writeBuffer, this.writeBuffer = e;
  }
  addPass(e) {
    this.passes.push(e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
  }
  insertPass(e, t) {
    this.passes.splice(t, 0, e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
  }
  removePass(e) {
    const t = this.passes.indexOf(e);
    t !== -1 && this.passes.splice(t, 1);
  }
  isLastEnabledPass(e) {
    for (let t = e + 1; t < this.passes.length; t++) if (this.passes[t].enabled) return !1;
    return !0;
  }
  render(e) {
    e === void 0 && (e = this.clock.getDelta());
    const t = this.renderer.getRenderTarget();
    let s = !1;
    for (let a = 0, i = this.passes.length; a < i; a++) {
      const n = this.passes[a];
      if (n.enabled !== !1) {
        if (n.renderToScreen = this.renderToScreen && this.isLastEnabledPass(a), n.render(this.renderer, this.writeBuffer, this.readBuffer, e, s), n.needsSwap) {
          if (s) {
            const o = this.renderer.getContext(),
              r = this.renderer.state.buffers.stencil;
            r.setFunc(o.NOTEQUAL, 1, 4294967295), this.copyPass.render(this.renderer, this.writeBuffer, this.readBuffer, e), r.setFunc(o.EQUAL, 1, 4294967295);
          }
          this.swapBuffers();
        }
        Qi !== void 0 && (n instanceof Qi ? s = !0 : n instanceof zr && (s = !1));
      }
    }
    this.renderer.setRenderTarget(t);
  }
  reset(e) {
    if (e === void 0) {
      const t = this.renderer.getSize(new re());
      this._pixelRatio = this.renderer.getPixelRatio(), this._width = t.width, this._height = t.height, e = this.renderTarget1.clone(), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
    }
    this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.renderTarget1 = e, this.renderTarget2 = e.clone(), this.writeBuffer = this.renderTarget1, this.readBuffer = this.renderTarget2;
  }
  setSize(e, t) {
    this._width = e, this._height = t;
    const s = this._width * this._pixelRatio,
      a = this._height * this._pixelRatio;
    this.renderTarget1.setSize(s, a), this.renderTarget2.setSize(s, a);
    for (let i = 0; i < this.passes.length; i++) this.passes[i].setSize(s, a);
  }
  setPixelRatio(e) {
    this._pixelRatio = e, this.setSize(this._width, this._height);
  }
  dispose() {
    this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose();
  }
}
const va = {
    defines: {
      PERSPECTIVE_CAMERA: 1,
      SAMPLES: 16,
      NORMAL_VECTOR_TYPE: 1,
      DEPTH_SWIZZLING: "x",
      SCREEN_SPACE_RADIUS: 0,
      SCREEN_SPACE_RADIUS_SCALE: 100,
      SCENE_CLIP_BOX: 0
    },
    uniforms: {
      tNormal: {
        value: null
      },
      tDepth: {
        value: null
      },
      tNoise: {
        value: null
      },
      resolution: {
        value: new re()
      },
      cameraNear: {
        value: null
      },
      cameraFar: {
        value: null
      },
      cameraProjectionMatrix: {
        value: new Matrix4()
      },
      cameraProjectionMatrixInverse: {
        value: new Matrix4()
      },
      cameraWorldMatrix: {
        value: new Matrix4()
      },
      radius: {
        value: .25
      },
      distanceExponent: {
        value: 1
      },
      thickness: {
        value: 1
      },
      distanceFallOff: {
        value: 1
      },
      scale: {
        value: 1
      },
      sceneBoxMin: {
        value: new Vector3(-1, -1, -1)
      },
      sceneBoxMax: {
        value: new Vector3(1, 1, 1)
      }
    },
    vertexShader: `

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,
    fragmentShader: `
		varying vec2 vUv;
		uniform highp sampler2D tNormal;
		uniform highp sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform float cameraNear;
		uniform float cameraFar;
		uniform mat4 cameraProjectionMatrix;
		uniform mat4 cameraProjectionMatrixInverse;		
		uniform mat4 cameraWorldMatrix;
		uniform float radius;
		uniform float distanceExponent;
		uniform float thickness;
		uniform float distanceFallOff;
		uniform float scale;
		#if SCENE_CLIP_BOX == 1
			uniform vec3 sceneBoxMin;
			uniform vec3 sceneBoxMax;
		#endif
		
		#include <common>
		#include <packing>

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(vec3(ao), 1.)
		#endif

		vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
			vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2.0 - 1.0, 1.0);
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {  
			return textureLod(tDepth, uv.xy, 0.0).DEPTH_SWIZZLING;
		}

		float fetchDepth(const ivec2 uv) {   
			return texelFetch(tDepth, uv.xy, 0).DEPTH_SWIZZLING;
		}

		float getViewZ(const in float depth) {
			#if PERSPECTIVE_CAMERA == 1
				return perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
			#else
				return orthographicDepthToViewZ(depth, cameraNear, cameraFar);
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ? ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz : -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ? ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz : -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
			#if NORMAL_VECTOR_TYPE == 2
				return normalize(textureLod(tNormal, uv, 0.).rgb);
			#elif NORMAL_VECTOR_TYPE == 1
				return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
			#else
				return computeNormalFromDepth(uv);
			#endif
		}

		vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
			vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;
			float sampleSceneDepth = getDepth(sampleUv);
			return vec3(sampleUv, sampleSceneDepth);
		}
		
		void main() {
			float depth = getDepth(vUv.xy);
			if (depth >= 1.0) {
				discard;
				return;
			}
			vec3 viewPos = getViewPosition(vUv, depth);
			vec3 viewNormal = getViewNormal(vUv);

			float radiusToUse = radius;
			float distanceFalloffToUse = thickness;
			#if SCREEN_SPACE_RADIUS == 1
				float radiusScale = getViewPosition(vec2(0.5 + float(SCREEN_SPACE_RADIUS_SCALE) / resolution.x, 0.0), depth).x;
				radiusToUse *= radiusScale;
				distanceFalloffToUse *= radiusScale;
			#endif

			#if SCENE_CLIP_BOX == 1
				vec3 worldPos = (cameraWorldMatrix * vec4(viewPos, 1.0)).xyz;
				float boxDistance = length(max(vec3(0.0), max(sceneBoxMin - worldPos, worldPos - sceneBoxMax)));
				if (boxDistance > radiusToUse) {
					discard;
					return;
				}
			#endif
			
			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
			vec3 randomVec = noiseTexel.xyz * 2.0 - 1.0;
			vec3 tangent = normalize(vec3(randomVec.xy, 0.));
			vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
			mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

			const int DIRECTIONS = SAMPLES < 30 ? 3 : 5;
			const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
			float ao = 0.0;
			for (int i = 0; i < DIRECTIONS; ++i) {
				
				float angle = float(i) / float(DIRECTIONS) * PI;
				vec4 sampleDir = vec4(cos(angle), sin(angle), 0., 0.5 + 0.5 * noiseTexel.w); 
				sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

				vec3 viewDir = normalize(-viewPos.xyz);
				vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
				vec3 sliceTangent = cross(sliceBitangent, viewDir);
				vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));
				
				vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
				vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));
				
				for (int j = 0; j < STEPS; ++j) {
					vec3 sampleViewOffset = sampleDir.xyz * radiusToUse * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);	

					vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
					vec3 sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					vec3 viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
					}		

					sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
					sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
					}
				}

				vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
				float nx = dot(normalInSlice, sliceTangent);
				float ny = dot(normalInSlice, viewDir);
				float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
				float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
				float occlusion = nx * nxb + ny * nyb;
				ao += occlusion;
			}

			ao = clamp(ao / float(DIRECTIONS), 0., 1.);		
		#if SCENE_CLIP_BOX == 1
			ao = mix(ao, 1., smoothstep(0., radiusToUse, boxDistance));
		#endif
			ao = pow(ao, scale);

			gl_FragColor = FRAGMENT_OUTPUT;
		}`
  },
  wa = {
    defines: {
      PERSPECTIVE_CAMERA: 1
    },
    uniforms: {
      tDepth: {
        value: null
      },
      cameraNear: {
        value: null
      },
      cameraFar: {
        value: null
      }
    },
    vertexShader: `
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,
    fragmentShader: `
		uniform sampler2D tDepth;
		uniform float cameraNear;
		uniform float cameraFar;
		varying vec2 vUv;

		#include <packing>

		float getLinearDepth( const in vec2 screenPosition ) {
			#if PERSPECTIVE_CAMERA == 1
				float fragCoordZ = texture2D( tDepth, screenPosition ).x;
				float viewZ = perspectiveDepthToViewZ( fragCoordZ, cameraNear, cameraFar );
				return viewZToOrthographicDepth( viewZ, cameraNear, cameraFar );
			#else
				return texture2D( tDepth, screenPosition ).x;
			#endif
		}

		void main() {
			float depth = getLinearDepth( vUv );
			gl_FragColor = vec4( vec3( 1.0 - depth ), 1.0 );

		}`
  },
  Ya = {
    uniforms: {
      tDiffuse: {
        value: null
      },
      intensity: {
        value: 1
      }
    },
    vertexShader: `
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,
    fragmentShader: `
		uniform float intensity;
		uniform sampler2D tDiffuse;
		varying vec2 vUv;

		void main() {
			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
		}`
  };
function Dr(l = 5) {
  const e = Math.floor(l) % 2 === 0 ? Math.floor(l) + 1 : Math.floor(l),
    t = Fr(e),
    s = t.length,
    a = new Uint8Array(s * 4);
  for (let n = 0; n < s; ++n) {
    const o = t[n],
      r = 2 * Math.PI * o / s,
      c = new Vector3(Math.cos(r), Math.sin(r), 0).normalize();
    a[n * 4] = (c.x * .5 + .5) * 255, a[n * 4 + 1] = (c.y * .5 + .5) * 255, a[n * 4 + 2] = 127, a[n * 4 + 3] = 255;
  }
  const i = new Un(a, e, e);
  return i.wrapS = vs, i.wrapT = vs, i.needsUpdate = !0, i;
}
function Fr(l) {
  const e = Math.floor(l) % 2 === 0 ? Math.floor(l) + 1 : Math.floor(l),
    t = e * e,
    s = Array(t).fill(0);
  let a = Math.floor(e / 2),
    i = e - 1;
  for (let n = 1; n <= t;) {
    if (a === -1 && i === e ? (i = e - 2, a = 0) : (i === e && (i = 0), a < 0 && (a = e - 1)), s[a * e + i] !== 0) {
      i -= 2, a++;
      continue;
    } else s[a * e + i] = n++;
    i++, a--;
  }
  return s;
}
const xa = {
  defines: {
    SAMPLES: 16,
    SAMPLE_VECTORS: oo(16, 2, 1),
    NORMAL_VECTOR_TYPE: 1,
    DEPTH_VALUE_SOURCE: 0
  },
  uniforms: {
    tDiffuse: {
      value: null
    },
    tNormal: {
      value: null
    },
    tDepth: {
      value: null
    },
    tNoise: {
      value: null
    },
    resolution: {
      value: new re()
    },
    cameraProjectionMatrixInverse: {
      value: new Matrix4()
    },
    lumaPhi: {
      value: 5
    },
    depthPhi: {
      value: 5
    },
    normalPhi: {
      value: 5
    },
    radius: {
      value: 4
    },
    index: {
      value: 0
    }
  },
  vertexShader: `

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,
  fragmentShader: `

		varying vec2 vUv;

		uniform sampler2D tDiffuse;
		uniform sampler2D tNormal;
		uniform sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform float lumaPhi;
		uniform float depthPhi;
		uniform float normalPhi;
		uniform float radius;
		uniform int index;
		
		#include <common>
		#include <packing>

		#ifndef SAMPLE_LUMINANCE
		#define SAMPLE_LUMINANCE dot(vec3(0.2125, 0.7154, 0.0721), a)
		#endif

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(denoised, 1.)
		#endif

		float getLuminance(const in vec3 a) {
			return SAMPLE_LUMINANCE;
		}

		const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

		vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
			vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2.0 - 1.0, 1.0);
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}
		
		float getDepth(const vec2 uv) {
		#if DEPTH_VALUE_SOURCE == 1    
			return textureLod(tDepth, uv.xy, 0.0).a;
		#else
			return textureLod(tDepth, uv.xy, 0.0).r;
		#endif
		}

		float fetchDepth(const ivec2 uv) {
			#if DEPTH_VALUE_SOURCE == 1    
				return texelFetch(tDepth, uv.xy, 0).a;
			#else
				return texelFetch(tDepth, uv.xy, 0).r;
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ?  ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz
									: -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ?  ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz
									: -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
		#if NORMAL_VECTOR_TYPE == 2
			return normalize(textureLod(tNormal, uv, 0.).rgb);
		#elif NORMAL_VECTOR_TYPE == 1
			return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
		#else
			return computeNormalFromDepth(uv);
		#endif
		}

		void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
			vec4 sampleTexel = textureLod(tDiffuse, sampleUv, 0.0);
			float sampleDepth = getDepth(sampleUv);
			vec3 sampleNormal = getViewNormal(sampleUv);
			vec3 neighborColor = sampleTexel.rgb;
			vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);
			
			float normalDiff = dot(viewNormal, sampleNormal);
			float normalSimilarity = pow(max(normalDiff, 0.), normalPhi);
			float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
			float lumaSimilarity = max(1.0 - lumaDiff / lumaPhi, 0.0);
			float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
			float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
			float w = lumaSimilarity * depthSimilarity * normalSimilarity;
		
			denoised += w * neighborColor;
			totalWeight += w;
		}
		
		void main() {
			float depth = getDepth(vUv.xy);	
			vec3 viewNormal = getViewNormal(vUv);	
			if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
				discard;
				return;
			}
			vec4 texel = textureLod(tDiffuse, vUv, 0.0);
			vec3 center = texel.rgb;
			vec3 viewPos = getViewPosition(vUv, depth);

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
      		vec2 noiseVec = vec2(sin(noiseTexel[index % 4] * 2. * PI), cos(noiseTexel[index % 4] * 2. * PI));
    		mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);
		
			float totalWeight = 1.0;
			vec3 denoised = texel.rgb;
			for (int i = 0; i < SAMPLES; i++) {
				vec3 sampleDir = poissonDisk[i];
				vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
				vec2 sampleUv = vUv + offset;
				denoiseSample(center, viewNormal, viewPos, sampleUv, denoised, totalWeight);
			}
		
			if (totalWeight > 0.) { 
				denoised /= totalWeight;
			}
			gl_FragColor = FRAGMENT_OUTPUT;
		}`
};
function oo(l, e, t) {
  const s = Lr(l, e, t);
  let a = "vec3[SAMPLES](";
  for (let i = 0; i < l; i++) {
    const n = s[i];
    a += `vec3(${n.x}, ${n.y}, ${n.z})${i < l - 1 ? "," : ")"}`;
  }
  return a;
}
function Lr(l, e, t) {
  const s = [];
  for (let a = 0; a < l; a++) {
    const i = 2 * Math.PI * e * a / l,
      n = Math.pow(a / (l - 1), t);
    s.push(new Vector3(Math.cos(i), Math.sin(i), n));
  }
  return s;
}
class Nr {
  constructor(e = Math) {
    this.grad3 = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]], this.grad4 = [[0, 1, 1, 1], [0, 1, 1, -1], [0, 1, -1, 1], [0, 1, -1, -1], [0, -1, 1, 1], [0, -1, 1, -1], [0, -1, -1, 1], [0, -1, -1, -1], [1, 0, 1, 1], [1, 0, 1, -1], [1, 0, -1, 1], [1, 0, -1, -1], [-1, 0, 1, 1], [-1, 0, 1, -1], [-1, 0, -1, 1], [-1, 0, -1, -1], [1, 1, 0, 1], [1, 1, 0, -1], [1, -1, 0, 1], [1, -1, 0, -1], [-1, 1, 0, 1], [-1, 1, 0, -1], [-1, -1, 0, 1], [-1, -1, 0, -1], [1, 1, 1, 0], [1, 1, -1, 0], [1, -1, 1, 0], [1, -1, -1, 0], [-1, 1, 1, 0], [-1, 1, -1, 0], [-1, -1, 1, 0], [-1, -1, -1, 0]], this.p = [];
    for (let t = 0; t < 256; t++) this.p[t] = Math.floor(e.random() * 256);
    this.perm = [];
    for (let t = 0; t < 512; t++) this.perm[t] = this.p[t & 255];
    this.simplex = [[0, 1, 2, 3], [0, 1, 3, 2], [0, 0, 0, 0], [0, 2, 3, 1], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 2, 3, 0], [0, 2, 1, 3], [0, 0, 0, 0], [0, 3, 1, 2], [0, 3, 2, 1], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 3, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 2, 0, 3], [0, 0, 0, 0], [1, 3, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [2, 3, 0, 1], [2, 3, 1, 0], [1, 0, 2, 3], [1, 0, 3, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [2, 0, 3, 1], [0, 0, 0, 0], [2, 1, 3, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [2, 0, 1, 3], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [3, 0, 1, 2], [3, 0, 2, 1], [0, 0, 0, 0], [3, 1, 2, 0], [2, 1, 0, 3], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [3, 1, 0, 2], [0, 0, 0, 0], [3, 2, 0, 1], [3, 2, 1, 0]];
  }
  dot(e, t, s) {
    return e[0] * t + e[1] * s;
  }
  dot3(e, t, s, a) {
    return e[0] * t + e[1] * s + e[2] * a;
  }
  dot4(e, t, s, a, i) {
    return e[0] * t + e[1] * s + e[2] * a + e[3] * i;
  }
  noise(e, t) {
    let s, a, i;
    const n = .5 * (Math.sqrt(3) - 1),
      o = (e + t) * n,
      r = Math.floor(e + o),
      c = Math.floor(t + o),
      h = (3 - Math.sqrt(3)) / 6,
      d = (r + c) * h,
      f = r - d,
      u = c - d,
      p = e - f,
      m = t - u;
    let g, b;
    p > m ? (g = 1, b = 0) : (g = 0, b = 1);
    const v = p - g + h,
      x = m - b + h,
      w = p - 1 + 2 * h,
      S = m - 1 + 2 * h,
      A = r & 255,
      C = c & 255,
      D = this.perm[A + this.perm[C]] % 12,
      R = this.perm[A + g + this.perm[C + b]] % 12,
      F = this.perm[A + 1 + this.perm[C + 1]] % 12;
    let N = .5 - p * p - m * m;
    N < 0 ? s = 0 : (N *= N, s = N * N * this.dot(this.grad3[D], p, m));
    let W = .5 - v * v - x * x;
    W < 0 ? a = 0 : (W *= W, a = W * W * this.dot(this.grad3[R], v, x));
    let K = .5 - w * w - S * S;
    return K < 0 ? i = 0 : (K *= K, i = K * K * this.dot(this.grad3[F], w, S)), 70 * (s + a + i);
  }
  noise3d(e, t, s) {
    let a, i, n, o;
    const c = (e + t + s) * .3333333333333333,
      h = Math.floor(e + c),
      d = Math.floor(t + c),
      f = Math.floor(s + c),
      u = 1 / 6,
      p = (h + d + f) * u,
      m = h - p,
      g = d - p,
      b = f - p,
      v = e - m,
      x = t - g,
      w = s - b;
    let S, A, C, D, R, F;
    v >= x ? x >= w ? (S = 1, A = 0, C = 0, D = 1, R = 1, F = 0) : v >= w ? (S = 1, A = 0, C = 0, D = 1, R = 0, F = 1) : (S = 0, A = 0, C = 1, D = 1, R = 0, F = 1) : x < w ? (S = 0, A = 0, C = 1, D = 0, R = 1, F = 1) : v < w ? (S = 0, A = 1, C = 0, D = 0, R = 1, F = 1) : (S = 0, A = 1, C = 0, D = 1, R = 1, F = 0);
    const N = v - S + u,
      W = x - A + u,
      K = w - C + u,
      Q = v - D + 2 * u,
      xe = x - R + 2 * u,
      ze = w - F + 2 * u,
      Ve = v - 1 + 3 * u,
      Oe = x - 1 + 3 * u,
      V = w - 1 + 3 * u,
      k = h & 255,
      P = d & 255,
      _ = f & 255,
      L = this.perm[k + this.perm[P + this.perm[_]]] % 12,
      te = this.perm[k + S + this.perm[P + A + this.perm[_ + C]]] % 12,
      ye = this.perm[k + D + this.perm[P + R + this.perm[_ + F]]] % 12,
      Me = this.perm[k + 1 + this.perm[P + 1 + this.perm[_ + 1]]] % 12;
    let Ce = .6 - v * v - x * x - w * w;
    Ce < 0 ? a = 0 : (Ce *= Ce, a = Ce * Ce * this.dot3(this.grad3[L], v, x, w));
    let Pe = .6 - N * N - W * W - K * K;
    Pe < 0 ? i = 0 : (Pe *= Pe, i = Pe * Pe * this.dot3(this.grad3[te], N, W, K));
    let we = .6 - Q * Q - xe * xe - ze * ze;
    we < 0 ? n = 0 : (we *= we, n = we * we * this.dot3(this.grad3[ye], Q, xe, ze));
    let je = .6 - Ve * Ve - Oe * Oe - V * V;
    return je < 0 ? o = 0 : (je *= je, o = je * je * this.dot3(this.grad3[Me], Ve, Oe, V)), 32 * (a + i + n + o);
  }
  noise4d(e, t, s, a) {
    const i = this.grad4,
      n = this.simplex,
      o = this.perm,
      r = (Math.sqrt(5) - 1) / 4,
      c = (5 - Math.sqrt(5)) / 20;
    let h, d, f, u, p;
    const m = (e + t + s + a) * r,
      g = Math.floor(e + m),
      b = Math.floor(t + m),
      v = Math.floor(s + m),
      x = Math.floor(a + m),
      w = (g + b + v + x) * c,
      S = g - w,
      A = b - w,
      C = v - w,
      D = x - w,
      R = e - S,
      F = t - A,
      N = s - C,
      W = a - D,
      K = R > F ? 32 : 0,
      Q = R > N ? 16 : 0,
      xe = F > N ? 8 : 0,
      ze = R > W ? 4 : 0,
      Ve = F > W ? 2 : 0,
      Oe = N > W ? 1 : 0,
      V = K + Q + xe + ze + Ve + Oe,
      k = n[V][0] >= 3 ? 1 : 0,
      P = n[V][1] >= 3 ? 1 : 0,
      _ = n[V][2] >= 3 ? 1 : 0,
      L = n[V][3] >= 3 ? 1 : 0,
      te = n[V][0] >= 2 ? 1 : 0,
      ye = n[V][1] >= 2 ? 1 : 0,
      Me = n[V][2] >= 2 ? 1 : 0,
      Ce = n[V][3] >= 2 ? 1 : 0,
      Pe = n[V][0] >= 1 ? 1 : 0,
      we = n[V][1] >= 1 ? 1 : 0,
      je = n[V][2] >= 1 ? 1 : 0,
      Ge = n[V][3] >= 1 ? 1 : 0,
      Xe = R - k + c,
      Ks = F - P + c,
      Wt = N - _ + c,
      es = W - L + c,
      Be = R - te + 2 * c,
      Ms = F - ye + 2 * c,
      Ss = N - Me + 2 * c,
      Ts = W - Ce + 2 * c,
      $s = R - Pe + 3 * c,
      Xs = F - we + 3 * c,
      Te = N - je + 3 * c,
      As = W - Ge + 3 * c,
      He = R - 1 + 4 * c,
      ks = F - 1 + 4 * c,
      ts = N - 1 + 4 * c,
      Cs = W - 1 + 4 * c,
      ss = g & 255,
      Dt = b & 255,
      Fe = v & 255,
      as = x & 255,
      Qe = o[ss + o[Dt + o[Fe + o[as]]]] % 32,
      pa = o[ss + k + o[Dt + P + o[Fe + _ + o[as + L]]]] % 32,
      Ps = o[ss + te + o[Dt + ye + o[Fe + Me + o[as + Ce]]]] % 32,
      ma = o[ss + Pe + o[Dt + we + o[Fe + je + o[as + Ge]]]] % 32,
      Mt = o[ss + 1 + o[Dt + 1 + o[Fe + 1 + o[as + 1]]]] % 32;
    let T = .6 - R * R - F * F - N * N - W * W;
    T < 0 ? h = 0 : (T *= T, h = T * T * this.dot4(i[Qe], R, F, N, W));
    let be = .6 - Xe * Xe - Ks * Ks - Wt * Wt - es * es;
    be < 0 ? d = 0 : (be *= be, d = be * be * this.dot4(i[pa], Xe, Ks, Wt, es));
    let et = .6 - Be * Be - Ms * Ms - Ss * Ss - Ts * Ts;
    et < 0 ? f = 0 : (et *= et, f = et * et * this.dot4(i[Ps], Be, Ms, Ss, Ts));
    let Ye = .6 - $s * $s - Xs * Xs - Te * Te - As * As;
    Ye < 0 ? u = 0 : (Ye *= Ye, u = Ye * Ye * this.dot4(i[ma], $s, Xs, Te, As));
    let me = .6 - He * He - ks * ks - ts * ts - Cs * Cs;
    return me < 0 ? p = 0 : (me *= me, p = me * me * this.dot4(i[Mt], He, ks, ts, Cs)), 27 * (h + d + f + u + p);
  }
}
class Pt extends qt {
  constructor(e, t, s, a, i, n, o) {
    super(), this.width = s !== void 0 ? s : 512, this.height = a !== void 0 ? a : 512, this.clear = !0, this.camera = t, this.scene = e, this.output = 0, this._renderGBuffer = !0, this._visibilityCache = new Map(), this.blendIntensity = 1, this.pdRings = 2, this.pdRadiusExponent = 2, this.pdSamples = 16, this.gtaoNoiseTexture = Dr(), this.pdNoiseTexture = this.generateNoise(), this.gtaoRenderTarget = new ps(this.width, this.height, {
      type: ms
    }), this.pdRenderTarget = this.gtaoRenderTarget.clone(), this.gtaoMaterial = new ae({
      defines: Object.assign({}, va.defines),
      uniforms: pt.clone(va.uniforms),
      vertexShader: va.vertexShader,
      fragmentShader: va.fragmentShader,
      blending: Bt,
      depthTest: !1,
      depthWrite: !1
    }), this.gtaoMaterial.defines.PERSPECTIVE_CAMERA = this.camera.isPerspectiveCamera ? 1 : 0, this.gtaoMaterial.uniforms.tNoise.value = this.gtaoNoiseTexture, this.gtaoMaterial.uniforms.resolution.value.set(this.width, this.height), this.gtaoMaterial.uniforms.cameraNear.value = this.camera.near, this.gtaoMaterial.uniforms.cameraFar.value = this.camera.far, this.normalMaterial = new Ro(), this.normalMaterial.blending = Bt, this.pdMaterial = new ae({
      defines: Object.assign({}, xa.defines),
      uniforms: pt.clone(xa.uniforms),
      vertexShader: xa.vertexShader,
      fragmentShader: xa.fragmentShader,
      depthTest: !1,
      depthWrite: !1
    }), this.pdMaterial.uniforms.tDiffuse.value = this.gtaoRenderTarget.texture, this.pdMaterial.uniforms.tNoise.value = this.pdNoiseTexture, this.pdMaterial.uniforms.resolution.value.set(this.width, this.height), this.pdMaterial.uniforms.lumaPhi.value = 10, this.pdMaterial.uniforms.depthPhi.value = 2, this.pdMaterial.uniforms.normalPhi.value = 3, this.pdMaterial.uniforms.radius.value = 8, this.depthRenderMaterial = new ae({
      defines: Object.assign({}, wa.defines),
      uniforms: pt.clone(wa.uniforms),
      vertexShader: wa.vertexShader,
      fragmentShader: wa.fragmentShader,
      blending: Bt
    }), this.depthRenderMaterial.uniforms.cameraNear.value = this.camera.near, this.depthRenderMaterial.uniforms.cameraFar.value = this.camera.far, this.copyMaterial = new ae({
      uniforms: pt.clone(bs.uniforms),
      vertexShader: bs.vertexShader,
      fragmentShader: bs.fragmentShader,
      transparent: !0,
      depthTest: !1,
      depthWrite: !1,
      blendSrc: Hi,
      blendDst: ga,
      blendEquation: ba,
      blendSrcAlpha: Gi,
      blendDstAlpha: ga,
      blendEquationAlpha: ba
    }), this.blendMaterial = new ae({
      uniforms: pt.clone(Ya.uniforms),
      vertexShader: Ya.vertexShader,
      fragmentShader: Ya.fragmentShader,
      transparent: !0,
      depthTest: !1,
      depthWrite: !1,
      blending: Do,
      blendSrc: Hi,
      blendDst: ga,
      blendEquation: ba,
      blendSrcAlpha: Gi,
      blendDstAlpha: ga,
      blendEquationAlpha: ba
    }), this.fsQuad = new Us(null), this.originalClearColor = new Color(), this.setGBuffer(i ? i.depthTexture : void 0, i ? i.normalTexture : void 0), n !== void 0 && this.updateGtaoMaterial(n), o !== void 0 && this.updatePdMaterial(o);
  }
  dispose() {
    this.gtaoNoiseTexture.dispose(), this.pdNoiseTexture.dispose(), this.normalRenderTarget.dispose(), this.gtaoRenderTarget.dispose(), this.pdRenderTarget.dispose(), this.normalMaterial.dispose(), this.pdMaterial.dispose(), this.copyMaterial.dispose(), this.depthRenderMaterial.dispose(), this.fsQuad.dispose();
  }
  get gtaoMap() {
    return this.pdRenderTarget.texture;
  }
  setGBuffer(e, t) {
    e !== void 0 ? (this.depthTexture = e, this.normalTexture = t, this._renderGBuffer = !1) : (this.depthTexture = new Gn(), this.depthTexture.format = Fo, this.depthTexture.type = Lo, this.normalRenderTarget = new ps(this.width, this.height, {
      minFilter: Fa,
      magFilter: Fa,
      type: ms,
      depthTexture: this.depthTexture
    }), this.normalTexture = this.normalRenderTarget.texture, this._renderGBuffer = !0);
    const s = this.normalTexture ? 1 : 0,
      a = this.depthTexture === this.normalTexture ? "w" : "x";
    this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE = s, this.gtaoMaterial.defines.DEPTH_SWIZZLING = a, this.gtaoMaterial.uniforms.tNormal.value = this.normalTexture, this.gtaoMaterial.uniforms.tDepth.value = this.depthTexture, this.pdMaterial.defines.NORMAL_VECTOR_TYPE = s, this.pdMaterial.defines.DEPTH_SWIZZLING = a, this.pdMaterial.uniforms.tNormal.value = this.normalTexture, this.pdMaterial.uniforms.tDepth.value = this.depthTexture, this.depthRenderMaterial.uniforms.tDepth.value = this.normalRenderTarget.depthTexture;
  }
  setSceneClipBox(e) {
    e ? (this.gtaoMaterial.needsUpdate = this.gtaoMaterial.defines.SCENE_CLIP_BOX !== 1, this.gtaoMaterial.defines.SCENE_CLIP_BOX = 1, this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min), this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)) : (this.gtaoMaterial.needsUpdate = this.gtaoMaterial.defines.SCENE_CLIP_BOX === 0, this.gtaoMaterial.defines.SCENE_CLIP_BOX = 0);
  }
  updateGtaoMaterial(e) {
    e.radius !== void 0 && (this.gtaoMaterial.uniforms.radius.value = e.radius), e.distanceExponent !== void 0 && (this.gtaoMaterial.uniforms.distanceExponent.value = e.distanceExponent), e.thickness !== void 0 && (this.gtaoMaterial.uniforms.thickness.value = e.thickness), e.distanceFallOff !== void 0 && (this.gtaoMaterial.uniforms.distanceFallOff.value = e.distanceFallOff, this.gtaoMaterial.needsUpdate = !0), e.scale !== void 0 && (this.gtaoMaterial.uniforms.scale.value = e.scale), e.samples !== void 0 && e.samples !== this.gtaoMaterial.defines.SAMPLES && (this.gtaoMaterial.defines.SAMPLES = e.samples, this.gtaoMaterial.needsUpdate = !0), e.screenSpaceRadius !== void 0 && (e.screenSpaceRadius ? 1 : 0) !== this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS && (this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS = e.screenSpaceRadius ? 1 : 0, this.gtaoMaterial.needsUpdate = !0);
  }
  updatePdMaterial(e) {
    let t = !1;
    e.lumaPhi !== void 0 && (this.pdMaterial.uniforms.lumaPhi.value = e.lumaPhi), e.depthPhi !== void 0 && (this.pdMaterial.uniforms.depthPhi.value = e.depthPhi), e.normalPhi !== void 0 && (this.pdMaterial.uniforms.normalPhi.value = e.normalPhi), e.radius !== void 0 && e.radius !== this.radius && (this.pdMaterial.uniforms.radius.value = e.radius), e.radiusExponent !== void 0 && e.radiusExponent !== this.pdRadiusExponent && (this.pdRadiusExponent = e.radiusExponent, t = !0), e.rings !== void 0 && e.rings !== this.pdRings && (this.pdRings = e.rings, t = !0), e.samples !== void 0 && e.samples !== this.pdSamples && (this.pdSamples = e.samples, t = !0), t && (this.pdMaterial.defines.SAMPLES = this.pdSamples, this.pdMaterial.defines.SAMPLE_VECTORS = oo(this.pdSamples, this.pdRings, this.pdRadiusExponent), this.pdMaterial.needsUpdate = !0);
  }
  render(e, t, s) {
    switch (this._renderGBuffer && (this.overrideVisibility(), this.renderOverride(e, this.normalMaterial, this.normalRenderTarget, 7829503, 1), this.restoreVisibility()), this.gtaoMaterial.uniforms.cameraNear.value = this.camera.near, this.gtaoMaterial.uniforms.cameraFar.value = this.camera.far, this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix), this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld), this.renderPass(e, this.gtaoMaterial, this.gtaoRenderTarget, 16777215, 1), this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this.renderPass(e, this.pdMaterial, this.pdRenderTarget, 16777215, 1), this.output) {
      case Pt.OUTPUT.Off:
        break;
      case Pt.OUTPUT.Diffuse:
        this.copyMaterial.uniforms.tDiffuse.value = s.texture, this.copyMaterial.blending = Bt, this.renderPass(e, this.copyMaterial, this.renderToScreen ? null : t);
        break;
      case Pt.OUTPUT.AO:
        this.copyMaterial.uniforms.tDiffuse.value = this.gtaoRenderTarget.texture, this.copyMaterial.blending = Bt, this.renderPass(e, this.copyMaterial, this.renderToScreen ? null : t);
        break;
      case Pt.OUTPUT.Denoise:
        this.copyMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture, this.copyMaterial.blending = Bt, this.renderPass(e, this.copyMaterial, this.renderToScreen ? null : t);
        break;
      case Pt.OUTPUT.Depth:
        this.depthRenderMaterial.uniforms.cameraNear.value = this.camera.near, this.depthRenderMaterial.uniforms.cameraFar.value = this.camera.far, this.renderPass(e, this.depthRenderMaterial, this.renderToScreen ? null : t);
        break;
      case Pt.OUTPUT.Normal:
        this.copyMaterial.uniforms.tDiffuse.value = this.normalRenderTarget.texture, this.copyMaterial.blending = Bt, this.renderPass(e, this.copyMaterial, this.renderToScreen ? null : t);
        break;
      case Pt.OUTPUT.Default:
        this.copyMaterial.uniforms.tDiffuse.value = s.texture, this.copyMaterial.blending = Bt, this.renderPass(e, this.copyMaterial, this.renderToScreen ? null : t), this.blendMaterial.uniforms.intensity.value = this.blendIntensity, this.blendMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture, this.renderPass(e, this.blendMaterial, this.renderToScreen ? null : t);
        break;
      default:
        console.warn("THREE.GTAOPass: Unknown output type.");
    }
  }
  renderPass(e, t, s, a, i) {
    e.getClearColor(this.originalClearColor);
    const n = e.getClearAlpha(),
      o = e.autoClear;
    e.setRenderTarget(s), e.autoClear = !1, a != null && (e.setClearColor(a), e.setClearAlpha(i || 0), e.clear()), this.fsQuad.material = t, this.fsQuad.render(e), e.autoClear = o, e.setClearColor(this.originalClearColor), e.setClearAlpha(n);
  }
  renderOverride(e, t, s, a, i) {
    e.getClearColor(this.originalClearColor);
    const n = e.getClearAlpha(),
      o = e.autoClear;
    e.setRenderTarget(s), e.autoClear = !1, a = t.clearColor || a, i = t.clearAlpha || i, a != null && (e.setClearColor(a), e.setClearAlpha(i || 0), e.clear()), this.scene.overrideMaterial = t, e.render(this.scene, this.camera), this.scene.overrideMaterial = null, e.autoClear = o, e.setClearColor(this.originalClearColor), e.setClearAlpha(n);
  }
  setSize(e, t) {
    this.width = e, this.height = t, this.gtaoRenderTarget.setSize(e, t), this.normalRenderTarget.setSize(e, t), this.pdRenderTarget.setSize(e, t), this.gtaoMaterial.uniforms.resolution.value.set(e, t), this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix), this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse), this.pdMaterial.uniforms.resolution.value.set(e, t), this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse);
  }
  overrideVisibility() {
    const e = this.scene,
      t = this._visibilityCache;
    e.traverse(function (s) {
      t.set(s, s.visible), (s.isPoints || s.isLine) && (s.visible = !1);
    });
  }
  restoreVisibility() {
    const e = this.scene,
      t = this._visibilityCache;
    e.traverse(function (s) {
      const a = t.get(s);
      s.visible = a;
    }), t.clear();
  }
  generateNoise(e = 64) {
    const t = new Nr(),
      s = e * e * 4,
      a = new Uint8Array(s);
    for (let n = 0; n < e; n++) for (let o = 0; o < e; o++) {
      const r = n,
        c = o;
      a[(n * e + o) * 4] = (t.noise(r, c) * .5 + .5) * 255, a[(n * e + o) * 4 + 1] = (t.noise(r + e, c) * .5 + .5) * 255, a[(n * e + o) * 4 + 2] = (t.noise(r, c + e) * .5 + .5) * 255, a[(n * e + o) * 4 + 3] = (t.noise(r + e, c + e) * .5 + .5) * 255;
    }
    const i = new Un(a, e, e, No, Oo);
    return i.wrapS = vs, i.wrapT = vs, i.needsUpdate = !0, i;
  }
}
Pt.OUTPUT = {
  Off: -1,
  Default: 0,
  Diffuse: 1,
  Depth: 2,
  Normal: 3,
  AO: 4,
  Denoise: 5
};
class Or extends qt {
  constructor(e, t, s = null, a = null, i = null) {
    super(), this.scene = e, this.camera = t, this.overrideMaterial = s, this.clearColor = a, this.clearAlpha = i, this.clear = !0, this.clearDepth = !1, this.needsSwap = !1, this._oldClearColor = new Color();
  }
  render(e, t, s) {
    const a = e.autoClear;
    e.autoClear = !1;
    let i, n;
    this.overrideMaterial !== null && (n = this.scene.overrideMaterial, this.scene.overrideMaterial = this.overrideMaterial), this.clearColor !== null && (e.getClearColor(this._oldClearColor), e.setClearColor(this.clearColor, e.getClearAlpha())), this.clearAlpha !== null && (i = e.getClearAlpha(), e.setClearAlpha(this.clearAlpha)), this.clearDepth == !0 && e.clearDepth(), e.setRenderTarget(this.renderToScreen ? null : s), this.clear === !0 && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), e.render(this.scene, this.camera), this.clearColor !== null && e.setClearColor(this._oldClearColor), this.clearAlpha !== null && e.setClearAlpha(i), this.overrideMaterial !== null && (this.scene.overrideMaterial = n), e.autoClear = a;
  }
}
const jr = {
  uniforms: {
    tDiffuse: {
      value: null
    },
    luminosityThreshold: {
      value: 1
    },
    smoothWidth: {
      value: 1
    },
    defaultColor: {
      value: new Color(0)
    },
    defaultOpacity: {
      value: 0
    }
  },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`
};
class Gs extends qt {
  constructor(e, t, s, a) {
    super(), this.strength = t !== void 0 ? t : 1, this.radius = s, this.threshold = a, this.resolution = e !== void 0 ? new re(e.x, e.y) : new re(256, 256), this.clearColor = new Color(0, 0, 0), this.renderTargetsHorizontal = [], this.renderTargetsVertical = [], this.nMips = 5;
    let i = Math.round(this.resolution.x / 2),
      n = Math.round(this.resolution.y / 2);
    this.renderTargetBright = new ps(i, n, {
      type: ms
    }), this.renderTargetBright.texture.name = "UnrealBloomPass.bright", this.renderTargetBright.texture.generateMipmaps = !1;
    for (let d = 0; d < this.nMips; d++) {
      const f = new ps(i, n, {
        type: ms
      });
      f.texture.name = "UnrealBloomPass.h" + d, f.texture.generateMipmaps = !1, this.renderTargetsHorizontal.push(f);
      const u = new ps(i, n, {
        type: ms
      });
      u.texture.name = "UnrealBloomPass.v" + d, u.texture.generateMipmaps = !1, this.renderTargetsVertical.push(u), i = Math.round(i / 2), n = Math.round(n / 2);
    }
    const o = jr;
    this.highPassUniforms = pt.clone(o.uniforms), this.highPassUniforms.luminosityThreshold.value = a, this.highPassUniforms.smoothWidth.value = .01, this.materialHighPassFilter = new ae({
      uniforms: this.highPassUniforms,
      vertexShader: o.vertexShader,
      fragmentShader: o.fragmentShader
    }), this.separableBlurMaterials = [];
    const r = [3, 5, 7, 9, 11];
    i = Math.round(this.resolution.x / 2), n = Math.round(this.resolution.y / 2);
    for (let d = 0; d < this.nMips; d++) this.separableBlurMaterials.push(this.getSeperableBlurMaterial(r[d])), this.separableBlurMaterials[d].uniforms.invSize.value = new re(1 / i, 1 / n), i = Math.round(i / 2), n = Math.round(n / 2);
    this.compositeMaterial = this.getCompositeMaterial(this.nMips), this.compositeMaterial.uniforms.blurTexture1.value = this.renderTargetsVertical[0].texture, this.compositeMaterial.uniforms.blurTexture2.value = this.renderTargetsVertical[1].texture, this.compositeMaterial.uniforms.blurTexture3.value = this.renderTargetsVertical[2].texture, this.compositeMaterial.uniforms.blurTexture4.value = this.renderTargetsVertical[3].texture, this.compositeMaterial.uniforms.blurTexture5.value = this.renderTargetsVertical[4].texture, this.compositeMaterial.uniforms.bloomStrength.value = t, this.compositeMaterial.uniforms.bloomRadius.value = .1;
    const c = [1, .8, .6, .4, .2];
    this.compositeMaterial.uniforms.bloomFactors.value = c, this.bloomTintColors = [new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1)], this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors;
    const h = bs;
    this.copyUniforms = pt.clone(h.uniforms), this.blendMaterial = new ae({
      uniforms: this.copyUniforms,
      vertexShader: h.vertexShader,
      fragmentShader: h.fragmentShader,
      blending: $e,
      depthTest: !1,
      depthWrite: !1,
      transparent: !0
    }), this.enabled = !0, this.needsSwap = !1, this._oldClearColor = new Color(), this.oldClearAlpha = 1, this.basic = new us(), this.fsQuad = new Us(null);
  }
  dispose() {
    for (let e = 0; e < this.renderTargetsHorizontal.length; e++) this.renderTargetsHorizontal[e].dispose();
    for (let e = 0; e < this.renderTargetsVertical.length; e++) this.renderTargetsVertical[e].dispose();
    this.renderTargetBright.dispose();
    for (let e = 0; e < this.separableBlurMaterials.length; e++) this.separableBlurMaterials[e].dispose();
    this.compositeMaterial.dispose(), this.blendMaterial.dispose(), this.basic.dispose(), this.fsQuad.dispose();
  }
  setSize(e, t) {
    let s = Math.round(e / 2),
      a = Math.round(t / 2);
    this.renderTargetBright.setSize(s, a);
    for (let i = 0; i < this.nMips; i++) this.renderTargetsHorizontal[i].setSize(s, a), this.renderTargetsVertical[i].setSize(s, a), this.separableBlurMaterials[i].uniforms.invSize.value = new re(1 / s, 1 / a), s = Math.round(s / 2), a = Math.round(a / 2);
  }
  render(e, t, s, a, i) {
    e.getClearColor(this._oldClearColor), this.oldClearAlpha = e.getClearAlpha();
    const n = e.autoClear;
    e.autoClear = !1, e.setClearColor(this.clearColor, 0), i && e.state.buffers.stencil.setTest(!1), this.renderToScreen && (this.fsQuad.material = this.basic, this.basic.map = s.texture, e.setRenderTarget(null), e.clear(), this.fsQuad.render(e)), this.highPassUniforms.tDiffuse.value = s.texture, this.highPassUniforms.luminosityThreshold.value = this.threshold, this.fsQuad.material = this.materialHighPassFilter, e.setRenderTarget(this.renderTargetBright), e.clear(), this.fsQuad.render(e);
    let o = this.renderTargetBright;
    for (let r = 0; r < this.nMips; r++) this.fsQuad.material = this.separableBlurMaterials[r], this.separableBlurMaterials[r].uniforms.colorTexture.value = o.texture, this.separableBlurMaterials[r].uniforms.direction.value = Gs.BlurDirectionX, e.setRenderTarget(this.renderTargetsHorizontal[r]), e.clear(), this.fsQuad.render(e), this.separableBlurMaterials[r].uniforms.colorTexture.value = this.renderTargetsHorizontal[r].texture, this.separableBlurMaterials[r].uniforms.direction.value = Gs.BlurDirectionY, e.setRenderTarget(this.renderTargetsVertical[r]), e.clear(), this.fsQuad.render(e), o = this.renderTargetsVertical[r];
    this.fsQuad.material = this.compositeMaterial, this.compositeMaterial.uniforms.bloomStrength.value = this.strength, this.compositeMaterial.uniforms.bloomRadius.value = this.radius, this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors, e.setRenderTarget(this.renderTargetsHorizontal[0]), e.clear(), this.fsQuad.render(e), this.fsQuad.material = this.blendMaterial, this.copyUniforms.tDiffuse.value = this.renderTargetsHorizontal[0].texture, i && e.state.buffers.stencil.setTest(!0), this.renderToScreen ? (e.setRenderTarget(null), this.fsQuad.render(e)) : (e.setRenderTarget(s), this.fsQuad.render(e)), e.setClearColor(this._oldClearColor, this.oldClearAlpha), e.autoClear = n;
  }
  getSeperableBlurMaterial(e) {
    const t = [];
    for (let s = 0; s < e; s++) t.push(.39894 * Math.exp(-.5 * s * s / (e * e)) / e);
    return new ae({
      defines: {
        KERNEL_RADIUS: e
      },
      uniforms: {
        colorTexture: {
          value: null
        },
        invSize: {
          value: new re(.5, .5)
        },
        direction: {
          value: new re(.5, .5)
        },
        gaussianCoefficients: {
          value: t
        }
      },
      vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
      fragmentShader: `#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`
    });
  }
  getCompositeMaterial(e) {
    return new ae({
      defines: {
        NUM_MIPS: e
      },
      uniforms: {
        blurTexture1: {
          value: null
        },
        blurTexture2: {
          value: null
        },
        blurTexture3: {
          value: null
        },
        blurTexture4: {
          value: null
        },
        blurTexture5: {
          value: null
        },
        bloomStrength: {
          value: 1
        },
        bloomFactors: {
          value: null
        },
        bloomTintColors: {
          value: null
        },
        bloomRadius: {
          value: 0
        }
      },
      vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
      fragmentShader: `varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`
    });
  }
}
Gs.BlurDirectionX = new re(1, 0);
Gs.BlurDirectionY = new re(0, 1);
const Br = {
  name: "OutputShader",
  uniforms: {
    tDiffuse: {
      value: null
    },
    toneMappingExposure: {
      value: 1
    }
  },
  vertexShader: `
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`
};
class Ir extends qt {
  constructor() {
    super();
    const e = Br;
    this.uniforms = pt.clone(e.uniforms), this.material = new jo({
      name: e.name,
      uniforms: this.uniforms,
      vertexShader: e.vertexShader,
      fragmentShader: e.fragmentShader
    }), this.fsQuad = new Us(this.material), this._outputColorSpace = null, this._toneMapping = null;
  }
  render(e, t, s) {
    this.uniforms.tDiffuse.value = s.texture, this.uniforms.toneMappingExposure.value = e.toneMappingExposure, (this._outputColorSpace !== e.outputColorSpace || this._toneMapping !== e.toneMapping) && (this._outputColorSpace = e.outputColorSpace, this._toneMapping = e.toneMapping, this.material.defines = {}, hi.getTransfer(this._outputColorSpace) === Bo && (this.material.defines.SRGB_TRANSFER = ""), this._toneMapping === Io ? this.material.defines.LINEAR_TONE_MAPPING = "" : this._toneMapping === Uo ? this.material.defines.REINHARD_TONE_MAPPING = "" : this._toneMapping === Go ? this.material.defines.CINEON_TONE_MAPPING = "" : this._toneMapping === Hn ? this.material.defines.ACES_FILMIC_TONE_MAPPING = "" : this._toneMapping === Ho ? this.material.defines.AGX_TONE_MAPPING = "" : this._toneMapping === qo && (this.material.defines.NEUTRAL_TONE_MAPPING = ""), this.material.needsUpdate = !0), this.renderToScreen === !0 ? (e.setRenderTarget(null), this.fsQuad.render(e)) : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil), this.fsQuad.render(e));
  }
  dispose() {
    this.material.dispose(), this.fsQuad.dispose();
  }
}
class Ur {
  constructor(e = {}) {
    this.state = {
      ...e
    }, this.listeners = new Map();
  }
  get(e) {
    return this.state[e];
  }
  set(e, t) {
    const s = this.state[e];
    s !== t && (this.state[e] = t, this.emit(e, t, s));
  }
  patch(e) {
    for (const t in e) this.set(t, e[t]);
  }
  on(e, t) {
    return this.listeners.has(e) || this.listeners.set(e, new Set()), this.listeners.get(e).add(t), () => this.listeners.get(e).delete(t);
  }
  emit(e, ...t) {
    const s = this.listeners.get(e);
    if (s) for (const i of [...s]) i(...t);
    const a = this.listeners.get("*");
    if (a) for (const i of [...a]) i(e, ...t);
  }
}
const z = new Ur({
  phase: "loading",
  time: .3,
  timeTarget: .42,
  experiences: {
    time: "day",
    weather: null,
    festival: null,
    realm: null
  },
  quality: "balanced",
  sound: !1,
  selected: null,
  panel: null
});
function Gr(l, e = !1) {
  const t = l[0].index !== null,
    s = new Set(Object.keys(l[0].attributes)),
    a = new Set(Object.keys(l[0].morphAttributes)),
    i = {},
    n = {},
    o = l[0].morphTargetsRelative,
    r = new J();
  let c = 0;
  for (let h = 0; h < l.length; ++h) {
    const d = l[h];
    let f = 0;
    if (t !== (d.index !== null)) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."), null;
    for (const u in d.attributes) {
      if (!s.has(u)) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + '. All geometries must have compatible attributes; make sure "' + u + '" attribute exists among all geometries, or in none of them.'), null;
      i[u] === void 0 && (i[u] = []), i[u].push(d.attributes[u]), f++;
    }
    if (f !== s.size) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + ". Make sure all geometries have the same number of attributes."), null;
    if (o !== d.morphTargetsRelative) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + ". .morphTargetsRelative must be consistent throughout all geometries."), null;
    for (const u in d.morphAttributes) {
      if (!a.has(u)) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + ".  .morphAttributes must be consistent throughout all geometries."), null;
      n[u] === void 0 && (n[u] = []), n[u].push(d.morphAttributes[u]);
    }
    if (e) {
      let u;
      if (t) u = d.index.count;else if (d.attributes.position !== void 0) u = d.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + h + ". The geometry must have either an index or a position attribute"), null;
      r.addGroup(c, u, h), c += u;
    }
  }
  if (t) {
    let h = 0;
    const d = [];
    for (let f = 0; f < l.length; ++f) {
      const u = l[f].index;
      for (let p = 0; p < u.count; ++p) d.push(u.getX(p) + h);
      h += l[f].attributes.position.count;
    }
    r.setIndex(d);
  }
  for (const h in i) {
    const d = Yi(i[h]);
    if (!d) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + h + " attribute."), null;
    r.setAttribute(h, d);
  }
  for (const h in n) {
    const d = n[h][0].length;
    if (d === 0) break;
    r.morphAttributes = r.morphAttributes || {}, r.morphAttributes[h] = [];
    for (let f = 0; f < d; ++f) {
      const u = [];
      for (let m = 0; m < n[h].length; ++m) u.push(n[h][m][f]);
      const p = Yi(u);
      if (!p) return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + h + " morphAttribute."), null;
      r.morphAttributes[h].push(p);
    }
  }
  return r;
}
function Yi(l) {
  let e,
    t,
    s,
    a = -1,
    i = 0;
  for (let c = 0; c < l.length; ++c) {
    const h = l[c];
    if (e === void 0 && (e = h.array.constructor), e !== h.array.constructor) return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."), null;
    if (t === void 0 && (t = h.itemSize), t !== h.itemSize) return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."), null;
    if (s === void 0 && (s = h.normalized), s !== h.normalized) return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."), null;
    if (a === -1 && (a = h.gpuType), a !== h.gpuType) return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."), null;
    i += h.count * t;
  }
  const n = new e(i),
    o = new H(n, t, s);
  let r = 0;
  for (let c = 0; c < l.length; ++c) {
    const h = l[c];
    if (h.isInterleavedBufferAttribute) {
      const d = r / t;
      for (let f = 0, u = h.count; f < u; f++) for (let p = 0; p < t; p++) {
        const m = h.getComponent(f, p);
        o.setComponent(f + d, p, m);
      }
    } else n.set(h.array, r);
    r += h.count * t;
  }
  return a !== void 0 && (o.gpuType = a), o;
}
function Zi(l, e) {
  if (e === Wo) return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."), l;
  if (e === di || e === qn) {
    let t = l.getIndex();
    if (t === null) {
      const n = [],
        o = l.getAttribute("position");
      if (o !== void 0) {
        for (let r = 0; r < o.count; r++) n.push(r);
        l.setIndex(n), t = l.getIndex();
      } else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."), l;
    }
    const s = t.count - 2,
      a = [];
    if (e === di) for (let n = 1; n <= s; n++) a.push(t.getX(0)), a.push(t.getX(n)), a.push(t.getX(n + 1));else for (let n = 0; n < s; n++) n % 2 === 0 ? (a.push(t.getX(n)), a.push(t.getX(n + 1)), a.push(t.getX(n + 2))) : (a.push(t.getX(n + 2)), a.push(t.getX(n + 1)), a.push(t.getX(n)));
    a.length / 3 !== s && console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");
    const i = l.clone();
    return i.setIndex(a), i.clearGroups(), i;
  } else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:", e), l;
}
class Hr extends Vo {
  constructor(e) {
    super(e), this.dracoLoader = null, this.ktx2Loader = null, this.meshoptDecoder = null, this.pluginCallbacks = [], this.register(function (t) {
      return new $r(t);
    }), this.register(function (t) {
      return new Xr(t);
    }), this.register(function (t) {
      return new il(t);
    }), this.register(function (t) {
      return new nl(t);
    }), this.register(function (t) {
      return new ol(t);
    }), this.register(function (t) {
      return new Yr(t);
    }), this.register(function (t) {
      return new Zr(t);
    }), this.register(function (t) {
      return new Jr(t);
    }), this.register(function (t) {
      return new el(t);
    }), this.register(function (t) {
      return new Kr(t);
    }), this.register(function (t) {
      return new tl(t);
    }), this.register(function (t) {
      return new Qr(t);
    }), this.register(function (t) {
      return new al(t);
    }), this.register(function (t) {
      return new sl(t);
    }), this.register(function (t) {
      return new Wr(t);
    }), this.register(function (t) {
      return new rl(t);
    }), this.register(function (t) {
      return new ll(t);
    });
  }
  load(e, t, s, a) {
    const i = this;
    let n;
    if (this.resourcePath !== "") n = this.resourcePath;else if (this.path !== "") {
      const c = ia.extractUrlBase(e);
      n = ia.resolveURL(c, this.path);
    } else n = ia.extractUrlBase(e);
    this.manager.itemStart(e);
    const o = function (c) {
        a ? a(c) : console.error(c), i.manager.itemError(e), i.manager.itemEnd(e);
      },
      r = new Wn(this.manager);
    r.setPath(this.path), r.setResponseType("arraybuffer"), r.setRequestHeader(this.requestHeader), r.setWithCredentials(this.withCredentials), r.load(e, function (c) {
      try {
        i.parse(c, n, function (h) {
          t(h), i.manager.itemEnd(e);
        }, o);
      } catch (h) {
        o(h);
      }
    }, s, o);
  }
  setDRACOLoader(e) {
    return this.dracoLoader = e, this;
  }
  setKTX2Loader(e) {
    return this.ktx2Loader = e, this;
  }
  setMeshoptDecoder(e) {
    return this.meshoptDecoder = e, this;
  }
  register(e) {
    return this.pluginCallbacks.indexOf(e) === -1 && this.pluginCallbacks.push(e), this;
  }
  unregister(e) {
    return this.pluginCallbacks.indexOf(e) !== -1 && this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e), 1), this;
  }
  parse(e, t, s, a) {
    let i;
    const n = {},
      o = {},
      r = new TextDecoder();
    if (typeof e == "string") i = JSON.parse(e);else if (e instanceof ArrayBuffer) {
      if (r.decode(new Uint8Array(e, 0, 4)) === ro) {
        try {
          n[se.KHR_BINARY_GLTF] = new cl(e);
        } catch (d) {
          a && a(d);
          return;
        }
        i = JSON.parse(n[se.KHR_BINARY_GLTF].content);
      } else i = JSON.parse(r.decode(e));
    } else i = e;
    if (i.asset === void 0 || i.asset.version[0] < 2) {
      a && a(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));
      return;
    }
    const c = new Ml(i, {
      path: t || this.resourcePath || "",
      crossOrigin: this.crossOrigin,
      requestHeader: this.requestHeader,
      manager: this.manager,
      ktx2Loader: this.ktx2Loader,
      meshoptDecoder: this.meshoptDecoder
    });
    c.fileLoader.setRequestHeader(this.requestHeader);
    for (let h = 0; h < this.pluginCallbacks.length; h++) {
      const d = this.pluginCallbacks[h](c);
      d.name || console.error("THREE.GLTFLoader: Invalid plugin found: missing name"), o[d.name] = d, n[d.name] = !0;
    }
    if (i.extensionsUsed) for (let h = 0; h < i.extensionsUsed.length; ++h) {
      const d = i.extensionsUsed[h],
        f = i.extensionsRequired || [];
      switch (d) {
        case se.KHR_MATERIALS_UNLIT:
          n[d] = new Vr();
          break;
        case se.KHR_DRACO_MESH_COMPRESSION:
          n[d] = new hl(i, this.dracoLoader);
          break;
        case se.KHR_TEXTURE_TRANSFORM:
          n[d] = new dl();
          break;
        case se.KHR_MESH_QUANTIZATION:
          n[d] = new ul();
          break;
        default:
          f.indexOf(d) >= 0 && o[d] === void 0 && console.warn('THREE.GLTFLoader: Unknown extension "' + d + '".');
      }
    }
    c.setExtensions(n), c.setPlugins(o), c.parse(s, a);
  }
  parseAsync(e, t) {
    const s = this;
    return new Promise(function (a, i) {
      s.parse(e, t, a, i);
    });
  }
}
function qr() {
  let l = {};
  return {
    get: function (e) {
      return l[e];
    },
    add: function (e, t) {
      l[e] = t;
    },
    remove: function (e) {
      delete l[e];
    },
    removeAll: function () {
      l = {};
    }
  };
}
const se = {
  KHR_BINARY_GLTF: "KHR_binary_glTF",
  KHR_DRACO_MESH_COMPRESSION: "KHR_draco_mesh_compression",
  KHR_LIGHTS_PUNCTUAL: "KHR_lights_punctual",
  KHR_MATERIALS_CLEARCOAT: "KHR_materials_clearcoat",
  KHR_MATERIALS_DISPERSION: "KHR_materials_dispersion",
  KHR_MATERIALS_IOR: "KHR_materials_ior",
  KHR_MATERIALS_SHEEN: "KHR_materials_sheen",
  KHR_MATERIALS_SPECULAR: "KHR_materials_specular",
  KHR_MATERIALS_TRANSMISSION: "KHR_materials_transmission",
  KHR_MATERIALS_IRIDESCENCE: "KHR_materials_iridescence",
  KHR_MATERIALS_ANISOTROPY: "KHR_materials_anisotropy",
  KHR_MATERIALS_UNLIT: "KHR_materials_unlit",
  KHR_MATERIALS_VOLUME: "KHR_materials_volume",
  KHR_TEXTURE_BASISU: "KHR_texture_basisu",
  KHR_TEXTURE_TRANSFORM: "KHR_texture_transform",
  KHR_MESH_QUANTIZATION: "KHR_mesh_quantization",
  KHR_MATERIALS_EMISSIVE_STRENGTH: "KHR_materials_emissive_strength",
  EXT_MATERIALS_BUMP: "EXT_materials_bump",
  EXT_TEXTURE_WEBP: "EXT_texture_webp",
  EXT_TEXTURE_AVIF: "EXT_texture_avif",
  EXT_MESHOPT_COMPRESSION: "EXT_meshopt_compression",
  EXT_MESH_GPU_INSTANCING: "EXT_mesh_gpu_instancing"
};
class Wr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_LIGHTS_PUNCTUAL, this.cache = {
      refs: {},
      uses: {}
    };
  }
  _markDefs() {
    const e = this.parser,
      t = this.parser.json.nodes || [];
    for (let s = 0, a = t.length; s < a; s++) {
      const i = t[s];
      i.extensions && i.extensions[this.name] && i.extensions[this.name].light !== void 0 && e._addNodeRef(this.cache, i.extensions[this.name].light);
    }
  }
  _loadLight(e) {
    const t = this.parser,
      s = "light:" + e;
    let a = t.cache.get(s);
    if (a) return a;
    const i = t.json,
      r = ((i.extensions && i.extensions[this.name] || {}).lights || [])[e];
    let c;
    const h = new Color(16777215);
    r.color !== void 0 && h.setRGB(r.color[0], r.color[1], r.color[2], Ht);
    const d = r.range !== void 0 ? r.range : 0;
    switch (r.type) {
      case "directional":
        c = new ui(h), c.target.position.set(0, 0, -1), c.add(c.target);
        break;
      case "point":
        c = new $o(h), c.distance = d;
        break;
      case "spot":
        c = new Ko(h), c.distance = d, r.spot = r.spot || {}, r.spot.innerConeAngle = r.spot.innerConeAngle !== void 0 ? r.spot.innerConeAngle : 0, r.spot.outerConeAngle = r.spot.outerConeAngle !== void 0 ? r.spot.outerConeAngle : Math.PI / 4, c.angle = r.spot.outerConeAngle, c.penumbra = 1 - r.spot.innerConeAngle / r.spot.outerConeAngle, c.target.position.set(0, 0, -1), c.add(c.target);
        break;
      default:
        throw new Error("THREE.GLTFLoader: Unexpected light type: " + r.type);
    }
    return c.position.set(0, 0, 0), c.decay = 2, Ut(c, r), r.intensity !== void 0 && (c.intensity = r.intensity), c.name = t.createUniqueName(r.name || "light_" + e), a = Promise.resolve(c), t.cache.add(s, a), a;
  }
  getDependency(e, t) {
    if (e === "light") return this._loadLight(t);
  }
  createNodeAttachment(e) {
    const t = this,
      s = this.parser,
      i = s.json.nodes[e],
      o = (i.extensions && i.extensions[this.name] || {}).light;
    return o === void 0 ? null : this._loadLight(o).then(function (r) {
      return s._getNodeRef(t.cache, o, r);
    });
  }
}
class Vr {
  constructor() {
    this.name = se.KHR_MATERIALS_UNLIT;
  }
  getMaterialType() {
    return us;
  }
  extendParams(e, t, s) {
    const a = [];
    e.color = new Color(1, 1, 1), e.opacity = 1;
    const i = t.pbrMetallicRoughness;
    if (i) {
      if (Array.isArray(i.baseColorFactor)) {
        const n = i.baseColorFactor;
        e.color.setRGB(n[0], n[1], n[2], Ht), e.opacity = n[3];
      }
      i.baseColorTexture !== void 0 && a.push(s.assignTexture(e, "map", i.baseColorTexture, Zt));
    }
    return Promise.all(a);
  }
}
class Kr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_EMISSIVE_STRENGTH;
  }
  extendMaterialParams(e, t) {
    const a = this.parser.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = a.extensions[this.name].emissiveStrength;
    return i !== void 0 && (t.emissiveIntensity = i), Promise.resolve();
  }
}
class $r {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_CLEARCOAT;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    if (n.clearcoatFactor !== void 0 && (t.clearcoat = n.clearcoatFactor), n.clearcoatTexture !== void 0 && i.push(s.assignTexture(t, "clearcoatMap", n.clearcoatTexture)), n.clearcoatRoughnessFactor !== void 0 && (t.clearcoatRoughness = n.clearcoatRoughnessFactor), n.clearcoatRoughnessTexture !== void 0 && i.push(s.assignTexture(t, "clearcoatRoughnessMap", n.clearcoatRoughnessTexture)), n.clearcoatNormalTexture !== void 0 && (i.push(s.assignTexture(t, "clearcoatNormalMap", n.clearcoatNormalTexture)), n.clearcoatNormalTexture.scale !== void 0)) {
      const o = n.clearcoatNormalTexture.scale;
      t.clearcoatNormalScale = new re(o, o);
    }
    return Promise.all(i);
  }
}
class Xr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_DISPERSION;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const a = this.parser.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = a.extensions[this.name];
    return t.dispersion = i.dispersion !== void 0 ? i.dispersion : 0, Promise.resolve();
  }
}
class Qr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_IRIDESCENCE;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    return n.iridescenceFactor !== void 0 && (t.iridescence = n.iridescenceFactor), n.iridescenceTexture !== void 0 && i.push(s.assignTexture(t, "iridescenceMap", n.iridescenceTexture)), n.iridescenceIor !== void 0 && (t.iridescenceIOR = n.iridescenceIor), t.iridescenceThicknessRange === void 0 && (t.iridescenceThicknessRange = [100, 400]), n.iridescenceThicknessMinimum !== void 0 && (t.iridescenceThicknessRange[0] = n.iridescenceThicknessMinimum), n.iridescenceThicknessMaximum !== void 0 && (t.iridescenceThicknessRange[1] = n.iridescenceThicknessMaximum), n.iridescenceThicknessTexture !== void 0 && i.push(s.assignTexture(t, "iridescenceThicknessMap", n.iridescenceThicknessTexture)), Promise.all(i);
  }
}
class Yr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_SHEEN;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [];
    t.sheenColor = new Color(0, 0, 0), t.sheenRoughness = 0, t.sheen = 1;
    const n = a.extensions[this.name];
    if (n.sheenColorFactor !== void 0) {
      const o = n.sheenColorFactor;
      t.sheenColor.setRGB(o[0], o[1], o[2], Ht);
    }
    return n.sheenRoughnessFactor !== void 0 && (t.sheenRoughness = n.sheenRoughnessFactor), n.sheenColorTexture !== void 0 && i.push(s.assignTexture(t, "sheenColorMap", n.sheenColorTexture, Zt)), n.sheenRoughnessTexture !== void 0 && i.push(s.assignTexture(t, "sheenRoughnessMap", n.sheenRoughnessTexture)), Promise.all(i);
  }
}
class Zr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_TRANSMISSION;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    return n.transmissionFactor !== void 0 && (t.transmission = n.transmissionFactor), n.transmissionTexture !== void 0 && i.push(s.assignTexture(t, "transmissionMap", n.transmissionTexture)), Promise.all(i);
  }
}
class Jr {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_VOLUME;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    t.thickness = n.thicknessFactor !== void 0 ? n.thicknessFactor : 0, n.thicknessTexture !== void 0 && i.push(s.assignTexture(t, "thicknessMap", n.thicknessTexture)), t.attenuationDistance = n.attenuationDistance || 1 / 0;
    const o = n.attenuationColor || [1, 1, 1];
    return t.attenuationColor = new Color().setRGB(o[0], o[1], o[2], Ht), Promise.all(i);
  }
}
class el {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_IOR;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const a = this.parser.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = a.extensions[this.name];
    return t.ior = i.ior !== void 0 ? i.ior : 1.5, Promise.resolve();
  }
}
class tl {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_SPECULAR;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    t.specularIntensity = n.specularFactor !== void 0 ? n.specularFactor : 1, n.specularTexture !== void 0 && i.push(s.assignTexture(t, "specularIntensityMap", n.specularTexture));
    const o = n.specularColorFactor || [1, 1, 1];
    return t.specularColor = new Color().setRGB(o[0], o[1], o[2], Ht), n.specularColorTexture !== void 0 && i.push(s.assignTexture(t, "specularColorMap", n.specularColorTexture, Zt)), Promise.all(i);
  }
}
class sl {
  constructor(e) {
    this.parser = e, this.name = se.EXT_MATERIALS_BUMP;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    return t.bumpScale = n.bumpFactor !== void 0 ? n.bumpFactor : 1, n.bumpTexture !== void 0 && i.push(s.assignTexture(t, "bumpMap", n.bumpTexture)), Promise.all(i);
  }
}
class al {
  constructor(e) {
    this.parser = e, this.name = se.KHR_MATERIALS_ANISOTROPY;
  }
  getMaterialType(e) {
    const s = this.parser.json.materials[e];
    return !s.extensions || !s.extensions[this.name] ? null : Rt;
  }
  extendMaterialParams(e, t) {
    const s = this.parser,
      a = s.json.materials[e];
    if (!a.extensions || !a.extensions[this.name]) return Promise.resolve();
    const i = [],
      n = a.extensions[this.name];
    return n.anisotropyStrength !== void 0 && (t.anisotropy = n.anisotropyStrength), n.anisotropyRotation !== void 0 && (t.anisotropyRotation = n.anisotropyRotation), n.anisotropyTexture !== void 0 && i.push(s.assignTexture(t, "anisotropyMap", n.anisotropyTexture)), Promise.all(i);
  }
}
class il {
  constructor(e) {
    this.parser = e, this.name = se.KHR_TEXTURE_BASISU;
  }
  loadTexture(e) {
    const t = this.parser,
      s = t.json,
      a = s.textures[e];
    if (!a.extensions || !a.extensions[this.name]) return null;
    const i = a.extensions[this.name],
      n = t.options.ktx2Loader;
    if (!n) {
      if (s.extensionsRequired && s.extensionsRequired.indexOf(this.name) >= 0) throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");
      return null;
    }
    return t.loadTextureImage(e, i.source, n);
  }
}
class nl {
  constructor(e) {
    this.parser = e, this.name = se.EXT_TEXTURE_WEBP, this.isSupported = null;
  }
  loadTexture(e) {
    const t = this.name,
      s = this.parser,
      a = s.json,
      i = a.textures[e];
    if (!i.extensions || !i.extensions[t]) return null;
    const n = i.extensions[t],
      o = a.images[n.source];
    let r = s.textureLoader;
    if (o.uri) {
      const c = s.options.manager.getHandler(o.uri);
      c !== null && (r = c);
    }
    return this.detectSupport().then(function (c) {
      if (c) return s.loadTextureImage(e, n.source, r);
      if (a.extensionsRequired && a.extensionsRequired.indexOf(t) >= 0) throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");
      return s.loadTexture(e);
    });
  }
  detectSupport() {
    return this.isSupported || (this.isSupported = new Promise(function (e) {
      const t = new Image();
      t.src = "data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", t.onload = t.onerror = function () {
        e(t.height === 1);
      };
    })), this.isSupported;
  }
}
class ol {
  constructor(e) {
    this.parser = e, this.name = se.EXT_TEXTURE_AVIF, this.isSupported = null;
  }
  loadTexture(e) {
    const t = this.name,
      s = this.parser,
      a = s.json,
      i = a.textures[e];
    if (!i.extensions || !i.extensions[t]) return null;
    const n = i.extensions[t],
      o = a.images[n.source];
    let r = s.textureLoader;
    if (o.uri) {
      const c = s.options.manager.getHandler(o.uri);
      c !== null && (r = c);
    }
    return this.detectSupport().then(function (c) {
      if (c) return s.loadTextureImage(e, n.source, r);
      if (a.extensionsRequired && a.extensionsRequired.indexOf(t) >= 0) throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");
      return s.loadTexture(e);
    });
  }
  detectSupport() {
    return this.isSupported || (this.isSupported = new Promise(function (e) {
      const t = new Image();
      t.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=", t.onload = t.onerror = function () {
        e(t.height === 1);
      };
    })), this.isSupported;
  }
}
class rl {
  constructor(e) {
    this.name = se.EXT_MESHOPT_COMPRESSION, this.parser = e;
  }
  loadBufferView(e) {
    const t = this.parser.json,
      s = t.bufferViews[e];
    if (s.extensions && s.extensions[this.name]) {
      const a = s.extensions[this.name],
        i = this.parser.getDependency("buffer", a.buffer),
        n = this.parser.options.meshoptDecoder;
      if (!n || !n.supported) {
        if (t.extensionsRequired && t.extensionsRequired.indexOf(this.name) >= 0) throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");
        return null;
      }
      return i.then(function (o) {
        const r = a.byteOffset || 0,
          c = a.byteLength || 0,
          h = a.count,
          d = a.byteStride,
          f = new Uint8Array(o, r, c);
        return n.decodeGltfBufferAsync ? n.decodeGltfBufferAsync(h, d, f, a.mode, a.filter).then(function (u) {
          return u.buffer;
        }) : n.ready.then(function () {
          const u = new ArrayBuffer(h * d);
          return n.decodeGltfBuffer(new Uint8Array(u), h, d, f, a.mode, a.filter), u;
        });
      });
    } else return null;
  }
}
class ll {
  constructor(e) {
    this.name = se.EXT_MESH_GPU_INSTANCING, this.parser = e;
  }
  createNodeMesh(e) {
    const t = this.parser.json,
      s = t.nodes[e];
    if (!s.extensions || !s.extensions[this.name] || s.mesh === void 0) return null;
    const a = t.meshes[s.mesh];
    for (const c of a.primitives) if (c.mode !== ut.TRIANGLES && c.mode !== ut.TRIANGLE_STRIP && c.mode !== ut.TRIANGLE_FAN && c.mode !== void 0) return null;
    const n = s.extensions[this.name].attributes,
      o = [],
      r = {};
    for (const c in n) o.push(this.parser.getDependency("accessor", n[c]).then(h => (r[c] = h, r[c])));
    return o.length < 1 ? null : (o.push(this.parser.createNodeMesh(e)), Promise.all(o).then(c => {
      const h = c.pop(),
        d = h.isGroup ? h.children : [h],
        f = c[0].count,
        u = [];
      for (const p of d) {
        const m = new Matrix4(),
          g = new Vector3(),
          b = new Quaternion(),
          v = new Vector3(1, 1, 1),
          x = new ne(p.geometry, p.material, f);
        for (let w = 0; w < f; w++) r.TRANSLATION && g.fromBufferAttribute(r.TRANSLATION, w), r.ROTATION && b.fromBufferAttribute(r.ROTATION, w), r.SCALE && v.fromBufferAttribute(r.SCALE, w), x.setMatrixAt(w, m.compose(g, b, v));
        for (const w in r) if (w === "_COLOR_0") {
          const S = r[w];
          x.instanceColor = new Ke(S.array, S.itemSize, S.normalized);
        } else w !== "TRANSLATION" && w !== "ROTATION" && w !== "SCALE" && p.geometry.setAttribute(w, r[w]);
        Ha.prototype.copy.call(x, p), this.parser.assignFinalMaterial(x), u.push(x);
      }
      return h.isGroup ? (h.clear(), h.add(...u), h) : u[0];
    }));
  }
}
const ro = "glTF",
  Zs = 12,
  Ji = {
    JSON: 1313821514,
    BIN: 5130562
  };
class cl {
  constructor(e) {
    this.name = se.KHR_BINARY_GLTF, this.content = null, this.body = null;
    const t = new DataView(e, 0, Zs),
      s = new TextDecoder();
    if (this.header = {
      magic: s.decode(new Uint8Array(e.slice(0, 4))),
      version: t.getUint32(4, !0),
      length: t.getUint32(8, !0)
    }, this.header.magic !== ro) throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");
    if (this.header.version < 2) throw new Error("THREE.GLTFLoader: Legacy binary file detected.");
    const a = this.header.length - Zs,
      i = new DataView(e, Zs);
    let n = 0;
    for (; n < a;) {
      const o = i.getUint32(n, !0);
      n += 4;
      const r = i.getUint32(n, !0);
      if (n += 4, r === Ji.JSON) {
        const c = new Uint8Array(e, Zs + n, o);
        this.content = s.decode(c);
      } else if (r === Ji.BIN) {
        const c = Zs + n;
        this.body = e.slice(c, c + o);
      }
      n += o;
    }
    if (this.content === null) throw new Error("THREE.GLTFLoader: JSON content not found.");
  }
}
class hl {
  constructor(e, t) {
    if (!t) throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");
    this.name = se.KHR_DRACO_MESH_COMPRESSION, this.json = e, this.dracoLoader = t, this.dracoLoader.preload();
  }
  decodePrimitive(e, t) {
    const s = this.json,
      a = this.dracoLoader,
      i = e.extensions[this.name].bufferView,
      n = e.extensions[this.name].attributes,
      o = {},
      r = {},
      c = {};
    for (const h in n) {
      const d = fi[h] || h.toLowerCase();
      o[d] = n[h];
    }
    for (const h in e.attributes) {
      const d = fi[h] || h.toLowerCase();
      if (n[h] !== void 0) {
        const f = s.accessors[e.attributes[h]],
          u = Os[f.componentType];
        c[d] = u.name, r[d] = f.normalized === !0;
      }
    }
    return t.getDependency("bufferView", i).then(function (h) {
      return new Promise(function (d, f) {
        a.decodeDracoFile(h, function (u) {
          for (const p in u.attributes) {
            const m = u.attributes[p],
              g = r[p];
            g !== void 0 && (m.normalized = g);
          }
          d(u);
        }, o, c, Ht, f);
      });
    });
  }
}
class dl {
  constructor() {
    this.name = se.KHR_TEXTURE_TRANSFORM;
  }
  extendTexture(e, t) {
    return (t.texCoord === void 0 || t.texCoord === e.channel) && t.offset === void 0 && t.rotation === void 0 && t.scale === void 0 || (e = e.clone(), t.texCoord !== void 0 && (e.channel = t.texCoord), t.offset !== void 0 && e.offset.fromArray(t.offset), t.rotation !== void 0 && (e.rotation = t.rotation), t.scale !== void 0 && e.repeat.fromArray(t.scale), e.needsUpdate = !0), e;
  }
}
class ul {
  constructor() {
    this.name = se.KHR_MESH_QUANTIZATION;
  }
}
class lo extends hr {
  constructor(e, t, s, a) {
    super(e, t, s, a);
  }
  copySampleValue_(e) {
    const t = this.resultBuffer,
      s = this.sampleValues,
      a = this.valueSize,
      i = e * a * 3 + a;
    for (let n = 0; n !== a; n++) t[n] = s[i + n];
    return t;
  }
  interpolate_(e, t, s, a) {
    const i = this.resultBuffer,
      n = this.sampleValues,
      o = this.valueSize,
      r = o * 2,
      c = o * 3,
      h = a - t,
      d = (s - t) / h,
      f = d * d,
      u = f * d,
      p = e * c,
      m = p - c,
      g = -2 * u + 3 * f,
      b = u - f,
      v = 1 - g,
      x = b - f + d;
    for (let w = 0; w !== o; w++) {
      const S = n[m + w + o],
        A = n[m + w + r] * h,
        C = n[p + w + o],
        D = n[p + w] * h;
      i[w] = v * S + x * A + g * C + b * D;
    }
    return i;
  }
}
const fl = new Quaternion();
class pl extends lo {
  interpolate_(e, t, s, a) {
    const i = super.interpolate_(e, t, s, a);
    return fl.fromArray(i).normalize().toArray(i), i;
  }
}
const ut = {
    POINTS: 0,
    LINES: 1,
    LINE_LOOP: 2,
    LINE_STRIP: 3,
    TRIANGLES: 4,
    TRIANGLE_STRIP: 5,
    TRIANGLE_FAN: 6
  },
  Os = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array
  },
  en = {
    9728: Fa,
    9729: La,
    9984: Jo,
    9985: Zo,
    9986: Yo,
    9987: Ti
  },
  tn = {
    33071: Kn,
    33648: er,
    10497: vs
  },
  Za = {
    SCALAR: 1,
    VEC2: 2,
    VEC3: 3,
    VEC4: 4,
    MAT2: 4,
    MAT3: 9,
    MAT4: 16
  },
  fi = {
    POSITION: "position",
    NORMAL: "normal",
    TANGENT: "tangent",
    TEXCOORD_0: "uv",
    TEXCOORD_1: "uv1",
    TEXCOORD_2: "uv2",
    TEXCOORD_3: "uv3",
    COLOR_0: "color",
    WEIGHTS_0: "skinWeight",
    JOINTS_0: "skinIndex"
  },
  Kt = {
    scale: "scale",
    translation: "position",
    rotation: "quaternion",
    weights: "morphTargetInfluences"
  },
  ml = {
    CUBICSPLINE: void 0,
    LINEAR: Qn,
    STEP: lr
  },
  Ja = {
    OPAQUE: "OPAQUE",
    MASK: "MASK",
    BLEND: "BLEND"
  };
function bl(l) {
  return l.DefaultMaterial === void 0 && (l.DefaultMaterial = new I({
    color: 16777215,
    emissive: 0,
    metalness: 1,
    roughness: 1,
    transparent: !1,
    depthTest: !0,
    side: Yn
  })), l.DefaultMaterial;
}
function is(l, e, t) {
  for (const s in t.extensions) l[s] === void 0 && (e.userData.gltfExtensions = e.userData.gltfExtensions || {}, e.userData.gltfExtensions[s] = t.extensions[s]);
}
function Ut(l, e) {
  e.extras !== void 0 && (typeof e.extras == "object" ? Object.assign(l.userData, e.extras) : console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, " + e.extras));
}
function gl(l, e, t) {
  let s = !1,
    a = !1,
    i = !1;
  for (let c = 0, h = e.length; c < h; c++) {
    const d = e[c];
    if (d.POSITION !== void 0 && (s = !0), d.NORMAL !== void 0 && (a = !0), d.COLOR_0 !== void 0 && (i = !0), s && a && i) break;
  }
  if (!s && !a && !i) return Promise.resolve(l);
  const n = [],
    o = [],
    r = [];
  for (let c = 0, h = e.length; c < h; c++) {
    const d = e[c];
    if (s) {
      const f = d.POSITION !== void 0 ? t.getDependency("accessor", d.POSITION) : l.attributes.position;
      n.push(f);
    }
    if (a) {
      const f = d.NORMAL !== void 0 ? t.getDependency("accessor", d.NORMAL) : l.attributes.normal;
      o.push(f);
    }
    if (i) {
      const f = d.COLOR_0 !== void 0 ? t.getDependency("accessor", d.COLOR_0) : l.attributes.color;
      r.push(f);
    }
  }
  return Promise.all([Promise.all(n), Promise.all(o), Promise.all(r)]).then(function (c) {
    const h = c[0],
      d = c[1],
      f = c[2];
    return s && (l.morphAttributes.position = h), a && (l.morphAttributes.normal = d), i && (l.morphAttributes.color = f), l.morphTargetsRelative = !0, l;
  });
}
function vl(l, e) {
  if (l.updateMorphTargets(), e.weights !== void 0) for (let t = 0, s = e.weights.length; t < s; t++) l.morphTargetInfluences[t] = e.weights[t];
  if (e.extras && Array.isArray(e.extras.targetNames)) {
    const t = e.extras.targetNames;
    if (l.morphTargetInfluences.length === t.length) {
      l.morphTargetDictionary = {};
      for (let s = 0, a = t.length; s < a; s++) l.morphTargetDictionary[t[s]] = s;
    } else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.");
  }
}
function wl(l) {
  let e;
  const t = l.extensions && l.extensions[se.KHR_DRACO_MESH_COMPRESSION];
  if (t ? e = "draco:" + t.bufferView + ":" + t.indices + ":" + ei(t.attributes) : e = l.indices + ":" + ei(l.attributes) + ":" + l.mode, l.targets !== void 0) for (let s = 0, a = l.targets.length; s < a; s++) e += ":" + ei(l.targets[s]);
  return e;
}
function ei(l) {
  let e = "";
  const t = Object.keys(l).sort();
  for (let s = 0, a = t.length; s < a; s++) e += t[s] + ":" + l[t[s]] + ";";
  return e;
}
function pi(l) {
  switch (l) {
    case Int8Array:
      return 1 / 127;
    case Uint8Array:
      return 1 / 255;
    case Int16Array:
      return 1 / 32767;
    case Uint16Array:
      return 1 / 65535;
    default:
      throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.");
  }
}
function xl(l) {
  return l.search(/\.jpe?g($|\?)/i) > 0 || l.search(/^data\:image\/jpeg/) === 0 ? "image/jpeg" : l.search(/\.webp($|\?)/i) > 0 || l.search(/^data\:image\/webp/) === 0 ? "image/webp" : l.search(/\.ktx2($|\?)/i) > 0 || l.search(/^data\:image\/ktx2/) === 0 ? "image/ktx2" : "image/png";
}
const yl = new Matrix4();
class Ml {
  constructor(e = {}, t = {}) {
    this.json = e, this.extensions = {}, this.plugins = {}, this.options = t, this.cache = new qr(), this.associations = new Map(), this.primitiveCache = {}, this.nodeCache = {}, this.meshCache = {
      refs: {},
      uses: {}
    }, this.cameraCache = {
      refs: {},
      uses: {}
    }, this.lightCache = {
      refs: {},
      uses: {}
    }, this.sourceCache = {}, this.textureCache = {}, this.nodeNamesUsed = {};
    let s = !1,
      a = -1,
      i = !1,
      n = -1;
    if (typeof navigator < "u") {
      const o = navigator.userAgent;
      s = /^((?!chrome|android).)*safari/i.test(o) === !0;
      const r = o.match(/Version\/(\d+)/);
      a = s && r ? parseInt(r[1], 10) : -1, i = o.indexOf("Firefox") > -1, n = i ? o.match(/Firefox\/([0-9]+)\./)[1] : -1;
    }
    typeof createImageBitmap > "u" || s && a < 17 || i && n < 98 ? this.textureLoader = new Vn(this.options.manager) : this.textureLoader = new Xo(this.options.manager), this.textureLoader.setCrossOrigin(this.options.crossOrigin), this.textureLoader.setRequestHeader(this.options.requestHeader), this.fileLoader = new Wn(this.options.manager), this.fileLoader.setResponseType("arraybuffer"), this.options.crossOrigin === "use-credentials" && this.fileLoader.setWithCredentials(!0);
  }
  setExtensions(e) {
    this.extensions = e;
  }
  setPlugins(e) {
    this.plugins = e;
  }
  parse(e, t) {
    const s = this,
      a = this.json,
      i = this.extensions;
    this.cache.removeAll(), this.nodeCache = {}, this._invokeAll(function (n) {
      return n._markDefs && n._markDefs();
    }), Promise.all(this._invokeAll(function (n) {
      return n.beforeRoot && n.beforeRoot();
    })).then(function () {
      return Promise.all([s.getDependencies("scene"), s.getDependencies("animation"), s.getDependencies("camera")]);
    }).then(function (n) {
      const o = {
        scene: n[0][a.scene || 0],
        scenes: n[0],
        animations: n[1],
        cameras: n[2],
        asset: a.asset,
        parser: s,
        userData: {}
      };
      return is(i, o, a), Ut(o, a), Promise.all(s._invokeAll(function (r) {
        return r.afterRoot && r.afterRoot(o);
      })).then(function () {
        for (const r of o.scenes) r.updateMatrixWorld();
        e(o);
      });
    }).catch(t);
  }
  _markDefs() {
    const e = this.json.nodes || [],
      t = this.json.skins || [],
      s = this.json.meshes || [];
    for (let a = 0, i = t.length; a < i; a++) {
      const n = t[a].joints;
      for (let o = 0, r = n.length; o < r; o++) e[n[o]].isBone = !0;
    }
    for (let a = 0, i = e.length; a < i; a++) {
      const n = e[a];
      n.mesh !== void 0 && (this._addNodeRef(this.meshCache, n.mesh), n.skin !== void 0 && (s[n.mesh].isSkinnedMesh = !0)), n.camera !== void 0 && this._addNodeRef(this.cameraCache, n.camera);
    }
  }
  _addNodeRef(e, t) {
    t !== void 0 && (e.refs[t] === void 0 && (e.refs[t] = e.uses[t] = 0), e.refs[t]++);
  }
  _getNodeRef(e, t, s) {
    if (e.refs[t] <= 1) return s;
    const a = s.clone(),
      i = (n, o) => {
        const r = this.associations.get(n);
        r != null && this.associations.set(o, r);
        for (const [c, h] of n.children.entries()) i(h, o.children[c]);
      };
    return i(s, a), a.name += "_instance_" + e.uses[t]++, a;
  }
  _invokeOne(e) {
    const t = Object.values(this.plugins);
    t.push(this);
    for (let s = 0; s < t.length; s++) {
      const a = e(t[s]);
      if (a) return a;
    }
    return null;
  }
  _invokeAll(e) {
    const t = Object.values(this.plugins);
    t.unshift(this);
    const s = [];
    for (let a = 0; a < t.length; a++) {
      const i = e(t[a]);
      i && s.push(i);
    }
    return s;
  }
  getDependency(e, t) {
    const s = e + ":" + t;
    let a = this.cache.get(s);
    if (!a) {
      switch (e) {
        case "scene":
          a = this.loadScene(t);
          break;
        case "node":
          a = this._invokeOne(function (i) {
            return i.loadNode && i.loadNode(t);
          });
          break;
        case "mesh":
          a = this._invokeOne(function (i) {
            return i.loadMesh && i.loadMesh(t);
          });
          break;
        case "accessor":
          a = this.loadAccessor(t);
          break;
        case "bufferView":
          a = this._invokeOne(function (i) {
            return i.loadBufferView && i.loadBufferView(t);
          });
          break;
        case "buffer":
          a = this.loadBuffer(t);
          break;
        case "material":
          a = this._invokeOne(function (i) {
            return i.loadMaterial && i.loadMaterial(t);
          });
          break;
        case "texture":
          a = this._invokeOne(function (i) {
            return i.loadTexture && i.loadTexture(t);
          });
          break;
        case "skin":
          a = this.loadSkin(t);
          break;
        case "animation":
          a = this._invokeOne(function (i) {
            return i.loadAnimation && i.loadAnimation(t);
          });
          break;
        case "camera":
          a = this.loadCamera(t);
          break;
        default:
          if (a = this._invokeOne(function (i) {
            return i != this && i.getDependency && i.getDependency(e, t);
          }), !a) throw new Error("Unknown type: " + e);
          break;
      }
      this.cache.add(s, a);
    }
    return a;
  }
  getDependencies(e) {
    let t = this.cache.get(e);
    if (!t) {
      const s = this,
        a = this.json[e + (e === "mesh" ? "es" : "s")] || [];
      t = Promise.all(a.map(function (i, n) {
        return s.getDependency(e, n);
      })), this.cache.add(e, t);
    }
    return t;
  }
  loadBuffer(e) {
    const t = this.json.buffers[e],
      s = this.fileLoader;
    if (t.type && t.type !== "arraybuffer") throw new Error("THREE.GLTFLoader: " + t.type + " buffer type is not supported.");
    if (t.uri === void 0 && e === 0) return Promise.resolve(this.extensions[se.KHR_BINARY_GLTF].body);
    const a = this.options;
    return new Promise(function (i, n) {
      s.load(ia.resolveURL(t.uri, a.path), i, void 0, function () {
        n(new Error('THREE.GLTFLoader: Failed to load buffer "' + t.uri + '".'));
      });
    });
  }
  loadBufferView(e) {
    const t = this.json.bufferViews[e];
    return this.getDependency("buffer", t.buffer).then(function (s) {
      const a = t.byteLength || 0,
        i = t.byteOffset || 0;
      return s.slice(i, i + a);
    });
  }
  loadAccessor(e) {
    const t = this,
      s = this.json,
      a = this.json.accessors[e];
    if (a.bufferView === void 0 && a.sparse === void 0) {
      const n = Za[a.type],
        o = Os[a.componentType],
        r = a.normalized === !0,
        c = new o(a.count * n);
      return Promise.resolve(new H(c, n, r));
    }
    const i = [];
    return a.bufferView !== void 0 ? i.push(this.getDependency("bufferView", a.bufferView)) : i.push(null), a.sparse !== void 0 && (i.push(this.getDependency("bufferView", a.sparse.indices.bufferView)), i.push(this.getDependency("bufferView", a.sparse.values.bufferView))), Promise.all(i).then(function (n) {
      const o = n[0],
        r = Za[a.type],
        c = Os[a.componentType],
        h = c.BYTES_PER_ELEMENT,
        d = h * r,
        f = a.byteOffset || 0,
        u = a.bufferView !== void 0 ? s.bufferViews[a.bufferView].byteStride : void 0,
        p = a.normalized === !0;
      let m, g;
      if (u && u !== d) {
        const b = Math.floor(f / u),
          v = "InterleavedBuffer:" + a.bufferView + ":" + a.componentType + ":" + b + ":" + a.count;
        let x = t.cache.get(v);
        x || (m = new c(o, b * u, a.count * u / h), x = new Qo(m, u / h), t.cache.add(v, x)), g = new cr(x, r, f % u / h, p);
      } else o === null ? m = new c(a.count * r) : m = new c(o, f, a.count * r), g = new H(m, r, p);
      if (a.sparse !== void 0) {
        const b = Za.SCALAR,
          v = Os[a.sparse.indices.componentType],
          x = a.sparse.indices.byteOffset || 0,
          w = a.sparse.values.byteOffset || 0,
          S = new v(n[1], x, a.sparse.count * b),
          A = new c(n[2], w, a.sparse.count * r);
        o !== null && (g = new H(g.array.slice(), g.itemSize, g.normalized)), g.normalized = !1;
        for (let C = 0, D = S.length; C < D; C++) {
          const R = S[C];
          if (g.setX(R, A[C * r]), r >= 2 && g.setY(R, A[C * r + 1]), r >= 3 && g.setZ(R, A[C * r + 2]), r >= 4 && g.setW(R, A[C * r + 3]), r >= 5) throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.");
        }
        g.normalized = p;
      }
      return g;
    });
  }
  loadTexture(e) {
    const t = this.json,
      s = this.options,
      i = t.textures[e].source,
      n = t.images[i];
    let o = this.textureLoader;
    if (n.uri) {
      const r = s.manager.getHandler(n.uri);
      r !== null && (o = r);
    }
    return this.loadTextureImage(e, i, o);
  }
  loadTextureImage(e, t, s) {
    const a = this,
      i = this.json,
      n = i.textures[e],
      o = i.images[t],
      r = (o.uri || o.bufferView) + ":" + n.sampler;
    if (this.textureCache[r]) return this.textureCache[r];
    const c = this.loadImageSource(t, s).then(function (h) {
      h.flipY = !1, h.name = n.name || o.name || "", h.name === "" && typeof o.uri == "string" && o.uri.startsWith("data:image/") === !1 && (h.name = o.uri);
      const f = (i.samplers || {})[n.sampler] || {};
      return h.magFilter = en[f.magFilter] || La, h.minFilter = en[f.minFilter] || Ti, h.wrapS = tn[f.wrapS] || vs, h.wrapT = tn[f.wrapT] || vs, h.generateMipmaps = !h.isCompressedTexture && h.minFilter !== Fa && h.minFilter !== La, a.associations.set(h, {
        textures: e
      }), h;
    }).catch(function () {
      return null;
    });
    return this.textureCache[r] = c, c;
  }
  loadImageSource(e, t) {
    const s = this,
      a = this.json,
      i = this.options;
    if (this.sourceCache[e] !== void 0) return this.sourceCache[e].then(d => d.clone());
    const n = a.images[e],
      o = self.URL || self.webkitURL;
    let r = n.uri || "",
      c = !1;
    if (n.bufferView !== void 0) r = s.getDependency("bufferView", n.bufferView).then(function (d) {
      c = !0;
      const f = new Blob([d], {
        type: n.mimeType
      });
      return r = o.createObjectURL(f), r;
    });else if (n.uri === void 0) throw new Error("THREE.GLTFLoader: Image " + e + " is missing URI and bufferView");
    const h = Promise.resolve(r).then(function (d) {
      return new Promise(function (f, u) {
        let p = f;
        t.isImageBitmapLoader === !0 && (p = function (m) {
          const g = new qi(m);
          g.needsUpdate = !0, f(g);
        }), t.load(ia.resolveURL(d, i.path), p, void 0, u);
      });
    }).then(function (d) {
      return c === !0 && o.revokeObjectURL(r), Ut(d, n), d.userData.mimeType = n.mimeType || xl(n.uri), d;
    }).catch(function (d) {
      throw console.error("THREE.GLTFLoader: Couldn't load texture", r), d;
    });
    return this.sourceCache[e] = h, h;
  }
  assignTexture(e, t, s, a) {
    const i = this;
    return this.getDependency("texture", s.index).then(function (n) {
      if (!n) return null;
      if (s.texCoord !== void 0 && s.texCoord > 0 && (n = n.clone(), n.channel = s.texCoord), i.extensions[se.KHR_TEXTURE_TRANSFORM]) {
        const o = s.extensions !== void 0 ? s.extensions[se.KHR_TEXTURE_TRANSFORM] : void 0;
        if (o) {
          const r = i.associations.get(n);
          n = i.extensions[se.KHR_TEXTURE_TRANSFORM].extendTexture(n, o), i.associations.set(n, r);
        }
      }
      return a !== void 0 && (n.colorSpace = a), e[t] = n, n;
    });
  }
  assignFinalMaterial(e) {
    const t = e.geometry;
    let s = e.material;
    const a = t.attributes.tangent === void 0,
      i = t.attributes.color !== void 0,
      n = t.attributes.normal === void 0;
    if (e.isPoints) {
      const o = "PointsMaterial:" + s.uuid;
      let r = this.cache.get(o);
      r || (r = new $n(), Qa.prototype.copy.call(r, s), r.color.copy(s.color), r.map = s.map, r.sizeAttenuation = !1, this.cache.add(o, r)), s = r;
    } else if (e.isLine) {
      const o = "LineBasicMaterial:" + s.uuid;
      let r = this.cache.get(o);
      r || (r = new Ai(), Qa.prototype.copy.call(r, s), r.color.copy(s.color), r.map = s.map, this.cache.add(o, r)), s = r;
    }
    if (a || i || n) {
      let o = "ClonedMaterial:" + s.uuid + ":";
      a && (o += "derivative-tangents:"), i && (o += "vertex-colors:"), n && (o += "flat-shading:");
      let r = this.cache.get(o);
      r || (r = s.clone(), i && (r.vertexColors = !0), n && (r.flatShading = !0), a && (r.normalScale && (r.normalScale.y *= -1), r.clearcoatNormalScale && (r.clearcoatNormalScale.y *= -1)), this.cache.add(o, r), this.associations.set(r, this.associations.get(s))), s = r;
    }
    e.material = s;
  }
  getMaterialType() {
    return I;
  }
  loadMaterial(e) {
    const t = this,
      s = this.json,
      a = this.extensions,
      i = s.materials[e];
    let n;
    const o = {},
      r = i.extensions || {},
      c = [];
    if (r[se.KHR_MATERIALS_UNLIT]) {
      const d = a[se.KHR_MATERIALS_UNLIT];
      n = d.getMaterialType(), c.push(d.extendParams(o, i, t));
    } else {
      const d = i.pbrMetallicRoughness || {};
      if (o.color = new Color(1, 1, 1), o.opacity = 1, Array.isArray(d.baseColorFactor)) {
        const f = d.baseColorFactor;
        o.color.setRGB(f[0], f[1], f[2], Ht), o.opacity = f[3];
      }
      d.baseColorTexture !== void 0 && c.push(t.assignTexture(o, "map", d.baseColorTexture, Zt)), o.metalness = d.metallicFactor !== void 0 ? d.metallicFactor : 1, o.roughness = d.roughnessFactor !== void 0 ? d.roughnessFactor : 1, d.metallicRoughnessTexture !== void 0 && (c.push(t.assignTexture(o, "metalnessMap", d.metallicRoughnessTexture)), c.push(t.assignTexture(o, "roughnessMap", d.metallicRoughnessTexture))), n = this._invokeOne(function (f) {
        return f.getMaterialType && f.getMaterialType(e);
      }), c.push(Promise.all(this._invokeAll(function (f) {
        return f.extendMaterialParams && f.extendMaterialParams(e, o);
      })));
    }
    i.doubleSided === !0 && (o.side = nt);
    const h = i.alphaMode || Ja.OPAQUE;
    if (h === Ja.BLEND ? (o.transparent = !0, o.depthWrite = !1) : (o.transparent = !1, h === Ja.MASK && (o.alphaTest = i.alphaCutoff !== void 0 ? i.alphaCutoff : .5)), i.normalTexture !== void 0 && n !== us && (c.push(t.assignTexture(o, "normalMap", i.normalTexture)), o.normalScale = new re(1, 1), i.normalTexture.scale !== void 0)) {
      const d = i.normalTexture.scale;
      o.normalScale.set(d, d);
    }
    if (i.occlusionTexture !== void 0 && n !== us && (c.push(t.assignTexture(o, "aoMap", i.occlusionTexture)), i.occlusionTexture.strength !== void 0 && (o.aoMapIntensity = i.occlusionTexture.strength)), i.emissiveFactor !== void 0 && n !== us) {
      const d = i.emissiveFactor;
      o.emissive = new Color().setRGB(d[0], d[1], d[2], Ht);
    }
    return i.emissiveTexture !== void 0 && n !== us && c.push(t.assignTexture(o, "emissiveMap", i.emissiveTexture, Zt)), Promise.all(c).then(function () {
      const d = new n(o);
      return i.name && (d.name = i.name), Ut(d, i), t.associations.set(d, {
        materials: e
      }), i.extensions && is(a, d, i), d;
    });
  }
  createUniqueName(e) {
    const t = tr.sanitizeNodeName(e || "");
    return t in this.nodeNamesUsed ? t + "_" + ++this.nodeNamesUsed[t] : (this.nodeNamesUsed[t] = 0, t);
  }
  loadGeometries(e) {
    const t = this,
      s = this.extensions,
      a = this.primitiveCache;
    function i(o) {
      return s[se.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(o, t).then(function (r) {
        return sn(r, o, t);
      });
    }
    const n = [];
    for (let o = 0, r = e.length; o < r; o++) {
      const c = e[o],
        h = wl(c),
        d = a[h];
      if (d) n.push(d.promise);else {
        let f;
        c.extensions && c.extensions[se.KHR_DRACO_MESH_COMPRESSION] ? f = i(c) : f = sn(new J(), c, t), a[h] = {
          primitive: c,
          promise: f
        }, n.push(f);
      }
    }
    return Promise.all(n);
  }
  loadMesh(e) {
    const t = this,
      s = this.json,
      a = this.extensions,
      i = s.meshes[e],
      n = i.primitives,
      o = [];
    for (let r = 0, c = n.length; r < c; r++) {
      const h = n[r].material === void 0 ? bl(this.cache) : this.getDependency("material", n[r].material);
      o.push(h);
    }
    return o.push(t.loadGeometries(n)), Promise.all(o).then(function (r) {
      const c = r.slice(0, r.length - 1),
        h = r[r.length - 1],
        d = [];
      for (let u = 0, p = h.length; u < p; u++) {
        const m = h[u],
          g = n[u];
        let b;
        const v = c[u];
        if (g.mode === ut.TRIANGLES || g.mode === ut.TRIANGLE_STRIP || g.mode === ut.TRIANGLE_FAN || g.mode === void 0) b = i.isSkinnedMesh === !0 ? new sr(m, v) : new E(m, v), b.isSkinnedMesh === !0 && b.normalizeSkinWeights(), g.mode === ut.TRIANGLE_STRIP ? b.geometry = Zi(b.geometry, qn) : g.mode === ut.TRIANGLE_FAN && (b.geometry = Zi(b.geometry, di));else if (g.mode === ut.LINES) b = new qa(m, v);else if (g.mode === ut.LINE_STRIP) b = new ar(m, v);else if (g.mode === ut.LINE_LOOP) b = new ir(m, v);else if (g.mode === ut.POINTS) b = new Ee(m, v);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: " + g.mode);
        Object.keys(b.geometry.morphAttributes).length > 0 && vl(b, i), b.name = t.createUniqueName(i.name || "mesh_" + e), Ut(b, i), g.extensions && is(a, b, g), t.assignFinalMaterial(b), d.push(b);
      }
      for (let u = 0, p = d.length; u < p; u++) t.associations.set(d[u], {
        meshes: e,
        primitives: u
      });
      if (d.length === 1) return i.extensions && is(a, d[0], i), d[0];
      const f = new oe();
      i.extensions && is(a, f, i), t.associations.set(f, {
        meshes: e
      });
      for (let u = 0, p = d.length; u < p; u++) f.add(d[u]);
      return f;
    });
  }
  loadCamera(e) {
    let t;
    const s = this.json.cameras[e],
      a = s[s.type];
    if (!a) {
      console.warn("THREE.GLTFLoader: Missing camera parameters.");
      return;
    }
    return s.type === "perspective" ? t = new Xn(ue.radToDeg(a.yfov), a.aspectRatio || 1, a.znear || 1, a.zfar || 2e6) : s.type === "orthographic" && (t = new Bn(-a.xmag, a.xmag, a.ymag, -a.ymag, a.znear, a.zfar)), s.name && (t.name = this.createUniqueName(s.name)), Ut(t, s), Promise.resolve(t);
  }
  loadSkin(e) {
    const t = this.json.skins[e],
      s = [];
    for (let a = 0, i = t.joints.length; a < i; a++) s.push(this._loadNodeShallow(t.joints[a]));
    return t.inverseBindMatrices !== void 0 ? s.push(this.getDependency("accessor", t.inverseBindMatrices)) : s.push(null), Promise.all(s).then(function (a) {
      const i = a.pop(),
        n = a,
        o = [],
        r = [];
      for (let c = 0, h = n.length; c < h; c++) {
        const d = n[c];
        if (d) {
          o.push(d);
          const f = new Matrix4();
          i !== null && f.fromArray(i.array, c * 16), r.push(f);
        } else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.', t.joints[c]);
      }
      return new nr(o, r);
    });
  }
  loadAnimation(e) {
    const t = this.json,
      s = this,
      a = t.animations[e],
      i = a.name ? a.name : "animation_" + e,
      n = [],
      o = [],
      r = [],
      c = [],
      h = [];
    for (let d = 0, f = a.channels.length; d < f; d++) {
      const u = a.channels[d],
        p = a.samplers[u.sampler],
        m = u.target,
        g = m.node,
        b = a.parameters !== void 0 ? a.parameters[p.input] : p.input,
        v = a.parameters !== void 0 ? a.parameters[p.output] : p.output;
      m.node !== void 0 && (n.push(this.getDependency("node", g)), o.push(this.getDependency("accessor", b)), r.push(this.getDependency("accessor", v)), c.push(p), h.push(m));
    }
    return Promise.all([Promise.all(n), Promise.all(o), Promise.all(r), Promise.all(c), Promise.all(h)]).then(function (d) {
      const f = d[0],
        u = d[1],
        p = d[2],
        m = d[3],
        g = d[4],
        b = [];
      for (let v = 0, x = f.length; v < x; v++) {
        const w = f[v],
          S = u[v],
          A = p[v],
          C = m[v],
          D = g[v];
        if (w === void 0) continue;
        w.updateMatrix && w.updateMatrix();
        const R = s._createAnimationTracks(w, S, A, C, D);
        if (R) for (let F = 0; F < R.length; F++) b.push(R[F]);
      }
      return new or(i, void 0, b);
    });
  }
  createNodeMesh(e) {
    const t = this.json,
      s = this,
      a = t.nodes[e];
    return a.mesh === void 0 ? null : s.getDependency("mesh", a.mesh).then(function (i) {
      const n = s._getNodeRef(s.meshCache, a.mesh, i);
      return a.weights !== void 0 && n.traverse(function (o) {
        if (o.isMesh) for (let r = 0, c = a.weights.length; r < c; r++) o.morphTargetInfluences[r] = a.weights[r];
      }), n;
    });
  }
  loadNode(e) {
    const t = this.json,
      s = this,
      a = t.nodes[e],
      i = s._loadNodeShallow(e),
      n = [],
      o = a.children || [];
    for (let c = 0, h = o.length; c < h; c++) n.push(s.getDependency("node", o[c]));
    const r = a.skin === void 0 ? Promise.resolve(null) : s.getDependency("skin", a.skin);
    return Promise.all([i, Promise.all(n), r]).then(function (c) {
      const h = c[0],
        d = c[1],
        f = c[2];
      f !== null && h.traverse(function (u) {
        u.isSkinnedMesh && u.bind(f, yl);
      });
      for (let u = 0, p = d.length; u < p; u++) h.add(d[u]);
      return h;
    });
  }
  _loadNodeShallow(e) {
    const t = this.json,
      s = this.extensions,
      a = this;
    if (this.nodeCache[e] !== void 0) return this.nodeCache[e];
    const i = t.nodes[e],
      n = i.name ? a.createUniqueName(i.name) : "",
      o = [],
      r = a._invokeOne(function (c) {
        return c.createNodeMesh && c.createNodeMesh(e);
      });
    return r && o.push(r), i.camera !== void 0 && o.push(a.getDependency("camera", i.camera).then(function (c) {
      return a._getNodeRef(a.cameraCache, i.camera, c);
    })), a._invokeAll(function (c) {
      return c.createNodeAttachment && c.createNodeAttachment(e);
    }).forEach(function (c) {
      o.push(c);
    }), this.nodeCache[e] = Promise.all(o).then(function (c) {
      let h;
      if (i.isBone === !0 ? h = new rr() : c.length > 1 ? h = new oe() : c.length === 1 ? h = c[0] : h = new Ha(), h !== c[0]) for (let d = 0, f = c.length; d < f; d++) h.add(c[d]);
      if (i.name && (h.userData.name = i.name, h.name = n), Ut(h, i), i.extensions && is(s, h, i), i.matrix !== void 0) {
        const d = new Matrix4();
        d.fromArray(i.matrix), h.applyMatrix4(d);
      } else i.translation !== void 0 && h.position.fromArray(i.translation), i.rotation !== void 0 && h.quaternion.fromArray(i.rotation), i.scale !== void 0 && h.scale.fromArray(i.scale);
      return a.associations.has(h) || a.associations.set(h, {}), a.associations.get(h).nodes = e, h;
    }), this.nodeCache[e];
  }
  loadScene(e) {
    const t = this.extensions,
      s = this.json.scenes[e],
      a = this,
      i = new oe();
    s.name && (i.name = a.createUniqueName(s.name)), Ut(i, s), s.extensions && is(t, i, s);
    const n = s.nodes || [],
      o = [];
    for (let r = 0, c = n.length; r < c; r++) o.push(a.getDependency("node", n[r]));
    return Promise.all(o).then(function (r) {
      for (let h = 0, d = r.length; h < d; h++) i.add(r[h]);
      const c = h => {
        const d = new Map();
        for (const [f, u] of a.associations) (f instanceof Qa || f instanceof qi) && d.set(f, u);
        return h.traverse(f => {
          const u = a.associations.get(f);
          u != null && d.set(f, u);
        }), d;
      };
      return a.associations = c(i), i;
    });
  }
  _createAnimationTracks(e, t, s, a, i) {
    const n = [],
      o = e.name ? e.name : e.uuid,
      r = [];
    Kt[i.path] === Kt.weights ? e.traverse(function (f) {
      f.morphTargetInfluences && r.push(f.name ? f.name : f.uuid);
    }) : r.push(o);
    let c;
    switch (Kt[i.path]) {
      case Kt.weights:
        c = Vi;
        break;
      case Kt.rotation:
        c = Ki;
        break;
      case Kt.position:
      case Kt.scale:
        c = Wi;
        break;
      default:
        switch (s.itemSize) {
          case 1:
            c = Vi;
            break;
          case 2:
          case 3:
          default:
            c = Wi;
            break;
        }
        break;
    }
    const h = a.interpolation !== void 0 ? ml[a.interpolation] : Qn,
      d = this._getArrayFromAccessor(s);
    for (let f = 0, u = r.length; f < u; f++) {
      const p = new c(r[f] + "." + Kt[i.path], t.array, d, h);
      a.interpolation === "CUBICSPLINE" && this._createCubicSplineTrackInterpolant(p), n.push(p);
    }
    return n;
  }
  _getArrayFromAccessor(e) {
    let t = e.array;
    if (e.normalized) {
      const s = pi(t.constructor),
        a = new Float32Array(t.length);
      for (let i = 0, n = t.length; i < n; i++) a[i] = t[i] * s;
      t = a;
    }
    return t;
  }
  _createCubicSplineTrackInterpolant(e) {
    e.createInterpolant = function (s) {
      const a = this instanceof Ki ? pl : lo;
      return new a(this.times, this.values, this.getValueSize() / 3, s);
    }, e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline = !0;
  }
}
function Sl(l, e, t) {
  const s = e.attributes,
    a = new ki();
  if (s.POSITION !== void 0) {
    const o = t.json.accessors[s.POSITION],
      r = o.min,
      c = o.max;
    if (r !== void 0 && c !== void 0) {
      if (a.set(new Vector3(r[0], r[1], r[2]), new Vector3(c[0], c[1], c[2])), o.normalized) {
        const h = pi(Os[o.componentType]);
        a.min.multiplyScalar(h), a.max.multiplyScalar(h);
      }
    } else {
      console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
      return;
    }
  } else return;
  const i = e.targets;
  if (i !== void 0) {
    const o = new Vector3(),
      r = new Vector3();
    for (let c = 0, h = i.length; c < h; c++) {
      const d = i[c];
      if (d.POSITION !== void 0) {
        const f = t.json.accessors[d.POSITION],
          u = f.min,
          p = f.max;
        if (u !== void 0 && p !== void 0) {
          if (r.setX(Math.max(Math.abs(u[0]), Math.abs(p[0]))), r.setY(Math.max(Math.abs(u[1]), Math.abs(p[1]))), r.setZ(Math.max(Math.abs(u[2]), Math.abs(p[2]))), f.normalized) {
            const m = pi(Os[f.componentType]);
            r.multiplyScalar(m);
          }
          o.max(r);
        } else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
      }
    }
    a.expandByVector(o);
  }
  l.boundingBox = a;
  const n = new dr();
  a.getCenter(n.center), n.radius = a.min.distanceTo(a.max) / 2, l.boundingSphere = n;
}
function sn(l, e, t) {
  const s = e.attributes,
    a = [];
  function i(n, o) {
    return t.getDependency("accessor", n).then(function (r) {
      l.setAttribute(o, r);
    });
  }
  for (const n in s) {
    const o = fi[n] || n.toLowerCase();
    o in l.attributes || a.push(i(s[n], o));
  }
  if (e.indices !== void 0 && !l.index) {
    const n = t.getDependency("accessor", e.indices).then(function (o) {
      l.setIndex(o);
    });
    a.push(n);
  }
  return hi.workingColorSpace !== Ht && "COLOR_0" in s && console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${hi.workingColorSpace}" not supported.`), Ut(l, e), Sl(l, e, t), Promise.all(a).then(function () {
    return e.targets !== void 0 ? gl(l, e.targets, t) : l;
  });
}
var Tl = function () {
  var l = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:q;iekr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:P8Yqdbk;3sezu8Jjjjjbcj;eb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Radz1jjjbhwcj;abad9UhoaicefhldnadTmbaoc;WFbGgocjdaocjd6EhDcbhqinaqae9pmeaDaeaq9RaqaDfae6Egkcsfgocl4cifcd4hxdndndndnaoc9WGgmTmbcbhPcehsawcjdfhzalhHinaraH9Rax6midnaraHaxfgl9RcK6mbczhoinawcj;cbfaogifgoc9WfhOdndndndndnaHaic9WfgAco4fRbbaAci4coG4ciGPlbedibkaO9cb83ibaOcwf9cb83ibxikaOalRblalRbbgAco4gCaCciSgCE86bbaocGfalclfaCfgORbbaAcl4ciGgCaCciSgCE86bbaocVfaOaCfgORbbaAcd4ciGgCaCciSgCE86bbaoc7faOaCfgORbbaAciGgAaAciSgAE86bbaoctfaOaAfgARbbalRbegOco4gCaCciSgCE86bbaoc91faAaCfgARbbaOcl4ciGgCaCciSgCE86bbaoc4faAaCfgARbbaOcd4ciGgCaCciSgCE86bbaoc93faAaCfgARbbaOciGgOaOciSgOE86bbaoc94faAaOfgARbbalRbdgOco4gCaCciSgCE86bbaoc95faAaCfgARbbaOcl4ciGgCaCciSgCE86bbaoc96faAaCfgARbbaOcd4ciGgCaCciSgCE86bbaoc97faAaCfgARbbaOciGgOaOciSgOE86bbaoc98faAaOfgORbbalRbiglco4gAaAciSgAE86bbaoc99faOaAfgORbbalcl4ciGgAaAciSgAE86bbaoc9:faOaAfgORbbalcd4ciGgAaAciSgAE86bbaocufaOaAfgoRbbalciGglalciSglE86bbaoalfhlxdkaOalRbwalRbbgAcl4gCaCcsSgCE86bbaocGfalcwfaCfgORbbaAcsGgAaAcsSgAE86bbaocVfaOaAfgORbbalRbegAcl4gCaCcsSgCE86bbaoc7faOaCfgORbbaAcsGgAaAcsSgAE86bbaoctfaOaAfgORbbalRbdgAcl4gCaCcsSgCE86bbaoc91faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc4faOaAfgORbbalRbigAcl4gCaCcsSgCE86bbaoc93faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc94faOaAfgORbbalRblgAcl4gCaCcsSgCE86bbaoc95faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc96faOaAfgORbbalRbvgAcl4gCaCcsSgCE86bbaoc97faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc98faOaAfgORbbalRbogAcl4gCaCcsSgCE86bbaoc99faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc9:faOaAfgORbbalRbrglcl4gAaAcsSgAE86bbaocufaOaAfgoRbbalcsGglalcsSglE86bbaoalfhlxekaOal8Pbb83bbaOcwfalcwf8Pbb83bbalczfhlkdnaiam9pmbaiczfhoaral9RcL0mekkaiam6mialTmidnakTmbawaPfRbbhOcbhoazhiinaiawcj;cbfaofRbbgAce4cbaAceG9R7aOfgO86bbaiadfhiaocefgoak9hmbkkazcefhzaPcefgPad6hsalhHaPad9hmexvkkcbhlasceGmdxikalaxad2fhCdnakTmbcbhHcehsawcjdfhminaral9Rax6mialTmdalaxfhlawaHfRbbhOcbhoamhiinaiawcj;cbfaofRbbgAce4cbaAceG9R7aOfgO86bbaiadfhiaocefgoak9hmbkamcefhmaHcefgHad6hsaHad9hmbkaChlxikcbhocehsinaral9Rax6mdalTmealaxfhlaocefgoad6hsadao9hmbkaChlxdkcbhlasceGTmekc9:hoxikabaqad2fawcjdfakad2z1jjjb8Aawawcjdfakcufad2fadz1jjjb8Aakaqfhqalmbkc9:hoxekcbc99aral9Radcaadca0ESEhokavcj;ebf8Kjjjjbaok;yzeHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhodnaeTmbcmcsaDceSEhkcbhxcbhmcbhDcbhicbhlindnaoaq9nmbc9:hoxikdndnawRbbgrc;Ve0mbavc;abfalarcl4cu7fcsGcitfgPydlhsaPydbhzdnarcsGgPak9pmbavaiarcu7fcsGcdtfydbaxaPEhraPThPdndnadcd9hmbabaDcetfgHaz87ebaHcdfas87ebaHclfar87ebxekabaDcdtfgHazBdbaHclfasBdbaHcwfarBdbkaxaPfhxavc;abfalcitfgHarBdbaHasBdlavaicdtfarBdbavc;abfalcefcsGglcitfgHazBdbaHarBdlaiaPfhialcefhlxdkdndnaPcsSmbamaPfaPc987fcefhmxekaocefhrao8SbbgPcFeGhHdndnaPcu9mmbarhoxekaocvfhoaHcFbGhHcrhPdninar8SbbgOcFbGaPtaHVhHaOcu9kmearcefhraPcrfgPc8J9hmbxdkkarcefhokaHce4cbaHceG9R7amfhmkdndnadcd9hmbabaDcetfgraz87ebarcdfas87ebarclfam87ebxekabaDcdtfgrazBdbarclfasBdbarcwfamBdbkavc;abfalcitfgramBdbarasBdlavaicdtfamBdbavc;abfalcefcsGglcitfgrazBdbaramBdlaicefhialcefhlxekdnarcpe0mbaxcefgOavaiaqarcsGfRbbgPcl49RcsGcdtfydbaPcz6gHEhravaiaP9RcsGcdtfydbaOaHfgsaPcsGgOEhPaOThOdndnadcd9hmbabaDcetfgzax87ebazcdfar87ebazclfaP87ebxekabaDcdtfgzaxBdbazclfarBdbazcwfaPBdbkavaicdtfaxBdbavc;abfalcitfgzarBdbazaxBdlavaicefgicsGcdtfarBdbavc;abfalcefcsGcitfgzaPBdbazarBdlavaiaHfcsGgicdtfaPBdbavc;abfalcdfcsGglcitfgraxBdbaraPBdlalcefhlaiaOfhiasaOfhxxekaxcbaoRbbgzEgAarc;:eSgrfhsazcsGhCazcl4hXdndnazcs0mbascefhOxekashOavaiaX9RcsGcdtfydbhskdndnaCmbaOcefhxxekaOhxavaiaz9RcsGcdtfydbhOkdndnarTmbaocefhrxekaocdfhrao8SbegHcFeGhPdnaHcu9kmbaocofhAaPcFbGhPcrhodninar8SbbgHcFbGaotaPVhPaHcu9kmearcefhraocrfgoc8J9hmbkaAhrxekarcefhrkaPce4cbaPceG9R7amfgmhAkdndnaXcsSmbarhPxekarcefhPar8SbbgocFeGhHdnaocu9kmbarcvfhsaHcFbGhHcrhodninaP8SbbgrcFbGaotaHVhHarcu9kmeaPcefhPaocrfgoc8J9hmbkashPxekaPcefhPkaHce4cbaHceG9R7amfgmhskdndnaCcsSmbaPhoxekaPcefhoaP8SbbgrcFeGhHdnarcu9kmbaPcvfhOaHcFbGhHcrhrdninao8SbbgPcFbGartaHVhHaPcu9kmeaocefhoarcrfgrc8J9hmbkaOhoxekaocefhokaHce4cbaHceG9R7amfgmhOkdndnadcd9hmbabaDcetfgraA87ebarcdfas87ebarclfaO87ebxekabaDcdtfgraABdbarclfasBdbarcwfaOBdbkavc;abfalcitfgrasBdbaraABdlavaicdtfaABdbavc;abfalcefcsGcitfgraOBdbarasBdlavaicefgicsGcdtfasBdbavc;abfalcdfcsGcitfgraABdbaraOBdlavaiazcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhialcifhlkawcefhwalcsGhlaicsGhiaDcifgDae6mbkkcbc99aoaqSEhokavc;aef8Kjjjjbaok:llevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;siliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabavcefciGaiVcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:Ohkxekcjjjj94hkkabavcdfciGaiVcetfak87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:Ohqxekcjjjj94hqkabavcufciGaiVcetfaq87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohqxekcjjjj94hqkabavciGaiVcetfaq87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2geTmbinababydbgdcwtcw91:Yadce91cjjj;8ifcjjj98G::NUdbabclfhbaecufgembkkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaiczfhiaeczfheadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkkkebcjwklz9Kbb",
    e = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q;Aekr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;t9tqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk;h8JlHud97euo978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Rad;8qbbcj;abad9UhoaicefhldnadTmbaoc;WFbGgocjdaocjd6EhwcbhDinaDae9pmeawaeaD9RaDawfae6Egqcsfgoc9WGgkci2hxakcethmaocl4cifcd4hPabaDad2fhscbhzdnincehHalhOcbhAdninaraO9RaP6miavcj;cbfaAak2fhCaOaPfhlcbhidnakc;ab6mbaral9Rc;Gb6mbcbhoinaCaofhidndndndndnaOaoco4fRbbgXciGPlbedibkaipxbbbbbbbbbbbbbbbbpklbxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklbalczfhlkdndndndndnaXcd4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklzxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklzalczfhlkdndndndndnaXcl4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklaxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklaalczfhlkdndndndndnaXco4Plbedibkaipxbbbbbbbbbbbbbbbbpkl8WxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WalclfaYpQbfaXc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WalcwfaYpQbfaXc:q:yjjbfRbbfhlxekaialpbbbpkl8Walczfhlkaoc;abfhiaocjefak0meaihoaral9Rc;Fb0mbkkdndnaiak9pmbaici4hoinaral9RcK6mdaCaifhXdndndndndnaOaico4fRbbaocoG4ciGPlbedibkaXpxbbbbbbbbbbbbbbbbpklbxikaXalpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaXalpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaXalpbbbpklbalczfhlkaocdfhoaiczfgiak6mbkkalTmbaAci6hHalhOaAcefgohAaoclSmdxekkcbhlaHceGmdkdnakTmbavcjdfazfhiavazfpbdbhYcbhXinaiavcj;cbfaXfgopblbgLcep9TaLpxeeeeeeeeeeeeeeeegQp9op9Hp9rgLaoakfpblbg8Acep9Ta8AaQp9op9Hp9rg8ApmbzeHdOiAlCvXoQrLgEaoamfpblbg3cep9Ta3aQp9op9Hp9rg3aoaxfpblbg5cep9Ta5aQp9op9Hp9rg5pmbzeHdOiAlCvXoQrLg8EpmbezHdiOAlvCXorQLgQaQpmbedibedibedibediaYp9UgYp9AdbbaiadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaEa8EpmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaLa8ApmwKDYq8AkEx3m5P8Es8FgLa3a5pmwKDYq8AkEx3m5P8Es8Fg8ApmbezHdiOAlvCXorQLgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaLa8ApmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfhiaXczfgXak6mbkkazclfgzad6mbkasavcjdfaqad2;8qbbavavcjdfaqcufad2fad;8qbbaqaDfhDc9:hoalmexikkc9:hoxekcbc99aral9Radcaadca0ESEhokavcj;kbf8Kjjjjbaokwbz:bjjjbk;uzeHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhodnaeTmbcmcsaDceSEhkcbhxcbhmcbhDcbhicbhlindnaoaq9nmbc9:hoxikdndnawRbbgrc;Ve0mbavc;abfalarcl4cu7fcsGcitfgPydlhsaPydbhzdnarcsGgPak9pmbavaiarcu7fcsGcdtfydbaxaPEhraPThPdndnadcd9hmbabaDcetfgHaz87ebaHcdfas87ebaHclfar87ebxekabaDcdtfgHazBdbaHclfasBdbaHcwfarBdbkaxaPfhxavc;abfalcitfgHarBdbaHasBdlavaicdtfarBdbavc;abfalcefcsGglcitfgHazBdbaHarBdlaiaPfhialcefhlxdkdndnaPcsSmbamaPfaPc987fcefhmxekaocefhrao8SbbgPcFeGhHdndnaPcu9mmbarhoxekaocvfhoaHcFbGhHcrhPdninar8SbbgOcFbGaPtaHVhHaOcu9kmearcefhraPcrfgPc8J9hmbxdkkarcefhokaHce4cbaHceG9R7amfhmkdndnadcd9hmbabaDcetfgraz87ebarcdfas87ebarclfam87ebxekabaDcdtfgrazBdbarclfasBdbarcwfamBdbkavc;abfalcitfgramBdbarasBdlavaicdtfamBdbavc;abfalcefcsGglcitfgrazBdbaramBdlaicefhialcefhlxekdnarcpe0mbaxcefgOavaiaqarcsGfRbbgPcl49RcsGcdtfydbaPcz6gHEhravaiaP9RcsGcdtfydbaOaHfgsaPcsGgOEhPaOThOdndnadcd9hmbabaDcetfgzax87ebazcdfar87ebazclfaP87ebxekabaDcdtfgzaxBdbazclfarBdbazcwfaPBdbkavaicdtfaxBdbavc;abfalcitfgzarBdbazaxBdlavaicefgicsGcdtfarBdbavc;abfalcefcsGcitfgzaPBdbazarBdlavaiaHfcsGgicdtfaPBdbavc;abfalcdfcsGglcitfgraxBdbaraPBdlalcefhlaiaOfhiasaOfhxxekaxcbaoRbbgzEgAarc;:eSgrfhsazcsGhCazcl4hXdndnazcs0mbascefhOxekashOavaiaX9RcsGcdtfydbhskdndnaCmbaOcefhxxekaOhxavaiaz9RcsGcdtfydbhOkdndnarTmbaocefhrxekaocdfhrao8SbegHcFeGhPdnaHcu9kmbaocofhAaPcFbGhPcrhodninar8SbbgHcFbGaotaPVhPaHcu9kmearcefhraocrfgoc8J9hmbkaAhrxekarcefhrkaPce4cbaPceG9R7amfgmhAkdndnaXcsSmbarhPxekarcefhPar8SbbgocFeGhHdnaocu9kmbarcvfhsaHcFbGhHcrhodninaP8SbbgrcFbGaotaHVhHarcu9kmeaPcefhPaocrfgoc8J9hmbkashPxekaPcefhPkaHce4cbaHceG9R7amfgmhskdndnaCcsSmbaPhoxekaPcefhoaP8SbbgrcFeGhHdnarcu9kmbaPcvfhOaHcFbGhHcrhrdninao8SbbgPcFbGartaHVhHaPcu9kmeaocefhoarcrfgrc8J9hmbkaOhoxekaocefhokaHce4cbaHceG9R7amfgmhOkdndnadcd9hmbabaDcetfgraA87ebarcdfas87ebarclfaO87ebxekabaDcdtfgraABdbarclfasBdbarcwfaOBdbkavc;abfalcitfgrasBdbaraABdlavaicdtfaABdbavc;abfalcefcsGcitfgraOBdbarasBdlavaicefgicsGcdtfasBdbavc;abfalcdfcsGcitfgraABdbaraOBdlavaiazcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhialcifhlkawcefhwalcsGhlaicsGhiaDcifgDae6mbkkcbc99aoaqSEhokavc;aef8Kjjjjbaok:llevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:EPliuo97eue978Jjjjjbca9Rhidndnadcl9hmbdnaec98GglTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalae9pmeaiaeciGgvcdtgdVcbczad9R;8kbaiabalcdtfglad;8qbbdnavTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkalaiad;8qbbskdnaec98GgxTmbcbhvabhdinadczfglalpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eaDaopmbediwDqkzHOAKY8AEgoczp:Sep;6egrp;Geaoczp:Reczp:Sep;6egwp;Gep;Kep;Legopxb;:FSb;:FSb;:FSb;:FSawaopxbbbbbbbbbbbbbbbbp:2egqawpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegwawp;Meaoaop;Mearaqaramp9op9rp;Kegoaop;Mep;Kep;Kep;Jep;Negrp;Mepxbbn0bbn0bbn0bbn0gqp;Keczp:Reawarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9op9qgwaoarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogopmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oawaopmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgvax6mbkkaxae9pmbaiaeciGgvcitgdfcbcaad9R;8kbaiabaxcitfglad;8qbbdnavTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eaDaopmbediwDqkzHOAKY8AEgoczp:Sep;6egrp;Geaoczp:Reczp:Sep;6egwp;Gep;Kep;Legopxb;:FSb;:FSb;:FSb;:FSawaopxbbbbbbbbbbbbbbbbp:2egqawpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegwawp;Meaoaop;Mearaqaramp9op9rp;Kegoaop;Mep;Kep;Kep;Jep;Negrp;Mepxbbn0bbn0bbn0bbn0gqp;Keczp:Reawarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9op9qgwaoarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogopmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oawaopmbezHdiOAlvCXorQLp9qpklbkalaiad;8qbbkk;4wllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaqakp;Mearp;Keczp:ReaDakp;Mearp;Keamp9op9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalae9pmbaiaeciGgvcitgofcbcaao9R;8kbaiabalcitfgwao;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaqakp;Mearp;Keczp:ReaDakp;Mearp;Keamp9op9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkawaiao;8qbbkk:Pddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbhdabheinaeaepbbbgocwp:Recwp:Sep;6eaocep:SepxbbjZbbjZbbjZbbjZp:UepxbbjFbbjFbbjFbbjFp9op;Mepkbbaeczfheadclfgdav6mbkkdnaval9pmbaialciGgdcdtgeVcbc;abae9R;8kbaiabavcdtfgvae;8qbbdnadTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjZbbjZbbjZbbjZp:UepxbbjFbbjFbbjFbbjFp9op;Mepklbkavaiae;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz9Tbb",
    t = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 3, 2, 0, 0, 5, 3, 1, 0, 1, 12, 1, 0, 10, 22, 2, 12, 0, 65, 0, 65, 0, 65, 0, 252, 10, 0, 0, 11, 7, 0, 65, 0, 253, 15, 26, 11]),
    s = new Uint8Array([32, 0, 65, 2, 1, 106, 34, 33, 3, 128, 11, 4, 13, 64, 6, 253, 10, 7, 15, 116, 127, 5, 8, 12, 40, 16, 19, 54, 20, 9, 27, 255, 113, 17, 42, 67, 24, 23, 146, 148, 18, 14, 22, 45, 70, 69, 56, 114, 101, 21, 25, 63, 75, 136, 108, 28, 118, 29, 73, 115]);
  if (typeof WebAssembly != "object") return {
    supported: !1
  };
  var a = WebAssembly.validate(t) ? e : l,
    i,
    n = WebAssembly.instantiate(o(a), {}).then(function (b) {
      i = b.instance, i.exports.__wasm_call_ctors();
    });
  function o(b) {
    for (var v = new Uint8Array(b.length), x = 0; x < b.length; ++x) {
      var w = b.charCodeAt(x);
      v[x] = w > 96 ? w - 97 : w > 64 ? w - 39 : w + 4;
    }
    for (var S = 0, x = 0; x < b.length; ++x) v[S++] = v[x] < 60 ? s[v[x]] : (v[x] - 60) * 64 + v[++x];
    return v.buffer.slice(0, S);
  }
  function r(b, v, x, w, S, A) {
    var C = i.exports.sbrk,
      D = x + 3 & -4,
      R = C(D * w),
      F = C(S.length),
      N = new Uint8Array(i.exports.memory.buffer);
    N.set(S, F);
    var W = b(R, x, w, F, S.length);
    if (W == 0 && A && A(R, D, w), v.set(N.subarray(R, R + x * w)), C(R - C(0)), W != 0) throw new Error("Malformed buffer data: " + W);
  }
  var c = {
      NONE: "",
      OCTAHEDRAL: "meshopt_decodeFilterOct",
      QUATERNION: "meshopt_decodeFilterQuat",
      EXPONENTIAL: "meshopt_decodeFilterExp"
    },
    h = {
      ATTRIBUTES: "meshopt_decodeVertexBuffer",
      TRIANGLES: "meshopt_decodeIndexBuffer",
      INDICES: "meshopt_decodeIndexSequence"
    },
    d = [],
    f = 0;
  function u(b) {
    var v = {
      object: new Worker(b),
      pending: 0,
      requests: {}
    };
    return v.object.onmessage = function (x) {
      var w = x.data;
      v.pending -= w.count, v.requests[w.id][w.action](w.value), delete v.requests[w.id];
    }, v;
  }
  function p(b) {
    for (var v = "var instance; var ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(o(a)) + "]), {}).then(function(result) { instance = result.instance; instance.exports.__wasm_call_ctors(); });self.onmessage = workerProcess;" + r.toString() + g.toString(), x = new Blob([v], {
        type: "text/javascript"
      }), w = URL.createObjectURL(x), S = 0; S < b; ++S) d[S] = u(w);
    URL.revokeObjectURL(w);
  }
  function m(b, v, x, w, S) {
    for (var A = d[0], C = 1; C < d.length; ++C) d[C].pending < A.pending && (A = d[C]);
    return new Promise(function (D, R) {
      var F = new Uint8Array(x),
        N = f++;
      A.pending += b, A.requests[N] = {
        resolve: D,
        reject: R
      }, A.object.postMessage({
        id: N,
        count: b,
        size: v,
        source: F,
        mode: w,
        filter: S
      }, [F.buffer]);
    });
  }
  function g(b) {
    n.then(function () {
      var v = b.data;
      try {
        var x = new Uint8Array(v.count * v.size);
        r(i.exports[v.mode], x, v.count, v.size, v.source, i.exports[v.filter]), self.postMessage({
          id: v.id,
          count: v.count,
          action: "resolve",
          value: x
        }, [x.buffer]);
      } catch (w) {
        self.postMessage({
          id: v.id,
          count: v.count,
          action: "reject",
          value: w
        });
      }
    });
  }
  return {
    ready: n,
    supported: !0,
    useWorkers: function (b) {
      p(b);
    },
    decodeVertexBuffer: function (b, v, x, w, S) {
      r(i.exports.meshopt_decodeVertexBuffer, b, v, x, w, i.exports[c[S]]);
    },
    decodeIndexBuffer: function (b, v, x, w) {
      r(i.exports.meshopt_decodeIndexBuffer, b, v, x, w);
    },
    decodeIndexSequence: function (b, v, x, w) {
      r(i.exports.meshopt_decodeIndexSequence, b, v, x, w);
    },
    decodeGltfBuffer: function (b, v, x, w, S, A) {
      r(i.exports[h[S]], b, v, x, w, i.exports[c[A]]);
    },
    decodeGltfBufferAsync: function (b, v, x, w, S) {
      return d.length > 0 ? m(b, v, x, h[w], c[S]) : n.then(function () {
        var A = new Uint8Array(b * v);
        return r(i.exports[h[w]], A, b, v, x, i.exports[c[S]]), A;
      });
    }
  };
}();
const Al = "/".replace(/\/?$/, "/"),
  kl = new ur(),
  co = new Hr(kl);
co.setMeshoptDecoder(Tl);
// Landmark GLBs point at shared texture files (assets/tex/<hash>.ktx2|webp): the same PBR set serves every hero.
// Each file becomes one GPU texture however many models use it; disposeAsset frees it when its last user goes.
const sharedTextures = new Map();
co.register(parser => {
  const own = parser.loadTextureImage.bind(parser), counted = new Set();
  parser.loadTextureImage = (index, source, loader) => {
    const img = parser.json.images[source];
    if (!img || typeof img.uri !== "string" || !/(^|\/)tex\/[0-9a-f]{16}\./.test(img.uri)) return own(index, source, loader);
    const sampler = JSON.stringify((parser.json.samplers || [])[parser.json.textures[index].sampler] || {}),
      key = new URL(img.uri, new URL(parser.options.path || "", location.href)).href + "|" + sampler;
    let p = sharedTextures.get(key);
    if (!p) sharedTextures.set(key, p = own(index, source, loader).then(t => {
      if (!t) return t;
      t.userData.shared = !0, t.userData.users = 0;
      // once freed (last user gone) the next landmark that wants it loads it afresh from the HTTP cache
      t.addEventListener("dispose", () => sharedTextures.get(key) === p && sharedTextures.delete(key));
      // KTX2 mip data is only needed for the upload: drop the JavaScript copy once it is on the GPU
      if (t.isCompressedTexture) t.onUpdate = () => { t.mipmaps = []; t.onUpdate = null; };
      return t;
    }));
    return p.then(t => (t && !counted.has(key) && (counted.add(key), t.userData.users++), t));
  };
  return { name: "shared-textures" };
});
// GPU-compressed (KTX2/Basis) textures: about a quarter of the video memory of the WebP originals
function useKTX2(renderer) {
  co.setKTX2Loader(new KTX2Loader().setTranscoderPath(Al + "assets/basis-r170/").setWorkerLimit(2).detectSupport(renderer));
}
function ht(l) {
  if(/^https?:/.test(l))return l;
  const absolute=Al+l.replace(/^\//,""),parts=absolute.split("?");
  return (STATIC_ASSETS[parts[0]]||parts[0])+(parts.length>1?"?"+parts.slice(1).join("?"):"");
}
const loadSteps = new URLSearchParams(location.search).has("diagnostics") ? (window.__loadSteps = []) : null,
  stepTimer = label => { if (!loadSteps) return () => {}; let t = performance.now(); return step => { const n = performance.now(); loadSteps.push([label, step, Math.round(n - t)]), t = n; }; };
function Hs(l, e) {
  return new Promise((t, s) => co.load(ht(l), t, e, s));
}
// Data the valley needs a few seconds in (trees, visitor info, festivals) is requested at startup alongside the
// first files instead of after the city is built; at() hands over the early response once.
const earlyData = new Map();
function prefetchData(l) {
  const k = l.replace(/^\//, "");
  earlyData.has(k) || earlyData.set(k, fetch("/" + k, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(`${k}: ${r.status}`); return r.json(); }));
}
// City and road LOD layers (city-lod.bin is the largest file on the critical path): their downloads start with the
// app instead of after the terrain; the loaders take the early response and fall back to fetching themselves.
const earlyLod = {};
function prefetchLod(base, query, after = Promise.resolve()) {
  const meta = fetch(ht(base + ".json"), { cache: "no-cache" }).then(r => r.json());
  earlyLod[base] = { meta, bin: meta.then(async m => {
    await after.catch(() => {});
    if (m.planes) return fetch(ht(base + ".planes.bin")).then(r => r.arrayBuffer()).then(b => unpackCityPlanes(m, b));
    return fetch(ht(base + ".bin") + query(m)).then(r => r.arrayBuffer());
  }) };
  earlyLod[base].bin.catch(() => {});
}
// city-lod.planes.bin (scripts/pack-city-lod.mjs): low-byte planes then high-byte planes, one per field; x and z are
// differences within each chunk. Rebuilds the int16 records of city-lod.bin exactly.
function unpackCityPlanes(meta, buf) {
  const { stride, count } = meta, b = new Uint8Array(buf), out = new Int16Array(count * stride);
  if (b.length !== count * stride * 2) throw new Error("city-lod planes truncated");
  for (let f = 0; f < stride; f++) {
    const lo = f * count, hi = (stride + f) * count;
    for (const c of meta.chunks) {
      let prev = 0;
      for (let k = 0; k < c.count; k++) {
        const i = c.offset + k;
        let v = b[lo + i] | b[hi + i] << 8;
        f < 2 && (v = v + prev & 65535, prev = v);
        out[i * stride + f] = v;
      }
    }
  }
  return out.buffer;
}
const takeEarlyLod = base => { const e = earlyLod[base]; delete earlyLod[base]; return e; };
// urban.json + urban.png are shared by the ground shader and the minimap: fetched and decoded once
let urbanAssets = null, urbanAfter = Promise.resolve();
const loadUrbanAssets = () => urbanAssets ||= fetch(ht("assets/valley/urban.json"), { cache: "no-cache" }).then(r => r.json()).then(async ext => {
  const img = new Image();
  img.decoding = "async", img.src = ht("assets/valley/urban.png") + "?v=" + (ext.v || 1), await img.decode();
  return { ext, img };
});
async function at(l) {
  const k = l.replace(/^\//, ""), early = earlyData.get(k);
  if (early) return earlyData.delete(k), early;
  const e = await fetch("/" + l.replace(/^\//, ""), {
    cache: "no-cache"
  });
  if (!e.ok) throw new Error(`${l}: ${e.status}`);
  return e.json();
}
const an = "ek.quality";
class Cl {
  constructor(e, t) {
    this.profiles = e, this.renderer = t, this.samples = [], this.userChosen = !1;this.warmupUntil=performance.now()+8000;this.badWindows=0;
    let s = null;
    try {
      s = localStorage.getItem(an);
    } catch {}
    const a = new URLSearchParams(location.search).get("q");
    a && e[a] ? (this.userChosen = !0, z.set("quality", a)) : s && e[s] ? (this.userChosen = !0, z.set("quality", s)) : z.set("quality", this.detect());
  }
  detect() {
    const e = matchMedia("(pointer: coarse)").matches,
      t = Math.min(screen.width, screen.height) < 820,
      s = navigator.userAgent;
    if (e && t || innerWidth <= 600 || /Android|iPhone|iPad|Mobile/i.test(s) || navigator.maxTouchPoints > 1 && /Macintosh/.test(s)) return "mobile";
    let a = "";
    try {
      const i = this.renderer.getContext(),
        n = i.getExtension("WEBGL_debug_renderer_info");
      a = n ? i.getParameter(n.UNMASKED_RENDERER_WEBGL) : "";
    } catch {}
    return this.gpu = a, "balanced";
  }
  get profile() {
    return this.profiles[z.get("quality")];
  }
  choose(e) {
    this.userChosen = !0;
    try {
      localStorage.setItem(an, e);
    } catch {}
    z.set("quality", e);
  }
  sample(delta) {
    // A frame over 0.25 s means a hidden or minimised window (the browser throttles it), not a slow device.
    if(z.get("phase")==="loading"||performance.now()<this.warmupUntil||document.hidden||delta>.25)return;
    // Dynamic resolution: every ~45 frames trim or restore the pixel ratio a little (also when a profile was chosen).
    (this.drs||=[]).push(delta);
    if(this.drs.length>=45&&this.applyRatio){const m=this.drs.reduce((a,b)=>a+b,0)/this.drs.length,p=this.profile,max=Math.min(devicePixelRatio||1,p.pixelRatio),cur=this.ratio??max,next=nextPixelRatio(cur,Math.min(m,.2),{min:minPixelRatio(p.pixelRatio,devicePixelRatio||1),max});this.drs.length=0;if(next!==cur){this.ratio=next;this.applyRatio(next);}}
    if(this.userChosen)return;
    this.samples.push(delta);if(this.samples.length<60)return;
    const current=z.get("quality"),next=adaptiveProfile(this.samples,current,this.userChosen);this.samples.length=0;
    if(next!==current){if(++this.badWindows<2)return;this.badWindows=0;z.set("quality",next);z.emit("toast",`Switched to ${this.profiles[next].label} for smoother motion`);}else this.badWindows=0;
  }
}
const ti = {
  lat: 27.70426,
  lon: 85.30617,
  yOffset: 1.9
};
function Pl(l, e) {
  const p=geographicToRenderer(l,e);return [p.x,-p.z];
}
function yt(l, e, t = 0, s = new Vector3()) {
  return s.set(l, t, -e);
}
function Ae(l, e, t = 0, s = new Vector3()) {
  const [a, i] = Pl(l, e);
  return s.set(a, t, -i);
}
function _l([l, e, t, s]) {
  return {
    minX: l,
    maxX: t,
    minZ: -s,
    maxZ: -e
  };
}
const $ = {
    uTime: {
      value: 0
    },
    uNight: {
      value: 0
    },
    uDay: {
      value: 1
    },
    uWet: {
      value: 0
    }
  },
  nn = `
varying vec3 vWPos;
varying vec3 vWN;
`,
  El = `
{
  vec4 wp = vec4(transformed, 1.0);
  vec3 wn = objectNormal;
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    wn = mat3(instanceMatrix) * wn;
  #endif
  vWPos = (modelMatrix * wp).xyz;
  vWN = normalize(mat3(modelMatrix) * wn);
}
`,
  zl = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
`;
const SURFACE_BUMP = `
{ // relief from the surface pattern: joints, mortar and recesses read as lower, so low sun picks out every stone
  float bh = gDH * gDHk * (1.0 - smoothstep(3.0, 18.0, length(vViewPosition)));
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  float dhx = dFdx(bh), dhy = dFdy(bh);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2));
}
`;
function ys(l, e, t) {
  l.onBeforeCompile = s => {
    Object.assign(s.uniforms, $), t(s);
    const a = l.userData.detail;
    if (a) if (s.fragmentShader.includes("varying vec3 vWPos") || Vs(s), a === "bknit" || a === "bbrick") {
      const i = l.userData.bp;
      s.uniforms.uBK = {
        value: new ct(i.s, i.b ?? .5, i.m ?? .02, i.bw ?? .5)
      }, s.uniforms.uBK2 = {
        value: new ct(i.rh ?? .25, i.c1 ?? 1.05, i.c2 ?? .78, i.m1 === "MIX" ? 1 : 0)
      }, s.uniforms.uBMC = {
        value: new Vector3(...(i.mc || [.6, .58, .52]))
      }, s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
` + Dl).replace("#include <color_fragment>", `#include <color_fragment>
` + (a === "bknit" ? Fl : Ll)).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
` + Nl);
    } else s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
float gDH = 0.0; const float gDHk = ${({ pave: .006, stone: .006, brick: .004, roof: .004, asphalt: .003, earth: .004, grass: .003, wood: .002, plaster: .0015 })[a] ?? .002};`).replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 preC = max(diffuseColor.rgb, vec3(1e-3));
` + Ol[a] + `
gDH = log2(max(dot(diffuseColor.rgb / preC, vec3(0.3333)), 1e-3)); }`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
` + SURFACE_BUMP);
  }, l.customProgramCacheKey = () => e + ":" + (l.userData.detail || ""), l.userData.patched = !0, l.needsUpdate = !0;
}
let ho = {};
function Rl(l) {
  ho = l || {};
}
const Dl = `
uniform vec4 uBK; uniform vec4 uBK2; uniform vec3 uBMC;
float gBH = 0.0;
float bpp(float a, float b){ return abs(fract((a - b) / (b * 2.0)) * b * 2.0 - b); }
float knitK(float a, float b, float S){ float A = a * S, B = b * S * 1.35; float d = abs(fract(A) - 0.5);
  float h1 = bpp(d * 1.1 + B, 0.5) * 2.0, h2 = bpp(A, 0.5) * 2.0; return pow(max(h1 * h2, 1e-4), 0.6); }
float bhash(float n){ return fract(sin(n * 12.9898 + 78.233) * 43758.5453); }
`,
  Fl = `
{
  vec3 P = vec3(vWPos.x, -vWPos.z, vWPos.y), N = normalize(vec3(vWN.x, -vWN.z, vWN.y));
  float S = uBK.x; vec3 w = pow(abs(N), vec3(4.0)); float t = w.x + w.y + w.z + 1e-5;
  float h = (knitK(P.y, P.z, S) * w.x + knitK(P.x, P.z, S) * w.y + knitK(P.x, P.y, S) * w.z) / t;
  float fw = length(fwidth(P * S)); float fade = 1.0 - smoothstep(0.18, 0.5, fw);
  h = mix(0.55, h, fade);
  diffuseColor.rgb = mix(diffuseColor.rgb * 0.55, diffuseColor.rgb * 1.05, h);
  gBH = h * fade;
}
`,
  Ll = `
{
  vec3 P = vec3(vWPos.x, -vWPos.z, vWPos.y), N = normalize(vec3(vWN.x, -vWN.z, vWN.y));
  vec2 uv = (abs(N.z) < 0.5 ? vec2(P.x + P.y, P.z) : P.xy) * uBK.x;
  float bw = uBK.w, rh = uBK2.x, mo = uBK.z;
  float row = floor(uv.y / rh); float off = mod(row, 2.0) < 0.5 ? bw * 0.5 : 0.0;
  float bn = floor((uv.x + off) / bw); float x = uv.x + off - bw * bn, y = uv.y - rh * row;
  float tint = bhash(row * 157.0 + bn * 3.1);
  float md = min(min(x, y), min(bw - x, rh - y));
  float fw = max(fwidth(uv.x), fwidth(uv.y)); float fade = 1.0 - smoothstep(0.03, 0.12, fw);
  float mortar = (1.0 - smoothstep(mo - fw, mo + fw, md)) * fade + (1.0 - fade) * 0.12;
  vec3 c1 = uBK2.w > 0.5 ? vec3(uBK2.y) : diffuseColor.rgb * uBK2.y;
  vec3 c2 = diffuseColor.rgb * uBK2.z;
  vec3 bc = mix(c1, c2, mix(0.5, tint, fade));
  diffuseColor.rgb = mix(bc, uBMC, mortar);
  gBH = (1.0 - mortar) * fade;
}
`,
  Nl = `
{
  float bh = gBH * uBK.y * 0.012;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  float dhx = dFdx(bh), dhy = dFdy(bh);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
  normal = normalize(abs(det) * normal - grad);
}
`,
  ns = `
{
  vec3 dn = normalize(vWN); float dVert = 1.0 - smoothstep(0.35, 0.6, abs(dn.y));
  vec2 dDir = normalize(dn.xz + 1e-5); float dAlong = dot(vWPos.xz, vec2(-dDir.y, dDir.x));
  vec2 uvW = vec2(dAlong, vWPos.y), uvG = vWPos.xz;
  float dFade = 1.0 - smoothstep(5.0, 28.0, length(cameraPosition - vWPos));
  float det = 1.0;
`,
  os = `  diffuseColor.rgb *= det;
}
`,
  Ol = {
    earth:earthShader,stone:stoneShader,asphalt:asphaltShader,
    brick: ns + `
  vec2 b = uvW / vec2(0.024, 0.009); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), id = floor(b); vec2 w = fwidth(b) * 1.2;
  float lines = max(1.0 - smoothstep(0.07, 0.07 + w.y, f.y), 1.0 - smoothstep(0.035, 0.035 + w.x, f.x));
  float near = mix(0.84 + 0.3 * h21(id), 1.28, lines * 0.75);
  float far = 0.92 + 0.16 * vnoise(uvW * 3.0);
  det = mix(far, near, dFade * dVert) * (0.94 + 0.1 * vnoise(uvW * 0.8));
` + os,
    roof: ns + `
  vec2 b = vec2(dAlong / 0.022, vWPos.y / 0.011); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), w = fwidth(b) * 1.2;
  float sl = smoothstep(0.25, 0.4, abs(dn.y)) * (1.0 - smoothstep(0.96, 0.995, abs(dn.y)));
  float lines = max(1.0 - smoothstep(0.12, 0.12 + w.y, f.y), (1.0 - smoothstep(0.03, 0.03 + w.x, f.x)) * 0.6);
  float near = mix(0.86 + 0.26 * h21(floor(b)), 0.62, lines);
  det = mix(0.9 + 0.2 * vnoise(uvG * 2.5), near, dFade * sl) * (0.95 + 0.1 * vnoise(uvG * 0.7));
` + os,
    wood: ns + `
  float g = vnoise(vec2(dAlong * 160.0, vWPos.y * 6.0)) * 0.6 + vnoise(vec2(dAlong * 40.0, vWPos.y * 2.0)) * 0.4;
  det = mix(0.95, 0.75 + 0.45 * g, dFade);
` + os,
    pave: ns + `
  vec2 b = uvG / vec2(0.05, 0.035); b.x += step(1.0, mod(b.y, 2.0)) * 0.5;
  vec2 f = fract(b), w = fwidth(b) * 1.2;
  float lines = max(1.0 - smoothstep(0.05, 0.05 + w.y, f.y), 1.0 - smoothstep(0.035, 0.035 + w.x, f.x));
  float near = mix(0.86 + 0.24 * h21(floor(b)), 0.7, lines);
  det = mix(0.93 + 0.14 * vnoise(uvG * 2.0), near, dFade * (1.0 - dVert)) * (0.92 + 0.14 * vnoise(uvG * 0.5));
` + os,
    plaster: ns + `
  det = 0.9 + 0.1 * vnoise(uvW * 3.5) + 0.06 * vnoise(uvW * 22.0) * dFade;
  det -= 0.12 * smoothstep(0.55, 1.0, vnoise(vec2(dAlong * 28.0, vWPos.y * 1.2))) * dVert;   // rain streaks
` + os,
    grass: ns + `
  det = 0.78 + 0.3 * vnoise(uvG * 5.0) + 0.14 * vnoise(uvG * 31.0) * dFade;
` + os,
    generic: ns + `
  det = 0.93 + 0.12 * vnoise(vWPos.xz * 2.3 + vWPos.y * 3.1);
` + os
  };
function jl(l) {
  return /Water|Glass|Glow|Gold|Bronze|Flag|Cloth|Skin|Hair|Lamp|Silver|Brass|Sign|Helmet|Tire|Chrome|Metal/.test(l) ? null : /Brick/.test(l) ? "brick" : /Roof|Tin|Slate/.test(l) ? "roof" : /Wood|Bark|Pyre/.test(l) ? "wood" : /Pave|DharaFloor|Sidewalk|DurbarPave/.test(l) ? "pave" : /Grass|Forest|Park|Terrain|CityGround|Earth|RiverBank|Terraces/.test(l) ? "grass" : /Plaster|Stone|White|Cream|Facade|Concrete|Stupa|Palace|Gate|Mustard|Babar|Bishal|PaleGreen|Yellow|NHP|Dharahara|Stele/.test(l) ? "plaster" : "generic";
}
const Vs = (l, e = "") => {
    l.vertexShader = l.vertexShader.replace("#include <common>", `#include <common>
` + nn).replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
` + El), l.fragmentShader = l.fragmentShader.replace("#include <common>", `#include <common>
` + nn + `uniform float uTime; uniform float uNight; uniform float uDay; uniform float uWet;
` + zl + e);
  },
  Bl = `
  {
    float up = smoothstep(0.6, 0.95, vWN.y);
    float pud = smoothstep(0.55, 0.75, vnoise(vWPos.xz * 0.9) * 0.7 + vnoise(vWPos.xz * 3.1) * 0.3);
    float w = uWet * up;
    diffuseColor.rgb *= 1.0 - 0.38 * w - 0.15 * w * pud;
    roughnessFactor = mix(roughnessFactor, mix(0.22, 0.03, pud), w);
  }
`,
  uo = l => {
    l.fragmentShader = l.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
` + Bl);
  },
  Il = `
  {
    // old towns (three.js x, z, radius): Kathmandu, Patan, Bhaktapur (Durbar Sq./Taumadhi and Dattatreya), Thimi, Kirtipur
    vec3 ot[9] = vec3[9](vec3(5.0, -2.0, 11.0), vec3(156.0, 284.0, 12.0), vec3(1005.0, 298.0, 20.0), vec3(38.0, -24.0, 14.0),
      vec3(1045.0, 288.0, 22.0), vec3(1068.0, 281.0, 12.0), vec3(652.0, 256.0, 14.0), vec3(655.0, 226.0, 16.0), vec3(-240.0, 238.0, 22.0));
    float k = 0.0;
    for (int i = 0; i < 9; i++) k = max(k, 1.0 - smoothstep(ot[i].z * 0.8, ot[i].z, distance(vWPos.xz, ot[i].xy)));
    if (k > 0.0) {
      vec2 q = vWPos.xz * vec2(30.0, 60.0); q.x += floor(q.y) * 0.5;
      vec2 f = fract(q); float joint = max(step(f.x, 0.07), step(f.y, 0.12));
      vec3 brick = vec3(0.56, 0.33, 0.25) * (0.85 + 0.25 * h21(floor(q)));
      brick = mix(brick, vec3(0.45, 0.4, 0.36), joint);
      brick = mix(brick, vec3(0.5, 0.36, 0.3), clamp(fwidth(q.x) * 0.5, 0.0, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, brick, k);
    }
  }
`;
function Ul(l) {
  const e = /Asphalt|Street|Road/.test(l.name || "");
  ys(l, e ? "ground-road" : "ground", t => {
    Vs(t), uo(t), e && (t.fragmentShader = t.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
` + Il));
  });
}
function Gl(l, e = {}) {
  const t = !!e.lod;
  ys(l, t ? "bld-lod" : "bld", s => {
    t && (s.uniforms.uHide = e.hide, s.uniforms.uHideCount = e.hideCount), Vs(s, t ? `varying float vBase; varying float vRoof; uniform vec4 uHide[12]; uniform int uHideCount;
` : ""), t && (s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute float aBase; attribute float aRoof; varying float vBase; varying float vRoof;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vBase = aBase; vRoof = aRoof;`), s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        for (int i = 0; i < 12; i++) { if (i >= uHideCount) break; vec4 r = uHide[i];
          if (vWPos.x > r.x && vWPos.x < r.z && vWPos.z > r.y && vWPos.z < r.w) discard; }`).replace("#include <color_fragment>", `#include <color_fragment>
        if (vWN.y > 0.6) diffuseColor.rgb = mix(vec3(0.50, 0.49, 0.46), vec3(0.50, 0.24, 0.17), vRoof) * (0.85 + 0.3 * h21(floor(vWPos.xz * 3.0)));`)), s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      {
        diffuseColor.rgb *= 1.0 - 0.14 * uWet;
        float gy = ${t ? "vBase" : "0.0"};
        float ly = vWPos.y - gy;
        float wall = 1.0 - smoothstep(0.25, 0.45, abs(vWN.y));
        vec2 dirXZ = normalize(vWN.xz + 1e-5);
        float along = dot(vWPos.xz, vec2(-dirXZ.y, dirXZ.x));
        vec2 cellSize = vec2(0.36, 0.42);
        vec2 q = vec2(along, ly - 0.12) / cellSize;
        vec2 cell = floor(q); vec2 f = fract(q);
        float win = step(0.22, f.x) * step(f.x, 0.78) * step(0.30, f.y) * step(f.y, 0.82);
        win *= wall * step(0.30, ly);
        float r = h21(cell + floor(vWPos.xz * 0.05) * 17.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.38 + vec3(0.02, 0.03, 0.04), win * 0.75 * uDay);
        float lit = step(0.74, r) * win;
        vec3 warm = mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.85, 0.6), h21(cell * 3.1));
        totalEmissiveRadiance += warm * lit * uNight * (1.3 + 1.4 * h21(cell + 7.0));
        float shop = wall * (1.0 - smoothstep(0.05, 0.32, ly)) * step(0.02, ly);
        totalEmissiveRadiance += vec3(1.0, 0.7, 0.4) * shop * uNight * 0.55 * step(0.35, h21(floor(vec2(along * 1.4, 0.0))));
      }
    `);
  });
}
function Hl(l) {
  ys(l, "lmk", e => {
    Vs(e), e.fragmentShader = e.fragmentShader.replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      {
        float up = 1.0 - smoothstep(0.0, 5.5, vWPos.y);
        float side = 0.55 + 0.45 * (1.0 - abs(vWN.y));
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * up * side * uNight * 1.8;
      }
    `);
  });
}
function na(l, e = 3) {
  const t = l.emissive ? l.emissive.clone() : new Color(0, 0, 0);
  t.getHex() === 0 && t.set(16761466), l.emissive = t, ys(l, "glow" + e, s => {
    Vs(s), s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 totalEmissiveRadiance *= uNight * ${e.toFixed(1)};`);
  });
}
function ql(l) {
  l.side = nt, ys(l, "flag", e => {
    e.vertexShader = e.vertexShader.replace("#include <common>", `#include <common>
uniform float uTime;`).replace("#include <begin_vertex>", `
        #include <begin_vertex>
        // zone meshes are quantized: local units are scaled by the node transform, so the
        // flutter offset is defined in world units and converted back into local space
        vec4 wp0 = modelMatrix * vec4(position, 1.0);
        float ph = wp0.x * 3.1 + wp0.z * 2.3;
        vec3 wDisp = vec3(sin(uTime * 3.7 + ph * 1.3) * 0.006, sin(uTime * 5.0 + ph) * 0.008, 0.0);
        transformed += inverse(mat3(modelMatrix)) * wDisp;
      `);
  });
}
function Wl(l, e) {
  l.color.set(16777215);
  const t = {
    uHole: {
      value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new ct())
    },
    uHoleCount: {
      value: 0
    },
    uUrbanTex: {
      value: null
    },
    uUrbanBox: {
      value: new ct(0, 0, 1, 1)
    },
    uUrbanOn: {
      value: 0
    }
  };
  return ys(l, "terrain", s => {
    s.uniforms.uUrban = {
      value: e
    }, s.uniforms.uHole = t.uHole, s.uniforms.uHoleCount = t.uHoleCount, s.uniforms.uUrbanTex = t.uUrbanTex, s.uniforms.uUrbanBox = t.uUrbanBox, s.uniforms.uUrbanOn = t.uUrbanOn, Vs(s, `uniform vec4 uUrban[${e.length}];
uniform vec4 uHole[8]; uniform int uHoleCount;
uniform sampler2D uUrbanTex; uniform vec4 uUrbanBox; uniform float uUrbanOn;
`), s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      for (int i = 0; i < 8; i++) { if (i >= uHoleCount) break; vec4 r = uHole[i];
        if (vWPos.x > r.x && vWPos.x < r.z && vWPos.z > r.y && vWPos.z < r.w) discard; }
      {
        float h = vWPos.y;
        float slope = 1.0 - clamp(vWN.y, 0.0, 1.0);
        float n1 = vnoise(vWPos.xz * 0.018);
        float n2 = vnoise(vWPos.xz * 0.11);
        vec3 fields  = mix(vec3(0.33, 0.40, 0.17), vec3(0.47, 0.44, 0.24), n1);
        fields = mix(fields, fields * vec3(1.12, 1.05, 0.85), step(0.55, n2) * 0.5);
        vec3 forest = mix(vec3(0.10, 0.19, 0.09), vec3(0.16, 0.24, 0.12), n2);
        vec3 rock   = vec3(0.36, 0.33, 0.29);
        vec3 c = mix(fields, forest, smoothstep(10.0, 34.0, h + n1 * 10.0));
        c = mix(c, rock, smoothstep(0.62, 0.86, slope));
        float u = 0.0;
        if (uUrbanOn > 0.5) {
          // the real built-up ground: packed earth, concrete and brick dust under and between the houses
          vec2 uv = (vWPos.xz - uUrbanBox.xy) / (uUrbanBox.zw - uUrbanBox.xy);
          u = texture2D(uUrbanTex, uv).r;
          u = smoothstep(0.14, 0.75, u + (vnoise(vWPos.xz * 0.35) - 0.5) * 0.25);
          vec3 ground = mix(vec3(0.56, 0.52, 0.47), vec3(0.47, 0.44, 0.40), vnoise(vWPos.xz * 0.6));
          ground = mix(ground, vec3(0.58, 0.45, 0.36), step(0.7, vnoise(vWPos.xz * 1.3)) * 0.35);
          ground = mix(ground, fields * 0.9, step(0.8, vnoise(vWPos.xz * 0.8 + 3.0)) * 0.6);   // kitchen gardens and plots
          c = mix(c, ground, u * 0.9);
        } else {
          for (int i = 0; i < ${e.length}; i++) {
            float d = distance(vWPos.xz, uUrban[i].xy);
            float edge = vnoise(vWPos.xz * 0.012 + float(i) * 7.0) * 0.8 + vnoise(vWPos.xz * 0.05) * 0.35;
            u = max(u, (1.0 - smoothstep(uUrban[i].z * 0.25, uUrban[i].z * 1.1, d * (0.75 + edge))) * uUrban[i].w);
          }
          u *= 1.0 - smoothstep(8.0, 22.0, h);
          vec2 blk = fract(vWPos.xz / vec2(2.6, 2.2) + vnoise(vWPos.xz * 0.05) * 0.6);
          float street = 1.0 - step(0.12, blk.x) * step(0.12, blk.y);
          vec3 roofs = mix(vec3(0.64, 0.57, 0.50), vec3(0.47, 0.40, 0.35), vnoise(vWPos.xz * 0.9));
          roofs = mix(roofs, vec3(0.70, 0.40, 0.30), step(0.82, vnoise(vWPos.xz * 1.7)) * 0.6);
          vec3 city = mix(roofs, vec3(0.30, 0.29, 0.28), street * 0.8);
          c = mix(c, city, u * 0.85);
        }
        diffuseColor.rgb = c * (1.0 - 0.25 * uWet);
      }
    `), uo(s), s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      {
        float u = 0.0;
        if (uUrbanOn > 0.5) u = texture2D(uUrbanTex, (vWPos.xz - uUrbanBox.xy) / (uUrbanBox.zw - uUrbanBox.xy)).r * 0.5;
        else for (int i = 0; i < ${e.length}; i++) {
          float d = distance(vWPos.xz, uUrban[i].xy);
          u = max(u, (1.0 - smoothstep(uUrban[i].z * 0.5, uUrban[i].z, d)) * uUrban[i].w);
        }
        float sparkle = step(0.93, h21(floor(vWPos.xz * 2.2)));
        totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * sparkle * u * uNight * 1.4 * (1.0 - smoothstep(8.0, 20.0, vWPos.y));
      }
    `);
  }), t;
}
const Vl = /^W_(Fill_|Knit_WaterTank|Roof_Solar|Roof_Steel|Roof_Rail)/;
function Kl(l) {
  const e = new WeakSet(),
    t = [];
  l.traverse(s => {
    if (!s.isMesh) return;
    if ((s.parent?.name || s.name).startsWith("buildings") && [].concat(s.material).every(o => Vl.test(o.name || ""))) {
      t.push(s);
      return;
    }
    const a = (s.parent?.name || s.name).split("_r")[0];
    s.userData.category = a, s.castShadow = a === "buildings" || a === "landmarks" || a === "detail", s.receiveShadow = !0;
    const n = (Array.isArray(s.material) ? s.material : [s.material]).map(o => {
      if (e.has(o)) return o;
      e.add(o), o.flatShading = !1, o.envMapIntensity = .6;
      const r = o.name || "",
        c = ho[r.replace(/^W_/, "")],physical=naturalSurface(r);
      return physical ? (o.userData.detail=physical==='plain'?null:physical,delete o.userData.bp,o.roughness=Math.max(o.roughness,physical==='plain'?.1:.85)) : c ? (o.userData.detail = c.k === "brick" ? "bbrick" : "bknit", o.userData.bp = c) : o.userData.detail = jl(r), /Lamp_Glow|Glow|Fountain_Jet/.test(r) ? na(o, 4) : /Glass_Window/.test(r) ? na(o, 1.5) : /Knit_Flag/.test(r) ? ql(o) : a === "buildings" && !/Roof|Solar|Rail|WaterTank|Steel/.test(r) ? Gl(o) : a === "landmarks" && !/Water|Asphalt|Sidewalk|Grass|Pave|Floor/.test(r) ? Hl(o) : (a === "ground" || /Asphalt|Pave|Sidewalk|Street|Floor/.test(r)) && Ul(o), /Water/.test(r) && (o.roughness = .12, o.metalness = 0, /Glow/.test(r) || (o.emissive?.setRGB(.05, .075, .11), na(o, 1.6))), o.userData.detail && !o.userData.patched && ys(o, "det", () => {}), /Gold|Bronze/.test(r) && (o.metalness = .55, o.roughness = .32, /Gold/.test(r) && (o.color.setRGB(.95, .66, .18), o.emissive?.setRGB(.16, .09, 0))), o;
    });
    s.material = Array.isArray(s.material) ? n : n[0];
  });
  for (const s of t) {
    s.parent.remove(s), s.geometry.dispose();
    for (const a of [].concat(s.material)) a.dispose();
  }
}
function $l(l) {
  const e = new WeakSet();
  l.traverse(t => {
    if (t.isMesh) {
      t.userData.category = "landmarks", t.userData.hero = !0, t.castShadow = !0, t.receiveShadow = !0;
      for (const s of [].concat(t.material)) {
        if (e.has(s)) continue;
        e.add(s);
        const a = s.name || "";
        s.envMapIntensity = 1, s.transparent && !/Glass/.test(a) && (s.transparent = !1, s.depthWrite = !0, s.alphaTest = /hair|braid|bun|brow|lash/i.test(a) ? .4 : 0, s.alphaTest && (s.side = nt)), /Lamp_Glow|Glow/.test(a) ? na(s, 4) : /Glass_Window/.test(a) && na(s, 1.5), s.map && (s.map.anisotropy = 8);
      }
    }
  });
}
class da extends E {
  constructor() {
    const e = da.SkyShader,
      t = new ae({
        name: e.name,
        uniforms: pt.clone(e.uniforms),
        vertexShader: e.vertexShader,
        fragmentShader: e.fragmentShader,
        side: Zn,
        depthWrite: !1
      });
    super(new B(1, 1, 1), t), this.isSky = !0;
  }
}
da.SkyShader = {
  name: "SkyShader",
  uniforms: {
    turbidity: {
      value: 2
    },
    rayleigh: {
      value: 1
    },
    mieCoefficient: {
      value: .005
    },
    mieDirectionalG: {
      value: .8
    },
    sunPosition: {
      value: new Vector3()
    },
    up: {
      value: new Vector3(0, 1, 0)
    }
  },
  vertexShader: `
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;
		uniform vec3 up;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calcuation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( dot( vSunDirection, up ) );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorbtion + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,
  fragmentShader: `
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform vec3 up;

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
			L0 += ( vSunE * 19000.0 * Fex ) * sundisk;

			vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

			vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );

			gl_FragColor = vec4( retColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`
};
const Js = (l, e, t) => {
    const s = Math.min(1, Math.max(0, (t - l) / (e - l)));
    return s * s * (3 - 2 * s);
  },
  Lt = l => new Color(l);
class Xl {
  constructor(e, t, s, a) {
    this.renderer = e, this.scene = t, this.camera = s, this.U = a, this.sunDir = new Vector3(), this.lastEnvTime = -1, this.lastEnvCloud = -1, this.cloud = 0, this.flash = 0, this.cStorm = new Color("#7d848c"), this.cStormNight = new Color("#0a0d12"), this.sky = new da(), this.sky.scale.setScalar(2e4);
    const i = this.sky.material.uniforms;
    i.turbidity.value = 5.5, i.rayleigh.value = 1.4, i.mieCoefficient.value = .006, i.mieDirectionalG.value = .86, t.add(this.sky), this.sun = new ui(16777215, 3), this.sun.castShadow = !1, this.sun.shadow.bias = -4e-4, this.sun.shadow.normalBias = .02;
    const n = this.sun.shadow.camera;
    n.left = -90, n.right = 90, n.top = 90, n.bottom = -90, n.near = 1, n.far = 900, t.add(this.sun, this.sun.target), this.moon = new ui(9414911, 0), t.add(this.moon, this.moon.target), this.hemi = new fr(13623551, 7035461, 1), t.add(this.hemi), t.fog = new pr(12568784, 35e-5);
    const o = 2600,
      r = new Float32Array(o * 3);
    for (let h = 0; h < o; h++) {
      const d = Math.random(),
        f = Math.random() * .92 + .08,
        u = d * Math.PI * 2,
        p = Math.acos(1 - f);
      r.set([Math.sin(p) * Math.cos(u) * 9e3, Math.cos(p) * 9e3, Math.sin(p) * Math.sin(u) * 9e3], h * 3);
    }
    const c = new J();
    c.setAttribute("position", new H(r, 3)), this.starMat = new $n({
      color: 16777215,
      size: 1.6,
      sizeAttenuation: !1,
      transparent: !0,
      opacity: 0,
      depthWrite: !1,
      fog: !1
    }), this.stars = new Ee(c, this.starMat), this.stars.frustumCulled = !1, this.stars.renderOrder = -1, t.add(this.stars), this.pmrem = new mr(e), this.envScene = new Jn(), this.envSky = new da(), this.envSky.scale.setScalar(1e3), this.envScene.add(this.envSky), this.cDayFog = Lt("#c4ccd2"), this.cDuskFog = Lt("#d9a27a"), this.cNightFog = Lt("#0b1020"), this.cSunWarm = Lt("#ffb070"), this.cSunNoon = Lt("#fff4e6"), this.cHemiDay = Lt("#cfe0ff"), this.cHemiNight = Lt("#25304d"), this.cGroundDay = Lt("#7a6650"), this.cGroundNight = Lt("#141210"), this.tmp = new Color();
  }
  setQuality(e) {
    this.sun.castShadow = e.shadows > 0, e.shadows > 0 && (this.sun.shadow.mapSize.set(e.shadows, e.shadows), this.sun.shadow.map && (this.sun.shadow.map.dispose(), this.sun.shadow.map = null)), this.useEnv = e.envMap, e.envMap || (this.scene.environment = null), this.lastEnvTime = -1;
  }
  update(e, t) {
    const s = z.get("time"),
      a = (s - .25) * Math.PI * 2,
      i = Math.sin(a) * ue.degToRad(64),
      n = ue.degToRad(90 + (s - .25) * 360);
    this.sunDir.set(Math.sin(n) * Math.cos(i), Math.sin(i), -Math.cos(n) * Math.cos(i)).normalize();
    const o = this.sunDir.y,
      r = Js(-.08, .2, o),
      c = Math.max(0, 1 - Math.abs(o - .02) / .22) * Js(-.2, -.02, o),
      h = 1 - Js(-.16, .04, o);
    this.U.uNight.value = h, this.U.uDay.value = r;
    const d = this.sky.material.uniforms;
    d.sunPosition.value.copy(this.sunDir);
    const f = this.cloud;
    d.rayleigh.value = (.6 + 1.2 * r + c * 1.5) * (1 - .7 * f), d.turbidity.value = 4 + c * 6 + f * 14, d.mieCoefficient.value = .006 + f * .03, this.sky.visible = h < .995;
    const u = t || new Vector3();
    this.sun.intensity = 2.3 * r * (1 - .85 * f), this.sun.color.copy(this.cSunNoon).lerp(this.cSunWarm, Math.min(1, c * 1.3 + (1 - Js(.05, .45, o)) * .6)), this.sun.position.copy(u).addScaledVector(this.sunDir, 400), this.sun.target.position.copy(u);
    // at street level the shadow map covers ~85 m around you (about 8 cm per shadow texel) so shadows are crisp
    this.streetMix = (this.streetMix ?? 0) + ((this.street ? 1 : 0) - (this.streetMix ?? 0)) * Math.min(1, e * 2);
    const p = this.street ? 3.6 : ue.clamp(this.camera.position.distanceTo(u) * 1.3 + 9, 14, 90),
      m = this.sun.shadow.camera;
    Math.abs(p - m.right) / m.right > .08 && (m.left = -p, m.right = p, m.top = p, m.bottom = -p, m.updateProjectionMatrix(), this.sun.shadow.normalBias = Math.max(.012, 5 * p / (this.sun.shadow.mapSize.x || 2048))), this.moon.intensity = .35 * h, this.moon.position.copy(u).add(new Vector3(-.4, .8, .3).multiplyScalar(400)), this.moon.target.position.copy(u);
    const g = r * (1 - Js(.15, .55, o));
    if (this.lowSun = g, this.hemi.intensity = (.2 + .5 * r + .45 * g) * (1 + .25 * f) + this.flash * 4, this.hemi.color.copy(this.cHemiNight).lerp(this.cHemiDay, r).lerp(this.cHemiStreet || (this.cHemiStreet = new Color("#efe6d6")), .55 * (this.streetMix || 0) * r), this.hemi.groundColor.copy(this.cGroundNight).lerp(this.cGroundDay, r).lerp(this.cGroundStreet || (this.cGroundStreet = new Color("#b8a184")), .6 * (this.streetMix || 0) * r), this.hemi.intensity *= 1 + .9 * (this.streetMix || 0) * r, this.hemi.intensity += .5 * (this.streetMix || 0) * h, this.hemi.color.lerp(this.cHemiStreetNight || (this.cHemiStreetNight = new Color("#ffcf9a")), .6 * (this.streetMix || 0) * h), this.hemi.groundColor.lerp(this.cHemiStreetNight, .5 * (this.streetMix || 0) * h), this.tmp.copy(this.cNightFog).lerp(this.cDayFog, r).lerp(this.cDuskFog, c * .75), this.tmp.lerp(this.cStormNight.clone().lerp(this.cStorm, r), f * .85), this.flash > 0 && this.tmp.lerp(this.cHemiDay, this.flash * .6), this.scene.fog.color.copy(this.tmp), this.scene.fog.density = 8e-4 + 2e-4 * h + 25e-5 * c + .0011 * f, this.renderer.toneMappingExposure = .5 + .12 * (this.streetMix || 0) * (1 - h) + .25 * h, this.starMat.opacity = h * .95, this.stars.position.copy(this.camera.position), this.useEnv && (Math.abs(s - this.lastEnvTime) > .012 || Math.abs(f - this.lastEnvCloud) > .1)) {
      this.lastEnvTime = s, this.lastEnvCloud = f;
      const b = this.envSky.material.uniforms;
      for (const v of ["sunPosition", "rayleigh", "turbidity", "mieCoefficient", "mieDirectionalG"]) b[v].value.copy ? b[v].value.copy(d[v].value) : b[v].value = d[v].value;
      this.envRT && this.envRT.dispose(), this.envRT = this.pmrem.fromScene(this.envScene, 0, 1, 2e3), this.scene.environment = this.envRT.texture, this.envBase = (.1 + .36 * r + .7 * (this.lowSun || 0)) * (1 - .4 * f) + .15 * f;
    }
    // on foot, shade is filled more by warm bounce light (hemisphere) and less by the blue sky environment
    this.envBase !== void 0 && this.scene.environment && (this.scene.environmentIntensity = this.envBase * (1 - .5 * (this.streetMix || 0) * r));
    return {
      day: r,
      dusk: c,
      night: h,
      cloud: f,
      sunDir: this.sunDir
    };
  }
}
const Ql = [[27.712, 85.318, 330, 1], [27.668, 85.322, 220, 1], [27.722, 85.362, 150, .9], [27.68, 85.385, 140, .8], [27.673, 85.427, 110, .9], [27.678, 85.278, 90, .8], [27.695, 85.284, 120, .8], [27.744, 85.33, 160, .6], [27.735, 85.3, 110, .6]];
class Yl {
  constructor(e) {
    this.scene = e, this.group = new oe(), this.group.name = "terrain", e.add(this.group);
  }
  async load(e) {
    const s = (await Hs(e)).scene;
    s.updateMatrixWorld(!0);
    const a = Ql.map(([i, n, o, r]) => {
      const c = Ae(i, n);
      return new ct(c.x, c.z, o, r);
    });
    return s.traverse(i => {
      i.isMesh && (i.receiveShadow = !0, this.holeU = Wl(i.material, a), i.material.roughness = 1, i.material.metalness = 0, this.mesh = i);
    }), this.group.add(s), this.buildHeightGrid(), this.loadUrban(), this;
  }
  async loadUrban() {
    await urbanAfter.catch(() => {});   // the ground texture follows city-lod (see prefetchLod)
    try {
      const { ext: e, img } = await loadUrbanAssets(),
        t = new Ar.Texture(img);
      t.flipY = !1, t.colorSpace = br, t.minFilter = Ti, t.magFilter = La, t.wrapS = t.wrapT = Kn, t.anisotropy = 4, t.needsUpdate = !0, this.holeU.uUrbanTex.value = t, this.holeU.uUrbanBox.value.set(e.x0, e.z0, e.x1, e.z1), this.holeU.uUrbanOn.value = 1;
    } catch (e) {
      console.info("urban ground mask skipped", e?.message);
    }
  }
  buildHeightGrid(e = 384) {
    const t = this.mesh.geometry,
      s = this.mesh.matrixWorld,
      a = t.attributes.position,
      i = t.index,
      n = new ki().setFromBufferAttribute(a).applyMatrix4(s);
    this.box = n;
    const o = e,
      r = e,
      c = new Float32Array(o * r).fill(NaN),
      h = (n.max.x - n.min.x) / (o - 1),
      d = (n.max.z - n.min.z) / (r - 1),
      f = new Vector3(),
      u = new Vector3(),
      p = new Vector3(),
      m = i ? i.count / 3 : a.count / 3;
    for (let g = 0; g < m; g++) {
      const b = i ? i.getX(g * 3) : g * 3,
        v = i ? i.getX(g * 3 + 1) : g * 3 + 1,
        x = i ? i.getX(g * 3 + 2) : g * 3 + 2;
      f.fromBufferAttribute(a, b).applyMatrix4(s), u.fromBufferAttribute(a, v).applyMatrix4(s), p.fromBufferAttribute(a, x).applyMatrix4(s);
      const w = Math.max(0, Math.floor((Math.min(f.x, u.x, p.x) - n.min.x) / h)),
        S = Math.min(o - 1, Math.ceil((Math.max(f.x, u.x, p.x) - n.min.x) / h)),
        A = Math.max(0, Math.floor((Math.min(f.z, u.z, p.z) - n.min.z) / d)),
        C = Math.min(r - 1, Math.ceil((Math.max(f.z, u.z, p.z) - n.min.z) / d)),
        D = (u.z - p.z) * (f.x - p.x) + (p.x - u.x) * (f.z - p.z);
      if (!(Math.abs(D) < 1e-9)) for (let R = A; R <= C; R++) {
        const F = n.min.z + R * d;
        for (let N = w; N <= S; N++) {
          const W = n.min.x + N * h,
            K = ((u.z - p.z) * (W - p.x) + (p.x - u.x) * (F - p.z)) / D,
            Q = ((p.z - f.z) * (W - p.x) + (f.x - p.x) * (F - p.z)) / D,
            xe = 1 - K - Q;
          K < -1e-4 || Q < -1e-4 || xe < -1e-4 || (c[R * o + N] = K * f.y + Q * u.y + xe * p.y);
        }
      }
    }
    for (let g = 0; g < c.length; g++) Number.isNaN(c[g]) && (c[g] = 0);
    Object.assign(this, {
      grid: c,
      W: o,
      H: r,
      sx: h,
      sz: d
    });
  }
  addPatch(e, t) {
    const s = atob(t.h),
      a = new ArrayBuffer(s.length),
      i = new Uint8Array(a);
    for (let h = 0; h < s.length; h++) i[h] = s.charCodeAt(h);
    const [n, o, r, c] = t.rect_blender;
    this.patches = (this.patches || []).filter(h => h.id !== e), this.patches.push({
      id: e,
      x0: n,
      y0: o,
      x1: r,
      y1: c,
      step: t.step,
      nx: t.nx,
      ny: t.ny,
      h: new Int16Array(a),
      scale: t.scale
    }), this.updateHoles();
  }
  removePatch(e) {
    this.patches = (this.patches || []).filter(t => t.id !== e), this.updateHoles();
  }
  updateHoles() {
    const e = this.holeU;
    if (!e) return;
    const t = (this.patches || []).slice(0, 8);
    t.forEach((s, a) => e.uHole.value[a].set(s.x0 + .05, -s.y1 + .05, s.x1 - .05, -s.y0 - .05)), e.uHoleCount.value = t.length;
  }
  patchAt(e, t) {
    if (!this.patches) return null;
    const s = e,
      a = -t;
    for (const i of this.patches) {
      if (s < i.x0 || s > i.x1 || a < i.y0 || a > i.y1) continue;
      const n = (s - i.x0) / i.step,
        o = (a - i.y0) / i.step,
        r = Math.min(Math.floor(n), i.nx - 2),
        c = Math.min(Math.floor(o), i.ny - 2),
        h = n - r,
        d = o - c,
        f = i.h,
        u = i.nx;
      return ((f[c * u + r] * (1 - h) + f[c * u + r + 1] * h) * (1 - d) + (f[(c + 1) * u + r] * (1 - h) + f[(c + 1) * u + r + 1] * h) * d) * i.scale;
    }
    return null;
  }
  heightAt(e, t) {
    if (this.patches && this.patches.length) {
      const u = this.patchAt(e, t);
      if (u !== null) return u;
    }
    if (!this.grid) return 0;
    const s = (e - this.box.min.x) / this.sx,
      a = (t - this.box.min.z) / this.sz;
    if (s < 0 || a < 0 || s > this.W - 1 || a > this.H - 1) return 0;
    const i = Math.floor(s),
      n = Math.floor(a),
      o = Math.min(i + 1, this.W - 1),
      r = Math.min(n + 1, this.H - 1),
      c = s - i,
      h = a - n,
      d = this.grid,
      f = this.W;
    return (d[n * f + i] * (1 - c) + d[n * f + o] * c) * (1 - h) + (d[r * f + i] * (1 - c) + d[r * f + o] * c) * h;
  }
}
class Zl {
  constructor(e, t) {
    this.scene = e, this.zones = t.zones.map(s => ({
      ...s,
      rect: _l(s.bbox_blender),
      state: "idle",
      root: null
    })), this.heroes = t.heroes || [], this.group = new oe(), this.group.name = "zones", e.add(this.group), this.queue=new AssetQueue(2), this.loadRadius = 320, this.unloadRadius = 460, this.prev = null, this.vel = new Vector3(), this.pred = new Vector3(), this.timer = 0;
  }
  setQuality(e) {
    this.loadRadius = e.loadRadius, this.unloadRadius = e.unloadRadius, this.boostMax = e.altitudeBoost ?? 400;
  }
  dist(e, t) {
    const s = Math.max(e.minX - t.x, 0, t.x - e.maxX),
      a = Math.max(e.minZ - t.z, 0, t.z - e.maxZ);
    return Math.hypot(s, a);
  }
  zoneAt(e) {
    return this.zones.find(t => this.dist(t.rect, e) === 0) || null;
  }
  update(e, t, s) {
    if(this.nightFixtures)for(const fixture of [...this.nightFixtures]){if(fixture.zone.root!==fixture.root){this.nightFixtures.delete(fixture);continue;}fixture.light.visible=$.uNight.value>.05;fixture.light.intensity=3.0*$.uNight.value;}
    if (this.prev && this.vel.lerp(t.clone().sub(this.prev).divideScalar(Math.max(e, .001)), .1), this.prev = t.clone(), this.timer -= e, this.timer > 0) return;
    this.timer = .5, this.pred.copy(t).addScaledVector(this.vel, 2.5);
    const a = Math.min(s * .6, this.boostMax ?? 400);
    for (const i of [...this.zones].sort((a,b)=>this.dist(a.rect,t)-this.dist(b.rect,t))) {
      if (!i.url) continue;
      const n = Math.min(this.dist(i.rect, t), this.dist(i.rect, this.pred));
      i.wanted=n<this.unloadRadius+a;
      i.state === "idle" && n < this.loadRadius + a ? this.load(i) : i.state === "loaded" && n > this.unloadRadius + a && this.unload(i);
    }
  }
  load(e) {
    if(e.promise)return e.promise;
    e.state="queued";
    e.promise=this.queue.add(()=>this.loadNow(e),this.prev?this.dist(e.rect,this.prev):0).finally(()=>{e.promise=null;});
    return e.promise;
  }
  async loadNow(e) {
    if(e.wanted===false){e.state="idle";return;}
    e.state = "loading", z.emit("zone:loading", e);
    const lap = stepTimer("zone:" + e.id);
    try {
      const t = await Hs(e.url + (e.bytes ? `?v=${e.bytes}` : ""));
      lap("fetch+parse");
      if (e.state !== "loading") return;
      if (e.root = t.scene, e.root.name = "zone:" + e.id, e.anchor) {
        const s = Ae(e.anchor[0], e.anchor[1]);
        s.y = this.terrain ? this.terrain.heightAt(s.x, s.z) : 0, e.root.position.copy(s);
      }
      if (e.relief && this.terrain) try {
        e.reliefData = await at(e.relief);
      } catch (s) {
        console.warn("relief", s);
      }
      lap("relief");
      if (Kl(e.root), lap("materials"), cleanHeritageGround(e.root, e.id), stripCrudeLandmarks(e.root, e.id), polishHeritage(e.root), lap("ground+polish"), e.anchor && (e.bytes || 0) < 1e6) {
        const s = new ki();
        e.root.updateMatrixWorld(!0), e.root.traverse(a => {
          a.isMesh && a.userData.category === "landmarks" && s.expandByObject(a);
        }), s.isEmpty() || (e.hideRect = {
          minX: s.min.x - 2,
          maxX: s.max.x + 2,
          minZ: s.min.z - 2,
          maxZ: s.max.z + 2
        });
      }
      if(e.id==="pashupatinath")refineRiversideRoofs(Ar,e.root);
      refineSiteMaterials(e.root,e.id);finishHeritagePaving(e.root,e.id);lap("site materials");
      if(this.prepare)await this.prepare(e.root);lap("prepare (textures+shaders)");
      if(e.reliefData&&this.terrain)this.terrain.addPatch(e.id,e.reliefData);lap("terrain patch");
      this.group.add(e.root), e.state = "loaded", z.emit("zone:loaded", e);lap("loaded listeners");
      for (const s of this.heroes) s.zone === e.id && this.loadHero(e, s);
    } catch (t) {
      if(e.root){disposeAsset(e.root);e.root=null;}
      console.warn("zone load failed", e.id, t), z.emit("asset:error",{kind:"zone",id:e.id,message:String(t.message||t)}), e.state = "idle";
    }
  }
  // heroes wait for the first interactive frame (heroGate); the zone model stands in until the detailed landmark arrives
  loadHero(e,t){return (this.heroGate||Promise.resolve()).then(()=>this.queue.add(()=>this.loadHeroNow(e,t),this.prev?this.dist(e.rect,this.prev)-1:-1));}
  async loadHeroNow(e, t) {
    if(!e.root||e.state!=="loaded")return;
    const lap = stepTimer("hero:" + t.id);
    try {
      const s = e.root,
        a = await Hs(t.url + (t.bytes ? `?v=${t.bytes}` : ""));
      lap("fetch+parse");
      if (e.root !== s){disposeAsset(a.scene);return;}
      if(t.id==="durbar"&&a.scene.getObjectByName("GaddiBaithak_New")){
        try{
          const replacement=await Hs("assets/valley/gaddi-baithak.glb");
          if(e.root!==s){disposeAsset(a.scene);disposeAsset(replacement.scene);return;}
          const original=a.scene.getObjectByName("GaddiBaithak_New");
          if(original){disposeAsset(original);a.scene.add(replacement.scene);}
        }catch(error){console.warn("Gaddi Baithak replacement unavailable; retaining existing model",error);}
      }
      t.id==="majudega"&&refineMajuPinnacle(a.scene);
      a.scene.name = "hero:" + t.id; lap("replacements"); $l(a.scene);lap("materials");cleanHeritageGround(a.scene,e.id);polishHeritage(a.scene);lap("ground+polish");
      if(e.id==="pashupatinath"){
        refinePashupati(a.scene);refineRiversideRoofs(Ar,a.scene);
        try{const detail=await Hs("assets/valley/nandi-detail.glb");if(!refineNandi(a.scene,detail.scene))disposeAsset(detail.scene);}
        catch(error){console.warn("Nandi detail unavailable; retaining the existing sculpture",error);}
      }
      lap("pashupati detail");refineGuardians(a.scene,e.id);refineVajra(a.scene,e.id);refineShrineCaps(a.scene,e.id);lap("guardians+vajra+caps");
      refineSiteMaterials(a.scene,e.id);finishHeritagePaving(a.scene,e.id);lap("site materials");
      const flood=e.id==="changunarayan"?(await loadNightFixtures()).createChanguNightLight(Ar,a.scene,e.id):null;if(flood){this.nightFixtures||=new Set();this.nightFixtures.add({light:flood,zone:e,root:s});}
      if(this.prepare)await this.prepare(a.scene);lap("prepare (textures+shaders)");
      if(e.root!==s){disposeAsset(a.scene);return;}
      s.add(a.scene);queueMicrotask(()=>lap("added"));z.emit("hero:loaded", {
        zone: e,
        hero: t,
        root: a.scene
      });
    } catch (s) {
      console.warn("hero load failed", t.id, s),z.emit("asset:error",{kind:"hero",id:t.id,message:String(s.message||s)});
    }
  }
  unload(e) {
    if (!e.root) {
      e.state = "idle";
      return;
    }
    disposeAsset(e.root), e.root = null, e.state = "idle", e.relief && this.terrain && this.terrain.removePatch(e.id), z.emit("zone:unloaded", e);
  }
  async ensure(e) {
    const t = this.zones.find(s => s.id === e);
    if(t&&t.url){t.wanted=true;if(t.state==="idle")await this.load(t);else if(t.promise)await t.promise;}return t;
  }
  loadedRects() {
    return this.zones.filter(e => e.state === "loaded").map(e => {
      if (e.hideRect) return e.hideRect;
      if (!e.anchor || !e.root) return e.rect;
      const t = e.root.position,
        s = 7;
      return {
        minX: t.x - s,
        maxX: t.x + s,
        minZ: t.z - s,
        maxZ: t.z + s
      };
    });
  }
  loadedMeshes(e) {
    const t = [];
    for (const s of this.zones) s.root && s.root.traverse(a => {
      a.isMesh && (!e || a.userData.category === e) && t.push(a);
    });
    return t;
  }
}
class Jl {
  constructor(e, t) {
    this.scene = e, this.terrain = t, this.zones = new Map(), this.density = 1, this.mat = new ae({
      uniforms: {
        uNight: $.uNight,
        uScale: {
          value: innerHeight * .5
        }
      },
      vertexShader: `
        uniform float uScale; attribute float aSeed; varying float vSeed;
        void main(){ vSeed = aSeed; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.9 / -mv.z, 1.0, 34.0); }`,
      fragmentShader: `
        uniform float uNight; varying float vSeed;
        void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.18, 0.0, d); float halo = smoothstep(0.5, 0.0, d) * 0.35;
          vec3 c = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.88, 0.7), step(0.7, vSeed));
          gl_FragColor = vec4(c * (core * 3.0 + halo), (core + halo) * uNight); }`,
      transparent: !0,
      depthWrite: !1,
      blending: $e
    });
  }
  // re-place lamps once district ground heights are known (the opening district loads before collision exists)
  refreshHeights() {
    this.removing = !0;
    for (const [id, args] of [...(this.zoneArgs || [])]) this.zones.has(id) && (this.removeZone(id), this.addZone(id, ...args));
    this.removing = !1;
  }
  addZone(e, t, s = 1) {
    (this.zoneArgs || (this.zoneArgs = new Map())).set(e, [t, s]);
    const a = [],
      i = [],
      lamps = [];
    for (const r of t.roads.concat(t.walks.filter(c => c.w >= 2))) {
      const c = r.pts.map(([u, p]) => yt(u, p, 0)),
        h = r.w >= 3 ? 3.2 : 4.5;
      let d = Math.random() * h,
        f = 1;
      for (let u = 1; u < c.length; u++) {
        const p = c[u - 1],
          m = c[u],
          g = p.distanceTo(m),
          b = m.clone().sub(p).normalize(),
          v = new Vector3(-b.z, 0, b.x);
        for (let x = d; x < g; x += h) {
          if (Math.random() > s) continue;
          const w = p.clone().addScaledVector(b, x).addScaledVector(v, f * (.35 + r.w * .12));
          const ground = this.surfaceHeight ? this.surfaceHeight(w.x, w.z) : Math.max(this.terrain.heightAt(w.x, w.z), 0);
          w.y = Math.max(ground, 0) + .5, a.push(w.x, w.y, w.z), i.push(Math.random()), lamps.push({ x: w.x, y: w.y, z: w.z, ground, groundAt: this.surfaceHeight, nx: -v.x * f, nz: -v.z * f }), f = -f;
        }
        d = (d - g) % h, d < 0 && (d += h);
      }
    }
    const n = new J();
    n.setAttribute("position", new G(a, 3)), n.setAttribute("aSeed", new G(i, 1));
    const o = new Ee(n, this.mat);
    // poles under the lamps and warm pools of light on the street below them
    o.userData.fixtures = buildStreetLights(Ar, lamps, $.uNight), o.userData.lamps = lamps, this.scene.add(o.userData.fixtures);
    return o.frustumCulled = !1, this.scene.add(o), this.zones.set(e, o), a.length / 3;
  }
  removeZone(e) {
    const t = this.zones.get(e);
    this.removing || this.zoneArgs?.delete(e);
    if (t?.userData.fixtures) { this.scene.remove(t.userData.fixtures); t.userData.fixtures.traverse(c => { c.geometry?.dispose(); c.material?.dispose?.(); }); }
    t && (this.scene.remove(t), t.geometry.dispose(), this.zones.delete(e));
  }
  resize() {
    this.mat.uniforms.uScale.value = innerHeight * .5;
  }
}
const Je = .42,
  ec = ["#e9a3a6", "#f2c48a", "#ecd77c", "#a8d1b0", "#9ec3e0", "#c0aedb", "#efe6cc", "#f0efe9", "#e8975a", "#bcd36a", "#7fc4bf", "#d98a78"];
class Pi {
  constructor() {
    this.p = [], this.a = [], this.n = [], this.part = [], this.fl = [];
  }
  tri(e, t, s) {
    const a = e.map(h => [h.u[0] + h.a[0], h.y, h.u[1] + h.a[1]]),
      i = a[1].map((h, d) => h - a[0][d]),
      n = a[2].map((h, d) => h - a[0][d]);
    let o = [i[1] * n[2] - i[2] * n[1], i[2] * n[0] - i[0] * n[2], i[0] * n[1] - i[1] * n[0]];
    const r = Math.hypot(...o) || 1;
    o = o.map(h => h / r);
    const c = o[0] * e.n[0] + o[1] * e.n[1] + o[2] * e.n[2] < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const h of c) {
      const d = e[h];
      this.p.push(d.u[0], d.y, d.u[1]), this.a.push(d.a[0], 0, d.a[1]), this.n.push(...e.n), this.part.push(t), this.fl.push(s);
    }
  }
  quad(e, t, s, a, i, n, o) {
    const r = [e, t, s];
    r.n = i, this.tri(r, n, o);
    const c = [e, s, a];
    c.n = i, this.tri(c, n, o);
  }
  box([e, t, s, a], [i, n, o, r], c, h, d, f = -1, u = "xXzZt") {
    const p = (m, g, b) => ({
      u: [m ? s : e, b ? o : i],
      a: [m ? a : t, b ? r : n],
      y: g
    });
    u.includes("X") && this.quad(p(1, c, 0), p(1, c, 1), p(1, h, 1), p(1, h, 0), [1, 0, 0], d, f), u.includes("x") && this.quad(p(0, c, 0), p(0, c, 1), p(0, h, 1), p(0, h, 0), [-1, 0, 0], d, f), u.includes("Z") && this.quad(p(0, c, 1), p(1, c, 1), p(1, h, 1), p(0, h, 1), [0, 0, 1], d, f), u.includes("z") && this.quad(p(0, c, 0), p(1, c, 0), p(1, h, 0), p(0, h, 0), [0, 0, -1], d, f), u.includes("t") && this.quad(p(0, h, 0), p(1, h, 0), p(1, h, 1), p(0, h, 1), [0, 1, 0], d, f), u.includes("b") && this.quad(p(0, c, 0), p(1, c, 0), p(1, c, 1), p(0, c, 1), [0, -1, 0], d, f);
  }
  cyl([e, t], [s, a], i, n, o, r, c, h = 8) {
    for (let d = 0; d < h; d++) {
      const f = d / h * Math.PI * 2,
        u = (d + 1) / h * Math.PI * 2,
        p = (f + u) / 2,
        m = (b, v) => ({
          u: [e, s],
          a: [t + Math.cos(b) * i, a + Math.sin(b) * i],
          y: v
        });
      this.quad(m(f, n), m(u, n), m(u, o), m(f, o), [Math.cos(p), 0, Math.sin(p)], r, c);
      const g = [{
        u: [e, s],
        a: [t, a],
        y: o
      }, m(f, o), m(u, o)];
      g.n = [0, 1, 0], this.tri(g, r, c);
    }
  }
  geometry() {
    const e = new J();
    return e.setAttribute("position", new G(this.p, 3)), e.setAttribute("normal", new G(this.n, 3)), e.setAttribute("aAbs", new G(this.a, 3)), e.setAttribute("aPart", new G(this.part, 1)), e.setAttribute("aFl", new G(this.fl, 1)), e;
  }
}
const Qt = [-.5, 0, .5, 0];
function tc(l) {
  const e = new Pi(),
    t = l * Je;
  e.box(Qt, Qt, 0, t, 0);
  const s = .075,
    a = .016;
  e.box(Qt, [.5, -a, .5, 0], t, t + s, 3, -1, "xXzZt"), e.box(Qt, [-.5, 0, -.5, a], t, t + s, 3, -1, "xXzZt"), e.box([-.5, 0, -.5, a], [-.5, a, .5, -a], t, t + s, 3, -1, "xXzZt"), e.box([.5, -a, .5, 0], [-.5, a, .5, -a], t, t + s, 3, -1, "xXzZt"), e.box([-.5, .004, .5, -.004], [.5, 0, .5, .075], Je * .74, Je * .74 + .014, 1, 50, "xXZtb");
  for (let i = 1; i < l; i++) {
    const n = i * Je;
    e.box([-.36, 0, .36, 0], [.5, 0, .5, .105], n - .022, n + .008, 1, i, "xXZtb"), e.box([-.36, 0, .36, 0], [.5, .098, .5, .105], n + .008, n + .13, 2, i, "xXZzt"), e.box([-.36, 0, -.36, .007], [.5, 0, .5, .098], n + .008, n + .13, 2, i, "xXt"), e.box([.36, -.007, .36, 0], [.5, 0, .5, .098], n + .008, n + .13, 2, i, "xXt");
  }
  e.box([-.5, .02, -.5, .22], [-.5, .02, -.5, .25], t, t + .32, 4, 100), e.cyl([-.5, .12], [-.5, .135], .058, t + .32, t + .44, 5, 100), e.cyl([.5, -.09], [-.5, .1], .05, t + .07, t + .17, 5, 101);
  for (const [i, n] of [[-.5, .012], [.5, -.012]]) for (const [o, r] of [[-.5, .012], [.5, -.012]]) e.box([i, n - .004, i, n + .004], [o, r - .004, o, r + .004], t + s, t + s + .12, 6, 200, "xXzZ");
  return e.geometry();
}
function sc(l) {
  const e = new Pi(),
    t = l * Je,
    s = .07,
    a = .17;
  e.box(Qt, Qt, 0, t, 0, -1, "xXzZ");
  for (const i of [-1, 1]) {
    const n = [{
      u: [i * .5, -.5],
      a: [0, 0],
      y: t
    }, {
      u: [i * .5, .5],
      a: [0, 0],
      y: t
    }, {
      u: [i * .5, 0],
      a: [0, 0],
      y: t + a
    }];
    n.n = [i, 0, 0], e.tri(n, 0, -1);
  }
  for (const i of [-1, 1]) {
    const n = {
        u: [-.5, i * .5],
        a: [-.012, i * s],
        y: t - .05
      },
      o = {
        u: [.5, i * .5],
        a: [.012, i * s],
        y: t - .05
      },
      r = {
        u: [-.5, 0],
        a: [-.012, 0],
        y: t + a + .01
      },
      c = {
        u: [.5, 0],
        a: [.012, 0],
        y: t + a + .01
      };
    e.quad(n, o, c, r, [0, .8, i * .6], 7, -1), e.quad(n, o, c, r, [0, -.8, -i * .6], 8, -1), e.quad({
      ...n
    }, {
      ...o
    }, {
      ...o,
      y: t - .075
    }, {
      ...n,
      y: t - .075
    }, [0, 0, i], 8, -1);
  }
  return e.box([-.5, -.008, .5, .008], [.5, 0, .5, .018], t - .07, t - .03, 8, -1, "xXZtb"), e.geometry();
}
function ac() {
  const l = new Pi();
  return l.box(Qt, Qt, 0, 1, 0), l.geometry();
}
const ic = `
attribute vec3 aAbs; attribute float aPart; attribute float aFl; attribute vec4 aInfo;
uniform vec4 uNear;
varying vec3 vLoc; varying vec3 vLN; varying vec3 vSc; varying float vPart; varying vec4 vInfo; varying float vFl;
float hh(float a){ return fract(sin(a) * 43758.5453); }
`,
  nc = `
vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
float seed = aInfo.z, style = aInfo.x;
bool gone = false;
if (aFl > 0.5 && aFl < 40.0) gone = hh(seed * 91.7 + aFl * 17.3) < 0.3 || style > 2.5;           // balconies
if (aFl > 49.5 && aFl < 50.5) gone = style > 2.5 || hh(seed * 13.1) < 0.25;                         // awning
if (aFl > 99.5 && aFl < 100.5) gone = hh(seed * 7.7) < 0.12;                                         // stair room + tank
if (aFl > 100.5 && aFl < 101.5) gone = hh(seed * 5.3) < 0.6;                                         // second tank
if (aFl > 199.5) gone = !(style > 1.5 && style < 2.5) && hh(seed * 3.9) > 0.35;                      // rebar
#ifdef FAR_BOX
vec2 ic = (modelMatrix * instanceMatrix[3]).xz;
if (uNear.w > 0.5 && distance(ic, uNear.xy) < uNear.z) gone = true;
#endif
if (gone) transformed = vec3(0.0, -50.0, 0.0);
transformed.xz += aAbs.xz / sc.xz;
vLoc = transformed * sc; vLN = normal; vSc = sc; vPart = aPart; vInfo = aInfo; vFl = aFl;
`,
  oc = `
uniform float uNight; uniform float uDay; uniform float uWet; uniform vec3 uPaint[12]; uniform sampler2D uSignTex; uniform sampler2D uGoodsTex;
float gDH = 0.0; const float gDHk = 0.0035; float gGlass = 0.0;
// a shop's signboard and interior from the shop atlases (4x12 signs, 8x6 interiors), mip-correct across tiles
vec3 signAt(float ti, vec2 st, vec2 dx, vec2 dy){ vec2 cell = vec2(mod(ti, 4.0), floor(ti / 4.0)); vec2 uv = vec2((cell.x + st.x) / 4.0, 1.0 - (cell.y + 1.0 - st.y) / 12.0); return textureGrad(uSignTex, uv, dx / vec2(4.0, 12.0), dy / vec2(4.0, 12.0)).rgb; }
vec3 goodsAt(float ti, vec2 st, vec2 dx, vec2 dy){ vec2 cell = vec2(mod(ti, 8.0), floor(ti / 8.0)); vec2 uv = vec2((cell.x + st.x) / 8.0, 1.0 - (cell.y + 1.0 - st.y) / 6.0); return textureGrad(uGoodsTex, uv, dx / vec2(8.0, 6.0), dy / vec2(8.0, 6.0)).rgb; }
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
`,
  rc = `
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
  float y = vLoc.y, fi = floor(y / ${Je}), fy = fract(y / ${Je});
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
          float gti = floor(h2(vec2(ci, seed * 1.3)) * 47.99);
          vec3 inside = goodsAt(gti, vec2((cf - 0.14) / 0.72, fy / 0.74), vec2(dFdx(cu) / 0.72, dFdx(fy) / 0.74), vec2(dFdy(cu) / 0.72, dFdy(fy) / 0.74)) * 0.8;
          c = mix(c, open ? inside : wood, door);
          if (open) houseEmit += inside * vec3(1.0, 0.8, 0.6) * door * uNight * 0.9;
        } else {
          bool topFloor = fi > Ht / ${Je} - 1.5;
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
            c = mix(c, mix(vec3(0.05, 0.04, 0.035), vec3(0.22, 0.14, 0.09), lattice * 0.7), gl); gGlass = max(gGlass, gl * (1.0 - lattice) * 0.6);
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
        float ti = floor(h2(vec2(ci, seed * 1.3)) * 47.99);
        vec2 gx = vec2(dFdx(cu), dFdx(fy)), gy = vec2(dFdy(cu), dFdy(fy));
        vec3 goods = goodsAt(ti, vec2((cf - 0.05) / 0.9, fy / 0.68), gx / vec2(0.9, 0.68), gy / vec2(0.9, 0.68));
        c = mix(c, open ? goods : metal, sh);
        vec3 board = signAt(ti, vec2((cf - 0.03) / 0.94, (fy - 0.75) / 0.19), gx / vec2(0.94, 0.19), gy / vec2(0.94, 0.19));
        c = mix(c, board, sign);
        houseEmit += (open ? goods * vec3(1.0, 0.9, 0.75) * sh * 0.9 : vec3(0.0)) * uNight + board * sign * uNight * 0.45;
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
        c = mix(c, frameC, fr); c = mix(c, glass, gl); gGlass = max(gGlass, gl * (1.0 - step(0.55, r) * 0.6));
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
    float ry = fract(vLoc.y / ${Je}) * ${Je} - 0.008;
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
  gDH = log2(max(dot(c, vec3(0.3333)) / max(dot(paint, vec3(0.3333)), 0.02), 0.05));
  diffuseColor.rgb = c;
}
`;
let shopAtlases = null, streetFurniture = null, parkedModels = null;
const shopAtlas = () => shopAtlases ||= makeShopAtlases(Ar, { size: matchMedia("(pointer: coarse)").matches ? 1024 : 2048 });
function on(l, e) {
  const t = new I({
    roughness: .9,
    metalness: 0
  });
  return l && (t.defines = {
    FAR_BOX: 1
  }), t.onBeforeCompile = s => {
    Object.assign(s.uniforms, {
      uNight: $.uNight,
      uDay: $.uDay,
      uWet: $.uWet,
      uNear: e,
      uPaint: {
        value: ec.map(a => new Color(a))
      },
      uSignTex: { value: shopAtlas().signs },
      uGoodsTex: { value: shopAtlas().goods }
    }), s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
` + ic).replace("#include <begin_vertex>", `#include <begin_vertex>
` + nc), s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
` + oc).replace("#include <color_fragment>", `#include <color_fragment>
` + rc).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += houseEmit;`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
` + SURFACE_BUMP).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.06, gGlass);`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.35, gGlass);`);
  }, t.customProgramCacheKey = () => "house" + (l ? "F" : "N"), t;
}
class lc {
  constructor(e, t) {
    this.scene = e, this.terrain = t, this.group = new oe(), this.group.name = "city-lod", this.group.userData.noAO = !0, e.add(this.group), this.hide = {
      value: Array.from({
        length: 12
      }, () => new ct())
    }, this.hideCount = {
      value: 0
    }, this.fraction = 1, this.nearR = 60, this.nearMax = 9e3, this.shadows = !0, this.uNear = {
      value: new ct(0, 0, 0, 0)
    }, this.nearCentre = new re(1e9, 1e9), this.protos = new Map();
  }
  async load(e = "assets/valley/city-lod") {
    const early = takeEarlyLod(e),
      t = early ? await early.meta : await fetch(ht(e + ".json"), {
        cache: "no-cache"
      }).then(i => i.json()),
      s = t.count * t.stride * 2;
    let a = null;
    if (early) try { const n = await early.bin; n.byteLength === s ? a = n : console.warn("city-lod truncated", n.byteLength, s); } catch (n) { console.warn("city-lod fetch", n); }
    for (let i = 0; i < 3 && !a; i++) try {
      const n = await fetch(ht(e + ".bin") + "?v=" + t.count + "-" + t.stride + (i ? "&r=" + i : "")).then(o => o.arrayBuffer());
      n.byteLength === s ? a = n : console.warn("city-lod truncated", n.byteLength, s);
    } catch (n) {
      console.warn("city-lod fetch", n);
    }
    a || (a = new ArrayBuffer(0), t.count = 0, t.chunks = []), this.meta = t, this.data = new Int16Array(a);
    try {
      const exclusions = await at("data/city-erase.json");this.erase=exclusions.rects;this.erasePolygons=exclusions.polygons||[];
    } catch {
      this.erase = [];
    }
    return this.decode(), this.farGeo = ac(), this.farMat = on(!0, this.uNear), this.nearMat = on(!1, this.uNear), this.build(), this;
  }
  decode() {
    const {
        stride: e,
        scale: t,
        count: s
      } = this.meta,
      a = this.data,
      i = this.meta.baseScale || 500;
    this.H = new Float32Array(s * 8), this.onTerrain = new Uint8Array(s);
    for (let n = 0; n < s; n++) {
      const o = n * e,
        r = a[o] / t.pos,
        c = a[o + 1] / t.pos,
        h = e > 7 ? a[o + 7] : -32768;
      h === -32768 && (this.onTerrain[n] = 1);
      const d = h === -32768 ? this.terrain.heightAt(r, c) - .03 : h / i - .01;
      const q = n * 8, Hh = this.H;   // direct writes: no temporary array per building (447k of them)
      Hh[q] = r, Hh[q + 1] = c, Hh[q + 2] = a[o + 2] / t.size, Hh[q + 3] = a[o + 3] / t.size, Hh[q + 4] = a[o + 4] / t.angle, Hh[q + 5] = a[o + 5] / t.size, Hh[q + 6] = d, Hh[q + 7] = a[o + 6];
      for (const [f, u, p, m, note, mode] of this.erase || []) {
        const overlaps=mode==="footprint"?boxesOverlap({x:r,z:c,yaw:a[o+4]/t.angle,size:{length:a[o+2]/t.size,width:a[o+3]/t.size}},{x:(f+p)/2,z:-(u+m)/2,yaw:0,size:{length:p-f,width:m-u}},0):r>f&&r<p&&-c>u&&-c<m;
        if(overlaps){this.H[n*8+2]=0;this.H[n*8+3]=0;this.H[n*8+5]=0;}
      }
      for(const f of this.erasePolygons||[])if(r>=f.minX&&r<=f.maxX&&c>=f.minZ&&c<=f.maxZ&&insideFootprint(r,c,f)){this.H[n*8+2]=0;this.H[n*8+3]=0;this.H[n*8+5]=0;break;}
    }
  }
  refreshBases(e) {
    if (!this.H) return;
    const t = this.H;
    let s = 0;
    for (let a = 0; a < this.meta.count; a++) {
      if (!this.onTerrain[a]) continue;
      const i = a * 8,
        n = t[i],
        o = t[i + 1];
      e && (n < e.minX || n > e.maxX || o < e.minZ || o > e.maxZ) || (t[i + 6] = this.terrain.heightAt(n, o) - .03, s++, (this._changed ||= []).push(a));
    }
    if (!s) return;
    const changed = this._changed || [];
    this._changed = [];
    if (!this._farMeshes || !e) return this.build(), this.nearCentre.set(1e9, 1e9), this.uNear.value.w = 0, void 0;
    // only the buildings inside the changed district move: rewrite their instances instead of rebuilding the city
    const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scl = new Vector3(), up = new Vector3(0, 1, 0), touched = new Set();
    for (const a of changed) {
      const mi = this._farMesh[a];
      if (mi < 0) continue;
      const g = a * 8, u = this._farMeshes[mi];
      pos.set(t[g], t[g + 6], t[g + 1]), q.setFromAxisAngle(up, t[g + 4]), scl.set(t[g + 2], Math.max(1, Math.round(t[g + 5] / Je)) * Je + .03, t[g + 3]), u.setMatrixAt(this._farSlot[a], m4.compose(pos, q, scl)), touched.add(u);
    }
    for (const u of touched) u.instanceMatrix.needsUpdate = !0, u.computeBoundingSphere();
    this.nearCentre.set(1e9, 1e9), this.uNear.value.w = 0;
  }
  setQuality(e) {
    const t = e.cityLod ?? 1,
      s = /Mobile/.test(e.label);
    this.nearR = s ? 16 : /Balanced/.test(e.label) ? 24 : 32, this.nearMax = s ? 350 : /Balanced/.test(e.label) ? 900 : 1800, this.shadows = !s, this.nearCentre.set(1e9, 1e9), t !== this.fraction && (this.fraction = t, this.data && this.build());
  }
  info(e, t) {
    const s = this.H,
      a = e * 8,
      i = s[a + 7];
    return t.set(i & 15, i >> 4 & 15, (e * 2654435761 >>> 0) / 4294967296 * 100, Math.max(1, Math.round(s[a + 5] / Je)) * Je);
  }
  build() {
    for (const h of [...this.group.children]) h.userData.far && (this.group.remove(h), h.dispose());
    const e = this.H,
      t = new Matrix4(),
      s = new Quaternion(),
      a = new Vector3(),
      i = new Vector3(),
      n = new Vector3(0, 1, 0),
      o = new ct(),
      r = new Map();
    for (const h of this.meta.chunks) {
      const d = Math.floor(h.cx / 150) + "," + Math.floor(h.cz / 150);   // chunks sit 50 units apart: 3x3 chunks (1.8 km) per draw call, still culled by district
      r.has(d) || r.set(d, []);
      for (let f = 0; f < h.count; f++) {
        const u = h.offset + f;
        (this.fraction >= 1 || (u * 2654435761 >>> 0) / 4294967296 < this.fraction) && r.get(d).push(u);
      }
    }
    let c = 0;
    this._farMeshes = [], this._farMesh = new Int32Array(this.meta.count).fill(-1), this._farSlot = new Int32Array(this.meta.count);
    for (const h of r.values()) {
      if (!h.length) continue;
      const d = this.farGeo.clone(),
        f = new Float32Array(h.length * 4),
        u = new ne(d, this.farMat, h.length);
      const meshIndex = this._farMeshes.length;
      h.forEach((p, m) => {
        const g = p * 8;
        this._farMesh[p] = meshIndex, this._farSlot[p] = m;
        a.set(e[g], e[g + 6], e[g + 1]), s.setFromAxisAngle(n, e[g + 4]), i.set(e[g + 2], Math.max(1, Math.round(e[g + 5] / Je)) * Je + .03, e[g + 3]), u.setMatrixAt(m, t.compose(a, s, i)), this.info(p, o), f.set([o.x, o.y, o.z, o.w], m * 4);
      }), d.setAttribute("aInfo", new Ke(f, 4)), u.castShadow = !1, u.receiveShadow = !0, u.userData.far = !0, u.computeBoundingSphere(), this.group.add(u), this._farMeshes.push(u), c += h.length;
    }
    this.count = c;
  }
  proto(e) {
    let t = this.protos.get(e);
    if (!t) {
      const s = +e.slice(1);
      t = {
        geo: e[0] === "n" ? sc(s) : tc(s),
        cap: 0,
        mesh: null
      }, this.protos.set(e, t);
    }
    return t;
  }
  hiddenAt(x,z) {
    for(let i=0;i<this.hideCount.value;i++){const r=this.hide.value[i];if(x>=r.x&&x<=r.z&&z>=r.y&&z<=r.w)return true;}return false;
  }
  updateNear(e, t) {
    const s = this.nearR,
      a = s * s,
      i = this.H,
      n = [];
    for (const g of this.meta.chunks) if (!(Math.abs(g.cx - e) > s + 26 || Math.abs(g.cz - t) > s + 26)) for (let b = 0; b < g.count; b++) {
      const v = g.offset + b,
        x = v * 8,
        w = (i[x] - e) ** 2 + (i[x + 1] - t) ** 2;
      // Every far building suppressed by the LOD radius needs a near replacement.
      w < a && n.push(w, v);
    }
    let o = [];
    for (let g = 0; g < n.length; g += 2) o.push([n[g], n[g + 1]]);
    let r = s;
    o.length > this.nearMax && (o.sort((g, b) => g[0] - b[0]), o = o.slice(0, this.nearMax), r = Math.sqrt(o[o.length - 1][0]));
    const c = new Map();
    for (const [, g] of o) {
      const b = g * 8,
        v = i[b + 7] & 15,
        x = Math.max(1, Math.round(i[b + 5] / Je)),
        w = v === 1 ? "n" + Math.min(x, 6) : "m" + Math.min(x, 12);
      c.has(w) || c.set(w, []), c.get(w).push(g);
    }
    const h = new Matrix4(),
      d = new Quaternion(),
      f = new Vector3(),
      u = new Vector3(),
      p = new Vector3(0, 1, 0),
      m = new ct();
    for (const [g, b] of this.protos) !c.has(g) && b.mesh && (b.mesh.count = 0);
    for (const [g, b] of c) {
      const v = this.proto(g);
      if (v.cap < b.length) {
        v.mesh && (this.group.remove(v.mesh), v.mesh.dispose()), v.cap = Math.ceil(b.length * 1.5 + 16);
        const S = v.geo.clone();
        S.setAttribute("aInfo", new Ke(new Float32Array(v.cap * 4), 4)), v.mesh = new ne(S, this.nearMat, v.cap), v.mesh.frustumCulled = !1, v.mesh.receiveShadow = !0, this.group.add(v.mesh);
      }
      const x = v.mesh,
        w = x.geometry.attributes.aInfo;
      x.castShadow = this.shadows, b.forEach((S, A) => {
        const C = S * 8;
        f.set(i[C], i[C + 6], i[C + 1]), d.setFromAxisAngle(p, i[C + 4]), u.set(i[C + 2], 1, i[C + 3]), x.setMatrixAt(A, h.compose(f, d, u)), this.info(S, m), w.setXYZW(A, m.x, m.y, m.z, m.w);
      }), x.count = b.length, x.instanceMatrix.needsUpdate = !0, w.needsUpdate = !0;
    }
    this.uNear.value.set(e, t, r, 1);
  }
  update(e, t) {
    if (!this.H || !this.meta.count) return;
    const s = t || e.position;
    if (e.position.distanceTo(s) > this.nearR * 2.2) {
      if (this.uNear.value.w) {
        this.uNear.value.w = 0;
        for (const a of this.protos.values()) a.mesh && (a.mesh.count = 0);
        this.nearCentre.set(1e9, 1e9);
      }
      return;
    }
    this.uNear.value.w && Math.hypot(s.x - this.nearCentre.x, s.z - this.nearCentre.y) < this.nearR * .15 || (this.nearCentre.set(s.x, s.z), this.updateNear(s.x, s.z));
  }
  setHidden(e) {
    const t = Math.min(e.length, 12);
    for (let s = 0; s < t; s++) {
      const a = e[s];
      this.hide.value[s].set(a.minX, a.minZ, a.maxX, a.maxZ);
    }
    this.hideCount.value = t;this.nearCentre.set(1e9,1e9);
  }
}
const rn = {
    type: "change"
  },
  _i = {
    type: "start"
  },
  fo = {
    type: "end"
  },
  ya = new vr(),
  ln = new wr(),
  cc = Math.cos(70 * ue.DEG2RAD),
  Le = new Vector3(),
  tt = 2 * Math.PI,
  ge = {
    NONE: -1,
    ROTATE: 0,
    DOLLY: 1,
    PAN: 2,
    TOUCH_ROTATE: 3,
    TOUCH_PAN: 4,
    TOUCH_DOLLY_PAN: 5,
    TOUCH_DOLLY_ROTATE: 6
  },
  si = 1e-6;
class hc extends gr {
  constructor(e, t = null) {
    super(e, t), this.state = ge.NONE, this.enabled = !0, this.target = new Vector3(), this.cursor = new Vector3(), this.minDistance = 0, this.maxDistance = 1 / 0, this.minZoom = 0, this.maxZoom = 1 / 0, this.minTargetRadius = 0, this.maxTargetRadius = 1 / 0, this.minPolarAngle = 0, this.maxPolarAngle = Math.PI, this.minAzimuthAngle = -1 / 0, this.maxAzimuthAngle = 1 / 0, this.enableDamping = !1, this.dampingFactor = .05, this.enableZoom = !0, this.zoomSpeed = 1, this.enableRotate = !0, this.rotateSpeed = 1, this.enablePan = !0, this.panSpeed = 1, this.screenSpacePanning = !0, this.keyPanSpeed = 7, this.zoomToCursor = !1, this.autoRotate = !1, this.autoRotateSpeed = 2, this.keys = {
      LEFT: "ArrowLeft",
      UP: "ArrowUp",
      RIGHT: "ArrowRight",
      BOTTOM: "ArrowDown"
    }, this.mouseButtons = {
      LEFT: Ns.ROTATE,
      MIDDLE: Ns.DOLLY,
      RIGHT: Ns.PAN
    }, this.touches = {
      ONE: Xt.ROTATE,
      TWO: Xt.DOLLY_PAN
    }, this.target0 = this.target.clone(), this.position0 = this.object.position.clone(), this.zoom0 = this.object.zoom, this._domElementKeyEvents = null, this._lastPosition = new Vector3(), this._lastQuaternion = new Quaternion(), this._lastTargetPosition = new Vector3(), this._quat = new Quaternion().setFromUnitVectors(e.up, new Vector3(0, 1, 0)), this._quatInverse = this._quat.clone().invert(), this._spherical = new $i(), this._sphericalDelta = new $i(), this._scale = 1, this._panOffset = new Vector3(), this._rotateStart = new re(), this._rotateEnd = new re(), this._rotateDelta = new re(), this._panStart = new re(), this._panEnd = new re(), this._panDelta = new re(), this._dollyStart = new re(), this._dollyEnd = new re(), this._dollyDelta = new re(), this._dollyDirection = new Vector3(), this._mouse = new re(), this._performCursorZoom = !1, this._pointers = [], this._pointerPositions = {}, this._controlActive = !1, this._onPointerMove = uc.bind(this), this._onPointerDown = dc.bind(this), this._onPointerUp = fc.bind(this), this._onContextMenu = xc.bind(this), this._onMouseWheel = bc.bind(this), this._onKeyDown = gc.bind(this), this._onTouchStart = vc.bind(this), this._onTouchMove = wc.bind(this), this._onMouseDown = pc.bind(this), this._onMouseMove = mc.bind(this), this._interceptControlDown = yc.bind(this), this._interceptControlUp = Mc.bind(this), this.domElement !== null && this.connect(), this.update();
  }
  connect() {
    this.domElement.addEventListener("pointerdown", this._onPointerDown), this.domElement.addEventListener("pointercancel", this._onPointerUp), this.domElement.addEventListener("contextmenu", this._onContextMenu), this.domElement.addEventListener("wheel", this._onMouseWheel, {
      passive: !1
    }), this.domElement.getRootNode().addEventListener("keydown", this._interceptControlDown, {
      passive: !0,
      capture: !0
    }), this.domElement.style.touchAction = "none";
  }
  disconnect() {
    this.domElement.removeEventListener("pointerdown", this._onPointerDown), this.domElement.removeEventListener("pointermove", this._onPointerMove), this.domElement.removeEventListener("pointerup", this._onPointerUp), this.domElement.removeEventListener("pointercancel", this._onPointerUp), this.domElement.removeEventListener("wheel", this._onMouseWheel), this.domElement.removeEventListener("contextmenu", this._onContextMenu), this.stopListenToKeyEvents(), this.domElement.getRootNode().removeEventListener("keydown", this._interceptControlDown, {
      capture: !0
    }), this.domElement.style.touchAction = "auto";
  }
  dispose() {
    this.disconnect();
  }
  getPolarAngle() {
    return this._spherical.phi;
  }
  getAzimuthalAngle() {
    return this._spherical.theta;
  }
  getDistance() {
    return this.object.position.distanceTo(this.target);
  }
  listenToKeyEvents(e) {
    e.addEventListener("keydown", this._onKeyDown), this._domElementKeyEvents = e;
  }
  stopListenToKeyEvents() {
    this._domElementKeyEvents !== null && (this._domElementKeyEvents.removeEventListener("keydown", this._onKeyDown), this._domElementKeyEvents = null);
  }
  saveState() {
    this.target0.copy(this.target), this.position0.copy(this.object.position), this.zoom0 = this.object.zoom;
  }
  reset() {
    this.target.copy(this.target0), this.object.position.copy(this.position0), this.object.zoom = this.zoom0, this.object.updateProjectionMatrix(), this.dispatchEvent(rn), this.update(), this.state = ge.NONE;
  }
  update(e = null) {
    const t = this.object.position;
    Le.copy(t).sub(this.target), Le.applyQuaternion(this._quat), this._spherical.setFromVector3(Le), this.autoRotate && this.state === ge.NONE && this._rotateLeft(this._getAutoRotationAngle(e)), this.enableDamping ? (this._spherical.theta += this._sphericalDelta.theta * this.dampingFactor, this._spherical.phi += this._sphericalDelta.phi * this.dampingFactor) : (this._spherical.theta += this._sphericalDelta.theta, this._spherical.phi += this._sphericalDelta.phi);
    let s = this.minAzimuthAngle,
      a = this.maxAzimuthAngle;
    isFinite(s) && isFinite(a) && (s < -Math.PI ? s += tt : s > Math.PI && (s -= tt), a < -Math.PI ? a += tt : a > Math.PI && (a -= tt), s <= a ? this._spherical.theta = Math.max(s, Math.min(a, this._spherical.theta)) : this._spherical.theta = this._spherical.theta > (s + a) / 2 ? Math.max(s, this._spherical.theta) : Math.min(a, this._spherical.theta)), this._spherical.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this._spherical.phi)), this._spherical.makeSafe(), this.enableDamping === !0 ? this.target.addScaledVector(this._panOffset, this.dampingFactor) : this.target.add(this._panOffset), this.target.sub(this.cursor), this.target.clampLength(this.minTargetRadius, this.maxTargetRadius), this.target.add(this.cursor);
    let i = !1;
    if (this.zoomToCursor && this._performCursorZoom || this.object.isOrthographicCamera) this._spherical.radius = this._clampDistance(this._spherical.radius);else {
      const n = this._spherical.radius;
      this._spherical.radius = this._clampDistance(this._spherical.radius * this._scale), i = n != this._spherical.radius;
    }
    if (Le.setFromSpherical(this._spherical), Le.applyQuaternion(this._quatInverse), t.copy(this.target).add(Le), this.object.lookAt(this.target), this.enableDamping === !0 ? (this._sphericalDelta.theta *= 1 - this.dampingFactor, this._sphericalDelta.phi *= 1 - this.dampingFactor, this._panOffset.multiplyScalar(1 - this.dampingFactor)) : (this._sphericalDelta.set(0, 0, 0), this._panOffset.set(0, 0, 0)), this.zoomToCursor && this._performCursorZoom) {
      let n = null;
      if (this.object.isPerspectiveCamera) {
        const o = Le.length();
        n = this._clampDistance(o * this._scale);
        const r = o - n;
        this.object.position.addScaledVector(this._dollyDirection, r), this.object.updateMatrixWorld(), i = !!r;
      } else if (this.object.isOrthographicCamera) {
        const o = new Vector3(this._mouse.x, this._mouse.y, 0);
        o.unproject(this.object);
        const r = this.object.zoom;
        this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale)), this.object.updateProjectionMatrix(), i = r !== this.object.zoom;
        const c = new Vector3(this._mouse.x, this._mouse.y, 0);
        c.unproject(this.object), this.object.position.sub(c).add(o), this.object.updateMatrixWorld(), n = Le.length();
      } else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."), this.zoomToCursor = !1;
      n !== null && (this.screenSpacePanning ? this.target.set(0, 0, -1).transformDirection(this.object.matrix).multiplyScalar(n).add(this.object.position) : (ya.origin.copy(this.object.position), ya.direction.set(0, 0, -1).transformDirection(this.object.matrix), Math.abs(this.object.up.dot(ya.direction)) < cc ? this.object.lookAt(this.target) : (ln.setFromNormalAndCoplanarPoint(this.object.up, this.target), ya.intersectPlane(ln, this.target))));
    } else if (this.object.isOrthographicCamera) {
      const n = this.object.zoom;
      this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale)), n !== this.object.zoom && (this.object.updateProjectionMatrix(), i = !0);
    }
    return this._scale = 1, this._performCursorZoom = !1, i || this._lastPosition.distanceToSquared(this.object.position) > si || 8 * (1 - this._lastQuaternion.dot(this.object.quaternion)) > si || this._lastTargetPosition.distanceToSquared(this.target) > si ? (this.dispatchEvent(rn), this._lastPosition.copy(this.object.position), this._lastQuaternion.copy(this.object.quaternion), this._lastTargetPosition.copy(this.target), !0) : !1;
  }
  _getAutoRotationAngle(e) {
    return e !== null ? tt / 60 * this.autoRotateSpeed * e : tt / 60 / 60 * this.autoRotateSpeed;
  }
  _getZoomScale(e) {
    const t = Math.abs(e * .01);
    return Math.pow(.95, this.zoomSpeed * t);
  }
  _rotateLeft(e) {
    this._sphericalDelta.theta -= e;
  }
  _rotateUp(e) {
    this._sphericalDelta.phi -= e;
  }
  _panLeft(e, t) {
    Le.setFromMatrixColumn(t, 0), Le.multiplyScalar(-e), this._panOffset.add(Le);
  }
  _panUp(e, t) {
    this.screenSpacePanning === !0 ? Le.setFromMatrixColumn(t, 1) : (Le.setFromMatrixColumn(t, 0), Le.crossVectors(this.object.up, Le)), Le.multiplyScalar(e), this._panOffset.add(Le);
  }
  _pan(e, t) {
    const s = this.domElement;
    if (this.object.isPerspectiveCamera) {
      const a = this.object.position;
      Le.copy(a).sub(this.target);
      let i = Le.length();
      i *= Math.tan(this.object.fov / 2 * Math.PI / 180), this._panLeft(2 * e * i / s.clientHeight, this.object.matrix), this._panUp(2 * t * i / s.clientHeight, this.object.matrix);
    } else this.object.isOrthographicCamera ? (this._panLeft(e * (this.object.right - this.object.left) / this.object.zoom / s.clientWidth, this.object.matrix), this._panUp(t * (this.object.top - this.object.bottom) / this.object.zoom / s.clientHeight, this.object.matrix)) : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."), this.enablePan = !1);
  }
  _dollyOut(e) {
    this.object.isPerspectiveCamera || this.object.isOrthographicCamera ? this._scale /= e : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), this.enableZoom = !1);
  }
  _dollyIn(e) {
    this.object.isPerspectiveCamera || this.object.isOrthographicCamera ? this._scale *= e : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), this.enableZoom = !1);
  }
  _updateZoomParameters(e, t) {
    if (!this.zoomToCursor) return;
    this._performCursorZoom = !0;
    const s = this.domElement.getBoundingClientRect(),
      a = e - s.left,
      i = t - s.top,
      n = s.width,
      o = s.height;
    this._mouse.x = a / n * 2 - 1, this._mouse.y = -(i / o) * 2 + 1, this._dollyDirection.set(this._mouse.x, this._mouse.y, 1).unproject(this.object).sub(this.object.position).normalize();
  }
  _clampDistance(e) {
    return Math.max(this.minDistance, Math.min(this.maxDistance, e));
  }
  _handleMouseDownRotate(e) {
    this._rotateStart.set(e.clientX, e.clientY);
  }
  _handleMouseDownDolly(e) {
    this._updateZoomParameters(e.clientX, e.clientX), this._dollyStart.set(e.clientX, e.clientY);
  }
  _handleMouseDownPan(e) {
    this._panStart.set(e.clientX, e.clientY);
  }
  _handleMouseMoveRotate(e) {
    this._rotateEnd.set(e.clientX, e.clientY), this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const t = this.domElement;
    this._rotateLeft(tt * this._rotateDelta.x / t.clientHeight), this._rotateUp(tt * this._rotateDelta.y / t.clientHeight), this._rotateStart.copy(this._rotateEnd), this.update();
  }
  _handleMouseMoveDolly(e) {
    this._dollyEnd.set(e.clientX, e.clientY), this._dollyDelta.subVectors(this._dollyEnd, this._dollyStart), this._dollyDelta.y > 0 ? this._dollyOut(this._getZoomScale(this._dollyDelta.y)) : this._dollyDelta.y < 0 && this._dollyIn(this._getZoomScale(this._dollyDelta.y)), this._dollyStart.copy(this._dollyEnd), this.update();
  }
  _handleMouseMovePan(e) {
    this._panEnd.set(e.clientX, e.clientY), this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed), this._pan(this._panDelta.x, this._panDelta.y), this._panStart.copy(this._panEnd), this.update();
  }
  _handleMouseWheel(e) {
    this._updateZoomParameters(e.clientX, e.clientY), e.deltaY < 0 ? this._dollyIn(this._getZoomScale(e.deltaY)) : e.deltaY > 0 && this._dollyOut(this._getZoomScale(e.deltaY)), this.update();
  }
  _handleKeyDown(e) {
    let t = !1;
    switch (e.code) {
      case this.keys.UP:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateUp(tt * this.rotateSpeed / this.domElement.clientHeight) : this._pan(0, this.keyPanSpeed), t = !0;
        break;
      case this.keys.BOTTOM:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateUp(-tt * this.rotateSpeed / this.domElement.clientHeight) : this._pan(0, -this.keyPanSpeed), t = !0;
        break;
      case this.keys.LEFT:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateLeft(tt * this.rotateSpeed / this.domElement.clientHeight) : this._pan(this.keyPanSpeed, 0), t = !0;
        break;
      case this.keys.RIGHT:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateLeft(-tt * this.rotateSpeed / this.domElement.clientHeight) : this._pan(-this.keyPanSpeed, 0), t = !0;
        break;
    }
    t && (e.preventDefault(), this.update());
  }
  _handleTouchStartRotate(e) {
    if (this._pointers.length === 1) this._rotateStart.set(e.pageX, e.pageY);else {
      const t = this._getSecondPointerPosition(e),
        s = .5 * (e.pageX + t.x),
        a = .5 * (e.pageY + t.y);
      this._rotateStart.set(s, a);
    }
  }
  _handleTouchStartPan(e) {
    if (this._pointers.length === 1) this._panStart.set(e.pageX, e.pageY);else {
      const t = this._getSecondPointerPosition(e),
        s = .5 * (e.pageX + t.x),
        a = .5 * (e.pageY + t.y);
      this._panStart.set(s, a);
    }
  }
  _handleTouchStartDolly(e) {
    const t = this._getSecondPointerPosition(e),
      s = e.pageX - t.x,
      a = e.pageY - t.y,
      i = Math.sqrt(s * s + a * a);
    this._dollyStart.set(0, i);
  }
  _handleTouchStartDollyPan(e) {
    this.enableZoom && this._handleTouchStartDolly(e), this.enablePan && this._handleTouchStartPan(e);
  }
  _handleTouchStartDollyRotate(e) {
    this.enableZoom && this._handleTouchStartDolly(e), this.enableRotate && this._handleTouchStartRotate(e);
  }
  _handleTouchMoveRotate(e) {
    if (this._pointers.length == 1) this._rotateEnd.set(e.pageX, e.pageY);else {
      const s = this._getSecondPointerPosition(e),
        a = .5 * (e.pageX + s.x),
        i = .5 * (e.pageY + s.y);
      this._rotateEnd.set(a, i);
    }
    this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const t = this.domElement;
    this._rotateLeft(tt * this._rotateDelta.x / t.clientHeight), this._rotateUp(tt * this._rotateDelta.y / t.clientHeight), this._rotateStart.copy(this._rotateEnd);
  }
  _handleTouchMovePan(e) {
    if (this._pointers.length === 1) this._panEnd.set(e.pageX, e.pageY);else {
      const t = this._getSecondPointerPosition(e),
        s = .5 * (e.pageX + t.x),
        a = .5 * (e.pageY + t.y);
      this._panEnd.set(s, a);
    }
    this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed), this._pan(this._panDelta.x, this._panDelta.y), this._panStart.copy(this._panEnd);
  }
  _handleTouchMoveDolly(e) {
    const t = this._getSecondPointerPosition(e),
      s = e.pageX - t.x,
      a = e.pageY - t.y,
      i = Math.sqrt(s * s + a * a);
    this._dollyEnd.set(0, i), this._dollyDelta.set(0, Math.pow(this._dollyEnd.y / this._dollyStart.y, this.zoomSpeed)), this._dollyOut(this._dollyDelta.y), this._dollyStart.copy(this._dollyEnd);
    const n = (e.pageX + t.x) * .5,
      o = (e.pageY + t.y) * .5;
    this._updateZoomParameters(n, o);
  }
  _handleTouchMoveDollyPan(e) {
    this.enableZoom && this._handleTouchMoveDolly(e), this.enablePan && this._handleTouchMovePan(e);
  }
  _handleTouchMoveDollyRotate(e) {
    this.enableZoom && this._handleTouchMoveDolly(e), this.enableRotate && this._handleTouchMoveRotate(e);
  }
  _addPointer(e) {
    this._pointers.push(e.pointerId);
  }
  _removePointer(e) {
    delete this._pointerPositions[e.pointerId];
    for (let t = 0; t < this._pointers.length; t++) if (this._pointers[t] == e.pointerId) {
      this._pointers.splice(t, 1);
      return;
    }
  }
  _isTrackingPointer(e) {
    for (let t = 0; t < this._pointers.length; t++) if (this._pointers[t] == e.pointerId) return !0;
    return !1;
  }
  _trackPointer(e) {
    let t = this._pointerPositions[e.pointerId];
    t === void 0 && (t = new re(), this._pointerPositions[e.pointerId] = t), t.set(e.pageX, e.pageY);
  }
  _getSecondPointerPosition(e) {
    const t = e.pointerId === this._pointers[0] ? this._pointers[1] : this._pointers[0];
    return this._pointerPositions[t];
  }
  _customWheelEvent(e) {
    const t = e.deltaMode,
      s = {
        clientX: e.clientX,
        clientY: e.clientY,
        deltaY: e.deltaY
      };
    switch (t) {
      case 1:
        s.deltaY *= 16;
        break;
      case 2:
        s.deltaY *= 100;
        break;
    }
    return e.ctrlKey && !this._controlActive && (s.deltaY *= 10), s;
  }
}
function dc(l) {
  this.enabled !== !1 && (this._pointers.length === 0 && (this.domElement.setPointerCapture(l.pointerId), this.domElement.addEventListener("pointermove", this._onPointerMove), this.domElement.addEventListener("pointerup", this._onPointerUp)), !this._isTrackingPointer(l) && (this._addPointer(l), l.pointerType === "touch" ? this._onTouchStart(l) : this._onMouseDown(l)));
}
function uc(l) {
  this.enabled !== !1 && (l.pointerType === "touch" ? this._onTouchMove(l) : this._onMouseMove(l));
}
function fc(l) {
  switch (this._removePointer(l), this._pointers.length) {
    case 0:
      this.domElement.releasePointerCapture(l.pointerId), this.domElement.removeEventListener("pointermove", this._onPointerMove), this.domElement.removeEventListener("pointerup", this._onPointerUp), this.dispatchEvent(fo), this.state = ge.NONE;
      break;
    case 1:
      const e = this._pointers[0],
        t = this._pointerPositions[e];
      this._onTouchStart({
        pointerId: e,
        pageX: t.x,
        pageY: t.y
      });
      break;
  }
}
function pc(l) {
  let e;
  switch (l.button) {
    case 0:
      e = this.mouseButtons.LEFT;
      break;
    case 1:
      e = this.mouseButtons.MIDDLE;
      break;
    case 2:
      e = this.mouseButtons.RIGHT;
      break;
    default:
      e = -1;
  }
  switch (e) {
    case Ns.DOLLY:
      if (this.enableZoom === !1) return;
      this._handleMouseDownDolly(l), this.state = ge.DOLLY;
      break;
    case Ns.ROTATE:
      if (l.ctrlKey || l.metaKey || l.shiftKey) {
        if (this.enablePan === !1) return;
        this._handleMouseDownPan(l), this.state = ge.PAN;
      } else {
        if (this.enableRotate === !1) return;
        this._handleMouseDownRotate(l), this.state = ge.ROTATE;
      }
      break;
    case Ns.PAN:
      if (l.ctrlKey || l.metaKey || l.shiftKey) {
        if (this.enableRotate === !1) return;
        this._handleMouseDownRotate(l), this.state = ge.ROTATE;
      } else {
        if (this.enablePan === !1) return;
        this._handleMouseDownPan(l), this.state = ge.PAN;
      }
      break;
    default:
      this.state = ge.NONE;
  }
  this.state !== ge.NONE && this.dispatchEvent(_i);
}
function mc(l) {
  switch (this.state) {
    case ge.ROTATE:
      if (this.enableRotate === !1) return;
      this._handleMouseMoveRotate(l);
      break;
    case ge.DOLLY:
      if (this.enableZoom === !1) return;
      this._handleMouseMoveDolly(l);
      break;
    case ge.PAN:
      if (this.enablePan === !1) return;
      this._handleMouseMovePan(l);
      break;
  }
}
function bc(l) {
  this.enabled === !1 || this.enableZoom === !1 || this.state !== ge.NONE || (l.preventDefault(), this.dispatchEvent(_i), this._handleMouseWheel(this._customWheelEvent(l)), this.dispatchEvent(fo));
}
function gc(l) {
  this.enabled === !1 || this.enablePan === !1 || this._handleKeyDown(l);
}
function vc(l) {
  switch (this._trackPointer(l), this._pointers.length) {
    case 1:
      switch (this.touches.ONE) {
        case Xt.ROTATE:
          if (this.enableRotate === !1) return;
          this._handleTouchStartRotate(l), this.state = ge.TOUCH_ROTATE;
          break;
        case Xt.PAN:
          if (this.enablePan === !1) return;
          this._handleTouchStartPan(l), this.state = ge.TOUCH_PAN;
          break;
        default:
          this.state = ge.NONE;
      }
      break;
    case 2:
      switch (this.touches.TWO) {
        case Xt.DOLLY_PAN:
          if (this.enableZoom === !1 && this.enablePan === !1) return;
          this._handleTouchStartDollyPan(l), this.state = ge.TOUCH_DOLLY_PAN;
          break;
        case Xt.DOLLY_ROTATE:
          if (this.enableZoom === !1 && this.enableRotate === !1) return;
          this._handleTouchStartDollyRotate(l), this.state = ge.TOUCH_DOLLY_ROTATE;
          break;
        default:
          this.state = ge.NONE;
      }
      break;
    default:
      this.state = ge.NONE;
  }
  this.state !== ge.NONE && this.dispatchEvent(_i);
}
function wc(l) {
  switch (this._trackPointer(l), this.state) {
    case ge.TOUCH_ROTATE:
      if (this.enableRotate === !1) return;
      this._handleTouchMoveRotate(l), this.update();
      break;
    case ge.TOUCH_PAN:
      if (this.enablePan === !1) return;
      this._handleTouchMovePan(l), this.update();
      break;
    case ge.TOUCH_DOLLY_PAN:
      if (this.enableZoom === !1 && this.enablePan === !1) return;
      this._handleTouchMoveDollyPan(l), this.update();
      break;
    case ge.TOUCH_DOLLY_ROTATE:
      if (this.enableZoom === !1 && this.enableRotate === !1) return;
      this._handleTouchMoveDollyRotate(l), this.update();
      break;
    default:
      this.state = ge.NONE;
  }
}
function xc(l) {
  this.enabled !== !1 && l.preventDefault();
}
function yc(l) {
  l.key === "Control" && (this._controlActive = !0, this.domElement.getRootNode().addEventListener("keyup", this._interceptControlUp, {
    passive: !0,
    capture: !0
  }));
}
function Mc(l) {
  l.key === "Control" && (this._controlActive = !1, this.domElement.getRootNode().removeEventListener("keyup", this._interceptControlUp, {
    passive: !0,
    capture: !0
  }));
}
const Sc = l => l < .5 ? 4 * l * l * l : 1 - Math.pow(-2 * l + 2, 3) / 2,
  Ma = Math.PI / 180;
class Tc {
  constructor(e, t, s) {
    this.camera = e, this.terrain = s;
    const a = this.controls = new hc(e, t);
    a.enableDamping = !0, a.dampingFactor = .07, a.screenSpacePanning = !1, a.minDistance = 3, a.maxDistance = 2600, a.maxPolarAngle = 86 * Ma, a.zoomSpeed = 1.1, a.rotateSpeed = .55, a.panSpeed = .9, a.touches = {
      ONE: Xt.ROTATE,
      TWO: Xt.DOLLY_PAN
    }, a.enabled = !1, this.keys = new Set(), this.flight = null, this.autoOrbit = 0, this.tmp = new Vector3(), this.fwd = new Vector3(), this.right = new Vector3(), addEventListener("keydown", i => {
      if(cameraKey(i)){this.keys.add(i.code);if(i.code.startsWith("Arrow"))i.preventDefault();}
    }), addEventListener("keyup", i => this.keys.delete(i.code)), addEventListener("blur", () => this.keys.clear()), a.addEventListener("start", () => {
      this.cancelFlight(), this.onUserInput?.();
    });
  }
  get target() {
    return this.controls.target;
  }
  setEnabled(e) {
    this.controls.enabled = e;
  }
  poseFor(e, t, s = 35, a = 200) {
    const i = s * Ma,
      n = a * Ma;
    return new Vector3(e.x + Math.sin(n) * Math.cos(i) * t, e.y + Math.sin(i) * t, e.z - Math.cos(n) * Math.cos(i) * t);
  }
  flyTo(e, {
    distance: t = 40,
    elevation: s = 32,
    azimuth: a = null,
    duration: i = null
  } = {}) {
    this.cancelFlight();this.targetElevation=0;
    const n = this.camera.position.clone(),
      o = this.controls.target.clone();
    if (a === null) {
      const u = n.clone().sub(o);
      a = Math.atan2(u.x, -u.z) / Ma;
    }
    const r = e.clone(),
      c = this.poseFor(r, t, s, a),
      h = o.distanceTo(r),
      d = i ?? ue.clamp(2.2 + h / 260, 2.4, 7.5),
      f = Math.min(h * .35, 650);
    if(getPreferences().reducedMotion){this.camera.position.copy(c);this.controls.target.copy(r);this.camera.lookAt(r);return Promise.resolve(true);}
    return new Promise(u => {
      this.flight = {
        t: 0,
        dur: d,
        fromPos: n,
        toPos: c,
        fromTgt: o,
        toTgt: r,
        lift: f,
        resolve: u
      };
    });
  }
  // The thumb-stick, eased so walking starts and stops smoothly instead of jumping to speed.
  smoothJoy(e) {
    const j = this.joy; if (!j) return j;
    const s = this.joyEase || (this.joyEase = { x: 0, y: 0, up: 0 }), k = Math.min(1, e * (j.x || j.y || j.up ? 9 : 14));
    for (const c of ["x", "y", "up"]) s[c] += (j[c] - s[c]) * k, Math.abs(s[c]) < .003 && !j[c] && (s[c] = 0);
    return s;
  }
  cancelFlight() {
    if (this.flight) {
      const e = this.flight.resolve;
      this.flight = null, e(!1);
    }
  }
  update(e) {
    const t = this.controls;
    if (this.flight) {
      const s = this.flight;
      s.t = Math.min(1, s.t + e / s.dur);
      const a = Sc(s.t);
      if (t.target.lerpVectors(s.fromTgt, s.toTgt, a), this.camera.position.lerpVectors(s.fromPos, s.toPos, a), this.camera.position.y += Math.sin(Math.PI * a) * s.lift, s.t >= 1) {
        const i = s.resolve;
        this.flight = null, i(!0);
      }
    } else if (t.enabled) {
      const s = this.keys,
        a = this.camera.position.distanceTo(t.target),
        i = (this.walkMode ? Math.max(this.walkGear || 1, s.has("ShiftLeft") || s.has("ShiftRight") ? 3 : 1) : s.has("ShiftLeft") || s.has("ShiftRight") ? 2.6 : 1) * (this.walkMode?.22:Math.max(8, a * .9)) * e;
      this.camera.getWorldDirection(this.fwd), this.fwd.y = 0, this.fwd.normalize(), this.right.crossVectors(this.fwd, this.camera.up).normalize(), this.tmp.set(0, 0, 0), (s.has("KeyW") || s.has("ArrowUp")) && this.tmp.add(this.fwd), (s.has("KeyS") || s.has("ArrowDown")) && this.tmp.sub(this.fwd), (s.has("KeyD") || s.has("ArrowRight")) && this.tmp.add(this.right), (s.has("KeyA") || s.has("ArrowLeft")) && this.tmp.sub(this.right), !this.walkMode && s.has("KeyE") && (this.tmp.y += .7), !this.walkMode && s.has("KeyQ") && (this.tmp.y -= .7);
      let n = 1;
      const o = this.smoothJoy(e);
      if (o && (o.x || o.y || o.up) && (this.tmp.addScaledVector(this.fwd, o.y).addScaledVector(this.right, o.x), this.tmp.y += this.walkMode?0:o.up * .7, n = Math.min(1, Math.hypot(o.x, o.y, o.up * .7)), n = n < .1 ? 0 : Math.pow((n - .1) / .9, 1.35)), this.tmp.lengthSq() > 0 && (this.tmp.normalize().multiplyScalar(i * n), t.target.add(this.tmp), this.camera.position.add(this.tmp)), this.autoOrbit && !getPreferences().reducedMotion && !getPreferences().calmScene) {
        const r = this.camera.position.clone().sub(t.target);
        r.applyAxisAngle(Ha.DEFAULT_UP, this.autoOrbit * e), this.camera.position.copy(t.target).add(r);
      }
      t.update();
    }
    if (this.terrain&&!this.walkMode) {
      const s = this.walkMode&&this.surfaceHeight?this.surfaceHeight(t.target.x,t.target.z):this.terrain.heightAt(t.target.x, t.target.z);
      this.flight || (t.target.y += (s + (this.walkMode?.15:(this.targetElevation??0)) - t.target.y) * Math.min(1, e * 3));
      const a = (this.walkMode&&this.surfaceHeight?this.surfaceHeight(this.camera.position.x,this.camera.position.z):this.terrain.heightAt(this.camera.position.x, this.camera.position.z)) + (this.walkMode?.15:.18);
      this.camera.position.y < a && (this.camera.position.y = a);
    }
    this.camera.lookAt(t.target);
  }
  altitude() {
    return this.camera.position.y - (this.terrain ? this.terrain.heightAt(this.camera.position.x, this.camera.position.z) : 0);
  }
}
class Ac {
  constructor(e, t) {
    this.camera = e, this.el = document.createElement("div"), this.el.className = "label-layer", t.appendChild(this.el), this.items = [], this.v = new Vector3();
  }
  add({
    position: e,
    html: t,
    className: s = "",
    minDist: a = 0,
    maxDist: i = 1 / 0,
    range: n = null,
    onClick: o
  }) {
    const r = document.createElement("button");
    r.className = "pin " + s, r.innerHTML = t, r.tabIndex = 0, o && r.addEventListener("click", h => {
      h.stopPropagation(), o();
    }), this.el.appendChild(r);
    const c = {
      el: r,
      position: e,
      minDist: a,
      maxDist: i,
      range: n,
      visible: !0,
      enabled: !0
    };
    return this.items.push(c), c;
  }
  setVisible(e) {
    this.el.style.display = e ? "" : "none";
  }
  update() {
    const e = innerWidth,
      t = innerHeight,
      s = this.camera;
    for (const a of this.items) {
      a.range && (a.maxDist = a.range(s));
      const i = s.position.distanceTo(a.position);
      let n = a.enabled && i >= a.minDist && i <= a.maxDist;
      if (n && (this.v.copy(a.position).project(s), n = this.v.z < 1 && Math.abs(this.v.x) < 1.15 && Math.abs(this.v.y) < 1.15, n)) {
        const o = (this.v.x * .5 + .5) * e,
          r = (-this.v.y * .5 + .5) * t;
        a.el.style.transform = `translate3d(${o.toFixed(1)}px, ${r.toFixed(1)}px, 0)`;
        const c = a.maxDist === 1 / 0 ? 1 : ue.clamp((a.maxDist - i) / (a.maxDist * .25), 0, 1),
          h = a.minDist ? ue.clamp((i - a.minDist) / (a.minDist * .5 + 1), 0, 1) : 1;
        a.el.style.opacity = (c * h).toFixed(2);
      }
      n !== a.visible && (a.visible = n, a.el.classList.toggle("hidden", !n));
    }
  }
}
class kc {
  constructor({
    data: e,
    terrain: t,
    labels: s,
    rig: a,
    streamer: i
  }) {
    this.list = e.landmarks, this.rig = a, this.streamer = i;
    for (const n of this.list) {
      const o = Ae(n.lat, n.lon);
      o.y = t.heightAt(o.x, o.z), n.position = o, n.pin = s.add({
        position: o.clone().add(new Vector3(0, 6, 0)),
        html: `<span class="pin-dot"></span><span class="pin-text">${n.name}</span>`,
        className: "pin-landmark",
        minDist: 18,
        range: r => 160 + Math.max(0, r.position.y - o.y) * 7,
        onClick: () => this.select(n.id)
      });
    }
  }
  get(e) {
    return this.list.find(t => t.id === e);
  }
  async select(e, {
    fly: t = !0
  } = {}) {
    const s = this.get(e);
    if (s && (z.set("selected", {
      type: "landmark",
      id: e
    }), t)) {
      const a = s.camera || {}, v = bestView(this.rig.collision, s.position, {
        distance: a.distance ?? 40,
        elevation: a.elevation ?? 32,
        azimuth: a.azimuth ?? 200
      });
      await this.rig.flyTo(s.position, {
        distance: v.distance,
        elevation: v.elevation,
        azimuth: v.azimuth
      });
    }
  }
  isApprox(e) {
    const t = this.streamer.zones.find(s => s.id === e.zone);
    return !!(t && t.model === "landmark");
  }
  isDetailed(e) {
    const t = this.streamer.zones.find(s => s.id === e.zone);
    return !!(t && t.url);
  }
}
const ai = "ek.discovered";
class Cc {
  constructor({
    data: e,
    terrain: t,
    scene: s,
    labels: a,
    rig: i
  }) {
    this.data = e, this.rig = i, this.points = e.points, this.total = e.total_planned || this.points.length;
    try {
      this.found = new Set(JSON.parse(localStorage.getItem(ai) || "[]"));
    } catch {
      this.found = new Set();
    }
    const n = Pc();
    this.group = new oe(), this.group.name = "discoveries", s.add(this.group);
    for (const o of this.points) {
      const r = Ae(o.lat, o.lon);
      r.y = t.heightAt(r.x, r.z) + .9, o.position = r;
      const c = new eo(new to({
        map: n,
        color: 16765834,
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        fog: !1
      }));
      c.position.copy(r), c.scale.setScalar(.34), c.userData.point = o, this.group.add(c), o.sprite = c, o.pin = a.add({
        position: r.clone().add(new Vector3(0, .9, 0)),
        html: `<span class="pin-spark"></span><span class="pin-text">${this.found.has(o.id) ? o.name : "Undiscovered"}</span>`,
        className: "pin-discovery",
        maxDist: 34,
        onClick: () => this.open(o.id, !0)
      });
    }
    this.refresh();
  }
  get count() {
    return this.found.size;
  }
  refresh() {
    for (const e of this.points) {
      const t = this.found.has(e.id);
      e.sprite.material.color.set(t ? 10475519 : 16765834), e.pin.el.querySelector(".pin-text").textContent = t ? e.name : "Undiscovered", e.pin.el.classList.toggle("found", t);
    }
    z.emit("discovery:progress", this.count, this.total);
  }
  discover(e) {
    if (this.found.has(e)) return !1;
    this.found.add(e);
    try {
      localStorage.setItem(ai, JSON.stringify([...this.found]));
    } catch {}
    this.refresh();
    const t = this.points.find(s => s.id === e);
    return z.emit("discovery:found", t, this.count, this.total), !0;
  }
  async open(e, t) {
    const s = this.points.find(a => a.id === e);
    // A discovery is a single statue, shrine or square: frame it close (about 35 m), from where nothing hides it.
    const look = s && s.position.clone(), cam = this.rig.camera.position, here = look && Math.atan2(cam.x - look.x, -(cam.z - look.z)) / Ma;
    look && (look.y += -.75 + (s.view?.lift ?? 0));   // aim at the ground, or partway up a tall building
    const v = look && bestView(this.rig.collision, look, { distance: s.view?.distance ?? 2.9, elevation: s.view?.elevation ?? 24, azimuth: s.view?.azimuth ?? here });
    s && (t && (await this.rig.flyTo(look, {
      distance: v.distance,
      elevation: v.elevation,
      azimuth: v.azimuth
    })), this.discover(e), z.set("selected", {
      type: "discovery",
      id: e
    }));
  }
  reset() {
    this.found.clear();
    try {
      localStorage.removeItem(ai);
    } catch {}
    this.refresh();
  }
  update(e, t, s) {
    for (const a of this.points) {
      const i = a.sprite;
      i.material.opacity = .32 + .10 * Math.sin(t * 1.2 + a.position.x), i.position.y = a.position.y + Math.sin(t * 1.3 + a.position.z) * .12, !this.found.has(a.id) && z.get("phase") === "explore" && s.distanceTo(a.position) < 9 && this.discover(a.id);
    }
  }
}
function Pc() {
  const l = document.createElement("canvas");
  l.width = l.height = 64;
  const e = l.getContext("2d"),
    t = e.createRadialGradient(32, 32, 0, 32, 32, 32);
  t.addColorStop(0, "rgba(255,255,255,1)"), t.addColorStop(.25, "rgba(255,240,200,0.8)"), t.addColorStop(1, "rgba(255,200,120,0)"), e.fillStyle = t, e.fillRect(0, 0, 64, 64);
  const s = new so(l);
  return s.colorSpace = Zt, s;
}
class _c {
  constructor(e) {
    this.defs = e.experiences, this.registry = new Map(), this.active = {
      time: "day",
      weather: null,
      festival: null,
      realm: null
    };
  }
  register(e, t) {
    this.registry.set(e, t);
  }
  get(e) {
    return this.defs.find(t => t.id === e);
  }
  list(e) {
    return this.defs.filter(t => t.layer === e && !t.hidden);
  }
  isAvailable(e) {
    return e && (e.status === "live" || e.status === "preview");
  }
  activate(e) {
    const t = this.get(e);
    if (!this.isAvailable(t)) return z.emit("toast", `${t ? t.label : e} is being built — coming in a later update`), !1;
    const s = t.layer,
      a = this.active[s];
    return a === e && s !== "time" ? (this.deactivate(s), !0) : (a && this.toggleSystems(this.get(a), !1), this.active[s] = e, this.toggleSystems(t, !0), t.params && t.params.time !== void 0 && z.set("timeTarget", t.params.time), z.set("experiences", {
      ...this.active
    }), !0);
  }
  deactivate(e) {
    const t = this.active[e];
    t && (this.toggleSystems(this.get(t), !1), this.active[e] = null, z.set("experiences", {
      ...this.active
    }));
  }
  toggleSystems(e, t) {
    for (const s of e.activates || []) {
      const a = this.registry.get(s);
      a && (t ? a.enable?.(e.params || {}) : a.disable?.());
    }
  }
  param(e, t = 1) {
    let s = t;
    for (const a of Object.values(this.active)) {
      const i = a && this.get(a);
      i && i.params && i.params[e] !== void 0 && (s *= i.params[e] / (t || 1));
    }
    return s;
  }
}
class Ec {
  constructor({
    data: e,
    rig: t,
    landmarks: s,
    discovery: a
  }) {
    this.list = e.tours, this.rig = t, this.landmarks = s, this.discovery = a, this.current = null, this.paused = !1, this.token = 0, this.narrator = null;
  }
  // Each stop is narrated (voice and captions) and held until its story has been told, and for its dwell at least.
  async start(e) {
    const t = this.list.find(a => a.id === e);
    if (!t) return;
    const s = ++this.token, gone = () => s !== this.token, nar = this.narrator ||= (narratorModule || await loadNarrator()).installNarrator();
    this.current = t, this.paused = !1, z.set("phase", "tour"), z.emit("tour:start", t);
    // The first line is spoken right away, inside the tap that started the tour, which phones require for speech.
    let told = t.intro ? nar.say(t.intro, { isCancelled: gone }) : Promise.resolve();
    for (let a = 0; a < t.stops.length; a++) {
      if (gone()) return;
      const i = t.stops[a];
      if (a > 0 && nar.clear(), z.emit("tour:stop", t, a), i.landmark ? await this.landmarks.select(i.landmark) : await this.discovery.open(i.discovery, !0), gone()) return;
      if (await told, gone()) return;
      this.rig.autoOrbit = .08;
      const story = i.say ? nar.say(i.say, { isCancelled: gone }) : Promise.resolve();
      let n = 0;
      for (; n < i.dwell;) {
        if (await new Promise(o => setTimeout(o, 100)), gone()) return;
        this.paused || (n += .1);
      }
      if (await story, gone()) return;
      this.rig.autoOrbit = 0, told = Promise.resolve();
    }
    if (t.outro && !gone() && (await nar.say(t.outro, { isCancelled: gone }), gone())) return;
    s === this.token && this.stop(!0);
  }
  togglePause() {
    this.paused = !this.paused, this.rig.autoOrbit = this.paused ? 0 : .08, this.narrator?.pause(this.paused), z.emit("tour:pause", this.paused);
  }
  stop(e = !1) {
    this.current && (this.token++, this.current = null, this.rig.autoOrbit = 0, this.rig.cancelFlight(), this.narrator?.stop(), z.set("phase", "explore"), z.emit("tour:end", e));
  }
}
const cn = [{
  key: "BikeMesh",
  weight: .42,
  speed: [.9, 1.4],
  small: !0
}, {
  key: "Veh_car",
  weight: .28,
  speed: [.7, 1.1]
}, {
  key: "Veh_taxi",
  weight: .12,
  speed: [.7, 1.1]
}, {
  key: "Veh_micro",
  weight: .07,
  speed: [.6, .9]
}, {
  key: "Veh_tempo",
  weight: .05,
  speed: [.5, .8]
}, {
  key: "Veh_sajha",
  weight: .06,
  speed: [.5, .8],
  big: !0
}];
class RoadLane {
  constructor(e, t, s) {
    this.p = e, this.w = t, this.oneway = s, this.cum = [0];
    for (let a = 1; a < e.length; a++) this.cum.push(this.cum[a - 1] + e[a].distanceTo(e[a - 1]));
    this.len = this.cum[this.cum.length - 1], this.next = [[], []];
  }
  sample(e, t, s) {
    const a = this.cum;
    let i = 0,
      n = a.length - 1;
    for (; n - i > 1;) {
      const h = i + n >> 1;
      a[h] <= e ? i = h : n = h;
    }
    const o = this.p[i],
      r = this.p[n],
      c = (e - a[i]) / Math.max(a[n] - a[i], 1e-6);
    t.lerpVectors(o, r, c), s.subVectors(r, o).normalize();
  }
}
class TrafficSystem {
  constructor(e, t) {
    this.scene = e, this.terrain = t, this.group = new oe(), this.group.name = "traffic", e.add(this.group), this.lanes = [], this.vehicles = [], this.meshes = [], this.max = 150, this.density = 1, this.m = new Matrix4(), this.q = new Quaternion(), this.s = new Vector3(1, 1, 1), this.pos = new Vector3(), this.dir = new Vector3(), this.side = new Vector3(), this.up = new Vector3(0, 1, 0);
  }
  async init(e, t) {
    const s = await Hs(t);
    s.scene.updateMatrixWorld(!0), this.models = {};
    for (const a of s.scene.children) {
      const i = [];
      a.traverse(n => {
        n.isMesh && i.push({
          geo: n.geometry,
          mat: n.material,
          local: n.matrixWorld.clone()
        });
      }), this.models[a.name] = i;
    }
    this.buildHeadlights();
  }
  addLane(e, t, s) {
    if (e.length < 2) return;
    // Car-free heritage squares (map coordinates, radius in units of 12 m): Taumadhi around Nyatapola,
    // Bhaktapur Durbar Square, Patan Durbar Square. Lanes that cross them carry no traffic.
    this._carFree || (this._carFree = [[1011.9, -301.69, 2.6], [1001.7, -295.5, 3], [154.99, -282.84, 3]].map(([x, y, r]) => ({ c: yt(x, y, 0), r2: r * r })));
    if (e.some(p => this._carFree.some(({ c, r2 }) => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < r2))) return;
    const a = new RoadLane(e, t, s);
    if (!(a.len < .025)) return this.lanes.push(a), a;
  }
  async addStreetsAsync(data) {
    let lanes;
    try { lanes = await roadLanesOffThread(data.roads); } catch (error) { console.warn("road worker unavailable; building on the main thread", error); return this.addStreets(data); }
    const before = this.lanes.length, height = (x, z) => Math.max(0, this.terrain.heightAt(x, z)) + .035;
    for (const l of lanes) {
      const lane = this.addLane([new Vector3(l.ax, height(l.ax, l.az), l.az), new Vector3(l.bx, height(l.bx, l.bz), l.bz)], l.w, l.oneway);
      lane && Object.assign(lane, { layer: l.layer, name: l.name, osmId: l.osmId, bridge: l.bridge, widthMetres: l.widthMetres });
    }
    this.connect(), this.rebuild();
    return this.lanes.length - before;
  }
  addStreets(data) {
    const before=this.lanes.length;
    for(const road of buildRoadLanes(data.roads,this.terrain,Vector3)){
      const lane=this.addLane(road.points,road.w,road.oneway);
      if(lane)Object.assign(lane,{layer:road.layer,name:road.name,osmId:road.osmId,bridge:road.bridge,widthMetres:road.widthMetres});
    }
    this.connect();this.rebuild();return this.lanes.length-before;
  }
  connect() {
    const e = a => `${Math.round(a.x / .6)},${Math.round(a.z / .6)}`,
      t = new Map(),
      s = (a, i) => {
        t.has(a) || t.set(a, []), t.get(a).push(i);
      };
    this.lanes.forEach(a => {
      s(e(a.p[0]), {
        l: a,
        dir: 1
      }), a.oneway || s(e(a.p[a.p.length - 1]), {
        l: a,
        dir: -1
      });
    });
    for (const a of this.lanes) a.next[0] = (t.get(e(a.p[a.p.length - 1])) || []).filter(i => i.l !== a), a.next[1] = (t.get(e(a.p[0])) || []).filter(i => i.l !== a);
  }
  setQuality(e) {
    this.max = e.vehicles, this.rebuild();
  }
  setDensity(e) {
    this.density = e;
  }
  rebuild() {
    if (!this.models || !this.lanes.length) return;
    for (const i of this.meshes) this.group.remove(i), i.dispose();
    this.meshes = [], this.vehicles = [];
    const e = this.lanes.reduce((i, n) => i + n.len * n.w, 0),
      t = this.max,
      s = () => {
        let i = Math.random() * e;
        for (const n of this.lanes) if (i -= n.len * n.w, i <= 0) return n;
        return this.lanes[0];
      },
      a = new Map();
    for (let i = 0; i < t; i++) {
      let n = Math.random(),
        o = cn[0];
      for (const u of cn) if (n -= u.weight, n <= 0) {
        o = u;
        break;
      }
      const r = Object.keys(this.models).filter(u => u.startsWith(o.key)),
        c = r[Math.random() * r.length | 0];
      if (!c) continue;
      const h = s(),
        d = h.oneway || Math.random() < .5 ? 1 : -1,
        f = {
          lane: h,
          dir: d,
          s: Math.random() * h.len,
          speed: ue.randFloat(...o.speed),
          model: c,
          idx: 0,
          order: Math.random()
        };
      a.has(c) || a.set(c, []), a.get(c).push(f), this.vehicles.push(f);
    }
    this.vehicles.sort((i, n) => i.order - n.order);
    for (const [i, n] of a) {
      const o = this.models[i].map(r => {
        const c = new ne(r.geo, r.mat, n.length);
        return c.frustumCulled = !1, c.castShadow = !0, c.receiveShadow = !1, c.userData.local = r.local, this.group.add(c), this.meshes.push(c), c;
      });
      n.forEach((r, c) => {
        r.idx = c, r.insts = o;
      });
    }
    this.headPos = new Float32Array(this.vehicles.length * 3), this.headGeo.setAttribute("position", new H(this.headPos, 3)), this.headGeo.setDrawRange(0, this.vehicles.length);
  }
  buildHeadlights() {
    this.headGeo = new J(), this.headGeo.setAttribute("position", new H(new Float32Array(3), 3));
    const e = new ae({
      uniforms: {
        uNight: $.uNight,
        uScale: {
          value: innerHeight * .5
        }
      },
      vertexShader: "uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.5 / -mv.z, 1.5, 22.0); }",
      fragmentShader: "uniform float uNight; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0,0.92,0.75) * 2.2, a * uNight); }",
      transparent: !0,
      depthWrite: !1,
      blending: $e
    });
    this.headlights = new Ee(this.headGeo, e), this.headlights.frustumCulled = !1, this.group.add(this.headlights);
    this.beams = buildBeams(Ar, $.uNight, 400), this.group.add(this.beams);
  }
  update(e) {
    if (!this.vehicles.length) return;
    const t = Math.round(this.vehicles.length * this.density),
      s = new Map();
    for (let a = 0; a < this.vehicles.length; a++) {
      const i = this.vehicles[a];
      if (!(a < t)) {
        this.hide(i);
        continue;
      }
      i.s += i.speed * i.dir * e, (i.s > i.lane.len || i.s < 0) && this.hop(i), i.lane.sample(ue.clamp(i.s, 0, i.lane.len), this.pos, this.dir), i.dir < 0 && this.dir.negate(), this.side.crossVectors(this.dir, this.up);
      const o = i.lane.oneway ? 0 : i.lane.off ?? .12 + i.lane.w * .07;
      this.pos.addScaledVector(this.side, o), this.q.setFromAxisAngle(this.up, Math.atan2(-this.dir.z, this.dir.x)), this.m.compose(this.pos, this.q, this.s);
      for (const r of i.insts) r.setMatrixAt(i.idx, this._tmp.multiplyMatrices(this.m, r.userData.local)), r.instanceMatrix.needsUpdate = !0;
      this.headPos[a * 3] = this.pos.x + this.dir.x * .35, this.headPos[a * 3 + 1] = this.pos.y + .12, this.headPos[a * 3 + 2] = this.pos.z + this.dir.z * .35, s.set(i.model, (s.get(i.model) || 0) + 1);
    }
    this.headGeo.attributes.position.needsUpdate = !0, this.headGeo.setDrawRange(0, t);
  }
  hide(e) {
    this.m.makeScale(0, 0, 0);
    for (const t of e.insts) t.setMatrixAt(e.idx, this.m), t.instanceMatrix.needsUpdate = !0;
  }
  hop(e) {
    const t = e.s > e.lane.len,
      s = e.lane.next[t ? 0 : 1];
    if (s && s.length) {
      const a = s[Math.random() * s.length | 0];
      e.lane = a.l, e.dir = a.dir, e.s = a.dir > 0 ? .01 : a.l.len - .01;
    } else e.lane.oneway ? e.s = .01 : (e.dir = -e.dir, e.s = ue.clamp(e.s, 0, e.lane.len));
  }
}
TrafficSystem.prototype._tmp = new Matrix4();
installTrafficSafety(TrafficSystem, Vector3, ki);
function Rc(l) {
  const e = new Map(),
    t = new Map(),
    s = l.clone();
  return po(l, s, function (a, i) {
    e.set(i, a), t.set(a, i);
  }), s.traverse(function (a) {
    if (!a.isSkinnedMesh) return;
    const i = a,
      n = e.get(a),
      o = n.skeleton.bones;
    i.skeleton = n.skeleton.clone(), i.bindMatrix.copy(n.bindMatrix), i.skeleton.bones = o.map(function (r) {
      return t.get(r);
    }), i.bind(i.skeleton, i.bindMatrix);
  }), s;
}
function po(l, e, t) {
  t(l, e);
  for (let s = 0; s < l.children.length; s++) po(l.children[s], e.children[s], t);
}
const Dc = .098,
  hn = /Woman|kurta|sari|haku/i,
  Pa = .06 * .06;
class CharacterLodSystem {
  constructor(e) {
    this.scene = e, this.group = new oe(), this.group.name = "real-people", e.add(this.group), this.variants = [], this.pool = [], this.max = 28, this.radius = 9, this.enabled = !0, this.loading = null,this.ready=false;
  }
  setQuality(e) {
    this.max = e.realPeople ?? (e.shadows >= 4096 ? 32 : e.shadows > 0 ? 20 : 0), this.enabled = this.max > 0;
  }
  async load() {
    const [e,fitted] = await Promise.all([
      Hs("assets/people/people.glb"),
      Hs("assets/people/young-woman-fixed.glb").catch(error=>{console.warn("Fitted character unavailable; retaining the other detailed characters",error);return null;})
    ]), t = new Map(e.animations.map(s => [s.name, s]));
    if(fitted){for (const clip of fitted.animations) t.set(clip.name, clip);
      e.scene.add(...[...fitted.scene.children]);}
    for (const s of [...e.scene.children]) {
      if (!s.getObjectByProperty("type", "SkinnedMesh") && !s.isSkinnedMesh) continue;
      const a = s.name;
      // This legacy shirt clips through its body during animation; keep it out of the near-detail pool.
      if(a==="f_young")continue;
      s.traverse(i => {
        if (i.isMesh) {
          i.castShadow = !0, i.receiveShadow = !0, i.frustumCulled = !1;
          for (const n of [].concat(i.material)) Lc(n);
        }
      }), this.variants.push({
        id: a,
        root: s,
        walk: t.get(a + "_walk"),
        idle: t.get(a + "_idle"),
        female: a.startsWith("f_")
      });
    }
    if (!this.variants.length) throw new Error("no characters in people.glb");
    if(this.prepare)await this.prepare(e.scene);
    this.ready=true;
  }
  slotFor(e) {
    let t = this.pool.find(s => s.v.female === e.female && (e.type !== "kurta" || s.v.id === "f_kurta"));
    if (t) this.pool.splice(this.pool.indexOf(t), 1);else {
      const s = this.variants.filter(c => c.female === e.female && (e.type !== "kurta" || c.id === "f_kurta")),
        a = (s.length ? s : this.variants)[(e.vi ?? (e.vi = Math.random() * 1e6 | 0)) % (s.length || this.variants.length)],
        i = Rc(a.root),
        n = new xr(i),
        o = a.walk ? n.clipAction(a.walk) : null,
        r = a.idle ? n.clipAction(a.idle) : null;
      o?.play(), r?.play(), t = {
        v: a,
        obj: i,
        mixer: n,
        walk: o,
        idle: r
      };
      const palette = fn[e.type] || fn.modernMan,
        shade = palette[(e.vi || 0) % palette.length];
      i.traverse(mesh => {
        if (!mesh.isMesh) return;
        const restyle = mat => {
          const copy = mat.clone(),
            name = (copy.name || "").toLowerCase();
          if (/shirt|sweater|casualsuit|worksuit|shift_dress|halter_dress/.test(name)) copy.color.set(shade);else if (/pants|cargo/.test(name)) copy.color.set(["#29384a", "#44433c", "#383b42", "#54504a"][(e.vi || 0) % 4]);
          return copy;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(restyle) : restyle(mesh.material);
      });
    }
    const wardrobe=fn[e.type]||fn.modernMan,shade=wardrobe[(e.vi||0)%wardrobe.length];
    t.obj.traverse(mesh=>{if(!mesh.isMesh)return;for(const mat of [].concat(mesh.material)){
      const name=(mat.name||"").toLowerCase();
      if(/shirt|sweater|casualsuit|worksuit|shift_dress|halter_dress/.test(name))mat.color.set(shade);
      else if(/pants|cargo/.test(name))mat.color.set(["#29384a","#44433c","#383b42","#54504a"][(e.vi||0)%4]);
    }});
    t.feet||=(calibrateFeet(t.obj,()=>new Vector3()));
    return t.deferredDelta=0,t.walk?.setEffectiveWeight(1), t.idle?.setEffectiveWeight(0), t.walk && (t.walk.time = Math.random() * t.walk.getClip().duration), t.obj.visible = !0, this.group.add(t.obj), t;
  }
  release(e) {
    const t = e.real;
    e.real = null, t && (this.group.remove(t.obj), this.pool.push(t));
  }
  assign(e, t, s) {
    if (!this.enabled) {
      for (const r of e) r.real && this.release(r), r.d2 = r.show ? (r.show.x - s.x) ** 2 + (r.show.z - s.z) ** 2 : 1e9;
      return;
    }
    const a = this.radius * this.radius,
      i = a * 1.3,
      n = [];
    let o = 0;
    for (let r = 0; r < e.length; r++) {
      const c = e[r],
        h = c.show;
      if (!h || r >= t || !["modernMan", "modernWoman", "kurta"].includes(c.type)) {
        c.real && this.release(c);
        continue;
      }
      const d = (h.x - s.x) ** 2 + (h.z - s.z) ** 2;
      if (c.d2 = d, d < Pa) {
        c.real && this.release(c);
        continue;
      }
      c.real ? d > i ? this.release(c) : o++ : d < a && n.push(c);
    }
    if (!this.variants.length||!this.ready) {
      n.length && !this.loading && (this.loading = this.load().catch(r => {
        console.warn("real people", r), this.enabled = !1;
      }));
      return;
    }
    n.sort((r, c) => r.d2 - c.d2);
    for (const r of n) {
      if (o >= this.max) break;
      r.female ?? (r.female = hn.test(r.type || "")), r.real = this.slotFor(r), o++;
    }
  }
  assignStatic(e, t) {
    const s = [],
      a = [],
      i = (this.radius * .8) ** 2,
      n = i * 1.3,
      o = this.enabled ? Math.ceil(this.max * .5) : 0;
    let r = 0,
      c = !1;
    for (const h of e) for (const d of h.items) {
      const f = h.visible && !d.hidden && (d.gait ?? 0) >= 0 && ["modernMan", "modernWoman", "kurta"].includes(d.type),
        u = f ? (d.at.x - t.x) ** 2 + (d.at.z - t.z) ** 2 : 1e9;
      d.d2 = u, d.real ? !f || u > n || u < Pa || r >= o ? (this.release(d), s.push(d)) : r++ : f && u < i && u >= Pa && (a.push(d), c = !0);
    }
    if (!this.variants.length||!this.ready) return c && this.enabled && !this.loading && (this.loading = this.load().catch(h => {
      console.warn("real people", h), this.enabled = !1;
    })), s;
    a.sort((h, d) => h.d2 - d.d2);
    for (const h of a) {
      if (r >= o) break;
      h.female ?? (h.female = hn.test(h.type || "")), h.real = this.slotFor(h), r++, s.push(h);
    }
    return s;
  }
  setView(camera){
    if(!camera)return;camera.updateMatrixWorld();
    this.viewFrustum ||= new Ar.Frustum();this.viewMatrix ||= new Matrix4();this.bodySphere ||= new Ar.Sphere(new Vector3(),.8);
    this.viewFrustum.setFromProjectionMatrix(this.viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  pose(e, t, s, a, i, n) {
    const o = e.real;
    if(this.viewFrustum){this.bodySphere.center.copy(t);this.bodySphere.center.y+=.10;if(!this.viewFrustum.intersectsSphere(this.bodySphere)){o.obj.visible=false;o.deferredDelta=(o.deferredDelta||0)+n;return;}}
    o.obj.visible=true;n+=(o.deferredDelta||0);o.deferredDelta=0;
    o.obj.position.copy(t), o.obj.rotation.set(0, s, 0), o.obj.scale.setScalar(1 / 12), o.walk && o.idle && (o.walk.setEffectiveWeight(a), o.idle.setEffectiveWeight(1 - a), o.walk.timeScale = ue.clamp(i/Dc,.15,1.8)), o.mixer.update(n);
    o.obj.updateMatrixWorld(true);
    o.obj.position.y+=footCorrection(o.feet||[],1/12,this.ground,t.y);
  }
}
function Lc(l) {
  const e = (l.name || "").toLowerCase();
  l.envMapIntensity = .8, l.transparent = !1, l.depthWrite = !0, l.alphaTest = 0, l.side = nt, /hair|braid|ponytail|bob|short0|long0|bun/.test(e) ? (l.color?.setRGB(.22, .19, .17), l.alphaTest = .4, l.side = nt, l.roughness = .55) : /brow|lash/.test(e) ? (l.color?.setRGB(.15, .13, .12), l.alphaTest = .3) : /skin|generic|body|proxy/.test(e) ? (l.color?.setRGB(...(l.map?[.98,.96,.93]:[.60,.43,.32])), l.roughness = .7, l.metalness = 0, l.alphaTest = 0) : (l.roughness = Math.max(l.roughness ?? .8, .7), l.metalness = 0);
}
class WalkMaskSystem {
  constructor() {
    this.masks = [], this.index = null, this.pending = new Map(), this.listeners = [];
  }
  onLoad(e) {
    this.listeners.push(e);
  }
  async load(e) {
    if (this.pending.has(e)) return this.pending.get(e);
    const t = (async () => {
      try {
        this.index || (this.index = await fetch(ht("data/walkmask/index.json")).then(n => n.json()));
        const s = this.index[e];
        if (!s) return null;
        let a = new Uint8Array(await fetch(ht(`data/walkmask/${e}.bits.gz`)).then(n => n.arrayBuffer()));
        if (a[0] === 31 && a[1] === 139) {
          const n = new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"));
          a = new Uint8Array(await new Response(n).arrayBuffer());
        }
        const i = {
          zone: e,
          ...s,
          bits: a,
          x1: s.x0 + s.w * s.res,
          z1: s.z0 + s.h * s.res
        };
        this.masks.push(i);
        for (const n of this.listeners) n(i);
        return i;
      } catch (s) {
        return console.info("no walk mask for", e, s?.message), null;
      }
    })();
    return this.pending.set(e, t), t;
  }
  blocked(e, t) {
    for (const s of this.masks) {
      if (e < s.x0 || e >= s.x1 || t < s.z0 || t >= s.z1) continue;
      const a = ((t - s.z0) / s.res | 0) * s.w + ((e - s.x0) / s.res | 0);
      return (s.bits[a >> 3] >> (a & 7) & 1) === 1;
    }
    return !1;
  }
  clear(e, t, s, a, i = .06) {
    const n = Math.hypot(s - e, a - t),
      o = Math.max(1, Math.ceil(n / i));
    for (let r = 0; r <= o; r++) if (this.blocked(e + (s - e) * r / o, t + (a - t) * r / o)) return !1;
    return !0;
  }
  nearestOpen(e, t, s = .4) {
    if (!this.blocked(e, t)) return [e, t];
    for (let a = .06; a <= s; a += .06) {
      const i = Math.max(6, Math.round(a * 40));
      for (let n = 0; n < i; n++) {
        const o = n / i * Math.PI * 2,
          r = e + Math.cos(o) * a,
          c = t + Math.sin(o) * a;
        if (!this.blocked(r, c)) return [r, c];
      }
    }
    return null;
  }
}
const ee = .142,
  Nt = .47 * ee,
  xt = .775 * ee,
  ii = .27 * ee,
  fs = .585 * ee,
  Sa = ["#8d5a3b", "#9c6a46", "#a8754f", "#b5835c", "#c4946b", "#7d4f33", "#b07850"],
  dn = [.04, .035, .03],
  Oc = [[27.7043, 85.3064, 5.5], [27.7035, 85.307, 4.5], [27.706, 85.3096, 2.5], [27.70728, 85.31228, 2.5], [27.7006, 85.3118, 3.5], [27.7061, 85.3152, 3], [27.67345, 85.32504, 4], [27.67208, 85.42813, 4], [27.67141, 85.42937, 3], [27.721493, 85.362068, 4.4, 4], [27.714929, 85.290396, 3.4, 1.4], [27.71003, 85.34921, .7], [27.778174, 85.362348, 1.6, .9]],
  un = 3.2,
  jc = [[27.72139, 85.36204], [27.71494, 85.29039]],
  fe = l => {
    const e = new Color(l);
    return [e.r, e.g, e.b];
  };
function q(l, {
  color: e = [1, 1, 1],
  part: t = 0,
  tint: s = 0,
  skin: a = 0
}) {
  const i = l.index ? l.toNonIndexed() : l;
  i.attributes.uv && i.deleteAttribute("uv");
  const n = i.attributes.position.count,
    o = new Float32Array(n * 3),
    r = new Float32Array(n).fill(t),
    c = new Float32Array(n).fill(s),
    h = new Float32Array(n).fill(a);
  for (let d = 0; d < n; d++) o.set(e, d * 3);
  return i.setAttribute("color", new H(o, 3)), i.setAttribute("aPart", new H(r, 1)), i.setAttribute("aTint", new H(c, 1)), i.setAttribute("aSkinM", new H(h, 1)), i;
}
// crowd figures are small on screen; 10 sides per lathed body part reads as round (was 12)
const Bc = 10,
  Yt = (l, e, t, s, a = 0, i = 0, n = 8) => new CylinderGeometry(e * ee, l * ee, (s - t) * ee, n, 1, !1).translate(a * ee, (t + s) / 2 * ee, i * ee),
  Ze = (l, e, t = 0, s = 0, a = 1, i = 1, n = 1, o = 8, r = 6) => new SphereGeometry(l * ee, o, r).scale(a, i, n).translate(t * ee, e * ee, s * ee);
function js(l, e = .72, t = 0, s = Bc) {
  const a = new yr(l.map(([i, n]) => new re(i * ee, n * ee)), s);
  return a.scale(1, 1, e), a.translate(0, 0, t * ee), a;
}
const Na = (l, e, t, s, a = 0, i = 0) => new B(l * ee, e * ee, t * ee).translate(a * ee, (s + e / 2) * ee, i * ee),
  ni = .27,
  oi = .585;
function mt(l, e, t = 0, {
  shirt: s = !0
} = {}) {
  if (l.push(q(js([[.02, .44], [.085, .455], [.092, .5], [.078, .6], [.09, .67], [.102, .735], [.098, .775], [.06, .805], [.028, .815]]), {
    color: e,
    tint: t
  })), s) for (const a of [-1, 1]) l.push(q(Ze(.034, .772, a * .1, 0, 1, .7, 1), {
    color: e,
    tint: t
  }));
}
function bt(l, {
  hair: e = "short",
  cap: t = null,
  capColor: s,
  beard: a = !1
}) {
  l.push(q(Yt(.03, .027, .8, .865), {
    skin: 1
  })), l.push(q(Ze(.060, .905, 0, .004, .9, 1.12, 1, 14, 10), {
    skin: 1
  })), l.push(q(Ze(.012, .9, 0, .066, .8, 1.2, 1, 6, 5), {
    skin: 1
  }));
  for (const n of [-1, 1]) l.push(q(Ze(.013, .9, n * .06, -.002, .5, 1, .8, 6, 5), {
    skin: 1
  })), l.push(q(Ze(.0045, .918, n * .024, .055, 1, .7, .5, 6, 4), {
    color: [.06, .05, .05]
  })), l.push(q(Na(.020, .003, .006, .934, n * .024, .056), {
    color: dn
  }));
  l.push(q(Ze(.016,.877,0,.052,1,.18,.25,10,5),{color:fe("#775047")}));
  for(const side of [-1,1])l.push(q(Ze(.010,.925,side*.024,.054,1,.14,.35,8,4),{color:dn}));
  const i = {
    color: dn
  };
  if (e === "short" && l.push(q(Ze(.07, .928, 0, -.008, .95, .72, 1.04, 14, 8), i)), (e === "bun" || e === "long" || e === "braid" || e === "pony") && l.push(q(Ze(.071, .925, 0, -.01, .95, .8, 1.05, 14, 8), i)), e === "bun" && l.push(q(Ze(.036, .905, 0, -.078, 1, .85, .9), i)), e === "long" && l.push(q(js([[.05, .66], [.07, .75], [.068, .86], [.04, .9]], .5, -.04), i)), e === "braid") for (let n = 0; n < 6; n++) l.push(q(Ze(.022 - n * .0015, .86 - n * .045, 0, -.07 - n * .004), i));
  if (e === "pony" && l.push(q(Yt(.02, .012, .76, .9, 0, -.08), i)), a && l.push(q(Ze(.05, .86, 0, .03, .95, .6, .75), i)), t === "topi") {
    const n = new CylinderGeometry(.064 * ee, .071 * ee, .075 * ee, 14, 1);
    n.translate(0, .0375 * ee, 0);
    const o = n.attributes.position;
    for (let r = 0; r < o.count; r++) o.getY(r) > .05 * ee && o.setY(r, o.getY(r) + o.getZ(r) * .35);
    n.rotateX(-.08), n.translate(0, .935 * ee, -.004 * ee), n.computeVertexNormals(), l.push(q(n, {
      color: s
    }));
  }
}
function gt(l, {
  sleeve: e,
  tint: t = 0,
  bare: s = !1,
  short: a = !1
}) {
  for (const [i, n, o] of [[-1, 3, 7], [1, 4, 8]]) {
    const r = i * .122;
    l.push(q(Ze(.027, .772, r, 0, 1, .9, 1), s ? {
      skin: 1,
      part: n
    } : {
      color: e,
      part: n,
      tint: t
    })), l.push(q(Yt(.028, .025, oi, .775, r), s || a ? a ? {
      color: e,
      part: n,
      tint: t
    } : {
      skin: 1,
      part: n
    } : {
      color: e,
      part: n,
      tint: t
    })), a && l.push(q(Yt(.024, .022, oi, .69, r), {
      skin: 1,
      part: n
    })), l.push(q(Yt(.021, .024, .425, oi, r), s || a ? {
      skin: 1,
      part: o
    } : {
      color: e,
      part: o,
      tint: t
    })), !s && !a && l.push(q(Yt(.019, .02, .43, .47, r), {
      skin: 1,
      part: o
    })), l.push(q(Ze(.022, .405, r, .004, .75, 1.25, .9, 8, 6), {
      skin: 1,
      part: o
    }));
  }
}
function vt(l, {
  color: e,
  tint: t = 0,
  shoe: s = [.08, .07, .06],
  bareShin: a = !1
}) {
  for (const [i, n, o] of [[-1, 1, 5], [1, 2, 6]]) {
    const r = i * .048;
    l.push(q(Yt(.037, .05, ni, .47, r), {
      color: e,
      part: n,
      tint: t
    })), l.push(q(Ze(.037, ni, r, .004), {
      color: e,
      part: o,
      tint: t
    })), l.push(q(Yt(.025, .035, .055, ni, r), a ? {
      skin: 1,
      part: o
    } : {
      color: e,
      part: o,
      tint: t
    })), l.push(q(Ze(.034, .03, r, .03, .75, .55, 1.6, 8, 6), {
      color: s,
      part: o
    }));
  }
}
const St = (l, e, t, s, a = 0) => js([[e, t], [e * .98, t + .01], [l + (e - l) * .45 + a, (t + s) / 2], [l, s]], .8);
function _s(l, e, t, s = 1, a = .05, i = !0) {
  const n = new Jt(.1 * ee, a * .32 * ee, 5, 22);
  n.scale(1, 1, .42), n.rotateX(Math.PI / 2), n.scale(1, 1, .78), n.rotateZ(s * .62), n.translate(0, .645 * ee, 0), l.push(q(n, {
    color: e,
    tint: t
  })), i && l.push(q(Na(a * 1.1, .3, .012, .47, s * .04, -.075), {
    color: e,
    tint: t
  }));
}
const Ic = {
    daura: () => {
      const l = [];
      return vt(l, {
        color: [1, 1, 1],
        tint: 1
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.09, .135, .3, .6), {
        color: [1, 1, 1],
        tint: 1
      })), l.push(q(js([[.095, .56], [.1, .62], [.104, .7], [.104, .76], [.06, .8]], .74), {
        color: fe("#2b2d33")
      })), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        cap: "topi",
        capColor: fe("#9b3b2e"),
        beard: Math.random() < .15
      }), l;
    },
    newarMan: () => {
      const l = [];
      return vt(l, {
        color: fe("#e9e4d8")
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.09, .125, .36, .6), {
        color: fe("#eee9dc")
      })), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        cap: "topi",
        capColor: fe("#16161a")
      }), l;
    },
    sari: () => {
      const l = [];
      return vt(l, {
        color: fe("#6b4a3a"),
        shoe: fe("#7a4a2a")
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.085, .15, .03, .6, .012), {
        color: [1, 1, 1],
        tint: 1
      })), _s(l, [.88, .88, .88], 1, 1, .13), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1,
        short: !0
      }), bt(l, {
        hair: Math.random() < .5 ? "bun" : "braid"
      }), l;
    },
    haku: () => {
      const l = [];
      return vt(l, {
        color: fe("#2a2222")
      }), mt(l, fe("#141215")), l.push(q(St(.085, .15, .1, .6), {
        color: fe("#141215")
      })), l.push(q(js([[.152, .09], [.152, .16], [.148, .165]], .8), {
        color: fe("#a3161e")
      })), _s(l, fe("#b3121c"), 0, -1, .16), gt(l, {
        sleeve: fe("#141215")
      }), bt(l, {
        hair: "bun"
      }), l;
    },
    kurta: () => {
      const l = [];
      return vt(l, {
        color: fe("#e6dccb")
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.088, .13, .3, .6), {
        color: [1, 1, 1],
        tint: 1
      })), _s(l, fe("#f2efe6"), 0, 1, .1), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        hair: Math.random() < .5 ? "braid" : "long"
      }), l;
    },
    modernMan: () => {
      const l = [];
      return vt(l, {
        color: fe("#2c3e5c"),
        shoe: fe("#d8d8d8")
      }), mt(l, [1, 1, 1], 1), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1,
        short: Math.random() < .5
      }), bt(l, {
        hair: "short",
        beard: Math.random() < .2
      }), l;
    },
    modernWoman: () => {
      const l = [];
      return vt(l, {
        color: fe("#2a3550"),
        shoe: fe("#efefef")
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.085, .1, .42, .6), {
        color: [1, 1, 1],
        tint: 1
      })), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        hair: Math.random() < .5 ? "pony" : "long"
      }), l;
    },
    monk: () => {
      const l = [];
      return vt(l, {
        color: fe("#6e1a1f"),
        shoe: fe("#3a2a20")
      }), mt(l, fe("#d9a227")), l.push(q(St(.088, .145, .04, .62), {
        color: fe("#7a1d22")
      })), _s(l, fe("#7a1d22"), 0, -1, .2), gt(l, {
        bare: !0
      }), bt(l, {
        hair: "none"
      }), l;
    },
    sadhu: () => {
      const l = [];
      return vt(l, {
        color: [1, 1, 1],
        tint: 1,
        bareShin: !0,
        shoe: [.42, .3, .22]
      }), mt(l, [.62, .45, .36], 0, {
        shirt: !1
      }), l.push(q(St(.088, .14, .05, .6), {
        color: [1, 1, 1],
        tint: 1
      })), _s(l, [1, 1, 1], 1, 1, .14), gt(l, {
        bare: !0
      }), bt(l, {
        hair: "bun",
        beard: !0
      }), l.push(q(Ze(.03, .97, 0, -.03, 1.2, 1.1, 1.2), {
        color: [.12, .09, .07]
      })), l.push(q(Na(.03, .006, .004, .925, 0, .065), {
        color: [.95, .95, .9]
      })), l;
    },
    priest: () => {
      const l = [];
      return vt(l, {
        color: fe("#f3efe4"),
        bareShin: !0,
        shoe: [.42, .3, .22]
      }), mt(l, [1, 1, 1], 1), l.push(q(St(.088, .13, .3, .6), {
        color: [1, 1, 1],
        tint: 1
      })), l.push(q(St(.07, .11, .06, .32), {
        color: fe("#f3efe4")
      })), _s(l, fe("#b71c1c"), 0, 1, .11), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        hair: "short"
      }), l.push(q(Na(.006, .03, .004, .925, 0, .065), {
        color: [.85, .1, .08]
      })), l;
    },
    porter: () => {
      const l = [];
      vt(l, {
        color: fe("#3b3a36"),
        bareShin: !0,
        shoe: fe("#4a3a2a")
      }), mt(l, [1, 1, 1], 1), l.push(q(js([[.07, .44], [.12, .7], [.14, .82]], 1, -.17, 12), {
        color: fe("#8a6a3c")
      }));
      const e = new Jt(.075 * ee, .006 * ee, 4, 16, Math.PI * 1.2);
      return e.rotateX(Math.PI / 2), e.rotateZ(Math.PI * .4), e.translate(0, .93 * ee, -.02 * ee), l.push(q(e, {
        color: fe("#6a4a2a")
      })), gt(l, {
        sleeve: [1, 1, 1],
        tint: 1
      }), bt(l, {
        cap: "topi",
        capColor: fe("#5a3b2b")
      }), l;
    }
  },
  Uc = [["modernMan", 34], ["modernWoman", 28], ["kurta", 18], ["sari", 8], ["daura", 4], ["haku", 3], ["newarMan", 2], ["monk", 1], ["porter", 2]],
  fn = {
    daura: ["#efeadf", "#e3ddcf", "#d7d9d4", "#d9cfb8", "#c9d1d6"],
    newarMan: ["#2b2d33", "#3d3a36", "#4a3f35", "#1f2a3a"],
    sari: ["#c2185b", "#d84315", "#f9a825", "#2e7d32", "#6a1b9a", "#ad1457", "#00838f", "#e65100"],
    haku: ["#a3161e", "#8e1b2b", "#b3262f"],
    kurta: ["#9e4452", "#487c91", "#b49a60", "#657b60", "#80607e", "#b85a72", "#b3784d", "#3e7977", "#77858c"],
    modernMan: ["#ddd8cd", "#252932", "#35465e", "#78675c", "#61727c", "#873e3a", "#4e6052", "#bdbab1", "#45515b"],
    modernWoman: ["#e4ddd0", "#bb8894", "#30313a", "#b89a72", "#758eac", "#7b917a", "#927895", "#a45350"],
    monk: ["#7a1d22"],
    priest: ["#f2b233", "#f0c75e", "#e9a92a"],
    sadhu: ["#ff8f00", "#f57c00", "#ffa000", "#e65100"],
    porter: ["#6d4c41", "#455a64", "#8d6e63", "#33691e"]
  };
function Gc(l, e, t) {
  const s = new I({
    vertexColors: !0,
    roughness: .78
  });
  return s.onBeforeCompile = a => {
    a.uniforms.uTime = l, a.uniforms.uHoli = e, a.uniforms.uSindoor = t, a.vertexShader = a.vertexShader.replace("#include <common>", `#include <common>
        uniform float uTime;
        attribute float aPart; attribute float aTint; attribute float aSkinM;
        attribute float aPhase; attribute float aGait; attribute float aRate; attribute vec3 aSkin; attribute vec3 aGarment;
        varying vec3 vHoliPos; varying float vHoliSeed;
        vec3 swingX(vec3 p, float pivot, float a){ p.y -= pivot; float c = cos(a), s = sin(a); return vec3(p.x, c*p.y - s*p.z + pivot, s*p.y + c*p.z); }`).replace("#include <color_vertex>", `#include <color_vertex>
        vColor.rgb = mix(vColor.rgb, vColor.rgb * aGarment, aTint);
        vColor.rgb = mix(vColor.rgb, aSkin, aSkinM);`).replace("#include <begin_vertex>", `#include <begin_vertex>
        if (aGait < -0.5) {
          // seated cross-legged: thighs forward along the ground, shins folded under them, hands in the lap
          if (aPart > 0.5 && aPart < 2.5) transformed = swingX(transformed, ${Nt.toFixed(4)}, -1.5);
          else if (aPart > 4.5 && aPart < 6.5) transformed = swingX(swingX(transformed, ${ii.toFixed(4)}, 2.9), ${Nt.toFixed(4)}, -1.5);
          else if (aPart > 2.5 && aPart < 4.5) transformed = swingX(transformed, ${xt.toFixed(4)}, -0.35);
          else if (aPart > 6.5) transformed = swingX(swingX(transformed, ${fs.toFixed(4)}, -1.25), ${xt.toFixed(4)}, -0.35);
          else if (transformed.y < ${Nt.toFixed(4)}) transformed.y = ${Nt.toFixed(4)} - (${Nt.toFixed(4)} - transformed.y) * 0.12;   // skirt folds onto the ground
          transformed.y -= ${(.43 * .215).toFixed(4)};
          transformed.y += sin(uTime * 0.7 + aPhase) * 0.0006;
        } else if (aGait < -0.1) {
          // standing offering (aarati): both arms raised in front, circling a lamp
          float sh = -1.15 + sin(uTime * 1.3 + aPhase) * 0.3;
          if (aPart > 2.5 && aPart < 4.5) transformed = swingX(transformed, ${xt.toFixed(4)}, sh);
          else if (aPart > 6.5) transformed = swingX(swingX(transformed, ${fs.toFixed(4)}, -0.8), ${xt.toFixed(4)}, sh);
        }
        float cyc = uTime * aRate + aPhase;
        float gait = max(aGait, 0.0);
        float sw = sin(cyc) * 0.34 * gait;
        // knees bend while the leg swings forward; elbows stay softly bent
        float kneeL = (max(0.0, sin(cyc + 1.3)) * 0.52) * gait, kneeR = (max(0.0, sin(cyc + 1.3 + 3.14159)) * 0.52) * gait;
        if (aGait < -0.1) {} else if (aPart > 0.5 && aPart < 1.5) transformed = swingX(transformed, ${Nt.toFixed(4)}, sw);
        else if (aPart > 1.5 && aPart < 2.5) transformed = swingX(transformed, ${Nt.toFixed(4)}, -sw);
        else if (aPart > 4.5 && aPart < 5.5) transformed = swingX(swingX(transformed, ${ii.toFixed(4)}, -kneeL), ${Nt.toFixed(4)}, sw);
        else if (aPart > 5.5 && aPart < 6.5) transformed = swingX(swingX(transformed, ${ii.toFixed(4)}, -kneeR), ${Nt.toFixed(4)}, -sw);
        else if (aPart > 2.5 && aPart < 3.5) transformed = swingX(transformed, ${xt.toFixed(4)}, -sw * 0.75);
        else if (aPart > 3.5 && aPart < 4.5) transformed = swingX(transformed, ${xt.toFixed(4)}, sw * 0.75);
        else if (aPart > 6.5 && aPart < 7.5) transformed = swingX(swingX(transformed, ${fs.toFixed(4)}, 0.3 + max(0.0, -sw) * 0.5), ${xt.toFixed(4)}, -sw * 0.75);
        else if (aPart > 7.5) transformed = swingX(swingX(transformed, ${fs.toFixed(4)}, 0.3 + max(0.0, sw) * 0.5), ${xt.toFixed(4)}, sw * 0.75);
        transformed.y += (abs(cos(cyc)) - 0.6) * 0.0012 * gait;
        transformed.x += sin(cyc) * 0.0006 * gait;   // slight sway from foot to foot
        float stature = 0.94 + 0.12 * fract(sin(aPhase * 12.9898) * 43758.5453);
        transformed.y *= stature; transformed.x *= 0.96 + 0.08 * fract(sin(aPhase * 7.13) * 12345.67);
        vHoliPos = position; vHoliSeed = aPhase;`), a.fragmentShader = a.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uHoli; uniform float uSindoor; varying vec3 vHoliPos; varying float vHoliSeed;
        float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`).replace("#include <color_fragment>", `#include <color_fragment>
        if (uHoli > 0.001) {
          vec3 q = floor(vHoliPos * 70.0 + vHoliSeed * 13.0);
          float n = hh(q), k = hh(q + 7.1);
          vec3 c = k < 0.2 ? vec3(1.0, 0.1, 0.55) : k < 0.4 ? vec3(0.1, 0.85, 0.25) : k < 0.6 ? vec3(1.0, 0.85, 0.05) : k < 0.8 ? vec3(0.2, 0.45, 1.0) : vec3(0.65, 0.2, 0.95);
          c = mix(c, k < 0.6 ? vec3(0.88, 0.06, 0.04) : k < 0.85 ? vec3(0.95, 0.22, 0.06) : vec3(0.75, 0.03, 0.08), uSindoor);   // sindoor: vermilion only
          float cover = 0.35 + 0.4 * hh(vec3(vHoliSeed * 91.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, step(1.0 - cover, n) * uHoli * 0.9);
        }`);
  }, s;
}
const Es = (l, e) => l + Math.random() * (e - l);
function Hc(l, e) {
  const t = -1.15 + Math.sin(l * 1.3 + e) * .3,
    s = -.8,
    a = Math.cos(s) * (.405 * ee - fs) + fs,
    i = Math.sin(s) * (.405 * ee - fs);
  return {
    y: Math.cos(t) * (a - xt) - Math.sin(t) * i + xt,
    z: Math.sin(t) * (a - xt) + Math.cos(t) * i
  };
}
class PedestrianSystem {
  constructor(e, t) {
    this.scene = e, this.terrain = t, this.walks = [], this.people = [], this.meshes = new Map(), this.max = 600, this.density = 1, this.uTime = {
      value: 0
    }, this.uHoli = {
      value: 0
    }, this.uSindoor = {
      value: 0
    }, this.mat = Gc(this.uTime, this.uHoli, this.uSindoor), this.geos = Object.fromEntries(Object.entries(Ic).map(([s, a]) => [s, Gr(a())])), this.m = new Matrix4(), this.q = new Quaternion(), this.p = new Vector3(), this.d = new Vector3(), this.up = new Vector3(0, 1, 0), this.one = new Vector3(1, 1, 1), this.focus = new Vector3(), this.reseedTimer = 0, this.stupas = jc.map(([s, a]) => Ae(s, a)), this.real = new CharacterLodSystem(e), this.masks = new WalkMaskSystem(), this.masks.onLoad(() => {
      this.collision?.emptyCells.clear();
      for (const s of this.people) s.linger && s.sq && this.masks.blocked(s.pos.x, s.pos.z) && (s.pos = this.inSquare(s.sq), s.goal = s.pos.clone(), s.show = null);
    });
    this.spacing=new PedestrianSpacing();
    this.spacingClear=(ax,az,bx,bz,radius)=>{
      for(const [dx,dz] of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]])if(!this.masks.clear(ax+dx,az+dz,bx+dx,bz+dz,.02))return false;
      return true;
    };
  }
  ground(e, t) {
    return Math.max(this.surfaceHeight?this.surfaceHeight(e,t):this.terrain.heightAt(e, t),0)+(this.surfaceHeight?.003:.03);
  }
  addWalks(e, t) {
    t && this.masks.load(t);
    for (const s of e.walks) {
      const a = s.pts.map(([o, r]) => {
          const c = yt(o, r, 0);
          return c.y = this.ground(c.x, c.z), c;
        }),
        i = [0];
      for (let o = 1; o < a.length; o++) i.push(i[o - 1] + a[o].distanceTo(a[o - 1]));
      const n = i[i.length - 1];
      n > 1 && this.walks.push({
        pts: a,
        cum: i,
        len: n,
        w: s.w,
        mid: a[a.length >> 1],
        next: [[], []]
      });
    }
    if (this.connect(), !this.legacySquares) {
      this.legacySquares = !0;
      for (const [s, a, i, n = 0] of Oc) this.addSquare({
        c: Ae(s, a),
        u0: -i,
        u1: i,
        v0: -i,
        v1: i,
        ko: n ? [[0, 0, n]] : []
      });
    }
    this.people.length || this.rebuild();
  }
  connect() {
    this.walkGrid = new Map();
    for (const a of this.walks) {
      const i = `${Math.floor(a.mid.x / 64)},${Math.floor(a.mid.z / 64)}`;
      this.walkGrid.has(i) || this.walkGrid.set(i, []), this.walkGrid.get(i).push(a);
    }
    const e = a => `${Math.round(a.x / .5)},${Math.round(a.z / .5)}`,
      t = new Map(),
      s = (a, i) => {
        t.has(a) || t.set(a, []), t.get(a).push(i);
      };
    for (const a of this.walks) s(e(a.pts[0]), {
      w: a,
      dir: 1
    }), s(e(a.pts[a.pts.length - 1]), {
      w: a,
      dir: -1
    });
    for (const a of this.walks) a.next[0] = (t.get(e(a.pts[a.pts.length - 1])) || []).filter(i => i.w !== a), a.next[1] = (t.get(e(a.pts[0])) || []).filter(i => i.w !== a);
  }
  setQuality(e) {
    this.real.setQuality(e), (e.pedestrians !== this.max || !this.people.length) && (this.max = e.pedestrians, this.rebuild());
  }
  setDensity(e) {
    this.density = e;
  }
  setFocus(e) {
    this.focus.copy(e);
  }
  pickType(e) {
    const t = e && this.stupas.some(i => Math.hypot(i.x - e.x, i.z - e.z) < 25),
      s = Uc.map(([i, n]) => [i, i === "monk" && t ? n * 8 : n]);
    let a = Math.random() * s.reduce((i, [, n]) => i + n, 0);
    for (const [i, n] of s) if (a -= n, a <= 0) return i;
    return "modernMan";
  }
  addSquare(e) {
    const t = {
      rot: 0,
      ko: [],
      ...e,
      n: 0
    };
    t.c = t.c.clone(), t.c.y = this.ground(t.c.x, t.c.z);
    const s = (t.u1 - t.u0) * (t.v1 - t.v0) - t.ko.reduce((a, [,, i]) => a + Math.PI * i * i, 0);
    return t.cap = Math.max(4, Math.round(Math.max(s, .5) * un)), t.cr = Math.cos(t.rot), t.sr = Math.sin(t.rot), t.r = Math.max(-t.u0, t.u1, -t.v0, t.v1), (this.squares || (this.squares = [])).push(t), t;
  }
  prepSquare(e) {
    if (e.cr !== void 0) return e;
    const t = e.r || 1;
    return Object.assign(e, {
      rot: 0,
      ko: e.ko || [],
      u0: -t,
      u1: t,
      v0: -t,
      v1: t,
      cr: 1,
      sr: 0,
      n: e.n || 0
    }), e.cap = Math.max(4, Math.round(4 * t * t * un)), e;
  }
  inSquare(e, t) {
    this.prepSquare(e);
    const a = t ? ((c, h) => {
      const d = c - e.c.x,
        f = h - e.c.z;
      return [d * e.cr + f * e.sr, d * e.sr - f * e.cr];
    })(t.x, t.z) : null;
    let i = 0,
      n = 0,
      o = !1;
    for (let c = 0; c < 24 && !o; c++) {
      if (a && c < 14 ? (i = a[0] + Es(-1, 1), n = a[1] + Es(-1, 1)) : (i = Es(e.u0, e.u1), n = Es(e.v0, e.v1)), i < e.u0 || i > e.u1 || n < e.v0 || n > e.v1 || e.ko.some(([f, u, p]) => Math.hypot(i - f, n - u) < p)) continue;
      const h = e.c.x + i * e.cr + n * e.sr,
        d = e.c.z + i * e.sr - n * e.cr;
      this.masks.blocked(h, d) || t && !this.masks.clear(t.x, t.z, h, d) || a && e.ko.some(([f, u, p]) => {
        const m = i - a[0],
          g = n - a[1],
          b = m * m + g * g || 1,
          v = Math.max(0, Math.min(1, ((f - a[0]) * m + (u - a[1]) * g) / b));
        return Math.hypot(a[0] + m * v - f, a[1] + g * v - u) < p;
      }) || (o = !0);
    }
    if (!o && t) return t.clone();
    const r = new Vector3(e.c.x + i * e.cr + n * e.sr, 0, e.c.z + i * e.sr - n * e.cr);
    if (!o) {
      const c = this.masks.nearestOpen(r.x, r.z, 1);
      c && r.set(c[0], 0, c[1]);
    }
    return r.y = this.ground(r.x, r.z), r;
  }
  pickWalk(e, t) {
    let s = this.walks;
    if (e) {
      s = [];
      const n = Math.floor((e.x - t) / 64),
        o = Math.floor((e.x + t) / 64),
        r = Math.floor((e.z - t) / 64),
        c = Math.floor((e.z + t) / 64);
      for (let h = n; h <= o; h++) for (let d = r; d <= c; d++) for (const f of this.walkGrid?.get(`${h},${d}`) || []) Math.hypot(f.mid.x - e.x, f.mid.z - e.z) < t && s.push(f);
      s.length < 5 && (s = this.walks);
    }
    const a = s.reduce((n, o) => n + o.len * o.w, 0);
    let i = Math.random() * a;
    for (const n of s) if (i -= n.len * n.w, i <= 0) return n;
    return s[0];
  }
  seed(e, t) {
    const s = Math.random() < .3;
    if (e.linger = s, s) {
      const q = this.squares || [], a = (t ? q.filter(o => o.c.distanceTo(t) < (this.seedRange || 110) + 10) : q).map(o => this.prepSquare(o)).filter(o => o.n < o.cap);
      let i = Math.random() * a.reduce((o, r) => o + r.cap - r.n, 0),
        n = null;
      for (const o of a) if (i -= o.cap - o.n, i <= 0) {
        n = o;
        break;
      }
      n ? (e.sq && e.sq.n--, e.sq = n, n.n++, e.pos = this.inSquare(n), e.goal = e.pos.clone(), e.wait = Math.random() * 6) : e.linger = !1;
    }
    if (!e.linger) {
      e.sq && (e.sq.n--, e.sq = null);
      const a = this.pickWalk(t, this.seedRange || 110);
      e.w = a, e.s = Math.random() * a.len, e.dir = Math.random() < .5 ? 1 : -1, e.pause = 0;
    }
    e.show = null;
  }
  rebuild() {
    if (!this.walks.length) return;
    for (const a of this.people) a.real && this.real.release(a);
    for (const a of this.meshes.values()) this.scene.remove(a), a.dispose();
    this.meshes.clear();
    const e = this.max;
    if (this.people = [], this.squares) for (const a of this.squares) a.n = 0;
    const t = new Map();
    for (let a = 0; a < e; a++) {
      const i = {
        phase: Math.random() * 10,
        speed: Es(.07, .12),
        gait: 0,
        off: Es(-.22, .22)
      };
      this.seed(i, null), i.type = this.pickType(i.linger ? i.pos : i.w.mid), t.has(i.type) || t.set(i.type, []), t.get(i.type).push(i), this.people.push(i);
    }
    const s = new Color();
    for (const [a, i] of t) {
      const n = this.geos[a].clone(),
        o = i.length,
        r = {
          aPhase: new Ke(new Float32Array(o), 1),
          aGait: new Ke(new Float32Array(o), 1),
          aRate: new Ke(new Float32Array(o), 1),
          aSkin: new Ke(new Float32Array(o * 3), 3),
          aGarment: new Ke(new Float32Array(o * 3), 3)
        };
      for (const [h, d] of Object.entries(r)) n.setAttribute(h, d);
      const c = new ne(n, this.mat, o);
      c.frustumCulled = !1, c.userData.noAO = !0, c.castShadow = !1, c.receiveShadow = !1, i.forEach((h, d) => {
        h.mesh = c, h.idx = d, r.aPhase.setX(d, h.phase), r.aRate.setX(d, Math.PI * 2 * (h.speed / .095) * .9), s.set(Sa[Math.random() * Sa.length | 0]), r.aSkin.setXYZ(d, s.r, s.g, s.b);
        const f = fn[a];
        s.set(f[Math.random() * f.length | 0]), r.aGarment.setXYZ(d, s.r, s.g, s.b);
      }), c.userData.attrs = r, this.meshes.set(a, c), this.scene.add(c);
    }
  }
  makeGroup(e) {
    const t = new Map(),
      s = new Color(),
      a = [];
    for (const o of e) o.type = o.type || this.pickType(o.pos), t.has(o.type) || t.set(o.type, []), t.get(o.type).push(o);
    for (const [o, r] of t) {
      const c = this.geos[o].clone(),
        h = r.length,
        d = {
          aPhase: new Ke(new Float32Array(h), 1),
          aGait: new Ke(new Float32Array(h), 1),
          aRate: new Ke(new Float32Array(h), 1),
          aSkin: new Ke(new Float32Array(h * 3), 3),
          aGarment: new Ke(new Float32Array(h * 3), 3)
        };
      for (const [u, p] of Object.entries(d)) c.setAttribute(u, p);
      const f = new ne(c, this.mat, h);
      f.frustumCulled = !1, f.userData.noAO = !0, f.userData.attrs = d, r.forEach((u, p) => {
        u.mesh = f, u.idx = p, d.aPhase.setX(p, Math.random() * 10), d.aRate.setX(p, Math.PI * 2 * .8), d.aGait.setX(p, u.gait ?? 0), s.set(Sa[Math.random() * Sa.length | 0]), d.aSkin.setXYZ(p, s.r, s.g, s.b);
        const m = fn[o];
        s.set(m[Math.random() * m.length | 0]), d.aGarment.setXYZ(p, s.r, s.g, s.b), this.q.setFromAxisAngle(this.up, u.yaw || 0), this.m.compose(u.pos, this.q, this.one), f.setMatrixAt(p, this.m);
      }), this.scene.add(f), a.push(f);
    }
    const i = this,
      n = {
        items: e,
        meshes: a,
        visible: !0,
        set(o, r, c) {
          o.yaw = c, o.at.copy(r), o.real ? i.m.makeScale(0, 0, 0) : (i.q.setFromAxisAngle(i.up, c), i.m.compose(r, i.q, i.one)), o.mesh.setMatrixAt(o.idx, i.m);
        },
        commit() {
          for (const o of a) {
            o.instanceMatrix.needsUpdate = !0, o.userData.attrs.aGait.needsUpdate = !0;
            // a sphere round all its people, so off-screen and far-away crowds are skipped when drawing
            o.computeBoundingSphere(), o.boundingSphere.radius += .2, o.frustumCulled = !0;
          }
        },
        setVisible(o) {
          n.visible = o;
          for (const r of a) r.visible = o && !r.userData.far;
        }
      };
    for (const o of e) o.grp = n, o.at = o.pos.clone(), o.yaw === void 0 && (o.yaw = 0);
    return (this.groups || (this.groups = [])).push(n), n;
  }
  updateGroupsReal(e, t) {
    if (!this.groups || !t) return;
    const s = this.real.assignStatic(this.groups, t.position);
    for (const a of s) a.grp.set(a, a.at, a.yaw), a.grp.commit();
    for (const a of this.groups) if (a.visible) for (const i of a.items) i.real && this.real.pose(i, i.at, i.yaw, Math.max(0, i.gait ?? 0), i.speed ?? .07, e);
  }
  update(e, t, s) {
    // Fixed crowds (temple steps, stalls, bus stops, squares) are only drawn within a few hundred metres;
    // beyond that a person is a pixel or two, and there are thousands of them across the valley.
    if (s && (this.farTimer = (this.farTimer ?? 0) - Math.min(e, .1)) <= 0) {
      this.farTimer = .25;
      const range = this.max <= 200 ? 22 : 34, cp = s.position;
      // walkers too: from a few hundred metres up they are specks, so skip drawing them
      const high = cp.y - this.ground(cp.x, cp.z) > (this.max <= 200 ? 16 : 24);
      for (const m of this.meshes.values()) m.userData.high !== high && (m.userData.high = high, m.visible = !high);
      for (const g of this.groups || []) for (const m of g.meshes) {
        const bs = m.boundingSphere; if (!bs) continue;
        const far = Math.hypot(cp.x - bs.center.x, cp.z - bs.center.z) - bs.radius > range || cp.y - bs.center.y > range * 1.6;
        if (far !== !!m.userData.far) m.userData.far = far, m.visible = g.visible && !far;
      }
    }
    if (!this.people.length) return;
    e = Math.min(e, .1);
    const a = this.people.length,
      i = Math.round(a * this.density);
    if (s && (this.real.setView(s),this.real.assign(this.people, i, s.position)), this.reseedTimer -= e, this.reseedTimer <= 0 && s) {
      this.reseedTimer = .25;
      // walking at street level, bring everyone who is far away into the streets round you, so a lane in
      // Thamel or Asan is as busy as it really is; from the air, spread them over the whole city
      const street = s.position.y - this.ground(s.position.x, s.position.z) < .6;
      this.seedRange = street ? 32 : 110;
      let n = street ? 24 : 12;
      // at street level, about two thirds of everyone gather round you (enough for a busy lane, without
      // drawing every figure in the valley at once); the rest stay spread over the city
      if (street) {
        let near = 0;
        for (const p of this.people) (p.show || p.pos) && (p.show || p.pos).distanceTo(this.focus) < 40 && near++;
        n = Math.min(n, Math.max(0, Math.round(a * .64) - near));
      }
      for (let o = 0; o < a && n > 0; o++) {
        const r = this.people[this.rr = ((this.rr || 0) + 1) % a];
        (r.show || r.pos || this.focus).distanceTo(this.focus) > (street ? 40 : 140) && (this.seed(r, this.focus), n--);
      }
    }
    this.tick = (this.tick || 0) + 1;
    this.spacing.begin(this.people,i,this.groups||[]);
    for (let n = 0; n < a; n++) {
      // People more than ~180 m from the camera move on every third frame (with the time that passed), which
      // looks the same at that distance and saves most of the work when a street is full.
      let ee = e;
      { const o0 = this.people[n];
        if (s && o0.show && !o0.real && n < i && !o0.culled) {
          const fx = o0.show.x - s.position.x, fz = o0.show.z - s.position.z;
          if (fx * fx + fz * fz > 225) { o0.acc = (o0.acc || 0) + e; if ((this.tick + n) % 3) continue; ee = o0.acc; o0.acc = 0; }
          else o0.acc = 0;
        } }
      const o = this.people[n],
        r = o.mesh,
        c = r.userData.attrs,
        priorWalk=o.w,priorProgress=o.s,priorDirection=o.dir;
      if (n >= i) {
        o.real && this.real.release(o);
        this.m.makeScale(0, 0, 0), r.setMatrixAt(o.idx, this.m);
        continue;
      }
      if (s && o.show) {
        const dx = o.show.x - s.position.x, dy = o.show.y - s.position.y, dz = o.show.z - s.position.z;
        if (dx * dx + dy * dy + dz * dz > (this.cullRange || 42) ** 2) {
          o.culled || (o.real && this.real.release(o), this.m.makeScale(0, 0, 0), r.setMatrixAt(o.idx, this.m), o.culled = !0);
          continue;
        }
        o.culled = !1;
      }
      let h = !0;
      if (o.linger) {
        const u = this.d.subVectors(o.goal, o.pos);
        u.y = 0;
        const p = u.length();
        p < .04 ? (h = !1, o.wait -= ee, o.wait <= 0 && (o.goal.copy(this.inSquare(o.sq, o.pos)), o.wait = 3 + Math.random() * 9)) : (u.divideScalar(p), this.masks.clear(o.pos.x, o.pos.z, o.pos.x + u.x * Math.min(p, o.speed * .7 * ee), o.pos.z + u.z * Math.min(p, o.speed * .7 * ee)) ? o.pos.addScaledVector(u, Math.min(p, o.speed * .7 * ee)) : (o.goal.copy(o.pos), h = !1), o.pos.y = this.ground(o.pos.x, o.pos.z), o.face = Math.atan2(u.x, u.z)), this.p.copy(o.pos);
      } else {
        const u = o.w;
        if (o.pause > 0) o.pause -= ee, h = !1;else if (o.s += o.speed * o.dir * ee, o.s > u.len || o.s < 0) {
          const w = u.next[o.s > u.len ? 0 : 1];
          if (w.length && Math.random() < .85) {
            const S = w[Math.random() * w.length | 0];
            o.w = S.w, o.dir = S.dir, o.s = S.dir > 0 ? 0 : S.w.len;
          } else o.dir = -o.dir, o.s = ue.clamp(o.s, 0, u.len), o.pause = 1 + Math.random() * 2;
        }
        const p = o.w;
        let m = 0,
          g = p.cum.length - 1;
        for (; g - m > 1;) {
          const w = m + g >> 1;
          p.cum[w] <= o.s ? m = w : g = w;
        }
        const b = p.pts[m],
          v = p.pts[g];
        this.p.lerpVectors(b, v, ue.clamp((o.s - p.cum[m]) / Math.max(p.cum[g] - p.cum[m], 1e-6), 0, 1)), this.d.subVectors(v, b), this.d.y = 0, this.d.normalize();
        let x = o.off * o.dir;
        for (let w = 0; w < 3 && this.masks.blocked(this.p.x - this.d.z * x, this.p.z + this.d.x * x); w++) x *= w < 1 ? .5 : 0;
        this.p.x += -this.d.z * x, this.p.z += this.d.x * x, this.p.y = this.ground(this.p.x, this.p.z), h && (o.face = Math.atan2(this.d.x * o.dir, this.d.z * o.dir));
      }
      o.show ? (o.linger?o.show.copy(this.p):o.show.lerp(this.p, 1 - Math.exp(-ee * 6))) : o.show = this.p.clone();
      const spaced=this.spacing.resolve(o,o.show.x,o.show.z,o.speed*ee,this.spacingClear);
      if(!spaced){o.real&&this.real.release(o);this.m.makeScale(0,0,0);r.setMatrixAt(o.idx,this.m);o.show=null;continue;}
      o.show.set(spaced.x,this.ground(spaced.x,spaced.z),spaced.z);
      if(o.linger)o.pos.copy(o.show);
      else if(spaced.avoidance){o.w=priorWalk;o.s=priorProgress;o.dir=priorDirection;}
      h=h&&spaced.travelled>1e-6;
      if(h)o.face=Math.atan2(spaced.dx,spaced.dz);
      o.gait+=((h?1:0)-o.gait)*Math.min(1,ee*4);c.aGait.setX(o.idx,o.gait);
      if (this.masks.blocked(o.show.x, o.show.z)) {
        o.real && this.real.release(o);
        this.m.makeScale(0, 0, 0);
        r.setMatrixAt(o.idx, this.m);
        continue;
      }
      const d = o.face ?? 0;
      o.yaw === void 0 && (o.yaw = d);
      let f = d - o.yaw;
      if (f = Math.atan2(Math.sin(f), Math.cos(f)), o.yaw += f * Math.min(1, ee * 4), s && o.d2 < Pa && s.position.y - o.show.y < 1.5) {
        this.m.makeScale(0, 0, 0), r.setMatrixAt(o.idx, this.m);
        continue;
      }
      if (o.real) {
        this.real.pose(o, o.show, o.yaw, o.gait, ee>1e-4?spaced.travelled/ee:o.speed, ee), this.m.makeScale(0, 0, 0), r.setMatrixAt(o.idx, this.m);
        continue;
      }
      this.q.setFromAxisAngle(this.up, o.yaw), this.m.compose(o.show, this.q, this.one), r.setMatrixAt(o.idx, this.m);
    }
    for (const n of this.meshes.values()) n.instanceMatrix.needsUpdate = !0, n.userData.attrs.aGait.needsUpdate = !0;
    this.updateGroupsReal(e, s), this.uTime.value = t;
  }
}
class PigeonFlockSystem {
  constructor(scene, terrain, coords = [27.70415, 85.30625]) {
    this.scene = scene;
    this.terrain = terrain;
    this.center = Ae(...coords);
    this.center.y = terrain.heightAt(this.center.x, this.center.z);
    this.m = new Matrix4();
    this.q = new Quaternion();
    this.e = new Euler();
    this.p = new Vector3();
    this.s = new Vector3(1, 1, 1);
    this.clock = 0;
    this.mesh = null;
  }
  setQuality(quality) {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.dispose();
      this.model.geometry.dispose();
      this.model.material.dispose();
    }
    this.n = Math.min(12, Math.max(0, Math.round(quality.pigeons * .22)));
    this.model = createPigeonModel(this.n, .66);
    this.mesh = new ne(this.model.geometry, this.model.material, this.n);
    this.mesh.frustumCulled = false;
    const previous=this.birds||[];
    this.birds = Array.from({length:this.n},(_,i)=>previous[i]||createBirdFlight(i,this.n,2.8+Math.random()*2.6,1.05+Math.random()*.85));
    this.scene.add(this.mesh);
  }
  update(dt, time, day = 1) {
    if (!this.mesh) return;
    this.model.time.value = time;
    this.mesh.visible = day > .15;
    for (let i = 0; i < this.n; i++) {
      const b = this.birds[i];
      const pose=sampleBirdFlight(b,time,b.pose||=( {} ));
      const x=this.center.x+pose.x,z=this.center.z+pose.z;
      const ground=this.terrain.heightAt(x,z);
      if(this.collision&&b.corridorRevision!==this.collision.revision){b.ceiling=this.collision.flightCeiling(this.center.x,this.center.z,b.envelope,this.center.y+b.height+.12,true);b.corridorRevision=this.collision.revision;}
      const cruise=Math.max(this.center.y+b.height,b.ceiling??0);
      this.p.set(x,Math.max(ground+.3,cruise+pose.y-b.height),z);
      this.e.set(pose.bank,pose.yaw,pose.pitch,'YXZ');
      this.q.setFromEuler(this.e);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
      this.model.flight.setX(i, 1);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.model.flight.needsUpdate = true;
  }
}
class AirportSystem {
  constructor(e, t) {
    this.scene = e;
    const s = Ae(27.6799, 85.3518),
      a = Ae(27.7079, 85.3646);
    s.y = t.heightAt(s.x, s.z) + .05, a.y = t.heightAt(a.x, a.z) + .05, this.a = s, this.b = a;
    const i = a.clone().sub(s),
      n = i.length();
    i.normalize(), this.dir = i;
    const o = new E(new Ci(4.2, n), new I({
      color: 3816253,
      roughness: .95
    }));
    o.rotation.x = -Math.PI / 2, o.rotation.z = -Math.atan2(i.x, -i.z), o.position.copy(s).add(a).multiplyScalar(.5).add(new Vector3(0, .02, 0)), o.receiveShadow = !0, e.add(o), this.plane = Kc(), e.add(this.plane), this.t = Math.random(), this.headRot = Math.atan2(i.x, i.z);
  }
  update(e) {
    this.t = (this.t + e / 120) % 1;
    const t = this.t,
      s = this.plane.position,
      a = this.a,
      i = this.dir,
      n = this.a.distanceTo(this.b);
    if (t < .55) {
      const r = (1 - t / .55) * 900;
      s.copy(a).addScaledVector(i, -r), s.y = a.y + .5 + r * Math.tan(ue.degToRad(3.2)), this.plane.rotation.set(0, this.headRot, 0);
    } else if (t < .7) {
      const o = (t - .55) / .15,
        r = n * (1 - (1 - o) * (1 - o)) * .75;
      s.copy(a).addScaledVector(i, r), s.y = a.y + .5;
    } else {
      const o = (t - .7) / .3,
        r = n * .75 + o * 1100;
      s.copy(a).addScaledVector(i, r), s.y = a.y + .5 + Math.max(0, r - n * .75) * Math.tan(ue.degToRad(7)), this.plane.rotation.set(0, this.headRot, 0), this.plane.rotateX(-ue.degToRad(Math.min(8, o * 80)));
    }
  }
}
function Kc() {
  const l = new oe(),
    e = new I({
      color: 15921904,
      roughness: .4,
      metalness: .2
    }),
    t = new I({
      color: 11739178,
      roughness: .5
    }),
    s = new E(new Mr(.18, 2.6, 4, 10), e);
  s.rotation.x = Math.PI / 2, l.add(s);
  const a = new E(new B(3, .04, .5), e);
  a.position.set(0, -.05, .1), l.add(a);
  const i = new E(new B(1, .03, .3), e);
  i.position.set(0, .05, -1.3), l.add(i);
  const n = new E(new B(.04, .55, .4), t);
  n.position.set(0, .32, -1.35), l.add(n);
  for (const o of [-1, 1]) {
    const r = new E(new CylinderGeometry(.08, .08, .4, 8), e);
    r.rotation.x = Math.PI / 2, r.position.set(.7 * o, -.15, .25), l.add(r);
  }
  return l.traverse(o => {
    o.isMesh && (o.castShadow = !0);
  }), l;
}
class $c {
  constructor(e) {
    this.scene = e, this.uniforms = {
      uTime: {
        value: 0
      },
      uCover: {
        value: .3
      },
      uDay: {
        value: 1
      },
      uDusk: {
        value: 0
      },
      uSun: {
        value: new Vector3(0, 1, 0)
      },
      uSunCol: {
        value: new Color("#fff4e6")
      },
      uBright: {
        value: 2.4
      }
    };
    const t = new ae({
      uniforms: this.uniforms,
      side: Zn,
      transparent: !0,
      depthWrite: !1,
      fog: !1,
      vertexShader: `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime, uCover, uDay, uDusk, uBright; uniform vec3 uSun, uSunCol; varying vec3 vDir;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
          for (int i = 0; i < 6; i++) { s += a * n(p); p = r * p; a *= 0.5; } return s; }
        float dens(vec2 p){
          float base = fbm(p * 0.9 + vec2(uTime * 0.012, 0.0));
          float detail = fbm(p * 3.1 - vec2(uTime * 0.02, uTime * 0.006));
          float c = base * 0.75 + detail * 0.35;
          return smoothstep(1.02 - uCover * 0.62, 1.2 - uCover * 0.5, c);
        }
        void main(){
          vec3 d = normalize(vDir);
          if (d.y < 0.015) discard;
          vec2 p = d.xz / d.y * 2.2;                                   // cloud deck: ~2.5 km over a 12 m world unit
          float a = dens(p);
          if (a < 0.003) discard;
          // light: march a little toward the sun through the deck (self-shadow), forward scattering at the edges
          vec2 sd = normalize(uSun.xz + 1e-4) * 0.16;
          float occ = dens(p + sd) * 0.6 + dens(p + sd * 2.0) * 0.4;
          float lit = exp(-occ * 2.2);
          float mu = dot(d, normalize(uSun));
          float silver = pow(max(mu, 0.0), 8.0) * (1.0 - a) * 1.5;
          vec3 sunC = uSunCol * (0.75 + 0.6 * lit) + silver * uSunCol;
          vec3 base = mix(vec3(0.42, 0.45, 0.52), vec3(0.55, 0.5, 0.52), uDusk);        // bluish-grey bases
          vec3 col = mix(base, sunC, lit * 0.85 + 0.15);
          col = mix(col, vec3(0.36, 0.39, 0.43), smoothstep(0.55, 1.0, uCover) * 0.6);   // monsoon: heavy and grey
          col *= 0.18 + 0.82 * uDay;
          float fade = smoothstep(0.015, 0.16, d.y);                    // thin out into the haze at the horizon
          gl_FragColor = vec4(col * uBright, a * fade * (0.55 + 0.45 * uDay));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.mesh = new E(new SphereGeometry(7e3, 48, 24, 0, Math.PI * 2, 0, Math.PI * .5), t), this.mesh.frustumCulled = !1, this.mesh.renderOrder = -1, e.add(this.mesh), this.group = this.mesh;
  }
  setQuality(e) {
    this.mesh.visible = e.clouds !== 0;
  }
  update(e, t, s = .2, a, i = 0, n) {
    const o = this.uniforms;
    o.uTime.value += e, o.uDay.value = t, o.uCover.value = s, o.uDusk.value = i, a && o.uSun.value.copy(a), o.uSunCol.value.setRGB(1, .96 - .25 * i, .9 - .45 * i), n && this.mesh.position.copy(n.position);
  }
}
class Xc {
  constructor() {
    this.ctx = null, this.layers = {}, this.enabled = !1, this.mix = {
      city: 0,
      night: 0,
      birds: 0,
      wind: 0,
      temple: 0
    };
  }
  start() {
    if (this.ctx) return;
    const e = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = e.createGain(), this.master.gain.value = 0, this.master.connect(e.destination);
    const t = (a = "pink") => {
        const i = e.sampleRate * 4,
          n = e.createBuffer(2, i, e.sampleRate);
        for (let r = 0; r < 2; r++) {
          const c = n.getChannelData(r);
          let h = 0,
            d = 0,
            f = 0,
            u = 0;
          for (let p = 0; p < i; p++) {
            const m = Math.random() * 2 - 1;
            a === "brown" ? (u = (u + .02 * m) / 1.02, c[p] = u * 3.2) : (h = .997 * h + m * .029591, d = .985 * d + m * .032534, f = .95 * f + m * .048056, c[p] = (h + d + f + m * .05) * .6);
          }
        }
        const o = e.createBufferSource();
        return o.buffer = n, o.loop = !0, o.start(), o;
      },
      s = (a, i, n, o, r = .7) => {
        const c = e.createBiquadFilter();
        c.type = n, c.frequency.value = o, c.Q.value = r;
        const h = e.createGain();
        h.gain.value = 0, i.connect(c), c.connect(h), h.connect(this.master), this.layers[a] = {
          g: h,
          f: c
        };
      };
    s("city", t("brown"), "lowpass", 420), s("night", t("brown"), "lowpass", 220), s("wind", t("pink"), "bandpass", 520, .4), s("rain", t("pink"), "highpass", 1200, .5), s("rainLow", t("brown"), "lowpass", 600), this.birdGain = e.createGain(), this.birdGain.gain.value = 0, this.birdGain.connect(this.master), this.templeGain = e.createGain(), this.templeGain.gain.value = 0, this.templeGain.connect(this.master), this.hornGain = e.createGain(), this.hornGain.gain.value = 0, this.hornGain.connect(this.master), this.nextBird = 0, this.nextBell = 2, this.nextHorn = 1;
  }
  setEnabled(e) {
    this.enabled = e, e && (this.start(), this.ctx.resume()), this.ctx && this.master.gain.setTargetAtTime(e ? .55 : 0, this.ctx.currentTime, e ? 2.5 : .4), z.set("sound", e);
  }
  chirp(e) {
    const t = this.ctx,
      s = t.createOscillator(),
      a = t.createGain(),
      i = 2600 + Math.random() * 2200;
    s.type = "sine", s.frequency.setValueAtTime(i, e), s.frequency.exponentialRampToValueAtTime(i * (.6 + Math.random() * .8), e + .09), a.gain.setValueAtTime(0, e), a.gain.linearRampToValueAtTime(.06, e + .01), a.gain.exponentialRampToValueAtTime(1e-4, e + .12), s.connect(a), a.connect(this.birdGain), s.start(e), s.stop(e + .15);
  }
  bell(e) {
    const t = this.ctx,
      s = 420 + Math.random() * 240;
    for (const [a, i, n] of [[1, .12, 3.5], [2.76, .05, 2.2], [5.4, .03, 1.2], [8.9, .015, .6]]) {
      const o = t.createOscillator(),
        r = t.createGain();
      o.frequency.value = s * a, r.gain.setValueAtTime(i, e), r.gain.exponentialRampToValueAtTime(1e-4, e + n), o.connect(r), r.connect(this.templeGain), o.start(e), o.stop(e + n + .1);
    }
  }
  horn(e) {
    const t = this.ctx,
      s = t.createOscillator(),
      a = t.createOscillator(),
      i = t.createGain(),
      n = t.createBiquadFilter(),
      o = 380 + Math.random() * 260,
      r = .12 + Math.random() * .25;
    s.type = "square", a.type = "square", s.frequency.value = o, a.frequency.value = o * 1.26, n.type = "lowpass", n.frequency.value = 1400, i.gain.setValueAtTime(0, e), i.gain.linearRampToValueAtTime(.025, e + .02), i.gain.setValueAtTime(.025, e + r), i.gain.linearRampToValueAtTime(0, e + r + .05), s.connect(n), a.connect(n), n.connect(i), i.connect(this.hornGain), s.start(e), a.start(e), s.stop(e + r + .1), a.stop(e + r + .1);
  }
  setRain(e) {
    this.rainLevel = e;
  }
  thunder(e = 3) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx,
      s = t.currentTime + e,
      a = 3.5,
      i = t.createBuffer(1, t.sampleRate * a, t.sampleRate),
      n = i.getChannelData(0);
    let o = 0;
    for (let d = 0; d < n.length; d++) o = (o + .02 * (Math.random() * 2 - 1)) / 1.02, n[d] = o * 6;
    const r = t.createBufferSource();
    r.buffer = i;
    const c = t.createBiquadFilter();
    c.type = "lowpass", c.frequency.value = 180;
    const h = t.createGain();
    h.gain.setValueAtTime(0, s), h.gain.linearRampToValueAtTime(.5, s + .25), h.gain.exponentialRampToValueAtTime(.001, s + a), r.connect(c), c.connect(h), h.connect(this.master), r.start(s), r.stop(s + a);
  }
  noiseBurst(e, t, s, a, i) {
    const n = this.ctx,
      o = n.createBuffer(1, Math.ceil(n.sampleRate * t), n.sampleRate),
      r = o.getChannelData(0);
    for (let f = 0; f < r.length; f++) r[f] = Math.random() * 2 - 1;
    const c = n.createBufferSource();
    c.buffer = o;
    const h = n.createBiquadFilter();
    h.type = s, h.frequency.value = a;
    const d = n.createGain();
    d.gain.setValueAtTime(i, e), d.gain.exponentialRampToValueAtTime(5e-4, e + t), c.connect(h), h.connect(d), d.connect(this.master), c.start(e), c.stop(e + t);
  }
  firework(e = .5) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx,
      s = t.currentTime,
      a = s + e,
      i = t.createOscillator(),
      n = t.createGain();
    i.type = "sine", i.frequency.setValueAtTime(900, s), i.frequency.exponentialRampToValueAtTime(2400, s + .7), n.gain.setValueAtTime(0, s), n.gain.linearRampToValueAtTime(.025, s + .1), n.gain.linearRampToValueAtTime(0, s + .7), i.connect(n), n.connect(this.master), i.start(s), i.stop(s + .75);
    const o = .35 / (1 + e);
    this.noiseBurst(a + .2, 1.2, "lowpass", 260, o);
    for (let r = 0; r < 10; r++) this.noiseBurst(a + .35 + Math.random() * .9, .04, "highpass", 2500, o * .25);
  }
  dhime(e = .5) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx,
      s = t.currentTime,
      a = t.createOscillator(),
      i = t.createGain();
    a.type = "sine", a.frequency.setValueAtTime(140, s), a.frequency.exponentialRampToValueAtTime(70, s + .18), i.gain.setValueAtTime(.32 * e, s), i.gain.exponentialRampToValueAtTime(5e-4, s + .25), a.connect(i), i.connect(this.master), a.start(s), a.stop(s + .3), this.noiseBurst(s, .03, "bandpass", 900, .08 * e);
  }
  bhusya(e = .5) {
    !this.ctx || !this.enabled || this.noiseBurst(this.ctx.currentTime, .35, "highpass", 5e3, .05 * e);
  }
  cracker() {
    if (!this.ctx || !this.enabled) return;
    const e = this.ctx.currentTime,
      t = 1 + (Math.random() * 6 | 0),
      s = .06 + Math.random() * .1;
    for (let a = 0; a < t; a++) this.noiseBurst(e + a * (.05 + Math.random() * .08), .06, "bandpass", 1200 + Math.random() * 1500, s);
  }
  update(e, {
    altitude: t,
    cityProx: s,
    templeProx: a,
    night: i,
    traffic: n = 1
  }) {
    if (!this.ctx || !this.enabled) return;
    const o = this.ctx.currentTime,
      r = .6,
      c = Math.max(0, 1 - t / 160),
      h = (f, u) => f.gain.setTargetAtTime(u, o, r);
    h(this.layers.city.g, (.12 + .55 * c * s) * (1 - .7 * i) * n), h(this.layers.night.g, .25 * i * (.4 + .6 * c)), h(this.layers.wind.g, .06 + .3 * Math.min(1, t / 500) + .12 * (this.rainLevel || 0));
    const d = this.rainLevel || 0;
    h(this.layers.rain.g, .32 * d * (.5 + .5 * c)), h(this.layers.rainLow.g, .22 * d * c), this.layers.wind.f.frequency.setTargetAtTime(380 + 300 * Math.sin(o * .13), o, 1.5), h(this.birdGain, .5 * (1 - i) * Math.max(.2, c) * (1 - .85 * (this.rainLevel || 0))), h(this.templeGain, .7 * a * c), h(this.hornGain, .8 * c * s * (1 - .8 * i) * n), o > this.nextBird && (this.chirp(o + .02), Math.random() < .6 && this.chirp(o + .16), this.nextBird = o + .4 + Math.random() * 2.6), o > this.nextBell && (this.bell(o + .02), this.nextBell = o + 5 + Math.random() * 12), o > this.nextHorn && (this.horn(o + .02), Math.random() < .3 && this.horn(o + .35), this.nextHorn = o + 1.2 + Math.random() * 5);
  }
}
class Qc {
  constructor(e, t, s, a) {
    this.scene = e, this.camera = t, this.env = s, this.audio = a, this.level = 0, this.target = 0, this.count = 6e3, this.nextFlash = 6, this.flashT = 0, this.rainU = {
      uTime: $.uTime,
      uCenter: {
        value: new Vector3()
      },
      uLevel: {
        value: 0
      },
      uBox: {
        value: new Vector3(30, 20, 30)
      },
      uNight: $.uNight
    }, this.buildMist();
  }
  setQuality(e) {
    this.count = e.rain ?? 6e3, this.buildRain();
  }
  enable(e = {}) {
    this.target = e.rain ?? 1;
  }
  disable() {
    this.target = 0;
  }
  buildRain() {
    this.rain && (this.scene.remove(this.rain), this.rain.geometry.dispose());
    const e = this.count,
      t = new Float32Array(e * 2 * 3),
      s = new Float32Array(e * 2),
      a = new Float32Array(e * 2);
    for (let o = 0; o < e; o++) {
      const r = Math.random(),
        c = Math.random(),
        h = Math.random(),
        d = Math.random();
      t.set([r, c, h, r, c, h], o * 6), s[o * 2] = s[o * 2 + 1] = d, a[o * 2] = 0, a[o * 2 + 1] = 1;
    }
    const i = new J();
    i.setAttribute("position", new H(t, 3)), i.setAttribute("aSeed", new H(s, 1)), i.setAttribute("aEnd", new H(a, 1));
    const n = new ae({
      uniforms: this.rainU,
      transparent: !0,
      depthWrite: !1,
      vertexShader: `
        uniform float uTime; uniform vec3 uCenter; uniform vec3 uBox; uniform float uLevel;
        attribute float aSeed; attribute float aEnd; varying float vA;
        void main(){
          float speed = 9.0 + aSeed * 4.0;
          vec3 B2 = uBox * 2.0;
          vec3 base = position * B2;                       // world-anchored drop position in a repeating cell
          base.y -= uTime * speed;
          vec3 rel = mod(base - uCenter + uBox, B2) - uBox; // wrap around the camera so rain never runs out
          vec3 wp = uCenter + rel;
          wp.x += aEnd * 0.08; wp.y += aEnd * (0.32 + aSeed * 0.2);   // streak with a slight wind slant
          vA = step(aSeed, uLevel) * (0.25 + 0.35 * aEnd);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: `
        uniform float uNight; varying float vA;
        void main(){ vec3 c = mix(vec3(0.78, 0.82, 0.88), vec3(0.35, 0.4, 0.5), uNight); gl_FragColor = vec4(c, vA); }`
    });
    this.rain = new qa(i, n), this.rain.frustumCulled = !1, this.rain.visible = !1, this.scene.add(this.rain);
  }
  buildMist() {
    const e = document.createElement("canvas");
    e.width = 256, e.height = 128;
    const t = e.getContext("2d");
    for (let a = 0; a < 26; a++) {
      const i = 20 + Math.random() * 216,
        n = 50 + Math.random() * 40,
        o = 20 + Math.random() * 40,
        r = t.createRadialGradient(i, n, 0, i, n, o);
      r.addColorStop(0, "rgba(255,255,255,0.45)"), r.addColorStop(1, "rgba(255,255,255,0)"), t.fillStyle = r, t.fillRect(0, 0, 256, 128);
    }
    const s = new so(e);
    s.colorSpace = Zt, this.mist = new oe();
    for (let a = 0; a < 28; a++) {
      const i = a / 28 * Math.PI * 2 + Math.random() * .2,
        n = 900 + Math.random() * 450,
        o = new eo(new to({
          map: s,
          transparent: !0,
          depthWrite: !1,
          opacity: 0,
          color: 14673130
        }));
      o.position.set(60 + Math.cos(i) * n, 35 + Math.random() * 45, 150 + Math.sin(i) * n), o.scale.set(520 + Math.random() * 300, 110 + Math.random() * 60, 1), this.mist.add(o);
    }
    this.scene.add(this.mist);
  }
  update(e, t, s, a) {
    this.level += (this.target - this.level) * Math.min(1, e * .35), Math.abs(this.level - this.target) < .002 && (this.level = this.target);
    const i = this.level;
    this.env.cloud = Math.min(1, i * 1.1), $.uWet.value = ue.smoothstep(i, .15, .85);
    const n = i > .01 && s < 420;
    if (this.rain.visible = n, n) {
      this.rainU.uCenter.value.copy(this.camera.position);
      const o = ue.clamp(s * .7, 18, 70);
      this.rainU.uBox.value.set(o, o * .7, o), this.rainU.uLevel.value = i * (1 - ue.smoothstep(s, 160, 420));
    }
    for (const o of this.mist.children) o.material.opacity = i * .75, o.material.color.setScalar(.25 + .65 * (1 - a)), o.position.x += e * 1.5, o.position.x > 1600 && (o.position.x -= 3e3);
    this.env.flash = Math.max(0, this.env.flash - e * 6), i > .6 && (this.nextFlash -= e, this.nextFlash <= 0 && (this.env.flash = .6 + Math.random() * .4, this.flashT = .12 + Math.random() * .15, this.audio?.thunder?.(1.5 + Math.random() * 4), this.nextFlash = 9 + Math.random() * 22), this.flashT > 0 && (this.flashT -= e, this.flashT <= 0 && (this.env.flash = Math.max(this.env.flash, .4)))), this.audio?.setRain?.(i);
  }
}
const pn = [[27.703, 85.3152], [27.7008, 85.3149], [27.6731, 85.3141], [27.6728, 85.4206]],
  mn = [[27.70728, 85.31228, 6], [27.70602, 85.30961, 5], [27.70316, 85.31295, 7], [27.7025, 85.31155, 4]],
  bn = [27.7046, 85.3149],
  gn = ["#e53935", "#fdd835", "#1e88e5", "#43a047", "#8e24aa", "#fb8c00", "#ffffff", "#00acc1", "#d81b60", "#3949ab"],
  vn = ["#1565c0", "#c62828", "#2e7d32", "#f9a825", "#6a1b9a", "#ef6c00", "#00838f"],
  wn = ["#e53935", "#fdd835", "#ff7043", "#8d6e63", "#43a047", "#ec407a", "#7e57c2", "#ffca28"],
  Ot = (l, e) => l + Math.random() * (e - l);
class Yc {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    streetsFor: a
  }) {
    this.scene = e, this.terrain = t, this.pedestrians = s, this.streetsFor = a, this.group = new oe(), this.group.name = "festival:dashain", this.group.visible = !1, e.add(this.group), this.level = 0, this.target = 0, this.built = !1, this.kiteCenter = new Vector3(1e9, 0, 0), this.maxKites = 140;
  }
  ground(e, t) {
    return Math.max(this.terrain.heightAt(e, t), 0);
  }
  setQuality(e) {
    this.maxKites = e.kites ?? (/Mobile/.test(e.label) ? 80 : 200), this.built && this.buildKites(this.kiteCenter);
  }
  enable() {
    this.target = 1, this.built || this.build(), this.group.visible = !0, this.addCrowds();
  }
  disable() {
    this.target = 0, this.removeCrowds();
  }
  build() {
    this.built = !0, this.buildPings(), this.buildGoats();
  }
  buildPings() {
    const e = new I({
        color: 11901530,
        roughness: .8
      }),
      t = new I({
        color: 9072453,
        roughness: 1
      });
    this.swings = [];
    for (const [s, a] of pn) {
      const i = Ae(s, a);
      i.y = this.ground(i.x, i.z);
      const n = new oe();
      n.position.copy(i), n.rotation.y = Math.random() * Math.PI;
      const o = 3.4,
        r = .9,
        c = new Vector3(0, o, 0);
      for (const [p, m] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const g = new Vector3(p * r, 0, m * r * .55),
          b = g.distanceTo(c),
          v = new E(new CylinderGeometry(.025, .04, b * 1.06, 6), e);
        v.position.copy(g).add(c).multiplyScalar(.5), v.lookAt(c), v.rotateX(Math.PI / 2), n.add(v);
      }
      const h = new E(new Jt(.09, .03, 6, 12), new I({
        color: 16748288,
        roughness: .9
      }));
      h.position.set(0, o - .05, 0), h.rotation.x = Math.PI / 2, n.add(h);
      const d = new oe();
      d.position.copy(c), n.add(d);
      const f = o - .45;
      for (const p of [-1, 1]) {
        const m = new E(new CylinderGeometry(.008, .008, f, 4), t);
        m.position.set(p * .12, -f / 2, 0), d.add(m);
      }
      const u = new E(new B(.32, .03, .1), e);
      u.position.set(0, -f, 0), d.add(u), d.add(Zc(-f)), this.swings.push({
        pivot: d,
        phase: Math.random() * 6,
        amp: Ot(.55, .8)
      }), this.group.add(n);
    }
  }
  buildMarkets() {
    const e = this.pedestrians.walks,
      t = [];
    for (const [u, p, m] of mn) {
      const g = Ae(u, p),
        b = e.filter(v => v.pts.some(x => Math.hypot(x.x - g.x, x.z - g.z) < m));
      for (const v of b) for (let x = 0; x < v.pts.length - 1; x++) {
        const w = v.pts[x],
          S = v.pts[x + 1],
          A = w.distanceTo(S),
          C = S.clone().sub(w).normalize(),
          D = new Vector3(-C.z, 0, C.x);
        for (let R = .3; R < A; R += .42) {
          const F = w.clone().addScaledVector(C, R);
          if (Math.hypot(F.x - g.x, F.z - g.z) > m || Math.random() < .35) continue;
          const N = Math.random() < .5 ? -1 : 1;
          F.addScaledVector(D, N * Ot(.32, .42)), t.push({
            p: F,
            ang: Math.atan2(C.x, C.z)
          });
        }
      }
    }
    if (this.stallCount = t.length, !t.length) return;
    const s = t.length,
      a = new ne(new B(.3, .12, .2).translate(0, .06, 0), new I({
        color: 7162929,
        roughness: .9
      }), s),
      i = new ne(new B(.26, .05, .16).translate(0, .145, 0), new I({
        roughness: .8
      }), s),
      n = new ne(new B(.4, .012, .3).translate(0, .3, 0), new I({
        roughness: .7,
        side: nt
      }), s),
      o = new ne(new CylinderGeometry(.006, .006, .3, 4).translate(.18, .15, .13), new I({
        color: 4473924
      }), s),
      r = new Matrix4(),
      c = new Quaternion(),
      h = new Vector3(0, 1, 0),
      d = new Vector3(1, 1, 1),
      f = new Color();
    t.forEach((u, p) => {
      u.p.y = this.ground(u.p.x, u.p.z) + .03, c.setFromAxisAngle(h, u.ang), r.compose(u.p, c, d), a.setMatrixAt(p, r), i.setMatrixAt(p, r), n.setMatrixAt(p, r), o.setMatrixAt(p, r), i.setColorAt(p, f.set(wn[Math.random() * wn.length | 0])), n.setColorAt(p, f.set(vn[Math.random() * vn.length | 0]));
    });
    for (const u of [a, i, n, o]) u.castShadow = !0, u.receiveShadow = !0, this.group.add(u);
  }
  buildGoats() {
    const e = Ae(...bn);
    e.y = this.ground(e.x, e.z);
    const t = new B(.11, .06, .04).translate(0, .07, 0),
      s = new B(.035, .035, .03).translate(.065, .1, 0),
      a = [[.04, .012], [.04, -.012], [-.04, .012], [-.04, -.012]].map(([u, p]) => new B(.01, .045, .01).translate(u, .022, p)),
      i = Jc([t, s, ...a]),
      n = 36,
      o = new ne(i, new I({
        roughness: .95
      }), n),
      r = new Matrix4(),
      c = new Quaternion(),
      h = new Vector3(0, 1, 0),
      d = new Vector3(2, 2, 2),
      f = new Color();
    for (let u = 0; u < n; u++) {
      const p = e.clone().add(new Vector3(Ot(-2.2, 2.2), 0, Ot(-1.4, 1.4)));
      c.setFromAxisAngle(h, Math.random() * Math.PI * 2), o.setMatrixAt(u, r.compose(p, c, d)), o.setColorAt(u, f.set(["#2b2522", "#f2efe9", "#6b4a32", "#3b302a", "#a07850"][Math.random() * 5 | 0]));
    }
    o.castShadow = !0, this.goats = o, this.group.add(o);
  }
  buildKites(e) {
    this.kites && (this.group.remove(this.kites, this.strings), this.kites.geometry.dispose(), this.strings.geometry.dispose()), this.kiteCenter.copy(e);
    const t = this.maxKites,
      s = new J();
    s.setAttribute("position", new G([0, .22, 0, -.16, .04, 0, 0, -.18, 0, 0, .22, 0, 0, -.18, 0, .16, .04, 0, -.015, -.18, 0, .015, -.18, 0, 0, -.42, 0], 3)), s.computeVertexNormals();
    const a = new I({
      side: nt,
      roughness: .6
    });
    this.kites = new ne(s, a, t), this.kites.frustumCulled = !1, this.kiteData = [];
    const i = new Color(),
      n = new Vector3(.8, 0, -.6).normalize();
    for (let r = 0; r < t; r++) {
      const c = Math.random() * Math.PI * 2,
        h = 6 + Math.random() * 110,
        d = new Vector3(e.x + Math.cos(c) * h, 0, e.z + Math.sin(c) * h);
      d.y = this.ground(d.x, d.z) + Ot(1, 2.4);
      const f = Ot(4, 9),
        u = n.clone().multiplyScalar(f * .6).add(new Vector3(Ot(-1.5, 1.5), f * .8, Ot(-1.5, 1.5)));
      this.kiteData.push({
        anchor: d,
        off: u,
        phase: Math.random() * 10,
        sp: Ot(.6, 1.4)
      }), this.kites.setColorAt(r, i.set(gn[Math.random() * gn.length | 0]));
    }
    const o = new J();
    o.setAttribute("position", new H(new Float32Array(t * 6), 3)), this.strings = new qa(o, new Ai({
      color: 16777215,
      transparent: !0,
      opacity: .35
    })), this.strings.frustumCulled = !1, this.group.add(this.kites, this.strings);
  }
  addCrowds() {
    const e = this.pedestrians;
    if (!(!e.squares || this.extra)) {
      this.extra = [];
      for (const [t, s, a] of mn) {
        const i = Ae(t, s);
        i.y = e.ground(i.x, i.z), this.extra.push({
          c: i,
          r: a * .5
        });
      }
      for (const [t, s] of pn) {
        const a = Ae(t, s);
        a.y = e.ground(a.x, a.z), this.extra.push({
          c: a,
          r: 2.2
        });
      }
      {
        const t = Ae(...bn);
        t.y = e.ground(t.x, t.z), this.extra.push({
          c: t,
          r: 3
        });
      }
      e.squares.push(...this.extra);
      for (const t of e.people) t.linger && Math.random() < .6 && (t.sq = this.extra[Math.random() * this.extra.length | 0], t.goal.copy(t.sq.c));
    }
  }
  removeCrowds() {
    const e = this.pedestrians;
    if (this.extra) {
      e.squares = e.squares.filter(t => !this.extra.includes(t));
      for (const t of e.people) t.linger && this.extra.includes(t.sq) && (t.sq = e.squares[Math.random() * e.squares.length | 0], t.goal.copy(t.sq.c));
      this.extra = null;
    }
  }
  update(e, t, s) {
    if (this.level += (this.target - this.level) * Math.min(1, e * .8), this.level < .01 && this.target === 0) {
      this.group.visible = !1;
      return;
    }
    (!this.kites || s.distanceTo(this.kiteCenter) > 90) && this.buildKites(s), !this.marketsBuilt && this.pedestrians.walks.length && (this.marketsBuilt = !0, this.buildMarkets()), this.target === 1 && !this.extra && this.addCrowds();
    const a = this.level,
      i = new Matrix4(),
      n = new Quaternion(),
      o = new Euler(),
      r = new Vector3(),
      c = new Vector3(1.8 * a, 1.8 * a, 1.8 * a),
      h = this.strings.geometry.attributes.position;
    for (let d = 0; d < this.kiteData.length; d++) {
      const f = this.kiteData[d],
        u = Math.sin(t * f.sp + f.phase),
        p = Math.cos(t * f.sp * .7 + f.phase * 1.3);
      r.copy(f.anchor).addScaledVector(f.off, a), r.x += u * .6, r.z += p * .5, r.y += Math.sin(t * f.sp * 1.3 + f.phase) * .25, o.set(-.5 + p * .15, Math.atan2(f.off.x, f.off.z) + Math.PI, u * .5), n.setFromEuler(o), this.kites.setMatrixAt(d, i.compose(r, n, c)), h.setXYZ(d * 2, f.anchor.x, f.anchor.y, f.anchor.z), h.setXYZ(d * 2 + 1, r.x, r.y - .3 * a, r.z);
    }
    this.kites.instanceMatrix.needsUpdate = !0, h.needsUpdate = !0, this.strings.material.opacity = .35 * a;
    for (const d of this.swings) d.pivot.rotation.x = Math.sin(t * 1.1 + d.phase) * d.amp * a;
    this.group.children.forEach(d => {
      d.isInstancedMesh && d !== this.kites && (d.visible = a > .05);
    });
  }
}
function Zc(l) {
  const e = new oe(),
    t = new I({
      color: ["#c2185b", "#1565c0", "#f9a825", "#2e7d32"][Math.random() * 4 | 0],
      roughness: .85
    }),
    s = new I({
      color: 10250822,
      roughness: .8
    }),
    a = new I({
      color: 657672
    }),
    i = new E(new CylinderGeometry(.03, .035, .1, 6), t);
  i.position.y = l + .07, e.add(i);
  const n = new E(new SphereGeometry(.022, 8, 6), s);
  n.position.y = l + .145, e.add(n);
  const o = new E(new SphereGeometry(.023, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), a);
  o.position.y = l + .148, e.add(o);
  for (const r of [-1, 1]) {
    const c = new E(new CylinderGeometry(.007, .007, .11, 4), s);
    c.position.set(r * .1, l + .11, 0), c.rotation.z = r * .15, e.add(c);
    const h = new E(new CylinderGeometry(.01, .009, .1, 4), t);
    h.position.set(r * .02, l - .04, .03), h.rotation.x = .4, e.add(h);
  }
  return e;
}
function Jc(l) {
  const e = [];
  for (const s of l) {
    const a = (s.index ? s.toNonIndexed() : s).attributes.position.array;
    e.push(...a);
  }
  const t = new J();
  return t.setAttribute("position", new G(e, 3)), t.computeVertexNormals(), t;
}
const rs = (l, e) => l + Math.random() * (e - l),
  xn = ["monk", "monk", "monk", "sari", "kurta", "modernWoman", "modernMan", "daura", "haku"];
class eh {
  constructor({
    pedestrians: e,
    terrain: t
  }) {
    this.P = e, this.terrain = t, this.ready = !1;
  }
  ground(e, t) {
    return Math.max(this.surfaceHeight?this.surfaceHeight(e,t):this.terrain.heightAt(e, t),0)+(this.surfaceHeight?.003:.03);
  }
  init(e) {
    const t = [];
    for (const [a, i] of Object.entries(e.stand)) if (a !== "Crowd_Pashupati") for (const [n, o] of i) {
      const r = yt(n, o, 0);
      r.x += rs(-.03, .03), r.z += rs(-.03, .03), r.y = this.ground(r.x, r.z), t.push({
        pos: r,
        yaw: Math.random() * Math.PI * 2,
        gait: 0
      });
    }
    for (const a of t) {
      let i = null,
        n = .35;
      for (const o of t) {
        if (o === a) continue;
        const r = o.pos.distanceTo(a.pos);
        r < n && (n = r, i = o);
      }
      i && (a.yaw = Math.atan2(i.pos.x - a.pos.x, i.pos.z - a.pos.z) + rs(-.3, .3));
    }
    this.stand = this.P.makeGroup(t), this.stand.commit();
    const s = [];
    for (const a of e.kora) {
      const i = yt(a.c[0], a.c[1], 0);
      for (let n = 0; n < a.n; n++) {
        const o = n / a.n * Math.PI * 2 + rs(-.05, .05),
          r = a.r + rs(-.07, .07);
        s.push({
          c: i,
          r,
          th: o,
          w: rs(.055, .085) / r,
          pos: new Vector3(),
          type: xn[Math.random() * xn.length | 0],
          gait: 1
        });
      }
    }
    for (const a of s) a.pos.set(a.c.x + Math.cos(a.th) * a.r, 0, a.c.z + Math.sin(a.th) * a.r), a.pos.y = this.ground(a.pos.x, a.pos.z), a.yaw = 0;
    this.kora = this.P.makeGroup(s), this.kora.commit(), this.koraCentre = s[0]?.c, this.ready = !0, this.cull(), this.P.masks.onLoad(() => this.cull());
  }
  cull() {
    const e = this.P.masks;
    let t = 0;
    for (const s of this.stand.items) {
      if (s.hidden || !e.blocked(s.pos.x, s.pos.z)) continue;
      const a = e.nearestOpen(s.pos.x, s.pos.z, .45);
      a ? (s.pos.set(a[0], 0, a[1]), s.pos.y = this.ground(a[0], a[1])) : (s.hidden = !0, s.pos.y = -50), this.stand.set(s, s.pos, s.yaw), t++;
    }
    t && this.stand.commit();
  }
  update(e, t) {
    if (this.ready) {
      if (Math.random() < e * 2) {
        const s = this.stand.items[Math.random() * this.stand.items.length | 0];
        s.yaw += rs(-.6, .6), this.stand.set(s, s.pos, s.yaw), this.stand.commit();
      }
      if (this.koraCentre && t.distanceTo(this.koraCentre) < 160) {
        for (const s of this.kora.items) s.th += s.w * e, s.pos.set(s.c.x + Math.cos(s.th) * s.r, 0, s.c.z + Math.sin(s.th) * s.r), s.pos.y = this.ground(s.pos.x, s.pos.z), this.kora.set(s, s.pos, Math.atan2(-Math.sin(s.th), Math.cos(s.th)));
        this.kora.commit();
      }
    }
  }
}
function th(l, {
  pick: e
} = {}) {
  const t = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window || new URLSearchParams(location.search).has("touch");
  if (l.joy = {
    x: 0,
    y: 0,
    up: 0
  }, !t) return;
  const s = document.createElement("style");
  s.textContent = `
    .joy { position: fixed; left: 16px; bottom: calc(230px + env(safe-area-inset-bottom)); width: 100px; height: 100px; border-radius: 50%;
      transition: opacity .2s; opacity: .7; }
    .joy.drag { opacity: 1; }
    body.walking .joy { left: 22px; bottom: calc(30px + env(safe-area-inset-bottom)); width: 104px; height: 104px; opacity: .55; }
    body.walking .joy.drag { opacity: 1; }
    .joy-zone { position: fixed; left: 0; bottom: 0; width: 46vw; height: 42vh; z-index: 29; touch-action: none; display: none; }
    body.walking .joy-zone { display: block; }
    .joy {
      background: rgba(20,18,16,.32); border: 1px solid rgba(255,255,255,.22); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      touch-action: none; z-index: 30; display: none; }
    .joy.on { display: block; }
    .joy .knob { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
      background: rgba(255,255,255,.85); box-shadow: 0 2px 10px rgba(0,0,0,.35); transition: transform .12s ease-out; }
    .joy .knob.drag { transition: none; }
    .joy .hint { position: absolute; inset: 0; color: rgba(255,255,255,.55); font: 600 10px/1 system-ui; letter-spacing: .08em; pointer-events: none; }
    .joy .hint span { position: absolute; left: 50%; transform: translateX(-50%); }
    .joy .hint .f { top: 8px; } .joy .hint .b { bottom: 8px; }
    .joy-ud { position: fixed; left: 126px; bottom: calc(236px + env(safe-area-inset-bottom)); opacity: .75; display: none; flex-direction: column; gap: 10px; z-index: 30; }
    .joy-ud.on { display: flex; }
    .joy-ud button { width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(255,255,255,.22); background: rgba(20,18,16,.32);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); color: #fff; font-size: 18px; touch-action: none; }
  `, document.head.appendChild(s);
  const a = document.createElement("div");
  a.className = "joy",a.setAttribute("role","group"),a.setAttribute("aria-label","Camera movement: drag to move, or use W A S D on a keyboard"), a.innerHTML = '<div class="hint"><span class="f">▲</span><span class="b">▼</span></div><div class="knob"></div>';
  const i = a.querySelector(".knob"),
    n = document.createElement("div");
  n.className = "joy-ud", n.innerHTML = '<button aria-label="Rise">↑</button><button aria-label="Descend">↓</button>', document.body.append(a, n);
  const zone = document.createElement("div"); zone.className = "joy-zone"; zone.setAttribute("aria-hidden", "true"); document.body.append(zone);
  z.on("walking",active=>n.classList.toggle("on",!active&&a.classList.contains("on")));
  let o = null,
    r = 0,
    c = 0;
  const h = 46,
    d = x => {
      let w = x.clientX - r,
        S = x.clientY - c;
      const A = Math.hypot(w, S);
      A > h && (w *= h / A, S *= h / A), i.style.transform = `translate(${w}px, ${S}px)`, l.joy.x = w / h, l.joy.y = -S / h;
    };
  a.addEventListener("pointerdown", x => {
    o = x.pointerId, a.setPointerCapture(o), i.classList.add("drag"), a.classList.add("drag");
    const w = a.getBoundingClientRect();
    r = w.left + w.width / 2, c = w.top + w.height / 2, d(x), l.cancelFlight(), x.preventDefault(), x.stopPropagation();
  }), a.addEventListener("pointermove", x => {
    x.pointerId === o && (d(x), x.preventDefault());
  });
  // walking: put a thumb down anywhere in the lower left and the stick centres under it
  zone.addEventListener("pointerdown", x => {
    o = x.pointerId, zone.setPointerCapture(o), i.classList.add("drag"), a.classList.add("drag");
    r = x.clientX, c = x.clientY;
    a.style.left = r - a.offsetWidth / 2 + "px", a.style.top = c - a.offsetHeight / 2 + "px", a.style.bottom = "auto";
    d(x), l.cancelFlight(), x.preventDefault(), x.stopPropagation();
  }), zone.addEventListener("pointermove", x => {
    x.pointerId === o && (d(x), x.preventDefault());
  });
  const home = () => { a.style.left = a.style.top = a.style.bottom = ""; a.classList.remove("drag"); };
  const f = x => {
    x.pointerId === o && (o = null, i.classList.remove("drag"), i.style.transform = "", l.joy.x = l.joy.y = 0, home());
  };
  zone.addEventListener("pointerup", f), zone.addEventListener("pointercancel", f), zone.addEventListener("lostpointercapture", f);
  const resetTouch=()=>{o=null;i.classList.remove("drag");i.style.transform="";l.joy.x=l.joy.y=l.joy.up=0;home();};
  a.addEventListener("lostpointercapture",resetTouch);
  addEventListener("blur",resetTouch);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)resetTouch();});
  a.addEventListener("pointerup", f), a.addEventListener("pointercancel", f);
  const [u, p] = n.querySelectorAll("button"),
    m = (x, w) => {
      x.addEventListener("pointerdown", A => {
        l.joy.up = w, x.setPointerCapture(A.pointerId), A.preventDefault(), A.stopPropagation();
      });
      const S = () => {
        l.joy.up = 0;
      };
      x.addEventListener("pointerup", S), x.addEventListener("pointercancel", S),x.addEventListener("lostpointercapture",S);
    };
  m(u, 1), m(p, -1);
  let g = 0,
    b = 0,
    v = 0;
  return l.controls.domElement.addEventListener("pointerup", x => {
    if (x.pointerType !== "touch") return;
    const w = performance.now();
    if (w - g < 320 && Math.hypot(x.clientX - b, x.clientY - v) < 30 && e) {
      const S = e(x.clientX, x.clientY);
      if (S) {
        const A = Math.max(6, Math.min(l.camera.position.distanceTo(l.controls.target) * .6, 60));
        l.flyTo(S, {
          distance: A,
          elevation: 30,
          duration: 1.4
        });
      }
      g = 0;
    } else g = w, b = x.clientX, v = x.clientY;
  }), {
    setVisible(x) {
      a.classList.toggle("on", x), n.classList.toggle("on", x&&!l.walkMode);
    }
  };
}
let roadLodWorker = null, roadLodSeq = 0;
const sh = [.9, .7, .5, .3],
  ah = [3881790, 4408134, 4999752, 7235166];
class ih {
  constructor(e, t, s, a) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      hide: s,
      hideCount: a
    }), this.group = new oe(), this.group.name = "road-lod", e.add(this.group), this.maxClass = 3;
  }
  async load(e = "assets/valley/road-lod") {
    try {
      const early = takeEarlyLod(e),
        t = early ? await early.meta : await fetch(ht(e + ".json"), {
          cache: "no-cache"
        }).then(a => a.json()),
        s = early ? await early.bin : await fetch(ht(e + ".bin") + "?v=" + t.values).then(a => a.arrayBuffer());
      if (s.byteLength !== t.values * 2) throw new Error("road-lod truncated");
      this.meta = t, this.data = new Int16Array(s), this.build();
    } catch (t) {
      console.warn("road layer skipped", t);
    }
    return this;
  }
  setQuality(e) {
    const t = /Mobile/.test(e.label) ? 2 : 3;
    t !== this.maxClass && (this.maxClass = t, this.data && this.build());
  }
  material(e) {
    const t = new I({
      color: ah[e],
      roughness: .92,
      metalness: 0,
      polygonOffset: !0,
      polygonOffsetFactor: -2 - e,
      polygonOffsetUnits: -2 - e
    });
    return t.onBeforeCompile = s => {
      s.uniforms.uHide = this.hide, s.uniforms.uHideCount = this.hideCount, s.uniforms.uWet = $.uWet, s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vRW;`).replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
vRW = (modelMatrix * vec4(transformed, 1.0)).xyz;`), s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vRW; uniform vec4 uHide[12]; uniform int uHideCount; uniform float uWet;`).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          for (int i = 0; i < 12; i++) { if (i >= uHideCount) break; vec4 r = uHide[i];
            if (vRW.x > r.x && vRW.x < r.z && vRW.z > r.y && vRW.z < r.w) discard; }`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.15, uWet); diffuseColor.rgb *= 1.0 - 0.3 * uWet;`);
    }, t;
  }
  // built in a worker (road-lod-build.js) so the main thread stays free while the opening district loads; the
  // in-page builder below remains the fallback
  build() {
    const seq = this.buildSeq = (this.buildSeq || 0) + 1, T = this.terrain;
    if (!T.grid || T.patches?.length || typeof Worker == "undefined") return this.buildSync();
    try {
      roadLodWorker ||= new Worker(new URL("../road-lod-build.js", import.meta.url), { type: "module" });
    } catch { return this.buildSync(); }
    const id = ++roadLodSeq;
    roadLodWorker.postMessage({ id, job: { data: this.data, scale: this.meta.scale, maxClass: this.maxClass, widths: sh }, terrain: { grid: T.grid, W: T.W, H: T.H, minX: T.box.min.x, minZ: T.box.min.z, sx: T.sx, sz: T.sz } });
    const done = event => {
      if (event.data.id !== id) return;
      roadLodWorker.removeEventListener("message", done), roadLodWorker.removeEventListener("error", failed);
      if (seq !== this.buildSeq) return;
      if (event.data.error) return console.warn("road worker", event.data.error), this.buildSync();
      this.addClasses(event.data.out.map(c => c && { pos: c.pos, nor: c.nor }));
    }, failed = () => { roadLodWorker.removeEventListener("message", done), roadLodWorker = null; seq === this.buildSeq && this.buildSync(); };
    roadLodWorker.addEventListener("message", done), roadLodWorker.addEventListener("error", failed);
  }
  addClasses(classes) {
    for (const i of [...this.group.children]) this.group.remove(i), i.geometry.dispose(), i.material.dispose();
    classes.forEach((c, n) => {
      if (!c) return;
      const o = new J();
      o.setAttribute("position", new G(c.pos, 3)), o.setAttribute("normal", new G(c.nor, 3)), o.computeBoundingSphere(), o.computeBoundingBox();
      for (const at of Object.values(o.attributes)) at.onUpload(function () { this.array = null; });
      const r = new E(o, detailAsphalt(this.material(n), .9));
      r.receiveShadow = !0, r.renderOrder = -1, this.group.add(r);
    });
  }
  buildSync() {
    this.buildSeq = (this.buildSeq || 0) + 1;
    for (const i of [...this.group.children]) this.group.remove(i), i.geometry.dispose(), i.material.dispose();
    const e = this.data,
      t = this.meta.scale,
      s = [[], [], [], []],
      a = (i, n) => this.terrain.heightAt(i, n) + .015;
    for (let i = 0; i < e.length;) {
      const n = e[i],
        o = e[i + 1];
      i += 2;
      const r = [];
      for (let d = 0; d < o; d++, i += 2) r.push([e[i] / t, e[i + 1] / t]);
      if (n > this.maxClass) continue;
      const c = sh[n] / 2,
        h = s[n];
      for (let d = 0; d < r.length - 1; d++) {
        const [f, u] = r[d],
          [p, m] = r[d + 1],
          g = Math.hypot(p - f, m - u);
        if (g < 1e-4) continue;
        const b = -(m - u) / g * c,
          v = (p - f) / g * c,
          x = Math.max(1, Math.ceil(g / 2));
        for (let w = 0; w < x; w++) {
          const S = w / x,
            A = (w + 1) / x,
            C = f + (p - f) * S,
            D = u + (m - u) * S,
            R = f + (p - f) * A,
            F = u + (m - u) * A,
            N = (p - f) / g * c * .6,
            W = (m - u) / g * c * .6,
            K = w === 0 ? C - N : C,
            Q = w === 0 ? D - W : D,
            xe = w === x - 1 ? R + N : R,
            ze = w === x - 1 ? F + W : F,
            Ve = a(C, D),
            Oe = a(R, F);
          h.push(K + b, Ve, Q + v, xe + b, Oe, ze + v, K - b, Ve, Q - v, K - b, Ve, Q - v, xe + b, Oe, ze + v, xe - b, Oe, ze - v);
        }
      }
    }
    s.forEach((i, n) => {
      if (!i.length) return;
      const o = new J();
      o.setAttribute("position", new G(i, 3)), o.computeVertexNormals(), o.computeBoundingSphere(), o.computeBoundingBox();
      // ~50 MB of road vertices: nothing reads them back (picking and walking use other data), so the JavaScript copy
      // is dropped once the GPU has it; a quality change rebuilds from this.data
      for (const at of Object.values(o.attributes)) at.onUpload(function () { this.array = null; });
      const r = new E(o, detailAsphalt(this.material(n), .9));
      r.receiveShadow = !0, r.renderOrder = -1, this.group.add(r);
    });
  }
}
const nh = 85.30617,
  yn = 27.70426,
  oh = 1310,
  rh = 732e4;
class lh {
  constructor(e) {
    this.scene = e, this.uHaze = {
      value: new Color(12897490)
    }, this.uK = {
      value: 7e-5
    }, this.sky = new Color(10467028), this.ready = this.load().catch(t => console.warn("himalaya", t));
  }
  async load() {
    const [e, t] = await Promise.all([fetch(ht("assets/valley/himalaya.json")).then(b => b.json()), fetch(ht("assets/valley/himalaya.bin")).then(b => b.arrayBuffer())]),
      {
        lon0: s,
        lat0: a,
        d: i,
        nx: n,
        ny: o,
        hole: r
      } = e,
      c = new Int16Array(t),
      h = new Float32Array(n * o * 3),
      d = new Float32Array(n * o),
      f = 98560 / 12 / Math.cos(yn * Math.PI / 180);
    for (let b = 0; b < o; b++) {
      const v = a + b * i,
        x = Math.cos(v * Math.PI / 180);
      for (let w = 0; w < n; w++) {
        const S = b * n + w,
          C = (s + w * i - nh) * f * x,
          D = (v - yn) * 110900 / 12 + 1.9,
          R = Math.hypot(C, D) * 12,
          F = R * R / (2 * rh),
          N = c[S];
        h[S * 3] = C, h[S * 3 + 1] = (N - oh - F) / 12, h[S * 3 + 2] = -D, d[S] = N;
      }
    }
    const u = (b, v) => {
        const x = s + b * i,
          w = a + v * i;
        return x > r[0] && x < r[2] && w > r[1] && w < r[3];
      },
      p = [];
    for (let b = 0; b < o - 1; b++) for (let v = 0; v < n - 1; v++) {
      if (u(v, b) && u(v + 1, b) && u(v, b + 1) && u(v + 1, b + 1)) continue;
      const x = b * n + v,
        w = x + 1,
        S = x + n,
        A = S + 1;
      p.push(x, w, S, w, A, S);
    }
    const m = new J();
    m.setAttribute("position", new H(h, 3)), m.setAttribute("aElev", new H(d, 1)), m.setIndex(p), m.computeVertexNormals(), m.computeBoundingSphere();
    const g = new Sr({
      color: 16777215,
      fog: !1
    });
    g.onBeforeCompile = b => {
      b.uniforms.uHaze = this.uHaze, b.uniforms.uK = this.uK, b.vertexShader = b.vertexShader.replace("#include <common>", `#include <common>
attribute float aElev; varying float vElev; varying vec3 vWP; varying vec3 vWN;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vElev = aElev; vWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * normal);`), b.fragmentShader = b.fragmentShader.replace("#include <common>", `#include <common>
uniform vec3 uHaze; uniform float uK; varying float vElev; varying vec3 vWP; varying vec3 vWN;
float hh2(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh2(i), hh2(i + vec2(1, 0)), f.x), mix(hh2(i + vec2(0, 1)), hh2(i + vec2(1, 1)), f.x), f.y); }`).replace("vec4 diffuseColor = vec4( diffuse, opacity );", `
  float up = clamp(vWN.y, 0.0, 1.0);
  float n = (vn2(vWP.xz / 14.0) * 0.65 + vn2(vWP.xz / 4.0) * 0.35) * 320.0 - 160.0;   // a ragged snow line
  float snow = smoothstep(4600.0, 5200.0, vElev + n) * smoothstep(0.12, 0.42, up);
  snow = max(snow, smoothstep(5500.0, 6300.0, vElev) * 0.9);        // the high faces hold snow and ice even when steep
  float meadow = smoothstep(3300.0, 4100.0, vElev + n * 0.6);
  vec3 forest = vec3(0.10, 0.16, 0.09), alpine = vec3(0.30, 0.27, 0.19), rock = vec3(0.27, 0.26, 0.26), ice = vec3(1.0, 1.0, 1.0);
  vec3 base = mix(forest, alpine, meadow);
  base = mix(base, rock, smoothstep(4200.0, 4900.0, vElev) * (1.0 - snow));
  base = mix(base, ice, snow);
  vec4 diffuseColor = vec4( base, opacity );`).replace("#include <dithering_fragment>", `#include <dithering_fragment>
  float dist = length(vWP - cameraPosition);
  float thin = exp(-max(vWP.y, 0.0) / 300.0);                        // thin air over the summits
  float haze = 1.0 - exp(-dist * uK * (0.25 + 0.75 * thin));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, clamp(haze, 0.0, 0.92));`);
    }, this.mesh = new E(m, g), this.mesh.name = "himalaya", this.mesh.frustumCulled = !1, this.mesh.userData.noAO = !0, this.mesh.renderOrder = -1, this.scene.add(this.mesh);
  }
  update(e, t = 0) {
    if (!this.mesh) return;
    const s = e.r * .3 + e.g * .6 + e.b * .1;
    this.uHaze.value.copy(e).lerp(this.sky, .45 * ue.smoothstep(s, .45, .75) * (1 - t)), this.uK.value = 7e-5 * (1 + 6 * t);
  }
}
const ch = 19,
  zs = 16,
  hh = 70,
  dh = 170,
  uh = 420,
  fh = 90,
  ph = 350;
function mh(l, e = 10, t = 2) {
  const s = l.index ? l.toNonIndexed() : l,
    a = s.attributes.position,
    i = s.attributes.normal,
    n = s.attributes.uv,
    o = Math.floor(a.count / 6),
    r = Math.ceil(o / e),
    c = new Float32Array(r * 18),
    h = new Float32Array(r * 18),
    d = new Float32Array(r * 12),
    f = new Vector3(),
    u = new Vector3();
  let p = 0;
  for (let g = 0; g < o; g += e) {
    f.set(0, 0, 0);
    for (let b = 0; b < 6; b++) f.add(u.fromBufferAttribute(a, g * 6 + b));
    f.multiplyScalar(1 / 6);
    for (let b = 0; b < 6; b++) {
      const v = g * 6 + b;
      u.fromBufferAttribute(a, v).sub(f).multiplyScalar(t).add(f), c.set([u.x, u.y, u.z], p * 3), i && h.set([i.getX(v), i.getY(v), i.getZ(v)], p * 3), n && d.set([n.getX(v), n.getY(v)], p * 2), p++;
    }
  }
  const m = new J();
  return m.setAttribute("position", new H(c.subarray(0, p * 3), 3)), m.setAttribute("normal", new H(h.subarray(0, p * 3), 3)), n && m.setAttribute("uv", new H(d.subarray(0, p * 2), 2)), m;
}
class bh {
  constructor(e, t) {
    this.scene = e, this.terrain = t, this.group = new oe(), this.group.name = "trees", e.add(this.group), this.state = "idle";
  }
  async index() {
    this.state = "indexing";
    try {
      this.data = await at("data/trees.json");
      const e = new Map();
      for (const [t, s] of this.data.trees) {
        const a = `${Math.floor(t / 80)},${Math.floor(s / 80)}`;
        e.has(a) || e.set(a, [t, -s]);
      }
      this.spots = [...e.values()], this.state = "indexed";
    } catch (e) {
      console.warn("trees", e), this.state = "failed";
    }
  }
  async load() {
    this.state = "loading";
    try {
      const e = await Hs("assets/trees/tree_broadleaf.glb"),
        t = [];
      e.scene.updateMatrixWorld(!0), e.scene.traverse(u => {
        u.isMesh && t.push(u);
      });
      const s = this.data.trees,
        a = new Matrix4(),
        i = new Quaternion(),
        n = new Vector3(),
        o = new Vector3(),
        r = new Vector3(0, 1, 0),
        c = s.map(([u, p, m, g], b) => {
          o.set(u, 0, -p), o.y = this.terrain.heightAt(o.x, o.z);
          const x = ue.clamp(Math.max((g - o.y) * 12, m * 12 * .85), 8, 26) / ch * (.92 + .16 * Math.abs(Math.sin(b * 12.9898)));
          return i.setFromAxisAngle(r, b * 2.399 % (Math.PI * 2)), n.setScalar(x / 12), a.clone().compose(o, i, n);
        }),
        h = new Map();
      c.forEach(u => {
        const p = u.elements,
          m = `${Math.floor(p[12] / zs)},${Math.floor(p[14] / zs)}`;
        h.has(m) || h.set(m, {
          c: new Vector3((Math.floor(p[12] / zs) + .5) * zs, p[13], (Math.floor(p[14] / zs) + .5) * zs),
          list: []
        }), h.get(m).list.push(u);
      });
      for (const u of t) {
        const p = u.material;
        /Leaf/i.test(p.name) && (p.transparent = !1, p.alphaTest = .45, p.side = nt, p.depthWrite = !0, p.roughness = .75, p.metalness = 0), p.envMapIntensity = .8;
      }
      const d = t.find(u => /Leaf/i.test(u.material.name)),
        f = d ? mh(d.geometry) : null;
      this.cells = [];
      for (const u of h.values()) {
        const p = [],
          m = [],
          g = [],
          b = (v, x, w, S, A) => {
            const C = new ne(v, x, u.list.length);
            u.list.forEach((D, R) => C.setMatrixAt(R, D.clone().multiply(w))), C.castShadow = A, C.receiveShadow = !0, C.computeBoundingSphere(), C.userData.noAO = /Leaf/i.test(x.name), C.visible = !1, S.push(C), this.group.add(C);
          };
        for (const v of t) b(v.geometry, v.material, v.matrixWorld, /Leaf/i.test(v.material.name) ? m : p, !0);
        f && b(f, d.material, d.matrixWorld, g, !1), this.cells.push({
          c: u.c,
          n: u.list.length,
          wood: p,
          full: m,
          mid: g,
          d: 0
        });
      }
      this.state = "loaded", this.tick = 7;
    } catch (e) {
      console.warn("trees", e), this.state = "failed";
    }
  }
  setQuality(e) {
    this.budget = /Lite/.test(e.label) ? .45 : /Mobile/.test(e.label) ? .7 : 1;
  }
  update(e, t) {
    if (this.state === "idle") {
      this.index();
      return;
    }
    if (this.state === "indexed" && e && this.spots.some(([o, r]) => Math.abs(e.x - o) < 180 && Math.abs(e.z - r) < 180) && this.load(), this.state !== "loaded" || !t || ((this.tick = (this.tick || 0) + 1) & 7) !== 0) return;
    const s = t.position;
    for (const o of this.cells) o.d = Math.hypot(o.c.x - s.x, o.c.z - s.z);
    const a = this.order || (this.order = [...this.cells]);
    a.sort((o, r) => o.d - r.d);
    let i = 0,
      n = 0;
    // budget: 1 on desktops, less on phones (fewer full trees, nearer) so weak GPUs keep their frame rate
    const b = this.budget ?? 1;
    for (const o of a) {
      const r = o.d < dh * Math.sqrt(b) && n + o.n <= ph * b,
        c = r && o.d < hh * Math.sqrt(b) && i + o.n <= fh * b;
      c && (i += o.n), r && (n += o.n);
      for (const h of o.wood) h.visible = c;
      for (const h of o.full) h.visible = r;
      for (const h of o.mid) h.visible = !r && o.d < uh;
    }
  }
}
const $t = (l, e) => l + Math.random() * (e - l),
  gh = [[27.7035, 85.307, 3.4], [27.7153, 85.3123, 1.8], [27.67345, 85.32504, 2.4], [27.67208, 85.42813, 2.4], [27.7042, 85.3115, 1.6]],
  vh = [27.70395, 85.3068],
  Ta = ["#ff1f8e", "#21d64a", "#ffd60a", "#2f6bff", "#a330ff", "#ff6a00", "#ff3b3b"],
  Mn = ["#e53935", "#fdd835", "#43a047", "#ffffff", "#1e88e5", "#fb8c00", "#8e24aa"];
class wh {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    streamer: a,
    audio: i
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      pedestrians: s,
      streamer: a,
      audio: i
    }), this.group = new oe(), this.group.name = "festival:holi", this.group.visible = !1, e.add(this.group), this.level = 0, this.target = 0, this.built = !1, this.uLevel = {
      value: 0
    }, this.uScale = {
      value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
    }, this.ray = new Is(), this.squares = gh.map(([n, o, r]) => {
      const c = Ae(n, o);
      return c.y = this.ground(c.x, c.z), {
        c,
        r
      };
    }), this.next = .5, this.nextLola = 1, this.beat = 0;
  }
  ground(e, t) {
    return Math.max(this.terrain.heightAt(e, t), 0);
  }
  setQuality(e) {
    this.mobile = /Mobile/.test(e.label);
  }
  enable() {
    this.target = 1, this.group.visible = !0, this.built && this.addCrowds();
  }
  disable() {
    this.target = 0, this.removeCrowds();
  }
  openSpot(e, t, s = 2) {
    const a = Ae(e, t);
    for (let i = 0; i <= s; i += .25) {
      const n = i === 0 ? 1 : Math.round(i * 10);
      for (let o = 0; o < n; o++) {
        const r = o / n * Math.PI * 2,
          c = a.x + Math.cos(r) * i,
          h = a.z + Math.sin(r) * i,
          d = this.ground(c, h);
        this.ray.set(new Vector3(c, d + 8, h), new Vector3(0, -1, 0)), this.ray.far = 9;
        const f = this.ray.intersectObject(this.streamer.group, !0)[0];
        if (!f || f.point.y - d < .04) return new Vector3(c, d, h);
      }
    }
    return a.y = this.ground(a.x, a.z), a;
  }
  build() {
    this.built = !0, this.buildChir(), this.buildPowder(), this.buildLola(), this.buildStains(), this.addCrowds();
  }
  buildChir() {
    const e = this.openSpot(...vh),
      t = new oe();
    t.position.copy(e);
    const s = new I({
        color: 9071162,
        roughness: .9
      }),
      a = new E(new CylinderGeometry(.012, .02, .95, 8), s);
    a.position.y = .475, t.add(a);
    const i = new E(new CylinderGeometry(.08, .1, .06, 10), new I({
      color: 10242602,
      roughness: .9
    }));
    i.position.y = .03, t.add(i);
    const n = [],
      o = [],
      r = new Color();
    [[.9, .16, .28], [.72, .13, .24], [.56, .1, .2]].forEach(([g, b, v], x) => {
      for (let A = 0; A < 30; A++) {
        const C = A / 30 * Math.PI * 2,
          D = (A + .7) / 30 * Math.PI * 2,
          R = Math.cos(C) * b,
          F = Math.sin(C) * b,
          N = Math.cos(D) * b,
          W = Math.sin(D) * b,
          K = 1.08;
        n.push(R, g, F, N, g, W, N * K, g - v, W * K, R, g, F, N * K, g - v, W * K, R * K, g - v, F * K), r.set(Mn[(A + x) % Mn.length]);
        for (let Q = 0; Q < 6; Q++) o.push(r.r, r.g, r.b);
      }
      const S = new E(new Jt(b, .006, 4, 24).rotateX(Math.PI / 2), s);
      S.position.y = g, t.add(S);
    });
    const c = new J();
    c.setAttribute("position", new G(n, 3)), c.setAttribute("color", new G(o, 3)), c.computeVertexNormals(), this.strips = new E(c, new I({
      vertexColors: !0,
      side: nt,
      roughness: .9
    })), t.add(this.strips);
    const h = new E(new it(.03, .08, 8), new I({
      color: 14264636,
      metalness: .6,
      roughness: .3
    }));
    h.position.y = .99, t.add(h), t.traverse(g => {
      g.isMesh && (g.castShadow = !0);
    }), this.group.add(t), this.chir = t;
    const d = 160,
      f = new Float32Array(d * 3),
      u = new Float32Array(d);
    for (let g = 0; g < d; g++) f.set([e.x, e.y, e.z], g * 3), u[g] = Math.random();
    const p = new J();
    p.setAttribute("position", new H(f, 3)), p.setAttribute("aSeed", new H(u, 1));
    const m = new Ee(p, new ae({
      uniforms: {
        uTime: $.uTime,
        uNight: $.uNight,
        uLevel: this.uLevel,
        uScale: this.uScale
      },
      transparent: !0,
      depthWrite: !1,
      blending: $e,
      vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; varying float vT;
        float h(float x){ return fract(sin(x) * 43758.5453); }
        void main(){ float t = fract(uTime * (0.7 + aSeed * 0.6) + aSeed * 11.0); vT = t; float id = floor(uTime * (0.7 + aSeed * 0.6) + aSeed * 11.0) + aSeed * 40.0;
          float r = 0.12 * (1.0 - t * 0.7);
          vec3 p = position + vec3((h(id) - 0.5) * r * 2.0, t * 0.9, (h(id + 2.0) - 0.5) * r * 2.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.35 * (1.0 - t * 0.5) / -mv.z, 1.0, 80.0); }`,
      fragmentShader: `uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
          gl_FragColor = vec4(c * 2.4, smoothstep(0.5, 0.0, d) * (1.0 - vT) * uLevel * smoothstep(0.6, 0.85, uNight)); }`
    }));
    m.frustumCulled = !1, this.group.add(m);
  }
  buildPowder() {
    this.bursts = Array.from({
      length: 28
    }, () => ({
      start: -100
    }));
    const s = new Float32Array(2520 * 3),
      a = new Float32Array(2520 * 3),
      i = new Float32Array(2520),
      n = new Float32Array(2520);
    for (let h = 0; h < 28; h++) for (let d = 0; d < 90; d++) {
      const f = h * 90 + d,
        u = Math.random() * Math.PI * 2,
        p = Math.random();
      a.set([Math.cos(u) * (.4 + Math.random() * .6), .3 + p * .9, Math.sin(u) * (.4 + Math.random() * .6)], f * 3), i[f] = h, n[f] = Math.random();
    }
    const o = new J();
    o.setAttribute("position", new H(s, 3)), o.setAttribute("aDir", new H(a, 3)), o.setAttribute("aB", new H(i, 1)), o.setAttribute("aSeed", new H(n, 1)), this.pU = {
      uTime: $.uTime,
      uLevel: this.uLevel,
      uScale: this.uScale,
      uDay: {
        value: 1
      },
      uC: {
        value: this.bursts.map(() => new ct(0, -999, 0, -100))
      },
      uCol: {
        value: this.bursts.map(() => new Vector3(1, .2, .6))
      }
    };
    const r = new ae({
        uniforms: this.pU,
        transparent: !0,
        depthWrite: !1,
        vertexShader: `uniform float uTime; uniform float uScale; uniform vec4 uC[28]; uniform vec3 uCol[28];
        attribute vec3 aDir; attribute float aB; attribute float aSeed; varying vec3 vCol; varying float vA;
        void main(){ int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          float spread = 1.0 - exp(-t * 2.5);
          vec3 p = c.xyz + aDir * spread * 0.32 + vec3(sin(t * 0.7 + aSeed * 9.0) * 0.04 + t * 0.03, t * 0.05, cos(t * 0.6 + aSeed * 5.0) * 0.04);
          vA = (t > 0.0 && t < 4.0) ? smoothstep(0.0, 0.15, t) * (1.0 - t / 4.0) : 0.0;
          vCol = uCol[b] * (0.85 + aSeed * 0.3);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (0.08 + spread * 0.16) / -mv.z, 1.0, 120.0); }`,
        fragmentShader: `uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol, smoothstep(0.5, 0.05, d) * vA * uLevel * 0.55); }`
      }),
      c = new Ee(o, r);
    c.frustumCulled = !1, this.group.add(c);
  }
  buildLola() {
    this.lolas = Array.from({
      length: 10
    }, () => ({
      active: !1
    })), this.lolaMesh = new ne(new SphereGeometry(.018, 8, 6), new I({
      roughness: .3
    }), this.lolas.length);
    const e = new Color();
    for (let h = 0; h < this.lolas.length; h++) this.lolaMesh.setColorAt(h, e.set(Ta[h % Ta.length]));
    this.lolaMesh.frustumCulled = !1, this.group.add(this.lolaMesh);
    const t = 10,
      s = 40,
      a = new Float32Array(t * s * 3),
      i = new Float32Array(t * s * 3),
      n = new Float32Array(t * s);
    for (let h = 0; h < t; h++) for (let d = 0; d < s; d++) {
      const f = h * s + d,
        u = Math.random() * 6.283;
      i.set([Math.cos(u) * Math.random(), .4 + Math.random(), Math.sin(u) * Math.random()], f * 3), n[f] = h;
    }
    const o = new J();
    o.setAttribute("position", new H(a, 3)), o.setAttribute("aDir", new H(i, 3)), o.setAttribute("aB", new H(n, 1)), this.sU = {
      uTime: $.uTime,
      uLevel: this.uLevel,
      uScale: this.uScale,
      uC: {
        value: Array.from({
          length: t
        }, () => new ct(0, -999, 0, -100))
      }
    }, this.splashI = 0;
    const r = new ae({
        uniforms: this.sU,
        transparent: !0,
        depthWrite: !1,
        vertexShader: `uniform float uTime; uniform float uScale; uniform vec4 uC[${t}]; attribute vec3 aDir; attribute float aB; varying float vA;
        void main(){ vec4 c = uC[int(aB + 0.5)]; float t = uTime - c.w; vec3 p = c.xyz + vec3(aDir.x * t * 0.35, aDir.y * t * 0.35 - 2.0 * t * t, aDir.z * t * 0.35);
          p.y = max(p.y, c.y); vA = (t > 0.0 && t < 0.6) ? 1.0 - t / 0.6 : 0.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.025 / -mv.z, 1.0, 10.0); }`,
        fragmentShader: "uniform float uLevel; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.75, 0.88, 1.0, smoothstep(0.5, 0.0, d) * vA * uLevel); }"
      }),
      c = new Ee(o, r);
    c.frustumCulled = !1, this.group.add(c);
  }
  buildStains() {
    const e = [];
    for (const o of this.squares) for (let r = 0; r < (this.mobile ? 50 : 120); r++) {
      const c = Math.random() * 6.283,
        h = Math.sqrt(Math.random()) * o.r * 1.1,
        d = o.c.clone().add(new Vector3(Math.cos(c) * h, 0, Math.sin(c) * h));
      e.push({
        p: d,
        r: $t(.05, .16)
      });
    }
    const t = new xs(1, 16).rotateX(-Math.PI / 2),
      s = new Float32Array(e.length);
    e.forEach((o, r) => {
      s[r] = Math.random();
    }), t.setAttribute("aSeed", new Ke(s, 1));
    const a = new ae({
        uniforms: {
          uLevel: this.uLevel
        },
        vertexShader: `attribute float aSeed; varying vec2 vUv; varying float vS;
        void main(){ vUv = position.xz; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uLevel; varying vec2 vUv; varying float vS;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
          float edge = 0.78 + 0.1 * sin(a * 3.0 + vS * 20.0) + 0.07 * sin(a * 7.0 + vS * 7.0) + 0.05 * sin(a * 17.0 + vS * 3.0);
          float k = fract(vS * 7.0);
          vec3 c = k < 0.2 ? vec3(1.0, 0.12, 0.55) : k < 0.4 ? vec3(0.12, 0.8, 0.3) : k < 0.6 ? vec3(1.0, 0.82, 0.1) : k < 0.8 ? vec3(0.25, 0.45, 1.0) : vec3(0.6, 0.2, 0.9);
          float alpha = smoothstep(edge, edge - 0.15, r) * (0.55 + 0.35 * h(floor(vUv * 6.0) + vS)) * uLevel;
          gl_FragColor = vec4(c, alpha); }`,
        transparent: !0,
        depthWrite: !1,
        polygonOffset: !0,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }),
      i = new ne(t, a, e.length),
      n = new Matrix4();
    e.forEach((o, r) => {
      o.p.y = this.ground(o.p.x, o.p.z) + .034, n.makeScale(o.r, 1, o.r).setPosition(o.p), i.setMatrixAt(r, n);
    }), i.frustumCulled = !1, this.group.add(i);
  }
  addCrowds() {
    const e = this.pedestrians;
    if (!(!e.squares || this.extra)) {
      this.extra = this.squares.map(t => ({
        c: t.c.clone(),
        r: t.r * .8
      })), e.squares.push(...this.extra);
      for (const t of e.people) t.linger && Math.random() < .7 && (t.sq = this.extra[Math.random() * this.extra.length | 0], t.goal.copy(t.sq.c));
    }
  }
  removeCrowds() {
    const e = this.pedestrians;
    if (!(!this.extra || !e.squares)) {
      e.squares = e.squares.filter(t => !this.extra.includes(t));
      for (const t of e.people) t.linger && this.extra.includes(t.sq) && (t.sq = e.squares[Math.random() * e.squares.length | 0], t.goal.copy(t.sq.c));
      this.extra = null;
    }
  }
  update(e, t, s) {
    if (this.level += (this.target - this.level) * Math.min(1, e * .8), this.uLevel.value = this.level, this.pedestrians.uHoli.value = this.level, this.level < .01 && this.target === 0) {
      this.group.visible = !1;
      return;
    }
    if (!this.built) if (this.streamer.zones.some(h => h.id === "kathmandu-core" && h.state === "loaded")) this.build();else return;
    const a = 1 - $.uNight.value,
      i = this.squares.filter(h => h.c.distanceTo(s) < 120);
    if (this.next -= e, i.length && this.next <= 0 && a > .3) {
      this.next = $t(.12, .5) / Math.max(i.length, 1);
      const h = i[Math.random() * i.length | 0],
        d = this.bursts.reduce((v, x) => x.start < v.start ? x : v),
        f = this.bursts.indexOf(d),
        u = Math.random() * 6.283,
        p = Math.sqrt(Math.random()) * h.r,
        m = h.c.x + Math.cos(u) * p,
        g = h.c.z + Math.sin(u) * p;
      d.start = t, this.pU.uC.value[f].set(m, this.ground(m, g) + .12, g, t);
      const b = new Color(Ta[Math.random() * Ta.length | 0]);
      this.pU.uCol.value[f].set(b.r, b.g, b.b);
    }
    this.nextLola -= e;
    const n = new Matrix4(),
      o = new Vector3(1, 1, 1),
      r = new Quaternion(),
      c = new Vector3(0, -999, 0);
    if (i.length && this.nextLola <= 0 && a > .3) {
      this.nextLola = $t(.8, 2.5);
      const h = this.lolas.find(d => !d.active);
      if (h) {
        const d = i[Math.random() * i.length | 0],
          f = Math.random() * 6.283,
          u = d.r * $t(.9, 1.4),
          p = d.c.clone().add(new Vector3(Math.cos(f) * u, 0, Math.sin(f) * u));
        p.y = this.ground(p.x, p.z) + $t(.5, .9);
        const m = d.c.clone().add(new Vector3($t(-d.r, d.r) * .6, 0, $t(-d.r, d.r) * .6));
        m.y = this.ground(m.x, m.z) + .03, Object.assign(h, {
          active: !0,
          from: p,
          to: m,
          t: 0,
          dur: $t(.9, 1.4)
        });
      }
    }
    if (this.lolas.forEach((h, d) => {
      if (!h.active) {
        n.compose(c, r, o), this.lolaMesh.setMatrixAt(d, n);
        return;
      }
      if (h.t += e / h.dur, h.t >= 1) {
        h.active = !1;
        const u = this.splashI++ % this.sU.uC.value.length;
        this.sU.uC.value[u].set(h.to.x, h.to.y, h.to.z, t), n.compose(c, r, o), this.lolaMesh.setMatrixAt(d, n);
        return;
      }
      const f = h.from.clone().lerp(h.to, h.t);
      f.y += Math.sin(h.t * Math.PI) * .35, n.compose(f, r, o), this.lolaMesh.setMatrixAt(d, n);
    }), this.lolaMesh.instanceMatrix.needsUpdate = !0, this.audio?.ctx && this.audio.enabled && this.level > .5 && i.length) {
      const h = Math.min(...i.map(f => f.c.distanceTo(s))),
        d = ue.clamp(1 - h / 50, 0, 1);
      if (this.beat -= e, d > .02 && this.beat <= 0) {
        this.step = ((this.step || 0) + 1) % 8;
        const f = [1, 0, .5, .8, 0, .5, 1, .4];
        f[this.step] && this.audio.dhime?.(f[this.step] * d), this.beat = .16;
      }
    }
  }
  resize() {
    this.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
}
const wt = (l, e) => l + Math.random() * (e - l),
  Sn = (l, e) => yt(l, e, 0),
  Tn = [[.92, .07, .05], [.98, .24, .06], [.8, .03, .08], [1, .45, .1]];
class xh {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    streamer: a,
    audio: i,
    rig: n
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      pedestrians: s,
      streamer: a,
      audio: i,
      rig: n
    }), this.group = new oe(), this.group.name = "festival:sindoor", this.group.visible = !1, e.add(this.group), this.level = 0, this.target = 0, this.built = !1, this.uLevel = {
      value: 0
    }, this.uScale = {
      value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
    }, this.next = .3, this.beat = 0, at("data/sites-life.json").then(o => {
      this.data = o.thimi;
    }).catch(() => {});
  }
  h(e, t) {
    return this.terrain.heightAt(e, t);
  }
  setQuality(e) {
    this.mobile = /Mobile/.test(e.label);
  }
  resize() {
    this.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
  enable() {
    this.target = 1, this.group.visible = !0, this.built && this.addCrowds();
    const e = Sn(650.12, -260.02);
    this.rig?.flyTo(e.setY(this.h(e.x, e.z)), {
      distance: 9,
      elevation: 30,
      azimuth: 215
    });
  }
  disable() {
    this.target = 0, this.removeCrowds();
  }
  build() {
    this.built = !0;
    const e = this.data;
    this.c = Sn(...e.landmark), this.c.y = this.h(this.c.x, this.c.z), this.buildKhats(), this.buildPowder(), this.buildStains(), this.addCrowds();
  }
  buildKhats() {
    const e = new I({
        color: 13936188,
        metalness: .75,
        roughness: .3
      }),
      t = new I({
        color: 5913122,
        roughness: .85
      }),
      s = new I({
        color: 11736335,
        roughness: .8
      }),
      a = () => {
        const r = new oe();
        for (const p of [-1, 1]) {
          const m = new E(new CylinderGeometry(.006, .006, .62, 5).rotateX(Math.PI / 2), t);
          m.position.set(p * .07, .145, 0), r.add(m);
          const g = new E(new CylinderGeometry(.005, .005, .22, 5).rotateZ(Math.PI / 2), t);
          g.position.set(0, .145, p * .24), r.add(g);
        }
        const c = new E(new B(.15, .03, .15), t);
        c.position.y = .165, r.add(c);
        const h = new E(new B(.1, .09, .1), s);
        h.position.y = .225, r.add(h);
        for (let p = 0; p < 2; p++) {
          const m = new E(new it(.1 - p * .03, .05, 4).rotateY(Math.PI / 4), e);
          m.position.y = .29 + p * .05, r.add(m);
        }
        const d = new E(new it(.012, .05, 6), e);
        d.position.y = .37, r.add(d);
        const f = new E(new it(.07, .025, 12), s);
        f.position.set(0, .43, -.06), r.add(f);
        const u = new E(new CylinderGeometry(.002, .002, .1, 4), e);
        return u.position.set(0, .39, -.06), r.add(u), r.traverse(p => {
          p.isMesh && (p.castShadow = !0);
        }), r;
      },
      i = this.mobile ? 6 : 10;
    this.khats = [];
    const n = ["newarMan", "newarMan", "modernMan", "kurta", "daura"],
      o = [];
    for (let r = 0; r < i; r++) {
      const c = a();
      this.group.add(c);
      const h = {
        g: c,
        phase: r / i * Math.PI * 2,
        spin: 0,
        spinT: wt(4, 12),
        sway: wt(0, 6),
        bearers: []
      };
      for (let d = 0; d < 8; d++) {
        const f = {
          pos: this.c.clone(),
          yaw: 0,
          gait: .9,
          type: n[Math.random() * n.length | 0]
        };
        h.bearers.push(f), o.push(f);
      }
      this.khats.push(h);
    }
    this.bearerGrp = this.pedestrians.makeGroup(o), this.bearerGrp.commit(), this.R = 1.15;
  }
  stepKhats(e, t) {
    const s = [[-.07, -.2], [.07, -.2], [-.07, .2], [.07, .2], [-.1, -.08], [.1, -.08], [-.1, .08], [.1, .08]];
    new Vector3(0, 1, 0);
    for (const a of this.khats) {
      a.phase += e * .07, a.spinT -= e, a.spinT < 0 && (a.spin = Math.PI * 2, a.spinT = wt(6, 14));
      const i = Math.min(a.spin, e * 2.5);
      a.spin -= i, a.extra = (a.extra || 0) + i;
      const n = -a.phase,
        o = this.R + Math.sin(a.phase * 3 + a.sway) * .12,
        r = this.c.x + Math.cos(n) * o,
        c = this.c.z + Math.sin(n) * o,
        h = this.h(r, c),
        d = Math.atan2(-Math.sin(n), Math.cos(n)) + (a.extra || 0),
        f = Math.abs(Math.sin(t * 5 + a.sway)) * .015;
      a.g.position.set(r, h + f, c), a.g.rotation.set(Math.sin(t * 2.3 + a.sway) * .12, d, Math.cos(t * 1.9 + a.sway) * .1);
      const u = Math.cos(d),
        p = Math.sin(d);
      a.bearers.forEach((m, g) => {
        const [b, v] = s[g],
          x = new Vector3(r + b * u + v * p, 0, c - b * p + v * u);
        x.y = this.h(x.x, x.z), this.bearerGrp.set(m, x, d + Math.PI / 2 + (g < 4 ? 0 : g % 2 ? .6 : -.6));
      });
    }
    this.bearerGrp.commit();
  }
  buildPowder() {
    this.bursts = Array.from({
      length: 24
    }, () => ({
      start: -100
    }));
    const s = new Float32Array(1920 * 3),
      a = new Float32Array(1920 * 3),
      i = new Float32Array(1920),
      n = new Float32Array(1920);
    for (let h = 0; h < 24; h++) for (let d = 0; d < 80; d++) {
      const f = h * 80 + d,
        u = Math.random() * Math.PI * 2;
      a.set([Math.cos(u) * wt(.4, 1), wt(.3, 1.2), Math.sin(u) * wt(.4, 1)], f * 3), i[f] = h, n[f] = Math.random();
    }
    const o = new J();
    o.setAttribute("position", new H(s, 3)), o.setAttribute("aDir", new H(a, 3)), o.setAttribute("aB", new H(i, 1)), o.setAttribute("aSeed", new H(n, 1)), this.pU = {
      uTime: $.uTime,
      uLevel: this.uLevel,
      uScale: this.uScale,
      uC: {
        value: this.bursts.map(() => new ct(0, -999, 0, -100))
      },
      uCol: {
        value: this.bursts.map(() => new Vector3(.9, .07, .05))
      }
    };
    const r = new ae({
        uniforms: this.pU,
        transparent: !0,
        depthWrite: !1,
        vertexShader: `uniform float uTime; uniform float uScale; uniform vec4 uC[24]; uniform vec3 uCol[24];
        attribute vec3 aDir; attribute float aB; attribute float aSeed; varying vec3 vCol; varying float vA;
        void main(){ int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          float spread = 1.0 - exp(-t * 2.2);
          vec3 p = c.xyz + aDir * spread * 0.36 + vec3(sin(t * 0.7 + aSeed * 9.0) * 0.05 + t * 0.03, t * 0.06, cos(t * 0.6 + aSeed * 5.0) * 0.05);
          vA = (t > 0.0 && t < 5.0) ? smoothstep(0.0, 0.15, t) * (1.0 - t / 5.0) : 0.0;
          vCol = uCol[b] * (0.85 + aSeed * 0.3);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (0.09 + spread * 0.18) / -mv.z, 1.0, 140.0); }`,
        fragmentShader: `uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol, smoothstep(0.5, 0.05, d) * vA * uLevel * 0.6); }`
      }),
      c = new Ee(o, r);
    c.frustumCulled = !1, this.group.add(c);
  }
  buildStains() {
    const e = [];
    for (let o = 0; o < (this.mobile ? 70 : 160); o++) {
      const r = Math.random() * 6.283,
        c = Math.sqrt(Math.random()) * 2.1;
      e.push({
        p: this.c.clone().add(new Vector3(Math.cos(r) * c, 0, Math.sin(r) * c)),
        r: wt(.06, .2)
      });
    }
    const t = new xs(1, 16).rotateX(-Math.PI / 2),
      s = new Float32Array(e.length);
    e.forEach((o, r) => {
      s[r] = Math.random();
    }), t.setAttribute("aSeed", new Ke(s, 1));
    const a = new ae({
        uniforms: {
          uLevel: this.uLevel
        },
        vertexShader: `attribute float aSeed; varying vec2 vUv; varying float vS;
        void main(){ vUv = position.xz; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uLevel; varying vec2 vUv; varying float vS;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
          float edge = 0.78 + 0.1 * sin(a * 3.0 + vS * 20.0) + 0.07 * sin(a * 7.0 + vS * 7.0);
          vec3 c = mix(vec3(0.8, 0.05, 0.04), vec3(0.95, 0.25, 0.06), fract(vS * 7.0));
          gl_FragColor = vec4(c, smoothstep(edge, edge - 0.15, r) * (0.6 + 0.3 * h(floor(vUv * 6.0) + vS)) * uLevel); }`,
        transparent: !0,
        depthWrite: !1,
        polygonOffset: !0,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }),
      i = new ne(t, a, e.length),
      n = new Matrix4();
    e.forEach((o, r) => {
      o.p.y = this.h(o.p.x, o.p.z) + .034, n.makeScale(o.r, 1, o.r).setPosition(o.p), i.setMatrixAt(r, n);
    }), i.frustumCulled = !1, this.group.add(i);
  }
  addCrowds() {
    const e = this.pedestrians;
    if (!(!e.squares || this.extra || !this.c)) {
      this.extra = [e.prepSquare({
        c: this.c.clone(),
        r: 2,
        ko: [[0, 0, .8]],
        cap: 140
      })], e.squares.push(...this.extra);
      for (const t of e.people) t.linger && t.pos?.distanceTo(this.c) < 60 && Math.random() < .8 && (t.sq = this.extra[0], t.goal.copy(e.inSquare(t.sq, t.pos)));
    }
  }
  removeCrowds() {
    const e = this.pedestrians;
    if (!(!this.extra || !e.squares)) {
      e.squares = e.squares.filter(t => !this.extra.includes(t));
      for (const t of e.people) t.linger && this.extra.includes(t.sq) && (t.sq = e.squares[Math.random() * e.squares.length | 0], t.sq && t.goal.copy(e.inSquare(t.sq, t.pos)));
      this.extra = null;
    }
  }
  update(e, t, s) {
    this.level += (this.target - this.level) * Math.min(1, e * .8), this.uLevel.value = this.level;
    const a = this.pedestrians;
    if (a.uSindoor.value = this.level, a.uHoli.value = Math.max(a.uHoli.value, this.level), this.level < .01 && this.target === 0) {
      this.group.visible = !1, this.bearerGrp?.setVisible(!1);
      return;
    }
    if (!this.built) if (this.data && this.streamer.zones.some(n => n.id === "thimi" && n.state === "loaded")) this.build();else return;
    const i = this.c.distanceTo(s) < 80;
    this.bearerGrp.setVisible(i && this.level > .2);
    for (const n of this.khats) n.g.visible = i && this.level > .2;
    if (i) {
      if (this.stepKhats(e, t), this.next -= e, this.next <= 0 && this.level > .3) {
        this.next = wt(.08, .35);
        const n = this.bursts.reduce((f, u) => u.start < f.start ? u : f),
          o = this.bursts.indexOf(n);
        let r, c, h;
        if (Math.random() < .6) {
          const f = this.khats[Math.random() * this.khats.length | 0].g.position;
          r = f.x + wt(-.15, .15), c = f.z + wt(-.15, .15), h = f.y + .35;
        } else {
          const f = Math.random() * 6.283,
            u = wt(.9, 2);
          r = this.c.x + Math.cos(f) * u, c = this.c.z + Math.sin(f) * u, h = this.h(r, c) + .15;
        }
        n.start = t, this.pU.uC.value[o].set(r, h, c, t);
        const d = Tn[Math.random() * Tn.length | 0];
        this.pU.uCol.value[o].set(...d);
      }
      if (this.audio?.ctx && this.audio.enabled && this.level > .5) {
        const n = ue.clamp(1 - this.c.distanceTo(s) / 40, 0, 1);
        if (this.beat -= e, n > .02 && this.beat <= 0) {
          this.step = ((this.step || 0) + 1) % 12;
          const o = [1, 0, .6, 0, 1, .5, 0, .7, 1, 0, .5, .4];
          o[this.step] && this.audio.dhime?.(o[this.step] * n), this.beat = .14;
        }
      }
    }
  }
}
const Tt = (l, e) => l + Math.random() * (e - l),
  Aa = (l, e) => yt(l, e, 0),
  Rs = ["sari", "sari", "sari", "kurta", "haku", "daura", "newarMan", "modernWoman", "modernMan", "sari", "kurta", "daura"];
function ri(l, e) {
  return new ae({
    uniforms: {
      uTime: $.uTime,
      uNight: $.uNight,
      uScale: l,
      uLevel: e
    },
    transparent: !0,
    depthWrite: !1,
    blending: $e,
    vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; attribute float aSize; attribute vec3 aCol;
      varying vec3 vC; varying float vA;
      void main(){ vC = aCol; vA = 0.75 + 0.25 * sin(uTime * (9.0 + aSeed * 6.0) + aSeed * 40.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uScale * aSize / -mv.z, 1.0, 60.0); }`,
    fragmentShader: `uniform float uNight; uniform float uLevel; varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vC * 2.4, smoothstep(0.5, 0.0, d) * vA * uLevel * (0.25 + 0.75 * uNight)); }`
  });
}
class yh {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    pashupati: a,
    rig: i,
    audio: n
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      pedestrians: s,
      pashupati: a,
      rig: i,
      audio: n
    }), this.group = new oe(), this.group.name = "festival:shivaratri", this.group.visible = !1, e.add(this.group), this.on = !1, this.level = 0, this.built = !1, this.groups = [], this.uLevel = {
      value: 0
    }, this.uScale = {
      value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
    }, this.beat = 0, this.bellT = 0;
  }
  h(e, t) {
    return this.terrain.heightAt(e, t);
  }
  get M() {
    return this.pedestrians.masks;
  }
  resize() {
    this.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
  enable() {
    this.on = !0, this.group.visible = !0;
    const e = this.pashupati.temple?.clone() || Aa(349.03, 59.24);
    this.rig?.flyTo(e.setY(this.h(e.x, e.z)), {
      distance: 16,
      elevation: 30,
      azimuth: 225
    });
  }
  disable() {
    this.on = !1;
  }
  open(e, t, s = 0) {
    if (this.M.blocked(e, t) || this.h(e, t) < -.12) return !1;
    for (let a = 0; a < 8 && s > 0; a++) {
      const i = a * Math.PI / 4;
      if (this.M.blocked(e + Math.cos(i) * s, t + Math.sin(i) * s)) return !1;
    }
    return !0;
  }
  build() {
    const e = this.pashupati,
      t = e.r;
    if (!t || !e.temple) return;
    this.built = !0;
    const s = e.temple.clone();
    s.y = this.h(s.x, s.z);
    const a = t.courtyard,
      i = new Vector3(a.U[0], 0, -a.U[1]),
      n = new Vector3(a.V[0], 0, -a.V[1]),
      o = (k, P) => s.clone().addScaledVector(i, k).addScaledVector(n, P),
      r = k => {
        const P = k.clone().sub(s),
          _ = P.dot(i),
          L = P.dot(n);
        return _ > a.CU0 - a.DEP - .4 && _ < a.CU1 + .6 && Math.abs(L) < a.CV + a.DEP + .4;
      },
      c = [],
      h = [],
      d = [],
      f = [];
    for (let k = 0; k < 900 && c.length < 16; k++) {
      const P = Math.random() * Math.PI * 2,
        _ = Tt(3.8, 12),
        L = s.clone().add(new Vector3(Math.cos(P) * _, 0, Math.sin(P) * _));
      if (r(L) || !this.open(L.x, L.z, .45) || c.some(Me => Me.distanceTo(L) < 1.3)) continue;
      const te = this.h(L.x, L.z);
      if ([0, 1, 2, 3].some(Me => Math.abs(this.h(L.x + Math.cos(Me * 1.57) * .4, L.z + Math.sin(Me * 1.57) * .4) - te) > .1)) continue;
      L.y = te, c.push(L);
      const ye = 5 + (Math.random() * 5 | 0);
      for (let Me = 0; Me < ye; Me++) {
        const Ce = Me / ye * Math.PI * 2 + Tt(-.15, .15),
          Pe = Tt(.24, .32),
          we = L.clone().add(new Vector3(Math.cos(Ce) * Pe, 0, Math.sin(Ce) * Pe));
        this.open(we.x, we.z) && (we.y = this.h(we.x, we.z) + .005, f.push({
          pos: we,
          yaw: Math.atan2(L.x - we.x, L.z - we.z),
          gait: -1,
          type: "sadhu"
        }));
      }
    }
    for (const k of e.shiv) for (const P of [-.16, .16]) {
      const _ = k.clone().add(new Vector3(P, 0, 0)).addScaledVector(e.riverGate.clone().sub(k).setY(0).normalize(), .3);
      this.open(_.x, _.z) && (_.y = this.h(_.x, _.z), f.push({
        pos: _,
        yaw: Math.random() * 6.28,
        gait: -1,
        type: "sadhu"
      }));
    }
    this.add(f);
    const u = [];
    for (let k = 0; k < 4e3 && u.length < 170; k++) {
      const P = Tt(a.CU0 + .15, a.CU1 - .12),
        _ = Tt(-a.CV + .18, a.CV - .18);
      if (Math.hypot(P, _) < 1.6 || P > -2.45 && P < -1.65 && Math.abs(_) < .3) continue;
      const L = o(P, _);
      !this.open(L.x, L.z) || u.some(te => te.pos.distanceTo(L) < .1) || (L.y = this.h(L.x, L.z), u.push({
        pos: L,
        yaw: Math.atan2(s.x - L.x, s.z - L.z) + Tt(-.4, .4),
        gait: 0,
        type: Rs[Math.random() * Rs.length | 0]
      }));
    }
    const p = (e.aaratiCentre || e.riverGate).clone(),
      m = e.aar ? new Vector3(e.aar.along[0], 0, -e.aar.along[1]).normalize() : new Vector3(1, 0, 0),
      g = e.aar ? new Vector3(e.aar.east[0], 0, -e.aar.east[1]).normalize() : new Vector3(0, 0, 1);
    for (let k = 0; k < 2500 && u.length < 300; k++) {
      const P = p.clone().addScaledVector(m, Tt(-3.5, 3.5)).addScaledVector(g, Tt(.4, 1.8));
      !this.open(P.x, P.z) || e.shiv.some(_ => _.distanceTo(P) < .3) || u.some(_ => _.pos.distanceTo(P) < .11) || (P.y = this.h(P.x, P.z), u.push({
        pos: P,
        yaw: Math.atan2(s.x - P.x, s.z - P.z) + Tt(-.5, .5),
        gait: Math.random() < .5 ? -1 : 0,
        type: Rs[Math.random() * Rs.length | 0]
      }));
    }
    this.add(u);
    const b = (t.approach?.west || []).map(([k, P]) => Aa(k, P)).reverse(),
      v = (t.approach?.north || []).map(([k, P]) => Aa(k, P)).reverse();
    this.qPaths = [b, v].filter(k => k.length > 1).map(k => {
      const P = [0];
      for (let _ = 1; _ < k.length; _++) P.push(P[_ - 1] + k[_].distanceTo(k[_ - 1]));
      return {
        pts: k,
        cum: P
      };
    }), this.queue = [];
    for (const [k, P] of this.qPaths.entries()) {
      const _ = Math.min(150, Math.floor(P.cum[P.cum.length - 1] / .09) * 2);
      for (let L = 0; L < _; L++) this.queue.push({
        path: P,
        s: (L >> 1) * .09 + .4 + (k ? 0 : .2),
        side: L & 1 ? 1 : -1,
        pos: new Vector3(),
        yaw: 0,
        gait: .12,
        type: Rs[Math.random() * Rs.length | 0]
      });
    }
    this.qGrp = this.add(this.queue);
    const x = (k, P = .07) => {
      h.push(k.x, k.y + .03, k.z);
    };
    for (const k of e.shiv) for (let P = -3; P <= 3; P++) {
      const _ = k.clone().add(new Vector3(P * .05, 0, 0)).addScaledVector(e.riverGate.clone().sub(k).setY(0).normalize(), .22);
      _.y = this.h(_.x, _.z), x(_);
    }
    for (const k of e.hillPath) for (const P of [-.2, .2]) {
      const _ = k.clone().add(new Vector3(P, 0, P * .5));
      this.open(_.x, _.z) && (_.y = this.h(_.x, _.z), x(_));
    }
    for (let k = 0; k < 4; k++) for (let P = -1.15; P <= 1.15; P += .08) {
      const _ = [[1, 0], [0, 1], [-1, 0], [0, -1]][k],
        L = o(_[0] * 1.22 + _[1] * P, _[1] * 1.22 - _[0] * P);
      L.y = this.h(L.x, L.z) + .25, x(L);
    }
    for (let k = a.CU0 + .1; k < a.CU1 - .1; k += .12) for (const P of [a.CV - .06, -a.CV + .06]) {
      const _ = o(k, P);
      _.y = this.h(_.x, _.z), x(_);
    }
    for (const k of e.pyres) for (let P = 0; P < 10; P++) {
      const _ = P / 10 * Math.PI * 2,
        L = k.clone().add(new Vector3(Math.cos(_) * .55, 0, Math.sin(_) * .55));
      this.open(L.x, L.z) && (L.y = this.h(L.x, L.z), x(L));
    }
    const w = new J(),
      S = h.length / 3;
    w.setAttribute("position", new G(h, 3)), w.setAttribute("aSeed", new G(Array.from({
      length: S
    }, () => Math.random()), 1)), w.setAttribute("aSize", new G(new Array(S).fill(.13), 1)), w.setAttribute("aCol", new G(Array.from({
      length: S
    }, () => [1, .62, .22]).flat(), 3));
    const A = new Ee(w, ri(this.uScale, this.uLevel));
    A.frustumCulled = !1, this.group.add(A);
    const C = s.y,
      D = [[1.242, 1.08], [.891, 1.98]],
      R = [0, 2.95],
      F = [[1, .85, .5], [1, .55, .15], [1, .95, .8], [1, .3, .1]],
      N = (k, P) => {
        d.push(k.x, k.y, k.z), this._lc.push(...F[(P % F.length + F.length) % F.length]);
      };
    this._lc = [];
    for (const [k, P] of D) for (let _ = 0; _ < 4; _++) for (let L = -k; L < k; L += .06) {
      const te = [[1, 0], [0, 1], [-1, 0], [0, -1]][_],
        ye = o(te[0] * k + te[1] * L, te[1] * k - te[0] * L);
      ye.y = C + P - .03, N(ye, Math.round((L + k) / .06));
    }
    for (const [k, P] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [_, L] of D) for (let te = 0; te <= 1; te += .04) {
      const ye = o(k * _ * te, P * _ * te);
      ye.y = C + R[1] + (L - R[1]) * te - Math.sin(te * Math.PI) * .25, N(ye, Math.round(te * 25));
    }
    const W = Aa(t.gate_w[0], t.gate_w[1]);
    for (let k = -.7; k <= .7; k += .05) {
      const P = W.clone().addScaledVector(n, k).addScaledVector(i, .3);
      P.y = this.h(P.x, P.z) + 1.08, N(P, Math.round(k * 20));
    }
    for (let k = a.CU0 - a.DEP; k < a.CU1; k += .08) for (const P of [a.CV + a.DEP / 2, -a.CV - a.DEP / 2]) {
      const _ = o(k, P);
      _.y = this.h(_.x, _.z) + 1.1, N(_, Math.round(k * 12));
    }
    const K = new J(),
      Q = d.length / 3;
    K.setAttribute("position", new G(d, 3)), K.setAttribute("aSeed", new G(Array.from({
      length: Q
    }, () => Math.random()), 1)), K.setAttribute("aSize", new G(new Array(Q).fill(.2), 1)), K.setAttribute("aCol", new G(this._lc, 3));
    const xe = new Ee(K, ri(this.uScale, this.uLevel));
    xe.frustumCulled = !1, this.group.add(xe), this.fires = c;
    const ze = 50,
      Ve = 30,
      Oe = c.length,
      V = (k, P, _, L, te, ye) => {
        const Me = new Float32Array(k * 3),
          Ce = new Float32Array(k);
        for (let Ge = 0; Ge < k; Ge++) {
          const Xe = c[Math.floor(Ge / P)];
          Me.set([Xe.x, Xe.y, Xe.z], Ge * 3), Ce[Ge] = Math.random();
        }
        const Pe = new J();
        Pe.setAttribute("position", new H(Me, 3)), Pe.setAttribute("aSeed", new H(Ce, 1));
        const we = new ae({
            uniforms: {
              uTime: $.uTime,
              uNight: $.uNight,
              uScale: this.uScale,
              uLevel: this.uLevel,
              uSize: {
                value: _
              }
            },
            transparent: !0,
            depthWrite: !1,
            blending: ye,
            vertexShader: `uniform float uTime; uniform float uScale; uniform float uSize; attribute float aSeed; varying float vT;
          float h(float x){ return fract(sin(x) * 43758.5453); }
          void main(){ ${te} vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * uSize * sz / -mv.z, 1.0, 90.0); }`,
            fragmentShader: L
          }),
          je = new Ee(Pe, we);
        je.frustumCulled = !1, this.group.add(je);
      };
    if (Oe) {
      V(Oe * ze, ze, .22, `uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
          gl_FragColor = vec4(c * (2.0 + uNight * 1.5), smoothstep(0.5, 0.0, d) * (1.0 - vT) * uLevel * 0.9); }`, `float t = fract(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0); vT = t; float id = floor(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0) + aSeed * 50.0;
          vec3 p = position + vec3((h(id) - 0.5) * 0.09, 0.02 + t * 0.16, (h(id + 3.0) - 0.5) * 0.09); float sz = 1.0 - t * 0.6;`, $e), V(Oe * Ve, Ve, .45, `uniform float uNight; uniform float uLevel; varying float vT;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(0.6, 0.58, 0.56), vec3(0.22, 0.21, 0.23), uNight);
          gl_FragColor = vec4(c, smoothstep(0.5, 0.1, d) * (1.0 - vT) * smoothstep(0.0, 0.1, vT) * uLevel * 0.3); }`, `float t = fract(uTime * (0.05 + aSeed * 0.04) + aSeed * 7.0); vT = t;
          vec3 p = position + vec3(t * 0.5 + sin(uTime * 0.3 + aSeed * 20.0) * 0.06 * t, 0.12 + t * 1.6, -t * 0.25); float sz = 0.5 + t * 2.2;`, io);
      const k = new J();
      k.setAttribute("position", new G(c.flatMap(_ => [_.x, _.y + .08, _.z]), 3)), k.setAttribute("aSeed", new G(c.map(() => Math.random()), 1)), k.setAttribute("aSize", new G(c.map(() => 1.2), 1)), k.setAttribute("aCol", new G(c.flatMap(() => [.5, .22, .06]), 3));
      const P = new Ee(k, ri(this.uScale, this.uLevel));
      P.frustumCulled = !1, this.group.add(P);
    }
  }
  add(e) {
    if (!e.length) return null;
    const t = this.pedestrians.makeGroup(e);
    return t.commit(), t.setVisible(!1), this.groups.push(t), t;
  }
  update(e, t, s) {
    const a = this.pashupati;
    this.on && !this.built && a.built && (this.wait = (this.wait || 0) + e, (this.M.masks.some(c => c.zone === "pashupatinath") || this.wait > 10) && this.build());
    const i = this.on ? 1 : 0;
    this.level += (i - this.level) * Math.min(1, e * 1.5), this.uLevel.value = this.level;
    const n = a.temple && s.distanceTo(a.temple) < 90,
      o = this.level > .02 && n;
    this.group.visible = o;
    for (const c of this.groups) c.setVisible(o && this.on);
    if (o && this.on && a.queueGrp?.setVisible(!1), !o || !this.built) return;
    if (this.qGrp) {
      const c = t * .03 % .09,
        h = new Vector3();
      for (const d of this.queue) {
        const {
            pts: f,
            cum: u
          } = d.path,
          p = Math.min(Math.max(d.s - c, 0), u[u.length - 1] - .01);
        let m = 1;
        for (; m < u.length - 1 && u[m] < p;) m++;
        const g = (p - u[m - 1]) / Math.max(1e-4, u[m] - u[m - 1]);
        d.pos.lerpVectors(f[m - 1], f[m], g), h.subVectors(f[m - 1], f[m]).setY(0).normalize();
        let b = d.side * .06;
        this.M.blocked(d.pos.x - h.z * b, d.pos.z + h.x * b) && (b = 0), d.pos.x += -h.z * b, d.pos.z += h.x * b, d.pos.y = this.h(d.pos.x, d.pos.z) + .01, this.qGrp.set(d, d.pos, Math.atan2(h.x, h.z));
      }
      this.qGrp.commit();
    }
    const r = a.temple ? s.distanceTo(a.temple) : 99;
    this.audio?.ctx && this.audio.enabled && this.on && r < 40 && (this.beat -= e, this.bellT -= e, this.beat <= 0 && (this.beat = .38, this.step = ((this.step || 0) + 1) % 8, this.audio.dhime?.(this.step % 4 === 0 ? .5 : .22)), this.bellT <= 0 && (this.bellT = Tt(.4, 1.6), this.audio.bell?.(this.audio.ctx.currentTime)));
  }
}
const qe = (l, e) => l + Math.random() * (e - l),
  At = (l, e, t = 0) => yt(l, e, t);
function An(l) {
  const e = [];
  for (const s of l) e.push(...(s.index ? s.toNonIndexed() : s).attributes.position.array);
  const t = new J();
  return t.setAttribute("position", new G(e, 3)), t.computeVertexNormals(), t;
}
class PashupatiLifeSystem {
  constructor({
    scene: e,
    terrain: t,
    streamer: s,
    pedestrians: a,
    audio: i
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      streamer: s,
      pedestrians: a,
      audio: i
    }), this.group = new oe(), this.group.name = "life:pashupati", this.group.visible = !1, e.add(this.group), this.built = !1, this.aarati = 0, this.bellT = 0, this.beat = 0, this.uScale = {
      value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
    }, this.uAarati = {
      value: 0
    };
  }
  h(e, t) {
    return this.terrain.heightAt(e, t);
  }
  build(e) {
    this.built = !0, this.r = e, this.temple = At(e.temple[0], e.temple[1], 0), this.gate = At(e.gate_w[0], e.gate_w[1], 0), this.gate.y = this.h(this.gate.x, this.gate.z), this.riverGate = At(e.river_gate[0], e.river_gate[1], 0);
    const t = this.riverGate.clone().sub(this.temple).setY(0).normalize();
    if (this.pyres = e.pyres.map(([s, a, i]) => At(s, a, i)), this.shiv = e.shivalaya.map(([s, a]) => {
      const i = At(s, a, 0);
      return i.y = this.h(i.x, i.z), i;
    }), this.hillPath = e.hill_path.map(([s, a, i]) => At(s, a, i)), this.buildFires(), this.buildGlow(), this.aar = e.aarati, this.approach = e.approach, !this.squaresAdded) {
      this.squaresAdded = !0;
      for (const s of e.squares || []) this.pedestrians.addSquare({
        ...s,
        c: At(s.c[0], s.c[1], 0)
      });
    }
    this.buildAarati(t), this.buildPeople(t), this.buildMonkeys(), this.buildStalls();
  }
  buildFires() {
    const s = this.pyres.length;
    this.burning = this.pyres.map((i, n) => n % 2 === 0 ? 1 : 0), this.uBurn = {
      value: this.burning.slice()
    };
    const a = (i, n, o, r, c, h) => {
      const d = new Float32Array(i * 3),
        f = new Float32Array(i),
        u = new Float32Array(i);
      for (let b = 0; b < i; b++) {
        const v = this.pyres[Math.floor(b / n)];
        d.set([v.x, v.y, v.z], b * 3), f[b] = Math.random(), u[b] = Math.floor(b / n);
      }
      const p = new J();
      p.setAttribute("position", new H(d, 3)), p.setAttribute("aSeed", new H(f, 1)), p.setAttribute("aId", new H(u, 1));
      const m = new ae({
          uniforms: {
            uTime: $.uTime,
            uNight: $.uNight,
            uScale: this.uScale,
            uBurn: this.uBurn,
            uSize: {
              value: o
            }
          },
          transparent: !0,
          depthWrite: !1,
          blending: h,
          vertexShader: `
          uniform float uTime; uniform float uScale; uniform float uSize; uniform float uBurn[${s}];
          attribute float aSeed; attribute float aId; varying float vT; varying float vOn;
          float h(float x){ return fract(sin(x) * 43758.5453); }
          void main(){
            vOn = uBurn[int(aId + 0.5)];
            ${c}
            vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uScale * uSize * sz / -mv.z, 1.0, 90.0);
          }`,
          fragmentShader: r
        }),
        g = new Ee(p, m);
      return g.frustumCulled = !1, this.group.add(g), m;
    };
    a(s * 70, 70, .3, `
      uniform float uNight; varying float vT; varying float vOn;
      void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.25, 0.05), vT);
        gl_FragColor = vec4(c * (2.2 + uNight * 1.5), smoothstep(0.5, 0.0, d) * (1.0 - vT) * vOn * 0.14); }`, `float t = fract(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0); vT = t;
        float id2 = floor(uTime * (0.9 + aSeed * 0.8) + aSeed * 13.0) + aSeed * 50.0;
        vec3 p = position + vec3((h(id2) - 0.5) * 0.12, t * 0.22, (h(id2 + 3.0) - 0.5) * 0.12);
        float sz = 1.0 - t * 0.6;`, $e), a(s * 46, 46, .5, `
      uniform float uNight; varying float vT; varying float vOn;
      void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(0.62, 0.6, 0.58), vec3(0.2, 0.2, 0.22), uNight);
        gl_FragColor = vec4(c, smoothstep(0.5, 0.1, d) * (1.0 - vT) * smoothstep(0.0, 0.08, vT) * vOn * 0.08); }`, `float t = fract(uTime * (0.05 + aSeed * 0.04) + aSeed * 7.0); vT = t;
        vec3 p = position + vec3(t * 0.9 + sin(uTime * 0.3 + aSeed * 20.0) * 0.08 * t, 0.15 + t * 2.2, -t * 0.4 + cos(uTime * 0.27 + aSeed * 9.0) * 0.08 * t);
        float sz = 0.5 + t * 2.5;`, io);
  }
  buildGlow() {
    const e = [],
      t = [],
      s = [];
    this.pyres.forEach((r, c) => {
      e.push(r.x, r.y + .12, r.z), t.push(c), s.push(Math.random());
    });
    const a = this.pyres.length;
    this.reliefPts;
    for (const r of this.shiv) for (let c = -1; c <= 1; c++) e.push(r.x + c * .08, r.y + .08, r.z), t.push(-1), s.push(Math.random());
    for (const r of this.pyres) for (let c = 0; c < 6; c++) {
      const h = r.clone().add(new Vector3(Math.sin(c) * .4, 0, Math.cos(c) * .4));
      h.y = this.h(h.x, h.z) + .04, e.push(h.x, h.y, h.z), t.push(-1), s.push(Math.random());
    }
    const i = new J();
    i.setAttribute("position", new G(e, 3)), i.setAttribute("aKind", new G(t, 1)), i.setAttribute("aSeed", new G(s, 1));
    const n = new ae({
        uniforms: {
          uTime: $.uTime,
          uNight: $.uNight,
          uScale: this.uScale,
          uBurn: this.uBurn
        },
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `uniform float uTime; uniform float uScale; uniform float uBurn[${a}]; attribute float aKind; attribute float aSeed; varying float vA; varying float vHalo;
        void main(){ vHalo = aKind >= 0.0 ? 1.0 : 0.0; float on = aKind >= 0.0 ? uBurn[int(aKind + 0.5)] : 1.0;
          vA = on * (0.8 + 0.2 * sin(uTime * (vHalo > 0.5 ? 7.0 : 13.0) + aSeed * 30.0));
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * (vHalo > 0.5 ? 0.32 : 0.045) / -mv.z, 1.0, 120.0); }`,
        fragmentShader: `uniform float uNight; varying float vA; varying float vHalo;
        void main(){ float d = length(gl_PointCoord - 0.5);
          float a = vHalo > 0.5 ? pow(smoothstep(0.5, 0.0, d), 2.2) * 0.55 : smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * (vHalo > 0.5 ? 1.2 : 2.6), a * vA * (0.015 + 0.985 * uNight)); }`
      }),
      o = new Ee(i, n);
    o.frustumCulled = !1, this.group.add(o);
  }
  buildAarati(e) {
    const t = this.aar || {
        centre: [352.96, 56.67],
        along: [.548, .837],
        east: [.837, -.548],
        priests: 3
      },
      s = At(t.centre[0], t.centre[1], 0),
      a = new Vector3(t.along[0], 0, -t.along[1]).normalize(),
      i = new Vector3(t.east[0], 0, -t.east[1]).normalize(),
      n = this.temple.clone().sub(s).setY(0).normalize();
    this.riverLampPositions=new Float32Array(9);this.priests = [], new I({
      color: 15918792,
      roughness: .9
    }), new I({
      color: 10120008,
      roughness: .8
    });
    const o = new I({
        color: 13213763,
        metalness: .8,
        roughness: .35
      }),
      r = t.priests || 3,
      c = new I({
        color: 10130570,
        roughness: .95
      }),
      h = new I({
        color: 12000284,
        roughness: .9
      }),
      d = new E(new B(.62 * r + .3, .06, .5), c);
    d.position.copy(s), d.position.y = this.h(s.x, s.z) + .03, d.rotation.y = Math.atan2(a.x, a.z) + Math.PI / 2, this.group.add(d);
    for (let w = 0; w < r; w++) {
      const S = s.clone().addScaledVector(a, (w - (r - 1) / 2) * .62);
      S.y = this.h(s.x, s.z) + .06;
      const A = new oe();
      A.position.copy(S), A.rotation.y = Math.atan2(n.x, n.z);
      // a stepped stone platform about 2 m across and 0.8 m high, draped in red with a gold border and
      // marigold garlands along its front (the old 4 m slabs dwarfed the life-size priests)
      const stone = new I({ color: 9067066, roughness: .92 });
      const C = new E(new B(.21, .035, .21), stone);
      C.position.y = .0175, A.add(C);
      const C2 = new E(new B(.175, .035, .175), stone);
      C2.position.y = .0525, A.add(C2);
      const D = new E(new B(.185, .006, .185), h);
      D.position.y = .073, A.add(D);
      const drape = new E(new B(.186, .026, .186), h);
      drape.position.y = .058, A.add(drape);
      const trim = new E(new B(.19, .004, .19), o);
      trim.position.y = .046, A.add(trim);
      const marigold = new I({ color: 16749568, roughness: .85, emissive: 4204544, emissiveIntensity: .25 });
      for (let k = 0; k < 4; k++) {
        const swag = new E(new Ar.TorusGeometry(.022, .004, 5, 10, Math.PI), marigold);
        swag.rotation.z = Math.PI; swag.position.set(-.069 + k * .046, .07, .094); A.add(swag);
      }
      const R = new E(new CylinderGeometry(.004, .006, .16, 6), o);
      R.position.set(.07, .155, -.06), A.add(R), this.group.add(A), S.y += .076, this.priests.push({
        g: A,
        pos: S.clone(),
        yaw: A.rotation.y,
        lamp: null,
        ph: w * .4
      });
    }
    this.priestGrp = this.pedestrians.makeGroup(this.priests.map(w => ({
      pos: w.pos,
      yaw: w.yaw,
      gait: -.3,
      type: "priest"
    }))), this.priestGrp.commit(), this.priestGrp.setVisible(!1), this.priests.forEach((w, S) => {
      const A = this.priestGrp.items[S];
      w.phase = A.mesh.userData.attrs.aPhase.getX(A.idx);
      const C = new oe();
      for (let R = 0; R < 5; R++) {
        const F = new E(new CylinderGeometry(.03 - R * .006, .025 - R * .006, .007, 12), o);
        F.position.y = .012 + R * .018, C.add(F);
      }
      const D = new E(new CylinderGeometry(.004, .004, .05, 4), o);
      D.position.y = -.015, C.add(D);
      const lampLight=new Ar.PointLight(0xffb86b,.12,1.8,2);lampLight.position.y=.07;C.add(lampLight);w.light=lampLight;
      C.visible = !1, this.group.add(C), w.lamp = C;
    });
    const f = r * 24,
      u = new Float32Array(f * 3),
      p = new Float32Array(f);
    for (let w = 0; w < f; w++) p[w] = Math.random();
    const m = new J();
    m.setAttribute("position", new H(u, 3)), m.setAttribute("aSeed", new H(p, 1)), this.lampFlames = new Ee(m, new ae({
      uniforms: {
        uTime: $.uTime,
        uScale: this.uScale,
        uA: this.uAarati
      },
      transparent: !0,
      depthWrite: !1,
      blending: $e,
      vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; varying float vB;
        void main(){ vB = 0.7 + 0.3 * sin(uTime * 17.0 + aSeed * 40.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.035 / -mv.z, 1.0, 14.0); }`,
      fragmentShader: `uniform float uA; varying float vB; void main(){ float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(1.0, 0.7, 0.3) * 3.0 * vB, smoothstep(0.5, 0.0, d) * uA); }`
    })), this.lampFlames.frustumCulled = !1, this.group.add(this.lampFlames), this.aaratiCentre = s;
    this.platformLight=new Ar.PointLight(0xffc58b,.8,4,2);this.platformLight.position.copy(s);this.platformLight.position.y=this.h(s.x,s.z)+1.3;this.group.add(this.platformLight);
    this.templeLight=new Ar.PointLight(0xffdcad,2.4,7,2);this.templeLight.position.copy(this.temple).add(new Vector3(1.6,2.8,1.0));this.group.add(this.templeLight);
    const g = [],
      b = [];
    for (let w = 0; w < 7; w++) {
      const S = .45 + w * .2,
        A = 1.4 + w * .35;
      for (let C = -A; C <= A; C += .13) {
        const D = s.clone().addScaledVector(i, S + qe(-.04, .04)).addScaledVector(a, C + qe(-.03, .03));
        this.shiv.some(R => R.distanceTo(D) < .32) || Math.random() < .12 || (D.y = this.h(D.x, D.z), g.push(D), b.push(Math.atan2(-i.x, -i.z)));
      }
    }
    const v = this.riverGate.clone();
    for (let w = 0; w < 70; w++) {
      const S = v.clone().addScaledVector(a, qe(-1.6, 1.6)).addScaledVector(i, qe(-.6, .15));
      S.y = this.h(S.x, S.z), g.push(S), b.push(Math.atan2(i.x, i.z));
    }
    const x = ["sari", "sari", "kurta", "haku", "daura", "newarMan", "modernWoman", "modernMan", "sari", "kurta"];
    this.audienceGrp = this.pedestrians.makeGroup(g.map((w, S) => ({
      pos: w.clone().setY(w.y + .005),
      yaw: b[S] + qe(-.3, .3),
      gait: -1,
      type: x[Math.random() * x.length | 0]
    }))), this.audienceGrp.commit(), this.audienceGrp.setVisible(!1), this.audience = {
      visible: !1
    };
  }
  buildPeople(e) {
    const t = new Vector3(-e.z, 0, e.x),
      s = [];
    for (let f = 0; f < 8; f++) {
      const p = this.shiv[f * 2 % this.shiv.length].clone().addScaledVector(e, -.22).addScaledVector(t, .16);
      p.y = this.h(p.x, p.z), s.push(p);
    }
    this.sadhuGrp = this.pedestrians.makeGroup(s.map(f => ({
      pos: f,
      yaw: Math.atan2(-e.x, -e.z) + qe(-.6, .6),
      gait: -1,
      type: "sadhu"
    }))), this.sadhuGrp.commit();
    const a = this.gate.clone().sub(this.temple).setY(0).normalize();
    this.queueDir = a, this.queueN = 46;
    const i = (this.approach?.west || []).map(([f, u]) => At(f, u, 0)).reverse();
    this.queuePath = i.length > 1 ? [this.gate.clone(), ...i] : [this.gate.clone(), this.gate.clone().addScaledVector(a, 8)], this.queueCum = [0];
    for (let f = 1; f < this.queuePath.length; f++) this.queueCum.push(this.queueCum[f - 1] + this.queuePath[f].distanceTo(this.queuePath[f - 1]));
    const n = ["sari", "sari", "kurta", "daura", "haku", "newarMan", "modernWoman", "modernMan", "sadhu"];
    this.queueGrp = this.pedestrians.makeGroup(Array.from({
      length: this.queueN
    }, () => ({
      pos: this.gate.clone(),
      yaw: 0,
      gait: .15,
      type: n[Math.random() * n.length | 0]
    })));
    const o = 120,
      r = new Float32Array(o * 3),
      c = new Float32Array(o);
    for (let f = 0; f < o; f++) {
      const u = Math.floor(f / 30) * Math.PI / 2 + Math.atan2(a.z, a.x),
        p = this.temple.clone().add(new Vector3(Math.cos(u) * .62, .05, Math.sin(u) * .62));
      r.set([p.x, p.y, p.z], f * 3), c[f] = Math.random();
    }
    const h = new J();
    h.setAttribute("position", new H(r, 3)), h.setAttribute("aSeed", new H(c, 1));
    const d = new Ee(h, new ae({
      uniforms: {
        uTime: $.uTime,
        uScale: this.uScale
      },
      transparent: !0,
      depthWrite: !1,
      vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; varying float vT;
        void main(){ float t = fract(uTime * 0.12 + aSeed * 5.0); vT = t; vec3 p = position + vec3(sin(t * 6.0 + aSeed * 9.0) * 0.03, t * 0.5, cos(t * 5.0 + aSeed * 7.0) * 0.03);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * (0.05 + t * 0.15) / -mv.z, 1.0, 40.0); }`,
      fragmentShader: "varying float vT; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.85), smoothstep(0.5, 0.1, d) * (1.0 - vT) * 0.25); }"
    }));
    d.frustumCulled = !1, this.group.add(d);
  }
  buildMonkeys() {
    const t = [];
    for (const d of this.shiv) t.push(d);
    for (const d of this.hillPath) t.push(d);
    this.monkeyData = [];
    const s = 24;
    this.monkeyModel = createMacaqueModel(s);
    this.monkeys = new ne(this.monkeyModel.geometry, this.monkeyModel.material, s);
    for (let d = 0; d < s; d++) {
      const f = t[Math.random() * t.length | 0].clone();
      this.monkeyData.push({
        home: f,
        pos: f.clone().add(new Vector3(qe(-.4, .4), 0, qe(-.4, .4))),
        goal: f.clone(),
        wait: Math.random() * 5,
        yaw: 0,
        hop: 0
      });
    }
    this.monkeys.frustumCulled = !1, this.group.add(this.monkeys);
    const a = An([new B(.11, .05, .04).translate(0, .09, 0), new B(.03, .05, .025).rotateZ(-.5).translate(.065, .125, 0), ...[[.04, .012], [.04, -.012], [-.04, .012], [-.04, -.012]].map(([d, f]) => new B(.01, .07, .01).translate(d, .035, f))]),
      i = new ne(a, new I({
        color: 10512442,
        roughness: .9
      }), 7),
      n = new Matrix4(),
      o = new Quaternion(),
      r = new Vector3(0, 1, 0),
      c = new Vector3(1, 1, 1),
      h = this.hillPath[this.hillPath.length - 1];
    for (let d = 0; d < 7; d++) {
      const f = h.clone().add(new Vector3(qe(-6, -1), 0, qe(-2, 4)));
      f.y = this.h(f.x, f.z), o.setFromAxisAngle(r, Math.random() * 6), n.compose(f, o, c), i.setMatrixAt(d, n);
    }
    this.group.add(i);
  }
  buildStalls() {
    const e = [];
    for (const p of Object.values(this.approach || {})) {
      const m = p.map(([g, b]) => At(g, b, 0));
      for (let g = 0; g < m.length - 1; g++) {
        const b = m[g],
          v = m[g + 1],
          x = b.distanceTo(v);
        if (x < .05) continue;
        const w = v.clone().sub(b).normalize(),
          S = new Vector3(-w.z, 0, w.x);
        for (let A = .12; A < x; A += .27) for (const C of [-1, 1]) {
          if (Math.random() < .18) continue;
          const D = b.clone().addScaledVector(w, A + qe(-.03, .03)).addScaledVector(S, C * qe(.16, .2));
          D.distanceTo(this.gate) < .45 || e.push({
            p: D,
            ang: C > 0 ? Math.atan2(w.z, -w.x) : Math.atan2(-w.z, w.x)
          });
        }
      }
    }
    if (!e.length) return;
    const t = e.length,
      s = p => new I({
        color: p,
        roughness: .85
      }),
      a = new ne(new B(.26, .1, .18).translate(0, .05, 0), s(7162929), t),
      i = new ne(new SphereGeometry(.08, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, .5, .85).translate(0, .1, 0), s(16777215), t),
      n = new ne(new B(.28, .01, .16).rotateX(-.25).translate(0, .3, -.05), s(16777215), t),
      o = ["#ff8c1a", "#ffc21a", "#c8102e", "#6d4c41", "#ff8c1a", "#f5f5f5", "#8d6e63"],
      r = ["#c62828", "#f9a825", "#1565c0", "#ef6c00"],
      c = new Matrix4(),
      h = new Quaternion(),
      d = new Vector3(0, 1, 0),
      f = new Vector3(1, 1, 1),
      u = new Color();
    e.forEach((p, m) => {
      p.p.y = this.h(p.p.x, p.p.z) + .02, h.setFromAxisAngle(d, p.ang), c.compose(p.p, h, f), a.setMatrixAt(m, c), i.setMatrixAt(m, c), n.setMatrixAt(m, c), i.setColorAt(m, u.set(o[m % o.length])), n.setColorAt(m, u.set(r[Math.random() * r.length | 0]));
    });
    for (const p of [a, i, n]) p.castShadow = !0, this.group.add(p);
    this.stallCount = t;
  }
  update(e, t, s, a) {
    if(this.riverLampPositions)setRiverAaratiLights(this.riverLampPositions,0);
    const i = this.streamer.zones.find(u => u.id === "pashupatinath");
    if (!(i && i.state === "loaded" && i.reliefData)) {
      this.group.visible = !1;
      return;
    }
    if (!this.built) {
      if (!this.pedestrians.walks.length) return;
      this.build(i.reliefData);
    }
    const o = s.distanceTo(this.temple);
    if (this.stallCount === void 0 && (this.stallTry = (this.stallTry || 0) - e) <= 0 && (this.stallTry = 3, this.buildStalls()), this.group.visible = o < 90, this.sadhuGrp?.setVisible(this.group.visible), !this.group.visible) {
      this.audienceGrp?.setVisible(!1), this.queueGrp?.setVisible(!1);
      return;
    }
    if (this.burnT = (this.burnT || 0) - e, this.burnT <= 0) {
      this.burnT = qe(20, 45);
      const u = Math.random() * this.burning.length | 0;
      this.burning[u] = this.burning[u] ? 0 : 1;
    }
    for (let u = 0; u < this.burning.length; u++) this.uBurn.value[u] += (this.burning[u] - this.uBurn.value[u]) * Math.min(1, e * .5);
    const r = a ?? .5,
      c = r > .72 && r < .86 ? 1 : 0;
    this.aarati += (c - this.aarati) * Math.min(1, e * .6), this.uAarati.value = this.aarati, this.audience.visible = this.aarati > .1, this.audienceGrp?.setVisible(this.group.visible && this.audience.visible);
    const h = this.lampFlames.geometry.attributes.position,
      d = new Vector3();
    this.priestGrp?.setVisible(this.group.visible && this.aarati > .05);
    this.platformLight.visible=this.aarati>.05;this.platformLight.intensity=.8*this.aarati;this.templeLight.visible=$.uNight.value>.05;this.templeLight.intensity=2.4*$.uNight.value;
    const f = this.pedestrians.uTime.value;
    if (this.priests.forEach((u, p) => {
      const m = Hc(f, u.phase);
      u.lamp.position.set(u.pos.x + Math.sin(u.yaw) * m.z, u.pos.y + m.y, u.pos.z + Math.cos(u.yaw) * m.z), u.lamp.visible = this.aarati > .05, u.light.intensity=.12*this.aarati*(.94+.06*Math.sin(f*7+p)), u.lamp.getWorldPosition(d);this.riverLampPositions.set([d.x,d.y,d.z],p*3);
      for (let g = 0; g < 24; g++) {
        const b = g % 8 / 8 * Math.PI * 2,
          v = Math.floor(g / 8);
        h.setXYZ(p * 24 + g, d.x + Math.cos(b) * (.028 - v * .008), d.y + .03 + v * .025, d.z + Math.sin(b) * (.028 - v * .008));
      }
    }), h.needsUpdate = !0, setRiverAaratiLights(this.riverLampPositions,this.aarati), this.audio?.ctx && this.audio.enabled && this.aarati > .5 && o < 40 && (this.beat -= e, this.beat <= 0 && (this.beat = .42, this.step = ((this.step || 0) + 1) % 4, this.audio.dhime?.(this.step === 0 ? .5 : .25), this.step % 2 === 0 && this.audio.bell?.(this.audio.ctx.currentTime))), this.audio?.ctx && this.audio.enabled && o < 25 && (this.bellT -= e, this.bellT <= 0 && (this.bellT = qe(2, 7), this.audio.bell?.(this.audio.ctx.currentTime))), this.queueGrp) {
      const u = this.queuePath,
        p = this.queueCum,
        m = t * .04 % .12,
        g = new Vector3(),
        b = new Vector3();
      this.queueGrp.items.forEach((v, x) => {
        const w = Math.min(.35 + x * .12 - m, p[p.length - 1] - .01);
        let S = 1;
        for (; S < p.length - 1 && p[S] < w;) S++;
        const A = (w - p[S - 1]) / Math.max(1e-4, p[S] - p[S - 1]);
        g.lerpVectors(u[S - 1], u[S], A), b.subVectors(u[S - 1], u[S]).setY(0).normalize(), g.addScaledVector(new Vector3(-b.z, 0, b.x), .08 + Math.sin(x * 1.7) * .02), g.y = this.h(g.x, g.z) + .01, this.queueGrp.set(v, g, Math.atan2(b.x, b.z));
      }), this.queueGrp.commit(), this.queueGrp.setVisible(this.group.visible);
    }
    {
      const u = new Matrix4(),
        p = new Quaternion(),
        m = new Vector3(0, 1, 0),
        g = new Vector3(1, 1, 1),
        b = new Vector3();
      this.monkeyData.forEach((v, x) => {
        const gait=stepMacaque(v,e,{world:this.collision,ground:(x,z)=>this.h(x,z),speed:.25,
          chooseGoal:()=>v.home.clone().add(new Vector3(qe(-.6,.6),0,qe(-.6,.6)))});
        this.monkeyModel.time.value+=x===0?e:0;this.monkeyModel.walk.setX(x,gait);g.setScalar(.86 + x % 7 * .035), p.setFromAxisAngle(m, v.yaw), u.compose(v.pos, p, g), this.monkeys.setMatrixAt(x, u);
      }), this.monkeys.instanceMatrix.needsUpdate = !0, this.monkeyModel.walk.needsUpdate = !0;
    }
  }
  resize() {
    this.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
}
const st = (l, e) => l + Math.random() * (e - l),
  Re = (l, e) => yt(l, e, 0);
function kn(l) {
  const e = [];
  for (const s of l) e.push(...(s.index ? s.toNonIndexed() : s).attributes.position.array);
  const t = new J();
  return t.setAttribute("position", new G(e, 3)), t.computeVertexNormals(), t;
}
class SiteLifeSystem {
  constructor({
    scene: e,
    terrain: t,
    streamer: s,
    pedestrians: a
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      streamer: s,
      pedestrians: a
    }), this.group = new oe(), this.group.name = "life:sites", e.add(this.group), this.sites = [], this.ready = !1, this.uScale = {
      value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
    }, at("data/sites-life.json").then(i => {
      this.data = i;
    }).catch(i => console.info("sites life", i?.message));
  }
  h(e, t) {
    return this.terrain.heightAt(e, t);
  }
  get M() {
    return this.pedestrians.masks;
  }
  resize() {
    this.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
  loaded(e) {
    const t = this.streamer.zones.find(s => s.id === e);
    return t && t.state === "loaded" && (!t.relief || t.reliefData);
  }
  monkeys(e, t, s) {
    t = Math.min(t, 28);
    if (!e.length) return null;
    const model = createMacaqueModel(t),
      i = new ne(model.geometry, model.material, t);
    i.frustumCulled = !1, i.userData.noAO = !0, this.group.add(i);
    const n = [];
    for (let o = 0; o < t; o++) {
      const r = e[Math.random() * e.length | 0].clone();
      n.push({
        home: r,
        pos: r.clone(),
        goal: r.clone(),
        wait: Math.random() * 6,
        yaw: Math.random() * 6,
        hop: 0
      });
    }
    return {
      mesh: i,
      model,
      data: n,
      spots: e,
      home: s
    };
  }
  stepMonkeys(e, t) {
    const s = new Matrix4(),
      a = new Quaternion(),
      i = new Vector3(0, 1, 0),
      n = new Vector3(1, 1, 1),
      o = new Vector3();
    e.data.forEach((r, c) => {
      const gait=stepMacaque(r,t,{world:this.collision,ground:(x,z)=>this.h(x,z),speed:.3,
        chooseGoal:()=>{const home=Math.random()<.2?e.spots[Math.random()*e.spots.length|0]:r.home;return home.clone().add(new Vector3(st(-.5,.5),0,st(-.5,.5)));}});
      e.model.time.value+=c===0?t:0;e.model.walk.setX(c,gait);n.setScalar(.86 + c % 7 * .035), a.setFromAxisAngle(i, r.yaw), s.compose(r.pos, a, n), e.mesh.setMatrixAt(c, s);
    }), e.mesh.instanceMatrix.needsUpdate = !0, e.model.walk.needsUpdate = !0;
  }
  pigeons(e, t, s, a) {
    const count = Math.min(9, Math.max(4, Math.round(a * .12))),
      model = createPigeonModel(count, .60),
      mesh = new ne(model.geometry, model.material, count);
    mesh.frustumCulled = false;
    mesh.userData.noAO = true;
    this.group.add(mesh);
    const birds=Array.from({length:count},(_,i)=>createBirdFlight(i,count,Math.max(.8,(t+s)/2)+Math.random()*.6,.85+Math.random()*.65));
    return {
      mesh,
      model,
      birds,
      centre: e.clone()
    };
  }
  stepPigeons(flock, dt, time) {
    flock.model.time.value = time;
    const {matrix,quat,rot,position,scale}=flock.scratch||=( {matrix:new Matrix4(),quat:new Quaternion(),rot:new Euler(),position:new Vector3(),scale:new Vector3(1,1,1)} );
    flock.birds.forEach((bird, i) => {
      const pose=sampleBirdFlight(bird,time,bird.pose||=( {} ));
      const x=flock.centre.x+pose.x,z=flock.centre.z+pose.z;
      if(this.collision&&bird.corridorRevision!==this.collision.revision){bird.ceiling=this.collision.flightCeiling(flock.centre.x,flock.centre.z,bird.envelope,flock.centre.y+bird.height+.12,true);bird.corridorRevision=this.collision.revision;}
      const cruise=Math.max(flock.centre.y+bird.height,bird.ceiling??0);
      position.set(x,Math.max(this.h(x,z)+.3,cruise+pose.y-bird.height),z);
      rot.set(pose.bank,pose.yaw,pose.pitch,'YXZ');
      quat.setFromEuler(rot);
      matrix.compose(position, quat, scale);
      flock.mesh.setMatrixAt(i, matrix);
      flock.model.flight.setX(i, 1);
    });
    flock.mesh.instanceMatrix.needsUpdate = true;
    flock.model.flight.needsUpdate = true;
  }
  lamps(e) {
    const t = new J();
    t.setAttribute("position", new G(e.flatMap(i => [i.x, i.y + .03, i.z]), 3)), t.setAttribute("aSeed", new G(e.map(() => Math.random()), 1));
    const s = new ae({
        uniforms: {
          uTime: $.uTime,
          uNight: $.uNight,
          uScale: this.uScale
        },
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; varying float vA;
        void main(){ vA = 0.75 + 0.25 * sin(uTime * (10.0 + aSeed * 6.0) + aSeed * 40.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.07 / -mv.z, 1.0, 40.0); }`,
        fragmentShader: `uniform float uNight; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * 2.6, smoothstep(0.5, 0.0, d) * vA * uNight); }`
      }),
      a = new Ee(t, s);
    return a.frustumCulled = !1, this.group.add(a), a;
  }
  topAt(e, t, s) {
    const a = this.streamer.zones.find(o => o.id === e);
    if (!a?.root) return null;
    const n = new Is(new Vector3(t, 400, s), new Vector3(0, -1, 0), 0, 500).intersectObject(a.root, !0).find(o => o.object.isMesh);
    return n ? n.point.y : null;
  }
  strings(e, t, s, a = 16) {
    const i = [];
    for (let h = 0; h < a; h++) {
      const d = h / a * Math.PI * 2,
        f = e.x + Math.cos(d) * s,
        u = e.z + Math.sin(d) * s,
        p = this.h(f, u) + .5;
      for (let m = .04; m <= 1; m += .035) {
        const g = t + (p - t) * m - Math.sin(m * Math.PI) * .35 * (s / 4);
        i.push(new Vector3(e.x + (f - e.x) * m, g, e.z + (u - e.z) * m));
      }
    }
    const n = new J();
    n.setAttribute("position", new G(i.flatMap(h => [h.x, h.y, h.z]), 3)), n.setAttribute("aSeed", new G(i.map(() => Math.random()), 1));
    const o = [[1, .85, .45], [1, .4, .15], [.5, .8, 1], [1, .95, .85], [.6, 1, .5]];
    n.setAttribute("aCol", new G(i.flatMap((h, d) => o[d % o.length]), 3));
    const r = new ae({
        uniforms: {
          uTime: $.uTime,
          uNight: $.uNight,
          uScale: this.uScale
        },
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `uniform float uTime; uniform float uScale; attribute float aSeed; attribute vec3 aCol; varying vec3 vC; varying float vA;
        void main(){ vC = aCol; vA = 0.7 + 0.3 * sin(uTime * 3.0 + aSeed * 30.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 0.11 / -mv.z, 1.0, 30.0); }`,
        fragmentShader: `uniform float uNight; varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * 2.2, smoothstep(0.5, 0.0, d) * vA * smoothstep(0.35, 0.8, uNight)); }`
      }),
      c = new Ee(n, r);
    return c.frustumCulled = !1, this.group.add(c), c;
  }
  ring(e, t, s) {
    const a = [];
    for (let i = 0; i < Math.PI * 2; i += s / t) {
      const n = e.x + Math.cos(i) * t,
        o = e.z + Math.sin(i) * t;
      this.M.blocked(n, o) || a.push(new Vector3(n, this.h(n, o), o));
    }
    return a;
  }
  buildSwayambhu(e) {
    const t = Re(...e.stupa);
    t.y = this.h(t.x, t.z);
    const s = e.east.map(([r, c]) => Re(r, c)),
      a = e.summit.map(([r, c]) => Re(r, c)),
      i = [];
    for (let r = 0; r < s.length; r += 2) {
      const c = s[r],
        h = s[Math.min(r + 1, s.length - 1)],
        d = h.clone().sub(c).setY(0).normalize(),
        f = new Vector3(-d.z, 0, d.x);
      for (const u of [-.22, .22]) {
        const p = c.clone().addScaledVector(f, u);
        this.M.blocked(p.x, p.z) || i.push(p);
      }
    }
    for (let r = 0; r < 40; r++) {
      const c = Math.random() * Math.PI * 2,
        h = st(1.4, 3),
        d = t.clone().add(new Vector3(Math.cos(c) * h, 0, Math.sin(c) * h));
      this.M.blocked(d.x, d.z) || i.push(d);
    }
    for (const r of a) this.M.blocked(r.x, r.z) || i.push(r);
    const n = {
      id: "swayambhu",
      c: t,
      group: new oe()
    };
    n.monkeys = this.monkeys(i, 46), n.pigeons = this.pigeons(t, 1.25, 2.2, 60), n.lamps = this.lamps(this.ring(t, 1.2, .05));
    const o = this.topAt("swayambhu", t.x, t.z);
    return o && (n.strings = this.strings(t, o - .05, 2.6, 14)), n;
  }
  buildBoudha(e) {
    const t = Re(...e.centre);
    t.y = this.h(t.x, t.z);
    const s = {
      id: "boudha",
      c: t
    };
    s.pigeons = this.pigeons(t, e.kora_r - .15, e.plaza_r - .12, 90), s.lamps = this.lamps([...this.ring(t, e.kora_r - .32, .05), ...this.ring(t, e.plaza_r - .1, .09)]);
    const a = this.topAt("boudha", t.x, t.z);
    return a && (s.strings = this.strings(t, a - .05, e.plaza_r - .15, 20)), s;
  }
  buildBudhanilkantha(e) {
    const t = Re(...e.tank);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      a = new Vector3(Math.cos(s), 0, Math.sin(s)),
      i = new Vector3(-a.z, 0, a.x),
      n = [];
    for (const [o, r] of [[.86, .6]]) for (let c = -o; c <= o; c += .06) for (const h of [-1, 1]) n.push(t.clone().addScaledVector(a, c).addScaledVector(i, h * r)), Math.abs(c) < r && n.push(t.clone().addScaledVector(i, c).addScaledVector(a, h * o));
    for (const o of n) o.y = this.h(o.x, o.z) + .03;
    return {
      id: "budhanilkantha",
      c: t,
      lamps: this.lamps(n)
    };
  }
  buildGokarna(e) {
    const t = Re(...e.landmark);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      a = [[0, 0, 1.05], ...e.statues.map(([i, n]) => {
        const o = Re(i, n),
          r = o.x - t.x,
          c = o.z - t.z;
        return [r * Math.cos(s) + c * Math.sin(s), r * Math.sin(s) - c * Math.cos(s), .14];
      })];
    return this.pedestrians.addSquare({
      c: t,
      rot: s,
      u0: -2.1,
      u1: 2.1,
      v0: -.7,
      v1: 2.6,
      ko: a
    }), {
      id: "gokarna",
      c: t,
      lamps: this.lamps(this.ring(t, .95, .07))
    };
  }
  buildDakshinkali(e) {
    const t = Re(...e.shrine);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      a = new Vector3(Math.cos(s), 0, Math.sin(s)),
      i = new Vector3(Math.sin(s), 0, -Math.cos(s)),
      n = Re(...e.court),
      o = n.clone().addScaledVector(a, .7).addScaledVector(i, .85),
      r = t.clone().addScaledVector(i, .44),
      c = [];
    for (const d of [-.09, .09]) for (let f = 0; f < 9; f++) {
      const u = o.clone().lerp(r, f / 8).addScaledVector(a, d);
      u.y = this.h(u.x, u.z) + .01, c.push({
        pos: u,
        yaw: Math.atan2(r.x - o.x, r.z - o.z),
        gait: .08,
        type: ["sari", "sari", "kurta", "haku", "daura", "modernWoman", "modernMan"][Math.random() * 7 | 0]
      });
    }
    const h = this.pedestrians.makeGroup(c);
    return h.commit(), this.pedestrians.addSquare({
      c: n,
      rot: s,
      u0: -1.1,
      u1: 1.1,
      v0: -.75,
      v1: .75,
      ko: [[.15, 0, .5], [-.85, .45, .25], [-.85, -.5, .2]]
    }), {
      id: "dakshinkali",
      c: t,
      queue: h,
      lamps: this.lamps(this.ring(t, .42, .05))
    };
  }
  buildChangu(e) {
    const t = Re(...e.landmark);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      [a, i, n, o] = e.court;
    return this.pedestrians.addSquare({
      c: t,
      rot: s,
      u0: a + .15,
      u1: i - .15,
      v0: n + .15,
      v1: o - .15,
      ko: [[0, 0, .95], [-1.15, 0, .25], [-1.25, .55, .12], [-1.25, -.55, .12], [-.95, -.75, .32], [1, 1.25, .35], [1.05, -1, .28]]
    }), {
      id: "changunarayan",
      c: t,
      pigeons: this.pigeons(t, 1, 1.4, 40),
      lamps: this.lamps(this.ring(t, .9, .07))
    };
  }
  buildKirtipur(e) {
    const t = (u, p, m, g) => {
        const b = Re(m, g),
          v = b.x - u.x,
          x = b.z - u.z;
        return [v * Math.cos(p) + x * Math.sin(p), v * Math.sin(p) - x * Math.cos(p)];
      },
      s = Re(...e.bagh);
    s.y = this.h(s.x, s.z);
    const a = -e.angle,
      [i, n] = t(s, a, ...e.landmark);
    this.pedestrians.addSquare({
      c: s,
      rot: a,
      u0: -1.15,
      u1: 1.15,
      v0: -1.15,
      v1: 1.15,
      ko: [[i, n, .62]]
    });
    const o = Re(...e.chilancho);
    o.y = this.h(o.x, o.z);
    const r = -e.chilancho_angle,
      c = [[0, 0, .6]];
    for (const u of [-1, 1]) for (const p of [-1, 1]) c.push([.78 * u, -.78 * p, .2]);
    this.pedestrians.addSquare({
      c: o,
      rot: r,
      u0: -.85,
      u1: .85,
      v0: -.85,
      v1: .85,
      ko: c
    });
    const h = Re(...e.landmark);
    h.y = this.h(h.x, h.z);
    const d = {
        id: "kirtipur",
        c: h,
        pigeons: this.pigeons(s, .7, 1.15, 36),
        lamps: this.lamps([...this.ring(h, .62, .07), ...this.ring(o, .62, .06)])
      },
      f = this.topAt("kirtipur", o.x, o.z);
    return f && (d.strings = this.strings(o, f - .05, .95, 12)), d;
  }
  buildThimi(e) {
    const t = Re(...e.landmark);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      a = (h, d) => {
        const f = Re(h, d),
          u = f.x - t.x,
          p = f.z - t.z;
        return [u * Math.cos(s) + p * Math.sin(s), u * Math.sin(s) - p * Math.cos(s)];
      },
      [i, n] = a(...e.pond);
    this.pedestrians.addSquare({
      c: t,
      rot: s,
      u0: -1.3,
      u1: 1.5,
      v0: -1.9,
      v1: 2.1,
      ko: [[0, 0, .75], [1.05, 0, .12], [.75, 1.35, .3], [i, n, .85]]
    });
    const o = ["sari", "haku", "newarMan", "daura", "kurta", "sari"],
      r = [];
    e.yards.forEach(([h, d], f) => {
      const u = Re(h, d);
      u.y = this.h(u.x, u.z), r.push({
        pos: u.clone().add(new Vector3(.25, 0, .3)),
        yaw: st(0, 6.28),
        gait: -1,
        type: f % 2 ? "newarMan" : "haku"
      }), r.push({
        pos: u.clone().add(new Vector3(-.35, 0, -.15)),
        yaw: st(0, 6.28),
        gait: 0,
        type: o[f % o.length]
      });
    });
    const c = this.pedestrians.makeGroup(r);
    return c.commit(), {
      id: "thimi",
      c: t,
      queue: c,
      pigeons: this.pigeons(t, .85, 1.4, 30),
      lamps: this.lamps(this.ring(t, .7, .07))
    };
  }
  buildBhaktapurEast(e) {
    const t = Re(...e.dattatreya);
    t.y = this.h(t.x, t.z);
    const s = -e.angle,
      a = Re(...e.bhimsen),
      i = t.clone().lerp(a, .5);
    i.y = this.h(i.x, i.z);
    const n = t.distanceTo(a) / 2;
    this.pedestrians.addSquare({
      c: i,
      rot: s,
      u0: -n + .5,
      u1: n - .7,
      v0: -.6,
      v1: .55,
      ko: [[n - .15, 0, .95], [n - 1.55, 0, .18]]
    });
    const o = Re(...e.pottery);
    o.y = this.h(o.x, o.z);
    const r = [];
    for (const [h, d, f, u] of [[-.3, -.95, -1, "newarMan"], [.35, -.98, -1, "haku"], [.6, .2, 0, "sari"], [-.7, .1, 0, "newarMan"], [1.1, -.1, -1, "haku"], [-1.1, .4, 0, "daura"]]) {
      const p = o.clone().add(new Vector3(h, 0, d));
      p.y = this.h(p.x, p.z), r.push({
        pos: p,
        yaw: st(0, 6.28),
        gait: f,
        type: u
      });
    }
    const c = this.pedestrians.makeGroup(r);
    return c.commit(), {
      id: "bhaktapur",
      c: i,
      queue: c,
      pigeons: this.pigeons(i, .3, 1.4, 70),
      lamps: this.lamps(this.ring(t, .8, .06))
    };
  }
  update(e, t, s) {
    if (this.data) {
      for (const [a, i, n] of [["swayambhu", "buildSwayambhu", "swayambhu"], ["boudha", "buildBoudha", "boudha"], ["budhanilkantha", "buildBudhanilkantha", "budhanilkantha"], ["gokarna", "buildGokarna", "gokarna"], ["dakshinkali", "buildDakshinkali", "dakshinkali"], ["changunarayan", "buildChangu", "changunarayan"], ["kirtipur", "buildKirtipur", "kirtipur"], ["thimi", "buildThimi", "thimi"], ["bhaktapur", "buildBhaktapurEast", "bhaktapur_east"]]) !this.sites.some(o => o.id === a) && this.loaded(a) && this.M.masks.some(o => o.zone === a) && this.data[n] && this.sites.push(this[i](this.data[n]));
      for (const a of this.sites) {
        const i = a.c.distanceTo(s) < 60;
        for (const n of [a.monkeys?.mesh, a.pigeons?.mesh, a.lamps]) n && (n.visible = i);
        a.queue?.setVisible(i), a.strings && (a.strings.visible = a.c.distanceTo(s) < 260), i && (a.monkeys && this.stepMonkeys(a.monkeys, e), a.pigeons && this.stepPigeons(a.pigeons, e, t));
      }
    }
  }
}
const Th = [5, 3.5, 2, .8],
  Ah = [.9, .7, .5, .3],
  kh = new Set([1, 2, 3]);
class BackgroundTrafficSystem extends TrafficSystem {
  constructor(e, t, s) {
    super(e, t), this.group.name = "road-traffic", this.models = s, this.buildHeadlights();
  }
  setLanes(e, t) {
    const s = new Map();
    for (const r of this.vehicles) r.lane?.road != null && s.set(r, {
      road: r.lane.road,
      s: r.s,
      dir: r.dir
    });
    this.lanes = [];
    for (const r of e) {
      const c = this.addLane(r.pts, r.w, !1);
      c && (c.off = r.off, c.road = r.road);
    }
    if (!this.lanes.length) {
      for (const r of this.meshes) this.group.remove(r), r.dispose();
      this.meshes = [], this.vehicles = [], this.headGeo.setDrawRange(0, 0);
      return;
    }
    if (this.connect(), this.vehicles.length !== this.max || !this.meshes.length) {
      this.rebuild();
      return;
    }
    const a = new Map(this.lanes.map(r => [r.road, r])),
      i = this.lanes.filter(r => {
        const c = r.p[r.p.length >> 1];
        return Math.hypot(c.x - t.x, c.z - t.z) > 70;
      }),
      n = i.length ? i : this.lanes,
      o = n.reduce((r, c) => r + c.len * c.w, 0);
    for (const r of this.vehicles) {
      const c = s.get(r),
        h = c && a.get(c.road);
      if (h) {
        r.lane = h, r.s = Math.min(c.s, h.len), r.dir = c.dir;
        continue;
      }
      let d = Math.random() * o,
        f = n[0];
      for (const u of n) if (d -= u.len * u.w, d <= 0) {
        f = u;
        break;
      }
      const legal=n.filter(lane=>lane.w>=(r.size?.minRoad||1));
      if(!legal.length){r.disabled=true;this.hide(r);continue;}
      if(f.w<(r.size?.minRoad||1))f=legal[Math.random()*legal.length|0];
      r.lane = f, r.s = Math.random() * f.len, r.dir = Math.random() < .5 ? 1 : -1;
      // This is an off-screen relocation, not continuous movement from the old district.
      r.hasSafe=false;r.blockedFor=0;r.ended=false;r.disabled=false;r.yaw=undefined;
      for(const [key,reservation]of this.reservations||[])if(reservation.vehicle===r)this.reservations.delete(key);
    }
  }
}
class TrafficStreamingSystem {
  constructor({
    scene: e,
    terrain: t,
    traffic: s,
    pedestrians: a,
    streamer: i,
    roadLod: n
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      traffic: s,
      pedestrians: a,
      streamer: i,
      roadLod: n
    }), this.roads = [], this.grid = new Map(), this.cell = 60, this.at = new Vector3(1e9, 0, 1e9), this.walked = new Set(), this.radius = 230, this.max = 120, this.timer = 0;
  }
  init() {
    const e = this.roadLod.data,
      t = this.roadLod.meta?.scale;
    if (!e || !this.traffic.models) return !1;
    for (let s = 0; s < e.length;) {
      const a = e[s],
        i = e[s + 1];
      s += 2;
      const n = [];
      for (let d = 0; d < i; d++, s += 2) n.push([e[s] / t, e[s + 1] / t]);
      if (n.length < 2) continue;
      let o = 0;
      for (let d = 1; d < n.length; d++) o += Math.hypot(n[d][0] - n[d - 1][0], n[d][1] - n[d - 1][1]);
      if (o < 1.2) continue;
      const r = n[n.length >> 1],
        c = {
          id: this.roads.length,
          c: a,
          pts: n,
          len: o,
          mx: r[0],
          mz: r[1]
        };
      this.roads.push(c);
      const h = `${Math.floor(r[0] / this.cell)},${Math.floor(r[1] / this.cell)}`;
      this.grid.has(h) || this.grid.set(h, []), this.grid.get(h).push(c);
    }
    return this.cars = new BackgroundTrafficSystem(this.scene, this.terrain, this.traffic.models), this.cars.masks = this.traffic.masks,this.cars.surfaceHeight=this.traffic.surfaceHeight, this.ready = !0, !0;
  }
  setQuality(e) {
    this.max = Math.round((e.vehicles || 150) * .55), this.radius = /Mobile/.test(e.label) ? 150 : 230, this.cars && (this.cars.max = this.max, this.cars.rebuild());
  }
  setDensity(e) {
    this.cars?.setDensity(e);
  }
  near(e, t) {
    const s = [],
      a = this.cell,
      i = Math.floor((e.x - t) / a),
      n = Math.floor((e.x + t) / a),
      o = Math.floor((e.z - t) / a),
      r = Math.floor((e.z + t) / a);
    for (let c = i; c <= n; c++) for (let h = o; h <= r; h++) {
      const d = this.grid.get(`${c},${h}`);
      if (d) for (const f of d) Math.hypot(f.mx - e.x, f.mz - e.z) < t && s.push(f);
    }
    return s;
  }
  inZone(e, t) {
    return t.some(rect => roadOverlapsRect(e.pts, rect));
  }
  lift(e, t) {
    return e.map(([s, a]) => new Vector3(s, Math.max(this.terrain.heightAt(s, a), 0) + t, a));
  }
  relay(e) {
    this.at.copy(e);
    const t = this.streamer.loadedRects(),
      s = this.near(e, this.radius).filter(r => !this.inZone(r, t)),
      a = r => Math.hypot(r.mx - e.x, r.mz - e.z),
      i = s.filter(r => r.c <= 1 && a(r) < this.radius * .6 || r.c === 2 && a(r) < this.radius * .4 || a(r) < this.radius * .25).map(r => ({
        pts: this.lift(r.pts, .035),
        w: Th[r.c],
        off: Ah[r.c] * .24,
        road: r.id
      }));
    this.cars.max = i.length ? this.max : 0, this.cars.focus=e, this.cars.setLanes(i, e);
    const n = this.pedestrians,
      o = [];
    for (const r of s) {
      if (!kh.has(r.c) || this.walked.has(r.id)) continue;
      this.walked.add(r.id);
      const c = this.lift(r.pts, .03),
        h = [0];
      for (let d = 1; d < c.length; d++) h.push(h[d - 1] + c[d].distanceTo(c[d - 1]));
      o.push({
        pts: c,
        cum: h,
        len: h[h.length - 1],
        w: r.c === 3 ? 1 : 2,
        mid: c[c.length >> 1],
        next: [[], []],
        road: !0
      });
    }
    o.length && (n.walks.push(...o), n.connect());
  }
  update(e, t, s) {
    if (!this.ready && !this.init()) return;
    this.timer -= e;
    const a = Math.hypot(t.x - this.at.x, t.z - this.at.z);
    this.timer <= 0 && a > this.radius * .2 && (this.timer = 1.5, this.relay(t)), this.cars.group.visible = s < 260, this.cars.group.visible && this.cars.update(e);
  }
}
const _h = (l, e) => l + Math.random() * (e - l),
  Eh = [[27.70372, 85.30722], [27.7042, 85.3069], [27.7047, 85.3074], [27.7053, 85.3082], [27.70602, 85.30961], [27.7066, 85.3109], [27.70728, 85.31228]],
  zh = [27.70446, 85.30688],
  Rh = [27.70462, 85.30712],
  Dh = [27.70398, 85.3064],
  Fh = [27.70415, 85.30608],
  Lh = [27.7035, 85.307],
  Cn = ["#e53935", "#fdd835", "#1e88e5", "#43a047", "#ffffff", "#fb8c00", "#8e24aa"],
  ce = (l, e = {}) => new I({
    color: l,
    roughness: .75,
    ...e
  });
function Nh(l) {
  const e = [];
  for (const s of l) e.push(...(s.index ? s.toNonIndexed() : s).attributes.position.array);
  const t = new J();
  return t.setAttribute("position", new G(e, 3)), t.computeVertexNormals(), t;
}
function Oh(l, e) {
  const t = new oe(),
    s = ce(5913378),
    a = ce(11735580),
    i = ce(13935674, {
      metalness: .7,
      roughness: .35
    }),
    n = ce(11035951, {
      metalness: .5,
      roughness: .45
    }),
    o = new E(new B(.34, .05, .3), s);
  o.position.y = .11, t.add(o);
  for (const [u, p] of [[.12, .17], [-.12, .17], [.12, -.17], [-.12, -.17]]) {
    const m = new E(new CylinderGeometry(.085, .085, .035, 14).rotateX(Math.PI / 2), s);
    m.position.set(u, .085, p), t.add(m);
    const g = new E(new xs(.035, 10), ce(16117984));
    g.position.set(u, .085, p + Math.sign(p) * .019), p < 0 && (g.rotation.y = Math.PI), t.add(g);
  }
  const r = new E(new CylinderGeometry(.015, .02, .55, 6).rotateZ(Math.PI / 2), s);
  r.position.set(.42, .1, 0), t.add(r);
  const c = new E(new B(.22, .2, .2), a);
  c.position.y = .24, t.add(c);
  for (const [u, p] of [[.1, .09], [-.1, .09], [.1, -.09], [-.1, -.09]]) {
    const m = new E(new B(.018, .22, .018), i);
    m.position.set(u, .245, p), t.add(m);
  }
  let h = .35;
  for (const [u, p] of [[.24, .1], [.18, .09], [.12, .08]]) {
    const m = new E(new it(u, p, 4).rotateY(Math.PI / 4), n);
    m.position.y = h + p / 2, t.add(m);
    const g = new E(new B(u * .8, .04, u * .8), a);
    g.position.y = h + p + .02, t.add(g), h += p + .04;
  }
  const d = new E(new it(.025, .14, 8), i);
  d.position.y = h + .07, t.add(d);
  const f = new E(new Jt(.17, .035, 5, 12).rotateX(Math.PI / 2), ce(3042090, {
    roughness: 1
  }));
  f.position.y = .355, t.add(f);
  for (const u of [0, 1.6, 3.1, 4.7]) {
    const p = new E(new Ci(.02, .36), ce(16052714, {
      side: nt
    }));
    p.position.set(Math.cos(u) * .12, h - .12, Math.sin(u) * .12), p.rotation.set(.25 * Math.cos(u), u, .25 * Math.sin(u)), t.add(p);
  }
  if (e) {
    const u = new oe(),
      p = new E(new it(.035, .07, 8), a);
    p.position.y = .035, u.add(p);
    const m = new E(new SphereGeometry(.016, 8, 6), ce(12946526));
    m.position.y = .085, u.add(m);
    const g = new E(new it(.016, .03, 8), i);
    g.position.y = .11, u.add(g), u.position.set(.112, .14, 0), t.add(u);
  }
  return t.scale.setScalar(l), t.traverse(u => {
    u.isMesh && (u.castShadow = !0);
  }), t;
}
function Pn() {
  const l = new oe(),
    e = ce(12850716),
    t = ce(8000536),
    s = ce(2759186, {
      roughness: 1
    }),
    a = ce(15920608),
    i = new E(new CylinderGeometry(.025, .05, .12, 8), t);
  i.position.y = .06, l.add(i);
  const n = new E(new SphereGeometry(.06, 10, 8).scale(1, 1.1, .9), s);
  n.position.set(-.012, .15, 0), l.add(n);
  const o = new E(new B(.035, .05, .045), e);
  o.position.set(.035, .15, 0), l.add(o);
  for (const c of [-.013, .013]) {
    const h = new E(new SphereGeometry(.008, 6, 5), a);
    h.position.set(.054, .162, c), l.add(h);
    const d = new E(new it(.004, .014, 4).rotateZ(Math.PI), a);
    d.position.set(.053, .128, c * .8), l.add(d);
  }
  const r = new E(new B(.012, .012, .16), t);
  return r.position.y = .1, l.add(r), l.userData.arms = r, l.traverse(c => {
    c.isMesh && (c.castShadow = !0);
  }), l;
}
function jh() {
  const l = new oe(),
    e = ce(15722972, {
      roughness: 1
    }),
    t = ce(11735580),
    s = new E(new SphereGeometry(.1, 12, 8).scale(1.4, .9, .85), e);
  s.position.y = .17, l.add(s);
  const a = new E(new SphereGeometry(.06, 10, 8), e);
  a.position.set(.15, .2, 0), l.add(a);
  const i = new E(new CylinderGeometry(.012, .02, .14, 6).rotateZ(-.35), e);
  i.position.set(.2, .13, 0), l.add(i);
  for (const o of [-.055, .055]) {
    const r = new E(new xs(.045, 10), e);
    r.material.side = nt, r.position.set(.13, .21, o), l.add(r);
  }
  const n = new E(new B(.12, .02, .18), t);
  n.position.y = .26, l.add(n);
  for (const [o, r] of [[.07, .03], [.07, -.03], [-.07, .03], [-.07, -.03]]) {
    const c = new E(new CylinderGeometry(.012, .012, .09, 5), ce(3877406));
    c.position.set(o, .045, r), l.add(c);
  }
  return l.traverse(o => {
    o.isMesh && (o.castShadow = !0);
  }), l;
}
function Bh() {
  const l = new oe(),
    e = ce(14264636, {
      metalness: .85,
      roughness: .3
    }),
    t = ce(1916810),
    s = ce(15920608),
    a = ce(11735580),
    i = new E(new B(.06, .5, .5), ce(3810324));
  i.position.y = .25, l.add(i);
  const n = new E(new xs(.18, 24).rotateY(Math.PI / 2), e);
  n.position.set(.032, .25, 0), l.add(n);
  const o = new E(new it(.08, .12, 5).rotateZ(0), e);
  o.position.set(.033, .45, 0), l.add(o);
  for (const d of [-.06, .06]) {
    const f = new E(new SphereGeometry(.03, 10, 8), s);
    f.position.set(.04, .3, d), l.add(f);
    const u = new E(new SphereGeometry(.014, 8, 6), t);
    u.position.set(.066, .3, d), l.add(u);
    const p = new E(new it(.012, .05, 5).rotateZ(Math.PI), s);
    p.position.set(.05, .16, d * .6), l.add(p);
  }
  const r = new E(new SphereGeometry(.016, 8, 6), s);
  r.position.set(.045, .37, 0), l.add(r);
  const c = new E(new B(.02, .04, .16), a);
  c.position.set(.04, .19, 0), l.add(c);
  const h = new E(new CylinderGeometry(.006, .006, .12, 5).rotateZ(Math.PI / 2), e);
  h.position.set(.1, .19, 0), l.add(h);
  for (let d = 0; d < 9; d++) {
    const f = new E(new SphereGeometry(.006, 5, 4), ce(16050113, {
      transparent: !0,
      opacity: .8
    }));
    f.position.set(.16, .19 - d * .022, 0), f.userData.k = d, l.add(f), l.userData.flow = (l.userData.flow || []).concat(f);
  }
  return l;
}
function Ih() {
  const l = new oe(),
    e = ce(11735580),
    t = ce(14264636, {
      metalness: .7,
      roughness: .35
    }),
    s = ce(14267535),
    a = new E(new B(.4, .14, .4), ce(9067066));
  a.position.y = .07, l.add(a);
  const i = new E(new CylinderGeometry(.035, .05, .16, 8), e);
  i.position.y = .22, l.add(i);
  const n = new E(new SphereGeometry(.03, 10, 8), s);
  n.position.y = .33, l.add(n);
  const o = new E(new it(.03, .07, 8), t);
  o.position.y = .39, l.add(o);
  const r = new E(new B(.018, .018, .22), s);
  r.position.y = .27, l.add(r);
  const c = new E(new Jt(.045, .006, 4, 12).rotateX(Math.PI / 2), ce(15260864));
  c.position.y = .26, l.add(c);
  for (const d of [-.18, .18]) for (const f of [-.18, .18]) {
    const u = new E(new CylinderGeometry(.008, .008, .36, 5), t);
    u.position.set(d, .32, f), l.add(u);
  }
  const h = new E(new it(.29, .1, 4).rotateY(Math.PI / 4), e);
  return h.position.y = .55, l.add(h), l.traverse(d => {
    d.isMesh && (d.castShadow = !0);
  }), l;
}
function Uh() {
  const l = new oe(),
    e = new E(new CylinderGeometry(.018, .03, 1.25, 8), ce(7031339));
  e.position.y = .625, l.add(e);
  const t = new E(new Ci(.22, .34, 6, 8), new I({
    color: 16106776,
    side: nt,
    roughness: .9
  }));
  t.position.set(.11, 1.05, 0), l.add(t), l.userData.flag = t;
  const s = new E(new it(.03, .08, 6), ce(14264636, {
    metalness: .7,
    roughness: .3
  }));
  s.position.y = 1.29, l.add(s);
  for (let i = 0; i < 4; i++) {
    const n = i * Math.PI / 2 + .4,
      o = new Vector3(Math.cos(n) * .45, 0, Math.sin(n) * .45),
      r = new Vector3(0, .9, 0),
      c = o.distanceTo(r),
      h = new E(new CylinderGeometry(.003, .003, c, 3), ce(13616037));
    h.position.copy(o).add(r).multiplyScalar(.5), h.lookAt(r), h.rotateX(Math.PI / 2), l.add(h);
  }
  const a = new E(new CylinderGeometry(.08, .1, .06, 8), ce(10242602));
  return a.position.y = .03, l.add(a), l.traverse(i => {
    i.isMesh && (i.castShadow = !0);
  }), l;
}
function _n() {
  return Nh([new CylinderGeometry(.018, .026, .1, 6).translate(0, .05, 0), new SphereGeometry(.016, 6, 5).translate(0, .118, 0), new B(.026, .012, .03).translate(0, .137, 0)]);
}
class Gh {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    streamer: a,
    audio: i
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      pedestrians: s,
      streamer: a,
      audio: i
    }), this.group = new oe(), this.group.name = "festival:indra-jatra", this.group.visible = !1, e.add(this.group), this.level = 0, this.target = 0, this.built = !1, this.ray = new Is(), this.beat = 0;
  }
  ground(e, t) {
    return Math.max(this.terrain.heightAt(e, t), 0);
  }
  setQuality() {}
  enable() {
    this.target = 1, this.group.visible = !0, this.built && this.addCrowds();
  }
  disable() {
    this.target = 0, this.removeCrowds();
  }
  surface(e, t) {
    const s = this.ground(e, t);
    this.ray.set(new Vector3(e, s + 8, t), new Vector3(0, -1, 0)), this.ray.far = 9;
    const a = this.ray.intersectObject(this.streamer.group, !0)[0];
    return a ? Math.max(s, a.point.y) : s;
  }
  openSpot(e, t, s = 2) {
    const a = Ae(e, t);
    for (let i = 0; i <= s; i += .25) {
      const n = i === 0 ? 1 : Math.round(i * 10);
      for (let o = 0; o < n; o++) {
        const r = o / n * Math.PI * 2,
          c = a.x + Math.cos(r) * i,
          h = a.z + Math.sin(r) * i,
          d = this.ground(c, h);
        if (this.surface(c, h) - d < .04) return new Vector3(c, d, h);
      }
    }
    return a.y = this.ground(a.x, a.z), a;
  }
  build() {
    this.built = !0;
    const e = (n, o, r = 0) => (n.position.copy(o), n.rotation.y = r, this.group.add(n), n);
    this.yosin = e(Uh(), this.openSpot(...zh));
    const t = this.openSpot(...Rh, 1.5);
    this.mask = e(Bh(), t, Math.atan2(-(this.yosin.position.z - t.z), this.yosin.position.x - t.x)), e(Ih(), this.openSpot(...Dh), Math.random() * 6);
    const s = this.openSpot(...Fh),
      a = e(new E(new B(.7, .1, .5), ce(8014378)), s.clone().setY(s.y + .05));
    a.castShadow = a.receiveShadow = !0, this.dancers = [];
    for (let n = 0; n < 3; n++) {
      const o = Pn();
      o.scale.setScalar(.85), o.traverse(r => {
        r.isMesh && r.material.color.getHex() === 12850716 && (r.material = ce([1916810, 15254855, 3046706][n]));
      }), e(o, s.clone().add(new Vector3(-.2 + n * .2, .1, 0))), this.dancers.push({
        g: o,
        ph: n * 2,
        home: o.position.clone()
      });
    }
    const i = Ae(...Lh);
    i.y = this.ground(i.x, i.z), this.square = i, this.roamers = [];
    for (let n = 0; n < 4; n++) {
      const o = Pn();
      o.scale.setScalar(1.25), this.roamers.push({
        g: e(o, i.clone()),
        spin: !0,
        ph: Math.random() * 6
      });
    }
    {
      const n = jh();
      n.scale.setScalar(1.3), this.roamers.push({
        g: e(n, i.clone()),
        spin: !1,
        ph: 0
      });
    }
    for (const n of this.roamers) n.goal = this.randomIn(i, 2.2), n.g.position.copy(this.randomIn(i, 2.2));
    this.buildRoute(), this.buildChariots(), this.buildBunting(), this.buildLamps(), this.addCrowds();
  }
  randomIn(e, t) {
    const s = Math.random() * Math.PI * 2,
      a = Math.sqrt(Math.random()) * t,
      i = e.x + Math.cos(s) * a,
      n = e.z + Math.sin(s) * a;
    return new Vector3(i, this.ground(i, n), n);
  }
  buildRoute() {
    const e = Eh.map(([o, r]) => Ae(o, r));
    let t = [e[0].clone()];
    for (let o = 1; o < e.length; o++) {
      const r = e[o - 1],
        c = e[o],
        h = Math.hypot(c.x - r.x, c.z - r.z);
      for (let d = .1; d < h; d += .1) t.push(r.clone().lerp(c, d / h));
      t.push(c.clone());
    }
    const s = new re(1e9, 1e9),
      a = new re(-1e9, -1e9);
    for (const o of t) s.min(new re(o.x - 1, o.z - 1)), a.max(new re(o.x + 1, o.z + 1));
    const i = [];
    for (const o of this.pedestrians.walks) for (let r = 1; r < o.pts.length; r++) {
      const c = o.pts[r - 1],
        h = o.pts[r],
        d = c.distanceTo(h);
      for (let f = 0; f < d; f += .1) {
        const u = c.clone().lerp(h, f / d);
        u.x > s.x && u.x < a.x && u.z > s.y && u.z < a.y && i.push(u);
      }
    }
    if (i.length) {
      for (const o of t) {
        let r = null,
          c = .9;
        for (const h of i) {
          const d = Math.hypot(h.x - o.x, h.z - o.z);
          d < c && (c = d, r = h);
        }
        r && (o.x = r.x, o.z = r.z);
      }
      for (let o = 0; o < 6; o++) {
        const r = t.map(c => c.clone());
        for (let c = 2; c < t.length - 2; c++) t[c].x = (r[c - 2].x + r[c - 1].x + r[c].x + r[c + 1].x + r[c + 2].x) / 5, t[c].z = (r[c - 2].z + r[c - 1].z + r[c].z + r[c + 1].z + r[c + 2].z) / 5;
      }
    }
    t = t.filter((o, r) => r === 0 || o.distanceTo(t[r - 1]) > .01);
    for (const o of t) o.y = this.ground(o.x, o.z);
    const n = [0];
    for (let o = 1; o < t.length; o++) n.push(n[o - 1] + t[o].distanceTo(t[o - 1]));
    this.route = {
      pts: t,
      cum: n,
      len: n[n.length - 1]
    };
  }
  at(e, t, s) {
    const a = this.route;
    e = ue.clamp(e, 0, a.len);
    let i = 0,
      n = a.cum.length - 1;
    for (; n - i > 1;) {
      const r = i + n >> 1;
      a.cum[r] <= e ? i = r : n = r;
    }
    const o = (e - a.cum[i]) / Math.max(a.cum[n] - a.cum[i], 1e-6);
    t.lerpVectors(a.pts[i], a.pts[n], o), s.subVectors(a.pts[n], a.pts[i]).setY(0).normalize();
  }
  buildChariots() {
    this.chariots = [[1.05, !1], [1.1, !1], [1.4, !0]].map(([i, n], o) => ({
      g: Oh(i, n),
      lag: o * 1.9
    }));
    for (const i of this.chariots) this.group.add(i.g);
    this.s = 2.8, this.dir = 1;
    const e = 14,
      t = e * this.chariots.length;
    this.pullers = new ne(_n(), ce(16777215, {
      roughness: .9
    }), t);
    const s = ["#f4f1ea", "#f4f1ea", "#b3121c", "#2b2b2b", "#e8dcc0", "#1d3f8a"],
      a = new Color();
    for (let i = 0; i < t; i++) this.pullers.setColorAt(i, a.set(s[Math.random() * s.length | 0]));
    this.pullers.castShadow = !0, this.pullers.frustumCulled = !1, this.ropes = new qa(new J().setAttribute("position", new G(new Float32Array(this.chariots.length * 2 * 3), 3)), new Ai({
      color: 13616037
    })), this.ropes.frustumCulled = !1, this.group.add(this.pullers, this.ropes), this.movingSquares = this.chariots.map(() => ({
      c: new Vector3(),
      r: .7
    })), this.band = new ne(_n(), ce(16052714, {
      roughness: .9
    }), 8), this.band.castShadow = !0, this.band.frustumCulled = !1, this.group.add(this.band);
  }
  buildBunting() {
    const e = this.route,
      t = [],
      s = [],
      a = new Color(),
      i = new Vector3(),
      n = new Vector3();
    for (let r = .6; r < e.len; r += 1.2) {
      this.at(r, i, n);
      const c = new Vector3(-n.z, 0, n.x),
        h = i.y + .42,
        d = .45,
        f = i.clone().addScaledVector(c, -d).setY(h),
        u = i.clone().addScaledVector(c, d).setY(h),
        p = 12;
      for (let m = 0; m < p; m++) {
        const g = m / p,
          b = (m + .8) / p,
          v = A => Math.sin(A * Math.PI) * .06,
          x = f.clone().lerp(u, g),
          w = f.clone().lerp(u, b);
        x.y -= v(g), w.y -= v(b);
        const S = x.clone().lerp(w, .5);
        S.y -= .05, t.push(x.x, x.y, x.z, w.x, w.y, w.z, S.x, S.y, S.z), a.set(Cn[(m + Math.round(r)) % Cn.length]);
        for (let A = 0; A < 3; A++) s.push(a.r, a.g, a.b);
      }
    }
    const o = new J();
    o.setAttribute("position", new G(t, 3)), o.setAttribute("color", new G(s, 3)), o.computeVertexNormals(), this.bunting = new E(o, new I({
      vertexColors: !0,
      side: nt,
      roughness: .9
    })), this.group.add(this.bunting);
  }
  buildLamps() {
    const e = this.route,
      t = [],
      s = [],
      a = new Vector3(),
      i = new Vector3();
    for (let c = 0; c < e.len; c += .22) {
      this.at(c, a, i);
      const h = new Vector3(-i.z, 0, i.x);
      for (const d of [-1, 1]) {
        const f = a.clone().addScaledVector(h, d * .4);
        t.push(f.x, this.ground(f.x, f.z) + .03, f.z), s.push(Math.random());
      }
    }
    const n = new J();
    n.setAttribute("position", new G(t, 3)), n.setAttribute("aPhase", new G(s, 1)), this.lampU = {
      uTime: $.uTime,
      uNight: $.uNight,
      uLevel: {
        value: 0
      },
      uScale: {
        value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
      }
    };
    const o = new ae({
        uniforms: this.lampU,
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `uniform float uTime; uniform float uScale; attribute float aPhase; varying float vB;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          vB = 0.75 + 0.25 * sin(uTime * 13.0 + aPhase * 40.0) * sin(uTime * 7.3 + aPhase * 17.0);
          gl_PointSize = clamp(uScale * 0.35 / -mv.z, 1.0, 20.0); }`,
        fragmentShader: `uniform float uNight; uniform float uLevel; varying float vB;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = (smoothstep(0.22, 0.0, d) + smoothstep(0.5, 0.0, d) * 0.35) * uLevel * uNight;
          gl_FragColor = vec4(vec3(1.0, 0.68, 0.3) * 2.4 * vB, a); }`
      }),
      r = new Ee(n, o);
    r.frustumCulled = !1, this.group.add(r);
  }
  addCrowds() {
    const e = this.pedestrians;
    if (!e.squares || this.extra) return;
    const t = this.yosin.position;
    this.extra = [{
      c: this.square.clone(),
      r: 2.6
    }, {
      c: t.clone(),
      r: 1.2
    }, {
      c: this.mask.position.clone(),
      r: .8
    }, ...(this.movingSquares || [])], e.squares.push(...this.extra);
    for (const s of e.people) s.linger && Math.random() < .7 && (s.sq = this.extra[Math.random() * this.extra.length | 0], s.goal.copy(s.sq.c));
  }
  removeCrowds() {
    const e = this.pedestrians;
    if (!(!this.extra || !e.squares)) {
      e.squares = e.squares.filter(t => !this.extra.includes(t));
      for (const t of e.people) t.linger && this.extra.includes(t.sq) && (t.sq = e.squares[Math.random() * e.squares.length | 0], t.goal.copy(t.sq.c));
      this.extra = null;
    }
  }
  update(e, t, s) {
    if (this.level += (this.target - this.level) * Math.min(1, e * .8), this.level < .01 && this.target === 0) {
      this.group.visible = !1;
      return;
    }
    if (!this.built) if (this.streamer.zones.some(p => p.id === "kathmandu-core" && p.state === "loaded") && this.pedestrians.walks.length) this.build();else return;
    if (this.lampU && (this.lampU.uLevel.value = this.level), !(s.distanceTo(this.square) < 140)) return;
    const i = new Vector3(),
      n = new Vector3(),
      o = new Quaternion(),
      r = new Vector3(0, 1, 0),
      c = new Matrix4(),
      h = new Vector3(1, 1, 1);
    if (this.pause = (this.pause || 0) - e, this.pause <= 0) {
      this.s += this.dir * .07 * e, Math.random() < e * .03 && (this.pause = _h(4, 10));
      const u = this.chariots[this.chariots.length - 1].lag;
      this.s > this.route.len - .3 && (this.dir = -1, this.pause = 12), this.s < u + .3 && (this.dir = 1, this.pause = 12);
    }
    const d = this.ropes.geometry.attributes.position,
      f = 14;
    this.chariots.forEach((u, p) => {
      const m = this.s - u.lag * this.dir;
      this.at(m, i, n), n.multiplyScalar(this.dir);
      const g = this.pause > 0 ? 0 : Math.sin(t * 1.7 + p) * .02;
      u.g.position.copy(i).setY(i.y + Math.abs(Math.sin(t * 3 + p)) * (this.pause > 0 ? 0 : .004)), u.g.rotation.set(g, Math.atan2(-n.z, n.x), g * .5), this.movingSquares[p].c.copy(i);
      const b = u.g.scale.x,
        v = i.clone().addScaledVector(n, .68 * b).setY(i.y + .1),
        x = i.clone().addScaledVector(n, .68 * b + .9).setY(i.y + .08);
      d.setXYZ(p * 2, v.x, v.y, v.z), d.setXYZ(p * 2 + 1, x.x, x.y, x.z);
      const w = new Vector3(-n.z, 0, n.x);
      for (let S = 0; S < f; S++) {
        const A = p * f + S,
          C = .08 + (S >> 1) * .12,
          D = (S % 2 ? 1 : -1) * .04,
          R = v.clone().lerp(x, C / .98).addScaledVector(w, D);
        R.y = this.ground(R.x, R.z) + (this.pause > 0 ? 0 : Math.abs(Math.sin(t * 5 + A)) * .008), o.setFromAxisAngle(r, Math.atan2(-n.z, n.x)), c.compose(R, o, h), this.pullers.setMatrixAt(A, c);
      }
    }), d.needsUpdate = !0, this.pullers.instanceMatrix.needsUpdate = !0;
    {
      const u = this.chariots[this.chariots.length - 1];
      this.at(this.s - (u.lag + .6) * this.dir, i, n), n.multiplyScalar(this.dir);
      const p = new Vector3(-n.z, 0, n.x);
      for (let m = 0; m < 8; m++) {
        const g = i.clone().addScaledVector(n, -(m >> 1) * .1).addScaledVector(p, (m % 2 - .5) * .1);
        g.y = this.ground(g.x, g.z) + Math.abs(Math.sin(t * 6 + m)) * .01, o.setFromAxisAngle(r, Math.atan2(-n.z, n.x)), c.compose(g, o, h), this.band.setMatrixAt(m, c);
      }
      this.band.instanceMatrix.needsUpdate = !0, this.bandPos = i.clone();
    }
    for (const u of this.roamers) {
      const p = u.goal.clone().sub(u.g.position);
      p.y = 0, p.length() < .1 && (u.goal = this.randomIn(this.square, 2.2)), p.normalize(), u.g.position.addScaledVector(p, (u.spin ? .12 : .06) * e), u.g.position.y = this.ground(u.g.position.x, u.g.position.z) + (u.spin ? Math.abs(Math.sin(t * 4 + u.ph)) * .03 : 0), u.g.rotation.y = u.spin ? u.g.rotation.y + e * (1.5 + Math.sin(t * .7 + u.ph) * 2.5) : Math.atan2(-p.z, p.x), u.g.userData.arms && (u.g.userData.arms.rotation.x = Math.sin(t * 5 + u.ph) * .5);
    }
    for (const u of this.dancers) u.g.rotation.y = Math.sin(t * .9 + u.ph) * 1.6, u.g.position.y = u.home.y + Math.abs(Math.sin(t * 3 + u.ph)) * .02, u.g.userData.arms.rotation.x = Math.sin(t * 4 + u.ph) * .6;
    if (this.yosin) {
      const u = this.yosin.userData.flag.geometry.attributes.position;
      this._flag0 || (this._flag0 = u.array.slice());
      for (let p = 0; p < u.count; p++) {
        const m = this._flag0[p * 3] + .11;
        u.setZ(p, Math.sin(t * 4 + m * 22) * .03 * (m / .22));
      }
      u.needsUpdate = !0;
      for (const p of this.mask.userData.flow) p.position.y = .19 - (p.userData.k / 9 + t * .8) % 1 * .2;
    }
    if (this.audio && this.level > .5) {
      const u = Math.min(s.distanceTo(this.bandPos || this.square), s.distanceTo(this.square)),
        p = ue.clamp(1 - u / 60, 0, 1);
      if (this.beat -= e, p > .02 && this.beat <= 0) {
        this.step = ((this.step || 0) + 1) % 8;
        const m = [1, 0, .6, 1, 0, .6, .8, .4];
        m[this.step] && this.audio.dhime?.(m[this.step] * p), this.step % 2 === 0 && this.audio.bhusya?.(.6 * p), this.beat = .19;
      }
    }
  }
  resize() {
    this.lampU && (this.lampU.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2));
  }
}
const jt = (l, e) => l + Math.random() * (e - l),
  En = [[27.70728, 85.31228, 6], [27.70602, 85.30961, 5], [27.70316, 85.31295, 7], [27.7025, 85.31155, 4]],
  zn = ["#ff8c1a", "#ffc21a", "#ff8c1a", "#7b1fa2", "#c2185b", "#ffb300", "#e65100", "#8d6e63", "#d84315", "#fff3e0"],
  Rn = ["#c62828", "#f9a825", "#1565c0", "#2e7d32", "#ef6c00"],
  Dn = new Color("#ff8c1a"),
  Fn = new Color("#ffc21a");
function ea(l) {
  const e = [];
  for (const s of l) e.push(...(s.index ? s.toNonIndexed() : s).attributes.position.array);
  const t = new J();
  return t.setAttribute("position", new G(e, 3)), t.computeVertexNormals(), t;
}
class Hh {
  constructor({
    group: e,
    terrain: t,
    pedestrians: s,
    audio: a,
    uLevel: i
  }) {
    Object.assign(this, {
      group: e,
      terrain: t,
      pedestrians: s,
      audio: a,
      uLevel: i
    }), this.bursts = Array.from({
      length: 10
    }, () => ({
      start: -100,
      c: new Vector3(),
      col: new Color()
    })), this.nextBurst = 1, this.nextPop = .5;
  }
  ground(e, t) {
    return Math.max(this.terrain.heightAt(e, t), 0);
  }
  build(e, t, s) {
    this.center = e.clone(), this.radius = t, this.buildMarkets(), this.buildGamalaAndPaila(s), this.buildAnimals(e, t), this.buildFireworks(), this.buildSparklers(s), this.addCrowds(s);
  }
  buildMarkets() {
    const e = this.pedestrians.walks,
      t = [];
    for (const [m, g, b] of En) {
      const v = Ae(m, g);
      if (!(v.distanceTo(this.center) > this.radius * 1.5)) {
        for (const x of e) if (x.pts.some(w => Math.hypot(w.x - v.x, w.z - v.z) < b)) for (let w = 0; w < x.pts.length - 1; w++) {
          const S = x.pts[w],
            A = x.pts[w + 1],
            C = S.distanceTo(A),
            D = A.clone().sub(S).normalize(),
            R = new Vector3(-D.z, 0, D.x);
          for (let F = .3; F < C; F += .4) {
            const N = S.clone().addScaledVector(D, F);
            Math.hypot(N.x - v.x, N.z - v.z) > b || Math.random() < .3 || (N.addScaledVector(R, (Math.random() < .5 ? -1 : 1) * jt(.32, .42)), t.push({
              p: N,
              ang: Math.atan2(D.x, D.z)
            }));
          }
        }
      }
    }
    if (this.stallCount = t.length, !t.length) return;
    const s = t.length,
      a = (m, g) => new ne(m, new I({
        color: g,
        roughness: .85
      }), s),
      i = a(new B(.3, .12, .2).translate(0, .06, 0), 7162929),
      n = a(new SphereGeometry(.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, .55, .85).translate(0, .12, 0), 16777215),
      o = a(new B(.42, .012, .3).translate(0, .32, 0), 16777215);
    o.material.side = nt;
    const r = ea([-.15, -.075, 0, .075, .15].map(m => new CylinderGeometry(.012, .012, .14, 5).translate(m, .24, .13))),
      c = a(r, 16777215),
      h = new Matrix4(),
      d = new Quaternion(),
      f = new Vector3(0, 1, 0),
      u = new Vector3(1, 1, 1),
      p = new Color();
    t.forEach((m, g) => {
      m.p.y = this.ground(m.p.x, m.p.z) + .03, d.setFromAxisAngle(f, m.ang), h.compose(m.p, d, u);
      for (const b of [i, n, o, c]) b.setMatrixAt(g, h);
      n.setColorAt(g, p.set(zn[Math.random() * zn.length | 0])), o.setColorAt(g, p.set(Rn[Math.random() * Rn.length | 0])), c.setColorAt(g, Math.random() < .7 ? Dn : Fn);
    });
    for (const m of [i, n, o, c]) m.castShadow = !0, this.group.add(m);
    this.marketSquares = En.map(([m, g, b]) => {
      const v = Ae(m, g);
      return v.y = this.ground(v.x, v.z), {
        c: v,
        r: b * .5
      };
    });
  }
  buildGamalaAndPaila(e) {
    const t = e.filter(() => Math.random() < .22).slice(0, 2500);
    if (t.length) {
      const a = new ne(new CylinderGeometry(.035, .025, .06, 8).translate(0, .03, 0), new I({
          color: 10242602,
          roughness: .9
        }), t.length),
        i = new ne(ea([new SphereGeometry(.03, 7, 5).translate(0, .085, 0), new SphereGeometry(.022, 6, 4).translate(.025, .075, .01), new SphereGeometry(.022, 6, 4).translate(-.022, .078, -.012)]), new I({
          roughness: .8,
          emissive: 3346688
        }), t.length),
        n = new Matrix4();
      t.forEach((o, r) => {
        n.makeTranslation(o.x, o.y - .02, o.z), a.setMatrixAt(r, n), i.setMatrixAt(r, n), i.setColorAt(r, Math.random() < .65 ? Dn : Math.random() < .5 ? Fn : new Color("#8e24aa"));
      }), this.group.add(a, i);
    }
    const s = [];
    for (const a of e) if (!(Math.random() > .035 || !a.dir)) for (let i = 0; i < 4; i++) {
      const n = i % 2 ? .018 : -.018;
      s.push({
        x: a.x - a.dir.x * (.06 + i * .05) + -a.dir.z * n,
        z: a.z - a.dir.z * (.06 + i * .05) + a.dir.x * n,
        a: Math.atan2(a.dir.x, a.dir.z)
      });
    }
    if (s.length) {
      const a = new xs(1, 10).rotateX(-Math.PI / 2).scale(.012, 1, .024),
        i = new ne(a, new us({
          color: 13111342,
          polygonOffset: !0,
          polygonOffsetFactor: -3
        }), s.length),
        n = new Matrix4(),
        o = new Quaternion(),
        r = new Vector3(0, 1, 0);
      s.forEach((c, h) => {
        o.setFromAxisAngle(r, c.a), n.compose(new Vector3(c.x, this.ground(c.x, c.z) + .036, c.z), o, new Vector3(1, 1, 1)), i.setMatrixAt(h, n);
      }), this.group.add(i);
    }
  }
  buildAnimals(e, t) {
    const s = this.pedestrians.walks.filter(x => Math.hypot(x.mid.x - e.x, x.mid.z - e.z) < t);
    if (!s.length) return;
    const a = ea([new B(.1, .045, .04).translate(0, .07, 0), new B(.04, .038, .035).translate(.065, .095, 0), new B(.02, .012, .016).translate(.09, .09, 0), new B(.035, .008, .008).rotateZ(.6).translate(-.062, .095, 0), ...[[.035, .013], [.035, -.013], [-.035, .013], [-.035, -.013]].map(([x, w]) => new B(.012, .05, .012).translate(x, .025, w))]),
      i = new Jt(.024, .008, 5, 10).rotateY(Math.PI / 2).translate(.048, .085, 0),
      n = Math.min(60, s.length * 2);
    this.dogs = new ne(a, new I({
      roughness: .9
    }), n), this.dogGarlands = new ne(i, new I({
      color: 16747546,
      roughness: .8
    }), n), this.dogData = [];
    const o = new Color();
    for (let x = 0; x < n; x++) {
      const w = s[Math.random() * s.length | 0];
      this.dogData.push({
        w,
        s: Math.random() * w.len,
        dir: Math.random() < .5 ? 1 : -1,
        speed: jt(.05, .12),
        pause: Math.random() * 4,
        off: jt(-.3, .3),
        yaw: 0
      }), this.dogs.setColorAt(x, o.set(["#5a3a22", "#c8a27a", "#1e1a18", "#e8dccb", "#8b5a2b"][Math.random() * 5 | 0]));
    }
    this.dogs.castShadow = !0, this.group.add(this.dogs, this.dogGarlands);
    const r = ea([new B(.26, .11, .1).translate(0, .16, 0), new B(.08, .07, .065).translate(.16, .2, 0), new B(.01, .04, .01).rotateZ(.4).translate(.17, .25, .025), new B(.01, .04, .01).rotateZ(.4).translate(.17, .25, -.025), ...[[.09, .035], [.09, -.035], [-.09, .035], [-.09, -.035]].map(([x, w]) => new B(.025, .11, .025).translate(x, .055, w))]),
      c = 8,
      h = new ne(r, new I({
        roughness: .9
      }), c),
      d = new ne(new Jt(.05, .014, 5, 12).rotateY(Math.PI / 2).translate(.13, .17, 0), new I({
        color: 16747546,
        roughness: .8
      }), c),
      f = new Matrix4(),
      u = new Quaternion(),
      p = new Vector3(0, 1, 0),
      m = new Vector3(1, 1, 1);
    for (let x = 0; x < c; x++) {
      const w = s[Math.random() * s.length | 0],
        S = w.pts[Math.random() * w.pts.length | 0].clone();
      S.y = this.ground(S.x, S.z) + .03, u.setFromAxisAngle(p, Math.random() * Math.PI * 2), f.compose(S, u, m), h.setMatrixAt(x, f), d.setMatrixAt(x, f), h.setColorAt(x, o.set(["#f2efe9", "#d9c7a8", "#8b6b4a"][x % 3]));
    }
    h.castShadow = !0, this.group.add(h, d);
    const g = ea([new B(.05, .022, .018).translate(0, .02, 0), new B(.018, .018, .016).translate(.03, .034, 0), new B(.014, .004, .006).translate(.045, .032, 0)]),
      b = 70,
      v = new ne(g, new I({
        color: 1184276,
        roughness: .6
      }), b);
    for (let x = 0; x < b; x++) {
      const w = Math.random() * Math.PI * 2,
        S = 4 + Math.random() * t * .6,
        A = e.x + Math.cos(w) * S,
        C = e.z + Math.sin(w) * S,
        D = new Vector3(A, this.ground(A, C) + jt(.9, 2.2), C);
      u.setFromAxisAngle(p, Math.random() * Math.PI * 2), f.compose(D, u, m), v.setMatrixAt(x, f);
    }
    this.group.add(v);
  }
  buildFireworks() {
    const t = this.bursts.length,
      s = new Float32Array(160 * t * 3),
      a = new Float32Array(160 * t * 3),
      i = new Float32Array(160 * t);
    for (let c = 0; c < t; c++) for (let h = 0; h < 160; h++) {
      const d = c * 160 + h,
        f = Math.random() * 2 - 1,
        u = Math.random() * Math.PI * 2,
        p = Math.sqrt(1 - f * f);
      a.set([p * Math.cos(u), f, p * Math.sin(u)], d * 3), i[d] = c;
    }
    const n = new J();
    n.setAttribute("position", new H(s, 3)), n.setAttribute("aDir", new H(a, 3)), n.setAttribute("aB", new H(i, 1)), this.fwU = {
      uTime: $.uTime,
      uNight: $.uNight,
      uLevel: this.uLevel,
      uScale: {
        value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
      },
      uC: {
        value: this.bursts.map(() => new ct(0, -999, 0, -100))
      },
      uCol: {
        value: this.bursts.map(() => new Vector3(1, .8, .4))
      }
    };
    const o = new ae({
        uniforms: this.fwU,
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `
        uniform float uTime; uniform float uScale; uniform vec4 uC[10]; uniform vec3 uCol[10];
        attribute vec3 aDir; attribute float aB; varying vec3 vCol; varying float vA;
        void main(){
          int b = int(aB + 0.5); vec4 c = uC[b]; float t = uTime - c.w;
          vec3 p = c.xyz + aDir * (3.2 * (1.0 - exp(-t * 2.2))) + vec3(0.0, -0.9 * t * t, 0.0);
          vA = (t > 0.0 && t < 2.2) ? (1.0 - t / 2.2) : 0.0;
          vCol = uCol[b];
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.5 / -mv.z, 1.0, 10.0);
        }`,
        fragmentShader: `
        uniform float uNight; uniform float uLevel; varying vec3 vCol; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * uLevel * smoothstep(0.3, 0.8, uNight);
          gl_FragColor = vec4(vCol * 2.5, a); }`
      }),
      r = new Ee(n, o);
    r.frustumCulled = !1, this.group.add(r);
  }
  buildSparklers(e) {
    const t = e.filter(() => Math.random() < .06).slice(0, 220),
      s = 28,
      a = t.length * s;
    if (!a) return;
    const i = new Float32Array(a * 3),
      n = new Float32Array(a),
      o = new Float32Array(a);
    t.forEach((d, f) => {
      const u = Math.random() < .35,
        p = u ? d.y + .01 : d.y + .12;
      for (let m = 0; m < s; m++) {
        const g = f * s + m;
        i.set([d.x, p, d.z], g * 3), n[g] = Math.random(), o[g] = u ? 1 : 0;
      }
    });
    const r = new J();
    r.setAttribute("position", new H(i, 3)), r.setAttribute("aSeed", new H(n, 1)), r.setAttribute("aKind", new H(o, 1));
    const c = new ae({
        uniforms: {
          uTime: $.uTime,
          uNight: $.uNight,
          uLevel: this.uLevel,
          uScale: {
            value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
          }
        },
        transparent: !0,
        depthWrite: !1,
        blending: $e,
        vertexShader: `
        uniform float uTime; uniform float uScale; attribute float aSeed; attribute float aKind; varying float vA; varying float vK;
        float h(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          vec3 p = position; float cyc = 0.35 + aSeed * 0.25; float t = fract(uTime / cyc + aSeed * 7.0);
          float id = floor(uTime / cyc + aSeed * 7.0) + aSeed * 100.0;
          // on/off: each emitter is lit for part of a slow cycle
          float on = step(0.35, fract(uTime * 0.05 + h(floor(position.x * 13.0 + position.z * 7.0))));
          if (aKind < 0.5) { vec3 d = normalize(vec3(h(id) - 0.5, h(id + 1.0) - 0.3, h(id + 2.0) - 0.5)); p += d * t * 0.09 + vec3(0.0, -0.05 * t * t, 0.0); }
          else { float a = uTime * 18.0 + aSeed * 6.2831; p += vec3(cos(a), 0.0, sin(a)) * (0.02 + t * 0.07) + vec3(0.0, 0.02 * t, 0.0); }
          vA = (1.0 - t) * on; vK = aKind;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uScale * 0.16 / -mv.z, 1.0, 6.0);
        }`,
        fragmentShader: `
        uniform float uNight; uniform float uLevel; varying float vA; varying float vK;
        void main(){ float d = length(gl_PointCoord - 0.5); vec3 c = mix(vec3(1.0, 0.92, 0.7), vec3(1.0, 0.6, 0.2), vK);
          gl_FragColor = vec4(c * 3.0, smoothstep(0.5, 0.0, d) * vA * uLevel * smoothstep(0.4, 0.85, uNight)); }`
      }),
      h = new Ee(r, c);
    h.frustumCulled = !1, this.group.add(h), this.sparklerCount = t.length;
  }
  addCrowds(e) {
    const t = this.pedestrians;
    if (t.squares) {
      this.removeCrowds(), this.extra = [...(this.marketSquares || [])];
      for (const s of e.filter(() => Math.random() < .01).slice(0, 14)) this.extra.push({
        c: new Vector3(s.x, s.y, s.z),
        r: .22
      });
      t.squares.push(...this.extra);
      for (const s of t.people) s.linger && Math.random() < .55 && (s.sq = this.extra[Math.random() * this.extra.length | 0], s.goal.copy(s.sq.c));
    }
  }
  removeCrowds() {
    const e = this.pedestrians;
    if (!(!this.extra || !e.squares)) {
      e.squares = e.squares.filter(t => !this.extra.includes(t));
      for (const t of e.people) t.linger && this.extra.includes(t.sq) && (t.sq = e.squares[Math.random() * e.squares.length | 0], t.goal.copy(t.sq.c));
      this.extra = null;
    }
  }
  update(e, t, s, a) {
    if (this.dogs) {
      const i = new Matrix4(),
        n = new Quaternion(),
        o = new Vector3(0, 1, 0),
        r = new Vector3(),
        c = new Vector3(),
        h = new Vector3(1, 1, 1);
      this.dogData.forEach((d, f) => {
        d.pause > 0 ? d.pause -= e : (d.s += d.speed * d.dir * e, d.s < 0 || d.s > d.w.len ? (d.dir *= -1, d.pause = jt(1, 5), d.s = Math.max(0, Math.min(d.w.len, d.s))) : Math.random() < e * .05 && (d.pause = jt(2, 8)));
        const u = d.w;
        let p = 0,
          m = u.cum.length - 1;
        for (; m - p > 1;) {
          const v = p + m >> 1;
          u.cum[v] <= d.s ? p = v : m = v;
        }
        r.lerpVectors(u.pts[p], u.pts[m], Math.min(1, Math.max(0, (d.s - u.cum[p]) / Math.max(u.cum[m] - u.cum[p], 1e-6)))), c.subVectors(u.pts[m], u.pts[p]).setY(0).normalize().multiplyScalar(d.dir), r.x += -c.z * d.off, r.z += c.x * d.off;
        let b = Math.atan2(-c.z, c.x) - d.yaw;
        b = Math.atan2(Math.sin(b), Math.cos(b)), d.yaw += b * Math.min(1, e * 3), n.setFromAxisAngle(o, d.yaw), i.compose(r, n, h), this.dogs.setMatrixAt(f, i), this.dogGarlands.setMatrixAt(f, i);
      }), this.dogs.instanceMatrix.needsUpdate = !0, this.dogGarlands.instanceMatrix.needsUpdate = !0;
    }
    if (this.fwU && a > .5 && s > .5) {
      if (this.nextBurst -= e, this.nextBurst <= 0) {
        this.nextBurst = jt(.6, 2.2);
        const i = this.bursts.reduce((c, h) => h.start < c.start ? h : c),
          n = Math.random() * Math.PI * 2,
          o = 20 + Math.random() * this.radius * .7;
        i.c.set(this.center.x + Math.cos(n) * o, 0, this.center.z + Math.sin(n) * o), i.c.y = this.ground(i.c.x, i.c.z) + jt(8, 16), i.start = t, i.col.setHSL(Math.random(), .9, .6);
        const r = this.bursts.indexOf(i);
        this.fwU.uC.value[r].set(i.c.x, i.c.y, i.c.z, t), this.fwU.uCol.value[r].set(i.col.r, i.col.g, i.col.b), this.audio?.firework?.(Math.min(2.5, i.c.distanceTo(this.center) / 60));
      }
      this.nextPop -= e, this.nextPop <= 0 && (this.nextPop = jt(.3, 1.6), this.audio?.cracker?.());
    }
  }
  dispose() {
    this.removeCrowds(), this.dogs = null;
  }
}
const ta = (l, e) => l + Math.random() * (e - l),
  Ln = [["#fff2d6", "#ffe8b8"], ["#ffcf5a", "#ffb02e"], ["#ff3b3b", "#3bff6f", "#3b8bff", "#ffd23b", "#ff4fd8"], ["#fff2d6", "#ff9a2e"]],
  qh = `
  uniform float uTime; uniform float uScale; uniform float uSize;
  attribute vec3 aColor; attribute float aPhase; attribute float aMode;
  varying vec3 vColor; varying float vB;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.65 + 0.35 * sin(uTime * 2.6 + aPhase * 6.2831);
    float chase = step(0.45, fract(aPhase * 7.0 - uTime * 0.7));
    float flick = 0.75 + 0.25 * sin(uTime * 13.0 + aPhase * 40.0) * sin(uTime * 7.3 + aPhase * 17.0);
    vB = aMode < 0.5 ? tw : (aMode < 1.5 ? mix(0.35, 1.0, chase) : flick);
    vColor = aColor;
    gl_PointSize = clamp(uScale * uSize / -mv.z, 1.0, 28.0);
  }`,
  Wh = `
  uniform float uNight; uniform float uLevel;
  varying vec3 vColor; varying float vB;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.22, 0.0, d), halo = smoothstep(0.5, 0.0, d) * 0.35;
    float vis = uLevel * (0.12 + 0.88 * uNight);
    gl_FragColor = vec4(vColor * (core * 2.6 + halo) * vB, (core + halo) * vis);
  }`;
class Vh {
  constructor({
    scene: e,
    terrain: t,
    pedestrians: s,
    cityLod: a,
    landmarks: i,
    discovery: n,
    audio: o
  }) {
    Object.assign(this, {
      scene: e,
      terrain: t,
      pedestrians: s,
      cityLod: a,
      landmarks: i,
      discovery: n,
      audio: o
    }), this.group = new oe(), this.group.name = "festival:tihar", this.group.visible = !1, e.add(this.group), this.level = 0, this.target = 0, this.center = new Vector3(1e9, 0, 0), this.radius = 150, this.maxBuildings = 2200, this.uLevel = {
      value: 0
    }, this.mats = [], this.life = new Hh({
      group: this.group,
      terrain: t,
      pedestrians: s,
      audio: o,
      uLevel: this.uLevel
    });
  }
  setQuality(e) {
    const t = /Mobile/.test(e.label);
    this.radius = t ? 90 : 150, this.maxBuildings = t ? 700 : 2200, this.center.set(1e9, 0, 0);
  }
  enable() {
    this.target = 1, this.group.visible = !0;
  }
  disable() {
    this.target = 0;
  }
  ground(e, t) {
    return Math.max(this.terrain.heightAt(e, t), 0);
  }
  // A generic city house inside a loaded site (temple squares, old towns) is hidden by the city LOD and
  // replaced by the site's own buildings, so it must not get a string of Tihar lights either: those
  // lights would hang in the air over a square or across a temple's plinth.
  cleared(x, z) {
    const h = this.cityLod?.hide?.value, n = this.cityLod?.hideCount?.value || 0;
    for (let i = 0; i < n; i++) { const r = h[i]; if (x >= r.x && z >= r.y && x <= r.z && z <= r.w) return !0; }
    return !1;
  }
  sitesChanged() { this.center.set(1e9, 0, 0); }
  pointsMaterial(e) {
    const t = new ae({
      uniforms: {
        uTime: $.uTime,
        uNight: $.uNight,
        uLevel: this.uLevel,
        uScale: {
          value: innerHeight * .5 * Math.min(devicePixelRatio || 1, 2)
        },
        uSize: {
          value: e
        }
      },
      vertexShader: qh,
      fragmentShader: Wh,
      transparent: !0,
      depthWrite: !1,
      blending: $e
    });
    return this.mats.push(t), t;
  }
  clear() {
    this.life.removeCrowds();
    for (const e of [...this.group.children]) this.group.remove(e), e.geometry?.dispose(), e.material?.dispose();
    this.mats = [];
  }
  build(e) {
    this.center.copy(e), this.clear(), this.buildHouseLights(e), this.buildStreetDiyasAndRangoli(e), this.buildTempleDiyas(), this.life.build(e, this.radius, this.sites);
  }
  buildHouseLights(e) {
    const t = this.cityLod;
    if (!t?.data) return;
    const {
        stride: s,
        scale: a
      } = t.meta,
      i = t.data,
      n = i.length / s,
      o = this.radius * this.radius,
      r = [];
    for (let v = 0; v < n; v++) {
      const x = i[v * s] / a.pos,
        w = i[v * s + 1] / a.pos,
        S = (x - e.x) ** 2 + (w - e.z) ** 2;
      S < o && !this.cleared(x, w) && r.push([S, v]);
    }
    r.sort((v, x) => v[0] - x[0]);
    const c = [],
      h = [],
      d = [],
      f = [],
      u = new Color(),
      p = [],
      m = [],
      g = [],
      b = [];
    for (const [, v] of r.slice(0, this.maxBuildings)) {
      if (Math.random() < .25) continue;
      const x = v * s,
        w = i[x] / a.pos,
        S = i[x + 1] / a.pos,
        A = i[x + 2] / a.size,
        C = i[x + 3] / a.size,
        D = i[x + 4] / a.angle,
        R = i[x + 5] / a.size,
        F = this.ground(w, S) - .03,
        N = F + R + .03,
        W = Math.cos(D),
        K = Math.sin(D),
        Q = (V, k) => [w + V * W + k * K, S - V * K + k * W],
        xe = [Q(-A / 2 - .02, -C / 2 - .02), Q(A / 2 + .02, -C / 2 - .02), Q(A / 2 + .02, C / 2 + .02), Q(-A / 2 - .02, C / 2 + .02)],
        ze = Ln[Math.random() * Ln.length | 0],
        Ve = ze.length > 2 ? 1 : 0,
        Oe = .16;
      for (let V = 0; V < 4; V++) {
        const [k, P] = xe[V],
          [_, L] = xe[(V + 1) % 4],
          te = Math.hypot(_ - k, L - P),
          ye = Math.max(2, Math.round(te / Oe));
        for (let Me = 0; Me < ye; Me++) {
          const Ce = Me / ye,
            Pe = Math.sin(Ce * Math.PI) * .03;
          c.push(k + (_ - k) * Ce, N - Pe, P + (L - P) * Ce), u.set(ze[(Me + V) % ze.length]), h.push(u.r, u.g, u.b), d.push(c.length / 3 * .013 % 1), f.push(Ve);
        }
      }
      if (Math.random() < .45) for (const V of [0, 2]) {
        const [k, P] = xe[V];
        for (let _ = N - .14; _ > F + .25; _ -= .14) c.push(k, _, P), u.set(ze[Math.random() * ze.length | 0]), h.push(u.r, u.g, u.b), d.push(Math.random()), f.push(0);
      }
      {
        const [V, k] = xe[0],
          [P, _] = xe[1];
        for (let L = 0; L <= 8; L++) {
          const te = L / 8,
            ye = Math.sin(te * Math.PI) * .06;
          p.push(V + (P - V) * te, F + .42 - ye, k + (_ - k) * te), u.set(L % 2 ? "#ff8c1a" : "#ffc21a"), m.push(u.r, u.g, u.b), g.push(Math.random()), b.push(0);
        }
      }
    }
    this.addPoints(c, h, d, f, .55), this.addPoints(p, m, g, b, .7), this.houseLightCount = c.length / 3;
  }
  buildStreetDiyasAndRangoli(e) {
    const t = this.pedestrians.walks.filter(c => c.pts.some(h => Math.hypot(h.x - e.x, h.z - e.z) < this.radius)),
      s = [],
      a = [],
      i = [],
      n = [],
      o = new Color(),
      r = [];
    this.sites = [];
    for (const c of t) for (let h = 0; h < c.pts.length - 1; h++) {
      const d = c.pts[h],
        f = c.pts[h + 1],
        u = d.distanceTo(f),
        p = f.clone().sub(d).normalize(),
        m = new Vector3(-p.z, 0, p.x);
      for (let g = Math.random() * .3; g < u; g += .32) {
        const b = d.clone().addScaledVector(p, g);
        if (!(Math.hypot(b.x - e.x, b.z - e.z) > this.radius)) for (const v of [-1, 1]) {
          if (Math.random() < .35) continue;
          const x = b.clone().addScaledVector(m, v * ta(.42, .5));
          s.push(x.x, this.ground(x.x, x.z) + .03, x.z), Math.random() < .5 && this.sites.push({
            x: x.x,
            y: this.ground(x.x, x.z) + .03,
            z: x.z,
            dir: m.clone().multiplyScalar(v)
          }), o.setHSL(ta(.07, .11), 1, ta(.55, .65)), a.push(o.r, o.g, o.b), i.push(Math.random()), n.push(2), Math.random() < .05 && r.push({
            p: b.clone().addScaledVector(m, v * .3),
            r: ta(.1, .17)
          });
        }
      }
    }
    this.addPoints(s, a, i, n, .32), this.diyaCount = s.length / 3, r.length && this.addRangoli(r);
  }
  buildTempleDiyas() {
    const e = [],
      t = [],
      s = [],
      a = [],
      i = new Color(),
      n = [...(this.landmarks?.list || []).map(o => [o.position, 6]), ...(this.discovery?.points || []).map(o => [o.position, 2.2])];
    for (const [o, r] of n) if (!(!o || Math.hypot(o.x - this.center.x, o.z - this.center.z) > this.radius * 2)) for (const c of [r, r * .8]) {
      const h = Math.round(c * 16);
      for (let d = 0; d < h; d++) {
        const f = d / h * Math.PI * 2,
          u = o.x + Math.cos(f) * c,
          p = o.z + Math.sin(f) * c;
        e.push(u, this.ground(u, p) + .05, p), i.setHSL(ta(.08, .11), 1, .6), t.push(i.r, i.g, i.b), s.push(Math.random()), a.push(2);
      }
    }
    this.addPoints(e, t, s, a, .36);
  }
  addPoints(e, t, s, a, i) {
    if (!e.length) return;
    const n = new J();
    n.setAttribute("position", new G(e, 3)), n.setAttribute("aColor", new G(t, 3)), n.setAttribute("aPhase", new G(s, 1)), n.setAttribute("aMode", new G(a, 1));
    const o = new Ee(n, this.pointsMaterial(i));
    o.frustumCulled = !1, this.group.add(o);
  }
  addRangoli(e) {
    const t = new xs(1, 32).rotateX(-Math.PI / 2),
      s = new ae({
        uniforms: {
          uLevel: this.uLevel,
          uNight: $.uNight
        },
        vertexShader: `
        attribute float aSeed; varying vec2 vUv; varying float vSeed;
        void main(){ vUv = position.xz; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
        uniform float uLevel; uniform float uNight; varying vec2 vUv; varying float vSeed;
        vec3 pal(float t){ return 0.55 + 0.45 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
        void main(){
          float r = length(vUv), a = atan(vUv.y, vUv.x);
          float petals = 6.0 + floor(vSeed * 4.0) * 2.0;
          float ring = floor(r * 4.0);
          float petal = abs(cos(a * petals * 0.5 + ring * 0.5));
          float band = fract(r * 4.0);
          vec3 c = pal(vSeed + ring * 0.21 + step(0.5, petal) * 0.37);
          c = mix(c, vec3(1.0), step(0.86, band) * 0.8);                 // white chalk outlines
          float alpha = smoothstep(1.0, 0.94, r) * uLevel;
          gl_FragColor = vec4(c * (0.75 + 0.6 * uNight), alpha);
        }`,
        transparent: !0,
        depthWrite: !1,
        polygonOffset: !0,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }),
      a = new ne(t, s, e.length),
      i = new Float32Array(e.length),
      n = new Matrix4();
    e.forEach((o, r) => {
      o.p.y = this.ground(o.p.x, o.p.z) + .035, n.makeScale(o.r, 1, o.r).setPosition(o.p), a.setMatrixAt(r, n), i[r] = Math.random();
    }), t.setAttribute("aSeed", new Ke(i, 1)), a.frustumCulled = !1, this.group.add(a), this.rangoliCount = e.length;
  }
  update(e, t, s) {
    if (this.level += (this.target - this.level) * Math.min(1, e * .8), this.uLevel.value = this.level, this.level < .01 && this.target === 0) {
      this.group.visible && (this.group.visible = !1, this.clear(), this.center.set(1e9, 0, 0));
      return;
    }
    this.pedestrians.walks.length && (s.distanceTo(this.center) > this.radius * .6 && this.build(s), this.life.update(e, t, this.level, $.uNight.value));
  }
  resize() {
    for (const e of this.mats) e.uniforms.uScale.value = innerHeight * .5 * Math.min(devicePixelRatio || 1, 2);
  }
}
const _e = l => document.querySelector(l),
  Y = l => String(l ?? "").replace(/[&<>"]/g, e => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;"
  })[e]),
  ka = l => {
    try {
      return new URL(l).hostname.replace(/^www\./, "");
    } catch {
      return l;
    }
  };
class Kh {
  constructor(e) {
    this.app = e, this.panel = _e("#panel"), this.card = _e("#card"), at("data/festivals.json").then(r => {
      this.fest = r, z.get("panel") === "experiences" && this.render("experiences");
    }).catch(() => {}), at("data/visit.json").then(r => {
      this.visit = r, this.sel?.type === "landmark" && !this.card.hidden && this.showCard(this.sel);
    }).catch(() => {}), document.querySelectorAll("[data-panel]").forEach(r => r.addEventListener("click", () => this.togglePanel(r.dataset.panel))), document.querySelectorAll('[data-action="overview"]').forEach(r => r.addEventListener("click", () => {
      this.closeAll(), e.overview();
    })), _e("#sound").addEventListener("click", () => e.audio.setEnabled(!z.get("sound"))), z.on("sound", r => {
      const c = _e("#sound");
      c.setAttribute("aria-pressed", r), c.querySelector(".lbl").textContent = r ? "Sound on" : "Sound off";
    });
    const t = _e("#time-slider");
    t.addEventListener("input", () => {
      const r = t.value / 1e3;
      z.set("time", r), z.set("timeTarget", r);
    });
    _e("#timebar").addEventListener("wheel", r => {
      r.preventDefault(), r.stopPropagation();
    }, {
      passive: !1
    });
    const a = _e("#tb-clock"),
      i = _e("#tb-phase"),
      n = _e("#tb-icon"),
      o = [[.21, "Night"], [.3, "Sunrise"], [.46, "Morning"], [.7, "Afternoon"], [.79, "Sunset"], [1.01, "Night"]];
    document.querySelectorAll("[data-time]").forEach(r => r.addEventListener("click", () => {
      const c = parseFloat(r.dataset.time);
      z.set("timeTarget", c), e.experiences.activate(c > .8 || c < .22 ? "night" : "day"), z.set("timeTarget", c);
    })), z.on("time", r => {
      document.activeElement !== t && (t.value = Math.round(r * 1e3));
      const c = Math.round(r * 24 * 60) % 1440,
        h = Math.floor(c / 60),
        d = c % 60;
      a.textContent = `${(h + 11) % 12 + 1}:${String(d).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`, i.textContent = o.find(([u]) => r < u)[1], n.classList.toggle("moon", r < .24 || r > .79);
      const f = [...document.querySelectorAll("[data-time]")].reduce((u, p) => Math.abs(p.dataset.time - r) < Math.abs(u.dataset.time - r) ? p : u);
      document.querySelectorAll("[data-time]").forEach(u => u.classList.toggle("active", u === f));
    }), z.on("selected", r => this.showCard(r)), z.on("toast", r => this.toast(r)), z.on("discovery:found", (r, c, h) => {
      this.toast(`Discovered <b>${Y(r.name)}</b> · ${c} / ${h}`), this.updateBadge(c), z.get("panel") === "discover" && this.render("discover");
    }), z.on("discovery:progress", r => this.updateBadge(r)), z.on("experiences", () => {
      z.get("panel") === "experiences" && this.render("experiences");
    }), z.on("quality", () => {
      z.get("panel") === "explore" && this.render("explore");
    }), z.on("zone:current", r => {
      _e("#zone-name").textContent = r ? r.name : "";
    }), z.on("tour:start", r => {
      _e("#tourbar").hidden = !1, _e("#tour-name").textContent = r.name, this.closePanel();
    }), z.on("tour:stop", (r, c) => {
      _e("#tour-step").textContent = `Stop ${c + 1} of ${r.stops.length}`;
    }), z.on("tour:pause", r => {
      _e("#tour-pause").textContent = r ? "Resume" : "Pause";
    }), z.on("tour:end", () => {
      _e("#tourbar").hidden = !0, _e("#tour-pause").textContent = "Pause";
    }), _e("#tour-pause").addEventListener("click", () => e.tours.togglePause()), _e("#tour-exit").addEventListener("click", () => e.tours.stop()), addEventListener("keydown", r => {
      if(r.target.closest?.("input,textarea,select,[contenteditable],dialog"))return;
      r.key === "Escape" && this.closeAll(), (r.key === "o" || r.key === "O") && e.overview();
    });
  }
  updateBadge(e) {
    _e("#disc-badge").textContent = e;
  }
  showHUD() {
    _e("#topbar").hidden = !1, _e("#bottombar").hidden = !1;
  }
  toast(e, t = 3600) {
    const s = _e("#toast");
    s.innerHTML = e, s.hidden = !1, clearTimeout(this._tt), this._tt = setTimeout(() => {
      s.hidden = !0;
    }, t);
  }
  closeAll() {
    this.closePanel(), this.closeCard();
  }
  closePanel() {
    this.panel.hidden = !0, z.set("panel", null), document.querySelectorAll("[data-panel]").forEach(e => e.classList.remove("active"));
  }
  closeCard() {
    this.card.hidden = !0, z.get("selected") && z.set("selected", null);
  }
  togglePanel(e) {
    if (z.get("panel") === e) return this.closePanel();
    this.closeCard(), z.set("panel", e), document.querySelectorAll("[data-panel]").forEach(t => t.classList.toggle("active", t.dataset.panel === e)), this.render(e);
  }
  render(e) {
    const t = this.app,
      s = this.panel;
    let a = '<button class="close" aria-label="Close">×</button>';
    if (e === "explore") {
      const i = z.get("quality");
      a += `<p class="eyebrow">Free exploration</p><h2>Explore</h2>
        <p class="lede">Drag to look around, scroll or pinch to zoom, and fly anywhere in the valley. Click a landmark or a golden glimmer to learn its story.</p>
        <h3>Controls</h3>
        <div class="help-grid">
          <span>Orbit</span><span>Left-drag · one finger</span>
          <span>Pan</span><span>Right-drag · two fingers</span>
          <span>Zoom</span><span>Scroll · pinch</span>
          <span>Fly</span><span><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> move · <span class="kbd">Q</span><span class="kbd">E</span> down/up · <span class="kbd">Shift</span> faster</span>
          <span>Overview</span><span><span class="kbd">O</span> · close panels <span class="kbd">Esc</span></span>
        </div>
        <h3>Quality</h3>
        <div class="quality">${Object.entries(t.quality.profiles).map(([n, o]) => `<button data-q="${n}" class="${n === i ? "active" : ""}">${o.label}</button>`).join("")}</div>
        <p class="small">Chosen automatically for this device${t.quality.gpu ? ` (${Y(t.quality.gpu)})` : ""}. It steps down by itself if motion becomes choppy.</p>
        <h3>Detailed areas</h3>
        ${t.streamer.zones.map(n => `<button class="item ${n.url ? "" : "disabled"}" data-zone="${n.id}"><span class="ic">${n.url ? "◉" : "○"}</span><span><div class="t">${Y(n.name)}</div><div class="s">${Y(n.subtitle)}</div></span><span class="tag ${n.url ? "live" : ""}">${n.url ? n.state === "loaded" ? "Loaded" : "Ready" : "Soon"}</span></button>`).join("")}`;
    } else if (e === "experiences") {
      const i = t.experiences.active,
        n = o => `<button class="item ${t.experiences.isAvailable(o) ? "" : "disabled"} ${i[o.layer] === o.id ? "active" : ""}" data-exp="${o.id}">
          <span class="ic">${o.icon}</span><span><div class="t">${Y(o.label)}</div><div class="s">${Y(o.description)}</div></span>
          <span class="tag ${o.status === "live" ? "live" : ""}">${i[o.layer] === o.id ? "On" : o.status === "live" ? "Live" : o.status === "preview" ? "Preview" : "Soon"}</span></button>`;
      a += `<p class="eyebrow">Transform the valley</p><h2>Experiences</h2>
        <p class="lede">Change the light, the weather and the season without leaving the city. Layers combine, so Night can join a festival or the monsoon.</p>
        ${this.calendarHTML()}
        <h3>Light</h3>${t.experiences.list("time").map(n).join("")}
        <h3>Weather</h3>${t.experiences.list("weather").map(n).join("")}
        <h3>Festivals</h3>${t.experiences.list("festival").map(n).join("")}
        <p class="small">Festivals and the monsoon are being researched and built zone by zone so that every detail is specifically Nepali.</p>`;
    } else if (e === "tours") a += `<p class="eyebrow">Sit back</p><h2>Tours</h2><p class="lede">Cinematic journeys across the valley. Pause any time, or move the camera to take over.</p>
        ${t.tours.list.map(i => `<button class="item" data-tour="${i.id}"><span class="ic">▶</span><span><div class="t">${Y(i.name)}</div><div class="s">${Y(i.description)}</div></span><span class="tag ${i.status === "live" ? "live" : ""}">${i.status === "live" ? `${i.stops.length} stops` : "Preview"}</span></button>`).join("")}
        <p class="small">Preview tours fly over areas whose detailed 3D models are still being prepared.</p>`;else if (e === "landmarks") a += `<p class="eyebrow">Fifteen places</p><h2>Landmarks</h2><p class="lede">Fly to the temples, stupas and royal squares of the valley.</p>
        ${t.landmarks.list.map(i => `<button class="item" data-lm="${i.id}"><span class="ic">◈</span><span><div class="t">${Y(i.name)}</div><div class="s">${Y(i.subtitle)}</div></span><span class="tag ${t.landmarks.isDetailed(i) ? "live" : ""}">${t.landmarks.isApprox(i) ? "Model" : t.landmarks.isDetailed(i) ? "Detailed" : "Overview"}</span></button>`).join("")}`;else if (e === "discover") {
      const i = t.discovery,
        n = i.count;
      a += `<p class="eyebrow">Kathmandu Discovery</p><h2>${n} / ${i.total}</h2>
        <div class="meter"><span style="width:${(n / i.total * 100).toFixed(1)}%"></span></div>
        <p class="lede">Golden glimmers are hidden across the city. Get close to one to unlock its story. Progress is saved on this device.</p>
        ${i.points.map(o => {
        const r = i.found.has(o.id);
        return `<button class="item ${r ? "" : "disabled"}" data-disc="${o.id}"><span class="ic">${r ? "✦" : "·"}</span><span><div class="t">${r ? Y(o.name) : "Undiscovered"}</div><div class="s">${r ? Y(o.text.slice(0, 80)) + "…" : "Somewhere in the old city"}</div></span><span class="tag">${r ? "Found" : ""}</span></button>`;
      }).join("")}
        <p class="small">${i.total - i.points.length} more discoveries arrive as new areas of the valley open. <button class="link" data-reset>Reset progress</button></p>`;
    } else e === "about" && (a += `<p class="eyebrow">About</p><h2>The Living Valley</h2>
        <p class="lede">An interactive portrait of the Kathmandu Valley, built in Blender from real map data — OpenStreetMap building footprints and streets, with map-derived landmark positions and reference-informed modeled detail — and brought to the browser with Three.js.</p>
        <h3>What you can see now</h3><p class="small">The whole valley floor with its real streets and houses, thirteen detailed areas from Kathmandu Durbar Square to Bhaktapur, Kirtipur and Dakshinkali, and the Himalaya on the northern horizon. More detail arrives as each place is studied.</p>
        <h3>Facts &amp; sources</h3><p class="small">Every landmark and discovery card lists its sources. Content is kept in editable data files and is being reviewed; if you spot a mistake, please tell us.</p>
        <h3>Credits</h3><p class="small">Map data © OpenStreetMap contributors (ODbL). 3D world and code: The Kathmandu project.<br>Kaal Bhairav: photogrammetry scan “kal bhairav kathmandu” by Raj Bikram Maharjan, CC BY 4.0 (via Sketchfab / Zenodo 10.5281/zenodo.10243127), placed and backed in the scene. Seto Bhairav mask: relief from the photograph “Sweta Bhairav at Basantapur Durbar Area (NP-KHP-39)” by Nirmal Dulal, CC BY-SA 3.0 (Wikimedia Commons). Surface textures and the tree: Poly Haven (CC0). People: MakeHuman / MPFB bodies and community assets; individual garment, hair and texture attribution remains under review.</p>`);
    s.innerHTML = a, s.hidden = !1, s.scrollTop = 0, s.querySelector(".close").onclick = () => this.closePanel(), s.querySelectorAll("[data-q]").forEach(i => i.onclick = () => t.quality.choose(i.dataset.q)), s.querySelectorAll("[data-exp]").forEach(i => i.onclick = () => t.experiences.activate(i.dataset.exp)), s.querySelectorAll("[data-flm]").forEach(i => i.onclick = () => {
      const n = i.dataset.fexp;
      n && t.experiences.active[t.experiences.get(n)?.layer] !== n && t.experiences.activate(n), this.closePanel(), t.landmarks.select(i.dataset.flm);
    }), s.querySelector("[data-calall]")?.addEventListener("click", () => {
      this.calAll = !this.calAll, this.render("experiences");
    }), s.querySelectorAll("[data-tour]").forEach(i => i.onclick = () => t.tours.start(i.dataset.tour)), s.querySelectorAll("[data-lm]").forEach(i => i.onclick = () => {
      this.closePanel(), t.landmarks.select(i.dataset.lm);
    }), s.querySelectorAll("[data-disc]").forEach(i => i.onclick = () => {
      t.discovery.found.has(i.dataset.disc) && (this.closePanel(), t.discovery.open(i.dataset.disc, !0));
    }), s.querySelectorAll("[data-zone]").forEach(i => i.onclick = () => {
      const n = t.streamer.zones.find(o => o.id === i.dataset.zone);
      n?.url && (this.closePanel(), t.flyToZone(n));
    }), s.querySelector("[data-reset]")?.addEventListener("click", () => {
      t.discovery.reset(), this.render("discover");
    });
  }
  calendarHTML() {
    const e = this.fest?.festivals;
    if (!e) return "";
    const t = c => new Date(c + "T12:00:00"),
      s = new Date();
    s.setHours(12, 0, 0, 0);
    const a = (c, h = {
        day: "numeric",
        month: "short"
      }) => t(c).toLocaleDateString("en-GB", h),
      i = c => c.start === c.end ? a(c.start, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
      }) : `${a(c.start)} – ${a(c.end, {
        day: "numeric",
        month: "short",
        year: "numeric"
      })}`,
      n = e.filter(c => t(c.end) >= s).sort((c, h) => t(c.start) - t(h.start)),
      o = this.calAll ? n : n.slice(0, 6),
      r = c => {
        const h = t(c.start) <= s && t(c.end) >= s,
          d = Math.round((t(c.start) - s) / 864e5),
          f = h ? "On now" : d === 1 ? "Tomorrow" : d < 31 ? `In ${d} days` : "";
        return `<div class="fest ${h ? "on" : ""}">
        <div class="fdate"><span>${t(c.start).toLocaleDateString("en-GB", {
          day: "numeric"
        })}</span>${t(c.start).toLocaleDateString("en-GB", {
          month: "short"
        })}</div>
        <div class="fbody"><div class="t">${Y(c.name)} <span class="loc">${Y(c.local || "")}</span>${f ? `<span class="when">${f}</span>` : ""}</div>
          <div class="s">${i(c)}${c.approx ? " · date approximate" : ""} · ${Y(c.where)}</div>
          ${c.peak ? `<div class="s">Main day ${a(c.peak)}: ${Y(c.peakName)}</div>` : ""}
          <p>${Y(c.text)}</p>
          <div class="facts">${c.exp && this.app.experiences.get(c.exp) ? `<button data-fexp="${c.exp}" data-flm="${c.landmark}">Experience it in 3D</button>` : ""}${c.landmark ? `<button data-flm="${c.landmark}" class="ghost">Go to ${Y(this.app.landmarks.get(c.landmark)?.name || "the place")}</button>` : ""}</div>
        </div></div>`;
      };
    return `<h3>What's on in the valley</h3>${o.map(r).join("")}
      ${n.length > 6 ? `<button class="link" data-calall>${this.calAll ? "Show fewer" : `Show the whole year (${n.length})`}</button>` : ""}
      <p class="small">Festival days follow the Nepali lunar calendar; check the exact dates nearer the time. Sources: ${this.fest.sources.map(c => `<a href="${Y(c)}" target="_blank" rel="noopener">${Y(ka(c))}</a>`).join(" · ")}</p>`;
  }
  visitHTML(e) {
    const t = this.visit?.sites?.[e];
    return t ? `<details class="visit" open><summary>Plan your visit</summary>
      <table class="tickets">${t.tickets.map(([s, a]) => `<tr><td>${Y(s)}</td><td>${Y(a)}</td></tr>`).join("")}</table>
      <dl>
        <dt>Hours</dt><dd>${Y(t.hours)}</dd>
        <dt>Best time</dt><dd>${Y(t.best)}</dd>
        <dt>Allow</dt><dd>${Y(t.time)}</dd>
      </dl>
      ${t.tips?.length ? `<ul class="tips">${t.tips.map(s => `<li>${Y(s)}</li>`).join("")}</ul>` : ""}
      <p class="meta">Visitor information is provisional; confirm current prices and hours with the site before visiting. Sources: ${t.sources.map(s => `<a href="${Y(s)}" target="_blank" rel="noopener">${Y(ka(s))}</a>`).join(" · ")}</p>
    </details>` : "";
  }
  showCard(e) {
    if (this.sel = e, !e) {
      this.card.hidden = !0;
      return;
    }
    const t = this.app;
    let s = '<button class="close" aria-label="Close">×</button>';
    if (e.type === "landmark") {
      const a = t.landmarks.get(e.id);
      s += `${a.local_name ? `<p class="local">${Y(a.local_name)}</p>` : ""}<h2>${Y(a.name)}</h2><p class="sub">${Y(a.subtitle)}</p>
        ${t.walk?.spotFor(a.id) ? `<button class="card-walk" data-walk="${Y(t.walk.spotFor(a.id))}">🚶 Walk here</button>` : ""}
        ${t.landmarks.isDetailed(a) ? t.landmarks.isApprox(a) ? '<p class="note">A simplified first model of this site. A more detailed version is on the way.</p>' : "" : '<p class="note">The detailed 3D model of this area is still being prepared. You are seeing it on the valley terrain.</p>'}
        ${a.image ? `<img src="${Y(a.image)}" alt="" style="width:100%;border-radius:14px;margin-bottom:16px" />` : ""}
        <p class="summary">${Y(a.summary)}</p>
        <ul>${a.facts.map(i => `<li>${Y(i)}</li>`).join("")}</ul>
        ${this.visitHTML(a.id)}
        <p class="meta">Sources: ${a.sources.map(i => `<a href="${Y(i)}" target="_blank" rel="noopener">${Y(ka(i))}</a>`).join(" · ")}${a.verified ? "" : ' · <span title="Awaiting human review">pending review</span>'}</p>`;
    } else if (e.type === "discovery") {
      const a = t.discovery.points.find(i => i.id === e.id);
      s += `<p class="local">Discovery · ${t.discovery.count} / ${t.discovery.total}</p><h2>${Y(a.name)}</h2><p class="sub">Kathmandu old city</p>
        <p class="summary">${Y(a.text)}</p>
        <p class="meta">${a.sources.length ? "Sources: " + a.sources.map(i => `<a href="${Y(i)}" target="_blank" rel="noopener">${Y(ka(i))}</a>`).join(" · ") : ""}${a.verified ? "" : " · pending review"}</p>`;
    }
    this.closePanel(), this.card.innerHTML = s, this.card.hidden = !1, this.card.scrollTop = 0, this.card.querySelector(".close").onclick = () => this.closeCard();
    const walkHere = this.card.querySelector(".card-walk");
    walkHere && (walkHere.onclick = () => { this.closeCard(), t.walk?.enter(walkHere.dataset.walk); });
  }
}
const li = l => String(l ?? "").replace(/[&<>"']/g, e => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[e]);
class $h {
  constructor(e, t) {
    this.app = e, this.ui = t, this.buildSearch(), this.buildMap();
  }
  buildSearch() {
    const e = document.querySelector(".top-tools"),
      t = document.createElement("button");
    t.className = "icon-btn", t.id = "search-btn", t.title = "Search (/)", t.innerHTML = '<span class="i-search" aria-hidden="true"></span><span class="lbl">Search</span>', e.prepend(t);
    const s = document.createElement("div");
    s.className = "search", s.id="valley-search", s.hidden = !0, s.innerHTML = '<div class="search-in"><span class="i-search" aria-hidden="true"></span><input type="search" placeholder="Search temples, squares, festivals… (English or नेपाली)" aria-label="Search the valley" autocomplete="off" /><button class="close" aria-label="Close">×</button></div><div class="search-res" role="group" aria-label="Search results"></div><p class="sr-only" role="status" id="search-status"></p>', document.body.appendChild(s), this.box = s, this.input = s.querySelector("input"), this.res = s.querySelector(".search-res"), t.onclick = () => this.openSearch(), s.querySelector(".close").onclick = () => this.closeSearch(), this.input.oninput = () => this.find(this.input.value), this.input.onkeydown = a => {
      const i = [...this.res.querySelectorAll("button")],
        n = i.indexOf(document.activeElement);
      a.key === "ArrowDown" && (a.preventDefault(), i[Math.min(i.length - 1, n + 1)]?.focus()), a.key === "Enter" && i[0] && (a.preventDefault(), i[0].click()), a.key === "Escape" && this.closeSearch();
    }, this.res.onkeydown = a => {
      const i = [...this.res.querySelectorAll("button")],
        n = i.indexOf(document.activeElement);
      a.key === "ArrowDown" && (a.preventDefault(), i[Math.min(i.length - 1, n + 1)]?.focus()), a.key === "ArrowUp" && (a.preventDefault(), (n <= 0 ? this.input : i[n - 1]).focus()), a.key === "Escape" && this.closeSearch();
    }, addEventListener("keydown", a => {
      !allowsSceneShortcut(a) || (a.key === "/" && (a.preventDefault(), this.openSearch()), (a.key === "m" || a.key === "M") && this.toggleMap());
    });
  }
  index() {
    const e = this.app,
      t = [];
    for (const s of e.landmarks.list) t.push({
      kind: "Landmark",
      t: s.name,
      local: s.local_name,
      s: s.subtitle,
      go: () => e.landmarks.select(s.id)
    });
    for(const p of e.cityLife?.places||[])t.push({kind:p.category==='area'?'Neighbourhood':p.category==='food'?'Food':p.category==='shop'?'Shop':p.category==='bridge'?'Footbridge':'Cinema / theatre',t:p.name,local:p.local,s:[p.kind,...(p.aliases||[])].filter(Boolean).join(' · '),go:()=>e.cityLife.visit(p)});
    for (const s of e.streamer.zones) s.url && t.push({
      kind: "Area",
      t: s.name,
      s: s.subtitle,
      go: () => e.flyToZone(s)
    });
    for (const s of this.ui.fest?.festivals || []) {
      const a = new Date(s.start + "T12:00:00");
      a < new Date(Date.now() - 864e5 * 20) || t.push({
        kind: "Festival",
        t: s.name,
        local: s.local,
        s: `${a.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric"
        })} · ${s.where}`,
        go: () => {
          s.exp && e.experiences.get(s.exp) && e.experiences.active.festival !== s.exp && e.experiences.activate(s.exp), s.landmark && e.landmarks.select(s.landmark);
        }
      });
    }
    for (const s of e.discovery.points) e.discovery.found.has(s.id) && t.push({
      kind: "Discovery",
      t: s.name,
      s: s.text.slice(0, 70) + "…",
      go: () => {
        e.rig.flyTo(s.position.clone(), {
          distance: 14,
          elevation: 30
        }), z.set("selected", {
          type: "discovery",
          id: s.id
        });
      }
    });
    return t;
  }
  openSearch() {
    this.items = this.index(), this.box.hidden = !1, this.input.value = "", this.find(""), this.input.focus();
  }
  closeSearch() {
    this.box.hidden = !0;document.querySelector("#search-btn")?.focus();
  }
  find(e) {
    e = e.trim().toLowerCase();
    const t = a => String(a || "").toLowerCase();
    let s = this.items;
    e && (s = this.items.map(a => {
      const i = t(a.t),
        n = t(a.local),
        o = t(a.s),
        r = i.startsWith(e) ? 0 : i.includes(e) ? 1 : n.includes(e) ? 1.5 : o.includes(e) ? 2 : i.split(/\s+/).some(c => c.startsWith(e.slice(0, 3))) && e.length >= 3 ? 3 : 9;
      return {
        it: a,
        score: r
      };
    }).filter(a => a.score < 9).sort((a, i) => a.score - i.score).map(a => a.it)), this.res.innerHTML = s.slice(0, 12).map((a, i) => `<button data-i="${i}"><span class="k">${a.kind}</span><span><span class="t">${li(a.t)}</span>${a.local ? ` <span class="loc">${li(a.local)}</span>` : ""}<span class="s">${li(a.s || "")}</span></span></button>`).join("") || '<p class="none">Nothing found. Try a temple, a square or a festival.</p>', this.res.querySelectorAll("button").forEach(a => a.onclick = () => {
      const i = s[+a.dataset.i];
      this.closeSearch(), this.ui.closeAll(), i.go();
    });
    this.box.querySelector("#search-status").textContent=s.length?`${Math.min(s.length,12)} result${s.length===1?"":"s"}${s.length>12?" shown; refine your search for more":""}. Use Down arrow to browse.`:"No results. Try another place name.";
  }
  async buildMap() {
    const e = document.createElement("div");
    e.className = "minimap glass", e.innerHTML = '<canvas width="360" height="330" aria-label="Map of the valley: tap to fly there"></canvas><button class="mm-x" aria-label="Hide map" title="Hide map (M)">×</button>', document.body.appendChild(e);
    const t = document.createElement("button");
    t.className = "pill glass mm-show", t.textContent = "Map", t.title = "Show map (M)", document.querySelector(".right-tools")?.prepend(t), this.wrap = e, this.showBtn = t, this.cv = e.querySelector("canvas"), this.ctx = this.cv.getContext("2d");
    let s = !matchMedia("(max-width: 760px)").matches;
    try {
      const a = localStorage.getItem("ek.minimap");
      a !== null && (s = a === "1");
    } catch {}
    this.setMap(s), e.querySelector(".mm-x").onclick = () => this.setMap(!1), t.onclick = () => this.setMap(!0), z.on("phase", () => this.setMap(this.mapOn));
    try {
      const { ext: a, img: i } = await loadUrbanAssets();
      this.ext = a, this.base = this.drawBase(i);
    } catch (a) {
      console.warn("minimap", a);
      return;
    }
    this.cv.onclick = a => {
      const i = this.cv.getBoundingClientRect(),
        n = this.unproj((a.clientX - i.left) / i.width * this.cv.width, (a.clientY - i.top) / i.height * this.cv.height),
        o = new Vector3(n.x, 0, n.z);
      o.y = this.app.terrain.heightAt(o.x, o.z), this.app.rig.flyTo(o, {
        distance: Math.max(60, Math.min(400, this.app.rig.altitude() * 1.4)),
        elevation: 38
      });
    }, z.on("frame", () => {
      this.tick = (this.tick || 0) + 1, this.mapOn && this.tick % 4 === 0 && this.draw();
    });
  }
  setMap(e) {
    this.mapOn = e;
    const t = z.get("phase") === "explore";
    this.wrap.hidden = !e || !t, this.showBtn.hidden = e || !t;
    try {
      localStorage.setItem("ek.minimap", e ? "1" : "0");
    } catch {}
  }
  toggleMap() {
    this.setMap(!this.mapOn);
  }
  proj(e, t) {
    const {
        x0: s,
        z0: a,
        x1: i,
        z1: n
      } = this.ext,
      o = this.cv.width,
      r = this.cv.height;
    return [(e - s) / (i - s) * o, (t - a) / (n - a) * r];
  }
  unproj(e, t) {
    const {
        x0: s,
        z0: a,
        x1: i,
        z1: n
      } = this.ext,
      o = this.cv.width,
      r = this.cv.height;
    return {
      x: s + e / o * (i - s),
      z: a + t / r * (n - a)
    };
  }
  drawBase(e) {
    const t = this.cv.width,
      s = this.cv.height,
      a = document.createElement("canvas");
    a.width = t, a.height = s;
    const i = a.getContext("2d");
    i.fillStyle = "#1d2a1f", i.fillRect(0, 0, t, s);
    const n = document.createElement("canvas");
    n.width = t, n.height = s;
    const o = n.getContext("2d");
    o.drawImage(e, 0, 0, t, s);
    const r = o.getImageData(0, 0, t, s),
      c = r.data;
    for (let h = 0; h < c.length; h += 4) {
      const d = c[h] / 255;
      c[h] = 60 + 150 * d, c[h + 1] = 52 + 110 * d, c[h + 2] = 44 + 80 * d, c[h + 3] = 255 * Math.min(1, d * 1.6);
    }
    o.putImageData(r, 0, 0), i.drawImage(n, 0, 0), i.strokeStyle = "rgba(231,166,74,0.35)", i.lineWidth = 1;
    for (const h of this.app.streamer.zones) if (h.url) {
      const [d, f] = this.proj(h.rect.minX, h.rect.minZ),
        [u, p] = this.proj(h.rect.maxX, h.rect.maxZ);
      i.strokeRect(d, f, u - d, p - f);
    }
    return a;
  }
  draw() {
    if (!this.base) return;
    const e = this.ctx,
      t = this.app;
    e.drawImage(this.base, 0, 0), e.font = "600 10px Manrope, system-ui, sans-serif";
    for (const c of t.landmarks.list) {
      const d = (t.landmarks.positionOf ? t.landmarks.positionOf(c) : null) || this.geo(c.lat, c.lon),
        [f, u] = this.proj(d.x, d.z);
      e.fillStyle = "#e7a64a", e.beginPath(), e.arc(f, u, 3.2, 0, Math.PI * 2), e.fill();
    }
    const s = t.camera.position,
      a = t.rig.controls.target,
      [i, n] = this.proj(a.x, a.z),
      o = Math.atan2(a.z - s.z, a.x - s.x),
      r = .55;
    e.fillStyle = "rgba(255,255,255,0.18)", e.beginPath(), e.moveTo(i, n), e.arc(i, n, 34, o - r, o + r), e.closePath(), e.fill(), e.fillStyle = "#fff", e.strokeStyle = "#111", e.lineWidth = 2, e.beginPath(), e.arc(i, n, 4.5, 0, Math.PI * 2), e.fill(), e.stroke(), e.fillStyle = "rgba(255,255,255,0.7)", e.fillText("N", this.cv.width - 16, 16);
  }
  geo(e, t) {
    const s = (t - 85.30617) * 98560 / 12,
      a = (e - 27.70426) * 110900 / 12 + 1.9;
    return {
      x: s,
      z: -a
    };
  }
}
var zi = (l, e, t) => {
    if (!e.has(l)) throw TypeError("Cannot " + t);
  },
  M = (l, e, t) => (zi(l, e, "read from private field"), t ? t.call(l) : e.get(l)),
  Z = (l, e, t) => {
    if (e.has(l)) throw TypeError("Cannot add the same private member more than once");
    e instanceof WeakSet ? e.add(l) : e.set(l, t);
  },
  Ue = (l, e, t, s) => (zi(l, e, "write to private field"), e.set(l, t), t),
  Xh = (l, e, t, s) => ({
    set _(a) {
      Ue(l, e, a);
    },
    get _() {
      return M(l, e, s);
    }
  }),
  ie = (l, e, t) => (zi(l, e, "access private method"), t),
  he = new Uint8Array(8),
  zt = new DataView(he.buffer),
  Ne = l => [(l % 256 + 256) % 256],
  pe = l => (zt.setUint16(0, l, !1), [he[0], he[1]]),
  Qh = l => (zt.setInt16(0, l, !1), [he[0], he[1]]),
  mo = l => (zt.setUint32(0, l, !1), [he[1], he[2], he[3]]),
  O = l => (zt.setUint32(0, l, !1), [he[0], he[1], he[2], he[3]]),
  Yh = l => (zt.setInt32(0, l, !1), [he[0], he[1], he[2], he[3]]),
  ws = l => (zt.setUint32(0, Math.floor(l / 2 ** 32), !1), zt.setUint32(4, l, !1), [he[0], he[1], he[2], he[3], he[4], he[5], he[6], he[7]]),
  Ri = l => (zt.setInt16(0, 2 ** 8 * l, !1), [he[0], he[1]]),
  _t = l => (zt.setInt32(0, 2 ** 16 * l, !1), [he[0], he[1], he[2], he[3]]),
  ci = l => (zt.setInt32(0, 2 ** 30 * l, !1), [he[0], he[1], he[2], he[3]]),
  ft = (l, e = !1) => {
    let t = Array(l.length).fill(null).map((s, a) => l.charCodeAt(a));
    return e && t.push(0), t;
  },
  Oa = l => l && l[l.length - 1],
  Di = l => {
    let e;
    for (let t of l) (!e || t.presentationTimestamp > e.presentationTimestamp) && (e = t);
    return e;
  },
  Et = (l, e, t = !0) => {
    let s = l * e;
    return t ? Math.round(s) : s;
  },
  bo = l => {
    let e = l * (Math.PI / 180),
      t = Math.cos(e),
      s = Math.sin(e);
    return [t, s, 0, -s, t, 0, 0, 0, 1];
  },
  go = bo(0),
  vo = l => [_t(l[0]), _t(l[1]), ci(l[2]), _t(l[3]), _t(l[4]), ci(l[5]), _t(l[6]), _t(l[7]), ci(l[8])],
  oa = l => !l || typeof l != "object" ? l : Array.isArray(l) ? l.map(oa) : Object.fromEntries(Object.entries(l).map(([e, t]) => [e, oa(t)])),
  qs = l => l >= 0 && l < 2 ** 32,
  De = (l, e, t) => ({
    type: l,
    contents: e && new Uint8Array(e.flat(10)),
    children: t
  }),
  Se = (l, e, t, s, a) => De(l, [Ne(e), mo(t), s ?? []], a),
  Zh = l => {
    let e = 512;
    return l.fragmented ? De("ftyp", [ft("iso5"), O(e), ft("iso5"), ft("iso6"), ft("mp41")]) : De("ftyp", [ft("isom"), O(e), ft("isom"), l.holdsAvc ? ft("avc1") : [], ft("mp41")]);
  },
  mi = l => ({
    type: "mdat",
    largeSize: l
  }),
  Jh = l => ({
    type: "free",
    size: l
  }),
  _a = (l, e, t = !1) => De("moov", null, [e0(e, l), ...l.map(s => t0(s, e)), t ? R0(l) : null]),
  e0 = (l, e) => {
    let t = Et(Math.max(0, ...e.filter(n => n.samples.length > 0).map(n => {
        const o = Di(n.samples);
        return o.presentationTimestamp + o.duration;
      })), vi),
      s = Math.max(...e.map(n => n.id)) + 1,
      a = !qs(l) || !qs(t),
      i = a ? ws : O;
    return Se("mvhd", +a, 0, [i(l), i(l), O(vi), i(t), _t(1), Ri(1), Array(10).fill(0), vo(go), Array(24).fill(0), O(s)]);
  },
  t0 = (l, e) => De("trak", null, [s0(l, e), a0(l, e)]),
  s0 = (l, e) => {
    let t = Di(l.samples),
      s = Et(t ? t.presentationTimestamp + t.duration : 0, vi),
      a = !qs(e) || !qs(s),
      i = a ? ws : O,
      n;
    return l.info.type === "video" ? n = typeof l.info.rotation == "number" ? bo(l.info.rotation) : l.info.rotation : n = go, Se("tkhd", +a, 3, [i(e), i(e), O(l.id), O(0), i(s), Array(8).fill(0), pe(0), pe(0), Ri(l.info.type === "audio" ? 1 : 0), pe(0), vo(n), _t(l.info.type === "video" ? l.info.width : 0), _t(l.info.type === "video" ? l.info.height : 0)]);
  },
  a0 = (l, e) => De("mdia", null, [i0(l, e), n0(l.info.type === "video" ? "vide" : "soun"), o0(l)]),
  i0 = (l, e) => {
    let t = Di(l.samples),
      s = Et(t ? t.presentationTimestamp + t.duration : 0, l.timescale),
      a = !qs(e) || !qs(s),
      i = a ? ws : O;
    return Se("mdhd", +a, 0, [i(e), i(e), O(l.timescale), i(s), pe(21956), pe(0)]);
  },
  n0 = l => Se("hdlr", 0, 0, [ft("mhlr"), ft(l), O(0), O(0), O(0), ft("mp4-muxer-hdlr", !0)]),
  o0 = l => De("minf", null, [l.info.type === "video" ? r0() : l0(), c0(), u0(l)]),
  r0 = () => Se("vmhd", 0, 1, [pe(0), pe(0), pe(0), pe(0)]),
  l0 = () => Se("smhd", 0, 0, [pe(0), pe(0)]),
  c0 = () => De("dinf", null, [h0()]),
  h0 = () => Se("dref", 0, 0, [O(1)], [d0()]),
  d0 = () => Se("url ", 0, 1),
  u0 = l => {
    const e = l.compositionTimeOffsetTable.length > 1 || l.compositionTimeOffsetTable.some(t => t.sampleCompositionTimeOffset !== 0);
    return De("stbl", null, [f0(l), k0(l), C0(l), P0(l), _0(l), E0(l), e ? z0(l) : null]);
  },
  f0 = l => Se("stsd", 0, 0, [O(1)], [l.info.type === "video" ? p0(G0[l.info.codec], l) : S0(q0[l.info.codec], l)]),
  p0 = (l, e) => De(l, [Array(6).fill(0), pe(1), pe(0), pe(0), Array(12).fill(0), pe(e.info.width), pe(e.info.height), O(4718592), O(4718592), O(0), pe(1), Array(32).fill(0), pe(24), Qh(65535)], [H0[e.info.codec](e), e.info.decoderConfig.colorSpace ? v0(e) : null]),
  m0 = {
    bt709: 1,
    bt470bg: 5,
    smpte170m: 6
  },
  b0 = {
    bt709: 1,
    smpte170m: 6,
    "iec61966-2-1": 13
  },
  g0 = {
    rgb: 0,
    bt709: 1,
    bt470bg: 5,
    smpte170m: 6
  },
  v0 = l => De("colr", [ft("nclx"), pe(m0[l.info.decoderConfig.colorSpace.primaries]), pe(b0[l.info.decoderConfig.colorSpace.transfer]), pe(g0[l.info.decoderConfig.colorSpace.matrix]), Ne((l.info.decoderConfig.colorSpace.fullRange ? 1 : 0) << 7)]),
  w0 = l => l.info.decoderConfig && De("avcC", [...new Uint8Array(l.info.decoderConfig.description)]),
  x0 = l => l.info.decoderConfig && De("hvcC", [...new Uint8Array(l.info.decoderConfig.description)]),
  y0 = l => {
    if (!l.info.decoderConfig) return null;
    let e = l.info.decoderConfig;
    if (!e.colorSpace) throw new Error("'colorSpace' is required in the decoder config for VP9.");
    let t = e.codec.split("."),
      s = Number(t[1]),
      a = Number(t[2]),
      o = (Number(t[3]) << 4) + (0 << 1) + Number(e.colorSpace.fullRange);
    return Se("vpcC", 1, 0, [Ne(s), Ne(a), Ne(o), Ne(2), Ne(2), Ne(2), pe(0)]);
  },
  M0 = () => {
    let t = (1 << 7) + 1;
    return De("av1C", [t, 0, 0, 0]);
  },
  S0 = (l, e) => De(l, [Array(6).fill(0), pe(1), pe(0), pe(0), O(0), pe(e.info.numberOfChannels), pe(16), pe(0), pe(0), _t(e.info.sampleRate)], [W0[e.info.codec](e)]),
  T0 = l => {
    let e = new Uint8Array(l.info.decoderConfig.description);
    return Se("esds", 0, 0, [O(58753152), Ne(32 + e.byteLength), pe(1), Ne(0), O(75530368), Ne(18 + e.byteLength), Ne(64), Ne(21), mo(0), O(130071), O(130071), O(92307584), Ne(e.byteLength), ...e, O(109084800), Ne(1), Ne(2)]);
  },
  A0 = l => {
    let e = 3840,
      t = 0;
    const s = l.info.decoderConfig?.description;
    if (s) {
      if (s.byteLength < 18) throw new TypeError("Invalid decoder description provided for Opus; must be at least 18 bytes long.");
      const a = ArrayBuffer.isView(s) ? new DataView(s.buffer, s.byteOffset, s.byteLength) : new DataView(s);
      e = a.getUint16(10, !0), t = a.getInt16(14, !0);
    }
    return De("dOps", [Ne(0), Ne(l.info.numberOfChannels), pe(e), O(l.info.sampleRate), Ri(t), Ne(0)]);
  },
  k0 = l => Se("stts", 0, 0, [O(l.timeToSampleTable.length), l.timeToSampleTable.map(e => [O(e.sampleCount), O(e.sampleDelta)])]),
  C0 = l => {
    if (l.samples.every(t => t.type === "key")) return null;
    let e = [...l.samples.entries()].filter(([, t]) => t.type === "key");
    return Se("stss", 0, 0, [O(e.length), e.map(([t]) => O(t + 1))]);
  },
  P0 = l => Se("stsc", 0, 0, [O(l.compactlyCodedChunkTable.length), l.compactlyCodedChunkTable.map(e => [O(e.firstChunk), O(e.samplesPerChunk), O(1)])]),
  _0 = l => Se("stsz", 0, 0, [O(0), O(l.samples.length), l.samples.map(e => O(e.size))]),
  E0 = l => l.finalizedChunks.length > 0 && Oa(l.finalizedChunks).offset >= 2 ** 32 ? Se("co64", 0, 0, [O(l.finalizedChunks.length), l.finalizedChunks.map(e => ws(e.offset))]) : Se("stco", 0, 0, [O(l.finalizedChunks.length), l.finalizedChunks.map(e => O(e.offset))]),
  z0 = l => Se("ctts", 0, 0, [O(l.compositionTimeOffsetTable.length), l.compositionTimeOffsetTable.map(e => [O(e.sampleCount), O(e.sampleCompositionTimeOffset)])]),
  R0 = l => De("mvex", null, l.map(D0)),
  D0 = l => Se("trex", 0, 0, [O(l.id), O(1), O(0), O(0), O(0)]),
  Nn = (l, e) => De("moof", null, [F0(l), ...e.map(L0)]),
  F0 = l => Se("mfhd", 0, 0, [O(l)]),
  wo = l => {
    let e = 0,
      t = 0,
      s = 0,
      a = 0,
      i = l.type === "delta";
    return t |= +i, i ? e |= 1 : e |= 2, e << 24 | t << 16 | s << 8 | a;
  },
  L0 = l => De("traf", null, [N0(l), O0(l), j0(l)]),
  N0 = l => {
    let e = 0;
    e |= 8, e |= 16, e |= 32, e |= 131072;
    let t = l.currentChunk.samples[1] ?? l.currentChunk.samples[0],
      s = {
        duration: t.timescaleUnitsToNextSample,
        size: t.size,
        flags: wo(t)
      };
    return Se("tfhd", 0, e, [O(l.id), O(s.duration), O(s.size), O(s.flags)]);
  },
  O0 = l => Se("tfdt", 1, 0, [ws(Et(l.currentChunk.startTimestamp, l.timescale))]),
  j0 = l => {
    let e = l.currentChunk.samples.map(m => m.timescaleUnitsToNextSample),
      t = l.currentChunk.samples.map(m => m.size),
      s = l.currentChunk.samples.map(wo),
      a = l.currentChunk.samples.map(m => Et(m.presentationTimestamp - m.decodeTimestamp, l.timescale)),
      i = new Set(e),
      n = new Set(t),
      o = new Set(s),
      r = new Set(a),
      c = o.size === 2 && s[0] !== s[1],
      h = i.size > 1,
      d = n.size > 1,
      f = !c && o.size > 1,
      u = r.size > 1 || [...r].some(m => m !== 0),
      p = 0;
    return p |= 1, p |= 4 * +c, p |= 256 * +h, p |= 512 * +d, p |= 1024 * +f, p |= 2048 * +u, Se("trun", 1, p, [O(l.currentChunk.samples.length), O(l.currentChunk.offset - l.currentChunk.moofOffset || 0), c ? O(s[0]) : [], l.currentChunk.samples.map((m, g) => [h ? O(e[g]) : [], d ? O(t[g]) : [], f ? O(s[g]) : [], u ? Yh(a[g]) : []])]);
  },
  B0 = l => De("mfra", null, [...l.map(I0), U0()]),
  I0 = (l, e) => Se("tfra", 1, 0, [O(l.id), O(63), O(l.finalizedChunks.length), l.finalizedChunks.map(s => [ws(Et(s.startTimestamp, l.timescale)), ws(s.moofOffset), O(e + 1), O(1), O(1)])]),
  U0 = () => Se("mfro", 0, 0, [O(0)]),
  G0 = {
    avc: "avc1",
    hevc: "hvc1",
    vp9: "vp09",
    av1: "av01"
  },
  H0 = {
    avc: w0,
    hevc: x0,
    vp9: y0,
    av1: M0
  },
  q0 = {
    aac: "mp4a",
    opus: "Opus"
  },
  W0 = {
    aac: T0,
    opus: A0
  },
  Wa = class {},
  xo = class extends Wa {
    constructor() {
      super(...arguments), this.buffer = null;
    }
  },
  yo = class extends Wa {
    constructor(l) {
      if (super(), this.options = l, typeof l != "object") throw new TypeError("StreamTarget requires an options object to be passed to its constructor.");
      if (l.onData) {
        if (typeof l.onData != "function") throw new TypeError("options.onData, when provided, must be a function.");
        if (l.onData.length < 2) throw new TypeError("options.onData, when provided, must be a function that takes in at least two arguments (data and position). Ignoring the position argument, which specifies the byte offset at which the data is to be written, can lead to broken outputs.");
      }
      if (l.chunked !== void 0 && typeof l.chunked != "boolean") throw new TypeError("options.chunked, when provided, must be a boolean.");
      if (l.chunkSize !== void 0 && (!Number.isInteger(l.chunkSize) || l.chunkSize < 1024)) throw new TypeError("options.chunkSize, when provided, must be an integer and not smaller than 1024.");
    }
  },
  V0 = class extends Wa {
    constructor(l, e) {
      if (super(), this.stream = l, this.options = e, !(l instanceof FileSystemWritableFileStream)) throw new TypeError("FileSystemWritableFileStreamTarget requires a FileSystemWritableFileStream instance.");
      if (e !== void 0 && typeof e != "object") throw new TypeError("FileSystemWritableFileStreamTarget's options, when provided, must be an object.");
      if (e && e.chunkSize !== void 0 && (!Number.isInteger(e.chunkSize) || e.chunkSize <= 0)) throw new TypeError("options.chunkSize, when provided, must be a positive integer");
    }
  },
  ls,
  Fs,
  Mo = class {
    constructor() {
      this.pos = 0, Z(this, ls, new Uint8Array(8)), Z(this, Fs, new DataView(M(this, ls).buffer)), this.offsets = new WeakMap();
    }
    seek(l) {
      this.pos = l;
    }
    writeU32(l) {
      M(this, Fs).setUint32(0, l, !1), this.write(M(this, ls).subarray(0, 4));
    }
    writeU64(l) {
      M(this, Fs).setUint32(0, Math.floor(l / 2 ** 32), !1), M(this, Fs).setUint32(4, l, !1), this.write(M(this, ls).subarray(0, 8));
    }
    writeAscii(l) {
      for (let e = 0; e < l.length; e++) M(this, Fs).setUint8(e % 8, l.charCodeAt(e)), e % 8 === 7 && this.write(M(this, ls));
      l.length % 8 !== 0 && this.write(M(this, ls).subarray(0, l.length % 8));
    }
    writeBox(l) {
      if (this.offsets.set(l, this.pos), l.contents && !l.children) this.writeBoxHeader(l, l.size ?? l.contents.byteLength + 8), this.write(l.contents);else {
        let e = this.pos;
        if (this.writeBoxHeader(l, 0), l.contents && this.write(l.contents), l.children) for (let a of l.children) a && this.writeBox(a);
        let t = this.pos,
          s = l.size ?? t - e;
        this.seek(e), this.writeBoxHeader(l, s), this.seek(t);
      }
    }
    writeBoxHeader(l, e) {
      this.writeU32(l.largeSize ? 1 : e), this.writeAscii(l.type), l.largeSize && this.writeU64(e);
    }
    measureBoxHeader(l) {
      return 8 + (l.largeSize ? 8 : 0);
    }
    patchBox(l) {
      let e = this.pos;
      this.seek(this.offsets.get(l)), this.writeBox(l), this.seek(e);
    }
    measureBox(l) {
      if (l.contents && !l.children) return this.measureBoxHeader(l) + l.contents.byteLength;
      {
        let e = this.measureBoxHeader(l);
        if (l.contents && (e += l.contents.byteLength), l.children) for (let t of l.children) t && (e += this.measureBox(t));
        return e;
      }
    }
  };
ls = new WeakMap();
Fs = new WeakMap();
var Ea,
  gs,
  ua,
  sa,
  za,
  bi,
  K0 = class extends Mo {
    constructor(l) {
      super(), Z(this, za), Z(this, Ea, void 0), Z(this, gs, new ArrayBuffer(2 ** 16)), Z(this, ua, new Uint8Array(M(this, gs))), Z(this, sa, 0), Ue(this, Ea, l);
    }
    write(l) {
      ie(this, za, bi).call(this, this.pos + l.byteLength), M(this, ua).set(l, this.pos), this.pos += l.byteLength, Ue(this, sa, Math.max(M(this, sa), this.pos));
    }
    finalize() {
      ie(this, za, bi).call(this, this.pos), M(this, Ea).buffer = M(this, gs).slice(0, Math.max(M(this, sa), this.pos));
    }
  };
Ea = new WeakMap();
gs = new WeakMap();
ua = new WeakMap();
sa = new WeakMap();
za = new WeakSet();
bi = function (l) {
  let e = M(this, gs).byteLength;
  for (; e < l;) e *= 2;
  if (e === M(this, gs).byteLength) return;
  let t = new ArrayBuffer(e),
    s = new Uint8Array(t);
  s.set(M(this, ua), 0), Ue(this, gs, t), Ue(this, ua, s);
};
var $0 = 2 ** 24,
  X0 = 2,
  ra,
  cs,
  aa,
  Gt,
  lt,
  ja,
  gi,
  Fi,
  So,
  Li,
  To,
  la,
  Ba,
  Ni = class extends Mo {
    constructor(l) {
      super(), Z(this, ja), Z(this, Fi), Z(this, Li), Z(this, la), Z(this, ra, void 0), Z(this, cs, []), Z(this, aa, void 0), Z(this, Gt, void 0), Z(this, lt, []), Ue(this, ra, l), Ue(this, aa, l.options?.chunked ?? !1), Ue(this, Gt, l.options?.chunkSize ?? $0);
    }
    write(l) {
      M(this, cs).push({
        data: l.slice(),
        start: this.pos
      }), this.pos += l.byteLength;
    }
    flush() {
      if (M(this, cs).length === 0) return;
      let l = [],
        e = [...M(this, cs)].sort((t, s) => t.start - s.start);
      l.push({
        start: e[0].start,
        size: e[0].data.byteLength
      });
      for (let t = 1; t < e.length; t++) {
        let s = l[l.length - 1],
          a = e[t];
        a.start <= s.start + s.size ? s.size = Math.max(s.size, a.start + a.data.byteLength - s.start) : l.push({
          start: a.start,
          size: a.data.byteLength
        });
      }
      for (let t of l) {
        t.data = new Uint8Array(t.size);
        for (let s of M(this, cs)) t.start <= s.start && s.start < t.start + t.size && t.data.set(s.data, s.start - t.start);
        M(this, aa) ? (ie(this, ja, gi).call(this, t.data, t.start), ie(this, la, Ba).call(this)) : M(this, ra).options.onData?.(t.data, t.start);
      }
      M(this, cs).length = 0;
    }
    finalize() {
      M(this, aa) && ie(this, la, Ba).call(this, !0);
    }
  };
ra = new WeakMap();
cs = new WeakMap();
aa = new WeakMap();
Gt = new WeakMap();
lt = new WeakMap();
ja = new WeakSet();
gi = function (l, e) {
  let t = M(this, lt).findIndex(o => o.start <= e && e < o.start + M(this, Gt));
  t === -1 && (t = ie(this, Li, To).call(this, e));
  let s = M(this, lt)[t],
    a = e - s.start,
    i = l.subarray(0, Math.min(M(this, Gt) - a, l.byteLength));
  s.data.set(i, a);
  let n = {
    start: a,
    end: a + i.byteLength
  };
  if (ie(this, Fi, So).call(this, s, n), s.written[0].start === 0 && s.written[0].end === M(this, Gt) && (s.shouldFlush = !0), M(this, lt).length > X0) {
    for (let o = 0; o < M(this, lt).length - 1; o++) M(this, lt)[o].shouldFlush = !0;
    ie(this, la, Ba).call(this);
  }
  i.byteLength < l.byteLength && ie(this, ja, gi).call(this, l.subarray(i.byteLength), e + i.byteLength);
};
Fi = new WeakSet();
So = function (l, e) {
  let t = 0,
    s = l.written.length - 1,
    a = -1;
  for (; t <= s;) {
    let i = Math.floor(t + (s - t + 1) / 2);
    l.written[i].start <= e.start ? (t = i + 1, a = i) : s = i - 1;
  }
  for (l.written.splice(a + 1, 0, e), (a === -1 || l.written[a].end < e.start) && a++; a < l.written.length - 1 && l.written[a].end >= l.written[a + 1].start;) l.written[a].end = Math.max(l.written[a].end, l.written[a + 1].end), l.written.splice(a + 1, 1);
};
Li = new WeakSet();
To = function (l) {
  let t = {
    start: Math.floor(l / M(this, Gt)) * M(this, Gt),
    data: new Uint8Array(M(this, Gt)),
    written: [],
    shouldFlush: !1
  };
  return M(this, lt).push(t), M(this, lt).sort((s, a) => s.start - a.start), M(this, lt).indexOf(t);
};
la = new WeakSet();
Ba = function (l = !1) {
  for (let e = 0; e < M(this, lt).length; e++) {
    let t = M(this, lt)[e];
    if (!(!t.shouldFlush && !l)) {
      for (let s of t.written) M(this, ra).options.onData?.(t.data.subarray(s.start, s.end), t.start + s.start);
      M(this, lt).splice(e--, 1);
    }
  }
};
var Q0 = class extends Ni {
    constructor(l) {
      super(new yo({
        onData: (e, t) => l.stream.write({
          type: "write",
          data: e,
          position: t
        }),
        chunked: !0,
        chunkSize: l.options?.chunkSize
      }));
    }
  },
  vi = 1e3,
  Y0 = ["avc", "hevc", "vp9", "av1"],
  Z0 = ["aac", "opus"],
  J0 = 2082844800,
  ed = ["strict", "offset", "cross-track-offset"],
  j,
  U,
  Ia,
  rt,
  We,
  Ie,
  Ls,
  Bs,
  Oi,
  hs,
  ds,
  ca,
  wi,
  Ao,
  xi,
  ko,
  ji,
  Co,
  yi,
  Po,
  Bi,
  _o,
  Ra,
  Mi,
  Ct,
  It,
  Ii,
  Eo,
  ha,
  Ua,
  Ga,
  Ui,
  Ws,
  fa,
  Da,
  Si,
  td = class {
    constructor(l) {
      if (Z(this, wi), Z(this, xi), Z(this, ji), Z(this, yi), Z(this, Bi), Z(this, Ra), Z(this, Ct), Z(this, Ii), Z(this, ha), Z(this, Ga), Z(this, Ws), Z(this, Da), Z(this, j, void 0), Z(this, U, void 0), Z(this, Ia, void 0), Z(this, rt, void 0), Z(this, We, null), Z(this, Ie, null), Z(this, Ls, Math.floor(Date.now() / 1e3) + J0), Z(this, Bs, []), Z(this, Oi, 1), Z(this, hs, []), Z(this, ds, []), Z(this, ca, !1), ie(this, wi, Ao).call(this, l), l.video = oa(l.video), l.audio = oa(l.audio), l.fastStart = oa(l.fastStart), this.target = l.target, Ue(this, j, {
        firstTimestampBehavior: "strict",
        ...l
      }), l.target instanceof xo) Ue(this, U, new K0(l.target));else if (l.target instanceof yo) Ue(this, U, new Ni(l.target));else if (l.target instanceof V0) Ue(this, U, new Q0(l.target));else throw new Error(`Invalid target: ${l.target}`);
      ie(this, yi, Po).call(this), ie(this, xi, ko).call(this);
    }
    addVideoChunk(l, e, t, s) {
      if (!(l instanceof EncodedVideoChunk)) throw new TypeError("addVideoChunk's first argument (sample) must be of type EncodedVideoChunk.");
      if (e && typeof e != "object") throw new TypeError("addVideoChunk's second argument (meta), when provided, must be an object.");
      if (t !== void 0 && (!Number.isFinite(t) || t < 0)) throw new TypeError("addVideoChunk's third argument (timestamp), when provided, must be a non-negative real number.");
      if (s !== void 0 && !Number.isFinite(s)) throw new TypeError("addVideoChunk's fourth argument (compositionTimeOffset), when provided, must be a real number.");
      let a = new Uint8Array(l.byteLength);
      l.copyTo(a), this.addVideoChunkRaw(a, l.type, t ?? l.timestamp, l.duration, e, s);
    }
    addVideoChunkRaw(l, e, t, s, a, i) {
      if (!(l instanceof Uint8Array)) throw new TypeError("addVideoChunkRaw's first argument (data) must be an instance of Uint8Array.");
      if (e !== "key" && e !== "delta") throw new TypeError("addVideoChunkRaw's second argument (type) must be either 'key' or 'delta'.");
      if (!Number.isFinite(t) || t < 0) throw new TypeError("addVideoChunkRaw's third argument (timestamp) must be a non-negative real number.");
      if (!Number.isFinite(s) || s < 0) throw new TypeError("addVideoChunkRaw's fourth argument (duration) must be a non-negative real number.");
      if (a && typeof a != "object") throw new TypeError("addVideoChunkRaw's fifth argument (meta), when provided, must be an object.");
      if (i !== void 0 && !Number.isFinite(i)) throw new TypeError("addVideoChunkRaw's sixth argument (compositionTimeOffset), when provided, must be a real number.");
      if (ie(this, Da, Si).call(this), !M(this, j).video) throw new Error("No video track declared.");
      if (typeof M(this, j).fastStart == "object" && M(this, We).samples.length === M(this, j).fastStart.expectedVideoChunks) throw new Error(`Cannot add more video chunks than specified in 'fastStart' (${M(this, j).fastStart.expectedVideoChunks}).`);
      let n = ie(this, Ra, Mi).call(this, M(this, We), l, e, t, s, a, i);
      if (M(this, j).fastStart === "fragmented" && M(this, Ie)) {
        for (; M(this, ds).length > 0 && M(this, ds)[0].decodeTimestamp <= n.decodeTimestamp;) {
          let o = M(this, ds).shift();
          ie(this, Ct, It).call(this, M(this, Ie), o);
        }
        n.decodeTimestamp <= M(this, Ie).lastDecodeTimestamp ? ie(this, Ct, It).call(this, M(this, We), n) : M(this, hs).push(n);
      } else ie(this, Ct, It).call(this, M(this, We), n);
    }
    addAudioChunk(l, e, t) {
      if (!(l instanceof EncodedAudioChunk)) throw new TypeError("addAudioChunk's first argument (sample) must be of type EncodedAudioChunk.");
      if (e && typeof e != "object") throw new TypeError("addAudioChunk's second argument (meta), when provided, must be an object.");
      if (t !== void 0 && (!Number.isFinite(t) || t < 0)) throw new TypeError("addAudioChunk's third argument (timestamp), when provided, must be a non-negative real number.");
      let s = new Uint8Array(l.byteLength);
      l.copyTo(s), this.addAudioChunkRaw(s, l.type, t ?? l.timestamp, l.duration, e);
    }
    addAudioChunkRaw(l, e, t, s, a) {
      if (!(l instanceof Uint8Array)) throw new TypeError("addAudioChunkRaw's first argument (data) must be an instance of Uint8Array.");
      if (e !== "key" && e !== "delta") throw new TypeError("addAudioChunkRaw's second argument (type) must be either 'key' or 'delta'.");
      if (!Number.isFinite(t) || t < 0) throw new TypeError("addAudioChunkRaw's third argument (timestamp) must be a non-negative real number.");
      if (!Number.isFinite(s) || s < 0) throw new TypeError("addAudioChunkRaw's fourth argument (duration) must be a non-negative real number.");
      if (a && typeof a != "object") throw new TypeError("addAudioChunkRaw's fifth argument (meta), when provided, must be an object.");
      if (ie(this, Da, Si).call(this), !M(this, j).audio) throw new Error("No audio track declared.");
      if (typeof M(this, j).fastStart == "object" && M(this, Ie).samples.length === M(this, j).fastStart.expectedAudioChunks) throw new Error(`Cannot add more audio chunks than specified in 'fastStart' (${M(this, j).fastStart.expectedAudioChunks}).`);
      let i = ie(this, Ra, Mi).call(this, M(this, Ie), l, e, t, s, a);
      if (M(this, j).fastStart === "fragmented" && M(this, We)) {
        for (; M(this, hs).length > 0 && M(this, hs)[0].decodeTimestamp <= i.decodeTimestamp;) {
          let n = M(this, hs).shift();
          ie(this, Ct, It).call(this, M(this, We), n);
        }
        i.decodeTimestamp <= M(this, We).lastDecodeTimestamp ? ie(this, Ct, It).call(this, M(this, Ie), i) : M(this, ds).push(i);
      } else ie(this, Ct, It).call(this, M(this, Ie), i);
    }
    finalize() {
      if (M(this, ca)) throw new Error("Cannot finalize a muxer more than once.");
      if (M(this, j).fastStart === "fragmented") {
        for (let e of M(this, hs)) ie(this, Ct, It).call(this, M(this, We), e);
        for (let e of M(this, ds)) ie(this, Ct, It).call(this, M(this, Ie), e);
        ie(this, Ga, Ui).call(this, !1);
      } else M(this, We) && ie(this, ha, Ua).call(this, M(this, We)), M(this, Ie) && ie(this, ha, Ua).call(this, M(this, Ie));
      let l = [M(this, We), M(this, Ie)].filter(Boolean);
      if (M(this, j).fastStart === "in-memory") {
        let e;
        for (let s = 0; s < 2; s++) {
          let a = _a(l, M(this, Ls)),
            i = M(this, U).measureBox(a);
          e = M(this, U).measureBox(M(this, rt));
          let n = M(this, U).pos + i + e;
          for (let o of M(this, Bs)) {
            o.offset = n;
            for (let {
              data: r
            } of o.samples) n += r.byteLength, e += r.byteLength;
          }
          if (n < 2 ** 32) break;
          e >= 2 ** 32 && (M(this, rt).largeSize = !0);
        }
        let t = _a(l, M(this, Ls));
        M(this, U).writeBox(t), M(this, rt).size = e, M(this, U).writeBox(M(this, rt));
        for (let s of M(this, Bs)) for (let a of s.samples) M(this, U).write(a.data), a.data = null;
      } else if (M(this, j).fastStart === "fragmented") {
        let e = M(this, U).pos,
          t = B0(l);
        M(this, U).writeBox(t);
        let s = M(this, U).pos - e;
        M(this, U).seek(M(this, U).pos - 4), M(this, U).writeU32(s);
      } else {
        let e = M(this, U).offsets.get(M(this, rt)),
          t = M(this, U).pos - e;
        M(this, rt).size = t, M(this, rt).largeSize = t >= 2 ** 32, M(this, U).patchBox(M(this, rt));
        let s = _a(l, M(this, Ls));
        if (typeof M(this, j).fastStart == "object") {
          M(this, U).seek(M(this, Ia)), M(this, U).writeBox(s);
          let a = e - M(this, U).pos;
          M(this, U).writeBox(Jh(a));
        } else M(this, U).writeBox(s);
      }
      ie(this, Ws, fa).call(this), M(this, U).finalize(), Ue(this, ca, !0);
    }
  };
j = new WeakMap();
U = new WeakMap();
Ia = new WeakMap();
rt = new WeakMap();
We = new WeakMap();
Ie = new WeakMap();
Ls = new WeakMap();
Bs = new WeakMap();
Oi = new WeakMap();
hs = new WeakMap();
ds = new WeakMap();
ca = new WeakMap();
wi = new WeakSet();
Ao = function (l) {
  if (typeof l != "object") throw new TypeError("The muxer requires an options object to be passed to its constructor.");
  if (!(l.target instanceof Wa)) throw new TypeError("The target must be provided and an instance of Target.");
  if (l.video) {
    if (!Y0.includes(l.video.codec)) throw new TypeError(`Unsupported video codec: ${l.video.codec}`);
    if (!Number.isInteger(l.video.width) || l.video.width <= 0) throw new TypeError(`Invalid video width: ${l.video.width}. Must be a positive integer.`);
    if (!Number.isInteger(l.video.height) || l.video.height <= 0) throw new TypeError(`Invalid video height: ${l.video.height}. Must be a positive integer.`);
    const e = l.video.rotation;
    if (typeof e == "number" && ![0, 90, 180, 270].includes(e)) throw new TypeError(`Invalid video rotation: ${e}. Has to be 0, 90, 180 or 270.`);
    if (Array.isArray(e) && (e.length !== 9 || e.some(t => typeof t != "number"))) throw new TypeError(`Invalid video transformation matrix: ${e.join()}`);
    if (l.video.frameRate !== void 0 && (!Number.isInteger(l.video.frameRate) || l.video.frameRate <= 0)) throw new TypeError(`Invalid video frame rate: ${l.video.frameRate}. Must be a positive integer.`);
  }
  if (l.audio) {
    if (!Z0.includes(l.audio.codec)) throw new TypeError(`Unsupported audio codec: ${l.audio.codec}`);
    if (!Number.isInteger(l.audio.numberOfChannels) || l.audio.numberOfChannels <= 0) throw new TypeError(`Invalid number of audio channels: ${l.audio.numberOfChannels}. Must be a positive integer.`);
    if (!Number.isInteger(l.audio.sampleRate) || l.audio.sampleRate <= 0) throw new TypeError(`Invalid audio sample rate: ${l.audio.sampleRate}. Must be a positive integer.`);
  }
  if (l.firstTimestampBehavior && !ed.includes(l.firstTimestampBehavior)) throw new TypeError(`Invalid first timestamp behavior: ${l.firstTimestampBehavior}`);
  if (typeof l.fastStart == "object") {
    if (l.video) {
      if (l.fastStart.expectedVideoChunks === void 0) throw new TypeError("'fastStart' is an object but is missing property 'expectedVideoChunks'.");
      if (!Number.isInteger(l.fastStart.expectedVideoChunks) || l.fastStart.expectedVideoChunks < 0) throw new TypeError("'expectedVideoChunks' must be a non-negative integer.");
    }
    if (l.audio) {
      if (l.fastStart.expectedAudioChunks === void 0) throw new TypeError("'fastStart' is an object but is missing property 'expectedAudioChunks'.");
      if (!Number.isInteger(l.fastStart.expectedAudioChunks) || l.fastStart.expectedAudioChunks < 0) throw new TypeError("'expectedAudioChunks' must be a non-negative integer.");
    }
  } else if (![!1, "in-memory", "fragmented"].includes(l.fastStart)) throw new TypeError("'fastStart' option must be false, 'in-memory', 'fragmented' or an object.");
  if (l.minFragmentDuration !== void 0 && (!Number.isFinite(l.minFragmentDuration) || l.minFragmentDuration < 0)) throw new TypeError("'minFragmentDuration' must be a non-negative number.");
};
xi = new WeakSet();
ko = function () {
  if (M(this, U).writeBox(Zh({
    holdsAvc: M(this, j).video?.codec === "avc",
    fragmented: M(this, j).fastStart === "fragmented"
  })), Ue(this, Ia, M(this, U).pos), M(this, j).fastStart === "in-memory") Ue(this, rt, mi(!1));else if (M(this, j).fastStart !== "fragmented") {
    if (typeof M(this, j).fastStart == "object") {
      let l = ie(this, ji, Co).call(this);
      M(this, U).seek(M(this, U).pos + l);
    }
    Ue(this, rt, mi(!0)), M(this, U).writeBox(M(this, rt));
  }
  ie(this, Ws, fa).call(this);
};
ji = new WeakSet();
Co = function () {
  if (typeof M(this, j).fastStart != "object") return;
  let l = 0,
    e = [M(this, j).fastStart.expectedVideoChunks, M(this, j).fastStart.expectedAudioChunks];
  for (let t of e) t && (l += 8 * Math.ceil(2 / 3 * t), l += 4 * t, l += 12 * Math.ceil(2 / 3 * t), l += 4 * t, l += 8 * t);
  return l += 4096, l;
};
yi = new WeakSet();
Po = function () {
  if (M(this, j).video && Ue(this, We, {
    id: 1,
    info: {
      type: "video",
      codec: M(this, j).video.codec,
      width: M(this, j).video.width,
      height: M(this, j).video.height,
      rotation: M(this, j).video.rotation ?? 0,
      decoderConfig: null
    },
    timescale: M(this, j).video.frameRate ?? 57600,
    samples: [],
    finalizedChunks: [],
    currentChunk: null,
    firstDecodeTimestamp: void 0,
    lastDecodeTimestamp: -1,
    timeToSampleTable: [],
    compositionTimeOffsetTable: [],
    lastTimescaleUnits: null,
    lastSample: null,
    compactlyCodedChunkTable: []
  }), M(this, j).audio && (Ue(this, Ie, {
    id: M(this, j).video ? 2 : 1,
    info: {
      type: "audio",
      codec: M(this, j).audio.codec,
      numberOfChannels: M(this, j).audio.numberOfChannels,
      sampleRate: M(this, j).audio.sampleRate,
      decoderConfig: null
    },
    timescale: M(this, j).audio.sampleRate,
    samples: [],
    finalizedChunks: [],
    currentChunk: null,
    firstDecodeTimestamp: void 0,
    lastDecodeTimestamp: -1,
    timeToSampleTable: [],
    compositionTimeOffsetTable: [],
    lastTimescaleUnits: null,
    lastSample: null,
    compactlyCodedChunkTable: []
  }), M(this, j).audio.codec === "aac")) {
    let l = ie(this, Bi, _o).call(this, 2, M(this, j).audio.sampleRate, M(this, j).audio.numberOfChannels);
    M(this, Ie).info.decoderConfig = {
      codec: M(this, j).audio.codec,
      description: l,
      numberOfChannels: M(this, j).audio.numberOfChannels,
      sampleRate: M(this, j).audio.sampleRate
    };
  }
};
Bi = new WeakSet();
_o = function (l, e, t) {
  let a = [96e3, 88200, 64e3, 48e3, 44100, 32e3, 24e3, 22050, 16e3, 12e3, 11025, 8e3, 7350].indexOf(e),
    i = t,
    n = "";
  n += l.toString(2).padStart(5, "0"), n += a.toString(2).padStart(4, "0"), a === 15 && (n += e.toString(2).padStart(24, "0")), n += i.toString(2).padStart(4, "0");
  let o = Math.ceil(n.length / 8) * 8;
  n = n.padEnd(o, "0");
  let r = new Uint8Array(n.length / 8);
  for (let c = 0; c < n.length; c += 8) r[c / 8] = parseInt(n.slice(c, c + 8), 2);
  return r;
};
Ra = new WeakSet();
Mi = function (l, e, t, s, a, i, n) {
  let o = s / 1e6,
    r = (s - (n ?? 0)) / 1e6,
    c = a / 1e6,
    h = ie(this, Ii, Eo).call(this, o, r, l);
  return o = h.presentationTimestamp, r = h.decodeTimestamp, i?.decoderConfig && (l.info.decoderConfig === null ? l.info.decoderConfig = i.decoderConfig : Object.assign(l.info.decoderConfig, i.decoderConfig)), {
    presentationTimestamp: o,
    decodeTimestamp: r,
    duration: c,
    data: e,
    size: e.byteLength,
    type: t,
    timescaleUnitsToNextSample: Et(c, l.timescale)
  };
};
Ct = new WeakSet();
It = function (l, e) {
  M(this, j).fastStart !== "fragmented" && l.samples.push(e);
  const t = Et(e.presentationTimestamp - e.decodeTimestamp, l.timescale);
  if (l.lastTimescaleUnits !== null) {
    let a = Et(e.decodeTimestamp, l.timescale, !1),
      i = Math.round(a - l.lastTimescaleUnits);
    if (l.lastTimescaleUnits += i, l.lastSample.timescaleUnitsToNextSample = i, M(this, j).fastStart !== "fragmented") {
      let n = Oa(l.timeToSampleTable);
      n.sampleCount === 1 ? (n.sampleDelta = i, n.sampleCount++) : n.sampleDelta === i ? n.sampleCount++ : (n.sampleCount--, l.timeToSampleTable.push({
        sampleCount: 2,
        sampleDelta: i
      }));
      const o = Oa(l.compositionTimeOffsetTable);
      o.sampleCompositionTimeOffset === t ? o.sampleCount++ : l.compositionTimeOffsetTable.push({
        sampleCount: 1,
        sampleCompositionTimeOffset: t
      });
    }
  } else l.lastTimescaleUnits = 0, M(this, j).fastStart !== "fragmented" && (l.timeToSampleTable.push({
    sampleCount: 1,
    sampleDelta: Et(e.duration, l.timescale)
  }), l.compositionTimeOffsetTable.push({
    sampleCount: 1,
    sampleCompositionTimeOffset: t
  }));
  l.lastSample = e;
  let s = !1;
  if (!l.currentChunk) s = !0;else {
    let a = e.presentationTimestamp - l.currentChunk.startTimestamp;
    if (M(this, j).fastStart === "fragmented") {
      let i = M(this, We) ?? M(this, Ie);
      const n = M(this, j).minFragmentDuration ?? 1;
      l === i && e.type === "key" && a >= n && (s = !0, ie(this, Ga, Ui).call(this));
    } else s = a >= .5;
  }
  s && (l.currentChunk && ie(this, ha, Ua).call(this, l), l.currentChunk = {
    startTimestamp: e.presentationTimestamp,
    samples: []
  }), l.currentChunk.samples.push(e);
};
Ii = new WeakSet();
Eo = function (l, e, t) {
  const s = M(this, j).firstTimestampBehavior === "strict",
    a = t.lastDecodeTimestamp === -1;
  if (s && a && e !== 0) throw new Error(`The first chunk for your media track must have a timestamp of 0 (received DTS=${e}).Non-zero first timestamps are often caused by directly piping frames or audio data from a MediaStreamTrack into the encoder. Their timestamps are typically relative to the age of thedocument, which is probably what you want.

If you want to offset all timestamps of a track such that the first one is zero, set firstTimestampBehavior: 'offset' in the options.
`);
  if (M(this, j).firstTimestampBehavior === "offset" || M(this, j).firstTimestampBehavior === "cross-track-offset") {
    t.firstDecodeTimestamp === void 0 && (t.firstDecodeTimestamp = e);
    let n;
    M(this, j).firstTimestampBehavior === "offset" ? n = t.firstDecodeTimestamp : n = Math.min(M(this, We)?.firstDecodeTimestamp ?? 1 / 0, M(this, Ie)?.firstDecodeTimestamp ?? 1 / 0), e -= n, l -= n;
  }
  if (e < t.lastDecodeTimestamp) throw new Error(`Timestamps must be monotonically increasing (DTS went from ${t.lastDecodeTimestamp * 1e6} to ${e * 1e6}).`);
  return t.lastDecodeTimestamp = e, {
    presentationTimestamp: l,
    decodeTimestamp: e
  };
};
ha = new WeakSet();
Ua = function (l) {
  if (M(this, j).fastStart === "fragmented") throw new Error("Can't finalize individual chunks if 'fastStart' is set to 'fragmented'.");
  if (l.currentChunk) {
    if (l.finalizedChunks.push(l.currentChunk), M(this, Bs).push(l.currentChunk), (l.compactlyCodedChunkTable.length === 0 || Oa(l.compactlyCodedChunkTable).samplesPerChunk !== l.currentChunk.samples.length) && l.compactlyCodedChunkTable.push({
      firstChunk: l.finalizedChunks.length,
      samplesPerChunk: l.currentChunk.samples.length
    }), M(this, j).fastStart === "in-memory") {
      l.currentChunk.offset = 0;
      return;
    }
    l.currentChunk.offset = M(this, U).pos;
    for (let e of l.currentChunk.samples) M(this, U).write(e.data), e.data = null;
    ie(this, Ws, fa).call(this);
  }
};
Ga = new WeakSet();
Ui = function (l = !0) {
  if (M(this, j).fastStart !== "fragmented") throw new Error("Can't finalize a fragment unless 'fastStart' is set to 'fragmented'.");
  let e = [M(this, We), M(this, Ie)].filter(o => o && o.currentChunk);
  if (e.length === 0) return;
  let t = Xh(this, Oi)._++;
  if (t === 1) {
    let o = _a(e, M(this, Ls), !0);
    M(this, U).writeBox(o);
  }
  let s = M(this, U).pos,
    a = Nn(t, e);
  M(this, U).writeBox(a);
  {
    let o = mi(!1),
      r = 0;
    for (let h of e) for (let d of h.currentChunk.samples) r += d.size;
    let c = M(this, U).measureBox(o) + r;
    c >= 2 ** 32 && (o.largeSize = !0, c = M(this, U).measureBox(o) + r), o.size = c, M(this, U).writeBox(o);
  }
  for (let o of e) {
    o.currentChunk.offset = M(this, U).pos, o.currentChunk.moofOffset = s;
    for (let r of o.currentChunk.samples) M(this, U).write(r.data), r.data = null;
  }
  let i = M(this, U).pos;
  M(this, U).seek(M(this, U).offsets.get(a));
  let n = Nn(t, e);
  M(this, U).writeBox(n), M(this, U).seek(i);
  for (let o of e) o.finalizedChunks.push(o.currentChunk), M(this, Bs).push(o.currentChunk), o.currentChunk = null;
  l && ie(this, Ws, fa).call(this);
};
Ws = new WeakSet();
fa = function () {
  M(this, U) instanceof Ni && M(this, U).flush();
};
Da = new WeakSet();
Si = function () {
  if (M(this, ca)) throw new Error("Cannot add new video or audio chunks after the file has been finalized.");
};
const On = l => l < .5 ? 4 * l * l * l : 1 - Math.pow(-2 * l + 2, 3) / 2,
  kt = (l, e, t) => l + (e - l) * t,
  Ca = l => new Promise(e => setTimeout(e, l)),
  sd = {
    uniforms: {
      tDiffuse: {
        value: null
      },
      uTime: {
        value: 0
      },
      uGrain: {
        value: .045
      },
      uVignette: {
        value: .32
      },
      uFade: {
        value: 0
      },
      uWarm: {
        value: .04
      },
      uExposure: {
        value: 1
      },
      uRes: {
        value: new re(1, 1)
      }
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVignette, uFade, uWarm, uExposure; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 37.0) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      // gentle filmic grade: lifted blacks, warm highlights, a touch of contrast
      vec3 col = c.rgb * uExposure;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, col * vec3(1.0 + uWarm, 1.0 + uWarm * 0.35, 1.0 - uWarm), smoothstep(0.35, 0.9, l));
      col = mix(col, col * vec3(0.96, 1.0, 1.05), 1.0 - smoothstep(0.0, 0.35, l));
      col = (col - 0.5) * 1.06 + 0.5; col = max(col, 0.012);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      col *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q) * 1.15);
      col += (h(vUv * uRes) - 0.5) * uGrain;
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, c.a);
    }`
  },
  jn = {
    uniforms: {
      tColor: {
        value: null
      },
      tDepth: {
        value: null
      },
      uNear: {
        value: .05
      },
      uFar: {
        value: 4e3
      },
      uFocus: {
        value: 5
      },
      uBlur: {
        value: 8
      },
      uMax: {
        value: 16
      },
      uPx: {
        value: new re(1, 1)
      }
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
    #include <packing>
    uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uFocus, uBlur, uMax; uniform vec2 uPx; varying vec2 vUv;
    float zAt(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
    float coc(float z){ return clamp(uBlur * abs(1.0 - uFocus / z), 0.0, uMax); }
    void main(){
      float zc = zAt(vUv), cc = coc(zc);
      vec3 col = texture2D(tColor, vUv).rgb; float tot = 1.0;
      float r = 1.0;
      for (int i = 0; i < 160; i++) {
        if (r >= uMax) break;
        float a = float(i) * 2.39996323;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * uPx * r;
        vec3 sc = texture2D(tColor, uv).rgb; float zs = zAt(uv), cs = coc(zs);
        if (zs > zc) cs = clamp(cs, 0.0, cc * 2.0);
        float m = smoothstep(r - 0.5, r + 0.5, cs);
        col += mix(col / tot, sc, m); tot += 1.0;
        r += 1.0 / r;
      }
      gl_FragColor = vec4(col / tot, 1.0);
    }`
  };
class ad extends qt {
  constructor() {
    super(), this.mat = new ae({
      ...jn,
      uniforms: pt.clone(jn.uniforms),
      depthTest: !1,
      depthWrite: !1
    }), this.uniforms = this.mat.uniforms, this.quad = new Us(this.mat), this.depth = null, this.rt = new ps(1, 1, {
      type: ms
    });
    const e = new ae({
      ...bs,
      uniforms: pt.clone(bs.uniforms),
      depthTest: !1,
      depthWrite: !1
    });
    e.uniforms.tDiffuse.value = this.rt.texture, this.copy = new Us(e);
  }
  setSize(e, t) {
    this.rt.setSize(e, t);
  }
  render(e, t, s) {
    this.uniforms.tColor.value = s.texture, this.uniforms.tDepth.value = this.depth, this.uniforms.uPx.value.set(1 / s.width, 1 / s.height), e.setRenderTarget(this.rt), this.quad.render(e), e.setRenderTarget(this.renderToScreen ? null : t), this.copy.render(e);
  }
}
class id extends qt {
  constructor(e) {
    super(), this.dof = e, this.needsSwap = !1;
  }
  render(e, t, s) {
    this.dof.depth = s.depthTexture;
  }
}
class nd {
  constructor(e) {
    if (this.app = e, this.qp = new URLSearchParams(location.search), this.active = this.qp.has("film"), !this.active) return;
    const {
      composer: t,
      scene: s,
      camera: a
    } = e;
    for (const o of [t.renderTarget1, t.renderTarget2]) o.depthTexture = new Gn(o.width, o.height, Tr);
    this.dof = new ad(), this.dof.enabled = !1, t.insertPass(new id(this.dof), 1);
    const i = t.passes.indexOf(e.bloom);
    t.insertPass(this.dof, i < 0 ? t.passes.length - 1 : i), this.grade = new no(sd), t.addPass(this.grade), document.body.classList.add("film");
    const n = document.createElement("style");
    n.textContent = `body.film > *:not(#scene):not(.film-ui) { display: none !important; }
      body.film { background: #050505; } body.film #scene { position: fixed; inset: 0; margin: auto; }
      .film-ui { position: fixed; z-index: 50; left: 12px; bottom: 12px; font: 13px/1.5 system-ui, sans-serif; color: #eee; background: rgba(0,0,0,.72); padding: 10px 14px; border-radius: 10px; max-width: min(560px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; }
      .film-ui h3 { margin: 0 0 6px; font-size: 15px; } .film-ui label { display: inline-block; margin: 2px 10px 2px 0; } .film-ui button { margin: 6px 6px 0 0; padding: 6px 12px; border-radius: 7px; border: 0; background: #d9a441; color: #111; font-weight: 600; cursor: pointer; }
      .film-ui .place { margin: 8px 0 2px; font-weight: 600; } .film-ui .muted { opacity: .7; font-size: 12px; }`, document.head.appendChild(n), this.ui = document.createElement("div"), this.ui.className = "film-ui", document.body.appendChild(this.ui), this.fps = +(this.qp.get("fps") || 30), this.ss = +(this.qp.get("ss") || 1.5), this.titles = this.qp.get("titles") !== "0", this.slow = +(this.qp.get("slow") || 1), addEventListener("keydown", o => {
      o.key === "h" && (this.ui.hidden = !this.ui.hidden);
    }), this.qp.has("clean") && (this.ui.hidden = !0), window.__film = this, window.__THREE = Ar;
  }
  async start() {
    if (!this.active) return;
    await loadFilmModules();
    this.data = await fetch("data/film.json", {
      cache: "no-cache"
    }).then(r => r.json());
    const e = this.qp.get("film");
    if (e === "studio" || !e) return this.studio();
    const t = (this.qp.get("aspect") || "both") === "both" ? ["9:16", "16:9"] : [this.qp.get("aspect")],
      [s, a] = e.split(":");
    if (s === "movie") {
      const r = (this.data.films || {})[a];
      if (!r) {
        this.say(`No film "${a}" in film.json`);
        return;
      }
      await this.renderJobs(t.map(c => ({
        film: a,
        clips: this.clipsOf(r),
        aspect: c
      })));
      return;
    }
    const i = this.data.places[s];
    if (!i) {
      this.say(`No place "${s}" in film.json`);
      return;
    }
    const n = a ? i.shots.filter(r => r.id === a) : i.shots;
    if (this.qp.has("preview")) return this.preview(s, n[0], t[0]);
    const o = [];
    if (this.qp.get("reel") === "1") for (const r of t) o.push({
      place: s,
      clips: n.map(c => ({
        place: s,
        shot: c
      })),
      aspect: r,
      reel: !0
    });else for (const r of t) for (const c of n) o.push({
      place: s,
      clips: [{
        place: s,
        shot: c
      }],
      aspect: r
    });
    await this.renderJobs(o);
  }
  clipsOf(e) {
    return e.clips.map(([t, s, a]) => {
      const i = this.data.places[t]?.shots.find(o => o.id === s);
      if (!i) throw new Error(`film clip ${t}:${s} not found`);
      const n = {
        ...i,
        _cam: null,
        _look: null
      };
      if (a && a < i.dur) {
        const o = (1 - Math.min(1, a * (e.speed || 1) / i.dur)) / 2;   // speed > 1: a wider slice of the move in the same time
        n.dur = a, n.cut = [o, 1 - o];
      }
      return {
        place: t,
        shot: n
      };
    });
  }
  say(e) {
    this.ui.innerHTML = e;
  }
  studio() {
    return installStudio(this);
  }
  size(e) {
    const [t, s] = e === "9:16" ? [1080, 1920] : [1920, 1080];
    return {
      w: t,
      h: s
    };
  }
  frameCanvas(e) {
    const {
        renderer: t,
        composer: s,
        camera: a
      } = this.app,
      {
        w: i,
        h: n
      } = this.size(e),
      o = Math.round(i * this.ss),
      r = Math.round(n * this.ss);
    t.setPixelRatio(1), s.setPixelRatio(1), t.setSize(o, r, !1), s.setSize(o, r);
    const c = Math.min(innerWidth / i, innerHeight / n);
    Object.assign(t.domElement.style, {
      width: `${i * c}px`,
      height: `${n * c}px`
    }), a.aspect = i / n, a.near = .05, a.far = 2e4, a.updateProjectionMatrix(), this.grade.uniforms.uRes.value.set(o, r), this.out = Object.assign(this.out || document.createElement("canvas"), {
      width: i,
      height: n
    }), this.ctx = this.out.getContext("2d", {
      alpha: !1
    }), this.ctx.imageSmoothingQuality = "high", this.w = i, this.h = n, this.aspect = e;
  }
  P(e, t) {
    const s = Array.isArray(e) ? e : e.x!==undefined ? [e.x,e.y,e.h] : [t[0] + Math.cos(ue.degToRad(e.a || 0)) * (e.r || 0), t[1] + Math.sin(ue.degToRad(e.a || 0)) * (e.r || 0), e.h],
      a = yt(s[0], s[1], 0);
    return !Array.isArray(e) && e.z !== void 0 ? (a.y = e.z, a) : (a.y = this.groundAt(a.x, a.z) + (s[2] ?? e.h ?? 0), a);
  }
  free(e) {
    this._ray || (this._ray = new Is());
    for (let t = 0; t < 3; t++) {
      this._ray.set(new Vector3(e.x, e.y + .6, e.z), new Vector3(0, -1, 0)), this._ray.far = .6;
      const s = this._ray.intersectObject(this.app.streamer.group, !0).find(i => i.object.visible && i.object.isMesh && i.face && !i.object.material?.transparent);
      if (!s || s.face.normal.clone().transformDirection(s.object.matrixWorld).y < .7) return e;
      e.y = s.point.y + .12;
    }
    return e;
  }
  groundAt(e, t) {
    const s = this.app.terrain.heightAt(e, t);
    this._ray || (this._ray = new Is()), this._ray.set(new Vector3(e, s + 60, t), new Vector3(0, -1, 0)), this._ray.far = 64;
    const a = this._ray.intersectObject(this.app.streamer.group, !0).find(i => i.object.visible && i.object.isMesh && !i.object.isInstancedMesh && !i.object.isSkinnedMesh && !i.object.material?.transparent);
    return a && a.point.y - s < .45 ? Math.max(s, a.point.y) : s;
  }
  evalShot(e, t) {
    const s = e.linear ? t : On(t);
    if (!e._cam) {
      const o = e.c || this.place.c;
      if (e.orbit) {
        const r = e.orbit,
          c = 32,
          h = r.c || o,
          d = r.look || {
            r: 0,
            h: 0
          },
          f = Array.from({
            length: c + 1
          }, (u, p) => {
            const m = p / c,
              g = kt(r.a[0], r.a[1], m),
              b = this.free(this.P(r.z ? {
                r: kt(r.r[0], r.r[1], m),
                a: g,
                z: kt(r.z[0], r.z[1], m)
              } : {
                r: kt(r.r[0], r.r[1], m),
                a: g,
                h: kt(r.h[0], r.h[1], m)
              }, h)),
              v = Array.isArray(d.h) ? kt(d.h[0], d.h[1], m) : d.h,
              x = Array.isArray(d) ? this.P(d, h) : this.P(d.z !== void 0 ? {
                r: d.r || 0,
                a: g + (d.da || 0),
                z: d.z
              } : {
                r: d.r || 0,
                a: g + (d.da || 0),
                h: v
              }, h);
            return [b, x];
          });
        e._cam = f.map(u => u[0]), e._look = f.map(u => u[1]);
      } else e._cam = e.keys.map(r => this.free(this.P(r.cam, o))), e._look = e.keys.map(r => this.P(r.look, o));
    }
    const a = e._cam.length > 1 ? new Xi(e._cam, !1, "centripetal").getPoint(s) : e._cam[0].clone(),
      i = e._look.length > 1 ? new Xi(e._look, !1, "centripetal").getPoint(s) : e._look[0].clone(),
      n = Array.isArray(e.lens) ? kt(e.lens[0], e.lens[1], s) : e.lens || 35;
    return {
      cam: a,
      look: i,
      lens: n
    };
  }
  applyCamera(e, t) {
    const {
        camera: s,
        rig: a
      } = this.app,
      {
        cam: i,
        look: n,
        lens: o
      } = this.evalShot(e, t);
    if (e.timeTo !== void 0) {
      const b = kt(e.time ?? .42, e.timeTo, t);
      this.app.store.set("time", b), this.app.store.set("timeTarget", b);
    }
    const r = this.app.terrain.heightAt(i.x, i.z) + .04;
    i.y < r && (i.y = r), s.position.copy(i), s.up.set(0, 1, 0), s.lookAt(n), e.roll && s.rotateZ(ue.degToRad(kt(e.roll[0], e.roll[1], On(t))));
    const c = Math.min(this.w, this.h),
      h = Math.max(this.w, this.h),
      d = 2 * Math.atan(12 / o);
    s.fov = ue.radToDeg(this.h <= this.w ? d : 2 * Math.atan(Math.tan(d / 2) * h / c)), s.updateProjectionMatrix(), a.controls.target.copy(n), this.grade.uniforms.uExposure.value = e.exposure ?? 1;
    const f = e.focus ?? i.distanceTo(n),
      u = e.blur ?? .5,
      p = e.near ?? .05;
    s.near !== p && (s.near = p, s.updateProjectionMatrix());
    const m = this.dof.uniforms,
      g = this.h * this.ss;
    m.uNear.value = s.near, m.uFar.value = s.far, m.uFocus.value = f, m.uBlur.value = u * .012 * g, m.uMax.value = Math.min(28 * this.ss, Math.max(2, u * .02 * g)), this.dof.enabled = u > .01;
  }
  setScene(e) {
    const {
        store: t,
        experiences: s
      } = this.app,
      a = this.qp.has("t") ? ue.clamp(Number(this.qp.get("t")),0,1) : e.time ?? .42;
    t.set("time", a), t.set("timeTarget", a);
    const i = e.exp || null;
    s.active.festival !== i && (s.deactivate("festival"), i && s.activate(i), t.set("time", a), t.set("timeTarget", a)), (e.weather !== void 0 || s.active.weather) && s.active.weather !== (e.weather || null) && (s.deactivate("weather"), e.weather && s.activate(e.weather));
  }
  async ready(e) {
    const {
      streamer: t,
      frame: s,
      rig: a
    } = this.app;
    const session = this.session || 0;
    this.applyCamera(e, 0);
    const i = performance.now();
    for (;;) {
      if ((this.session || 0) !== session || this.cancelled) return !1;
      s(1 / this.fps);
      const o = t.zones.some(c => c.state === "loading"),
        r = t.zones.filter(c => c.url && t.dist(c.rect, a.controls.target) < 40),
        // landmark models load after their zone; wait for them too (or for an idle queue, if one failed)
        q = t.queue, idle = !q || (q.running === 0 && q.pending.length === 0),
        heroes = r.every(c => (t.heroes || []).filter(h => h.zone === c.id).every(h => c.root?.children.some(k => k.name === "hero:" + h.id))) || idle && performance.now() - i > 6e3;
      if (!o && r.every(c => c.state === "loaded") && heroes && performance.now() - i > 1500 || performance.now() - i > 9e4) break;
      await Ca(30);
    }
    e._cam = null, e._look = null;
    const n = Math.round((e.settle ?? 6) * this.fps);
    for (let o = 0; o < n; o++) {
      if ((this.session || 0) !== session || this.cancelled) return !1;
      this.applyCamera(e, 0), s(1 / this.fps), o % 10 === 0 && (await Ca(0));
    }
    return !0;
  }
  async preview(e, t, s) {
    this.place = this.data.places[e], this.frameCanvas(s), this.setScene(t), this.app.film.driving = !0, await this.ready(t), this.say(`<b>${this.data.places[e].name}</b> · ${t.title || t.id} · ${s} <span class="muted">(preview)</span>`);
    const a = t.dur;
    let i = 0,
      n = performance.now();
    const o = () => {
      const r = performance.now(),
        c = Math.min(.1, (r - n) / 1e3);
      n = r, i = this.peek != null ? this.peek * a : this.qp.has("still") ? +this.qp.get("still") * a : (i + c) % a, this.applyCamera(t, i / a), this.app.frame(c), requestAnimationFrame(o);
    };
    o();
  }
  async encoderFor(e, t) {
    const s = ["avc1.640034", "avc1.640033", "avc1.640032", "avc1.64002A", "avc1.4D0034", "avc1.42E034"];
    for (const a of s) {
      const i = {
        codec: a,
        width: e,
        height: t,
        bitrate: 14e6 * (this.fps / 30),
        framerate: this.fps,
        latencyMode: "quality",
        avc: {
          format: "avc"
        }
      };
      try {
        if ((await VideoEncoder.isConfigSupported(i)).supported) return i;
      } catch {}
    }
    throw new Error("this browser cannot encode H.264 video (use Chrome or Edge)");
  }
  drawTitles(e, t, s, a, i, n, o) {
    if (!this.titles) return;
    const r = this.ctx,
      c = this.w,
      h = this.h,
      d = e.film ? this.data.films[e.film] : this.data.places[t],
      f = h > c,
      u = f ? c / 1080 : h / 1080,
      p = s / this.fps,
      m = a / this.fps,
      g = (b, v, x = .6) => Math.max(0, Math.min(1, (p - b) / x, (v - p) / x));
    if (r.save(), r.textAlign = "center", r.shadowColor = "rgba(0,0,0,0.55)", r.shadowBlur = 18 * u, i) {
      const b = g(d.hookAt ?? .6, d.hookUntil ?? 4.2, d.hookAt != null ? .25 : .6);
      if (b > 0) {
        r.globalAlpha = b, r.fillStyle = "#fff";
        const v = f ? h * .2 : h * .16,
          x = e.film ? 96 : 74;
        this.fit(r, d.name, "600 {}px Georgia, 'Times New Roman', serif", x * u, c * .86), r.fillText(d.name, c / 2, v), d.local && (r.font = `${Math.round(46 * u)}px 'Noto Sans Devanagari', 'Kohinoor Devanagari', sans-serif`, r.fillText(d.local, c / 2, v + 64 * u)), r.globalAlpha = b * .85, r.font = `${Math.round(30 * u)}px system-ui, sans-serif`, r.fillText((d.tagline || "").toUpperCase(), c / 2, v + (d.local ? 118 : 60) * u);
      }
    } else if (e.film && o) {
      const b = g(Math.min(.7, m * .12), Math.min(3.6, m - .25), Math.min(.6, m * .15)),
        v = this.data.places[t];
      if (b > 0) {
        r.globalAlpha = b * .92, r.fillStyle = "#fff", r.textAlign = f ? "center" : "left";
        const x = f ? c / 2 : 90 * u,
          w = f ? h * .16 : h - 120 * u;
        this.fit(r, v.name, "600 {}px Georgia, serif", 46 * u, c * .86), r.fillText(v.name, x, w), r.globalAlpha = b * .8, r.font = `${Math.round(34 * u)}px 'Noto Sans Devanagari', 'Kohinoor Devanagari', sans-serif`, r.fillText(v.local || "", x, w + 46 * u);
      }
    }
    if (n) {
      const b = this.data.endcard || {
          title: "Explore Kathmandu in 3D"
        },
        v = g(m - 3.2, m + 1);
      if (v > 0 && b.title) {
        r.globalAlpha = v, r.fillStyle = "#fff", r.textAlign = "center";
        const x = f ? h * .62 : h * .72;
        this.fit(r, b.title, "600 {}px Georgia, serif", 58 * u, c * .86), r.fillText(b.title, c / 2, x), b.sub && (r.font = `${Math.round(36 * u)}px system-ui, sans-serif`, r.fillStyle = "#f0c46a", r.fillText(b.sub, c / 2, x + 60 * u));
      }
    }
    e.film && d.beats && drawBeats(r, c, h, d.beats, this.tSec ?? p);
    r.restore();
  }
  fit(e, t, s, a, i) {
    e.font = s.replace("{}", Math.round(a));
    const n = e.measureText(t).width;
    n > i && (e.font = s.replace("{}", Math.floor(a * i / n)));
  }
  async renderJobs(e) {
    // One result per video: {name, ok, size, file, error, cancelled}. Nothing is reported as saved unless
    // it was; a failed or cancelled video leaves no partial file behind.
    const results = [];
    this.cancelled = !1, this.session = (this.session || 0) + 1, this.rendering = !0;
    try {
      for (let s = 0; s < e.length; s++) {
        const a = e[s],
          n = `${a.film ? a.film + "-film" : a.place + (a.reel ? "-reel" : "-" + a.clips[0].shot.id)}_${a.aspect.replace(":", "x")}.mp4`;
        a.fileName = n;
        if (this.cancelled) { results.push({ name: n, ok: !1, cancelled: !0 }); continue; }
        try {
          const i = await this.renderJob(a, `${s + 1}/${e.length}`);
          if (!this.saveDir) {
            const o = Object.assign(document.createElement("a"), { href: URL.createObjectURL(i), download: n });
            document.body.appendChild(o), o.click(), o.remove();
          }
          results.push({ name: n, ok: !0, size: i.size, file: i }), this.lastBlob = i, this.lastName = n;
        } catch (i) {
          const cancelled = this.cancelled || i?.name === "AbortError";
          cancelled || console.error(i), results.push({ name: n, ok: !1, cancelled, error: cancelled ? "cancelled" : i?.message || String(i) });
          if (this.saveDir) try { await this.saveDir.removeEntry(n); } catch {}
        }
        await Ca(400);
      }
    } finally {
      this.rendering = !1, this.grade.uniforms.uFade.value = 0, this.app.film.driving = !1;
    }
    const line = r => r.ok ? `${r.name} (${(r.size / 1e6).toFixed(1)} MB)` : `${r.name}: ${r.cancelled ? "cancelled" : "failed – " + r.error}`,
      good = results.filter(r => r.ok).length;
    this.say(`<h3>${good === results.length ? "Done" : good ? "Partly done" : this.cancelled ? "Cancelled" : "Failed"}</h3>${results.map(line).join("<br>")}${good ? `<br><span class="muted">${this.saveDir ? `Saved to the “${this.saveDir.name}” folder.` : "The films are in your Downloads folder."}</span>` : ""}`);
    window.__filmDone = results.map(line), window.__filmResults = results;
    return results;
  }
  cancelRender() {
    this.cancelled = !0, this.session = (this.session || 0) + 1;
  }
  async renderJob(e, t) {
    const {
      clips: s,
      aspect: a
    } = e;
    this.frameCanvas(a);
    const i = await this.encoderFor(this.w, this.h),
      // Stream the MP4 out in pieces instead of holding the whole film as one buffer: a long film
      // (100 s+ at 1080x1920) could fail to allocate at the very end. Later writes patch earlier bytes
      // (the mdat size), so keep the pieces in order and apply overlaps in place.
      pieces = [],
      disk = this.saveDir ? await this.saveDir.getFileHandle(e.fileName || "film.mp4", { create: !0 }).then(h => h.createWritable().then(w => ({ h, w }))) : null,
      diskWrites = [],
      write = (data, at) => {
        const bytes = data.slice();
        if (disk) { diskWrites.push(disk.w.write({ type: "write", position: at, data: bytes })); return; }
        let end = pieces.length ? pieces[pieces.length - 1].at + pieces[pieces.length - 1].bytes.length : 0;
        if (at >= end) { pieces.push({ at, bytes }); return; }
        for (const piece of pieces) {
          const from = Math.max(at, piece.at), to = Math.min(at + bytes.length, piece.at + piece.bytes.length);
          if (from < to) piece.bytes.set(bytes.subarray(from - at, to - at), from - piece.at);
        }
        if (at + bytes.length > end) pieces.push({ at: end, bytes: bytes.subarray(end - at) });
      },
      n = new td({
        target: new yo({ onData: (data, at) => write(data, at), chunked: !0, chunkSize: 16 * 1024 * 1024 }),
        video: {
          codec: "avc",
          width: this.w,
          height: this.h,
          frameRate: this.fps
        },
        fastStart: !1
      });
    let o = null;
    const r = new VideoEncoder({
      output: (f, u) => n.addVideoChunk(f, u),
      error: f => {
        o = f;
      }
    });
    r.configure(i), this.app.film.driving = !0;
    let c = 0;
    try {
    const filmData = e.film ? this.data.films[e.film] : null,
      st = e.style || {},
      total = s.reduce((t, c) => t + Math.round(c.shot.dur * this.slow * this.fps), 0),
      h = st.whip ? 0 : Math.round((filmData?.fade ?? .5) * this.fps),
      openFade = filmData?.openFade ?? 8,
      d = s.map(f => f.shot);
    for (let f = 0; f < s.length; f++) {
      const {
          place: u,
          shot: p
        } = s[f],
        m = f > 0 && s[f - 1].place !== u;
      this.place = this.data.places[u], p._cam = null, p._look = null, this.setScene(p), this.say(`Rendering ${t} · <b>${this.data.places[u].name}</b> · ${p.title || p.id} · ${a} · clip ${f + 1}/${s.length}<br><span class="muted">getting the place ready…</span>`);
      if (!(await this.ready(p)) || this.cancelled) throw Object.assign(new Error("cancelled"), { name: "AbortError" });
      const g = Math.round(p.dur * this.slow * this.fps);
      for (let b = 0; b < g; b++) {
        if (o) throw o;
        if (this.cancelled) throw Object.assign(new Error("cancelled"), { name: "AbortError" });
        const v = b / (g - 1),
          x = shotTime(p, v, st);
        this.applyCamera(p, x);
        if (st.timelapse) { const tl = timelapseAt(c / Math.max(1, total - 1)); this.app.store.set("time", tl), this.app.store.set("timeTarget", tl); }
        let w = 0;
        h > 0 && d.length > 1 && (f > 0 && b < h && (w = 1 - b / h), f < d.length - 1 && b > g - h && (w = (b - (g - h)) / h)), f === 0 && b < openFade && (w = Math.max(w, 1 - b / openFade)), f === d.length - 1 && b > g - 12 && (w = Math.max(w, (b - (g - 12)) / 12)), this.grade.uniforms.uFade.value = w, this.grade.uniforms.uTime.value = c % 997 * .37, this.tSec = c / this.fps, this.app.frame(1 / this.fps), composeFrame(this.ctx, this.app.renderer.domElement, { w: this.w, h: this.h, fps: this.fps, style: st, photo: e.photos?.[f], clipIndex: f, clipCount: s.length, frame: b, frames: g }), st.captions?.length ? drawCaptions(this.ctx, this.w, this.h, st.captions, c / this.fps, total / this.fps) : this.drawTitles(e, u, b, g, f === 0, f === d.length - 1, m);
        const S = new VideoFrame(this.out, {
          timestamp: Math.round(c * 1e6 / this.fps),
          duration: Math.round(1e6 / this.fps)
        });
        r.encode(S, {
          keyFrame: c % (this.fps * 2) === 0
        }), S.close(), c++, r.encodeQueueSize > 6 && (await new Promise(A => {
          const C = () => r.encodeQueueSize > 2 ? setTimeout(C, 5) : A();
          C();
        })), b % 15 === 0 && (this.say(`Rendering ${t} · <b>${this.data.places[u].name}</b> · ${p.title || p.id} · ${a} · clip ${f + 1}/${s.length}<br>frame ${b + 1} / ${g}`), await Ca(0));
      }
    }
    } catch (failure) {
      try { r.state !== "closed" && r.close(); } catch {}
      if (disk) { await Promise.allSettled(diskWrites); try { await disk.w.abort(); } catch {} }
      throw failure;
    }
    return await r.flush(), r.close(), this.grade.uniforms.uFade.value = 0, n.finalize(), disk ? (await Promise.all(diskWrites), await disk.w.close(), await disk.h.getFile()) : new Blob(pieces.map(piece => piece.bytes), {
      type: "video/mp4"
    });
  }
}
const ot = l => document.querySelector(l),
  Ds = (l, e) => {
    ot("#progress-bar").style.width = `${Math.round(l * 100)}%`, e && (ot("#loader-status").textContent = e);
  };
async function od() {
  const l = ot("#scene"),
    e = new URLSearchParams(location.search).has("film"),
    t = new kr({
      canvas: l,
      antialias: !0,
      powerPreference: "high-performance",
      preserveDrawingBuffer: e
    });
  useKTX2(t);
  for (const d of ["data/trees.json", "data/visit.json", "data/festivals.json", "data/city-erase.json"]) prefetchData(d);
  prefetchLod("assets/valley/city-lod", m => "?v=" + m.count + "-" + m.stride);
  // on a phone connection these share bandwidth with city-lod, the one file the first view waits for: they follow it
  const cityFirst = earlyLod["assets/valley/city-lod"].bin;
  prefetchLod("assets/valley/road-lod", m => "?v=" + m.values, cityFirst);
  urbanAfter = cityFirst;
  t.setSize(innerWidth, innerHeight), t.outputColorSpace = Zt, t.toneMapping = Hn, t.shadowMap.enabled = !0, t.shadowMap.type = Cr, t.info.autoReset = !1;
  const s = new Jn(),
    a = new Xn(42, innerWidth / innerHeight, .3, 3e4);
  Ds(.03, "Reading the map…");
  const [i, n, o, r, c, h, d] = await Promise.all([at("data/zones.json"), at("data/quality.json"), at("data/landmarks.json"), at("data/experiences.json"), at("data/tours.json"), at("data/discoveries.json"), at("data/world-data.json")]),
    // the opening district is always the first zone loaded: start its download now (the loader's request for the
    // same immutable URL is then served from the browser cache)
    coreZone = (i.zones || []).find(z => z.id === "kathmandu-core"),
    _coreEarly = coreZone && fetch(ht(coreZone.url + (coreZone.bytes ? `?v=${coreZone.bytes}` : ""))).then(r => r.arrayBuffer()).catch(() => {}),
    f = new Cl(n.profiles, t),
    u = new Xl(t, s, a, $);
  Ds(.08, "Raising the valley…"), Rl(await at("data/blender-materials.json").catch(() => ({})));
  const p = await new Yl(s).load(i.terrain.url);
  Ds(.11, "Laying out the city…");
  const m = await new lc(s, p).load(),
    g = new ih(s, p, m.hide, m.hideCount);
  g.load();
  const b = new lh(s),
    v = new bh(s, p),
    x = new Zl(s, i);
  x.terrain = p;
  let openHeroes;
  x.heroGate = new Promise(r => openHeroes = () => { r(); openHeroes = () => {}; });
  const heroesAfterFirstFrame = () => requestAnimationFrame(() => requestAnimationFrame(() => { openHeroes(); whenIdle(() => { loadNarrator(); placeSounds.ensure(); }); }));
  setTimeout(() => openHeroes(), 15e3);
  const w = new Tc(a, l, p),
    S = new Is(),
    A = new re(),
    C = th(w, {
      pick: (T, be) => {
        A.set(T / innerWidth * 2 - 1, -(be / innerHeight) * 2 + 1), S.setFromCamera(A, a);
        const et = S.intersectObjects([x.group, p.group], !0)[0];
        return et ? et.point : null;
      }
    });
  z.on("phase", T => C?.setVisible(T === "explore"));
  const D = new Ac(a, document.body);
  D.setVisible(!1);
  const R = new kc({
      data: o,
      terrain: p,
      labels: D,
      rig: w,
      streamer: x
    }),
    F = new Cc({
      data: h,
      terrain: p,
      scene: s,
      labels: D,
      rig: w
    }),
    N = new _c(r),
    W = new Ec({
      data: c,
      rig: w,
      landmarks: R,
      discovery: F
    }),
    K = new TrafficSystem(s, p),
    Q = new PedestrianSystem(s, p),
    xe = (K.masks = Q.masks, new Jl(s, p)),
    ze = new PigeonFlockSystem(s, p),
    Ve = new AirportSystem(s, p),
    Oe = new $c(s),
    V = new Xc(),
    placeSounds = lazyUpdater(() => import('../place-sounds.js').then(m => m.installPlaceSounds(V, (lat, lon) => Ae(lat, lon)))),
    stalls = installStreetStalls({ THREE: Ar, scene: s, pedestrians: Q, viewer: () => (w.walkMode ? a.position : null), toWorld: (lat, lon) => Ae(lat, lon), collision: { blocked: (x, z, y) => Q.collision?.blocked?.(x, z, y), surfaceHeight: (x, z) => (Te.collision || Q.collision)?.surfaceHeight?.(x, z) ?? Q.ground(x, z) } }),
    samakhusi = installSamakhusi({ THREE: Ar, scene: s, loadGLB: Hs, fetchJSON: at, uNight: $.uNight,
      ground: (x, z) => { let col = null; try { col = Te.collision; } catch {} return col ? col.surfaceHeight(x, z, p.heightAt(x, z) + .5) : p.heightAt(x, z); },
      onStreets: async be => {
        const laneStart = K.lanes.length;
        await K.addStreetsAsync(be), Q.addWalks(be, "samakhusi"), xe.addZone("samakhusi", be, f.profile.streetlights);
        const height = (px, pz) => { let col = null; try { col = Te.collision; } catch {} return col ? col.surfaceHeight(px, pz, p.heightAt(px, pz) + .2) : Math.max(p.heightAt(px, pz), 0) + .015; };
        const lanes = K.lanes.slice(laneStart), marks = buildLaneMarkings(Ar, lanes, height); s.add(marks);
        streetFurniture ||= installStreetFurniture({ THREE: Ar, scene: s, uNight: $.uNight, loadParked: () => (parkedModels ||= Hs("assets/props/parked.glb").then(g => { const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const geometry = o.geometry.clone(); geometry.applyMatrix4(o.matrixWorld); geometry.computeBoundingSphere(); out.push({ name: o.name, geometry, material: o.material }); }); out.sort((a, b) => a.name.localeCompare(b.name)); return out; })) });
        streetFurniture.addZone("samakhusi", lanes, height, (px, pz, py) => { let col = null; try { col = Te.collision; } catch {} return !!(col || Q.collision)?.blocked?.(px, pz, py); });
        try { Te.streetFurniture = streetFurniture; } catch {}
      } }),
    landmarkHeroes = installLandmarkHeroes({ THREE: Ar, scene: s, loadGLB: Hs, ground: (x, z) => p.heightAt(x, z), uNight: $.uNight }),
    venueSigns = installVenueSigns({ THREE: Ar, scene: s, toWorld: (lat, lon) => Ae(lat, lon), ground: (x, z) => Q.ground(x, z), roads: (x, z) => streetLines(x, z), collision: () => Te.collision }),
    busPhalchas = installBusPhalchas({ THREE: Ar, scene: s, toWorld: (lat, lon) => Ae(lat, lon), ground: (x, z) => Q.ground(x, z), roads: (x, z) => streetLines(x, z), pedestrians: Q, building: Object.assign((x, z) => buildingTopAt(Te.collision, x, z), { ready: () => !!Te.collision?.chunkGrid }) }),
    newRoad = installNewRoad({ lanes: () => Te.traffic?.lanes || [], THREE: Ar, scene: s, toWorld: (lat, lon) => Ae(lat, lon), ground: (x, z) => Q.ground(x, z), roads: (x, z) => streetLines(x, z), pedestrians: Q, loadTree: () => (newRoadTree ||= Hs("assets/trees/tree_broadleaf.glb").then(g => g.scene)), building: Object.assign((x, z) => buildingTopAt(Te.collision, x, z), { ready: () => !!Te.collision?.chunkGrid }) }),
    durbarMarg = installDurbarMarg({ THREE: Ar, scene: s, toWorld: (lat, lon) => Ae(lat, lon), ground: (x, z) => Q.ground(x, z), roads: (x, z) => streetLines(x, z), lanes: () => Te.traffic?.lanes || [], collision: () => Te.collision, loadTree: () => (newRoadTree ||= Hs("assets/trees/tree_broadleaf.glb").then(g => g.scene)) }),
    scooter = lazyUpdater(() => import('../scooter.js').then(m => m.installScooter({ THREE: Ar, scene: s, camera: a, rig: w, audio: V })), () => !!w.walkMode),
    decorCull = installDecorCull({ THREE: Ar, camera: a, groups: () => [{ group: busPhalchas.group, range: 30 }, { group: venueSigns.group, range: 60 }, { group: durbarMarg.group, range: 30 }, { group: newRoad.group, range: 30 }, { group: stalls.group, range: 32 }] }),
    k = new Qc(s, a, u, V),
    P = new Yc({
      scene: s,
      terrain: p,
      pedestrians: Q
    }),
    _ = new eh({
      pedestrians: Q,
      terrain: p
    });
  at("data/static-people.json").then(T => _.init(T)).catch(T => console.warn("static people", T));
  const L = new wh({
      scene: s,
      terrain: p,
      pedestrians: Q,
      streamer: x,
      audio: V
    }),
    te = new xh({
      scene: s,
      terrain: p,
      pedestrians: Q,
      streamer: x,
      audio: V,
      rig: w
    }),
    ye = new PashupatiLifeSystem({
      scene: s,
      terrain: p,
      streamer: x,
      pedestrians: Q,
      audio: V
    }),
    Me = new SiteLifeSystem({
      scene: s,
      terrain: p,
      streamer: x,
      pedestrians: Q
    }),
    Ce = new TrafficStreamingSystem({
      scene: s,
      terrain: p,
      traffic: K,
      pedestrians: Q,
      streamer: x,
      roadLod: g
    }),
    Pe = new yh({
      scene: s,
      terrain: p,
      pedestrians: Q,
      pashupati: ye,
      rig: w,
      audio: V
    }),
    we = new Gh({
      scene: s,
      terrain: p,
      pedestrians: Q,
      streamer: x,
      audio: V
    }),
    je = new Vh({
      scene: s,
      terrain: p,
      pedestrians: Q,
      cityLod: m,
      landmarks: R,
      discovery: F,
      audio: V
    }),
    Ge = new Rr(t);
  Ge.addPass(new Or(s, a));
  const Xe = new Pt(s, a, innerWidth, innerHeight, void 0, {
    radius: .22,
    distanceExponent: 1.4,
    thickness: .6,
    scale: 1,
    samples: 12
  }, {
    radius: 6,
    rings: 2,
    samples: 12
  });
  Xe.blendIntensity = .85;
  const Ks = Xe.overrideVisibility.bind(Xe);
  Xe.overrideVisibility = () => {
    Ks(), s.traverse(T => {
      if (T.userData.noAO || T.isSprite) {
        T.visible = !1;
        return;
      }
      const be = T.material;
      be && !Array.isArray(be) && (be.transparent || be.depthWrite === !1) && !T.userData.category && (T.visible = !1);
    });
  }, Ge.addPass(Xe);
  const Wt = new Gs(new re(innerWidth, innerHeight), .38, .5, 1.8);
  Ge.addPass(Wt);
  const gradePass = new no(GRADE_SHADER);
  Ge.addPass(gradePass), Ge.addPass(new Ir());
  const es = {
      driving: !1
    },
    Be = new nd({
      renderer: t,
      composer: Ge,
      scene: s,
      camera: a,
      rig: w,
      terrain: p,
      streamer: x,
      store: z,
      experiences: N,
      labels: D,
      discovery: F,
      bloom: Wt,
      film: es,
      frame: T => ma(T)
    });
  Be.active && z.set("quality", "high");
  f.applyRatio = r => { Be.active || (t.setPixelRatio(r), Ge.setPixelRatio(r)); };
  const Ms = () => {
    const T = f.profile;
    f.ratio = Math.min(devicePixelRatio, T.pixelRatio), f.drs && (f.drs.length = 0);
    t.setPixelRatio(Math.min(devicePixelRatio, T.pixelRatio)), Ge.setPixelRatio(Math.min(devicePixelRatio, T.pixelRatio)), Wt.enabled = T.bloom, Xe.enabled = !!T.ao, Be.active && Be.w && Be.frameCanvas(Be.aspect), u.setQuality(T), x.setQuality(T), m.setQuality(T), v.setQuality?.(T), g.setQuality(T), K.setQuality(T), Q.setQuality(T), ze.setQuality(T), Oe.setQuality(T), k.setQuality(T), P.setQuality(T), je.setQuality(T), we.setQuality(T), L.setQuality(T), te.setQuality(T), Ce.setQuality(T);
  };
  z.on("quality", Ms);
  const Ss = new Map();
  // Building a district's road and footpath networks takes 0.1-3 s of main-thread work. Doing it the moment a
  // district arrives froze the picture mid-flight, so wait until the camera settles and do one system per idle slice.
  const idleSlice = () => new Promise(r => typeof requestIdleCallback == "function" ? requestIdleCallback(() => r(), { timeout: 1200 }) : setTimeout(r, 120)),
    cameraSettled = async () => {
      const start = performance.now(), last = new Vector3().copy(a.position);
      for (;;) {
        await new Promise(r => setTimeout(r, 250));
        const moved = a.position.distanceTo(last);
        if (last.copy(a.position), !w.flight && moved < .4 || performance.now() - start > 8e3) return;
      }
    };
  z.on("zone:loaded", async T => {
    try {
      const be = Ss.get(T.id) || (await at(`data/streets-${T.id}.json`));
      Ss.set(T.id, be);
      if (!T.streetsAdded) {
        await cameraSettled();
        if (T.state !== "loaded" || T.streetsAdded) return;
        const laneStart = K.lanes.length;
        T.streetsAdded = !0, await K.addStreetsAsync(be), await idleSlice(), Q.addWalks(be, T.id), await idleSlice();
        // painted lane markings on this district's wider streets
        if (T.state === "loaded" && !T.markings) {
          const height = (px, pz) => { let col = null; try { col = Te.collision; } catch {} return col ? col.surfaceHeight(px, pz, p.heightAt(px, pz) + .2) : Math.max(p.heightAt(px, pz), 0) + .015; };
          T.markingLanes = K.lanes.slice(laneStart), T.markings = buildLaneMarkings(Ar, T.markingLanes, height), s.add(T.markings);
          try {
            streetFurniture ||= installStreetFurniture({ THREE: Ar, scene: s, uNight: $.uNight, loadParked: () => (parkedModels ||= Hs("assets/props/parked.glb").then(g => { const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const geometry = o.geometry.clone(); geometry.applyMatrix4(o.matrixWorld); geometry.computeBoundingSphere(); out.push({ name: o.name, geometry, material: o.material }); }); out.sort((a, b) => a.name.localeCompare(b.name)); return out; })) });
            const blocked = (px, pz, py) => { let col = null; try { col = Te.collision; } catch {} return !!(col || Q.collision)?.blocked?.(px, pz, py); };
            T.furniture = streetFurniture.addZone(T.id, T.markingLanes, height, blocked); try { Te.streetFurniture = streetFurniture; } catch {}
          } catch (err) { console.warn("street furniture", err); }
        }
      }
      T.state === "loaded" && xe.addZone(T.id, be, f.profile.streetlights);
    } catch {
      console.info("no street data for", T.id);
    }
  }), z.on("zone:unloaded", T => {
    (() => { try { Te.collision?.removeSurfaceSet("zone:" + T.id); } catch {} })(),
    T.markings && (s.remove(T.markings), T.markings.geometry.dispose(), T.markings.material.dispose(), T.markings = null), streetFurniture?.removeZone(T.id),
    xe.removeZone(T.id), m.setHidden(x.loadedRects()), T?.relief && m.refreshBases(T.rect), je.sitesChanged();
  }), z.on("zone:loaded", T => {
    // the district's drawn ground becomes the surface people, vehicles and the walking camera stand on
    setTimeout(() => { let col = null; try { col = Te.collision; } catch {} if (T.state === "loaded" && T.root && col) col.addSurfaceSet("zone:" + T.id, groundTriangles(T.root, Ar.Vector3)); }, 0),
    T.root?.traverse(o => { for (const mm of o.isMesh ? [].concat(o.material) : []) /asphalt/i.test(mm?.name || "") && detailAsphalt(mm); }),
    m.setHidden(x.loadedRects()), T?.relief && m.refreshBases(T.rect), je.sitesChanged();
  }), Ds(.15, "Building the old city…"), await K.init(d, i.vehicles.url);
  const Ts = x.zones.find(T => T.id === "kathmandu-core"),
    $s = Ts.bytes || 6e6,
    Xs = setInterval(() => {
      const T = parseFloat(ot("#progress-bar").style.width) / 100;
      T < .9 && Ds(T + (.9 - T) * .04);
    }, 200);
  u.update(0,new Vector3(3.5,0,-.88));
  x.prepare=root=>prepareAsset(root,t,a,s);
  Q.real.prepare=x.prepare;
  await x.ensure("kathmandu-core");
  await prepareAsset(s,t,a,s);
  Ge.render();
  clearInterval(Xs), Ms(), Ds(1, "Welcome to the valley"), console.info(`[explore-kathmandu] core zone ${($s / 1e6).toFixed(1)} MB, quality ${z.get("quality")}`);
  const Te = {
      renderer: t,
      scene: s,
      camera: a,
      rig: w,
      terrain: p,
      streamer: x,
      landmarks: R,
      discovery: F,
      experiences: N,
      tours: W,
      quality: f,
      lighting: u,
      restoreGraphics:()=>{
        t.outputColorSpace=Zt;t.toneMapping=Hn;t.shadowMap.enabled=true;t.shadowMap.type=Cr;
        u.envRT?.dispose();u.envRT=null;s.environment=null;u.lastEnvTime=-1;u.lastEnvCloud=-1;
        Ge.reset();
      },
      audio: V,
      overview: () => {
        W.stop();
        const T = Ae(27.695, 85.335);
        T.y = p.heightAt(T.x, T.z), w.flyTo(T, {
          distance: 1500,
          elevation: 46,
          azimuth: 195,
          duration: 4
        });
      },
      flyToZone: T => {
        const [be, et, Ye, me] = T.bbox_blender,
          Ft = new Vector3((be + Ye) / 2, 0, -(et + me) / 2);
        Ft.y = p.heightAt(Ft.x, Ft.z), w.flyTo(Ft, {
          distance: Math.max(Ye - be, me - et) * .9,
          elevation: 40
        });
      }
    },
    As = new Kh(Te);
  Te.mapSearch = new $h(Te, As), w.onUserInput = () => {
    W.current && W.stop();
  }, N.register("traffic", {
    enable: () => {},
    disable: () => {}
  }), N.register("rain", {
    enable: T => k.enable(T),
    disable: () => k.disable()
  });
  for (const T of ["kites", "pings", "marketCrowds"]) N.register(T, {
    enable: () => P.enable(),
    disable: () => P.disable()
  });
  for (const T of ["holiCrowds", "colourPowder", "colourGround"]) N.register(T, {
    enable: () => L.enable(),
    disable: () => L.disable()
  });
  for (const T of ["khats", "sindoorPowder", "sindoorCrowds"]) N.register(T, {
    enable: () => te.enable(),
    disable: () => te.disable()
  });
  for (const T of ["sadhuCamps", "dhuniFires", "shivaratriCrowds", "shivaratriLights"]) N.register(T, {
    enable: () => Pe.enable(),
    disable: () => Pe.disable()
  });
  for (const T of ["festivalCrowds", "yosinPole", "chariots", "lakhey", "musicians", "festivalLights"]) N.register(T, {
    enable: () => we.enable(),
    disable: () => we.disable()
  });
  for (const T of ["diyas", "houseLights", "rangoli", "marigolds", "bazaars", "fireworks"]) N.register(T, {
    enable: () => je.enable(),
    disable: () => je.disable()
  });
  z.on("selected", T => {
    !T && z.get("phase") === "explore" && (w.autoOrbit = 0);
  });
  const reviewPose={gaddi:[5.137,.98,.7],majudega:[.027,-1.935,1.1],kumari:[2.75,1.85,.2],pashupati:[349.0256,-59.24454,1],nandi:[347.388,-60.478,.35],swayambhu:[-129.5564,-100.501,1.8]}[new URLSearchParams(location.search).get("focus")];
  w.targetElevation=reviewPose?.[2]??0;
  const He = reviewPose?new Vector3(reviewPose[0],0,reviewPose[1]):Ae(27.70415, 85.3066);
  He.y = p.heightAt(He.x, He.z)+w.targetElevation;
  // The opening: a short graded film of the valley at its best that cross-fades into the live view over
  // Durbar Square; if the film can't play, close-up cuts are flown live instead. Enter brings in the score.
  const introLog = [Math.log(1100), Math.log(62)],
    introEase = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
    introPose = (u, extra = 0) => { const e = introEase(u), k = 1 - Math.pow(1 - u, 1.6), d = Math.exp(introLog[0] + (introLog[1] - introLog[0]) * (.35 * k + .65 * e)); return w.poseFor(He, d, 9 + 13 * e, 228 - 63 * e - extra); },
    introOwnsTime = !new URLSearchParams(location.search).has("t"),
    introLines = [[.7, 2.8, "A valley of temples, 1,400 metres up"], [3.3, 5.6, "Seven World Heritage monument zones"], [6.2, 8.6, "Built in 3D, street by street"]],
    introTitleAt = 9.2, introFov = a.fov, liveLength = cutsLength(LIVE_CUTS);
  const opening = installOpening({ reducedMotion: getPreferences().reducedMotion || new URLSearchParams(location.search).has("skipintro") });
  a.position.copy(introPose(1)), w.controls.target.copy(He), a.lookAt(He), z.set("time", introOwnsTime ? .3 : .31), z.set("timeTarget", introOwnsTime ? .3 : .42);
  let ts = 0, introShown = !1, introLine = -1, introCut = -1, liveDone = !1;
  for (const el of document.querySelectorAll("#intro [data-split]")) {
    const off = +(el.style.getPropertyValue("--o") || 0);
    el.innerHTML = [...el.dataset.split].map((c, i) => `<span class="ch" style="--i:${i + off}">${c}</span>`).join("");
  }
  const introCaption = ot(".intro-caption"), introSkip = ot("#intro-skip");
  const toLive = () => { liveDone = !0; a.fov !== introFov && (a.fov = introFov, a.updateProjectionMatrix()), opening.video && opening.fadeOut(), document.body.classList.add("opening-live"); };
  const showIntro = () => {
    if (introShown || z.get("phase") !== "intro") return;
    introShown = !0, ot("#intro").hidden = !1, introSkip.hidden = !0, introCaption.classList.remove("on"), document.body.classList.remove("arriving");
  };
  // the film keeps playing behind the title (from Nyatapola on) until Enter; only then does the live valley take over
  opening.onEnd = () => { z.get("phase") === "intro" && opening.video ? (document.body.classList.remove("cut"), void document.body.offsetWidth, document.body.classList.add("cut"), opening.video.currentTime = .2, opening.video.play().catch(() => {})) : toLive(); };
  opening.onFail = () => { ts = 0; };
  document.body.classList.add("arriving", "opening");
  z.set("phase", "intro"), ot("#loader").classList.add("done"), heroesAfterFirstFrame(), setTimeout(() => { z.get("phase") === "intro" && (introSkip.hidden = !1); }, 900), setTimeout(showIntro, 24e3);
  introSkip.addEventListener("click", () => { opening.video && opening.video.currentTime < introTitleAt && (opening.video.currentTime = introTitleAt), ts = Math.max(ts, introTitleAt), showIntro(); });
  const Dt = T => {
    document.body.classList.remove("arriving", "opening"), introCaption.classList.remove("on"), introSkip.hidden = !0, toLive();
    introOwnsTime && z.get("phase") === "intro" && z.set("timeTarget", Math.max(z.get("time"), .42));
    ot("#intro").classList.add("leaving"), setTimeout(() => {
      ot("#intro").hidden = !0;
    }, 1200), T && V.setEnabled(!0), z.set("phase", "explore"), As.showHUD(), D.setVisible(!0), w.setEnabled(!0), w.flyTo(He, {
      distance: 46,
      elevation: 30,
      azimuth: 205,
      duration: 3.6
    });
    if (T && V.ctx) try { const c = V.ctx, at = c.currentTime + .08; strikeBell(c, c.destination, at), playSwell(c, c.destination, { at: at + .1 }); } catch {}
  };
  z.on("phase", p => { p !== "intro" && (document.body.classList.remove("arriving", "opening"), introCaption.classList.remove("on"), introSkip.hidden = !0, opening.video && toLive()); });
  ot("#enter").addEventListener("click", () => Dt(!0)), ot("#enter-quiet").addEventListener("click", () => Dt(!1));
  for (const b of document.querySelectorAll("#intro [data-landmark]")) b.addEventListener("click", () => { Dt(!0), w.cancelFlight(), R.select(b.dataset.landmark); });
  const Fe = new URLSearchParams(location.search);
  if (Fe.get("weather") === "monsoon" && N.activate("monsoon"), Fe.has("festival") && N.activate(Fe.get("festival")), Fe.has("t")) {
    // ?t= is the day fraction (0-1); accept hours too (?t=18 or ?t=18.5) and ignore anything else
    let T = parseFloat(Fe.get("t"));
    if (Number.isFinite(T)) {
      T > 1 && T <= 24 && (T /= 24);
      T = Math.min(1, Math.max(0, T)) % 1;
      z.set("time", T), z.set("timeTarget", T);
    }
  }
  (Fe.has("skipintro") || Fe.has("landmark") || Fe.has("place") || getPreferences().reducedMotion) && (Dt(!1), w.cancelFlight(), w.controls.target.copy(He), a.position.copy(w.poseFor(He, +(Fe.get("d") || 46), +(Fe.get("el") || 30), +(Fe.get("az") || 205))), Fe.has("landmark") && R.select(Fe.get("landmark")));
  if(reviewPose&&!Fe.has("landmark"))w.targetElevation=reviewPose[2];
  if(Fe.get("focus")==="nandi")w.controls.minDistance=.6;
  const as = new In();
  let Qe = 0,
    pa;
  // Opt-in CPU timings; normal visits do not collect per-system profiles.
  const frameProfile = new URLSearchParams(location.search).has("diagnostics") ? {
    samples:0,totals:{},max:{},last:0,
    start(){this.last=performance.now();},
    mark(name){
      const now=performance.now(),ms=now-this.last;this.last=now;
      this.totals[name]=(this.totals[name]||0)+ms;
      this.max[name]=Math.max(this.max[name]||0,ms);
    },
    summary(){
      return Object.fromEntries(Object.entries(this.totals).map(([name,ms])=>[
        name,{mean:Math.round(ms/Math.max(1,this.samples)*100)/100,max:Math.round(this.max[name]*100)/100}
      ]));
    }
  } : null;
  Te.frameProfile=frameProfile;
  const Ps = Ts.rect,
    ma = rawDelta => {
      const T=Math.min(rawDelta,.05)*(getPreferences().calmScene?.5:1);
      frameProfile?.start();
      Te.collision?.beginFrame();Te.collision?.refresh();
      t.info.reset(), Qe += T, $.uTime.value = Qe, Be.active || f.sample(rawDelta);
      const be = z.get("time");
      let Ye = (z.get("timeTarget") - be + 1) % 1;
      if (Ye > 5e-4) {
        const dt = Math.min(Ye, T * (.04 + Ye * .25));
        z.set("time", (be + dt) % 1);
      }
      if (!es.driving) if (z.get("phase") === "intro") {
        ts += T;
        // the clock is the film's own when it plays, so the lines and the title stay on its cuts
        const clock = opening.mode === "film" ? (opening.playing ? opening.time() : 0) : ts;
        if (opening.mode === "live" && !liveDone) {
          const cut = cutAt(LIVE_CUTS, clock % liveLength), shot = LIVE_CUTS[cut.index], pose = shotPose(shot, cut.u, (x, zz) => p.heightAt(x, zz) + .03);
          cut.index !== introCut && (introCut = cut.index, document.body.classList.remove("cut"), void document.body.offsetWidth, document.body.classList.add("cut"));
          a.position.set(...pose.cam), a.lookAt(...pose.look), a.fov = pose.fov, a.updateProjectionMatrix();
          introOwnsTime && (z.set("time", shot.time), z.set("timeTarget", shot.time));
        } else {
          // over Durbar Square, drifting round: what the film fades into
          a.position.copy(introPose(1, ts * 1.4)), a.lookAt(He);
        }
        if (!introShown) {
          const li = introLines.findIndex(([s0, s1]) => clock >= s0 && clock < s1);
          li !== introLine && (introLine = li, li < 0 ? introCaption.classList.remove("on") : (introCaption.textContent = introLines[li][2], introCaption.classList.remove("on"), void introCaption.offsetWidth, introCaption.classList.add("on")));
          (clock >= introTitleAt || opening.mode === "none") && showIntro();
        }
      } else w.update(T);
      u.street = !!w.walkMode;
      { // street lamps become real lights around you at night (added the first time you are on foot after dark)
        const lowView = a.position.y - p.heightAt(a.position.x, a.position.z) < 1.5;
        if (!xe.lampLights && lowView && $.uNight.value > .05) xe.lampLights = createLampLights(Ar, s, f.profile?.shadows ? 6 : 3);
        xe.lampLights?.update(T, a.position, [...xe.zones.values()].map(zo => zo.userData.lamps || []), $.uNight.value, lowView);
      }
      // ambient occlusion sized for what you are looking at: ~2.6 m from the air, ~40 cm on foot
      if (Xe.streetAO !== u.street) Xe.streetAO = u.street, Xe.updateGtaoMaterial(u.street ? { radius: .033, distanceExponent: 1, thickness: .08 } : { radius: .22, distanceExponent: 1.4, thickness: .6 }), Xe.blendIntensity = u.street ? .7 : .85;
      const me = w.controls.target,
        Ft = w.altitude(),
        Vt = u.update(T, me);
      streetFurniture?.update(T);
      { // finishing pass and glow: on foot, a stronger grade, a light street haze and bloom that catches lamps, signs and sunlit walls
        const sm = u.streetMix || 0, nt = $.uNight.value, gu = gradePass.uniforms;
        gu.uStreet.value = sm, gu.uNight.value = nt, gu.uAspect.value = innerWidth / innerHeight;
        Wt.threshold = ue.lerp(1.8, ue.lerp(1.15, .8, nt), sm), Wt.strength = ue.lerp(.38, ue.lerp(.24, .6, nt), sm), Wt.radius = ue.lerp(.5, .65, sm);
        s.fog.density += sm * (.009 + .004 * nt);
      }
      frameProfile?.mark("environmentCamera");
      x.update(T, me, Ft);
      const Qs = x.zoneAt(me);
      Qs !== pa && (pa = Qs, z.emit("zone:current", Qs && Qs.url ? Qs : {
        name: "Kathmandu Valley"
      })), k.update(T, me, Ft, Vt.night), b.update(s.fog.color, k.level);
      for (const [dt, $a] of [["dashain", () => P.update(T, Qe, me)], ["indra", () => we.update(T, Qe, me)], ["pashupati", () => ye.update(T, Qe, me, z.get("time"))], ["shivaratri", () => Pe.update(T, Qe, me)], ["sites", () => Me.update(T, Qe, me)], ["tihar", () => je.update(T, Qe, me)], ["holi", () => L.update(T, Qe, me)], ["sindoor", () => te.update(T, Qe, me)]]) try {
        $a();
      } catch (Xa) {
        Mt.warned?.[dt] || ((Mt.warned || (Mt.warned = {}))[dt] = 1, console.error(dt, Xa));
      }
      frameProfile?.mark("streamingFestivals");
      const Ys = k.level,
        Va = ue.lerp(1, .4, Vt.night) * (1 - .25 * Ys);
      K.focus=me, K.viewer=a.position, K.streetLevel=!!w.walkMode, K.setDensity(Va), Q.setDensity(ue.lerp(1, .35, Vt.night) * (1 - .55 * Ys)), K.update(T), Ce.setDensity(Va);
      try {
        Ce.update(T, me, Ft);
      } catch (dt) {
        Mt.warnedRL || (Mt.warnedRL = 1, console.error("roads", dt));
      }
      frameProfile?.mark("traffic");
      Q.setFocus(me);Q.update(T,Qe,a);frameProfile?.mark("pedestrians");
      m.update(a,w.controls.target);v.update(w.controls.target,a);_.update(T,me);ze.update(T,Qe,(1-Vt.night)*(1-Ys));Ve.update(T);Oe.update(T,Vt.day*(1-.6*Ys),.32+.6*Ys,Vt.sunDir,Vt.dusk,a);F.update(T,Qe,a.position);D.update();
      frameProfile?.mark("cityWildlifeLabels");
      const zo = Math.hypot(Math.max(Ps.minX - me.x, 0, me.x - Ps.maxX), Math.max(Ps.minZ - me.z, 0, me.z - Ps.maxZ));
      let Ka = 0;
      for (const dt of F.points) Ka = Math.max(Ka, 1 - Math.min(1, dt.position.distanceTo(me) / 12));
      V.update(T, {
        altitude: Ft,
        cityProx: 1 - Math.min(1, zo / 150),
        templeProx: Ka,
        night: Vt.night,
        traffic: Va
      });placeSounds.update(T, { x: me.x, z: me.z, altitude: Ft });stalls.update(T);samakhusi.update(me);landmarkHeroes.update(me);venueSigns.update(T);busPhalchas.update(T);newRoad.update(T);durbarMarg.update(T);scooter.update(T);decorCull.update(T);frameProfile?.mark("audio");
      // Shadows: redraw every other frame while exploring (the sun barely moves between frames; this halves
      // the shadow pass). Film renders update them every frame so videos stay frame-exact.
      t.shadowMap.autoUpdate = !1, Mt.shadowTick = (Mt.shadowTick || 0) + 1, (Be.active || Mt.shadowTick % 2 === 0) && (t.shadowMap.needsUpdate = !0);
      Wt.enabled || Xe.enabled || Be.active ? Ge.render() : t.render(s,a);
      frameProfile?.mark("render");if(frameProfile)frameProfile.samples++;z.emit("frame");
    },
    Mt = () => {
      const T = as.getDelta();
      (!document.hidden && !Te.contextLost && !es.driving) && ma(T), requestAnimationFrame(Mt);
    };
  if (Mt(), Be.active && (ot("#loader").classList.add("done"), openHeroes(), ot("#intro").hidden = !0, z.set("phase", "film"), D.setVisible(!1), F.group.visible = !1, w.setEnabled(!1), Be.start().catch(T => {
    console.error(T), Be.say(`Film mode failed: ${T.message}`);
  })), addEventListener("resize", () => {
    if (Be.active) {
      Be.w && Be.frameCanvas(Be.aspect);
      return;
    }
    a.aspect = innerWidth / innerHeight, a.updateProjectionMatrix(), t.setSize(innerWidth, innerHeight), Ge.setSize(innerWidth, innerHeight), xe.resize(), je.resize(), we.resize(), ye.resize(), L.resize(), te.resize(), Pe.resize(), Me.resize();
  }), Fe.has("stats")) {
    const T = document.createElement("div");
    T.style.cssText = "position:fixed;left:8px;top:80px;z-index:99;font:11px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 8px;border-radius:6px;pointer-events:none", document.body.appendChild(T);
    let be = 0;
    const et = () => {
      be++;
    };
    z.on("frame", et), setInterval(() => {
      const Ye = t.info;
      T.textContent = `${be} fps · ${Ye.render.calls} calls · ${(Ye.render.triangles / 1e3).toFixed(0)}k tris · ${z.get("quality")}`, be = 0;
    }, 1e3);
  }
  Te.traffic = K, Te.pedestrians = Q, Te.pigeons=ze, Te.weather = k, Te.dashain = P, Te.tihar = je, Te.indra = we, Te.pashupati = ye, Te.holi = L, Te.sindoor = te, Te.shivaratri = Pe, Te.sitesLife = Me, Te.staticPeople = _, window.__ek = Te, Te.THREE_V = Vector3, Te.cityLod = m, Te.himalaya = b, Te.roadLife = Ce;
  const originalMaskBlocked=Q.masks.blocked.bind(Q.masks);Te.collision=new CollisionWorld(m,x,{blocked:originalMaskBlocked,masks:Q.masks.masks},p);Te.collision.refresh();for(const zz of x.zones)zz.state==="loaded"&&zz.root&&Te.collision.addSurfaceSet("zone:"+zz.id,groundTriangles(zz.root,Ar.Vector3));Q.masks.blocked=(px,pz)=>Te.collision.pedestrianBlocked(px,pz);
  Q.collision=Te.collision;ze.collision=Te.collision;Me.collision=Te.collision;ye.collision=Te.collision;w.collision=Te.collision;
  Q.real.ground=(px,pz,ceiling)=>Te.collision.walkHeight(px,pz,ceiling);
  Q.surfaceHeight=(px,pz)=>Te.collision.surfaceHeight(px,pz,p.heightAt(px,pz)+1);xe.surfaceHeight=(px,pz)=>Te.collision.surfaceHeight(px,pz,p.heightAt(px,pz)+.2);xe.refreshHeights();for(const zz of x.zones)if(zz.markings&&zz.markingLanes){s.remove(zz.markings);zz.markings.geometry.dispose();zz.markings=buildLaneMarkings(Ar,zz.markingLanes,(px,pz)=>Te.collision.surfaceHeight(px,pz,p.heightAt(px,pz)+.2));s.add(zz.markings);}w.surfaceHeight=(px,pz)=>Te.collision.surfaceHeight(px,pz);K.surfaceHeight=(px,pz)=>Te.collision.surfaceHeight(px,pz,p.heightAt(px,pz)+1);
  fetch("data/heritage-walk-surfaces.json").then(r=>r.json()).then(data=>Te.collision.loadWalkSurfaces(data.surfaces)).catch(error=>console.warn("Heritage walking data unavailable",error.message));
  fetch("data/walk-surfaces.json").then(r=>r.json()).then(data=>Te.collision.loadSurfaces(data.triangles)).catch(error=>console.warn("Walk surface data unavailable",error.message));
  fetch("data/detailed-colliders.json").then(r=>r.json()).then(data=>Te.collision.loadDetailed(data.colliders)).catch(error=>console.warn("Detailed collision data unavailable",error.message));
  K.masks={masks:Q.masks.masks,hasCoverage:(px,pz)=>!!Te.collision.chunkGrid||Q.masks.masks.some(mask=>px>=mask.x0&&px<mask.x1&&pz>=mask.z0&&pz<mask.z1),blocked:(px,pz,py)=>Te.collision.blocked(px,pz,py??p.heightAt(px,pz)+.035)};
  if(Ce.cars)Ce.cars.masks=K.masks;
  Te.platform=installPlatform(Te,z);
  Te.liveTime=installLiveTime(Te,z);
  whenIdle(()=>Promise.all([import('../photo-mode.js'),import('../share-clip.js')]).then(([pm,sc])=>{Te.photo=pm.installPhotoMode(Te,z);Te.clip=sc.installShareClip(Te,z,Te.photo);}).catch(error=>console.warn("photo tools unavailable",error)));{ // the city-layer blocks where the Samakhusi models stand come out of the city (render and walk collision); the
  // models' own footprints become walk colliders instead
  let done = false; const replace = () => { if (done || !m.H) return; done = true; for (const i of samakhusi.replacedIds(m.H)) { m.H[i * 8 + 2] = 0; m.H[i * 8 + 3] = 0; m.H[i * 8 + 5] = 0; } m.nearCentre?.set(1e9, 1e9); try { Te.collision?.loadDetailed(samakhusi.colliders()); } catch {} try { Te.collision?.loadDetailed(heroColliders((x, z) => p.heightAt(x, z))); } catch {} };
  const sh = m.setHidden.bind(m); m.setHidden = r => { replace(); sh(r); }; replace(); } Te.heroes = landmarkHeroes; Te.areas = { samakhusi, ensure: id => id === "samakhusi" ? samakhusi.ensure() : Promise.resolve(null) };Te.placeSounds=placeSounds;Te.stalls=stalls;Te.venueSigns=venueSigns;Te.busPhalchas=busPhalchas;Te.newRoad=newRoad;Te.scooter=scooter;Te.durbarMarg=durbarMarg;Te.audio=V;
  Te.cityLife=installCityLife(Te,z);
}
od().catch(l => {
  console.error(l);
  let gl = !1;
  try { const c = document.createElement("canvas"); gl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch {}
  ot("#loader-status").textContent = gl ? "Something went wrong while loading the valley. Please refresh." : "This browser cannot show 3D right now. Try Chrome or Safari, turn on hardware acceleration, or open the link on another device.";
});
