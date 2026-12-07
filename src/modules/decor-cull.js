// Street decoration (shop signs, falchas, stalls, flags, the Durbar Marg avenue, Pipal Bot) is made of many small
// meshes. Each is only worth drawing within a few hundred metres: further off it is a few pixels, and every
// mesh costs a draw call. This hides what is far from the camera, checked a few times a second.

// Where an object is, for distance: the centre of its bounding sphere in world space (instanced meshes and
// groups included), worked out once and kept.
export function anchorOf(o, THREE) {
  if (o.userData.cullAt) return o.userData.cullAt;
  let at = null;
  if (o.isInstancedMesh) { o.computeBoundingSphere?.(); if (o.boundingSphere) at = { x: o.boundingSphere.center.x, y: o.boundingSphere.center.y, z: o.boundingSphere.center.z, r: o.boundingSphere.radius }; }
  if (!at) {
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    if (!isFinite(c.x)) return null;
    at = { x: c.x, y: c.y, z: c.z, r: Math.hypot(s.x, s.z) / 2 };
  }
  return (o.userData.cullAt = at);
}

export const farFor = (at, cam, range) => Math.hypot(cam.x - at.x, cam.z - at.z) - at.r > range || cam.y - at.y > range * 1.4;

export function installDecorCull({ THREE, camera, groups }) {
  let timer = 0;
  return {
    update(dt = .016) {
      if ((timer -= dt) > 0) return;
      timer = .3;
      const cam = camera.position;
      for (const { group, range } of groups()) {
        if (!group) continue;
        for (const o of group.children) {
          if (o.userData.keepVisible) continue;
          const at = anchorOf(o, THREE); if (!at) continue;
          const show = !farFor(at, cam, range);
          if (o.visible !== show) o.visible = show;
        }
      }
    },
  };
}
