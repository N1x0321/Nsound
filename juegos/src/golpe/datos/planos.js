// Los planos: en qué habitaciones se divide cada planta y por dónde se pasa de una a otra.
// Medidas en metros mirando a la fachada: x a la derecha y d hacia dentro. Cada tabique nuevo lleva su puerta.
import { BUILDINGS, byId, partOf, VILLAS } from './edificios.js';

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
// mansiones: cada modelo reparte las plantas a su manera
const DOWN = [['salon', 'cocina', 'despacho'], ['loft', 'cocinagrande', 'vinos'], ['musica', 'cocina', 'biblioteca'], ['salon', 'cocinagrande', 'galeria'], ['fiesta', 'cocina', 'bar'], ['loft', 'comedor', 'cocina']];
const MIDDLE = [[['arcade', 'biblioteca'], ['dormitorio', 'bano', 'dormitorio']], [['cine', 'bar'], ['dormitorio', 'bano', 'infantil']], [['salon', 'estudiocasa'], ['suite', 'bano', 'vestidor']], [['gimnasio', 'spa'], ['dormitorio', 'bano', 'dormitorio']], [['gaming', 'reservado'], ['dormitorio', 'bano', 'suite']], [['biblioteca', 'infantil'], ['dormitorio', 'bano', 'dormitorio']]];
const TOP = [[['salon', 'bar'], ['suite', 'bano', 'vestidor']], [['spa', 'despacho'], ['suite', 'bano', 'vestidor']], [['galeria', 'vinos'], ['dormitorio', 'bano', 'suite']], [['loft', 'estudiocasa'], ['suite', 'bano', 'vestidor']], [['club', 'bar'], ['suite', 'spa', 'vestidor']], [['musica', 'bar'], ['suite', 'bano', 'vestidor']]];
const CUTS = [[-3.6, 2.6], [-3, 3.2], [-4.2, 1.8]];
const villas = Object.fromEntries(VILLAS.map((b, i) => { const m = b.look.model, n = Math.floor(i / 6), [front, ...back] = DOWN[m], opt = (q) => ({ split: [4, 3.4, 4.6][(i + q) % 3], cuts: CUTS[(i + q) % 3] }); return [b.id, [ground(b, front, back, [-1, 1.6, -2.4][i % 3], 8.4, 'noble'), ...b.levels.slice(1).map((_, q) => { const [a, c] = (q ? TOP : MIDDLE)[(m + n + q) % 6]; return wing(b, q + 1, a, c, opt(q)); })]]; }));
/**
 * Planta de hotel: rellano con ventanales, pasillo y habitaciones de verdad. Cada una tiene su recibidor, su baño cerrado con puerta y el dormitorio.
 * beds: qué dormitorio va a cada lado. El hueco entre recibidor y dormitorio queda abierto.
 */
