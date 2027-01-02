// Moldes de los edificios de la ciudad nueva, en coordenadas de la fachada: x a la derecha, y arriba, z hacia la calle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { aircon, houseModel, KIND, plantbox, roof, shell, tools } from '../fachadas.js';
import { noiseSeed } from '../texturas.js';

const ghost = (o) => ({ cx: 0, cz: 0, f: 's', ghost: true, neon: 0x6f8cff, ...o });
const NEON = { ladrillo: 0xff8a4a, colonial: 0xffc46b, brutal: 0xff4fa0, cristal: 0x4aa8ff };
const house = (style, floors, w) => (k, g) => houseModel(k, g, ghost({ style, floors, hw: w / 2, d: 16, neon: NEON[style] }));

/** Rascacielos: zócalo con vestíbulo, fuste con aletas y corona luminosa. */
const tower = (H, v) => (k, g) => {
  const w = 24, d = 22, neon = [0x4aa8ff, 0xff4fd8, 0xffc46b, 0x6fe3ff][v], t = tools(k, g, ghost({ hw: 12, neon })), steel = t.plain([0x23283a, 0x2b2430, 0x2a2a2e, 0x1f2c36][v], 0.35, 0.7), stone = t.lam(v % 2 ? 'concreto' : 'marmol');
  t.rooms(w - 3, 5.4, 0, 0.3, -1.6, { kind: KIND.oficina, rw: 5.2, rh: 5.4, depth: 7 }); t.box(w, 0.35, 3, stone, 0, 0.1, -1.2, 0, 2.6); t.box(w + 0.8, 0.9, 3.6, steel, 0, 6.3, -0.9); t.box(w + 0.84, 0.08, 0.08, t.neon, 0, 5.84, 0.92);
  for (let i = 0; i < 6; i++) t.box(0.8, 6, 0.8, stone, -w / 2 + 0.6 + (i * (w - 1.2)) / 5, 3, 0.1, 0, 2.6); for (const s of [-1, 1]) { t.box(1.3, 2.6, 0.1, t.plain(0xbfd4e4, 0.08, 0.6), s * 0.72, 1.6, -1.5); t.box(0.06, 1, 0.12, t.plain(0xe0e4ec, 0.15, 0.95), s * 0.2, 1.5, -1.4); }
  const set = v === 1 ? [[0.72, 1, w], [1, 0.84, w - 4]] : v === 2 ? [[0.5, 1, w], [0.8, 0.9, w - 3.4], [1, 0.76, w - 7]] : [[1, 1, w]]; let y = 6.8;
  set.forEach(([top, dk, bw], j) => {
    const y1 = 6.8 + (H - 6.8) * top, h = y1 - y, dd = d * dk, rh = 3.7, n = Math.max(1, Math.round(h / rh)), inset = (w - bw) / 2;
    t.rooms(bw - 0.4, h, 0, y, -inset * 0.6 + 0.02, { kind: KIND.oficina, rw: 3.1, rh }); const back = t.rooms(bw - 0.4, h, 0, y, -inset * 0.6 - dd + 0.4, { kind: KIND.oficina, rw: 3.1, rh }); back.rotation.y = Math.PI;
    for (const s of [-1, 1]) { const side = t.rooms(dd - 0.6, h, s * (bw / 2 + 0.01), y, -inset * 0.6 - dd / 2, { kind: KIND.oficina, rw: 3.1, rh }); side.rotation.y = (s * Math.PI) / 2; }
    for (let i = 0; i <= n; i += v === 3 ? 4 : 2) { const Y = y + (i * h) / n; t.box(bw + 0.3, 0.3, 0.4, steel, 0, Y, -inset * 0.6 + 0.1); for (const s of [-1, 1]) t.box(0.4, 0.3, dd, steel, s * (bw / 2 + 0.05), Y, -inset * 0.6 - dd / 2); }
    const fins = v === 0 ? 12 : v === 3 ? 4 : 8; for (let i = 0; i <= fins; i++) t.box(v === 3 ? 0.9 : 0.2, h, 0.6, steel, -bw / 2 + 0.1 + (i * (bw - 0.2)) / fins, y + h / 2, -inset * 0.6 + 0.16);
    t.box(bw, 0.6, dd, t.plain(0x1a1a24, 0.9), 0, y1 + 0.2, -inset * 0.6 - dd / 2); t.box(bw + 0.34, 0.1, 0.1, t.neon, 0, y1 + 0.3, -inset * 0.6 + 0.4); for (const s of [-1, 1]) t.box(0.1, h, 0.1, j % 2 ? t.glow(0xffffff, 0.9) : t.neon, s * (bw / 2 + 0.06), y + h / 2, -inset * 0.6 + 0.42); y = y1;
  });
  if (v === 0) for (let i = 0; i < 4; i++) t.box(w - 3 - i * 4, 1.6, 12 - i * 2.4, i % 2 ? steel : t.glow(neon, 0.8), 0, H + 1 + i * 1.5, -d / 2); if (v === 1) { t.cyl(0.14, 0.5, 15, steel, 0, H + 8, -d * 0.42, 8); t.ball(0.5, t.glow(0xff2b3a, 2), 0, H + 15.6, -d * 0.42); } if (v === 2) { t.cyl(5, 5, 0.4, t.plain(0x3a3d48, 0.8), 0, H + 1, -d * 0.4, 32); t.put(new THREE.TorusGeometry(4.4, 0.12, 6, 40).rotateX(Math.PI / 2), t.glow(0xffc83d, 1.8), t.mtx(0, H + 1.25, -d * 0.4)); for (const [a, b, c, e] of [[0.3, 2.6, -0.8, 0], [0.3, 2.6, 0.8, 0], [1.6, 0.3, 0, 0]]) t.box(a, 0.05, b, t.glow(0xffffff, 1.4), c, H + 1.24, -d * 0.4 + e); } if (v === 3) { t.box(w - 2, 3, 0.4, steel, 0, H + 1.8, -0.6); t.box(w - 3, 2, 0.1, t.glow(neon, 1.1), 0, H + 1.9, -0.36); }
};
/** Casitas de la comuna: cada planta un color, escalera, balcón, tanque de agua y antena. */
const PAINT = [0xc8553d, 0x2f8f9d, 0xe0a83a, 0x5f9e5a, 0xb0568f, 0x3f6fb0, 0xd98a5a, 0x8f6fb8];
const hut = (n, v) => (k, g) => {
  const w = 7.1, d = 7.5, t = tools(k, g, ghost({ hw: w / 2, neon: 0xffc46b })), iron = t.plain(0x22222a, 0.5, 0.6), rnd = noiseSeed;
  for (let i = 0; i < n; i++) {
    const y = i * 2.95, col = PAINT[(v * 3 + i * 2) % 8], raw = i === n - 1 && v % 2, wall = raw ? t.lam('ladrillo') : t.plain(col, 0.95), out = i ? 0.35 : 0; t.box(w - (i % 2) * 0.3, 2.95, d, wall, 0, y + 1.475, -d / 2 + out, 0, raw ? 2 : 0); t.box(w + 0.1, 0.16, d + 0.2, t.plain(0x8a867e, 0.95), 0, y + 2.95, -d / 2 + out);
    const door = i ? 0 : (v % 2 ? 1 : -1) * 1.9; for (const x of i ? [-1.9, 1.9] : [-door]) { t.rooms(1.5, 1.25, x, y + 1, 0.06 + out, { kind: KIND.casa, rw: 1.5, rh: 1.25, depth: 3 }); const f = t.plain(0xe8e4da, 0.7); t.box(1.7, 0.1, 0.16, f, x, y + 0.96, 0.08 + out); t.box(1.7, 0.1, 0.16, f, x, y + 2.3, 0.08 + out); for (const s of [-1, 1]) t.box(0.1, 1.4, 0.12, f, x + s * 0.8, y + 1.63, 0.08 + out); for (let q = -3; q < 4; q++) t.box(0.025, 1.26, 0.03, iron, x + q * 0.22, y + 1.63, 0.16 + out); }
    if (!i) { t.box(0.95, 2.1, 0.08, t.plain(PAINT[(v + 5) % 8], 0.6, 0.2), door, 1.05, 0.05); t.box(1.15, 2.2, 0.05, t.plain(0xe8e4da, 0.8), door, 1.1, 0.02); t.box(1.3, 0.14, 0.7, t.plain(0x8a867e, 0.95), door, 0.07, 0.35); t.box(0.2, 0.12, 0.16, t.glow(0xffd28a, 1.7), door + 0.8, 2.2, 0.1); }
    else { t.box(w - 0.6, 0.12, 1, t.plain(0x8a867e, 0.95), 0, y + 0.05, 0.8); t.box(w - 0.6, 0.05, 0.05, iron, 0, y + 0.95, 1.26); for (let q = 0; q < 15; q++) t.box(0.03, 0.9, 0.03, iron, -w / 2 + 0.5 + q * ((w - 1) / 14), y + 0.5, 1.26); plantbox(t, (v % 2 ? 1 : -1) * 1.4, y + 0.98, 1.26, 1.8); if ((i + v) % 2) for (let q = 0; q < 6; q++) t.box(0.42, 0.5 + rnd() * 0.3, 0.02, t.plain([0xe8e8f0, 0xd04848, 0x3f7fc0, 0xe0c040][q % 4], 1), -1.8 + q * 0.62, y + 1.9, 1.1); }
  }
  const H = n * 2.95; t.cyl(0.55, 0.6, 1.1, t.plain(0x1a1a20, 0.6), 1.7, H + 0.75, -d * 0.6, 14); t.cyl(0.02, 0.02, 2.2, iron, -2.2, H + 1.2, -d * 0.4, 5); for (const y of [0, 0.35, 0.7]) t.box(1 - y * 0.6, 0.02, 0.02, iron, -2.2, H + 1.4 + y, -d * 0.4); for (let i = 0; i < 4; i++) t.cyl(0.02, 0.02, 0.9, iron, -w / 2 + 0.3 + (i % 2) * (w - 0.6), H + 0.5, -0.4 - Math.floor(i / 2) * (d - 0.8), 5); aircon(t, w * 0.2, n > 1 ? 4 : 2.4, n > 1 ? 0.4 : 0.1);
};
/** Hotel de playa: balcones corridos, marquesina y remate con neón. */
const resort = (floors, v) => (k, g) => {
  const w = 24, d = 16, rh = 3.3, H = 5.4 + floors * rh, neon = [0xff6fb0, 0x6fe3ff, 0xffb04a][v], t = tools(k, g, ghost({ hw: 12, neon })), white = t.plain([0xe4ded2, 0xd8e0e4, 0xe8d8c4][v], 0.85), rail = t.plain(0x9fc4d4, 0.1, 0.5), n = 6, bw = w / n;
  t.rooms(w - 2, 3.8, 0, 0.4, -0.3, { kind: KIND.tienda, rw: 5.5, rh: 3.8, depth: 8 }); t.box(w, 0.4, 1, white, 0, 0.2, -0.1); t.box(w, 1.1, 1.2, white, 0, 4.8, -0.1); t.box(9, 0.3, 4.2, white, 0, 4.1, 2); for (const s of [-1, 1]) t.cyl(0.2, 0.2, 4, t.plain(0xd0a044, 0.3, 0.85), s * 4, 2, 3.6, 14); t.box(9.04, 0.08, 4.24, t.neon, 0, 3.93, 2);
  for (let j = 0; j < floors; j++) { const y = 5.4 + j * rh; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * bw, out = v === 1 ? ((i + j) % 2 ? 1.5 : 0.9) : v === 2 ? 1.1 + Math.sin((i / (n - 1)) * Math.PI) * 0.9 : 1.25; t.rooms(bw - 0.5, rh - 0.5, x, y + 0.1, -0.02, { kind: KIND.casa, rw: bw - 0.5, rh: rh - 0.5 }); t.box(bw, 0.22, out + 0.5, white, x, y - 0.02, out / 2 - 0.2); t.box(bw - 0.16, 0.95, 0.05, rail, x, y + 0.6, out - 0.03); t.box(bw - 0.1, 0.06, 0.08, white, x, y + 1.1, out - 0.03); if ((i * 3 + j) % 4 === 0) { t.box(0.5, 0.45, 0.5, t.plain(0xd8b48a, 0.8), x + 0.9, y + 0.3, out - 0.6); t.box(0.5, 0.5, 0.08, t.plain(0xd8b48a, 0.8), x + 0.9, y + 0.7, out - 0.85); } } }
  for (let i = 0; i <= n; i++) t.box(0.28, H - 4.6, 1.2, white, -w / 2 + i * bw + (i ? (i === n ? -0.14 : 0) : 0.14), (H + 4.6) / 2, 0.1); shell(t, w, d, H, white, 0); roof(t, w, d, H, white); for (const s of [-1, 1]) { const q = t.rooms(4.4, H - 7, s * (w / 2 + 0.02), 5.8, -d / 2 - 2.6, { kind: KIND.casa, rw: 2.2, rh }); q.rotation.y = (s * Math.PI) / 2; const q2 = t.rooms(4.4, H - 7, s * (w / 2 + 0.02), 5.8, -d / 2 + 3.4, { kind: KIND.casa, rw: 2.2, rh }); q2.rotation.y = (s * Math.PI) / 2; for (let j = 0; j <= floors; j++) t.box(0.16, 0.18, d - 1, t.plain(0xa89c8c, 0.9), s * (w / 2 + 0.04), 5.6 + j * rh, -d / 2); t.box(0.3, H - 1, 1.1, t.plain(neon, 0.7), s * (w / 2 + 0.05), H / 2, -d / 2 + 0.4); } const bk = t.rooms(w - 2, H - 7, 0, 5.8, -d - 0.3, { kind: KIND.casa, rw: 3.6, rh }); bk.rotation.y = Math.PI; t.put(new RoundedBoxGeometry(13, 2.6, 0.4, 2, 0.1), t.plain(0x14121c, 0.5), t.mtx(0, H + 2.2, -0.6)); for (let i = 0; i < 5; i++) t.box(1.5, 1.5, 0.1, t.glow(i % 2 ? neon : 0xffffff, 1.6), -4.8 + i * 2.4, H + 2.2, -0.36); for (const s of [-1, 1]) t.box(0.12, H - 2, 0.12, t.neon, s * (w / 2 - 0.02), H / 2 + 1, 0.74);
};
/** Nave industrial: chapa, cubierta en diente de sierra, portones y muelle de carga. */
const shed = (w, H, v) => (k, g) => {
  const d = 20, t = tools(k, g, ghost({ hw: w / 2, neon: 0xff8a3a })), sheet = t.lam('chapa'), base = t.lam('concreto'), frame = t.plain(0x2a2d36, 0.5, 0.5); t.box(w, H, d - 0.3, sheet, 0, H / 2, -d / 2 - 0.15, 0, 2); t.box(w + 0.1, 1.2, 0.3, base, 0, 0.6, 0.02, 0, 4); const teeth = Math.round(w / 5.2), tw = w / teeth;
  for (let i = 0; i < teeth; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(tw, 0); s.lineTo(tw, 2); const q = new THREE.ExtrudeGeometry(s, { depth: d - 0.4, bevelEnabled: false }); t.put(q, sheet, t.mtx(-w / 2 + i * tw, H, -d + 0.1)); t.box(0.06, 1.6, d - 1, t.glow(0xffe0a8, 0.7), -w / 2 + (i + 1) * tw + 0.02, H + 1, -d / 2); }
  for (const x of v ? [-w * 0.28, w * 0.28] : [-w * 0.32, 0, w * 0.32]) { t.box(4.6, 4.6, 0.2, t.plain([0x3a5a8a, 0x8a3a2a][v], 0.6, 0.3), x, 2.3, 0.12); for (let j = 1; j < 9; j++) t.box(4.5, 0.05, 0.05, frame, x, j * 0.5, 0.23); for (const s of [-1, 1]) { t.box(0.25, 4.8, 0.35, t.plain(0xd8a418, 0.6), x + s * 2.45, 2.4, 0.15); } t.box(5.2, 0.3, 0.4, t.plain(0xd8a418, 0.6), x, 4.85, 0.15); t.box(1, 0.16, 0.3, t.glow(0xffd8a0, 1.8), x, 5.3, 0.3); }
  for (let i = 0; i < 3; i++) t.cyl(0.5, 0.5, 1.4, frame, -w * 0.3 + i * w * 0.3, H + 2.2, -d * 0.5, 14); if (v) { t.cyl(0.9, 1.2, 15, t.plain(0xa8a098, 0.9), w * 0.36, 7.5, -d + 2.4, 18); for (const y of [11, 13]) t.cyl(0.98, 1.02, 0.9, t.plain(0xb03028, 0.8), w * 0.36, y, -d + 2.4, 18); } t.box(w, 0.25, 0.25, frame, 0, H, 0.06);
};
export const BUILDERS = {
  ladrillo4: house('ladrillo', 4, 14), ladrillo6: house('ladrillo', 6, 14), ladrillo5e: house('ladrillo', 5, 10), colonial3: house('colonial', 3, 14), colonial4: house('colonial', 4, 14), colonial3e: house('colonial', 3, 10), brutal5: house('brutal', 5, 14), brutal7: house('brutal', 7, 14), brutal5e: house('brutal', 5, 10), cristal6: house('cristal', 6, 14), cristal9: house('cristal', 9, 14), cristal7e: house('cristal', 7, 10),
  torre16: tower(60, 0), torre22: tower(82, 1), torre28: tower(104, 2), torre19: tower(71, 3), casa1: hut(1, 0), casa2: hut(2, 1), casa3: hut(3, 2), casa2b: hut(2, 4), casa3b: hut(3, 5), nave1: shed(26, 9, 0), nave2: shed(20, 7.5, 1), hotel7: resort(7, 0), hotel9: resort(9, 1), hotel12: resort(12, 2),
};
