// Puertas de verdad: marco, hoja con sus cuarterones, manilla y bisagras. Se abren al acercarse alguien.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { at, byId } from '../datos/edificios.js';
import { DOORS, ENTRANCES } from '../datos/planos.js';
import { local } from './objetos/index.js';
import { glassMat } from './objetos/salon.js';

const GOLD = 0xc79a4a, STEEL = 0x9aa3b5;
/** Hojas por acabado, en coordenadas de la hoja: x de 0 a w desde la bisagra. */
const LEAF = {
  madera(o, w, h) { const c = 0x6a4228; o.w(w, h, 0.045, 'nogal', w / 2, h / 2, 0, 0, c, 0.45); for (const s of [-1, 1]) for (const [y, q] of [[0.52, 0.74], [1.52, 0.98]]) { o.w(w - 0.24, q, 0.012, 'nogal', w / 2, y, s * 0.026, 0, 0x55341f, 0.5); o.w(w - 0.34, q - 0.1, 0.02, 'nogal', w / 2, y, s * 0.026, 0, c, 0.4); } handle(o, w, GOLD); },
  noble(o, w, h) { const c = 0x3a2416; o.w(w, h, 0.055, 'nogal', w / 2, h / 2, 0, 0, c, 0.32); for (const s of [-1, 1]) for (const [y, q] of [[0.42, 0.56], [1.02, 0.5], [1.74, 0.78]]) { o.b(w - 0.2, q, 0.006, o.p(GOLD, 0.3, 0.85), w / 2, y, s * 0.03); o.w(w - 0.23, q - 0.03, 0.02, 'nogal', w / 2, y, s * 0.032, 0, c, 0.35); } o.b(w, 0.16, 0.06, o.p(GOLD, 0.3, 0.85), w / 2, 0.09, 0); handle(o, w, GOLD, true); },
  negra(o, w, h) { o.b(w, h, 0.05, o.p(0x15151b, 0.35, 0.4), w / 2, h / 2, 0); for (const s of [-1, 1]) { o.b(0.014, h - 0.3, 0.01, o.g(o.neon, 1.8), w - 0.2, h / 2, s * 0.027); o.b(w - 0.34, 0.008, 0.01, o.p(0x2a2a34, 0.3, 0.6), w / 2 - 0.1, h * 0.35, s * 0.027); o.b(w - 0.34, 0.008, 0.01, o.p(0x2a2a34, 0.3, 0.6), w / 2 - 0.1, h * 0.65, s * 0.027); } handle(o, w, 0x3a3a44, true); },
  servicio(o, w, h) { o.b(w, h, 0.05, o.p(0x5a6272, 0.45, 0.5), w / 2, h / 2, 0); for (const s of [-1, 1]) { o.b(w, 0.28, 0.006, o.p(0x9aa0ac, 0.3, 0.85), w / 2, 0.16, s * 0.027); o.b(0.18, 0.5, 0.008, o.p(0x1d2a34, 0.06, 0.4), w / 2 + 0.1, 1.62, s * 0.027); for (const [a, c, d, e] of [[0.22, 0.02, 0, 0.26], [0.22, 0.02, 0, -0.26], [0.02, 0.54, 0.1, 0], [0.02, 0.54, -0.1, 0]]) o.b(a, c, 0.014, o.p(0x3a3f4a, 0.4, 0.6), w / 2 + 0.1 + d, 1.62 + e, s * 0.028); o.b(0.22, 0.06, 0.006, o.p(0xd8a418, 0.6), w / 2 - 0.12, 1.28, s * 0.027); } handle(o, w, STEEL); },
  acustica(o, w, h) { o.b(w, h, 0.09, o.p(0x1d1a24, 0.8), w / 2, h / 2, 0); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) o.r(w / 2 - 0.07, h / 4 - 0.07, 0.05, o.m('cuero', 0x3a2a4a, 0.6), w * 0.27 + i * w * 0.46, 0.3 + j * (h / 4), s * 0.05, 0, 0, 0.02); handle(o, w, STEEL, true); },
  cristal(o, w, h) { glazed(o, w, h, 0x3a3f4c, 0.055); o.b(w - 0.1, 0.24, 0.016, o.p(0xe8f0f4, 0.6), w / 2, 1.2, 0); },
  vidrio(o, w, h) { glazed(o, w, h, 0x1a1a22, 0.07); for (const s of [-1, 1]) { o.c(0.016, 0.016, 1.1, o.p(0xd8dce6, 0.12, 0.95), w - 0.15, 1.2, s * 0.07, 12); for (const y of [0.75, 1.65]) o.c(0.01, 0.01, 0.07, o.p(0xd8dce6, 0.12, 0.95), w - 0.15, y, s * 0.04, 8, Math.PI / 2); } },
  porton(o, w, h) { o.w(w, h, 0.07, 'chapa', w / 2, h / 2, 0, 0, 0xa8683a, 0.6, 0.3); for (const y of [0.1, h / 2, h - 0.1]) for (const s of [-1, 1]) o.b(w, 0.14, 0.02, o.p(0x3a2a24, 0.5, 0.5), w / 2, y, s * 0.045); for (const s of [-1, 1]) o.b(Math.hypot(w, h / 2) - 0.3, 0.1, 0.018, o.p(0x3a2a24, 0.5, 0.5), w / 2, h * 0.27, s * 0.046, 0, 0, Math.atan2(h / 2, w)); handle(o, w, 0x23252e, true); },
};
function handle(o, w, color, pull) { const m = o.p(color, 0.2, 0.9); for (const s of [-1, 1]) { if (pull) { o.c(0.014, 0.014, 0.5, m, w - 0.11, 1.1, s * 0.075, 10); for (const y of [0.9, 1.3]) o.c(0.009, 0.009, 0.06, m, w - 0.11, y, s * 0.045, 8, Math.PI / 2); } else { o.b(0.045, 0.2, 0.01, m, w - 0.09, 1.05, s * 0.03); o.c(0.01, 0.01, 0.05, m, w - 0.09, 1.08, s * 0.05, 8, Math.PI / 2); o.b(0.13, 0.02, 0.018, m, w - 0.145, 1.08, s * 0.075); } } for (const y of [0.25, 1.1, 1.95]) o.c(0.014, 0.014, 0.1, o.p(0x6a707c, 0.3, 0.8), 0.005, y, 0, 8); }
function glazed(o, w, h, c, q) { const m = o.p(c, 0.35, 0.7); for (const x of [q / 2, w - q / 2]) o.b(q, h, 0.05, m, x, h / 2, 0); o.b(w, q, 0.05, m, w / 2, h - q / 2, 0); o.b(w, 0.2, 0.05, m, w / 2, 0.1, 0); o.add(new THREE.Mesh(new THREE.BoxGeometry(w - q * 2, h - 0.2 - q, 0.012), glassMat()), w / 2, (h + 0.2 - q) / 2, 0); }

