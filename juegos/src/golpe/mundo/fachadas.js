// Fachadas inventadas: cada local y cada bloque de viviendas tiene su propia arquitectura, con volumen y ventanas vivas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { at, BLOCKS, CLASSIC, FACING } from '../datos/edificios.js';
import { images } from './imagenes.js';
import { flat, noiseSeed, sign, tex, TILE } from './texturas.js';
import { ledPanel, windows } from './ventanas.js';
import { model } from './modelos.js';
import { NUEVAS, useSign } from './ciudad/locales-nuevos.js';

export const KIND = { casa: 0, oficina: 1, club: 2, tienda: 3 };
/** Herramientas en coordenadas de la fachada: x a la derecha, y arriba, z hacia la calle. */
export function tools(k, g, b) {
  const { put, mtx, plain, glow, lam, light, halo, spin } = k;
  const box = (w, h, d, mat, x, y, z, ry = 0, tile = 0) => k.box(w, h, d, mat, mtx(x, y, z, ry), tile);
  const cyl = (r1, r2, h, mat, x, y, z, seg = 20) => k.cyl(r1, r2, h, mat, mtx(x, y, z), seg);
  const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  const lit = b.ghost ? () => {} : (x, y, z, color, power) => { const p = at(b, x, -z); light(p.x, y, p.z, color, power); };
  const rooms = (w, h, x, y, z, o) => add(windows(w, h, { seed: noiseSeed() * 99, ...o }), x, y + h / 2, z);
  const poster = (map, w, h, x, y, z, ry = 0) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat({ map, side: THREE.DoubleSide })), x, y, z, ry);
  return { put, mtx, plain, glow, lam, halo: b.ghost ? () => {} : (x, y, z, c, s, o) => halo(x, y, z, c, s, g, o), spin, box, cyl, add, lit, rooms, poster, neon: glow(b.neon, 1.7), ball: (r, mat, x, y, z) => put(new THREE.SphereGeometry(r, 16, 12), mat, mtx(x, y, z)) };
}
/** Azotea: cubierta, pretil, depósitos, aires y antena. */
export function roof(t, w, d, H, mat) {
  t.box(w, 0.3, d, t.plain(0x1a1924, 0.9), 0, H, -d / 2); t.box(w, 0.7, 0.25, mat, 0, H + 0.4, -0.12); t.box(w, 0.7, 0.25, mat, 0, H + 0.4, -d + 0.12);
  for (const s of [-1, 1]) t.box(0.25, 0.7, d, mat, s * (w / 2 - 0.12), H + 0.4, -d / 2);
  const x = (noiseSeed() - 0.5) * w * 0.5, steel = t.plain(0x8b93a6, 0.5, 0.5);
  t.cyl(1.1, 1.1, 2.2, steel, x, H + 1.7, -d * 0.6); for (const s of [-0.7, 0.7]) t.box(0.12, 0.8, 0.12, steel, x + s, H + 0.4, -d * 0.6);
  for (let i = 0; i < 3; i++) t.box(1.3, 0.9, 1, t.plain(0xa5a9b5, 0.7), -w * 0.3 + i * w * 0.3, H + 0.6, -d * 0.3);
  t.cyl(0.05, 0.08, 5, t.plain(0x22222c), -x, H + 2.6, -d * 0.45, 8); t.halo(-x, H + 5.2, -d * 0.45, 0xff2b3a, 2.4, 0.8);
}
export const shell = (t, w, d, H, mat, tile, y0 = 3.95) => { for (const s of [-1, 1]) t.box(0.3, H - y0, d, mat, s * (w / 2 - 0.15), (H + y0) / 2, -d / 2, 0, tile); t.box(w, H, 0.3, mat, 0, H / 2, -d - 0.1, 0, tile); };
/** Aparato de aire, con su goteo de óxido. */
export const aircon = (t, x, y, z) => { t.box(0.9, 0.62, 0.4, t.plain(0xc2c6d0, 0.7), x, y, z + 0.2); t.put(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 18).rotateX(Math.PI / 2), t.plain(0x3a3d48, 0.6), t.mtx(x - 0.15, y, z + 0.41)); };
export function plantbox(t, x, y, z, w) { t.box(w, 0.22, 0.28, t.plain(0x8a4a2c, 0.9), x, y, z); for (let i = 0; i < w * 4; i++) { const c = [0x2f8a4a, 0x3fa85c, 0x247040, 0xff5a7a, 0xffc83d][Math.floor(noiseSeed() * (i % 3 ? 3 : 5))]; t.put(new THREE.IcosahedronGeometry(0.13 + noiseSeed() * 0.1, 0), t.plain(c, 0.95), t.mtx(x - w / 2 + (i + 0.5) / 4, y + 0.2 + noiseSeed() * 0.14, z + (noiseSeed() - 0.5) * 0.16)); } }

