// Cómo se ve cada botín en su sitio; desaparece al robarlo.
import * as THREE from 'three';
import { byId } from '../datos/edificios.js';
import { OBJECTIVES } from '../datos/botin.js';
import { images } from './imagenes.js';
import { flat, tex } from './texturas.js';
import { OBJ, local } from './objetos/index.js';
import { model, SHOES } from './modelos.js';

const SHAPE = {
  oro(o) { const g = o.p(0xffc83a, 0.18, 1); for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - y; i++) for (const z of [-0.2, 0.2]) o.b(0.24, 0.11, 0.34, g, (i - (3 - y) / 2) * 0.27, 0.58 + y * 0.12, z); o.b(1.3, 0.5, 0.9, o.p(0x23252f, 0.5, 0.4), 0, 0.26, 0); },
  dinero(o) { const c = o.p(0x6fae7a, 0.9), b = o.p(0xf2ead2, 0.9); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) for (let z = 0; z < 3; z++) { o.b(0.2, 0.09, 0.28, c, -0.44 + x * 0.22, 0.56 + y * 0.1, -0.3 + z * 0.3); o.b(0.05, 0.092, 0.282, b, -0.44 + x * 0.22, 0.56 + y * 0.1, -0.3 + z * 0.3); } o.b(1.3, 0.5, 0.95, o.p(0x23252f, 0.5, 0.4), 0, 0.26, 0); },
  motor(o) { OBJ.motor(o); }, caja(o) { OBJ.caja(o); }, sinte(o) { OBJ.piano(o); },
  cuadro(o, k, g) { const f = o.p(0xd0a044, 0.3, 0.9), m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), flat({ map: tex(images.get('cielo')) })); o.b(1.7, 1.1, 0.06, f, 0, 1.25, 0, 0, -0.12); o.add(m, 0, 1.25, 0.05); for (const s of [-0.5, 0.5]) o.b(0.05, 1.5, 0.05, o.p(0x6b4226), s, 0.72, -0.1, 0, 0.1); },
};
/** Objetos pequeños: sobre un pedestal o dentro de una vitrina. */
const SMALL = {
  gema: (o, y) => { for (let i = 0; i < 5; i++) o.put(new THREE.OctahedronGeometry(0.07 + (i === 2 ? 0.06 : 0)), o.g(0x2dff9a, 1.1), o.at(-0.24 + i * 0.12, y + 0.1, (i % 2) * 0.08, i)); },
  reloj: (o, y) => { for (let i = 0; i < 4; i++) { o.t(0.06, 0.016, o.p(0xe0aa3c, 0.2, 1), -0.27 + i * 0.18, y + 0.1, 0); o.c(0.045, 0.045, 0.02, o.g(0xe8f4ff, 0.7), -0.27 + i * 0.18, y + 0.1, 0.01, 18, 1.57); } },
  volante: (o, y) => { o.t(0.19, 0.025, o.p(0x0d0d12, 0.5), 0, y + 0.24, 0, -0.3); for (const a of [0, 2.1, 4.2]) o.b(0.03, 0.18, 0.02, o.p(0xc01828, 0.3, 0.4), Math.sin(a) * 0.09, y + 0.24 + Math.cos(a) * 0.09, 0, 0, -0.3, -a); },
  llaves: (o, y) => { for (let i = 0; i < 6; i++) { o.t(0.03, 0.007, o.p(0xe0aa3c, 0.2, 1), -0.25 + i * 0.1, y + 0.16, 0); o.b(0.014, 0.1, 0.01, o.p(0xd9dde8, 0.2, 0.9), -0.25 + i * 0.1, y + 0.08, 0); } },
  papeles: (o, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) o.b(0.2, 0.014, 0.28, o.p([0xe8dcb8, 0xd0e6d4, 0xe6d0d0][i], 0.9), -0.24 + i * 0.24, y + 0.01 + j * 0.016, 0, j * 0.04); },
  micro: (o, y) => { for (const x of [-0.15, 0.15]) { o.c(0.035, 0.03, 0.18, o.p(0xe0aa3c, 0.2, 1), x, y + 0.14, 0, 16); o.c(0.05, 0.06, 0.04, o.p(0x14141a), x, y + 0.02, 0, 16); } },
  fichas: (o, y) => { for (let i = 0; i < 12; i++) o.c(0.045, 0.045, 0.05 + (i % 4) * 0.05, o.p([0xc01828, 0x1f8a52, 0x22355f, 0xf2efe6][i % 4], 0.4), -0.25 + (i % 6) * 0.1, y + 0.05 + (i % 4) * 0.025, i > 5 ? 0.09 : -0.04, 16); },
  disco: (o, y) => { o.b(0.56, 0.56, 0.03, o.p(0x14121a, 0.4), 0, y + 0.32, 0, 0, -0.12); o.c(0.2, 0.2, 0.02, o.p(0xe8d080, 0.12, 1), 0, y + 0.34, 0.03, 36, 1.45); },
};
export function buildLoot(k) {
  const out = {};
  for (const l of OBJECTIVES) {
    if (!l.shape) continue;
    const b = byId[l.b], y = b.ys[l.lv], ry = b.f === 's' ? 0 : Math.PI;
    out[l.id] = k.zone((g) => {
      const o = local(k, g, l.x, y, l.z, ry, b.neon);
      if (SHAPE[l.shape]) { SHAPE[l.shape](o, k, g); return; }
      const shop = ['snk-1', 'snk-2', 'joy-1', 'joy-2'].includes(l.id); // ya tienen su vitrina en la tienda
      const top = 0.98; if (shop) { const q = new THREE.Group(); g.add(q); }
      const oo = shop ? local(k, g, l.x, y, l.z + (b.f === 's' ? 1.3 : -1.3), ry, b.neon) : o, h = shop ? 0.64 : top;
      if (!shop) { o.r(0.8, 0.94, 0.62, o.p(0x15141f, 0.35, 0.4), 0, 0.47, 0); o.b(0.82, 0.03, 0.64, o.g(b.neon, 1.5), 0, 0.95, 0); }
      if (SHOES.includes(l.shape)) { const s = oo.add(model(l.shape, shop ? 1.5 : 1.7), 0, h, 0, 0.9); k.spin.push((t) => { s.rotation.y = ry + t * 0.6; }); } else SMALL[l.shape](oo, h);
      if (l.need === 'vitrina' && !shop) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.56, 0.6), (k.M.glass2 ||= new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.2, depthWrite: false }))); o.add(m, 0, 1.26, 0); for (const s of [-1, 1]) for (const z of [-1, 1]) o.b(0.015, 0.56, 0.015, o.g(0xffffff, 0.7), s * 0.39, 1.26, z * 0.3); }
    });
    Object.assign(out[l.id].userData, { lv: l.lv, b: l.b, far: 24 });
  }
  return out;
}
