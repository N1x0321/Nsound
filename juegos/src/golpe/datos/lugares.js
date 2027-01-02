// Lugares singulares: aeropuerto, feria, estadio, puerto, playa, muelle, marina, golf… Qué terreno ocupan y qué estorba.
import { BRIDGES, CELLS, RIVER, shore, X0, X1, Z0, Z1 } from './ciudad.js';

const R = (x0, z0, x1, z1, h = 12, o = {}) => ({ x: x0, z: z0, w: x1 - x0, d: z1 - z0, h, ...o });
const mid = (x, z, w, d, h, o) => ({ x: x - w / 2, z: z - d / 2, w, d, h, ...o });
const inner = (q, p = 3.5) => ({ x: q.x0 + p, z: q.z0 + p, w: q.x1 - q.x0 - p * 2, d: q.z1 - q.z0 - p * 2 });
const kind = (k) => CELLS.filter((q) => q.kind === k);
const place = (id, name, area, o = {}) => ({ id, name, area, x: area.x + area.w / 2, z: area.z + area.d / 2, solids: [], ...o });
/** Óvalo hecho de tiras: para lagos y pistas. */
const oval = (x, z, rx, rz, h, n = 9) => Array.from({ length: n }, (_, i) => { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n, m = Math.sqrt(1 - Math.min(Math.abs(a), Math.abs(b), Math.abs((a + b) / 2)) ** 2); return { x: x - rx * m, z: z + a * rz, w: rx * 2 * m, d: (b - a) * rz, h }; });

