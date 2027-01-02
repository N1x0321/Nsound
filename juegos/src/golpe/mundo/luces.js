// De todas las luces de la ciudad solo se encienden las cercanas al jugador.
import * as THREE from 'three';
import { LIGHTS } from './suelo.js';
import { Hash } from '../motor/rejilla.js';

export function createPool(scene) {
  return Array.from({ length: LIGHTS }, () => { const l = new THREE.PointLight(0xffffff, 0, 16, 1.6); scene.add(l); return l; });
}
export function createLighting(pool, lights, gu) {
  const cur = pool.map(() => null), hash = new Hash(); let seen = 0;
  return (dt, p, extra, dark) => {
    for (; seen < lights.length; seen++) hash.add(lights[seen]);
    const list = [...hash.around(p, 34), ...extra].filter((l) => l.y > (p.y || 0) - 1 && (!p.lv || l.y < p.y + 4.6)).map((l) => [Math.hypot(l.x - p.x, l.z - p.z) - (extra.includes(l) ? 12 : 0), l]).sort((a, b) => a[0] - b[0]).slice(0, LIGHTS).map((x) => x[1]);
    const free = []; cur.forEach((l, i) => { if (!list.includes(l)) free.push(i); });
    for (const l of list) if (!cur.includes(l)) { const i = free.shift(); cur[i] = l; pool[i].intensity = 0; }
    pool.forEach((l, i) => { const s = cur[i]; if (!s) return; l.position.set(s.x, s.y, s.z); l.color.copy(s.color); l.intensity += (s.power * 0.42 * (dark && dark(s) ? 0.07 : 1) - l.intensity) * Math.min(1, dt * 7); gu.uLp.value[i].copy(l.position); gu.uLc.value[i].copy(s.color).multiplyScalar(l.intensity * 0.17); });
  };
}
