// Bodega del Puerto: nave de chapa con portón.
import * as THREE from 'three';
import { byId } from '../datos/edificios.js';
import { flat, sign } from './texturas.js';

export function buildWarehouse(k) {
  const { scene, light, lam, plain, glow, mtx, box } = k;
  { const b = byId.bodega, s = -1, hh = 8.4, m = lam('chapa'); for (const x of [-11.5, 11.5]) box(15, hh - 0, 0.4, m, mtx(b.cx + x * s, hh / 2, b.cz + 0.05), 2); box(8.2, hh - 4.4, 0.4, m, mtx(b.cx, (hh + 4.4) / 2, b.cz + 0.05), 2); for (const x of [-19.1, 19.1]) box(0.3, hh, b.d, m, mtx(b.cx + x, hh / 2, b.cz + b.d / 2), 2); box(38.4, 0.3, b.d, plain(0x24232c, 0.9), mtx(b.cx, hh, b.cz + b.d / 2)); box(38.4, hh, 0.3, m, mtx(b.cx, hh / 2, b.cz + b.d + 0.1), 2);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.5), flat({ map: sign(b.sign, b.neon) })); p.position.set(b.cx, 6.2, b.cz - 0.2); p.rotation.y = Math.PI; scene.add(p); for (const x of [-14, -7, 7, 14]) { light(b.cx + x, 4.4, b.cz - 1.6, 0xffa066, 26); box(1.6, 0.12, 0.3, glow(0xffd9a8, 1.5), mtx(b.cx + x, 5, b.cz - 0.4)); } for (let i = 0; i < 12; i++) box(0.5, 0.5, 0.05, glow(i % 2 ? 0xffb020 : 0x111111, 1), mtx(b.cx - 4.3, 0.25 + i * 0.35, b.cz - 0.18)), box(0.5, 0.5, 0.05, glow(i % 2 ? 0xffb020 : 0x111111, 1), mtx(b.cx + 4.3, 0.25 + i * 0.35, b.cz - 0.18)); }
}
