// Lo lejano no se dibuja, y en los reflejos solo cuenta lo cercano.
import * as THREE from 'three';

export function createCulling(scene, ground, always, low) {
  const fixed = new Set([...always, ground]), cullable = [], ball = new THREE.Box3(), mid = new THREE.Vector3(), siz = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  for (const o of scene.children) { if (fixed.has(o) || o.isLight || o.userData.merged) continue; ball.setFromObject(o); if (ball.isEmpty()) continue; ball.getCenter(mid); ball.getSize(siz); const r = Math.hypot(siz.x, siz.z) / 2; cullable.push({ o, x: mid.x, z: mid.z, r, far: o.userData.car ? 75 : r < 4 ? 85 : 170 }); }
  let cullAt = -1;
  const cull = (t, p) => { if (t >= cullAt && t - cullAt < 0.25) return; cullAt = t; for (const c of cullable) { const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r; c.on = d < c.far; c.near = d < (c.r < 4 ? 26 : 45); c.o.visible = c.on; } };
  if (!low) { const mirror = ground.onBeforeRender; ground.onBeforeRender = (...a) => { for (const c of cullable) c.o.visible = c.on && c.near; mirror.apply(ground, a); for (const c of cullable) c.o.visible = c.on; }; }
  return cull;
}