export const AIRPORT = { x0: -56, x1: 560, z0: -426, runway: [-30, 540, -408, -382], taxi: -370, gate: [-32, -18], fence: -326 };
export const PLANES = [[38, -367, 0], [84, -367, 0], [130, -367, 0], [176, -367, 0]];
const HANGARS = [[246, -346], [288, -346], [330, -346]];
const [feria] = kind('feria'), [estadio] = kind('estadio'), [plaza] = kind('plaza'), [lago] = kind('lago'), fx = (feria.x0 + feria.x1) / 2, fz = (feria.z0 + feria.z1) / 2, ex = (estadio.x0 + estadio.x1) / 2, ez = (estadio.z0 + estadio.z1) / 2;
export const FERIA = { noria: [fx - 20, fz - 16], carrusel: [fx + 20, fz - 18], tazas: [fx + 20, fz + 16], carpas: [-30, -18, -6, 6, 18, 30].flatMap((x) => [[fx + x, fz + 33, Math.PI]]), martillo: [fx - 20, fz + 16] };
export const LAKE = [(lago.x0 + lago.x1) / 2, (lago.z0 + lago.z1) / 2, 19, 27];
export const STACKS = kind('puerto').flatMap((q) => [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2, 3, 4, 5].map((j) => [q.x0 + 13 + i * 16, q.z0 + 10 + j * 12, 1 + ((i * 3 + j * 2 + q.c) % 3), (i + j * 2 + q.c) % 6]))).filter((_, i) => i % 7 !== 3);
export const CRANES = [-372, -326, -268, -222], QUAY = 390;
export const SHIPS = [[-350, 422, 0], [-246, 422, 1]];
export const PIERS = { muelle: [92, 104, 530], marina: [466, 510, 554, 598], faro: [-36, -30, 528] };
export const GAS = [[-196.5, 63], [238, -36], [478, 330]];
export const CABLE = { x: -331.4, z: [-62, -104, -148, -192, -244, -296, -340] };
const golf = kind('golf'), less = (a, b, cuts) => cuts.reduce((list, [p, q]) => list.flatMap(([x, y]) => (q <= x || p >= y ? [[x, y]] : [[x, p], [q, y]].filter(([u, v]) => v - u > 0.1))), [[a, b]]);
/** El agua que no se pisa: tiras que siguen la orilla y las dos riberas, con paso en muelles y puentes. */
const piers = [[...PIERS.muelle], [...PIERS.faro], ...PIERS.marina.map((x) => [x - 1.6, x + 1.6, 456])], sea = [], river = [];
for (let x = X0; x < X1; x += 5) { const z = shore(x + 2.5), cuts = piers.filter(([a, b]) => b > x && a < x + 5); for (const [a, b] of less(x, x + 5, cuts)) sea.push(R(a, z, b, Z1, 0.2, { water: true })); for (const [a, b, e] of cuts) sea.push(R(Math.max(a, x), e, Math.min(b, x + 5), Z1, 0.2, { water: true })); }
for (let z = Z0; z < 452; z += 4) for (const [a, b] of less(z, z + 4, BRIDGES.map((h) => [h - 3.4, h + 13.4]))) { const c = RIVER.x(z + 2); river.push(R(c - RIVER.half, a, c + RIVER.half, b, 0.2, { water: true })); }
/** El búnker está excavado bajo el mar: ahí el agua no cuenta. */
const PIT = [-512, 498, -468, 532], dry = sea.flatMap((r) => (r.x >= PIT[2] || r.x + r.w <= PIT[0] ? [r] : [R(r.x, r.z, r.x + r.w, PIT[1], 0.2, { water: true }), R(r.x, PIT[3], r.x + r.w, Z1, 0.2, { water: true })]));
/** Colinas que cierran la ciudad: [x, z, radio x, radio z, altura]. */
export const HILLS = [[-506, -366, 52, 58, 46], [-520, -210, 36, 48, 30], [-500, -40, 54, 56, 38], [-506, 200, 50, 76, 42], [-200, -404, 86, 24, 30], [690, -330, 66, 88, 52], [600, -372, 34, 40, 26], [488, -190, 22, 70, 26], [486, 70, 20, 58, 20], [740, 330, 18, 60, 24], [-170, 196, 34, 44, 18], [440, 250, 62, 32, 16]];
export const PLACES = [
  place('aeropuerto', 'Aeropuerto José Nsound', { x: AIRPORT.x0, z: Z0, w: AIRPORT.x1 - AIRPORT.x0, d: 104 }, { x: 98, z: -340, far: 210, solids: [
    R(20, -352, 176, -328), mid(194, -338, 7, 7, 40), ...PLANES.flatMap(([x, z]) => [mid(x, z, 4.2, 34, 4), mid(x, z + 2, 32, 5, 3)]), ...HANGARS.map(([x, z]) => mid(x, z, 32, 26, 12)),
R(AIRPORT.x0, -326.4, AIRPORT.gate[0], -326, 2.4, { glass: true }), R(AIRPORT.gate[1], -326.4, 20, -326, 2.4, { glass: true }), R(176, -326.4, AIRPORT.x1, -326, 2.4, { glass: true }), R(AIRPORT.x0, Z0, AIRPORT.x0 + 0.4, -326, 2.4, { glass: true }), R(AIRPORT.x1 - 0.4, Z0, AIRPORT.x1, -326, 2.4, { glass: true }),
  ] }),
  place('feria', 'Feria Luna Park', inner(feria), { far: 150, solids: [mid(...FERIA.noria, 8, 5, 6), mid(...FERIA.carrusel, 11, 11, 4), mid(...FERIA.tazas, 11, 11, 1), mid(...FERIA.martillo, 5, 5, 5), ...FERIA.carpas.map(([x, z]) => mid(x, z, 8, 4, 3))] }),
  place('estadio', 'Estadio Atanasio', inner(estadio), { far: 170, solids: [R(ex - 27, ez - 38, ex + 27, ez - 27), R(ex - 27, ez + 27, ex + 27, ez + 38), R(ex - 38, ez - 24, ex - 30, ez - 4), R(ex - 38, ez + 4, ex - 30, ez + 24), R(ex + 30, ez - 24, ex + 38, ez - 4), R(ex + 30, ez + 4, ex + 38, ez + 24), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mid(ex + a * 34.5, ez + b * 32.5, 2, 2, 30)))] }),
  place('plaza', 'Plaza Mayor', inner(plaza), { far: 130, solids: [mid(plaza.x0 + 15, (plaza.z0 + plaza.z1) / 2, 20, 14, 14), ...[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((s) => mid(plaza.x0 + 38 + i * 8.6, (plaza.z0 + plaza.z1) / 2 + s * 15, 3.4, 2.2, 2.6))), mid(plaza.x0 + 52, (plaza.z0 + plaza.z1) / 2, 3, 3, 5)] }),
  place('lago', 'Parque del Lago', inner(lago), { far: 140, solids: oval(...LAKE, 0.2, 11) }),
  ...golf.map((q, i) => place(`golf${i + 1}`, 'Club de Golf Las Palmas', inner(q), { far: 130, solids: i === 0 ? [mid((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 30, 12, 7)] : [] })),
  place('puerto', 'Puerto de Carga', { x: -386.5, z: 263.5, w: 187, d: 73 }, { x: -300, z: 340, far: 190, solids: [...STACKS.map(([x, z, n]) => mid(x, z, 12.2, 2.6, n * 2.6)), ...CRANES.flatMap((x) => [-7, 7].flatMap((a) => [-6, 6].map((b) => mid(x + a, QUAY - 6 + b, 1.4, 1.4, 12))))] }),
  place('muelle', 'Muelle de la Costa', { x: 89, z: 446, w: 18, d: 100 }, { far: 150, beach: true, solids: [R(92, 484, 92.25, 530, 1.1, { glass: true }), R(103.75, 484, 104, 530, 1.1, { glass: true }), mid(98, 520, 6, 6, 4), mid(95, 500, 3, 3, 3)] }),
  place('marina', 'Marina Las Palmas', { x: 444, z: 376, w: 190, d: 90 }, { far: 180, beach: true }),
  place('faro', 'Faro de la Costa', { x: -38, z: 448, w: 10, d: 90 }, { far: 190, beach: true, solids: [mid(-33, 522, 5, 5, 20)] }),
  ...GAS.map(([x, z], i) => place(`gasolinera${i + 1}`, 'Gasolinera Ruta', { x: x - 11.5, z: z - 9, w: 23, d: 18 }, { far: 110, solids: [mid(x - 4.5, z + 1, 0.8, 3.6, 2), mid(x + 1.5, z + 1, 0.8, 3.6, 2), mid(x + 8.4, z, 5, 12, 4)] })),
  { id: 'cable', name: 'Metrocable', x: CABLE.x, z: -200, far: 260, solids: CABLE.z.map((z) => mid(CABLE.x, z, 0.9, 0.9, 20)) },
  ...BRIDGES.map((h, i) => ({ id: `puente${i + 1}`, name: ['Puente del Norte', 'Puente de la Feria', 'Puente Viejo', 'Puente del Mar'][i], x: -92, z: h + 5, h, far: 150, solids: [-1, 1].flatMap((s) => [R(-118, h + 5 + s * 8.2 - 0.15, -66, h + 5 + s * 8.2 + 0.15, 1.1, { glass: true })]) })),
  { id: 'colinas', name: 'La sierra', x: 0, z: 0, far: 9999, solids: HILLS.flatMap(([x, z, rx, rz]) => oval(x, z, rx * 0.86, rz * 0.86, 12, 9)) },
  { id: 'mar', name: 'El mar', x: 100, z: 500, far: 999, solids: [...dry, ...river] },
];
export const HANGAR_LIST = HANGARS;
