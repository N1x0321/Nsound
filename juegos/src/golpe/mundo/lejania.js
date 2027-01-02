// Lo lejano no se dibuja, y en los reflejos solo cuenta lo cercano.
import * as THREE from 'three';

export function createCulling(scene, ground, always, low, garage, floors, city) {
  const fixed = new Set([...always, ground]), cullable = [], ball = new THREE.Box3(), mid = new THREE.Vector3(), siz = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  for (const o of scene.children) { if (fixed.has(o) || o.isLight || o.userData.merged || o.userData.car) continue; ball.setFromObject(o); if (ball.isEmpty()) continue; ball.getCenter(mid); ball.getSize(siz); const r = Math.hypot(siz.x, siz.z) / 2; cullable.push({ o, x: mid.x, z: mid.z, r, far: o.userData.far || (r < 4 ? 70 : 140), lv: o.userData.lv, b: o.userData.b }); }
  let cullAt = -1, up = false, who = {};
  const cull = (t, p) => { who = p; if (t >= cullAt && t - cullAt < 0.2 && up === p.lv > 0) return; cullAt = t; up = p.lv > 0; for (const c of cullable) { const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r; c.on = d < c.far && !c.o.userData.gone && (c.lv === undefined || (c.lv ? c.lv === p.lv && c.b === p.b : !p.lv)); c.near = c.lv === undefined && d < (c.r < 4 ? 26 : 45); c.o.visible = c.on; } };
  if (!low) { const mirror = ground.onBeforeRender; ground.onBeforeRender = (...a) => { if (up) return; for (const c of cullable) c.o.visible = c.on && c.near; garage.mirror(true); city.mirror(true); floors.mirror(true, who); mirror.apply(ground, a); floors.mirror(false, who); city.mirror(false); garage.mirror(false); for (const c of cullable) c.o.visible = c.on; }; }
  return cull;
}
