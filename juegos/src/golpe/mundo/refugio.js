// Interior vivo del HQ: rincón de los perros y pantallas con el reproductor de Nsound.
import * as THREE from 'three';
import { byId } from '../datos/edificios.js';
import { PETS } from '../datos/refugio.js';
import { canvasOf, tex, flat } from './texturas.js';
import { images } from './imagenes.js';

export function buildPets(k) {
  const { light, plain, glow, put, mtx, box, cyl } = k;
  PETS.beds.forEach((q, i) => { const c = plain(i ? 0x2f5fe0 : 0xd8283c, 0.85); put(new THREE.TorusGeometry(0.66, 0.17, 14, 36).rotateX(Math.PI / 2).scale(1, 0.72, 0.85), c, mtx(q.x, 0.12, q.z)); cyl(0.6, 0.6, 0.12, plain(0xa89f96, 0.95), mtx(q.x, 0.1, q.z), 28); box(0.22, 0.05, 0.02, plain(0xffffff, 0.8), mtx(q.x, 0.13, q.z - 0.71)); light(q.x, 2.2, q.z, i ? 0x7f9fff : 0xff8f9f, 4); });
  PETS.bowls.forEach((q, i) => { cyl(0.2, 0.26, 0.16, plain(i ? 0x2f7be0 : 0xd8283c, 0.4), mtx(q.x, 0.08, q.z), 24); cyl(0.17, 0.17, 0.02, i ? glow(0x6fc8ff, 0.7) : plain(0x8a5a2c, 0.95), mtx(q.x, 0.165, q.z), 20); if (!i) for (let k = 0; k < 16; k++) put(new THREE.SphereGeometry(0.03, 6, 5), plain(0xa8703a, 0.95), mtx(q.x + Math.cos(k * 2.4) * 0.035 * Math.sqrt(k), 0.185, q.z + Math.sin(k * 2.4) * 0.035 * Math.sqrt(k))); });
  box(1.9, 0.02, 0.8, plain(0x22222e, 0.9), mtx(PETS.bowls[0].x / 2 + PETS.bowls[1].x / 2, 0.015, PETS.bowls[0].z));
}

export function buildScreens(k) {
  const { scene, spin } = k;
  const tv = canvasOf(768, 222), tg = tv.getContext('2d'), tvTex = tex(tv), tvMat = flat({ map: tvTex });
  for (const [id, x, y, d, w, h] of [['hq', 0, 4.15, 31.42, 8.4, 2.43]]) { const b = byId[id], s = b.f === 's' ? 1 : -1, p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tvMat); p.position.set(b.cx + x * s, y, b.cz - d * s); p.rotation.y = s > 0 ? 0 : Math.PI; scene.add(p); }
  let tvAt = -1;
  const drawTv = (t) => {
    if (t - tvAt < 0.1 && t >= tvAt) return;
    tvAt = t; const l = tg.createLinearGradient(0, 0, 768, 0); l.addColorStop(0, '#101a3a'); l.addColorStop(1, '#3a0f1e'); tg.fillStyle = l; tg.fillRect(0, 0, 768, 222);
    for (let i = 0; i < 48; i++) { const v = (0.3 + 0.7 * Math.abs(Math.sin(t * 5.6 + i * 0.9) * Math.sin(t * 2.1 + i * 0.37))) * 100; tg.fillStyle = `hsl(${225 + i * 2.7},85%,58%)`; tg.fillRect(8 + i * 15.8, 214 - v, 11, v); }
    tg.drawImage(images.get('logo-n'), 18, 14, 92, 92); tg.fillStyle = '#fff'; tg.font = '700 40px "Chakra Petch", sans-serif'; tg.fillText('Medianoche en el HQ', 130, 56); tg.font = '600 24px "Chakra Petch", sans-serif'; tg.fillStyle = '#c9cbe6'; tg.fillText('Nsound · sonando ahora', 130, 92); tvTex.needsUpdate = true;
  };
  spin.push(drawTv);
}
/** Plataforma giratoria de exhibición en el centro del HQ. */
export function buildStage(k) {
  const { plain, glow, put, mtx, cyl, light } = k, b = byId.hq, x = b.cx, z = b.cz + 18.4;
  cyl(3.15, 3.25, 0.05, plain(0x15161c, 0.3, 0.6), mtx(x, 0.026, z), 64); put(new THREE.TorusGeometry(3.2, 0.03, 8, 90).rotateX(Math.PI / 2), glow(0x4a7bff, 2), mtx(x, 0.05, z)); put(new THREE.TorusGeometry(2.9, 0.012, 6, 90).rotateX(Math.PI / 2), glow(0xff2f4f, 2), mtx(x, 0.054, z));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; put(new THREE.BoxGeometry(0.3, 0.006, 0.02), plain(0x5a606c, 0.3, 0.8), mtx(x + Math.cos(a) * 3.04, 0.053, z + Math.sin(a) * 3.04, -a)); } light(x, 3.1, z, 0xdfe6ff, 15);
}
