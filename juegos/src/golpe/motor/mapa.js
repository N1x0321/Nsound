// Estorbos, vista y caminos por planta. Cada cosa vive en una planta (lv); la 0 es la calle.
import { CELL, GH, GW, X0, Z0 } from '../datos/ciudad.js';
import { BUILDINGS, byId, rectOf } from '../datos/edificios.js';
import { cellX, cellZ, flow, grid, hits, rayDist, sees, stamp } from './reglas.js';
import { Hash } from './rejilla.js';
import { fit } from './equipo.js';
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
  G.near = G.by.map((a) => new Hash(a)); G.high = G.tall.map((a) => new Hash(a)); G.stop = G.cover.map((a) => new Hash(a));
}
/** Solo lo que un rayo puede tocar: así no importa lo grande que sea la ciudad. */
const ray = (hash, x, z, dx, dz, max) => hash.in(Math.min(x, x + dx * max), Math.min(z, z + dz * max), Math.max(x, x + dx * max), Math.max(z, z + dz * max));
export const wallDist = (lv, x, z, dx, dz, max) => rayDist(ray(G.high[lv], x, z, dx, dz, max), x, z, dx, dz, max);
export const coverDist = (lv, x, z, dx, dz, max) => rayDist(ray(G.stop[lv], x, z, dx, dz, max), x, z, dx, dz, max);
/** Añade estorbos sobre la marcha (al amueblar un local nuevo). */
export function addSolids(list) { G.solids.push(...list); for (const s of list) { const l = lvOf(s); G.by[l].push(s); G.near[l].add(s); if (s.h >= 1.05 && !s.glass) { G.cover[l].push(s); G.stop[l].add(s); if (s.h >= 1.6) { G.tall[l].push(s); G.high[l].add(s); } } stamp(G.grids[l], s); } G.paths.clear(); }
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
export function refresh(x, z, r = 4) { const g = G.grids[0], list = G.near[0].in(x - r - 1, z - r - 1, x + r + 1, z + r + 1); for (let j = Math.max(0, cellZ(z - r)); j < Math.min(GH, cellZ(z + r)); j++) for (let i = Math.max(0, cellX(x - r)); i < Math.min(GW, cellX(x + r)); i++) g[j * GW + i] = list.some((s) => hits(s, X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL, 0.34)) ? 1 : 0; G.paths.clear(); }
export const near = (o) => G.near[lvOf(o)].around(o, 3);
export const see = (a, b) => sameLv(a, b) && sees(G.high[lvOf(a)].in(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)), a, b);
/** Campo de distancias hasta un punto fijo de una planta, guardado para reutilizarlo. */
export function pathField(lv, goal) {
  const key = `${lv},${goal.x | 0},${goal.z | 0}`;
  if (!G.paths.has(key)) { if (G.paths.size > fit.paths) G.paths.clear(); G.paths.set(key, flow(G.grids[lv], goal.x, goal.z)); }
  return G.paths.get(key);
}
