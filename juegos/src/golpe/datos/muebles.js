// Coches aparcados, muebles, plantas y farolas.
import { at, rectOf, BUILDINGS, byId } from './edificios.js';
import { CAR_SIZE, ESCAPE } from './coches.js';

const B = (id) => byId[id];
/** Muebles y coches que estorban: los bajos tapan el paso pero no los disparos. */
const inB = (id, kind, x, d, w, l, o = {}) => ({ kind, b: id, rot: o.rot || 0, ...rectOf(B(id), x - w / 2, x + w / 2, d - l / 2, d + l / 2), ...o });
const car = (x, z, model, color, along = 'z', flip = false) => { const [w, l] = CAR_SIZE[model], side = along === 'z'; return { kind: 'car', model, color, h: 1.3, x: x - (side ? w : l) / 2, z: z - (side ? l : w) / 2, w: side ? w : l, d: side ? l : w, yaw: (side ? 0 : Math.PI / 2) + (flip ? Math.PI : 0) }; };
const carIn = (id, x, d, model, color) => { const p = at(B(id), x, d); return { ...car(p.x, p.z, model, color, 'z', B(id).f === 'n'), in: id }; };
/** Coches de escape: aquí se guarda el botín. El Purosangue negro queda justo al lado. */
export const VANS = [{ x: 90, z: 48.95 }, { x: 189, z: 41.05 }, { x: 43, z: 97.05 }, { x: 116, z: 104.95 }];
export const PROPS = [
  ...VANS.map((v) => ({ ...car(v.x + 3.5, v.z, ESCAPE, 0x0c0d11, 'x', v.z % 56 > 45), escape: true })),
  inB('hq', 'speaker', -4.9, 14.3, 3, 0.8, { h: 1.35 }), inB('hq', 'speaker', 4.9, 14.3, 3, 0.8, { h: 1.35 }),
  // salas de exposición
  carIn('medallo', -5.3, 4.1, 'ferrari', 0xa8060f), carIn('medallo', 5.3, 4.1, 'puro', 0xa30a12),
  carIn('fusion', -5.3, 4.1, 'puro', 0x1b3f8f), carIn('fusion', 5.3, 4.1, 'm2', 0x0b0c0f),
  carIn('hq', -6, 8.5, 'ferrari', 0xa8060f), carIn('hq', 6, 8.5, 'm2', 0x0b0c0f),
  // calle: aparcados junto al bordillo
  car(38, 41.05, 'm2', 0x8d95a3, 'x', true), car(44.6, 41.05, 'rolls', 0x07080c, 'x', true), car(30, 48.95, 'puro', 0x1b3f8f, 'x'), car(118, 48.95, 'm2', 0x3a1670, 'x'), car(111, 48.95, 'rolls', 0x3a1218, 'x'), car(150, 41.05, 'ferrari', 0xa8060f, 'x', true), car(181, 48.95, 'm2', 0x0f5a3a, 'x'), car(173.6, 48.95, 'puro', 0x9ea4ae, 'x'),
  car(57.05, 24, 'rolls', 0x101a33), car(64.95, 72, 'm2', 0x1b4fae, 'z', true), car(64.95, 80, 'ferrari', 0xc98a10, 'z', true), car(129.05, 76, 'puro', 0xc98a10), car(136.95, 20, 'm2', 0x8a0c14, 'z', true), car(129.05, 128, 'm2', 0x0b0c0f), car(57.05, 118, 'puro', 0x23262e),
  car(22, 97.05, 'puro', 0x0f5a3a, 'x', true), car(104, 104.95, 'm2', 0x0b0c0f, 'x'), car(176, 97.05, 'ferrari', 0xa8060f, 'x', true), car(150, 104.95, 'm2', 0xb0500f, 'x'), car(157.4, 104.95, 'rolls', 0x07080c, 'x'),
  // mansión
  car(91.2, 28.5, 'rolls', 0x07080c), car(104, 27, 'ferrari', 0xa8060f),
  // bodega
  ...[[-12, 7, 10, 2.6], [-12, 13.5, 10, 2.6], [12, 8, 9, 2.6], [12, 21, 9, 2.6]].map(([x, d, w, l], i) => inB('bodega', 'container', x, d, w, l, { h: 2.7, tone: i })),
  ...[[-3, 20, 1.6, 1.6], [3.4, 13, 1.6, 1.6], [-7, 24, 2.2, 1.6], [1.2, 24.4, 1.6, 1.6]].map(([x, d, w, l]) => inB('bodega', 'crate', x, d, w, l, { h: 1.5 })),
  // vitrinas y mostradores
  ...[[-6, 4], [-2, 4.6], [6, 4]].map(([x, d]) => inB('joyeria', 'case', x, d, 2.2, 1, { h: 1.15 })),
  ...[[-6, 4], [-1.5, 4.8], [4.4, 4]].map(([x, d]) => inB('sneaker', 'case', x, d, 2.4, 1, { h: 1.15, shoes: true })),
  inB('banco', 'desk', -5.6, 4.6, 5.4, 1, { h: 1.15 }), inB('banco', 'desk', 5.6, 4.6, 5.4, 1, { h: 1.15 }),
  inB('after', 'desk', -7.4, 5.4, 1.2, 5.4, { h: 1.15 }), inB('casino', 'table', -4.6, 4.6, 3, 1.8, { h: 0.95 }), inB('casino', 'table', 3.6, 4.2, 3, 1.8, { h: 0.95 }), inB('casino', 'table', -0.6, 7.6, 3, 1.8, { h: 0.95 }),
  inB('casino', 'slots', -8.5, 6, 1, 6, { h: 1.9 }), inB('casino', 'desk', 0, 14.5, 5, 1.2, { h: 1.1 }),
  inB('estudio', 'block', -1.4, 7.2, 11.4, 1.9, { h: 1, hidden: true }), inB('estudio', 'console', -3.4, 13.2, 5, 1.4, { h: 1 }), inB('estudio', 'sofa', 2.6, 3.4, 3.4, 1.2, { h: 0.9 }),
  inB('torre', 'sofa', 2, 3.6, 4, 1.3, { h: 0.9 }), inB('torre', 'table', 2, 6, 2, 1, { h: 0.6 }), inB('torre', 'sofa', 3, 15.6, 4, 1.3, { h: 0.9 }),
  inB('medallo', 'desk', 5, 13, 4, 1.1, { h: 1.1 }), inB('fusion', 'desk', -5, 13, 4, 1.1, { h: 1.1 }), inB('fusion', 'crate', 7.6, 15.6, 1.8, 1.8, { h: 1.4 }),
  inB('sneaker', 'shelf', -4, 16.2, 8, 0.8, { h: 2 }), inB('joyeria', 'desk', -2, 12.6, 5, 1.1, { h: 1.1 }), inB('after', 'crate', -6, 15.6, 2, 1.6, { h: 1.4 }),
  inB('mansion', 'sofa', -7, 3.4, 4.4, 1.3, { h: 0.9 }), inB('mansion', 'table', -7, 5.2, 2, 0.9, { h: 0.5 }), inB('mansion', 'desk', -2, 9.6, 3.4, 1.2, { h: 1 }),
  // parque y plaza
  { kind: 'fountain', x: 24, z: 125, w: 6, d: 6, h: 1 }, { kind: 'logo', x: 78.4, z: 30, w: 3, d: 0.9, h: 3.4 }, { kind: 'logo', x: 25.5, z: 111.5, w: 3, d: 0.9, h: 3.4 },
  { kind: 'fire', x: 72.2, z: 24, w: 1.8, d: 1.8, h: 0.7 },
];

