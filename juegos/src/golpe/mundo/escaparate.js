// Lo que se vende, en tres dimensiones: armas pieza a pieza, chaleco, taladro, mochila, ganzúas, botiquín y pañuelos. Nada de dibujos planos.
import * as THREE from 'three';
import { FINISHES } from '../datos/tienda.js';
import { bags, bandana } from '../personajes/equipo.js';
import { local } from './objetos/index.js';
import { model } from './modelos.js';
import { canvasOf, tex } from './texturas.js';

const X = Math.PI / 2;
/** Materiales de un acabado. */
const dye = (o, id) => { const f = FINISHES[id] || FINISHES.fabrica, r = f.shine ?? 0.34, m = f.shine ? 0.95 : 0.6; return { metal: o.p(f.metal, r, m), dark: o.p(f.dark, 0.45, 0.5), grip: o.p(f.grip, 0.75, 0.1), wood: f.glow || id === 'cromo' ? o.p(f.wood, 0.5, 0.3) : o.m('nogal', f.wood, 0.45), glow: f.glow ? o.g(f.glow, 1.9) : null, bolt: o.p(0x9aa3b5, 0.25, 0.9) }; };
/** Pieza recortada con canto biselado, de perfil. */
function cut(o, pts, deep, mat, x = 0, y = 0, z = 0) { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); o.put(new THREE.ExtrudeGeometry(s, { depth: deep - 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.015, bevelSegments: 2 }).translate(0, 0, -deep / 2 + 0.015), mat, o.at(x, y, z)); }
const tube = (o, r, len, mat, x, y, z = 0, n = 22) => o.c(r, r, len, mat, x, y, z, n, 0, X);
const sight = (o, c, x, y) => { o.b(0.03, 0.06, 0.05, c.dark, x, y, 0); o.s(0.011, o.g(0x6dffa8, 1.8), x + 0.016, y + 0.02, 0); };
const rail = (o, c, x0, x1, y, w = 0.1) => { o.b(x1 - x0, 0.03, w, c.dark, (x0 + x1) / 2, y, 0); for (let x = x0 + 0.03; x < x1; x += 0.055) o.b(0.026, 0.02, w + 0.006, c.metal, x, y + 0.02, 0); };
const trigger = (o, c, x, y) => { o.t(0.085, 0.014, c.dark, x, y, 0); o.b(0.022, 0.085, 0.03, c.bolt, x + 0.01, y + 0.01, 0, 0, 0, 0.25); };
const gripOf = (o, c, x, y, h = 0.42, mat = c.grip) => { cut(o, [[-0.11, 0], [0.11, 0], [0.2, -h], [-0.02, -h]], 0.14, mat, x, y); for (let i = 0; i < 6; i++) o.b(0.2, 0.008, 0.146, c.dark, x + 0.03 + i * 0.012, y - 0.07 - i * (h / 7), 0, 0, 0, -0.1); };
const line = (o, c, x0, x1, y, w = 0.15) => { if (c.glow) for (const s of [-1, 1]) o.b(x1 - x0, 0.014, 0.006, c.glow, (x0 + x1) / 2, y, (s * w) / 2); };
const optic = (o, c, x, y, len = 0.34) => { for (const q of [-0.1, 0.1]) { o.b(0.04, 0.08, 0.07, c.dark, x + q, y - 0.05, 0); o.c(0.066, 0.066, 0.03, c.dark, x + q, y + 0.02, 0, 18, 0, X); } tube(o, 0.05, len, c.dark, x, y + 0.02); tube(o, 0.068, 0.09, c.dark, x - len / 2, y + 0.02); tube(o, 0.06, 0.07, c.dark, x + len / 2, y + 0.02); tube(o, 0.056, 0.006, o.p(0x3a78d8, 0.04, 0.9), x - len / 2 - 0.046, y + 0.02); o.c(0.024, 0.024, 0.05, c.bolt, x, y + 0.08, 0, 12); };

