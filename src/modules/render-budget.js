// Keeping the valley smooth on every device.
// 1. adaptiveProfile: when frames stay slow, step down a whole quality profile (high → balanced → mobile → lite).
// 2. nextPixelRatio: between those steps, trim or restore the render resolution a little at a time, which
//    costs far less than a profile change and is invisible at the small steps it takes.
export const PROFILE_ORDER = ['high', 'balanced', 'mobile', 'lite'];

export function adaptiveProfile(samples, current, userChosen = false) {
  if (userChosen || samples.length < 60) return current;
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  // below ~32 fps, or below ~26 fps on the mobile profile (phones run at 30 happily)
  const slow = current === 'mobile' ? 1 / 26 : 1 / 32;
  if (mean > slow) { const i = PROFILE_ORDER.indexOf(current); return i >= 0 && i < PROFILE_ORDER.length - 1 ? PROFILE_ORDER[i + 1] : current; }
  return current;
}

// Resolution scale for the next window of frames. `mean` is the mean frame time in seconds.
export function nextPixelRatio(current, mean, { min = .6, max = 1, step = .1, up = .05 } = {}) {
  let next = current;
  if (mean > 1 / 30) next = current - step;            // under 30 fps: trim
  else if (mean < 1 / 52) next = current + up;         // comfortably over 50 fps: restore slowly
  next = Math.round(Math.min(max, Math.max(min, next)) * 100) / 100;
  return next;
}

// The cheapest acceptable resolution for a device: tiny screens at high pixel density can drop further.
export function minPixelRatio(profileRatio, dpr = 1) { return Math.round(Math.max(.5, Math.min(profileRatio, dpr) * .6) * 100) / 100; }
