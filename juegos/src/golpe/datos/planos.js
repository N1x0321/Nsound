// Los planos: en qué habitaciones se divide cada planta y por dónde se pasa de una a otra.
// Medidas en metros mirando a la fachada: x a la derecha y d hacia dentro. Cada tabique nuevo lleva su puerta.
import { BUILDINGS, byId, partOf } from './edificios.js';

const R = (type, x0, x1, d0, d1, name) => ({ type, x0, x1, d0, d1, name });
const GAP = 0.15, DW = 0.62; // grueso de los tabiques y medio hueco de una puerta
/** Puerta: centro, medio hueco, eje del tabique (x: el muro corre a lo ancho; d: corre a lo hondo) y acabado. */
const D = (x, d, axis, hw = DW, look = 'madera') => ({ x, d, axis, hw, look });

/** Planta alta: gran sala con un cuarto al lado, pasillo y tres habitaciones al fondo. */
function upper(b, lv, [main, side], back, { split = 3.4, cuts = [-3.2, 1.3], look = 'madera' } = {}) {
  const w = b.in, { part } = partOf(b, lv), hall = part + 2.15, end = b.d - 0.45, rooms = [R(main, -w, split, 0.75, part), R(side, split + GAP, w, 0.75, part)], walls = [], doors = [D(0, part + 0.17, 'x', 0.94, look)];
  walls.push([split, split + GAP, 0.5, part, [[part - 1.05, DW]], 'd']); doors.push(D(split + GAP / 2, part - 1.05, 'd', DW, look));
  rooms.push(R('pasillo', -w, w, part + 0.35, hall));
  const xs = [-w, ...cuts, w], gaps = [];
  back.forEach((type, i) => { const x0 = xs[i] + (i ? GAP : 0), x1 = xs[i + 1], c = (x0 + x1) / 2; rooms.push(R(type, x0, x1, hall + GAP, end)); gaps.push([c, DW]); doors.push(D(c, hall + GAP / 2, 'x', DW, look)); if (i) walls.push([xs[i], xs[i] + GAP, hall + GAP, b.d - 0.4, [], 'd']); });
  walls.push([-w, w, hall, hall + GAP, gaps, 'x']);
  return { rooms, walls, doors };
}
/** Mansión: habitaciones en fila, unidas por puertas junto al pasillo. */
function wing(b, lv, [main, side], back, { split = 4, cuts = [-3.6, 2.6] } = {}) {
  const w = b.in, { part } = partOf(b, lv), end = b.d - 0.45, xs = [-w, ...cuts, w], doors = [D(0, part + 0.17, 'x', 0.94, 'noble'), D(split + GAP / 2, part - 1.05, 'd', DW, 'noble')], walls = [[split, split + GAP, 0.5, part, [[part - 1.05, DW]], 'd']], rooms = [R(main, -w, split, 0.75, part), R(side, split + GAP, w, 0.75, part)];
  back.forEach((type, i) => { rooms.push(R(type, xs[i] + (i ? GAP : 0), xs[i + 1], part + 0.35, end)); if (i) { walls.push([xs[i], xs[i] + GAP, part + 0.35, b.d - 0.4, [[part + 1.25, DW]], 'd']); doors.push(D(xs[i] + GAP / 2, part + 1.25, 'd', DW, 'noble')); } });
  return { rooms, walls, doors };
}
/** Planta baja: sala al público delante y trastienda partida en dos. cut: dónde va el tabique y a qué fondo su puerta. */
function ground(b, front, back, cut, at, look = 'servicio') {
  const w = b.in, end = b.d - 0.45, rooms = [R(front, -w, w, 0.75, b.part)], walls = [], doors = b.door ? [D(b.door[0], b.part + 0.17, 'x', b.door[1], look)] : [];
  if (back.length === 1) rooms.push(R(back[0], -w, w, b.part + 0.35, end));
  else { rooms.push(R(back[0], -w, cut, b.part + 0.35, end), R(back[1], cut + GAP, w, b.part + 0.35, end)); walls.push([cut, cut + GAP, b.part + 0.35, b.d - 0.4, [[at, DW]], 'd']); doors.push(D(cut + GAP / 2, at, 'd', DW, look)); }
  return { rooms, walls, doors };
}
const B = byId;
export const PLANS = {
  hq: [{ rooms: [R('garaje', -9.2, 9.2, 0.75, 15.2)], walls: [], doors: [] }, upper(B.hq, 1, ['gaming', 'cocina'], ['dormitorio', 'bano', 'gimnasio'], { look: 'negra' }), upper(B.hq, 2, ['planes', 'armeria'], ['vestidor', 'servidores', 'estudio'], { look: 'negra' })],
  medallo: [ground(B.medallo, 'exposicion', ['taller', 'vestuario'], 2.9, 10.4), upper(B.medallo, 1, ['simuladores', 'trofeos'], ['taller', 'bano', 'oficina']), upper(B.medallo, 2, ['club', 'reservado'], ['direccion', 'bano', 'bar'])],
  banco: [ground(B.banco, 'vestibulo', ['boveda']), upper(B.banco, 1, ['oficina', 'reuniones'], ['archivo', 'bano', 'cafeteria'], { look: 'cristal' }), upper(B.banco, 2, ['espera', 'reuniones'], ['direccion', 'bano', 'seguridad'], { look: 'noble' })],
  sneaker: [ground(B.sneaker, 'tenis', ['deposito', 'oficina'], 3.2, 10.4), upper(B.sneaker, 1, ['almacen', 'empaque'], ['deposito', 'bano', 'oficina'])],
  estudio: [ground(B.estudio, 'nsound', ['cabina', 'camerino'], 2.8, 10.4), upper(B.estudio, 1, ['grabacion', 'cabina'], ['sintes', 'bano', 'descanso'], { look: 'acustica' }), upper(B.estudio, 2, ['salon', 'vinilos'], ['direccion', 'bano', 'archivo'])],
  fusion: [ground(B.fusion, 'recepcion', ['taller', 'bano'], 6, 10.4), upper(B.fusion, 1, ['motores', 'diagnosis'], ['taller', 'vestuario', 'oficina']), upper(B.fusion, 2, ['arcade', 'simuladores'], ['direccion', 'bano', 'bar'])],
  after: [ground(B.after, 'pista', ['deposito', 'camerino'], 3, 13.4, 'negra'), upper(B.after, 1, ['club', 'reservado'], ['camerino', 'bano', 'direccion'], { look: 'negra' })],
  casino: [ground(B.casino, 'juego', ['fichas', 'seguridad'], 2.5, 13.4, 'noble'), upper(B.casino, 1, ['poker', 'reservado'], ['tragaperras', 'bano', 'cocina'], { look: 'noble' }), upper(B.casino, 2, ['oficina', 'reuniones'], ['contaduria', 'bano', 'seguridad'])],
  joyeria: [ground(B.joyeria, 'joyas', ['archivo', 'seguridad'], 1.6, 10.4, 'noble'), upper(B.joyeria, 1, ['joyero', 'vitrinas'], ['archivo', 'bano', 'direccion'], { look: 'noble' })],
  bodega: [{ rooms: [R('nave', -18.6, 18.6, 0.75, 26.5)], walls: [], doors: [] }],
  torre: [ground(B.torre, 'portal', ['porteria', 'gimnasio'], 1.4, 10.4, 'noble'), upper(B.torre, 1, ['loft', 'despacho'], ['dormitorio', 'bano', 'dormitorio']), upper(B.torre, 2, ['salon', 'bar'], ['suite', 'bano', 'vestidor'], { look: 'noble' })],
  mansion: [ground(B.mansion, 'salon', ['cocina', 'despacho'], -1, 8.4, 'noble'), wing(B.mansion, 1, ['arcade', 'biblioteca'], ['dormitorio', 'bano', 'dormitorio']), wing(B.mansion, 2, ['salon', 'bar'], ['suite', 'bano', 'vestidor'])],
};
/** Entradas de la calle: todas con puerta. La bodega lleva portón y la mansión, dos hojas nobles. */
export const ENTRANCES = BUILDINGS.map((b) => (b.id === 'mansion' ? { b: b.id, x: 1.8, hw: 1.5, look: 'noble' } : b.id === 'bodega' ? { b: b.id, x: 0, hw: 1.5, look: 'porton' } : { b: b.id, x: 0, hw: 1.15, look: 'vidrio' }));
/** Todas las puertas interiores: [local, planta, puerta]. */
export const DOORS = Object.entries(PLANS).flatMap(([b, floors]) => floors.flatMap((f, lv) => f.doors.map((d) => ({ b, lv, ...d }))));
export const roomAt = (b, lv, x, d) => PLANS[b]?.[lv]?.rooms.find((r) => x >= r.x0 && x <= r.x1 && d >= r.d0 && d <= r.d1);