/** Armas de perfil, con el cañón hacia la izquierda. */
const GUN = {
  pistola(o, c) {
    cut(o, [[-0.52, 0], [0.5, 0], [0.5, 0.15], [0.44, 0.18], [-0.52, 0.18]], 0.16, c.metal, 0, 0.42); for (let i = 0; i < 8; i++) o.b(0.012, 0.13, 0.166, c.dark, 0.26 + i * 0.026, 0.51, 0, 0, 0, 0.12); o.b(0.2, 0.07, 0.012, c.dark, 0.02, 0.54, 0.08);
    cut(o, [[-0.46, 0], [0.5, 0], [0.56, 0.1], [-0.46, 0.1]], 0.14, c.dark, 0, 0.32); tube(o, 0.045, 0.1, c.bolt, -0.57, 0.52); tube(o, 0.088, 0.74, o.p(0x101116, 0.5, 0.4), -0.98, 0.52); for (const x of [-0.66, -0.98, -1.3]) tube(o, 0.093, 0.025, c.metal, x, 0.52); tube(o, 0.04, 0.01, o.p(0x000000, 1), -1.353, 0.52);
    trigger(o, c, 0.1, 0.25); gripOf(o, c, 0.36, 0.34, 0.5); cut(o, [[0, 0], [0.26, 0], [0.28, -0.05], [0, -0.05]], 0.15, c.dark, 0.33, -0.16); sight(o, c, -0.44, 0.62); sight(o, c, 0.42, 0.62); o.b(0.07, 0.09, 0.04, c.bolt, 0.54, 0.52, 0, 0, 0, -0.5); line(o, c, -0.5, 0.2, 0.46, 0.168);
  },
  revolver(o, c) {
    tube(o, 0.06, 0.78, c.metal, -0.56, 0.52); o.b(0.8, 0.05, 0.07, c.metal, -0.55, 0.6, 0); for (let i = 0; i < 4; i++) o.b(0.1, 0.03, 0.076, c.dark, -0.84 + i * 0.18, 0.578, 0); o.b(0.72, 0.07, 0.07, c.metal, -0.52, 0.43, 0); cut(o, [[-0.2, -0.02], [0.3, -0.02], [0.34, 0.14], [0.2, 0.3], [-0.2, 0.3]], 0.13, c.metal, 0, 0.34);
    o.c(0.145, 0.145, 0.3, c.metal, 0.02, 0.48, 0, 26, 0, X); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.5; tube(o, 0.033, 0.306, c.dark, 0.02, 0.48 + Math.cos(a) * 0.092, Math.sin(a) * 0.092, 12); o.b(0.2, 0.04, 0.03, c.dark, -0.01, 0.48 + Math.cos(a + 0.52) * 0.142, Math.sin(a + 0.52) * 0.142, 0, a + 0.52); }
    trigger(o, c, 0.16, 0.25); cut(o, [[-0.08, 0.02], [0.14, 0.05], [0.32, -0.38], [0.24, -0.47], [0.05, -0.42]], 0.15, c.wood, 0.3, 0.36); o.c(0.025, 0.025, 0.16, c.bolt, 0.42, 0.16, 0, 12, X); cut(o, [[0, 0], [0.05, 0], [0.13, 0.13], [0.06, 0.14]], 0.04, c.bolt, 0.3, 0.6); o.b(0.05, 0.07, 0.025, o.p(0xc8242c, 0.5), -0.9, 0.65, 0); tube(o, 0.034, 0.01, o.p(0x000000, 1), -0.952, 0.52); line(o, c, -0.9, -0.2, 0.43, 0.076);
  },
  smg(o, c) {
    cut(o, [[-0.5, 0], [0.46, 0], [0.5, 0.12], [0.46, 0.25], [-0.5, 0.25]], 0.15, c.metal, 0, 0.36); o.b(0.3, 0.07, 0.012, c.dark, 0, 0.52, 0.078); tube(o, 0.036, 0.34, c.dark, -0.68, 0.5); tube(o, 0.055, 0.1, c.metal, -0.84, 0.5); for (let i = 0; i < 4; i++) o.b(0.03, 0.05, 0.156, c.dark, -0.42 + i * 0.07, 0.47, 0, 0, 0, 0.3); rail(o, c, -0.46, 0.4, 0.63);
    cut(o, [[-0.05, 0], [0.06, 0], [0.05, -0.28], [-0.04, -0.28]], 0.1, c.grip, -0.36, 0.34); trigger(o, c, 0.14, 0.28); gripOf(o, c, 0.3, 0.36, 0.4); cut(o, [[0, 0], [0.14, 0], [0.1, -0.56], [-0.05, -0.56]], 0.1, c.dark, -0.07, 0.36); for (let i = 0; i < 5; i++) o.b(0.13, 0.01, 0.106, c.metal, -0.02 - i * 0.008, 0.24 - i * 0.09, 0);
    for (const y of [0.55, 0.42]) o.b(0.5, 0.03, 0.03, c.bolt, 0.72, y, 0); cut(o, [[0, 0], [0.05, 0], [0.05, 0.28], [0, 0.28]], 0.09, c.dark, 0.95, 0.34); o.b(0.16, 0.02, 0.1, c.dark, -0.02, 0.69, 0); o.b(0.02, 0.13, 0.1, c.dark, -0.08, 0.75, 0); o.b(0.012, 0.1, 0.08, o.p(0x3a78d8, 0.05, 0.8), -0.085, 0.755, 0); o.s(0.012, o.g(0xff3040, 2), -0.07, 0.755, 0); line(o, c, -0.46, 0.42, 0.4, 0.156);
  },
  escopeta(o, c) {
    tube(o, 0.05, 1.16, c.metal, -0.72, 0.56); tube(o, 0.042, 0.98, c.dark, -0.64, 0.45); tube(o, 0.036, 0.01, o.p(0x000000, 1), -1.303, 0.56); o.b(0.06, 0.14, 0.08, c.dark, -1.1, 0.5, 0); o.s(0.016, o.g(0xffd060, 1.6), -1.27, 0.62, 0); cut(o, [[-0.18, 0], [0.34, 0], [0.38, 0.1], [0.3, 0.24], [-0.18, 0.24]], 0.14, c.metal, 0, 0.38); o.b(0.2, 0.08, 0.012, c.dark, 0.02, 0.54, 0.072);
    cut(o, [[-0.24, 0], [0.2, 0], [0.2, 0.13], [-0.24, 0.13]], 0.16, c.wood, -0.5, 0.385); for (let i = 0; i < 9; i++) o.b(0.014, 0.14, 0.17, c.dark, -0.72 + i * 0.05, 0.45, 0); trigger(o, c, 0.2, 0.3); cut(o, [[0, 0.16], [0.2, 0.04], [0.34, 0.03], [1, -0.16], [1, 0.16], [0.34, 0.18], [0, 0.2]], 0.13, c.wood, 0.34, 0.4); o.b(0.05, 0.33, 0.14, o.p(0x15161b, 0.9), 1.37, 0.4, 0);
    for (let i = 0; i < 4; i++) { tube(o, 0.026, 0.11, o.p(0xb8242a, 0.5), 0.02 + i * 0.075, 0.68, 0, 12); } line(o, c, -0.16, 0.3, 0.41, 0.146);
  },
  rifle(o, c, quiet = false) {
    cut(o, [[-0.28, 0], [0.42, 0], [0.46, 0.1], [0.42, 0.24], [-0.28, 0.24]], 0.14, c.metal, 0, 0.38); cut(o, [[-0.62, 0], [0, 0], [0, 0.16], [-0.62, 0.16]], 0.14, c.grip, -0.29, 0.42); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) o.b(0.06, 0.03, 0.01, c.dark, -0.82 + i * 0.09, 0.5, s * 0.073); rail(o, c, -0.88, 0.4, 0.64); tube(o, 0.034, 0.36, c.dark, -1.06, 0.51);
    if (quiet) { tube(o, 0.08, 0.72, o.p(0x0d0e13, 0.5, 0.4), -1.42, 0.51); for (let i = 0; i < 5; i++) tube(o, 0.084, 0.02, c.metal, -1.14 - i * 0.14, 0.51); } else { tube(o, 0.05, 0.15, c.metal, -1.26, 0.51); for (let i = 0; i < 3; i++) o.b(0.02, 0.11, 0.03, c.dark, -1.3 + i * 0.04, 0.51, 0); }
    trigger(o, c, 0.2, 0.3); gripOf(o, c, 0.34, 0.38, 0.42); [[0, 0, 0], [0.02, -0.15, 0.14], [0.07, -0.29, 0.3]].forEach(([x, y, r]) => o.b(0.17, 0.2, 0.1, c.dark, -0.06 - x, 0.3 + y, 0, 0, 0, r)); for (let i = 0; i < 4; i++) o.b(0.178, 0.01, 0.106, c.metal, -0.06 - i * 0.022, 0.3 - i * 0.09, 0, 0, 0, i * 0.08);
    tube(o, 0.04, 0.36, c.dark, 0.62, 0.52); quiet ? (o.b(0.4, 0.03, 0.05, c.bolt, 0.94, 0.55, 0), o.b(0.36, 0.03, 0.05, c.bolt, 0.94, 0.34, 0, 0, 0, 0.12), o.b(0.05, 0.3, 0.1, o.p(0x15161b, 0.9), 1.14, 0.45, 0)) : (cut(o, [[0, 0.02], [0.44, -0.1], [0.46, 0.2], [0.02, 0.18]], 0.12, c.grip, 0.68, 0.42), o.b(0.04, 0.33, 0.13, o.p(0x15161b, 0.9), 1.16, 0.47, 0)); optic(o, c, 0.02, 0.76, quiet ? 0.5 : 0.36); cut(o, [[-0.04, 0], [0.05, 0], [0.04, -0.2], [-0.03, -0.2]], 0.08, c.dark, -0.7, 0.4); line(o, c, -0.26, 0.4, 0.42, 0.146);
  },
  fantasma(o, c) { GUN.rifle(o, c, true); },
};
function shark(w, h) { const c = canvasOf(256, 256), g = c.getContext('2d'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? '#6b4630' : '#3e271a'; g.fillRect(i * 32, j * 32, 32, 32); } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }); }
const GEAR = {
  chaleco(o) {
    const c = o.p(0x23272f, 0.85, 0.05), d = o.p(0x15171d, 0.8, 0.1), s = o.p(0x3a4150, 0.5, 0.5), fabric = [0x15171d, 0x262b34, 0x2c323d].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide })), shell = (a, len, mat, r = 0.43, h = 0.72, y = 0.5) => o.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 26, 1, true, a - len / 2, len).scale(1, 1, 0.62), mat), 0, y, 0);
    for (const a of [0, Math.PI]) { shell(a, 2.1, fabric[0], 0.42); shell(a, 2, fabric[1], 0.45); shell(a, 1.7, fabric[2], 0.48, 0.5, 0.56); } for (const q of [-1, 1]) { for (const e of [-1, 1]) { o.b(0.15, 0.3, 0.05, c, q * 0.23, 0.95, e * 0.2, 0, e * -0.42); o.b(0.155, 0.04, 0.055, s, q * 0.23, 0.88, e * 0.235, 0, e * -0.42); } o.b(0.15, 0.05, 0.3, c, q * 0.23, 1.08, 0); o.b(0.06, 0.2, 0.34, d, q * 0.42, 0.36, 0); }
    for (let i = 0; i < 3; i++) { o.r(0.19, 0.24, 0.09, d, -0.23 + i * 0.23, 0.3, 0.31 - Math.abs(i - 1) * 0.045, (i - 1) * 0.35, 0, 0.03); o.b(0.19, 0.07, 0.1, c, -0.23 + i * 0.23, 0.41, 0.315 - Math.abs(i - 1) * 0.045, (i - 1) * 0.35); } for (let j = 0; j < 3; j++) o.b(0.5, 0.012, 0.02, s, 0, 0.54 + j * 0.07, 0.3); o.b(0.2, 0.1, 0.02, o.g(0x6f9bff, 1.2), 0, 0.77, 0.3);
  },
  taladro(o) {
    const y = o.p(0xe0a81c, 0.45, 0.15), d = o.p(0x17181d, 0.7, 0.2), s = o.p(0xaab2c2, 0.22, 0.95); o.c(0.19, 0.19, 0.6, y, 0.16, 0.66, 0, 26, 0, X); o.c(0.2, 0.2, 0.1, d, 0.47, 0.66, 0, 26, 0, X); for (let i = 0; i < 6; i++) o.b(0.02, 0.05, 0.4, d, 0.3 + i * 0.035, 0.74, 0); o.c(0.13, 0.17, 0.22, d, -0.24, 0.66, 0, 24, 0, X); o.c(0.1, 0.1, 0.2, s, -0.43, 0.66, 0, 18, 0, X); o.c(0.05, 0.05, 0.7, s, -0.86, 0.66, 0, 12, 0, X); for (let i = 0; i < 16; i++) o.b(0.02, 0.13, 0.03, s, -0.55 - i * 0.041, 0.66, 0, 0, i * 0.7); o.put(new THREE.ConeGeometry(0.09, 0.16, 8).rotateZ(X), o.p(0x8fe0ff, 0.05, 0.9), o.at(-1.28, 0.66, 0));
    cut(o, [[-0.12, 0], [0.13, 0], [0.22, -0.5], [0, -0.52]], 0.17, y, 0.14, 0.5); cut(o, [[-0.1, 0], [0.02, 0], [0.1, -0.4], [0, -0.42]], 0.18, d, 0.24, 0.47); o.b(0.05, 0.14, 0.08, o.p(0xc8242c, 0.5), 0.03, 0.4, 0); o.r(0.5, 0.2, 0.28, d, 0.28, -0.1, 0, 0, 0, 0.04); o.b(0.3, 0.05, 0.285, y, 0.28, -0.05, 0); for (let i = 0; i < 3; i++) o.b(0.03, 0.02, 0.006, o.g(0x3ddc84, 1.8), 0.16 + i * 0.05, -0.13, 0.143); o.c(0.035, 0.035, 0.5, d, -0.16, 0.66, 0.24, 14, X); o.s(0.06, y, -0.16, 0.66, 0.5);
  },
  mochila(o) {
    const m = shark(3, 4), d = o.p(0x17181d, 0.7, 0.1), img = bags.mochila; o.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.42, 8, 24).scale(1, 1, 0.56), m), 0, 0.55, 0); o.r(0.66, 0.5, 0.36, d, 0, 0.3, -0.01, 0, 0, 0.08); const box = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.98, 26, 1, true, -0.56, 1.12), new THREE.MeshStandardMaterial({ map: tex(img), transparent: true, alphaTest: 0.4, roughness: 0.5 })); o.add(box, 0, 0.55, -0.39);
    for (const s of [-1, 1]) { o.t(0.24, 0.035, d, s * 0.19, 0.58, -0.2, 0); o.b(0.1, 0.62, 0.05, d, s * 0.19, 0.58, -0.24); o.b(0.04, 0.5, 0.04, o.p(0x8a8f9a, 0.3, 0.9), s * 0.345, 0.5, 0.02); } o.t(0.1, 0.02, d, 0, 1.1, 0, 0);
  },
  ganzuas(o) {
    const l = o.m('cuero', 0x5a3420, 0.6), s = o.p(0xc9d2e0, 0.16, 0.98), b = o.p(0x1a1b21, 0.6); o.r(1.3, 0.05, 0.8, l, 0, 0.1, 0, 0, 0, 0.02); o.r(1.3, 0.03, 0.26, o.m('cuero', 0x74482c, 0.6), 0, 0.14, 0.26, 0, 0, 0.01); for (let i = 0; i < 9; i++) { const x = -0.52 + i * 0.13; o.b(0.018, 0.012, 0.5, s, x, 0.165, -0.06); o.b(0.05, 0.02, 0.24, i % 3 ? b : o.p(0xb8242a, 0.5), x, 0.17, 0.26); const r = i % 4; if (r === 0) o.t(0.022, 0.006, s, x + 0.016, 0.165, -0.31, X); else if (r === 1) o.b(0.05, 0.012, 0.014, s, x + 0.018, 0.165, -0.3); else if (r === 2) for (let j = 0; j < 3; j++) o.b(0.03, 0.012, 0.01, s, x + 0.012, 0.165, -0.3 + j * 0.03); else o.b(0.035, 0.012, 0.035, s, x + 0.008, 0.165, -0.3, 0.78); }
    o.c(0.16, 0.16, 0.14, o.p(0xd8a63a, 0.25, 0.95), 0.42, 0.26, -0.18, 26); o.t(0.11, 0.025, s, 0.42, 0.36, -0.18, 0); o.b(0.03, 0.06, 0.01, b, 0.42, 0.26, -0.015);
  },
  botiquin(o) { const r = o.p(0xc8242c, 0.45, 0.1), w = o.p(0xf2f4f8, 0.5), s = o.p(0xaab2c2, 0.25, 0.9); o.r(1.1, 0.72, 0.36, r, 0, 0.42, 0, 0, 0, 0.07); o.b(1.11, 0.02, 0.365, o.p(0x8a141c, 0.5), 0, 0.5, 0); for (const q of [-1, 1]) { o.b(0.42, 0.14, 0.012, w, 0, 0.38, q * 0.183); o.b(0.14, 0.42, 0.012, w, 0, 0.38, q * 0.183); } for (const x of [-0.34, 0.34]) o.b(0.12, 0.1, 0.03, s, x, 0.5, 0.185); o.b(0.4, 0.05, 0.07, o.p(0x1a1b21, 0.6), 0, 0.89, 0); for (const x of [-0.19, 0.19]) o.b(0.05, 0.14, 0.06, o.p(0x1a1b21, 0.6), x, 0.83, 0); },
  zapatillas(o) { for (const [s, r] of [[-1, 0.35], [1, 0.75]]) { const m = model('jordan', 2.9); o.add(m, s * 0.24, 0.12 + (s > 0 ? 0.06 : 0), s * 0.2, r + X); } },
};
/** Busto con el pañuelo puesto. */
function mask(o, style) {
  const skin = o.p(0x1a1c24, 0.35, 0.35), c = canvasOf(512, 256), g = c.getContext('2d'); g.scale(2.6, 2.6); g.fillStyle = { rayo: '#16131d', calavera: '#111116', tiburon: '#5c3a28', luz: '#0d101c', oro: '#d99a22' }[style]; g.fillRect(0, 0, 200, 100); g.save(); g.translate(98.5, 14); g.scale(1.3, 0.95); g.translate(-50, -50); bandana(g, 'front', [50, 3], style); g.restore();
  o.s(0.34, skin, 0, 0.92, 0); o.put(new THREE.SphereGeometry(0.35, 30, 22).scale(0.84, 1.08, 0.95), skin, o.at(0, 0.84, 0)); o.c(0.14, 0.17, 0.36, skin, 0, 0.42, -0.03, 22); o.put(new THREE.SphereGeometry(0.44, 28, 14, 0, 6.3, 0, 1.4).scale(1.15, 0.62, 0.66), skin, o.at(0, 0.06, -0.03)); o.c(0.34, 0.36, 0.06, o.p(0x8a8f9a, 0.3, 0.9), 0, 0.03, 0, 34);
  for (const s of [-1, 1]) o.r(0.2, 0.09, 0.05, o.p(0x0a0b10, 0.08, 0.6), s * 0.13, 0.96, 0.29, s * 0.28, 0, 0.03); o.b(0.1, 0.02, 0.03, o.p(0x0a0b10, 0.2, 0.6), 0, 0.97, 0.325);
  const t = tex(c), cloth = new THREE.Mesh(new THREE.SphereGeometry(0.372, 40, 22, Math.PI * 0.02, Math.PI * 0.96, Math.PI * 0.46, Math.PI * 0.4).scale(0.86, 1.14, 1), new THREE.MeshStandardMaterial({ map: t, roughness: style === 'oro' ? 0.35 : 0.85, metalness: style === 'oro' ? 0.5 : 0, side: THREE.DoubleSide, emissive: style === 'luz' ? 0xffffff : 0, emissiveMap: style === 'luz' ? t : null, emissiveIntensity: 0.9 })); o.add(cloth, 0, 0.86, 0.01); o.r(0.16, 0.1, 0.1, o.p({ rayo: 0x2a2636, calavera: 0x24242c, tiburon: 0x8a5a3c, luz: 0x1b2036, oro: 0xd99a22 }[style], 0.8), 0, 0.78, -0.35, 0, 0, 0.03);
}
/** Pieza lista para girar sobre el expositor, centrada y a un tamaño parecido para todas. */
export function exhibit(k, shop, id, finish) {
  const g = k.zone((z) => { const o = local(k, z, 0, 0, 0, 0); if (shop === 'armas') GUN[id](o, dye(o, finish)); else if (shop === 'acabados') GUN.rifle(o, dye(o, id)); else if (shop === 'panuelos') mask(o, id); else GEAR[id]?.(o); }, new THREE.Group());
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), out = new THREE.Group(), s = Math.min((shop === 'armas' || shop === 'acabados' ? 1.95 : 1.45) / Math.max(size.x, size.z), 0.95 / size.y); g.position.copy(mid).multiplyScalar(-1); out.add(g); out.scale.setScalar(s); return out;
}
