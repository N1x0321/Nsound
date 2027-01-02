// Peinados, barbas y gorros: lo que hace que dos personas con la misma cara no lo parezcan.
import { INK, line } from '../../src/golpe/personajes/lienzo.js';

const tone = (c, k) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join()})`;
/** Trazo cerrado de curvas suaves que pasa por todos los puntos. */
function blob(g, pts, fill, stroke = INK, w = 1.6) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.beginPath(); const s = mid(pts[n - 1], pts[0]); g.moveTo(...s);
  pts.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % n]))); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); }
}
const sheen = (g, c, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, tone(c, 1.25)); q.addColorStop(0.35, tone(c, 0.95)); q.addColorStop(1, tone(c, 0.66)); return q; };
const behind = (g, f) => { g.save(); g.globalCompositeOperation = 'destination-over'; f(); g.restore(); };
/** Mechones: líneas finas de sombra y de brillo que siguen la caída. */
const strands = (g, c, list) => { g.save(); for (const pts of list) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.strokeStyle = tone(c, 0.5); g.lineWidth = 1.3; g.lineCap = 'round'; g.stroke(); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(pts[0][0] + 3, pts[0][1]); g.quadraticCurveTo(pts[1][0] + 3, pts[1][1], pts[2][0] + 2, pts[2][1] - 14); g.strokeStyle = tone(c, 1.55); g.stroke(); } g.restore(); };
/** Puntas: cada mechón acaba en pico. */
const tips = (x0, x1, y, n, deep = 11) => Array.from({ length: n }, (_, i) => { const a = x0 + ((x1 - x0) * (i + 0.5)) / n, d = (i * 7) % 3; return [[a, y + d * 2], [a, y + d * 2], ...(i < n - 1 ? [[a + (x1 - x0) / n / 2, y - deep]] : [])]; }).flat();

export const HAIR = {
  /** Melena por debajo de los hombros. */
  largo(g, view, [x, y], c) {
    const f = sheen(g, c, y - 6, y + 104);
    if (view === 'back' || view === 'atras') { blob(g, [[x - 30, y + 62], [x - 31, y + 22], [x - 24, y - 3], [x, y - 9], [x + 24, y - 3], [x + 31, y + 22], [x + 30, y + 62], [x + 31, y + 82], ...tips(x + 30, x - 30, y + 100, 5)], f); strands(g, c, [-17, -8, 3, 13, 21].map((d) => [[x + d * 0.35, y + 2], [x + d * 1.3, y + 40], [x + d, y + 92]])); return; }
    if (view === 'side') { blob(g, [[x + 1, y + 2], [x + 17, y - 5], [x + 30, y + 8], [x + 34, y + 40], [x + 35, y + 78], ...tips(x + 37, x + 12, y + 99, 3), [x + 12, y + 70], [x + 11, y + 46], [x + 3, y + 30], [x - 3, y + 16]], f); strands(g, c, [[[x + 12, y + 2], [x + 22, y + 40], [x + 19, y + 88]], [[x + 20, y + 4], [x + 31, y + 44], [x + 28, y + 88]]]); return; }
    behind(g, () => blob(g, [[x, y - 5], [x + 29, y + 8], [x + 32, y + 50], [x + 33, y + 76], ...tips(x + 34, x - 34, y + 92, 6), [x - 33, y + 76], [x - 32, y + 50], [x - 29, y + 8]], f));
    for (const s of [-1, 1]) { const k = view === 'tres' && s < 0 ? 0.86 : 1; blob(g, [[x + s * 15 * k, y + 1], [x + s * 26 * k, y + 6], [x + s * 30 * k, y + 30], [x + s * 29 * k, y + 58], [x + s * 30 * k, y + 84], [x + s * 30 * k, y + 84], [x + s * 23 * k, y + 64], [x + s * 23 * k, y + 38], [x + s * 24 * k, y + 20]], f, INK, 1.1); strands(g, c, [[[x + s * 24 * k, y + 10], [x + s * 28 * k, y + 36], [x + s * 26 * k, y + 74]]]); }
  },
  /** Coleta alta. */
  coleta(g, view, [x, y], c) {
    const f = sheen(g, c, y - 4, y + 96), band = (a, b) => { g.fillStyle = '#d8344a'; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.roundRect(a - 7, b - 4, 14, 8, 3); g.fill(); g.stroke(); };
    if (view === 'back' || view === 'atras') { blob(g, [[x, y - 8], [x + 27, y - 2], [x + 30, y + 22], [x + 23, y + 46], [x, y + 50], [x - 23, y + 46], [x - 30, y + 22], [x - 27, y - 2]], f); blob(g, [[x - 6, y + 16], [x + 7, y + 16], [x + 15, y + 46], [x + 11, y + 88], [x + 2, y + 100], [x - 9, y + 84], [x - 13, y + 44]], f); strands(g, c, [[[x - 3, y + 24], [x - 7, y + 56], [x, y + 90]], [[x + 3, y + 24], [x + 9, y + 54], [x + 5, y + 84]]]); band(x, y + 17); return; }
    if (view === 'side') { blob(g, [[x + 2, y + 12], [x + 20, y + 4], [x + 31, y + 18], [x + 24, y + 42], [x + 12, y + 46], [x + 7, y + 30]], f); behind(g, () => blob(g, [[x + 24, y + 8], [x + 40, y + 10], [x + 50, y + 36], [x + 46, y + 78], [x + 36, y + 90], [x + 33, y + 56], [x + 27, y + 26]], f)); band(x + 30, y + 14); return; }
    behind(g, () => blob(g, [[x + 8, y - 6], [x + 30, y - 2], [x + 41, y + 30], [x + 36, y + 70], [x + 30, y + 82], [x + 30, y + 82], [x + 25, y + 44], [x + 20, y + 14]], f));
  },
  /** Afro redondo. */
  rizo(g, view, [x, y], c) {
    const f = sheen(g, c, y - 24, y + 50), ring = (r, n, a0, a1, cy = y + 16) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n, q = r * (i % 2 ? 1.08 : 0.97); return [x + Math.cos(a) * q, cy + Math.sin(a) * q * 0.98]; });
    if (view === 'back' || view === 'atras') blob(g, ring(39, 20, 0, Math.PI * 2), f);
    else { const dx = view === 'side' ? 8 : 0; g.save(); g.translate(dx, 0); behind(g, () => blob(g, ring(38, 20, 0, Math.PI * 2), f)); g.restore(); blob(g, [[x - 26, y + 18], [x - 33, y - 2], [x - 20, y - 19], [x, y - 24], [x + 21, y - 19], [x + 33, y - 2], [x + 26, y + 18], [x + 15, y + 10], [x, y + 13], [x - 15, y + 10]], f); if (view === 'side') blob(g, [[x + 6, y + 6], [x + 30, y - 2], [x + 42, y + 18], [x + 34, y + 44], [x + 20, y + 48], [x + 14, y + 30]], f); }
    g.strokeStyle = tone(c, 1.7); g.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 8 + (i % 5) * 5.4, px = x + Math.cos(a) * r, py = y - 4 + Math.sin(a) * r * 0.45; g.beginPath(); g.arc(px, py, 2.6, a, a + 3.6); g.stroke(); }
  },
  /** Barba cerrada y bigote. */
  barba(g, view, [x, y], c) {
    if (view === 'back' || view === 'atras') return; const f = tone(c, 0.9);
    const tash = (a, b, w) => blob(g, [[a - w, b + 2], [a - w * 0.5, b - 2.5], [a, b - 1], [a + w * 0.5, b - 2.5], [a + w, b + 2], [a, b + 2.5]], f, null);
    if (view === 'front') { blob(g, [[x - 26, y + 36], [x - 22, y + 40], [x - 20, y + 56], [x - 11, y + 66], [x, y + 65], [x + 11, y + 66], [x + 20, y + 56], [x + 22, y + 40], [x + 26, y + 36], [x + 24, y + 60], [x + 13, y + 76], [x, y + 81], [x - 13, y + 76], [x - 24, y + 60]], f, INK, 1); tash(x, y + 57, 9); }
    else if (view === 'side') { blob(g, [[x + 3, y + 38], [x + 1, y + 54], [x - 10, y + 64], [x - 22, y + 64], [x - 25, y + 71], [x - 13, y + 78], [x + 2, y + 69], [x + 10, y + 50], [x + 9, y + 38]], f, INK, 1); tash(x - 21, y + 56, 5); }
    else { blob(g, [[x + 17, y + 36], [x + 13, y + 54], [x + 2, y + 65], [x - 13, y + 65], [x - 21, y + 60], [x - 19, y + 72], [x - 6, y + 80], [x + 9, y + 73], [x + 20, y + 56], [x + 23, y + 38]], f, INK, 1); tash(x - 11, y + 56, 8); }
  },
  /** Gorro de punto. */
  gorro(g, view, [x, y], c) {
    const d = view === 'side' ? 2 : 0, f = sheen(g, c, y - 12, y + 28); blob(g, [[x - 29 + d, y + 22], [x - 31 + d, y + 2], [x - 20 + d, y - 11], [x + d, y - 15], [x + 21 + d, y - 11], [x + 32 + d, y + 2], [x + 30 + d, y + 22], [x + d, y + 20]], f);
    g.fillStyle = tone(c, 0.76); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x - 30 + d, y + 14, 60, 13, 5); g.fill(); g.stroke(); for (let i = -25; i < 28; i += 5) line(g, tone(c, 0.5), 1, [[x + d + i, y + 16], [x + d + i, y + 25]]);
  },
  /** Gorra de visera. */
  gorra(g, view, [x, y], c) {
    const f = sheen(g, c, y - 10, y + 24);
    if (view === 'side') { blob(g, [[x - 27, y + 20], [x - 28, y + 2], [x - 14, y - 9], [x + 10, y - 11], [x + 27, y - 1], [x + 31, y + 22], [x + 4, y + 20]], f); blob(g, [[x - 20, y + 15], [x - 40, y + 20], [x - 49, y + 26], [x - 38, y + 27], [x - 12, y + 24]], tone(c, 0.72)); return; }
    blob(g, [[x - 29, y + 22], [x - 30, y + 2], [x - 17, y - 9], [x, y - 12], [x + 17, y - 9], [x + 30, y + 2], [x + 29, y + 22], [x, y + 18]], f); line(g, tone(c, 0.6), 1, [[x, y - 9], [x, y + 12]]);
    if (view === 'back' || view === 'atras') { g.fillStyle = '#4a3024'; g.beginPath(); g.ellipse(x, y + 20, 9, 7, 0, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(); } else { const s = view === 'tres' ? -6 : 0; blob(g, [[x - 25 + s, y + 16], [x + s, y + 11], [x + 25 + s, y + 16], [x + 28 + s, y + 26], [x + s, y + 23], [x - 28 + s, y + 26]], tone(c, 0.72)); }
  },
};
