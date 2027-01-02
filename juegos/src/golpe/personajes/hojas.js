// Las hojas del chico: qué dibujo hay en cada sitio y cómo copiarlo. Todos comparten escala y punto de apoyo.
import LAY from '../arte/personaje/hojas.json';
import { CW, CH, FOOT, canvas, loadImg } from './lienzo.js';

const urls = import.meta.glob('../arte/personaje/*.webp', { eager: true, query: '?url', import: 'default' });
export const sheetUrl = (name) => urls[`../arte/personaje/${name}.webp`];
/** Si a un conjunto le falta una postura, cuál la sustituye. */
const SPARE = { baile: 'lata', cuclillas: 'lata', f0: 'lata', f1: 'lata', e0: 'esp', e1: 'esp', f0M: 'lataM', f1M: 'lataM', e0M: 'espM', e1M: 'espM', tresM: 'espM' };
/** Hoja lista para pintar. half: a media resolución, para los móviles. */
export function sheetFrom(parts, half) {
  const at = {}; for (const { img, poses } of parts) { let src = img, k = 1; if (half) { k = 0.5; src = canvas(img.width / 2, img.height / 2); src.getContext('2d').drawImage(img, 0, 0, src.width, src.height); } for (const n in poses) at[n] = [src, k, ...poses[n]]; }
  const has = (n) => !!at[n], pick = (n) => at[n] || at[SPARE[n]];
  /** Copia un trozo de una postura, en las medidas del dibujo (264 × 456). */
  const cell = (g, n, x = 0, y = 0, w = CW, h = CH, dx = x, dy = y, dw = w, dh = h) => {
    const q = pick(n); if (!q || w <= 0 || h <= 0) return; const [src, k, sx, sy, pw, ph, px, py] = q, l = CW / 2 - px / 2, t = FOOT - py / 2, a = Math.max(x, l), b = Math.max(y, t), c = Math.min(x + w, l + pw / 2), d = Math.min(y + h, t + ph / 2); if (c <= a || d <= b) return;
    const kx = dw / w, ky = dh / h; g.drawImage(src, (sx + (a - l) * 2) * k, (sy + (b - t) * 2) * k, (c - a) * 2 * k, (d - b) * 2 * k, dx + (a - x) * kx, dy + (b - y) * ky, (c - a) * kx, (d - b) * ky);
  };
  return { has, pick, cell };
}
export async function loadSheet(name, half) { const names = [name, `${name}-m`].filter((n) => LAY[n]), imgs = await Promise.all(names.map((n) => loadImg(sheetUrl(n)))); return sheetFrom(names.map((n, i) => ({ img: imgs[i], poses: LAY[n] })), half); }
