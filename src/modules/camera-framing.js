// Good views when a place is opened: the camera goes where nothing stands between it and the place.
// Line of sight is tested against the collision world (city buildings, detailed site colliders): points
// along the sight line that fall inside a building block the view. The preferred angle is tried first,
// then angles either side of it, then a little higher.
export const DEG = Math.PI / 180;

// The same pose the camera rig uses: azimuth in degrees from north, elevation in degrees above the horizon.
export function pose(target, distance, elevation, azimuth) {
  const e = elevation * DEG, a = azimuth * DEG;
  return { x: target.x + Math.sin(a) * Math.cos(e) * distance, y: target.y + Math.sin(e) * distance, z: target.z - Math.cos(a) * Math.cos(e) * distance };
}

// How much of the sight line from the place to the camera is blocked (0 = clear), skipping the place itself.
export function blockedShare(world, target, cam, { skip = .18, samples = 28, lift = .12 } = {}) {
  let hit = 0, n = 0;
  for (let i = 1; i <= samples; i++) {
    const f = skip + (1 - skip) * i / samples;
    const x = target.x + (cam.x - target.x) * f, y = target.y + lift + (cam.y - target.y - lift) * f, z = target.z + (cam.z - target.z) * f;
    n++; if (world.blocked(x, z, y)) hit++;
  }
  return hit / n;
}

export function bestView(world, target, { distance, elevation = 30, azimuth = 200, maxElevation = 62 } = {}) {
  if (!world?.blocked) return { distance, elevation, azimuth, clear: null };
  let best = null;
  const angles = [0, 25, -25, 50, -50, 80, -80, 115, -115, 150, -150, 180];
  for (let e = elevation; e <= maxElevation; e += 12) {
    for (const da of angles) {
      const a = ((azimuth + da) % 360 + 360) % 360, cam = pose(target, distance, e, a);
      const share = blockedShare(world, target, cam);
      // a small cost for straying from the chosen angle and for climbing, so a clear preferred view wins
      const cost = share * 10 + Math.abs(da) / 180 * .6 + (e - elevation) / 30 * .5;
      if (!best || cost < best.cost) best = { distance, elevation: e, azimuth: a, clear: share === 0, cost };
      if (share === 0 && da === 0) return best;
    }
    if (best?.clear) return best;
  }
  return best;
}
