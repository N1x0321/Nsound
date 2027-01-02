// Estorbos, vista y cobertura de la partida.
import { W, H } from '../datos/ciudad.js';
import { hits, sees } from './reglas.js';
import { G } from './estado.js';

/** Listas de lo que tapa la vista (alto) y de lo que para balas (también los coches). */
export function relist() { G.tall = G.solids.filter((s) => s.h >= 1.6 && !s.glass); G.cover = G.solids.filter((s) => s.h >= 1.4 && !s.glass); }
export function block(r) { for (let z = Math.max(0, Math.floor(r.z - 1)); z < Math.min(H, r.z + r.d + 1); z++) for (let x = Math.max(0, Math.floor(r.x - 1)); x < Math.min(W, r.x + r.w + 1); x++) if (hits(r, x + 0.5, z + 0.5, 0.4)) G.grid[z * W + x] = 1; }
export const near = (o) => G.solids.filter((s) => s.x < o.x + 3 && s.x + s.w > o.x - 3 && s.z < o.z + 3 && s.z + s.d > o.z - 3);
export const see = (a, b) => sees(G.tall, a, b);
