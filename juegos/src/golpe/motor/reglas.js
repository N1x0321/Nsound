// Reglas sin dibujo: choques, línea de visión y caminos.
import { W, H } from '../datos/ciudad.js';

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
    const nx = Math.max(rad, Math.min(W - rad, body.x + dx / steps));
    if (!solids.some((s) => hits(s, nx, body.z, rad))) body.x = nx;
    const nz = Math.max(rad, Math.min(H - rad, body.z + dz / steps));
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

/** Rejilla de 1 m con lo que se puede pisar. */
export function grid(solids, rad = 0.4) {
  const g = new Uint8Array(W * H);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) g[z * W + x] = solids.some((s) => hits(s, x + 0.5, z + 0.5, rad)) ? 1 : 0;
  return g;
}
/** Campo de distancias hasta un punto: quien persigue baja por él. */
export function flow(g, tx, tz) {
  const dist = new Int32Array(W * H).fill(-1);
  const start = Math.floor(tz) * W + Math.floor(tx);
  if (!(start >= 0 && start < W * H)) return dist;
  const q = [start];
  dist[start] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % W, z = (c / W) | 0;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      const n = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || g[n] || dist[n] >= 0) continue;
      dist[n] = dist[c] + 1;
      q.push(n);
    }
  }
  return dist;
}
/** Siguiente punto al que ir desde (x, z) según el campo. */
export function next(dist, x, z) {
  const cx = Math.floor(x), cz = Math.floor(z);
  let best = null, value = dist[cz * W + cx];
  if (value < 0) value = Infinity;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const nx = cx + dx, nz = cz + dz;
    if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
    const v = dist[nz * W + nx];
    if (v < 0 || v >= value) continue;
    if (dx && dz && (dist[cz * W + nx] < 0 || dist[nz * W + cx] < 0)) continue; // sin cortar esquinas
    best = { x: nx + 0.5, z: nz + 0.5 }; value = v;
  }
  return best;
}
