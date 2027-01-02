// Destino marcado en el mapa y la ruta por calle hasta él.
import { at, byId } from '../datos/edificios.js';
import { route } from './calles.js';
import { dist } from './util.js';
import { G } from './estado.js';
import { say } from './gente.js';
import { under } from '../datos/refugio.js';

export function setWay(x, z, name = 'Destino', o = {}) { G.way = { x, z, name, ...o }; G.wayT = 0; }
export const clearWay = () => { G.way = null; G.path = null; };
/** Adónde lleva el GPS: lo marcado a mano, el encargo o el contrato. */
export const goalNow = () => G.way || G.errand?.goal || (G.job && !G.secured ? { ...at(byId[G.job.b], 0, -2), name: byId[G.job.b].name } : null);
export function updateGps(dt) {
  const p = G.p, g = goalNow(); if (!g || p.lv || under(p)) { G.path = null; return; }
  if (G.way && dist(G.way, p) < 14) { say(`Has llegado: ${G.way.name}.`, 3); clearWay(); return; }
  if ((G.wayT = (G.wayT || 0) - dt) > 0) return; G.wayT = 0.8; G.path = route({ x: p.x, z: p.z }, g);
}
