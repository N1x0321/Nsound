// El volumen de cada dibujo: cuanto más dentro de la silueta, más sale. Con eso gira, coge luz y deja de parecer un cartel.
import { canvas } from './lienzo.js';

/** Mapa de alturas de un dibujo, en gris y a tamaño reducido. round: a cuántos puntos del borde llega arriba. */
export function relief(cv, w, h, round) {
  const out = canvas(w, h), g = out.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), p = im.data, d = new Float32Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let i = 0; i < d.length; i++) d[i] = p[i * 4 + 3] > 110 ? 1e3 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  // perfil redondeado, más un poco del propio sombreado del dibujo
  for (let i = 0; i < d.length; i++) { const e = 1 - Math.min(1, d[i] / round); d[i] = d[i] ? Math.sqrt(1 - e * e) * 0.86 + ((p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 765) * 0.14 : 0; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = a || b ? 1 : 2; s += at(x + a, y + b) * k; n += k; } const i = (y * w + x) * 4; p[i] = p[i + 1] = p[i + 2] = (s / n) * 255; p[i + 3] = 255; }
  g.putImageData(im, 0, 0); return out;
}