/** Plantas y mobiliario fino: [pieza, x, z, radio]. */
export const PLANTS = [
  ...BUILDINGS.filter((b) => b.open && b.id !== 'bodega').flatMap((b) => [-5.4, 5.4].map((x) => { const p = at(b, x, -3.2); return [['medallo', 'joyeria', 'estudio', 'casino'].includes(b.id) ? 'maceta-medallo0' : 'maceta-tokyo0', p.x, p.z]; })),
  ...[[71.5, 33], [71, 12], [123, 31], [105.4, 21], [123, 5], [4, 112], [48, 112], [4, 146], [48, 146], [14, 134], [36, 134], [12, 117], [38, 118], [49.5, 60], [49.5, 84], [191, 46], [2, 51.5], [139, 92], [139, 112]].map(([x, z]) => ['palma1', x, z]),
  ...[[99.4, 24], [95, 27], [99, 29.6], [18, 121], [30, 129], [18, 129], [30, 121], [45, 65], [45, 78], [188, 60], [194, 70]].map(([x, z]) => ['maceta-tokyo0', x, z]),
];
export const LAMPS = [
  ...[10, 32, 52, 72, 94, 116, 142, 163, 186].flatMap((x) => [[x, 38.6], [x + 5, 51.6], [x, 94.6], [x + 5, 107.6]]),
  ...[14, 30, 66, 82, 120, 138].flatMap((z) => [[54.6, z], [67.6, z + 4], [126.6, z], [139.6, z + 4]]),
].filter(([x, z]) => ![[54, 68, 38, 52], [126, 140, 38, 52], [54, 68, 94, 108], [126, 140, 94, 108]].some(([a, b, c, d]) => x > a && x < b && z > c && z < d));
