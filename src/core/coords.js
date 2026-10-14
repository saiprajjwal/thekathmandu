import * as THREE from 'three';

// Same mapping as the Blender project: 1 unit = 12 m, origin Maju Dega at (0, 1.9).
// Blender is Z-up (x east, y north); three.js is Y-up, so three = (x, z, -y).
export const ORIGIN = { lat: 27.70426, lon: 85.30617, yOffset: 1.9, metresPerUnit: 12 };

export function geoToBlender(lat, lon) {
  return [(lon - ORIGIN.lon) * 98560 / 12, (lat - ORIGIN.lat) * 110900 / 12 + ORIGIN.yOffset];
}

export function blenderToThree(x, y, z = 0, out = new THREE.Vector3()) {
  return out.set(x, z, -y);
}

export function geoToThree(lat, lon, h = 0, out = new THREE.Vector3()) {
  const [x, y] = geoToBlender(lat, lon);
  return out.set(x, h, -y);
}

/** bbox_blender [x0,y0,x1,y1] -> three-space XZ rect {minX,maxX,minZ,maxZ} */
export function blenderRectToThree([x0, y0, x1, y1]) {
  return { minX: x0, maxX: x1, minZ: -y1, maxZ: -y0 };
}

export const UNIT_METRES = ORIGIN.metresPerUnit;
