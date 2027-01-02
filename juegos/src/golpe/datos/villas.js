// Parcelas de las mansiones: tapia, portón, garaje, piscina, jardín y coche en la puerta. Medidas mirando a la fachada.
import { at, rectOf, VILLAS } from './edificios.js';

/** Medio ancho de la parcela, fondo del jardín delantero y dónde queda el portón. */
export const PLOT = { hw: 20.25, front: -14, gate: 9, gateHw: 3.3 };
const POOLS = [[[-19, -9, -11.5, -5]], [[-17.5, -10.5, -11.5, -5]], [[-19, -8.5, -11.5, -8], [-19, -14, -8, -3.5]], [[-19.2, -7.6, -10.6, -6.4]]];
export const poolOf = (b) => POOLS[b.look.pool];
/** Fondo del jardín trasero: las manzanas bajas tienen más sitio. */
export const backOf = (b) => b.d + 11.2;
const TREES = [[-18.6, 2], [-18.8, 9], [-16, 15.5], [-6, 20], [3, 19.4], [11, 20.4], [18.4, 16], [-13.6, 4.4], [1.4, -12.4], [-4.6, -12.6], [19.2, -12.8]];
export const GARDENS = VILLAS.map((b) => {
  const r = (x0, x1, d0, d1, h, o) => ({ ...rectOf(b, x0, x1, d0, d1), h, ...o }), { hw, front, gate, gateHw } = PLOT, back = backOf(b), glass = b.look.model % 3 !== 1;
  const solids = [r(-hw, gate - gateHw, front, front + 0.4, 2.2, { glass }), r(gate + gateHw, hw, front, front + 0.4, 2.2, { glass }), r(-hw, -hw + 0.4, front, back, 2.2), r(hw - 0.4, hw, front, back, 2.2), r(-hw, hw, back - 0.4, back, 2.2), r(12.2, 19.6, 0, 9, 3.6), ...poolOf(b).map((q) => r(...q, 0.2, { glass: true })), r(-6.4, -3.6, -9.4, -7.2, 0.9)];
  const trees = TREES.filter((_, i) => (i * 3 + b.look.garden) % 4 !== 1).map(([x, d], i) => [(i + b.look.garden) % 3 ? 'arbol' : 'palmera', x, d]);
  return { b, back, solids: [...solids, ...trees.map(([, x, d]) => r(x - 0.25, x + 0.25, d - 0.25, d + 0.25, 2.6))], trees: trees.map(([k, x, d]) => { const p = at(b, x, d); return [k, p.x, p.z, 0]; }), car: { ...at(b, 15.9, -5.2), yaw: b.f === 's' ? 0 : Math.PI }, area: rectOf(b, -hw, hw, front, back) };
});
export const gardenOf = (id) => GARDENS.find((g) => g.b.id === id);
