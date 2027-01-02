// Lugares singulares: aeropuerto, feria, estadio, puerto, playa, muelle, marina, golf… Qué terreno ocupan y qué estorba.
import { CELLS, SEA, SOUTH, X0, X1, Z1 } from './ciudad.js';

const R = (x0, z0, x1, z1, h = 12, o = {}) => ({ x: x0, z: z0, w: x1 - x0, d: z1 - z0, h, ...o });
const mid = (x, z, w, d, h, o) => ({ x: x - w / 2, z: z - d / 2, w, d, h, ...o });
const inner = (q, p = 3.5) => ({ x: q.x0 + p, z: q.z0 + p, w: q.x1 - q.x0 - p * 2, d: q.z1 - q.z0 - p * 2 });
const cell = (c, r) => CELLS.find((q) => q.c === c && q.r === r);
const place = (id, name, area, o = {}) => ({ id, name, area, x: area.x + area.w / 2, z: area.z + area.d / 2, solids: [], ...o });
/** Óvalo hecho de tiras: para lagos y pistas. */
const oval = (x, z, rx, rz, h, n = 9) => Array.from({ length: n }, (_, i) => { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n, m = Math.sqrt(1 - Math.min(Math.abs(a), Math.abs(b), Math.abs((a + b) / 2)) ** 2); return { x: x - rx * m, z: z + a * rz, w: rx * 2 * m, d: (b - a) * rz, h }; });

