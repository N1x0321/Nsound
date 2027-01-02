// Interiores de todas las plantas: muebles del catálogo, y en las altas también suelo, paredes, techo y ventanas.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { at, BUILDINGS, partOf } from '../datos/edificios.js';
import { FURNITURE } from '../datos/interiores.js';
import { images } from './imagenes.js';
import { flat, noiseSeed, tex, TILE } from './texturas.js';
import { OBJ, local } from './objetos.js';
import { dressRoom } from './detalles.js';

const LOOK = [['madera', 0x8a5a3a], ['concreto', 0x9a98a8], ['ladrillo', 0xa08070], ['marmol', 0xb0b4c8]];
const turn = (b) => (b.f === 's' ? 0 : Math.PI);
const furnish = (k, g, b, lv) => { for (const o of FURNITURE) if (o.b === b.id && o.lv === lv) { const p = at(b, ...o.at); OBJ[o.kind]?.(local(k, g, p.x, b.ys[lv], p.z, turn(b) + (o.rot * Math.PI) / 2, b.neon)); } };

/** Plantas bajas amuebladas (siempre a la vista) y altas (solo cuando estás en ellas). */
export function buildFloors(k) {
  const upper = [];
  BUILDINGS.forEach((b, n) => {
    Object.assign(k.zone((g) => { furnish(k, g, b, 0); dressRoom(k, g, b, 0); }).userData, { lv: 0, b: b.id, far: 24 });
    for (let lv = 1; lv < b.levels.length; lv++) {
      const g = k.zone((group) => {
        const y = b.ys[lv], ry = turn(b), [wall, tone] = LOOK[(n * 2 + lv) % 4], { part } = partOf(b, lv), w = b.in * 2, mid = b.d / 2;
        const on = (x, h, d, r = 0) => { const p = at(b, x, d); return k.mtx(p.x, y + h, p.z, ry + r); }, neon = k.glow(b.neon, 1.6), skin = k.lam(wall), lit = (x, h, d, c, q) => { const p = at(b, x, d); k.light(p.x, y + h, p.z, c, q); };
        // suelo y techo
        const floor = new THREE.MeshStandardMaterial({ map: k.lam((n + lv) % 2 ? 'marmol' : 'tarima').map, color: (n + lv) % 2 ? tone : 0xd8c8b8, roughness: 0.55, metalness: 0 }); k.box(w, 0.2, b.d, floor, on(0, -0.1, mid), 2.6);
        k.box(w, 0.1, b.d, k.plain(0x1b1a24, 0.9), on(0, TALL - 0.25, mid));
        for (const [a, z] of [[0.6, part], [part + 0.4, b.d - 0.5]]) for (const x of [-b.in * 0.55, b.in * 0.55]) { k.box(3, 0.05, 0.14, k.glow(0xfff0dc, 1.2), on(x, TALL - 0.33, (a + z) / 2)); lit(x, TALL - 0.8, (a + z) / 2, new THREE.Color(0xffe2c4).lerp(new THREE.Color(b.neon), 0.22), 26); }
        // paredes
        for (const s of [-1, 1]) { k.box(0.3, TALL - 0.2, b.d, skin, on(s * (b.in + 0.15), TALL / 2 - 0.1, mid), TILE[wall]); k.box(0.05, 0.06, b.d - 1, neon, on(s * (b.in - 0.03), TALL - 0.42, mid)); k.box(0.05, 0.14, b.d - 1, k.plain(0x14131c, 0.6), on(s * (b.in - 0.03), 0.07, mid)); }
        k.box(w, TALL - 0.2, 0.3, skin, on(0, TALL / 2 - 0.1, b.d - 0.3), TILE[wall]); k.box(w, 0.06, 0.05, neon, on(0, TALL - 0.42, b.d - 0.47));
        for (const s of [-1, 1]) { const q = b.in - 0.94; k.box(q, TALL - 0.2, 0.35, skin, on(s * (0.94 + q / 2), TALL / 2 - 0.1, part + 0.17), TILE[wall]); k.box(0.14, 2.75, 0.45, k.plain(0xa67a3c, 0.6, 0.5), on(s * 0.98, 1.37, part + 0.17)); }
        k.box(2, TALL - 2.95, 0.35, skin, on(0, (TALL + 2.55) / 2, part + 0.17), TILE[wall]); k.box(2.1, 0.14, 0.45, k.plain(0xa67a3c, 0.6, 0.5), on(0, 2.78, part + 0.17));
        // ventanal a la calle
        k.box(w, 0.9, 0.3, skin, on(0, 0.45, 0.35), TILE[wall]); k.box(w, 0.5, 0.3, skin, on(0, TALL - 0.5, 0.35), TILE[wall]); for (let i = 0; i <= 6; i++) k.box(0.16, TALL, 0.24, k.plain(0x17161f, 0.4, 0.6), on(-b.in + (i * w) / 6, TALL / 2, 0.35)); k.box(w, 0.08, 0.45, k.plain(0xa67a3c, 0.6, 0.5), on(0, 0.94, 0.42));
        // cuadros
        const art = ['logo-n', 'logo-esmeralda', 'tenis', 'cielo']; for (const [x, d, r] of [[-b.in + 0.04, part + 4.6, 1], [b.in - 0.04, part + 5.6, 3], [b.in - 0.04, 5.2, 3]]) { const name = art[Math.floor(noiseSeed() * 4)], img = images.get(name), a = Math.min(1.9, img.width / img.height), p = at(b, x, d), m = new THREE.Mesh(new THREE.PlaneGeometry(1.3 * a, 1.3), flat({ map: tex(img) })); m.position.set(p.x, y + 2, p.z); m.rotation.y = ry + (r * Math.PI) / 2; group.add(m); k.box(r ? 0.03 : 0, 1.44, 1.3 * a + 0.14, k.plain(0x14131a, 0.4, 0.4), k.mtx(p.x - Math.sin(m.rotation.y) * 0.02, y + 2, p.z - Math.cos(m.rotation.y) * 0.02, ry)); }
        furnish(k, group, b, lv); dressRoom(k, group, b, lv);
      });
      g.visible = false; upper.push({ g, b: b.id, lv });
    }
  });
  return upper;
}