function hotel(b, lv, beds, look, front = 'habitacion') {
  const w = b.in, { part } = partOf(b, lv), hall = part + 2.15, end = b.d - 0.45, split = 2.6, n = beds.length, rooms = [R('rellano', -w, split, 0.75, part), R('pasillo', -w, w, part + 0.35, hall)], walls = [[split, split + GAP, 0.5, part, [[part - 1.05, DW]], 'd']], doors = [D(0, part + 0.17, 'x', 0.94, look), D(split + GAP / 2, part - 1.05, 'd', DW, look)], gaps = [];
  const step = (w * 2) / n, deep = 2.35, entry = 1.7;
  beds.forEach((type, i) => {
    const x0 = -w + i * step + (i ? GAP : 0), x1 = -w + (i + 1) * step, a = hall + GAP, z = a + deep, flip = i % 2, e0 = flip ? x1 - entry : x0, e1 = flip ? x1 : x0 + entry, b0 = flip ? x0 : e1 + GAP, b1 = flip ? e0 - GAP : x1, c = (e0 + e1) / 2, wx = flip ? b1 : e1;
    rooms.push({ ...R('recibidor', e0, e1, a, z + GAP), skip: [2] }, R(type === 'suite' ? 'bano' : 'banohotel', b0, b1, a, z), { ...R(type, x0, x1, z + GAP, end), hueco: [e0, e1, z, z + 1.1], paso: [e0, e1] });
    walls.push([wx, wx + GAP, a, z + GAP, [[a + 1.25, DW]], 'd'], [b0, b1, z, z + GAP, [], 'x']); doors.push(D(c, hall + GAP / 2, 'x', DW, look), D(wx + GAP / 2, a + 1.25, 'd', DW, look)); gaps.push([c, DW]); if (i) walls.push([-w + i * step, -w + i * step + GAP, a, b.d - 0.4, [], 'd']);
  });
  walls.push([-w, w, hall, hall + GAP, gaps, 'x']);
  // la habitación de delante, con vistas a la calle
  const f0 = split + GAP, cut = part - 2.35, bx = f0 + 2; rooms.push({ ...R('recibidor', f0, bx, cut, part), skip: [3] }, R('banohotel', bx + GAP, w, cut + GAP, part), { ...R(front, f0, w, 0.75, cut), hueco: [f0, bx, cut - 1.1, cut], paso: [f0, bx] }); walls.push([bx, bx + GAP, cut, part, [[part - 1.05, DW]], 'd'], [bx + GAP, w, cut, cut + GAP, [], 'x']); doors.push(D(bx + GAP / 2, part - 1.05, 'd', DW, look));
  return { rooms, walls, doors };
}
/** Fondo del montacoches, el mismo arriba y abajo: por eso el viaje no tiene saltos. */
export const LIFT = 9.2;
const cage = (d0) => [[-4.55, -4.4, d0, LIFT, [], 'd'], [4.4, 4.55, d0, LIFT, [], 'd']];
/** El búnker: montacoches, nave abovedada con los coches en medio y habitaciones a los lados. */
const BUNKER = {
  rooms: [R('montacoches', -4.4, 4.4, 0.5, LIFT), { ...R('refugio', -12, 12, LIFT + 0.15, 31.55), H: 4.5, paso: [-3.6, 3.6], hueco: [-3.6, 3.6, LIFT + 0.15, 13] }, R('servidores', -12, -4.55, 1.05, LIFT), R('taller', 4.55, 12, 1.05, LIFT),
    R('planes', -20.5, -12.15, 1.05, 11.4), R('gaming', -20.5, -12.15, 11.55, 21.4), R('camarote', -20.5, -12.15, 21.55, 31.55), R('arsenal', 12.15, 20.5, 1.05, 11.4), R('vestuariochico', 12.15, 20.5, 11.55, 21.4), R('loft', 12.15, 20.5, 21.55, 31.55)],
  walls: [...cage(0.5), [-4.4, -3.6, LIFT, LIFT + 0.15, [], 'x'], [3.6, 4.4, LIFT, LIFT + 0.15, [], 'x'], [-12, -4.4, LIFT, LIFT + 0.15, [[-8.3, 0.8]], 'x'], [4.4, 12, LIFT, LIFT + 0.15, [[8.3, 0.8]], 'x'],
    ...[-1, 1].flatMap((s) => [[s < 0 ? -12.15 : 12, s < 0 ? -12 : 12.15, 0.5, 31.6, [[10.5, 0.8], [16.5, 0.8], [26.5, 0.8]], 'd'], ...[11.4, 21.4].map((d) => [s < 0 ? -20.5 : 12.15, s < 0 ? -12.15 : 20.5, d, d + GAP, [], 'x'])])],
  doors: [D(-8.3, LIFT + GAP / 2, 'x', 0.8, 'negra'), D(8.3, LIFT + GAP / 2, 'x', 0.8, 'negra'), ...[-1, 1].flatMap((s) => [10.5, 16.5, 26.5].map((d) => D(s * 12.075, d, 'd', 0.8, 'negra')))],
};
export const PLANS = {
  ...villas,
  hotel: [ground(B.hotel, 'lobby', ['comedor', 'maletas'], 2, 11.4, 'noble'), hotel(B.hotel, 1, ['habitacion', 'habitacion', 'habitacion'], 'noble'), hotel(B.hotel, 2, ['suite', 'suite'], 'noble', 'suite')],
  hostal: [ground(B.hostal, 'lobby', ['cafeteria', 'maletas'], 2, 11.4), hotel(B.hostal, 1, ['habitacion', 'habitacion', 'habitacion'], 'madera')],
  super: [ground(B.super, 'super', ['deposito', 'oficina'], 2.6, 14.4)],
  clinica: [ground(B.clinica, 'urgencias', ['quirofano', 'archivo'], 2.6, 10.6), upper(B.clinica, 1, ['esperaclinica', 'consulta'], ['consulta', 'bano', 'consulta'], { look: 'cristal' })],
  gimnasio: [ground(B.gimnasio, 'gimnasiogrande', ['vestuario', 'spa'], 2.6, 14.4)],
  barberia: [ground(B.barberia, 'barberia', ['descanso', 'bano'], 2.6, 10.6)],
  recreativos: [ground(B.recreativos, 'recreativos', ['deposito', 'oficina'], 2.6, 15)],
  restaurante: [ground(B.restaurante, 'comedorgrande', ['cocinagrande', 'vinos'], 3, 13.4)],
  comisaria: [ground(B.comisaria, 'atencion', ['celdas', 'armeria'], 2.6, 10.6), upper(B.comisaria, 1, ['oficina', 'reuniones'], ['archivo', 'bano', 'direccion'], { look: 'cristal' })],
  boutique: [ground(B.boutique, 'boutique', ['deposito', 'vestidor'], 2.6, 10.6, 'noble')],
  museo: [ground(B.museo, 'museo', ['archivo', 'seguridad'], 2.6, 14.4, 'noble'), upper(B.museo, 1, ['galeria', 'vitrinas'], ['galeria', 'bano', 'direccion'], { look: 'noble' })],
  concesionario: [ground(B.concesionario, 'exposicion', ['oficina', 'descanso'], 2.6, 14.4)],
  taller: [ground(B.taller, 'tallergrande', ['deposito', 'oficina'], 2.6, 14.4)],
  hq: [BUNKER], acceso: [{ rooms: [R('montacoches', -4.4, 4.4, 0.5, LIFT)], walls: cage(0.5), doors: [] }],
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
export const ENTRANCES = BUILDINGS.map((b) => (b.villa ? { b: b.id, x: 1.8, hw: 1.5, look: 'noble' } : b.id === 'bodega' ? { b: b.id, x: 0, hw: 1.5, look: 'porton' } : b.bunker || b.hatch ? { b: b.id, x: 0, hw: 3.4, look: 'compuerta' } : { b: b.id, x: 0, hw: 1.15, look: 'vidrio' }));
/** Todas las puertas interiores: [local, planta, puerta]. */
export const DOORS = Object.entries(PLANS).flatMap(([b, floors]) => floors.flatMap((f, lv) => f.doors.map((d) => ({ b, lv, ...d }))));
export const roomAt = (b, lv, x, d) => PLANS[b]?.[lv]?.rooms.find((r) => x >= r.x0 && x <= r.x1 && d >= r.d0 && d <= r.d1);