useSign(sign);

// ---------- locales ----------
const STYLE = {
  /** Art déco: aletas doradas, corona escalonada y un gran reloj. */
  banco(t, b) {
    const stone = t.lam('marmol'), gold = t.plain(0xd0a044, 0.28, 0.9), w = b.hw * 2, H = 21;
    t.rooms(w - 1.2, H - 7.4, 0, 7, 0.02, { kind: KIND.oficina, rw: 2.3, rh: 3.5 });
    for (let i = 0; i <= 8; i++) { const x = -b.hw + 0.5 + (i * (w - 1)) / 8; t.box(0.5, H - 6.6, 0.9, stone, x, (H + 6.6) / 2, 0.3, 0, 2.6); t.box(0.1, H - 6, 0.1, gold, x, (H + 7) / 2, 0.8); t.box(0.34, 0.9, 0.34, gold, x, H + 0.9, 0.5); }
    for (let y = 10.3; y < H; y += 3.5) t.box(w - 0.8, 0.5, 0.35, t.plain(0x16303c, 0.5, 0.3), 0, y, 0.1);
    [[16, 1.6], [11, 1.5], [6, 1.4]].forEach(([q, h], i) => { t.box(q, h, 3.4 - i * 0.7, stone, 0, H + 0.8 + i * 1.5, -1.4, 0, 2.6); t.box(q + 0.2, 0.1, 3.5 - i * 0.7, t.neon, 0, H + 1.6 + i * 1.5, -1.4); });
    const face = document.createElement('canvas'); face.width = face.height = 256; const g = face.getContext('2d'), m = tex(face);
    t.poster(m, 3.6, 3.6, 0, H + 3.1, 0.75); t.put(new THREE.TorusGeometry(1.86, 0.12, 10, 48), gold, t.mtx(0, H + 3.1, 0.75)); t.halo(0, H + 3.1, 1, 0x3fd8ff, 9, 0.35);
    let shown = -1; t.spin.push((s) => { const min = Math.floor(s / 6); if (min === shown) return; shown = min; g.fillStyle = '#06121a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#bff2ff'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 114, 128 - Math.cos(a) * 114); g.stroke(); } for (const [a, l, q] of [[(23 + min / 60) / 12, 58, 11], [(min % 60) / 60, 92, 7]]) { g.lineWidth = q; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a * 6.283) * l, 128 - Math.cos(a * 6.283) * l); g.stroke(); } m.needsUpdate = true; });
    for (const x of [-9.3, -7, 7, 9.3]) { t.cyl(0.5, 0.56, 5.6, stone, x, 3.1, 0.9); for (const y of [0.25, 5.8]) t.cyl(0.72, 0.72, 0.4, gold, x, y, 0.9); }
    t.box(w, 0.7, 1.9, stone, 0, 6.3, 0.7, 0, 2.6); return H;
  },
  /** Contenedores apilados y unos tenis gigantes girando en la azotea. */
  contenedores(t, b) {
    const col = [0xff7a2a, 0x1fa6a0, 0xe9e4da, 0x3a4fc0, 0xffc02a, 0xd8344a], skin = (c) => t.lam('cf' + c, { map: 'contenedor', color: c });
    [[-5.4, 4.9, 10.2, 0, 1], [5.5, 4.9, 9.8, 1, 0], [-3.6, 8.5, 12.8, 2, 1], [7.1, 8.5, 6.6, 4, 0], [-6.6, 12.1, 7.4, 3, 0], [3.4, 12.1, 11.4, 5, 1]].forEach(([x, y, w, c, open], i) => {
      const z = [0.9, 0.5, 1.5, 0.7, 0.6, 1.2][i]; // solo asoman a la calle: dentro está el almacén
      if (open) { t.box(w, 0.4, 1, skin(col[c]), x, y + 0.2, z - 0.5, 0, 2); t.box(w, 0.4, 1, skin(col[c]), x, y + 3.3, z - 0.5, 0, 2); for (const s of [-1, 1]) t.box(0.5, 3.5, 1, skin(col[c]), x + s * (w / 2 - 0.25), y + 1.75, z - 0.5, 0, 2); t.rooms(w - 1, 2.7, x, y + 0.4, z - 0.15, { kind: KIND.tienda, rw: 4.4, rh: 2.7, depth: 3.4 }); } else t.box(w, 3.5, 1, skin(col[c]), x, y + 1.75, z - 0.5, 0, 2);
      for (const s of [-1, 1]) for (const v of [0.1, 3.4]) t.box(0.3, 0.3, 0.3, t.plain(0x22222a, 0.5, 0.6), x + s * (w / 2 - 0.1), y + v, z + 0.02);
      t.box(w - 0.6, 0.07, 0.07, t.neon, x, y + 3.55, z + 0.06);
    });
    const shoe = t.add(model('jordan', 17), 0, 16.1, -3.4); t.spin.push((s) => { shoe.rotation.y = s * 0.45; });
    t.cyl(3.4, 3.7, 0.5, t.plain(0x1c1c26, 0.4, 0.5), 0, 15.9, -3.4, 40); t.put(new THREE.TorusGeometry(3.55, 0.09, 8, 60).rotateX(Math.PI / 2), t.neon, t.mtx(0, 16.15, -3.4)); t.lit(0, 20, 3, 0xffd9a8, 60); t.halo(0, 18, -3, 0xff8a2a, 14, 0.22); return 15.6;
  },
  /** Estudio: hormigón, ecualizador gigante y un vinilo que gira. */
  estudio(t, b) {
    const c = t.lam('concreto'), w = b.hw * 2, H = 15.6;
    t.box(w, 1.2, 1.2, c, 0, 6.3, 0.1, 0, 4); t.box(w, 1.3, 0.8, c, 0, H - 0.6, -0.1, 0, 4); for (const s of [-1, 1]) t.box(1, H - 6, 1.3, c, s * (b.hw - 0.5), (H + 6) / 2, 0.1, 0, 4);
    t.add(ledPanel(11.4, 7.4, 30, 20, 0), 4, 10.7, 0.16); t.box(0.9, H - 7, 0.9, c, -2.2, (H + 6.6) / 2, 0, 0, 4);
    t.rooms(6.6, 7.6, -6, 6.9, 0.02, { kind: KIND.oficina, rw: 3.3, rh: 3.8 });
    const disc = new THREE.Group(), black = t.plain(0x0b0b10, 0.25, 0.4); disc.add(new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.16, 64).rotateX(Math.PI / 2), black)); for (const r of [1.5, 1.9, 2.3, 2.7, 3.1]) disc.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 64).translate(0, 0, 0.09), t.plain(0x3a3b4a, 0.3, 0.6)));
    const lab = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), flat({ map: tex(images.get('logo-n')) })); lab.position.z = 0.1; disc.add(lab); t.add(disc, -6, 11, 0.95); t.spin.push((s) => { disc.rotation.z = -s * 1.4; }); t.put(new THREE.TorusGeometry(3.42, 0.08, 8, 64), t.neon, t.mtx(-6, 11, 0.95)); t.box(0.14, 3.6, 0.14, t.plain(0xc9ced9, 0.25, 0.9), -3.5, 12.6, 1.15, 0); t.lit(4, 9, 3, 0x6a8cff, 34); return H;
  },
  /** Entrada del búnker: un almacén viejo y cerrado que no llama la atención. Solo el rayo pequeño lo delata. */
  acceso(t, b) {
    const w = b.hw * 2, H = 9.4, brick = t.lam('ladrillo'), conc = t.lam('concreto'), dark = t.plain(0x15151a, 0.9), rust = t.plain(0x6a4028, 0.85, 0.2), steel = t.plain(0x3a3f4a, 0.5, 0.6), wood = t.plain(0x6a5238, 0.95);
    for (const s of [-1, 1]) { t.box(b.hw - 3.7, 4.4, 0.4, conc, s * ((b.hw + 3.7) / 2), 2.2, -0.1, 0, 4); t.box(0.34, 4.5, 0.5, rust, s * 3.86, 2.25, 0); for (let i = 0; i < 10; i++) t.box(0.36, 0.2, 0.52, t.plain(i % 2 ? 0xc89a1c : 0x1a1a20, 0.8), s * 3.86, 0.2 + i * 0.2, 0); }
    t.box(8.1, 0.5, 0.6, rust, 0, 4.4, 0.05); t.box(w, H - 4.5, 0.4, brick, 0, (H + 4.5) / 2, -0.1, 0, 2.4); t.box(w, 0.3, 0.6, conc, 0, 4.75, 0.02, 0, 4); t.box(w, 0.35, 0.7, conc, 0, H - 0.2, 0, 0, 4);
    // ventanas tapiadas con tablones
    for (const x of [-7.8, -4.7, 4.7, 7.8]) { t.box(1.7, 2, 0.1, dark, x, 6.9, 0.08); t.box(1.9, 0.14, 0.3, conc, x, 5.84, 0.14, 0, 4); for (let i = 0; i < 4; i++) { const p = t.box(1.9, 0.24, 0.05, wood, x, 6.2 + i * 0.46, 0.17); void p; } t.put(new THREE.BoxGeometry(2.2, 0.2, 0.05), wood, t.mtx(x, 6.9, 0.21, 0, 0, x > 0 ? 0.5 : -0.5)); }
    // letrero pintado y medio borrado
    const c = document.createElement('canvas'); c.width = 768; c.height = 220; const g = c.getContext('2d'); g.fillStyle = '#3a3a40'; g.fillRect(0, 0, 768, 220); g.strokeStyle = '#8a8478'; g.lineWidth = 8; g.strokeRect(12, 12, 744, 196); g.fillStyle = '#c9c0ac'; g.textAlign = 'center'; g.font = '800 92px "Chakra Petch", sans-serif'; g.fillText('ALMACÉN 82', 384, 112); g.font = '600 40px "Chakra Petch", sans-serif'; g.fillText('CERRADO · PROHIBIDO EL PASO', 384, 176); g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,52,28,${0.1 + (i % 5) * 0.05})`; g.fillRect((i * 173) % 760, (i * 37) % 120, 3 + (i % 9), 50 + ((i * 29) % 90)); }
    t.box(5.4, 1.66, 0.1, rust, 0, 6.95, 0.16); t.poster(tex(c), 5.2, 1.5, 0, 6.95, 0.23);
    // puerta de servicio, farol, cámara, teclado, bajante y un rayo discreto
    t.box(1.1, 2.3, 0.1, steel, 7.4, 1.15, 0.16); t.box(0.3, 0.3, 0.04, t.plain(0xc8a030, 0.7), 7.4, 1.7, 0.22); t.box(0.06, 0.2, 0.06, t.plain(0x9aa3b5, 0.3, 0.9), 7.0, 1.1, 0.24); for (const x of [-9.9, 9.9]) { t.cyl(0.08, 0.08, H, rust, x, H / 2, 0.24, 10); }
    for (const s of [-1, 1]) { t.box(0.3, 0.16, 0.5, steel, s * 5, 4.25, 0.35); t.box(0.34, 0.1, 0.34, t.glow(0xffb870, 1.3), s * 5, 4.14, 0.48); t.lit(s * 5, 3.6, 2, 0xffb070, 11); }
    t.box(0.16, 0.16, 0.34, t.plain(0xd8dce6, 0.4), -4.4, 4.9, 0.4); t.box(0.06, 0.06, 0.02, t.glow(0xff2b3a, 1.8), -4.4, 4.9, 0.58); t.box(0.22, 0.34, 0.08, steel, 4.4, 1.4, 0.22); t.box(0.14, 0.06, 0.02, t.glow(0x3ddc84, 1.6), 4.4, 1.5, 0.27);
    { const s = new THREE.Shape(); [[0.3, 1.1], [-0.6, -0.2], [0, -0.2], [-0.4, -1.2], [0.7, 0.2], [0.1, 0.2], [0.6, 1.1]].forEach(([x, y], i) => (i ? s.lineTo(x * 0.3, y * 0.3) : s.moveTo(x * 0.3, y * 0.3))); const m = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); t.put(m, t.glow(0x7c9cff, 1.7), t.mtx(-7.4, 1.9, 0.12)); }
    return H;
  },
  /** After: caja negra con olas de luz y altavoces a los lados. */
  after(t, b) {
    const w = b.hw * 2, H = 13.4, black = t.plain(0x0e0c14, 0.4, 0.5); t.box(w, H - 6.6, 0.3, black, 0, (H + 6.6) / 2, -0.15); t.add(ledPanel(12.6, 6, 42, 20, 1), 0, 9.9, 0.06); t.box(13, 0.16, 0.16, t.neon, 0, 13, 0.1); t.box(13, 0.16, 0.16, t.neon, 0, 6.8, 0.1);
    for (const s of [-1, 1]) for (const [y, r] of [[8, 1.25], [10.7, 1.25], [12.6, 0.55]]) { const x = s * 8.5; t.put(new THREE.TorusGeometry(r, 0.14, 10, 40), t.neon, t.mtx(x, y, 0.15)); t.put(new THREE.ConeGeometry(r, 0.6, 36, 1, true).rotateX(-Math.PI / 2), t.plain(0x26242f, 0.6), t.mtx(x, y, -0.1)); const cone = t.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 20, 14), black), x, y, 0); t.spin.push((q) => { cone.position.z = Math.max(0, Math.sin(q * 9.6)) ** 6 * 0.16; }); }
    t.lit(0, 8, 4, 0xff3fc0, 40); return H;
  },
  /** Casino: arcos dorados, marquesina de bombillas y la ruleta. */
  casino(t, b) {
    const w = b.hw * 2, H = 16.4, red = t.plain(0x6e1020, 0.55, 0.1), gold = t.plain(0xe0aa3c, 0.25, 0.9); t.box(w, H - 6.4, 0.3, red, 0, (H + 6.4) / 2, -0.2);
    for (const x of [-8.3, -5, 5, 8.3]) for (const y of [7.4, 11.6]) { t.rooms(2.1, 2.9, x, y, 0.02, { kind: KIND.club, rw: 2.1, rh: 2.9 }); t.put(new THREE.TorusGeometry(1.1, 0.14, 8, 24, Math.PI), gold, t.mtx(x, y + 2.8, 0.1)); for (const s of [-1, 1]) t.box(0.2, 2.9, 0.3, gold, x + s * 1.1, y + 1.45, 0.1); t.box(2.7, 0.2, 0.6, gold, x, y, 0.2); }
    const wheel = new THREE.Group(); for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(2.7, 4, (i / 18) * 6.283, 6.283 / 18), flat({ color: i === 0 ? 0x1f9a5a : i % 2 ? 0xc01828 : 0x14121a })); wheel.add(s); } wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.24, 30).rotateX(Math.PI / 2), gold), new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.17, 10, 50), gold)); t.add(wheel, 0, 11, 0.35); t.spin.push((q) => { wheel.rotation.z = q * 0.5; });
    const ring = ledPanel(21, 0.7, 42, 1, 2, 0xffd070); t.add(ring, 0, 6.75, 1.35); t.box(w, 0.95, 1.3, gold, 0, 6.75, 0.65); t.add(ledPanel(21, 0.6, 42, 1, 2, 0xffd070), 0, H - 0.1, 0.1);
    [['A', '♠', -0.2, -3.6], ['K', '♥', 0.16, 3.7]].forEach(([n, s, r, x]) => { const c = document.createElement('canvas'); c.width = 128; c.height = 180; const g = c.getContext('2d'); g.fillStyle = '#f8f4ea'; g.beginPath(); g.roundRect(2, 2, 124, 176, 14); g.fill(); g.fillStyle = s === '♥' ? '#c01828' : '#15121c'; g.textAlign = 'center'; g.font = 'bold 92px serif'; g.fillText(s, 64, 122); g.font = 'bold 34px serif'; g.fillText(n, 24, 38); const m = t.poster(tex(c), 1.5, 2.1, x, 14.6, 0.5); m.rotation.z = r; });
    for (const x of [-9.4, 9.4]) for (let i = 0; i < 9; i++) t.cyl(0.62, 0.62, 0.22, t.plain([0xc01828, 0xf2efe6, 0x1f8a52, 0x22355f][i % 4], 0.5), x, 0.12 + i * 0.24, 1.3, 28);
    t.lit(0, 8, 4, 0xffc050, 44); return H;
  },
  /** Casa colonial: balcones de madera con flores, teja y una esmeralda arriba. */
  colonial(t, b) {
    const w = b.hw * 2, H = 13.2; t.box(w, H - 6.4, 0.3, t.plain(0x8f9a8c, 0.95), 0, (H + 6.4) / 2, -0.2); balconies(t, w, 7, H, 0x1d6b4c, 3.5);
    t.put(new THREE.CylinderGeometry(0.1, 2.3, 2.4, 3, 1).rotateY(Math.PI / 2).scale(1, 1, 1), t.plain(0x8a3a22, 0.9), t.mtx(0, H + 0.9, -1.2)); tiles(t, w, H);
    const gem = t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 1.1, 8).translate(0, 1.35, 0), new THREE.MeshStandardMaterial({ color: 0x1fd07a, emissive: 0x0a7a44, emissiveIntensity: 1.4, roughness: 0.1, metalness: 0.3, flatShading: true })), 0, H + 1.9, 0); gem.add(new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.9, 8).rotateX(Math.PI).translate(0, -0.15, 0), gem.material)); t.spin.push((q) => { gem.rotation.y = q * 0.7; gem.position.y = H + 2.2 + Math.sin(q * 1.4) * 0.15; }); t.halo(0, H + 2.7, 0.5, 0x35e59a, 9, 0.4); t.lit(0, 9, 5, 0x8affc0, 14); return H;
  },
  /** Torre de cristal: trece plantas con balcones verdes. */
  torre(t, b) {
    const w = b.hw * 2, H = 44, metal = t.plain(0x1b1a28, 0.35, 0.7); t.rooms(w - 0.4, H - 6.8, 0, 6.6, 0.02, { kind: KIND.casa, rw: 3.4, rh: 3.38, depth: 5 });
    for (let i = 0; i <= 11; i++) { const y = 6.6 + i * 3.38; t.box(w + 0.3, 0.22, 0.9, metal, 0, y, 0.25); if (i % 2 === 0) t.box(w + 0.34, 0.05, 0.06, t.neon, 0, y + 0.12, 0.7); if (i < 11) { const x = (i % 3 - 1) * 6.4; t.box(5, 0.16, 1.7, metal, x, y + 0.06, 1); t.box(5, 0.85, 0.05, t.plain(0x8fa6d8, 0.1, 0.6), x, y + 0.55, 1.85); plantbox(t, x - 1.3, y + 0.28, 1.5, 1.8); } }
    for (const s of [-1, 1]) { t.box(0.5, H - 4, 1, metal, s * (b.hw - 0.1), (H + 4) / 2, 0.1); t.box(0.08, H - 4, 0.08, t.neon, s * (b.hw - 0.1), (H + 4) / 2, 0.64); }
    t.put(new RoundedBoxGeometry(9, 3.4, 0.6, 2, 0.1), metal, t.mtx(0, H + 2, 0)); t.poster(sign(['77'], 0xb86bff), 8.4, 1.6 * 2, 0, H + 2, 0.34); t.halo(0, H + 2, 1, 0xb86bff, 16, 0.3); t.lit(0, 8, 4, 0xc79bff, 26); return H;
  },
};
export function balconies(t, w, y0, H, wood, rh) {
  const n = Math.max(2, Math.round(w / 3.6)), rows = Math.max(1, Math.floor((H - y0 + 0.4) / rh)), timber = t.plain(wood, 0.7);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n, y = y0 + j * rh; t.rooms(1.5, 2.3, x, y + 0.1, 0.01, { kind: KIND.casa, rw: 1.5, rh: 2.3 });
    for (const s of [-1, 1]) { t.box(0.62, 2.3, 0.08, timber, x + s * 1.1, y + 1.25, 0.08); t.box(0.1, 2.5, 0.16, timber, x + s * 0.78, y + 1.25, 0.05); } t.box(1.8, 0.16, 0.2, timber, x, y + 2.5, 0.06);
    t.box(2.5, 0.12, 0.95, timber, x, y, 0.45); t.box(2.5, 0.08, 0.08, timber, x, y + 0.95, 0.88); for (let q = -6; q <= 6; q++) t.box(0.05, 0.9, 0.05, timber, x + q * 0.2, y + 0.5, 0.88); if ((i + j) % 2 === 0) plantbox(t, x, y + 0.98, 1, 2.1);
  }
}
export const tiles = (t, w, H) => { for (let i = 0; i < w * 2.2; i++) t.put(new THREE.CylinderGeometry(0.2, 0.2, 2.1, 7, 1, true).rotateX(1.12), t.plain(i % 3 ? 0xa84a2c : 0x8c3a22, 0.95), t.mtx(-w / 2 + (i + 0.5) / 2.2, H + 0.35, 0.35)); };

// ---------- viviendas ----------
const HOUSE = {
  ladrillo(t, w, H, n) { t.rooms(w - 0.5, H - 4.4, 0, 4.4, 0, { rw: 2.9, rh: (H - 4.4) / n, kind: 0 }); const brick = t.lam('ladrillo'), cols = Math.round((w - 0.5) / 2.9), step = (w - 0.5) / cols; for (let i = 0; i <= cols; i++) t.box(1.15, H - 4.2, 0.45, brick, -w / 2 + 0.25 + i * step, (H + 4.2) / 2, 0.05, 0, 2); for (let j = 0; j <= n; j++) t.box(w, 1.1, 0.5, brick, 0, 4.5 + (j * (H - 4.4)) / n, 0.06, 0, 2); const iron = t.plain(0x1c1c24, 0.5, 0.6), x = w * 0.22; for (let j = 0; j < n; j++) { const y = 5.3 + (j * (H - 4.4)) / n; t.box(3.4, 0.07, 1.1, iron, x, y, 0.85); t.box(3.4, 0.05, 0.05, iron, x, y + 0.95, 1.38); for (let q = 0; q < 9; q++) t.box(0.04, 0.95, 0.04, iron, x - 1.65 + q * 0.41, y + 0.48, 1.38); if (j < n - 1) { const st = new THREE.BoxGeometry(0.6, 0.06, Math.hypot(3, (H - 4.4) / n)); t.put(st.rotateX(Math.PI / 2 - Math.atan2(3, (H - 4.4) / n)).rotateY(Math.PI / 2), iron, t.mtx(x, y + (H - 4.4) / n / 2, 1)); } } },
  brutal(t, w, H, n) { const c = t.lam('concreto'), rh = (H - 4.4) / n; t.rooms(w - 0.4, H - 4.4, 0, 4.4, -0.5, { rw: 3.3, rh, kind: noiseSeed() > 0.5 ? 1 : 0 }); for (let j = 0; j <= n; j++) t.box(w, 0.9, 1.5, c, 0, 4.6 + j * rh, 0.1, 0, 4); const cols = Math.round(w / 3.3); for (let i = 0; i <= cols; i++) t.box(0.4, H - 4.4, 1.3, c, -w / 2 + 0.2 + (i * (w - 0.4)) / cols, (H + 4.4) / 2, 0.05, 0, 4); for (let j = 0; j < n; j++) plantbox(t, (j % 2 ? 1 : -1) * w * 0.24, 5.2 + j * rh, 0.7, 2.4); },
  cristal(t, w, H, n) { const rh = (H - 4.4) / n, m = t.plain(0x23243a, 0.35, 0.7); t.rooms(w - 0.3, H - 4.4, 0, 4.4, 0.02, { rw: 2.6, rh, kind: 1 }); for (let j = 0; j <= n; j++) t.box(w + 0.1, 0.26, 0.4, m, 0, 4.5 + j * rh, 0.1); const cols = Math.round(w / 1.3); for (let i = 0; i <= cols; i++) t.box(0.07, H - 4.4, 0.3, m, -w / 2 + (i * w) / cols, (H + 4.4) / 2, 0.12); for (const s of [-1, 1]) t.box(0.08, H - 1, 0.08, t.neon, s * (w / 2 - 0.06), H / 2, 0.34); },
  colonial(t, w, H) { t.box(w, H - 4, 0.3, t.plain([0xb0a288, 0xa8664c, 0x66897c, 0xb08c42][Math.floor(noiseSeed() * 4)], 0.92), 0, (H + 4) / 2, -0.2); balconies(t, w, 4.9, H, [0x7a3b22, 0x1f5a6a, 0x2f6b45][Math.floor(noiseSeed() * 3)], 3.3); tiles(t, w, H); },
};
function block(k, b) { k.zone((g) => { g.position.set(b.cx, 0, b.cz); g.rotation.y = FACING[b.f]; houseModel(k, g, b); }); }
/** Un bloque de viviendas con su negocio, en coordenadas de su fachada. */
export function houseModel(k, g, b) {
    const t = tools(k, g, b), w = b.hw * 2, rh = b.style === 'colonial' ? 3.3 : 3.2, H = 4.4 + b.floors * rh + 0.3, wall = t.lam('ventanas');
    HOUSE[b.style](t, w, H, b.floors); shell(t, w, b.d, H, wall, TILE.ventanas, 0); roof(t, w, b.d, H, t.plain(0x3a3845, 0.9));
    // negocio de abajo: escaparate, puerta, toldo y letrero
    t.rooms(w - 3.4, 2.7, -1, 0.5, 0.02, { kind: KIND.tienda, rw: 3.6, rh: 2.7, depth: 5 }); t.box(w, 0.5, 0.5, t.plain(0x2a2833, 0.8), 0, 0.25, 0.05); t.box(w, 1, 0.5, t.plain(0x1c1b26, 0.7), 0, 3.7, 0.05); for (const s of [-1, 1]) t.box(0.5, 4.2, 0.6, t.plain(0x2a2833, 0.8), s * (w / 2 - 0.25), 2.1, 0.05);
    t.box(1.5, 2.9, 0.12, t.plain(0x3a2418, 0.6), w / 2 - 1.5, 1.6, 0.1); t.box(0.9, 1.3, 0.14, t.glow(0xffd9a0, 0.8), w / 2 - 1.5, 2, 0.12); t.box(0.06, 0.4, 0.1, t.plain(0xd9a84a, 0.3, 0.9), w / 2 - 2, 1.4, 0.22);
    if (!b.ghost) t.poster(sign([b.sign], b.neon), Math.min(w - 2, 8.6), 1.36, -0.4, 4, 0.36);
    for (let i = 0; i < (w - 3) * 2; i++) { const a = new THREE.BoxGeometry(0.5, 0.05, 1.5).rotateX(0.38); t.put(a, t.plain(i % 2 ? 0xf0ece0 : b.neon, 0.9), t.mtx(-w / 2 + 0.85 + i * 0.5, 3.1, 0.95)); }
    for (let i = 0; i < 3; i++) aircon(t, (noiseSeed() - 0.5) * (w - 2), 6 + i * rh, b.style === 'brutal' ? 0.8 : 0.3);
    t.lit(0, 3, 2.4, b.neon, 15); t.lit(-2, 2.4, 2, 0xffdcae, 14);
}

/** Fachadas de todos los locales inventados y de los bloques de viviendas. */
export function buildFacades(k) { for (const b of CLASSIC) facade(k, b); for (const b of BLOCKS) block(k, b); }
export function facade(k, b, parent) {
    const make = STYLE[b.style] || NUEVAS[b.style];
    if (!make) return;
    k.zone((g) => {
      g.position.set(b.cx, 0, b.cz); g.rotation.y = b.f === 's' ? 0 : Math.PI;
      const t = tools(k, g, b), w = b.hw * 2, side = b.style === 'colonial' ? t.plain(0x6f766c, 0.95) : t.lam('ventanas'), H = make(t, b);
      shell(t, w, b.d, H, side, TILE.ventanas); roof(t, w, b.d, H, t.plain(0x2c2a38, 0.9));
      if (b.hatch) return;
      const out = ['banco', 'casino', 'contenedores'].includes(b.style) ? 1 : 0; // el letrero sale por delante de columnas y contenedores
      const frame = t.plain(b.style === 'colonial' ? 0x3a4a40 : 0x17161f, 0.6, 0.2); for (const s of [-1, 1]) { t.box(b.hw - b.open, 4.4, 0.5, frame, s * ((b.hw + b.open) / 2), 2.2, 0.06); t.box(0.1, 3.9, 0.1, t.neon, s * (b.open + 0.1), 1.95, 0.34); }
      t.box(w, 0.6, 0.9, frame, 0, 4.2, 0.2); t.box(b.open * 2, 0.08, 0.16, t.glow(0xffffff, 1.5), 0, 3.88, 0.5); if (b.style !== 'hotel') { t.box(13.6, 2.5, 0.25, t.plain(0x0c0c14, 0.5), 0, 5.55, 0.62 + out); t.poster(sign(b.sign, b.neon), 13.2, 2.24, 0, 5.55, 0.78 + out); } t.halo(0, 5.4, 1.6, b.neon, 15, 0.14);
      for (const x of [-5, 5]) t.lit(x, 3.4, 2.4, new THREE.Color(0xffffff).lerp(new THREE.Color(b.neon), 0.6), 19);
    }, parent);
}