/** Crea las puertas de una planta dentro de su grupo. Devuelve cómo se mueven. */
export function buildDoors(k, g, id, lv) {
  const b = byId[id], y = b.ys[lv], side = b.f === 's' ? 0 : Math.PI, list = [];
  const all = [...DOORS.filter((q) => q.b === id && q.lv === lv), ...(lv ? [] : ENTRANCES.filter((e) => e.b === id && e.look !== 'compuerta').map((e) => ({ ...e, d: 0.21, axis: 'x', street: true })))];
  for (const q of all) {
    const turn = side + (q.axis === 'd' ? Math.PI / 2 : 0), p = at(b, q.x, q.d), o = local(k, g, p.x, y, p.z, turn, b.neon), h = q.look === 'vidrio' ? 2.7 : q.look === 'porton' ? 3.1 : 2.2, deep = q.street ? 0.24 : q.hw > 0.6 || Math.abs(q.d - (b.part || 8.4) - 0.17) < 0.1 ? 0.42 : 0.22;
    const c = q.look === 'noble' ? o.p(GOLD, 0.32, 0.85) : q.look === 'madera' ? o.m('nogal', 0x55341f, 0.45) : q.look === 'vidrio' || q.look === 'negra' ? o.p(0x1a1a22, 0.35, 0.6) : o.p(0x3a3f4a, 0.45, 0.6);
    for (const s of [-1, 1]) o.b(0.1, h + 0.05, deep, c, s * (q.hw + 0.05), h / 2, 0); o.b(q.hw * 2 + 0.2, 0.1, deep, c, 0, h + 0.05, 0); o.b(q.hw * 2, 0.014, deep, o.p(0x8a8e98, 0.3, 0.8), 0, 0.022, 0);
    if (!q.street) o.b(q.hw * 2 + 0.1, (lv ? TALL - 0.28 : TALL) - h - 0.1, deep - 0.16, o.m('yeso', 0x8a8a92, 0.9), 0, (h + 0.1 + (lv ? TALL - 0.28 : TALL)) / 2, 0);
    const two = q.hw > 0.7, w = two ? q.hw - 0.004 : q.hw * 2 - 0.008, leaves = (two ? [-1, 1] : [-1]).map((s) => {
      const hinge = new THREE.Group(), body = k.zone((z) => LEAF[q.look]({ ...local(k, z, 0, 0, 0, 0, b.neon) }, w, h - 0.01), hinge); body.rotation.y = s > 0 ? Math.PI : 0; const m = o.at(s * q.hw, 0.012, 0); m.decompose(hinge.position, hinge.quaternion, hinge.scale); hinge.userData.base = turn; hinge.rotation.set(0, turn, 0); g.add(hinge); return { hinge, s };
    });
    list.push({ b: id, lv, x: p.x, z: p.z, nx: Math.sin(turn), nz: Math.cos(turn), hw: q.hw, leaves, a: 0, base: turn, back: !q.street && !lv && q.hw > 0.5 && Math.abs(q.d - (b.part || 0) - 0.17) < 0.1, street: !!q.street });
  }
  return list;
}
/** Abre hacia el lado contrario de quien llega y se cierra sola. */
export function moveDoors(doors, dt, p, people, locked) {
  for (const d of doors) {
    if (d.lv !== (p.lv || 0) || Math.abs(d.x - p.x) > 26 || Math.abs(d.z - p.z) > 26) continue;
    const reach = d.hw + 1.25; let near = null;
    if (!(d.back && locked?.(d.b))) { if (Math.hypot(d.x - p.x, d.z - p.z) < reach) near = p; else for (const n of people) if ((n.lv || 0) === d.lv && n.state !== 'dead' && Math.abs(n.x - d.x) < 1.3 && Math.abs(n.z - d.z) < 1.3) { near = n; break; } }
    if (near && !d.open) d.way = (near.x - d.x) * d.nx + (near.z - d.z) * d.nz > 0 ? 1 : -1;
    d.open = !!near; const want = near ? 1.55 : 0; if (Math.abs(d.a - want) < 0.002) continue;
    d.a += (want - d.a) * Math.min(1, dt * 6.5); for (const { hinge, s } of d.leaves) hinge.rotation.y = d.base - s * d.a * (d.way || 1);
  }
}
