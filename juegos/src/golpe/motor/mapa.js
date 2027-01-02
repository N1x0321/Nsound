// Estorbos, vista y caminos por planta. Cada cosa vive en una planta (lv); la 0 es la calle.
import { CELL, GH, GW, X0, Z0 } from '../datos/ciudad.js';
import { BUILDINGS, byId, rectOf } from '../datos/edificios.js';
import { cellX, cellZ, flow, grid, hits, sees, stamp } from './reglas.js';
import { G } from './estado.js';

export const LV = [0, 1, 2];
export const lvOf = (o) => o.lv || 0;
export const sameLv = (a, b) => lvOf(a) === lvOf(b);
/** Altura del suelo de una planta en un edificio. */
export const floorY = (b, lv) => (lv ? byId[b].ys[lv] : 0);

/** Listas por planta: lo que tapa la vista (alto), lo que para balas (también coches) y todo lo que estorba. */
export function relist() {
  G.by = LV.map((l) => G.solids.filter((s) => lvOf(s) === l));
  G.tall = G.by.map((a) => a.filter((s) => s.h >= 1.6 && !s.glass));
  G.cover = G.by.map((a) => a.filter((s) => s.h >= 1.05 && !s.glass));
}
/** Rejilla de cada planta; arriba solo se pisa dentro de los edificios que llegan a esa altura. */
export function regrid(only) {
  G.grids ||= [];
  for (const l of only ?? LV) {
    const g = new Uint8Array(GW * GH);
    if (l) { g.fill(1); for (const b of BUILDINGS) if (b.levels.length > l) { const r = rectOf(b, -b.in, b.in, 0.5, b.d - 0.4); for (let z = cellZ(r.z + 0.3); z <= cellZ(r.z + r.d - 0.3); z++) for (let x = cellX(r.x + 0.3); x <= cellX(r.x + r.w - 0.3); x++) g[z * GW + x] = 0; } }
    grid(G.by[l], g);
    G.grids[l] = g;
  }
  G.paths.clear(); G.fieldT = 0;
}
export const block = (r) => stamp(G.grids[lvOf(r)], r);
/** Rehace solo un trozo de la rejilla de la calle (al quitar un coche). */
export function refresh(x, z, r = 4) { const g = G.grids[0], list = G.by[0].filter((s) => s.x < x + r + 1 && s.x + s.w > x - r - 1 && s.z < z + r + 1 && s.z + s.d > z - r - 1); for (let j = Math.max(0, cellZ(z - r)); j < Math.min(GH, cellZ(z + r)); j++) for (let i = Math.max(0, cellX(x - r)); i < Math.min(GW, cellX(x + r)); i++) g[j * GW + i] = list.some((s) => hits(s, X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL, 0.34)) ? 1 : 0; G.paths.clear(); }
export const near = (o) => G.by[lvOf(o)].filter((s) => s.x < o.x + 3 && s.x + s.w > o.x - 3 && s.z < o.z + 3 && s.z + s.d > o.z - 3);
export const see = (a, b) => sameLv(a, b) && sees(G.tall[lvOf(a)], a, b);
/** Campo de distancias hasta un punto fijo de una planta, guardado para reutilizarlo. */
export function pathField(lv, goal) {
  const key = `${lv},${goal.x | 0},${goal.z | 0}`;
  if (!G.paths.has(key)) { if (G.paths.size > 70) G.paths.clear(); G.paths.set(key, flow(G.grids[lv], goal.x, goal.z)); }
  return G.paths.get(key);
}
