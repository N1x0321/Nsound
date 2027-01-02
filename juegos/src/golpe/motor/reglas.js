// Reglas sin dibujo: choques, línea de visión y caminos.
import { CELL, GH, GW, X0, X1, Z0, Z1 } from '../datos/ciudad.js';

export const hits = (r, x, z, rad) => {
  const dx = x - Math.max(r.x, Math.min(x, r.x + r.w));
  const dz = z - Math.max(r.z, Math.min(z, r.z + r.d));
  return dx * dx + dz * dz < rad * rad;
};
export const inside = (r, x, z) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d;

/** Mueve un cuerpo eje por eje, deslizándose por las paredes. */
export function move(solids, body, dx, dz, rad = 0.45) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3));
  for (let i = 0; i < steps; i++) {
    const nx = Math.max(X0 + rad, Math.min(X1 - rad, body.x + dx / steps));
    if (!solids.some((s) => hits(s, nx, body.z, rad))) body.x = nx;
    const nz = Math.max(Z0 + rad, Math.min(Z1 - rad, body.z + dz / steps));
    if (!solids.some((s) => hits(s, body.x, nz, rad))) body.z = nz;
  }
}

/** Distancia a la que un rayo entra en un rectángulo (Infinity si no lo toca). */
export function rayRect(x, z, dx, dz, r) {
  let t0 = 0, t1 = Infinity;
  for (const [o, d, lo, hi] of [[x, dx, r.x, r.x + r.w], [z, dz, r.z, r.z + r.d]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; }
    let a = (lo - o) / d, b = (hi - o) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return Infinity;
  }
  return t0;
}
export const rayDist = (solids, x, z, dx, dz, max) => solids.reduce((m, s) => Math.min(m, rayRect(x, z, dx, dz, s)), max);
export function sees(solids, a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  return d < 0.01 || rayDist(solids, a.x, a.z, (b.x - a.x) / d, (b.z - a.z) / d, d) >= d - 0.05;
}

const BODY = 0.34; // holgura de quien camina
export const cellX = (x) => Math.floor((x - X0) / CELL), cellZ = (z) => Math.floor((z - Z0) / CELL);
/** Marca en la rejilla lo que ocupa un estorbo. */
export function stamp(g, s, value = 1) {
  for (let j = Math.max(0, cellZ(s.z - BODY)); j <= Math.min(GH - 1, cellZ(s.z + s.d + BODY)); j++) for (let i = Math.max(0, cellX(s.x - BODY)); i <= Math.min(GW - 1, cellX(s.x + s.w + BODY)); i++) if (hits(s, X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL, BODY)) g[j * GW + i] = value;
}
/** Rejilla de medio metro con lo que se puede pisar. */
export function grid(solids, g = new Uint8Array(GW * GH)) { for (const s of solids) stamp(g, s); return g; }
/** Campo de distancias hasta un punto: quien persigue baja por él. Solo cubre una ventana alrededor. */
export function flow(g, tx, tz, reach = 56) {
  const cx = cellX(tx), cz = cellZ(tz), r = Math.ceil(reach / CELL), x0 = Math.max(0, cx - r), z0 = Math.max(0, cz - r), w = Math.min(GW, cx + r) - x0, h = Math.min(GH, cz + r) - z0;
  const f = { x0, z0, w, h, d: new Int32Array(Math.max(0, w * h)).fill(-1) };
  if (cx < 0 || cz < 0 || cx >= GW || cz >= GH) return f;
  const q = new Int32Array(w * h), dist = f.d; let n = 1; q[0] = (cz - z0) * w + cx - x0; dist[q[0]] = 0;
  for (let i = 0; i < n; i++) {
    const c = q[i], x = c % w, z = (c / w) | 0, v = dist[c] + 1;
    if (x + 1 < w && dist[c + 1] < 0 && !g[(z + z0) * GW + x + 1 + x0]) { dist[c + 1] = v; q[n++] = c + 1; }
    if (x > 0 && dist[c - 1] < 0 && !g[(z + z0) * GW + x - 1 + x0]) { dist[c - 1] = v; q[n++] = c - 1; }
    if (z + 1 < h && dist[c + w] < 0 && !g[(z + 1 + z0) * GW + x + x0]) { dist[c + w] = v; q[n++] = c + w; }
    if (z > 0 && dist[c - w] < 0 && !g[(z - 1 + z0) * GW + x + x0]) { dist[c - w] = v; q[n++] = c - w; }
  }
  return f;
}
/** Pasos hasta el destino desde un punto, o -1 si no se llega. */
export const steps = (f, x, z) => { const i = cellX(x) - f.x0, j = cellZ(z) - f.z0; return i < 0 || j < 0 || i >= f.w || j >= f.h ? -1 : f.d[j * f.w + i]; };
/** Siguiente punto al que ir desde (x, z) según el campo. */
export function next(f, x, z) {
  const cx = cellX(x) - f.x0, cz = cellZ(z) - f.z0, at = (i, j) => (i < 0 || j < 0 || i >= f.w || j >= f.h ? -1 : f.d[j * f.w + i]);
  let best = null, value = at(cx, cz);
  if (value < 0) value = Infinity;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const v = at(cx + dx, cz + dz);
    if (v < 0 || v >= value) continue;
    // sin cortar esquinas: lo que hay en medio también tiene que estar libre
    if ((Math.abs(dx) > 1 || Math.abs(dz) > 1) && at(cx + Math.round(dx / 2), cz + Math.round(dz / 2)) < 0) continue;
    if (dx && dz && (at(cx + dx, cz) < 0 || at(cx, cz + dz) < 0)) continue;
    best = { x: X0 + (cx + dx + f.x0 + 0.5) * CELL, z: Z0 + (cz + dz + f.z0 + 0.5) * CELL }; value = v;
  }
  return best;
}
