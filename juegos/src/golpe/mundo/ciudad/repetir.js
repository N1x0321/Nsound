// Repetir modelos sin gastar: cada molde se construye una vez y se dibuja en todos los sitios cercanos de una sola llamada.
import * as THREE from 'three';
import { scrap, slim } from '../kit.js';
import { reseed } from '../texturas.js';
import { fit } from '../../motor/equipo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const twins = new Map();
/** Copia del material solo para mallas repetidas (mezclarlas obligaría a recompilar en cada fotograma). */
function twin(m) {
  if (twins.has(m)) return twins.get(m);
  const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; if (m.uniforms) c.uniforms = m.uniforms; twins.set(m, c); return c;
}
/** Funde un grupo en una geometría por material. */
function bake(g) {
  g.updateMatrixWorld(true); const by = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), m = o.matrixWorld.clone(); let pre = null, key = o.material.uuid;
    if (o.material.isShaderMaterial) { const e = m.elements; if (Math.abs(e[0] - 1) > 1e-3) { pre = new THREE.Matrix4().extractRotation(m); m.premultiply(pre.clone().invert()); key += Math.round(e[0] * 9) + ',' + Math.round(e[2] * 9); } }
    q.applyMatrix4(m); (by.get(key) || by.set(key, { mat: o.material, pre, list: [] }).get(key)).list.push(q);
  });
  return [...by.values()].map(({ mat, pre, list }) => { const names = list.map((q) => Object.keys(q.attributes)).reduce((a, b) => a.filter((n) => b.includes(n))); for (const q of list) for (const n of Object.keys(q.attributes)) if (!names.includes(n)) q.deleteAttribute(n); const geo = list.length > 1 ? mergeGeometries(list) : list[0]; return [slim(geo), twin(mat), pre]; });
}
export function createRepeater(k, scene) {
  const kinds = new Map(), queue = []; let px = 1e9, pz = 1e9, dirty = false, shown = true, tidy = 0;
  const make = (q) => { const off = new THREE.Group(); k.state.mute = true; reseed(q.key); k.zone(q.build, off); k.state.mute = false; q.parts = bake(off).map(([geo, mat, pre]) => { const m = new THREE.InstancedMesh(geo, mat, q.cap); m.frustumCulled = false; m.count = 0; m.userData.merged = true; m.userData.pre = pre; m.visible = false; scene.add(m); return m; }); };
  const tmp = new THREE.Matrix4();
  const fill = (q, p) => {
    const near = q.list.filter((o) => Math.hypot(o.x - p.x, o.z - p.z) < q.range + (o.r || 0)); q.want = near.length; if (!near.length) { if (q.parts) for (const m of q.parts) m.visible = false; return; }
    if (!q.parts) { if (!queue.includes(q)) queue.push(q); return; }
    if (near.length > q.cap) near.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const n = Math.min(near.length, q.cap); for (const m of q.parts) { for (let i = 0; i < n; i++) m.setMatrixAt(i, m.userData.pre ? tmp.multiplyMatrices(near[i].m, m.userData.pre) : near[i].m); m.count = n; m.instanceMatrix.needsUpdate = true; m.visible = shown || q.mirror; }
  };
  return {
    /** build recibe el grupo; list: [{ m, x, z, r? }]; range: hasta dónde se ve con detalle. */
    add(key, build, list, range, o = {}) { kinds.set(key, { key, build, list, range, cap: Math.min(list.length, o.cap || 160), mirror: o.mirror, parts: null }); },
    /** Construye de golpe lo que se ve al empezar. */
    warm(p) { for (const q of kinds.values()) if (q.list.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < q.range + (o.r || 0))) { if (!q.parts) make(q); } for (const q of kinds.values()) fill(q, p); px = p.x; pz = p.z; queue.length = 0; },
    tick(p, hidden) {
      if (hidden !== !shown) { shown = !hidden; for (const q of kinds.values()) if (q.parts) for (const m of q.parts) m.visible = shown && q.want > 0; }
      if (queue.length) { const q = queue.shift(); make(q); fill(q, p); }
      if ((tidy += 1) > 90) { tidy = 0; const now = performance.now() / 1000; for (const q of kinds.values()) { if (q.want > 0 || !q.parts) { q.used = now; continue; } if (now - (q.used ||= now) > fit.idle) { for (const m of q.parts) scrap(m); q.parts = null; } } }
      if (Math.hypot(p.x - px, p.z - pz) > 5 || dirty) { px = p.x; pz = p.z; dirty = false; for (const q of kinds.values()) fill(q, p); }
    },
    mirror(on) { for (const q of kinds.values()) if (q.parts && !q.mirror) for (const m of q.parts) m.visible = !on && shown && q.want > 0; },
    get pending() { return queue.length; },
  };
}
