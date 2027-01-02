// Acabados de cada habitación: suelo, paredes con zócalo y cornisa, techo, lámparas y sombras en los rincones.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { at } from '../datos/edificios.js';
import { ROOMS } from '../datos/interiores.js';
import { ENTRANCES, PLANS } from '../datos/planos.js';
import { canvasOf, tex, TILE } from './texturas.js';
import { local, TECHO } from './objetos/index.js';

const GOLD = 0xb98a45, DOOR_H = 2.25;
const pick = (b, ...a) => a[(b.id.charCodeAt(1) + b.id.length * 3) % a.length];
const FLOOR = { tarima: ['tarima', 0xd6c4b0, 0.42], moqueta: ['moqueta', null, 1], epoxi: ['epoxi', 0xa8abb6, 0.32], damero: ['damero', 0xffffff, 0.2], mosaico: ['mosaico', null, 0.25], azulejo: ['azulejo', 0xe8ecee, 0.2] };
const CARPET = [0x5a2030, 0x23365a, 0x3a2a50, 0x24463c, 0x4a3a2a], BATH = [0x6fa0a4, 0xc8b8a0, 0x7a8aa8, 0xa8b8a4], PAPER = [0x5a6a5c, 0x7a5a50, 0x4a5a70, 0x8a7a5c, 0x6a4a5a];

