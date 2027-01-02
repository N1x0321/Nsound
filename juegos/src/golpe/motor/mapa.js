// Estorbos, vista y caminos por planta. Cada cosa vive en una planta (lv); la 0 es la calle.
import { W, H } from '../datos/ciudad.js';
import { BUILDINGS, byId, rectOf } from '../datos/edificios.js';
import { hits, inside, grid, flow, sees } from './reglas.js';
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
    const g = grid(G.by[l]);
    if (l) { const rooms = BUILDINGS.filter((b) => b.levels.length > l).map((b) => rectOf(b, -b.in, b.in, 0.5, b.d - 0.4)); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (!rooms.some((r) => inside(r, x + 0.5, z + 0.5))) g[z * W + x] = 1; }
    G.grids[l] = g;
  }
  G.paths.clear(); G.fieldT = 0;
}
export function block(r) { const g = G.grids[lvOf(r)]; for (let z = Math.max(0, Math.floor(r.z - 1)); z < Math.min(H, r.z + r.d + 1); z++) for (let x = Math.max(0, Math.floor(r.x - 1)); x < Math.min(W, r.x + r.w + 1); x++) if (hits(r, x + 0.5, z + 0.5, 0.4)) g[z * W + x] = 1; }
/** Rehace solo un trozo de la rejilla de la calle (al quitar un coche). */
export function refresh(x, z, r = 4) { const g = G.grids[0]; for (let j = Math.max(0, Math.floor(z - r)); j < Math.min(H, z + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(W, x + r); i++) g[j * W + i] = G.by[0].some((s) => hits(s, i + 0.5, j + 0.5, 0.4)) ? 1 : 0; G.paths.clear(); }
export const near = (o) => G.by[lvOf(o)].filter((s) => s.x < o.x + 3 && s.x + s.w > o.x - 3 && s.z < o.z + 3 && s.z + s.d > o.z - 3);
export const see = (a, b) => sameLv(a, b) && sees(G.tall[lvOf(a)], a, b);
/** Campo de distancias hasta un punto fijo de una planta, guardado para reutilizarlo. */
export function pathField(lv, goal) {
  const key = `${lv},${goal.x | 0},${goal.z | 0}`;
  if (!G.paths.has(key)) { if (G.paths.size > 70) G.paths.clear(); G.paths.set(key, flow(G.grids[lv], goal.x, goal.z)); }
  return G.paths.get(key);
}
