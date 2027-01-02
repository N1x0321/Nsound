// Rutas de guardias, cámaras, civiles, zonas prohibidas y entradas de la policía.
import { at, rectOf, BUILDINGS, byId } from './edificios.js';

const B = (id) => byId[id];
const P = (id, x, d) => at(B(id), x, d);
const zone = (id, x0, x1, d0, d1) => rectOf(B(id), x0, x1, d0, d1);
export const RESTRICTED = [
  ...BUILDINGS.filter((b) => b.door).map((b) => zone(b.id, -b.in, b.in, b.part, b.d)),
  zone('bodega', -19, 19, 0, 27), { x: 69, z: 1, w: 56, d: 35.7 },
];
const route = (id, ...pts) => pts.map(([x, d]) => { const p = P(id, x, d); return [p.x, p.z]; });
export const GUARDS = [
  route('medallo', [-2, 2], [2, 6.6]), route('medallo', [-5, 11], [2, 15]), route('banco', [-8, 6.6], [8, 6.6]), route('banco', [0, 1.6], [0, 6.8]), route('sneaker', [6.4, 2], [6.4, 7]), route('estudio', [7.4, 2], [7.4, 12]),
  route('fusion', [0, 2], [0, 6.8]), route('fusion', [5, 15], [-2, 15]), route('after', [6, 3], [6, 9.6]), route('casino', [0, 2], [6.6, 9.6]), route('casino', [5, 13], [-4, 16.4]), route('joyeria', [1.6, 2], [6.6, 7]), route('joyeria', [3, 11], [3, 15.6]),
  route('bodega', [0, 3], [0, 22]), route('bodega', [-16, 10.4], [-5, 10.4]), route('bodega', [15, 12], [5, 17]), route('torre', [-7.4, 3], [-7.4, 12]), route('torre', [-2, 12], [5, 12]),
  route('mansion', [2, 2], [-4, 5.8]), route('mansion', [6, 9], [1, 11.4]), [[74, 20], [74, 34]], [[88, 33], [106, 33]], [[98, 20], [88, 20]], [[120, 22], [110, 24]],
];
export const CAMERAS = [
  ['medallo', -8.6, 9, 0.9], ['banco', 8.6, 1, 2.2], ['sneaker', -8.6, 9, 0.9], ['fusion', 8.6, 9, 2.2], ['casino', 8.6, 12.4, 2.2], ['joyeria', 8.6, 9, 2.2], ['bodega', -18, 1, 0.9], ['bodega', 18, 26, 3.9], ['torre', 8.6, 9, 2.2], ['mansion', 10.4, 7.8, 2.2],
].map(([id, x, d, a]) => { const b = B(id), p = at(b, x, d), q = at(b, x + Math.cos(a), d + Math.sin(a)); return { ...p, a: Math.atan2(q.z - p.z, q.x - p.x) }; }).concat([{ x: 86.2, z: 35.9, a: -1.9 }, { x: 107.4, z: 35.9, a: -1.2 }]);
export const CIVILIANS = [
  ...[['medallo', 0, 4], ['medallo', 2.4, 1.4], ['banco', -3, 2.4], ['banco', 3, 2.4], ['banco', -7, 3], ['sneaker', -4, 2], ['sneaker', 2, 3], ['estudio', 5, 4], ['fusion', -1.6, 3], ['after', -4, 4], ['after', 0, 6], ['after', 3, 5], ['after', -1, 8.4], ['after', 4, 8], ['casino', -4.6, 2.6], ['casino', 3.6, 2.2], ['casino', 0, 5.6], ['casino', 4, 7], ['joyeria', -4, 2], ['joyeria', 3, 2.6], ['torre', -2, 2.6], ['torre', 0, 7]].map(([b, x, d]) => { const p = P(b, x, d); return [p.x, p.z]; }),
  [30, 39], [70, 52.4], [110, 39], [165, 52.4], [190, 39], [20, 95], [90, 95], [145, 108], [180, 95], [12, 126], [36, 126], [24, 118], [48, 70], [54.5, 84], [126.8, 60], [139, 126], [54.4, 130], [190, 64],
];
/** Por dónde entran las patrullas. */
export const COP_SPAWNS = [[3, 45], [197, 45], [61, 3], [61, 147], [133, 3], [133, 147], [3, 101], [197, 101]];