let edge = null, blob = null;
/** Sombra suave: una tira que se apaga hacia fuera y una mancha redondeada. */
function shades() {
  if (edge) return;
  const c = canvasOf(8, 64), g = c.getContext('2d'), l = g.createLinearGradient(0, 64, 0, 0); l.addColorStop(0, 'rgba(0,0,0,.62)'); l.addColorStop(0.35, 'rgba(0,0,0,.24)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 8, 64);
  const d = canvasOf(128, 128), q = d.getContext('2d'); q.filter = 'blur(11px)'; q.fillStyle = 'rgba(0,0,0,.85)'; q.beginPath(); q.roundRect(24, 24, 80, 80, 14); q.fill();
  const mat = (t) => new THREE.MeshBasicMaterial({ map: tex(t), color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); edge = mat(c); blob = mat(d);
}
/** Tramos de una pared: los macizos y los que tienen puerta. Las puertas de las habitaciones vecinas, en la misma línea, no cuentan. */
export function runs(len, all) { const out = [], holes = all.filter(([a, b]) => b > 0.02 && a < len - 0.02); let from = 0; for (const [a, b, free] of [...holes].sort((p, q) => p[0] - q[0])) { if (a > from + 0.02) out.push([from, a, false]); out.push([Math.max(from, a), Math.min(len, b), true, free]); from = Math.max(from, b); } if (from < len - 0.02) out.push([from, len, false]); return out; }

export function dress(k, g, b, lv, room) {
  shades();
  const t = ROOMS[room.type]; if (!t) return;
  const y = b.ys[lv], side = b.f === 's' ? 0 : Math.PI, { x0, x1, d0, d1 } = room, W = x1 - x0, L = d1 - d0, cx = (x0 + x1) / 2, cd = (d0 + d1) / 2;
  const on = (x, h, d, r = 0) => { const p = at(b, x, d); return k.mtx(p.x, y + h, p.z, side + r); }, tools = (x, h, d, r = 0) => { const p = at(b, x, d); return local(k, g, p.x, y + h, p.z, side + r, b.neon); };
  const H = room.H ?? (lv ? TALL - 0.3 : TALL - 0.02), tone = (list) => list[(b.id.length * 5 + b.id.charCodeAt(0) + lv * 2 + room.type.length) % list.length];
  // suelo
  if (t.suelo) { const [kind, color, rough] = FLOOR[t.suelo], c = color ?? tone(t.suelo === 'moqueta' ? CARPET : BATH); k.box(W, 0.02, L, k.stuff(kind, c, rough), on(cx, lv ? 0.0 : 0.012, cd), TILE[kind]); }
  else if (lv || b.far) { const kind = lv || b.wall === 'madera' ? 'tarima' : b.wall === 'marmol' ? 'marmol' : 'epoxi'; k.box(W, 0.02, L, k.stuff(kind, kind === 'tarima' ? 0xc8b49c : 0xd0d0d8, 0.3), on(cx, lv ? 0 : 0.012, cd), TILE[kind]); }
  if (t.suelo === 'epoxi' && W > 5) for (const s of [-1, 1]) k.box(0.08, 0.022, L - 0.9, k.plain(0xd8a418, 0.6), on(cx + s * (W / 2 - 0.95), lv ? 0.002 : 0.014, cd));
  // paredes: cada lado con su recorrido y los huecos de sus puertas
  const plan = PLANS[b.id][lv], holeAt = (axis, pos) => plan.doors.filter((q) => q.axis === axis && Math.abs((axis === 'x' ? q.d : q.x) - pos) < 0.35);
  const wallX = (d, inward) => ({ len: W, holes: holeAt('x', d + (inward > 0 ? -0.1 : 0.1)).map((q) => [q.x - q.hw - 0.06 - x0, q.x + q.hw + 0.06 - x0]), put: (s0, s1, h0, h1, mat, out, tile = 0) => k.box(s1 - s0, h1 - h0, out, mat, on(x0 + (s0 + s1) / 2, (h0 + h1) / 2, d + inward * out / 2), tile), spot: (s, h, out, r = 0) => on(x0 + s, h, d + inward * out, inward > 0 ? Math.PI + r : r) });
  const wallD = (x, inward) => ({ len: L, holes: holeAt('d', x + (inward > 0 ? -0.08 : 0.08)).map((q) => [q.d - q.hw - 0.06 - d0, q.d + q.hw + 0.06 - d0]), put: (s0, s1, h0, h1, mat, out, tile = 0) => k.box(out, h1 - h0, s1 - s0, mat, on(x + inward * out / 2, (h0 + h1) / 2, d0 + (s0 + s1) / 2), tile), spot: (s, h, out, r = 0) => on(x + inward * out, h, d0 + s, (inward > 0 ? Math.PI / 2 : -Math.PI / 2) + r) });
  const sides = [wallD(x0, 1), wallD(x1, -1), wallX(d1, -1)];
  if (d0 > 1) sides.push(wallX(d0, 1)); else if (!lv && b.open) { const e = b.open; const s = wallX(d0, 1); s.holes = [[-e - x0, e - x0]]; s.open = true; sides.push(s); }
  if (room.skip) for (const i of room.skip) sides[i] = null;
  if (room.paso) { const q = room.hueco, w = Math.abs(q[2] - d0) < 0.4 || q[3] <= d0 + 1.3 ? sides[3] : sides[2]; if (w) { w.holes.push([room.paso[0] - x0, room.paso[1] - x0, true]); } }
  const style = t.muro === 'heredado' ? 'zocalo' : t.muro, paper = tone(PAPER), wood = pick(b, 0x5a3a24, 0x3a2618, 0x6a4228), paint = tone([0x8a8f9c, 0xa89c88, 0x7c8c88, 0x8c8494]), dark = k.plain(0x17161d, 0.7), gold = k.plain(GOLD, 0.35, 0.8);
  for (const w of sides) {
    if (!w || !style) continue;
    for (const [a, z, door, free] of runs(w.len, w.holes)) {
      if (door) { if (!w.open && !free) w.put(a, z, DOOR_H + 0.06, H, style === 'ladrillo' ? k.stuff('ladrillo', 0xb08a7c, 0.9) : style === 'negro' ? k.plain(0x14131a, 0.8) : style === 'azulejo' ? k.stuff('yeso', 0xe4e6e6, 0.9) : style === 'hormigon' ? k.stuff('concreto', 0xb4b4be, 0.85) : style === 'chapa' ? k.stuff('chapa', 0xa4a8b2, 0.6, 0.3) : style === 'marmol' ? k.stuff('marmol', 0xd8d4cc, 0.3) : style === 'noble' || style === 'papel' ? k.stuff('papel', paper, 0.88) : style === 'liston' ? k.stuff('liston', wood, 0.55) : style === 'acolchado' ? k.stuff('tela', 0x3a3040, 1) : k.stuff('yeso', paint, 0.9), 0.09, style === 'papel' || style === 'noble' ? TILE.papel : style === 'liston' ? TILE.liston : 2); continue; }
      const n = Math.max(1, Math.round((z - a) / 1.15)), step = (z - a) / n;
      if (style === 'ladrillo') { w.put(a, z, 0, H, k.stuff('ladrillo', 0xb08a7c, 0.9), 0.03, TILE.ladrillo); w.put(a, z, 0, 0.16, dark, 0.05); w.put(a, z, H - 0.12, H, dark, 0.07); for (let i = 0; i <= n; i += 3) w.put(Math.max(a, a + i * step - 0.1), Math.min(z, a + i * step + 0.1), 0, H, k.plain(0x23222b, 0.5, 0.5), 0.09); }
      else if (style === 'hormigon') { w.put(a, z, 0, H, k.stuff('concreto', 0xa8a8b4, 0.85), 0.03, TILE.concreto); w.put(a, z, 0, 0.12, dark, 0.045); for (let i = 1; i < n; i++) w.put(a + i * step - 0.008, a + i * step + 0.008, 0.12, H, k.plain(0x2a2932, 0.9), 0.034); w.put(a, z, 1.28, 1.32, k.glow(b.neon, 1.3), 0.04); }
      else if (style === 'chapa') { w.put(a, z, 0, H, k.stuff('chapa', 0x9a9eaa, 0.55, 0.3), 0.03, TILE.chapa); w.put(a, z, 0, 0.5, k.plain(0xc89a1c, 0.7), 0.04); for (let s = a; s < z - 0.2; s += 0.5) w.put(s, s + 0.25, 0.02, 0.48, dark, 0.044); w.put(a, z, 1.9, 2.0, k.plain(0x3a3d48, 0.5, 0.5), 0.06); }
      else if (style === 'azulejo') { w.put(a, z, 0, 2.1, k.stuff('azulejo', tone([0xe8f0f0, 0xd8e4e0, 0xf0e8dc, 0xdce4f0]), 0.16), 0.03, TILE.azulejo); w.put(a, z, 2.1, 2.17, k.stuff('mosaico', tone(BATH), 0.2), 0.036, 1); w.put(a, z, 2.17, H, k.stuff('yeso', 0xe4e6e6, 0.9), 0.03, 3); w.put(a, z, 0, 0.1, k.plain(0x4a5058, 0.3), 0.045); }
      else if (style === 'liston') { w.put(a, z, 0, H, k.stuff('liston', wood, 0.55), 0.04, TILE.liston); w.put(a, z, 0, 0.1, dark, 0.055); w.put(a, z, H - 0.1, H, dark, 0.06); w.put(a, z, H - 0.13, H - 0.11, k.glow(b.neon, 1.5), 0.07); }
      else if (style === 'marmol') { w.put(a, z, 0, H, k.stuff('marmol', 0xd8d4cc, 0.28), 0.03, TILE.marmol); w.put(a, z, 0, 0.2, k.plain(0x2a2830, 0.3), 0.05); for (let i = 0; i <= n; i += 2) w.put(Math.max(a, a + i * step - 0.16), Math.min(z, a + i * step + 0.16), 0.2, H - 0.2, k.stuff('marmol', 0xf0ece4, 0.25), 0.09, TILE.marmol); w.put(a, z, H - 0.2, H, gold, 0.1); w.put(a, z, 1.02, 1.05, gold, 0.045); }
      else if (style === 'noble') { w.put(a, z, 1.12, H, k.stuff('papel', paper, 0.85), 0.028, TILE.papel); w.put(a, z, 0, 1.08, k.stuff('nogal', wood, 0.45), 0.04, TILE.nogal); for (let i = 0; i < n; i++) { const p = a + i * step; w.put(p + 0.1, p + step - 0.1, 0.24, 0.96, k.stuff('nogal', wood, 0.35), 0.058, TILE.nogal); w.put(p + 0.16, p + step - 0.16, 0.3, 0.9, k.stuff('nogal', wood, 0.5), 0.07, TILE.nogal); } w.put(a, z, 1.06, 1.14, k.stuff('nogal', wood, 0.35), 0.075, TILE.nogal); w.put(a, z, 1.14, 1.155, gold, 0.06); w.put(a, z, 0, 0.16, k.stuff('nogal', wood, 0.4), 0.07, TILE.nogal); w.put(a, z, H - 0.22, H, k.stuff('nogal', wood, 0.4), 0.1, TILE.nogal); w.put(a, z, H - 0.25, H - 0.22, gold, 0.11); }
      else if (style === 'papel' || style === 'zocalo') { w.put(a, z, 0.92, H, style === 'papel' ? k.stuff('papel', paper, 0.9) : k.stuff('yeso', paint, 0.9), 0.028, style === 'papel' ? TILE.papel : 3); const white = k.plain(0xd8d4cc, 0.55); w.put(a, z, 0, 0.9, white, 0.035); for (let i = 0; i < n; i++) { const p = a + i * step; w.put(p + 0.09, p + step - 0.09, 0.2, 0.22, k.plain(0xb8b4ac, 0.6), 0.045); w.put(p + 0.09, p + step - 0.09, 0.78, 0.8, k.plain(0xf0ece4, 0.5), 0.045); w.put(p + 0.09, p + 0.11, 0.2, 0.8, k.plain(0xb8b4ac, 0.6), 0.045); w.put(p + step - 0.11, p + step - 0.09, 0.2, 0.8, k.plain(0xf0ece4, 0.5), 0.045); } w.put(a, z, 0.88, 0.95, white, 0.06); w.put(a, z, 0, 0.13, white, 0.05); w.put(a, z, H - 0.14, H, white, 0.08); }
      else if (style === 'acolchado') { w.put(a, z, 0, H, k.stuff('tela', 0x3a3040, 1), 0.03, 0.6); const rows = 4, rh = (H - 0.3) / rows; for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) w.put(a + i * step + 0.03, a + (i + 1) * step - 0.03, 0.18 + j * rh, 0.14 + (j + 1) * rh, k.stuff('tela', (i + j) % 2 ? 0x54405e : 0x46385a, 1), 0.085, 0.6); w.put(a, z, 0, 0.14, dark, 0.09); }
      else if (style === 'negro') { w.put(a, z, 0, H, k.plain(0x14131a, 0.55, 0.1), 0.03); for (let i = 0; i < n; i++) w.put(a + i * step + 0.05, a + (i + 1) * step - 0.05, 0.3, H - 0.4, k.plain(i % 2 ? 0x1d1b26 : 0x191822, 0.3, 0.3), 0.055); w.put(a, z, 0.2, 0.225, k.glow(b.neon, 1.8), 0.06); w.put(a, z, H - 0.3, H - 0.275, k.glow(b.neon, 1.8), 0.06); }
      else { w.put(a, z, 0, H, k.stuff('yeso', paint, 0.9), 0.028, 3); for (let i = 1; i < n; i++) w.put(a + i * step - 0.006, a + i * step + 0.006, 0.12, H, k.plain(0x3a3a44, 0.9), 0.031); if (style === 'panel') { w.put(a, z, 0.12, 0.9, k.plain(tone([0x2f3a4a, 0x3a3442, 0x2f443e]), 0.6), 0.036); w.put(a, z, 0.9, 0.92, k.plain(0xb8bcc8, 0.35, 0.7), 0.045); } w.put(a, z, 0, 0.12, dark, 0.05); w.put(a, z, H - 0.06, H, k.plain(0xc8ccd4, 0.5), 0.05); }
      // sombra en el rodapié y bajo el techo
      const shade = (h, up) => { const q = new THREE.PlaneGeometry(z - a, 0.7); if (up) q.rotateZ(Math.PI); k.put(q, edge, w.spot((a + z) / 2, h, 0.1)); }; shade(0.35, false); shade(H - 0.35, true);
      { const f = new THREE.PlaneGeometry(z - a, 0.8).rotateX(-Math.PI / 2).translate(0, 0, 0.4); k.put(f, edge, w.spot((a + z) / 2, 0.016 + (lv ? 0 : 0.012), 0.02)); }
    }
  }
  // techo
  const roof = t.techo; if (!roof) return;
  const up = (w, h, l, mat, x, d, drop, tile = 0) => k.box(w, h, l, mat, on(x, H - drop - h / 2, d), tile);
  if (lv) up(W, 0.04, L, roof === 'negro' || roof === 'truss' ? k.plain(0x100f15, 0.9) : roof === 'vigas' ? k.stuff('concreto', 0x8a8a94, 0.9) : k.stuff('yeso', 0xd8d6d2, 0.9), cx, cd, -0.04, 3);
  else if (!room.H) up(W, 0.02, L, roof === 'negro' || roof === 'truss' ? k.plain(0x100f15, 0.9) : roof === 'vigas' ? k.stuff('concreto', 0x74747e, 0.9) : k.stuff('yeso', 0xc8c6c2, 0.9), cx, cd, 0, 3);
  if (roof === 'vigas') { const steel = k.plain(0x2b2a33, 0.5, 0.6); for (let d = d0 + 0.9; d < d1 - 0.3; d += 1.9) { up(W, 0.05, 0.2, steel, cx, d, 0.02); up(W, 0.2, 0.04, steel, cx, d, 0.06); up(W, 0.03, 0.2, steel, cx, d, 0.25); } if (W > 4.6 && L > 3) { const o = tools(cx, H, d1 - 0.9); TECHO.conducto(o); } }
  else if (roof === 'artesonado') { const m = k.stuff('nogal', wood, 0.45), nx = Math.max(2, Math.round(W / 1.7)), nd = Math.max(2, Math.round(L / 1.7)); for (let i = 0; i <= nx; i++) up(0.14, 0.14, L, m, x0 + 0.07 + (i * (W - 0.14)) / nx, cd, 0.01, TILE.nogal); for (let i = 0; i <= nd; i++) up(W, 0.14, 0.14, m, cx, d0 + 0.07 + (i * (L - 0.14)) / nd, 0.012, TILE.nogal); for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) { const X = x0 + ((i + 0.5) * W) / nx, D = d0 + ((j + 0.5) * L) / nd; up(W / nx - 0.34, 0.02, 0.025, gold, X, D - L / nd / 2 + 0.17, 0.03); up(W / nx - 0.34, 0.02, 0.025, gold, X, D + L / nd / 2 - 0.17, 0.03); } }
  else if (roof === 'placas') { const line = k.plain(0x9a9ca4, 0.5, 0.4); for (let x = x0 + 0.6; x < x1; x += 0.6) up(0.02, 0.012, L, line, x, cd, 0.012); for (let d = d0 + 0.6; d < d1; d += 0.6) up(W, 0.012, 0.02, line, cx, d, 0.012); }
  else if (roof === 'negro') { for (const s of [-1, 1]) { up(0.03, 0.03, L - 0.5, k.glow(b.neon, 1.8), cx + s * (W / 2 - 0.28), cd, 0.05); up(W - 0.5, 0.03, 0.03, k.glow(b.neon, 1.8), cx, cd + s * (L / 2 - 0.28), 0.05); } }
  else if (roof === 'liso') { const w2 = k.plain(0xe8e4dc, 0.6); for (const s of [-1, 1]) { up(0.34, 0.1, L, w2, cx + s * (W / 2 - 0.17), cd, 0.02); up(W, 0.1, 0.34, w2, cx, cd + s * (L / 2 - 0.17), 0.02); up(0.02, 0.02, L - 0.7, k.glow(0xffe4bc, 1.5), cx + s * (W / 2 - 0.36), cd, 0.05); } }
  // lámparas en cuadrícula, con su luz y su mancha en el suelo
  const nx = Math.max(1, Math.round(W / (t.luz === 'arana' ? 5.6 : 3.8))), nd = Math.max(1, Math.round(L / (t.luz === 'arana' ? 5 : 3.2))), warm = t.luz === 'tubo' ? 0xe8f0ff : 0xffdcb0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) {
    const X = x0 + ((i + 0.5) * W) / nx, D = d0 + ((j + 0.5) * L) / nd; if (t.luz === 'truss' && i) continue;
    const drop = TECHO[t.luz](tools(t.luz === 'truss' ? cx : X, H, D, t.luz === 'tubo' && W < L ? Math.PI / 2 : 0)), p = at(b, X, D);
    if ((i + j) % 2 === 0) k.light(p.x, y + Math.max(1.9, H - drop - 0.25), p.z, new THREE.Color(warm).lerp(new THREE.Color(b.neon), t.techo === 'negro' || t.techo === 'truss' ? 0.5 : 0.1), t.luz === 'truss' ? 15 : 9 + Math.min(8, W * L * 0.07));
  }
  if (roof === 'truss') TECHO.disco(tools(cx, H, cd + 0.6));
}
/** Sombra de contacto bajo cada mueble: lo que lo pega al suelo. */
export function groundShade(k, b, lv, list) {
  shades();
  for (const o of list) if (o.h) { const r = [o.w * 1.28 + 0.12, o.d * 1.28 + 0.12]; k.put(new THREE.PlaneGeometry(r[0], r[1]).rotateX(-Math.PI / 2), blob, k.mtx(o.x + o.w / 2, b.ys[lv] + 0.03, o.z + o.d / 2)); }

}
export const entranceOf = (id) => ENTRANCES.find((e) => e.b === id);

