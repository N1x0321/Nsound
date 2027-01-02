// Calle: farolas, plantas, señales, edificios vecinos y coches de escape.
import * as THREE from 'three';
import { S, ROADS } from '../datos/ciudad.js';
import { rectOf, RELIEF } from '../datos/edificios.js';
import { VANS, PLANTS, LAMPS } from '../datos/muebles.js';
import { flat, TILE } from './texturas.js';
import { PIEZAS } from './imagenes.js';

export function buildStreet(k) {
  const { scene, light, halo, lam, plain, glow, mtx, box, cyl, piece, pieceMat, geos, spin } = k;
  for (const f of RELIEF) { const m = piece(f.piece); m.position.set(f.cx, 0, f.cz); m.rotation.y = f.f === 's' ? 0 : Math.PI; scene.add(m); const r = rectOf(f, f.side < 0 ? -f.w : 0, f.side < 0 ? 0 : f.w, 1.6, f.d); box(r.w - 0.3, 12.4, r.d, lam('ventanas'), mtx(r.x + r.w / 2, 6.2, r.z + r.d / 2), TILE.ventanas); }
  const pole = plain(0x1b1b24, 0.5, 0.6);
  for (const [x, z] of LAMPS) { const toX = ROADS.v.some((v) => Math.abs(x - v - 5) < 7) && !ROADS.h.some((v) => Math.abs(z - v - 5) < 7), s = toX ? (ROADS.v.some((v) => x < v + 5 && x > v - 3) ? 1 : -1) : ROADS.h.some((v) => z < v + 5 && z > v - 3) ? 1 : -1; cyl(0.07, 0.1, 5.2, pole, mtx(x, 2.6, z), 8); box(toX ? 1.5 : 0.1, 0.1, toX ? 0.1 : 1.5, pole, mtx(x + (toX ? s * 0.7 : 0), 5.2, z + (toX ? 0 : s * 0.7))); box(toX ? 0.9 : 0.24, 0.06, toX ? 0.24 : 0.9, glow(0xe8ecff, 1.8), mtx(x + (toX ? s * 1.1 : 0), 5.12, z + (toX ? 0 : s * 1.1))); halo(x + (toX ? s * 1.1 : 0), 5, z + (toX ? 0 : s * 1.1), 0xbfcaff, 2.6, scene, 0.5); light(x + (toX ? s * 1.1 : 0), 4.9, z + (toX ? 0 : s * 1.1), 0xcfd6ff, 30); }
  // plantas: dos planos cruzados
  const plants = [];
  for (const [n, x, z] of PLANTS) { const src = PIEZAS[n], zz = src.z0 || 20, w = (src.u[1] - src.u[0]) * src.K * zz * S, h = (src.v[1] - src.v[0]) * 0.5625 * src.K * zz * S; const m = new THREE.Mesh((geos.get('pl' + n) || geos.set('pl' + n, new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.05, 0)).get('pl' + n)), pieceMat(n)); m.position.set(x, 0, z); scene.add(m); plants.push(m); }
  for (const [x, z] of [[54.4, 38.8], [67.6, 51.8], [126.4, 94.8], [139.6, 107.8]]) { const p = PIEZAS.pare, h = (p.v[1] - p.v[0]) * 0.5625 * p.K * 15.6 * S, w = (p.u[1] - p.u[0]) * p.K * 15.6 * S, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), pieceMat('pare')); m.position.set(x, 0, z); scene.add(m); plants.push(m); }

  // coches de escape: aro verde y luz para encontrarlos
  for (const v of VANS) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.7, 40).rotateX(-Math.PI / 2), flat({ color: 0x3ddc84, transparent: true, opacity: 0.85, depthWrite: false })); ring.position.set(v.x, 0.05, v.z); scene.add(ring);
    spin.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); });
    light(v.x, 2, v.z, 0x3ddc84, 22); box(4, 0.03, 0.08, glow(0x3ddc84, 1.6), mtx(v.x + 3.4, 0.12, v.z - 0.95)); box(4, 0.03, 0.08, glow(0x3ddc84, 1.6), mtx(v.x + 3.4, 0.12, v.z + 0.95)); halo(v.x + 3.4, 0.3, v.z, 0x3ddc84, 6, scene, 0.22);
  }
  return plants;
}