export const AIRPORT = { z0: -298, runway: [-360, 560, -290, -264], taxi: -252, apron: [0, 210, -248, -238], gate: [-16, -2] };
export const PLANES = [[38, -249, 0], [84, -249, 0], [130, -249, 0], [176, -249, 0]];
const HANGARS = [[-70, -228], [-112, -228], [-154, -228]];
const feria = cell(2, 0), estadio = cell(3, 0), plaza = cell(2, 3), lago = cell(5, 5), fx = (feria.x0 + feria.x1) / 2, fz = (feria.z0 + feria.z1) / 2, ex = (estadio.x0 + estadio.x1) / 2, ez = (estadio.z0 + estadio.z1) / 2;
export const FERIA = { noria: [fx - 20, fz - 16], carrusel: [fx + 20, fz - 18], tazas: [fx + 20, fz + 16], carpas: [-30, -18, -6, 6, 18, 30].flatMap((x) => [[fx + x, fz + 33, Math.PI]]), martillo: [fx - 20, fz + 16] };
export const LAKE = [(lago.x0 + lago.x1) / 2, (lago.z0 + lago.z1) / 2, 19, 27];
export const STACKS = [cell(0, 6), cell(1, 6)].flatMap((q) => [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2, 3, 4, 5].map((j) => [q.x0 + 12 + i * 15, q.z0 + 11 + j * 12.4, 1 + ((i * 3 + j * 2 + q.c) % 3), (i + j * 2 + q.c) % 6]))).filter((_, i) => i % 7 !== 3);
export const CRANES = [-370, -320, -262, -222];
export const SHIPS = [[-345, 424, 0], [-245, 424, 1]];
export const PIERS = { muelle: [91, 103, 446], marina: [428, 468, 508, 548], faro: [-187, -181, 444] };
export const GAS = [[-222, 63], [227, 119], [322, 177]];
export const CABLE = { x: -301.3, z: [148, 92, 36, -20, -66, -114, -152, -190] };
const golf = [2, 3, 4].map((r) => cell(10, r));
const gap = PIERS, sea = [
  R(X0, 402, -205, Z1, 0.2), R(-205, SEA, gap.faro[0], Z1, 0.2), R(gap.faro[1], SEA, gap.muelle[0], Z1, 0.2), R(gap.muelle[0], gap.muelle[2], gap.muelle[1], Z1, 0.2), R(gap.faro[0], gap.faro[2], gap.faro[1], Z1, 0.2), R(gap.muelle[1], SEA, 392, Z1, 0.2),
  ...[392, ...gap.marina.flatMap((x) => [x - 1.6, x + 1.6]), X1].reduce((a, x, i, l) => (i % 2 ? a : [...a, R(x, 368, l[i + 1], Z1, 0.2)]), []), ...gap.marina.map((x) => R(x - 1.6, 438, x + 1.6, Z1, 0.2)),
];
export const PLACES = [
  place('aeropuerto', 'Aeropuerto José Nsound', { x: X0, z: -300, w: X1 - X0, d: 91 }, { x: 98, z: -224, far: 210, solids: [
    R(20, -236, 176, -210), mid(192, -222, 7, 7, 40), ...PLANES.flatMap(([x, z]) => [mid(x, z, 4.2, 34, 4), mid(x, z + 2, 32, 5, 3)]), ...HANGARS.map(([x, z]) => mid(x, z, 32, 26, 12)),
    R(X0, -208.4, AIRPORT.gate[0], -208, 2.4, { glass: true }), R(AIRPORT.gate[1], -208.4, 20, -208, 2.4, { glass: true }), R(176, -208.4, X1, -208, 2.4, { glass: true }),
  ] }),
  place('feria', 'Feria Luna Park', inner(feria), { far: 150, solids: [mid(...FERIA.noria, 8, 5, 6), mid(...FERIA.carrusel, 11, 11, 4), mid(...FERIA.tazas, 11, 11, 1), mid(...FERIA.martillo, 5, 5, 5), ...FERIA.carpas.map(([x, z]) => mid(x, z, 8, 4, 3))] }),
  place('estadio', 'Estadio Atanasio', inner(estadio), { far: 170, solids: [R(ex - 27, ez - 38, ex + 27, ez - 27), R(ex - 27, ez + 27, ex + 27, ez + 38), R(ex - 38, ez - 24, ex - 30, ez - 4), R(ex - 38, ez + 4, ex - 30, ez + 24), R(ex + 30, ez - 24, ex + 38, ez - 4), R(ex + 30, ez + 4, ex + 38, ez + 24), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => mid(ex + a * 34.5, ez + b * 32.5, 2, 2, 30)))] }),
  place('plaza', 'Plaza Mayor', inner(plaza), { far: 130, solids: [mid(plaza.x0 + 15, (plaza.z0 + plaza.z1) / 2, 20, 14, 14), ...[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((s) => mid(plaza.x0 + 38 + i * 8.6, (plaza.z0 + plaza.z1) / 2 + s * 13, 3.4, 2.2, 2.6))), mid(plaza.x0 + 52, (plaza.z0 + plaza.z1) / 2, 3, 3, 5)] }),
  place('lago', 'Parque del Lago', inner(lago), { far: 140, solids: oval(...LAKE, 0.2, 11) }),
  ...golf.map((q, i) => place(`golf${i + 1}`, 'Club de Golf Las Palmas', inner(q), { far: 130, solids: i === 1 ? [mid((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 30, 12, 7)] : [] })),
  place('puerto', 'Puerto de Carga', { x: -400, z: 261, w: 197, d: 78 }, { x: -300, z: 330, far: 190, solids: [...STACKS.map(([x, z, n]) => mid(x, z, 12.2, 2.6, n * 2.6)), ...CRANES.flatMap((x) => [mid(x - 7, 386, 1.4, 1.4, 12), mid(x + 7, 386, 1.4, 1.4, 12), mid(x - 7, 398, 1.4, 1.4, 12), mid(x + 7, 398, 1.4, 1.4, 12)])] }),
  place('muelle', 'Muelle de la Costa', { x: 88, z: SOUTH + 11, w: 18, d: 90 }, { far: 150, beach: true, solids: [R(91, SEA - 6, 91.25, 446, 1.1, { glass: true }), R(102.75, SEA - 6, 103, 446, 1.1, { glass: true }), mid(97, 436, 6, 6, 4), mid(94, 416, 3, 3, 3)] }),
  place('marina', 'Marina Las Palmas', { x: 392, z: 366, w: 200, d: 94 }, { far: 180, beach: true }),
  place('faro', 'Faro del Norte', { x: -189, z: SOUTH + 11, w: 10, d: 90 }, { far: 190, beach: true, solids: [mid(-184, 438, 5, 5, 20)] }),
  ...GAS.map(([x, z], i) => place(`gasolinera${i + 1}`, 'Gasolinera Ruta', { x: x - 11.5, z: z - 9, w: 23, d: 18 }, { far: 110, solids: [mid(x - 4.5, z + 1, 0.8, 3.6, 2), mid(x + 1.5, z + 1, 0.8, 3.6, 2), mid(x + 8.4, z, 5, 12, 4)] })),
  { id: 'cable', name: 'Metrocable', x: CABLE.x, z: -20, far: 260, solids: CABLE.z.map((z) => mid(CABLE.x, z, 0.9, 0.9, 20)) },
  { id: 'mar', name: 'El mar', x: 100, z: 430, far: 999, solids: sea },
];
export const HANGAR_LIST = HANGARS;
