// Prepara la hoja de cada persona: todas sus posturas ya vestidas, en un solo dibujo, con su mapa de relieve.
import { CW, CH, FOOT, canvas } from '../../src/golpe/personajes/lienzo.js';
import { compose } from '../../src/golpe/personajes/postura.js';
import { loadSheet } from '../../src/golpe/personajes/hojas.js';
import { relief } from '../../src/golpe/personajes/relieve.js';
import { recolor } from './color.js';
import { KINDS, over } from './tipos.js';

const ALL = ['f0', 'f1', 'e0', 'e1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'senala', 'lata', 'movil', 'esp', 'bebe', 'baile', 'mando', 'relax', 'cuclillas'];
/** La hoja del conjunto, recoloreada postura a postura. */
async function dressed(def) {
  const base = await loadSheet(def.sheet), at = {}; for (const n of ALL) { const c = canvas(CW * 2, CH * 2), g = c.getContext('2d', { willReadFrequently: true }); g.scale(2, 2); base.cell(g, n); g.setTransform(1, 0, 0, 1, 0, 0); if (def.hair || def.cloth) g.putImageData(recolor(g.getImageData(0, 0, c.width, c.height), 2, n, def), 0, 0); at[n] = c; }
  return { has: (n) => !!at[n], cell: (g, n, x = 0, y = 0, w = CW, h = CH, dx = x, dy = y, dw = w, dh = h) => { if (w > 0 && h > 0) g.drawImage(at[n], x * 2, y * 2, w * 2, h * 2, dx, dy, dw, dh); } };
}
/** Recorte justo del dibujo. */
function trim(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
/** Coloca los recortes en estantes y devuelve el alto de la hoja. */
function shelve(cut, W) { let x = 4, y = 4, row = 0; for (const q of cut) { if (x + q.w + 4 > W) { x = 4; y += row + 8; row = 0; } q.u = x; q.v = y; x += q.w + 8; row = Math.max(row, q.h); } return Math.ceil((y + row + 4) / 16) * 16; }
const WALK = [7, 6, 1, 2, 3]; // del pie derecho al izquierdo
/** Horno: devuelve la hoja, el relieve y dónde está cada postura, en metros y en fracciones de hoja. */
window.bake = async (kind, k = 1, W = 1024) => {
  const def = KINDS[kind], sheet = await dressed(def), look = { hand: def.hand, over: over(def) }, list = [], civ = !def.gear, add = (name, o) => list.push([name, compose(sheet, { look, gun: def.gun, ...o }, k)]);
  for (const armed of civ ? [false] : [false, true]) { const q = armed ? 'A' : ''; for (let i = 0; i < 6; i++) add(`s${i}${q}`, { view: 'side', phase: 1 + Math.ceil((i * 8) / 6), armed }); if (!armed) add('s', { view: 'side', phase: 0 }); WALK.forEach((phase, i) => { add(`f${i}${q}`, { view: 'front', phase, armed }); add(`b${i}${q}`, { view: 'back', phase, armed }); }); }
  if (civ) for (const still of def.iris ? ['lata', 'movil', 'esp', 'cuclillas', 'mando', 'relax', 'baile'] : ['lata', 'movil', 'esp', 'bebe', 'cuclillas', 'mando', 'relax', 'baile']) { if (def.sheet === 'abrigo' && ['baile', 'cuclillas'].includes(still)) continue; add(still, { still, view: 'front' }); }
  const cut = list.map(([name, c]) => ({ name, ...trim(c) })).sort((a, b) => b.h - a.h), H = shelve(cut, W), out = canvas(W, H), g = out.getContext('2d'), z = canvas(W / 4, H / 4), gz = z.getContext('2d'); gz.fillStyle = '#000'; gz.fillRect(0, 0, z.width, z.height); const poses = {};
  for (const q of cut) { const one = canvas(q.w, q.h); one.getContext('2d').drawImage(q.c, -q.x, -q.y); g.drawImage(one, q.u, q.v); const rw = Math.ceil(q.w / 4), rh = Math.ceil(q.h / 4); gz.drawImage(relief(one, rw, rh, 6 * k), q.u / 4, q.v / 4, q.w / 4, q.h / 4); poses[q.name] = [q.u, q.v, q.w, q.h, Math.round((CW / 2) * k - q.x), Math.round(FOOT * k - q.y)]; }
  return { W, H, k, size: def.size, poses, map: out.toDataURL('image/png'), rel: z.toDataURL('image/png') };
};
/** La hoja de un conjunto entero recoloreado, al doble: el uniforme que se pone el chico. */
window.outfit = async (kind, names) => {
  const sheet = await dressed(KINDS[kind]), W = 2048, cut = names.map((name) => { const c = canvas(CW * 2, CH * 2), g = c.getContext('2d', { willReadFrequently: true }); g.scale(2, 2); sheet.cell(g, name); return { name, ...trim(c) }; }).sort((a, b) => b.h - a.h);
  const H = shelve(cut, W), out = canvas(W, H), g = out.getContext('2d'), poses = {}; for (const q of cut) { g.drawImage(q.c, q.x, q.y, q.w, q.h, q.u, q.v, q.w, q.h); poses[q.name] = [q.u, q.v, q.w, q.h, CW - q.x, FOOT * 2 - q.y]; }
  return { poses, map: out.toDataURL('image/png') };
};
window.ready = true;
