import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LoadingManager } from 'three';

// All heavy assets resolve against ASSET_BASE so they can move to object storage / a CDN
// (set VITE_ASSET_BASE=https://cdn.example.com/kathmandu/) without code changes.
export const ASSET_BASE = (import.meta.env.VITE_ASSET_BASE || import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

export const manager = new LoadingManager();
const gltf = new GLTFLoader(manager);
gltf.setMeshoptDecoder(MeshoptDecoder);

export function assetUrl(path) {
  return /^https?:/.test(path) ? path : ASSET_BASE + path.replace(/^\//, '');
}

export function loadGLB(path, onProgress) {
  return new Promise((resolve, reject) => gltf.load(assetUrl(path), resolve, onProgress, reject));
}

export async function loadJSON(path) {
  const r = await fetch((import.meta.env.BASE_URL || '/') + path.replace(/^\//, ''), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}
