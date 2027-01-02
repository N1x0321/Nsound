// Rutas de guardias, cámaras, civiles, zonas prohibidas y entradas de la policía.
import { at, rectOf, BUILDINGS, byId, partOf, CLASSIC } from './edificios.js';
import { GARDENS } from './villas.js';

const B = (id) => byId[id];
const P = (id, x, d) => at(B(id), x, d);
const zone = (id, x0, x1, d0, d1) => rectOf(B(id), x0, x1, d0, d1);
const UPPER = CLASSIC.flatMap((b) => b.levels.map((_, lv) => [b.id, lv]).slice(1));
/** Plantas altas donde cualquiera puede estar (menos su trastienda). */
const PUBLIC = ['medallo2', 'after1', 'casino1', 'fusion2'];
export const RESTRICTED = [
  ...BUILDINGS.filter((b) => b.door && !(b.far && b.villa)).map((b) => zone(b.id, -b.in, b.in, b.part, b.d)),
  zone('bodega', -19, 19, 0, 27), { x: 69, z: 1, w: 56, d: 35.7 },
  ...UPPER.filter(([id, lv]) => !PUBLIC.includes(id + lv)).map(([id, lv]) => ({ ...zone(id, -B(id).in, B(id).in, 0, B(id).d), lv })),
  ...PUBLIC.map((k) => { const id = k.slice(0, -1), lv = +k.at(-1), b = B(id); return { ...zone(id, -b.in, b.in, partOf(b, lv).part, b.d), lv }; }),
];
const route = (id, ...pts) => pts.map(([x, d]) => { const p = P(id, x, d); return [p.x, p.z]; });
/** Rutas: [puntos, planta]. */
export const GUARDS = [
  route('medallo', [-2, 2], [2, 6.6]), route('medallo', [-5, 11], [2, 15]), route('banco', [-8, 6.6], [8, 6.6]), route('banco', [0, 1.6], [0, 6.8]), route('sneaker', [6.4, 2], [6.4, 7]), route('estudio', [7.4, 2], [7.4, 12]),
  route('fusion', [0, 2], [0, 6.8]), route('fusion', [5, 15], [-2, 15]), route('after', [6, 3], [6, 9.6]), route('casino', [0, 2], [6.6, 9.6]), route('casino', [5, 13], [-4, 16.4]), route('joyeria', [1.6, 2], [6.6, 7]), route('joyeria', [3, 11], [3, 15.6]),
  route('bodega', [0, 3], [0, 22]), route('bodega', [-16, 10.4], [-5, 10.4]), route('bodega', [15, 12], [5, 17]), route('torre', [-7.4, 3], [-7.4, 12]), route('torre', [-2, 12], [5, 12]),
  route('mansion', [2, 2], [-4, 5.8]), route('mansion', [6, 9], [1, 11.4]), [[74, 20], [74, 34]], [[88, 33], [106, 33]], [[98, 20], [88, 20]], [[120, 22], [110, 24]],
].map((pts) => ({ pts, lv: 0 })).concat(UPPER.flatMap(([id, lv]) => {
  const b = B(id), { part } = partOf(b, lv), w = b.in - 3, pts = [[-w, part - 1], [0, part - 1], [0, part + 1.2], [w, part + 1.2], [-w, part + 1.2], [0, part + 1.2], [0, part - 1]];
  return [{ pts: route(id, ...pts), lv }, ...(lv === b.levels.length - 1 ? [{ pts: route(id, [w, part - 1], [-1.6, part - 1]), lv }] : [])];
}))
/** Las casas nuevas son privadas: jardín y todas sus plantas. */
RESTRICTED.push(...GARDENS.map((g) => g.area), ...GARDENS.flatMap(({ b }) => b.levels.slice(1).map((_, i) => ({ ...zone(b.id, -b.in, b.in, 0, b.d), lv: i + 1 }))));
export const CAMERAS = [
  ['medallo', -8.6, 9, 0.9], ['banco', 8.6, 1, 2.2], ['sneaker', -8.6, 9, 0.9], ['fusion', 8.6, 9, 2.2], ['casino', 8.6, 12.4, 2.2], ['joyeria', 8.6, 9, 2.2], ['bodega', -18, 1, 0.9], ['bodega', 18, 26, 3.9], ['torre', 8.6, 9, 2.2], ['mansion', 10.4, 7.8, 2.2],
].map(([id, x, d, a]) => { const b = B(id), p = at(b, x, d), q = at(b, x + Math.cos(a), d + Math.sin(a)); return { ...p, b: id, a: Math.atan2(q.z - p.z, q.x - p.x) }; }).concat([{ x: 86.2, z: 35.9, a: -1.9 }, { x: 107.4, z: 35.9, a: -1.2 }]).concat(UPPER.map(([id, lv]) => { const b = B(id), { part } = partOf(b, lv), p = P(id, b.in - 0.5, part + 0.8), q = P(id, b.in - 1.5, part + 1.6); return { ...p, a: Math.atan2(q.z - p.z, q.x - p.x), lv, b: id }; }));
export const CIVILIANS = [
  ...[['medallo', 0, 4], ['medallo', 2.4, 1.4], ['banco', -3, 2.4], ['banco', 3, 2.4], ['banco', -7, 3], ['sneaker', -4, 2], ['sneaker', 2, 3], ['estudio', 5, 4], ['fusion', -1.6, 3], ['after', -4, 4], ['after', 0, 6], ['after', 3, 5], ['after', -1, 8.4], ['after', 4, 8], ['casino', -4.6, 2.6], ['casino', 3.6, 2.2], ['casino', 0, 5.6], ['casino', 4, 7], ['joyeria', -4, 2], ['joyeria', 3, 2.6], ['torre', -2, 2.6], ['torre', 0, 7]].map(([b, x, d]) => { const p = P(b, x, d); return [p.x, p.z]; }),
  [30, 39], [70, 52.4], [110, 39], [165, 52.4], [190, 39], [20, 95], [90, 95], [145, 108], [180, 95], [12, 126], [36, 126], [24, 118], [48, 70], [54.5, 84], [126.8, 60], [139, 126], [54.4, 130], [190, 64],
];
/** Por dónde entran las patrullas. */
export const COP_SPAWNS = [[3, 45], [197, 45], [61, 3], [61, 147], [133, 3], [133, 147], [3, 101], [197, 101]];
/** Gente de las plantas altas abiertas al público. */
export const UPSTAIRS_CIVS = [['medallo', 2, -3, 6.9], ['medallo', 2, 2.4, 7], ['medallo', 2, 5.4, 6.8], ['after', 1, -3, 7], ['after', 1, 2, 7.2], ['after', 1, 5, 7], ['casino', 1, -2, 7], ['casino', 1, 2.4, 7], ['fusion', 2, 3, 7], ['banco', 1, 4, 7.2], ['torre', 1, 3, 7]].map(([id, lv, x, d]) => ({ ...P(id, x, d), lv }));
/** Paseos por las aceras: cada manzana es un circuito. */
export const WALKS = [[2, 38.3, 53, 38.3], [69.6, 38.2, 125, 38.2], [141.6, 38.3, 198, 38.3], [2, 51.8, 53, 94], [69.6, 51.8, 125, 94], [141.6, 51.8, 198, 94], [2, 107.9, 53, 107.9], [69.6, 107.9, 125, 107.9], [141.6, 107.9, 198, 107.9]]
  .map(([x0, z0, x1, z1]) => (z0 === z1 ? [[x0, z0], [x1, z0]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]));
