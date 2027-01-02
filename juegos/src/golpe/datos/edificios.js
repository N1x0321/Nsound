// Los locales. Cada uno se describe mirando a su fachada: x a la derecha y d hacia dentro.
import { CELLS } from './ciudad.js';

/** f: hacia dónde mira la fachada (s, n, e, o). (cx, cz): centro de la fachada. */
const turn = { s: (b, x, d) => [b.cx + x, b.cz - d], n: (b, x, d) => [b.cx - x, b.cz + d], e: (b, x, d) => [b.cx - d, b.cz - x], o: (b, x, d) => [b.cx + d, b.cz + x] };
export const at = (b, x, d) => { const [wx, wz] = turn[b.f](b, x, d); return { x: wx, z: wz }; };
export function rectOf(b, x0, x1, d0, d1) {
  const p = at(b, x0, d0), q = at(b, x1, d1);
  return { x: Math.min(p.x, q.x), z: Math.min(p.z, q.z), w: Math.abs(p.x - q.x), d: Math.abs(p.z - q.z) };
}

// hw: medio ancho; d: fondo; open: medio ancho de la entrada; part: tabique con su puerta [centro, medio hueco]
// style: fachada (relieve = la de los fondos; las demás están en mundo/fachadas.js). ys: altura de cada planta. lift: ascensor.
const STEP = 4.7;
const shop = (o) => ({ hw: 10.55, in: 9.2, d: 17.6, open: 6.2, part: 8.2, door: [0, 0.94], lift: [-8.35, 6.9], ...o, ys: o.ys || o.levels.map((_, i) => i * STEP) });
/** Locales de la ciudad nueva: también se entra en todos. tema: su fachada en mundo/ciudad/locales-nuevos.js. */
const nuevo = (o) => shop({ style: 'servicio', part: 8.4, far: true, ...o });
/** Un frente en el centro de una manzana: barrio, columna, fila y lado. */
const lot = (d, col, row, f) => { const q = CELLS.find((c) => c.d === d && c.col === col && c.row === row); return { f, cx: (q.x0 + q.x1) / 2, cz: f === 's' ? q.z1 - 3.5 : q.z0 + 3.5 }; };
const NEW_SHOPS = [
  nuevo({ id: 'hotel', name: 'Gran Hotel Malecón', ...lot('costa', 1, 0, 's'), neon: 0xffc46b, style: 'hotel', floors: 11, sign: ['GRAN HOTEL MALECÓN', '★ ★ ★ ★ ★'], wall: 'marmol', part: 9.6, door: [5, 0.94], lift: [-8.35, 7.6], levels: ['Recepción', 'Habitaciones', 'Suites'] }),
  nuevo({ id: 'hostal', name: 'Hotel Neón', ...lot('financiero', 0, 2, 's'), neon: 0xff4fa0, style: 'hotel', floors: 8, sign: ['HOTEL NEÓN', 'HABITACIONES · 24H'], wall: 'madera', part: 8.8, door: [5, 0.94], lift: [-8.35, 7], levels: ['Recepción', 'Habitaciones'] }),
  nuevo({ id: 'super', name: 'Supermercado La 70', ...lot('centronorte', 0, 1, 's'), neon: 0x3ddc84, sign: ['SUPERMERCADO LA 70', 'ABIERTO TODA LA NOCHE'], wall: 'concreto', part: 11.6, door: [6.6, 0.94], lift: null, levels: ['Tienda'] }),
  nuevo({ id: 'clinica', name: 'Clínica del Río', ...lot('centronorte', 2, 1, 's'), neon: 0x6fe3ff, sign: ['CLÍNICA DEL RÍO', 'URGENCIAS 24H'], wall: 'concreto', door: [6.6, 0.94], levels: ['Urgencias', 'Consultas'] }),
  nuevo({ id: 'gimnasio', name: 'Gimnasio Titán', ...lot('centronorte', 1, 1, 's'), neon: 0xff6a3d, sign: ['GIMNASIO TITÁN', 'PESAS · BOXEO · CARDIO'], wall: 'ladrillo', part: 11.6, door: [6.6, 0.94], lift: null, levels: ['Sala'] }),
  nuevo({ id: 'barberia', name: 'Barbería El Corte', ...lot('oeste', 2, 0, 's'), neon: 0x4aa8ff, sign: ['BARBERÍA EL CORTE', 'FADE · BARBA · ESTILO'], wall: 'madera', door: [6.6, 0.94], lift: null, levels: ['Salón'] }),
  nuevo({ id: 'recreativos', name: 'Recreativos Pixel', ...lot('financiero', 0, 1, 'n'), neon: 0xa06bff, sign: ['RECREATIVOS PIXEL', 'ゲームセンター'], wall: 'concreto', part: 12.6, door: [6.6, 0.94], lift: null, levels: ['Sala'] }),
  nuevo({ id: 'restaurante', name: 'Restaurante La Brasa', ...lot('costa', 0, 0, 's'), neon: 0xff8a2a, sign: ['LA BRASA', 'COCINA AL CARBÓN · VISTA AL MAR'], wall: 'ladrillo', part: 10.6, door: [6.6, 0.94], lift: null, levels: ['Comedor'] }),
  nuevo({ id: 'comisaria', name: 'Comisaría Central', ...lot('financiero', 1, 0, 's'), neon: 0x3f7bff, sign: ['POLICÍA', 'COMISARÍA CENTRAL'], wall: 'concreto', door: [6.6, 0.94], levels: ['Atención', 'Detectives'] }),
  nuevo({ id: 'boutique', name: 'Boutique Provenza', ...lot('financiero', 1, 2, 's'), neon: 0xff7ab8, sign: ['BOUTIQUE PROVENZA', 'MODA · CALLE · LUJO'], wall: 'marmol', door: [6.6, 0.94], lift: null, levels: ['Tienda'] }),
  nuevo({ id: 'museo', name: 'Museo de la Ciudad', ...lot('centrosur', 2, 0, 'n'), neon: 0xffe6b0, sign: ['MUSEO DE LA CIUDAD', 'ARTE · ORO · MEMORIA'], wall: 'marmol', part: 11.6, door: [6.6, 0.94], levels: ['Sala principal', 'Colección'] }),
  nuevo({ id: 'concesionario', name: 'Concesionario Nitro', ...lot('oeste', 2, 1, 's'), neon: 0xff3b4e, sign: ['NITRO MOTORS', 'NUEVOS Y DE OCASIÓN'], wall: 'concreto', part: 11.6, door: [6.6, 0.94], lift: null, levels: ['Exposición'] }),
  nuevo({ id: 'taller', name: 'Taller El Pistón', ...lot('oeste', 1, 1, 's'), neon: 0xffd23e, sign: ['TALLER EL PISTÓN', 'PINTURA · MOTOR · LLANTAS'], wall: 'ladrillo', part: 11.6, door: [6.6, 0.94], lift: null, levels: ['Taller'] }),
];
/** Mansiones del barrio rico: la de siempre, reinterpretada. look: paleta, alas, cubierta, piscina y jardín. */
const VILLA_NAMES = ['Villa Aurora', 'Casa Coral', 'El Mirador', 'Villa Ónix', 'Casa Guayacán', 'La Marina', 'Villa Índigo', 'Casa del Árbol', 'El Refugio', 'Villa Perla', 'Casa Brava', 'Los Laureles', 'Villa Ámbar', 'Casa Zafiro', 'La Cascada', 'Villa Orquídea', 'Casa Cobre', 'El Balcón', 'Villa Niebla', 'Casa Mar', 'Las Terrazas', 'Villa Sol', 'Casa Lino', 'El Cafetal', 'Villa Luna', 'Casa Roble', 'La Colina', 'Villa Jade', 'Casa Nácar', 'El Palmar'];
const MODELS = 6, NEONS = [0xffc46b, 0xff8f6b, 0x6fd8ff, 0xff6fb0, 0xa8ff9a, 0x9a8cff, 0xffe08a];
export const VILLAS = CELLS.filter((q) => q.kind === 'ricos').flatMap((q) => { const xs = [q.x0 + 20.7, q.x1 - 20.7], tall = q.z1 - q.z0 > 60; return tall ? xs.flatMap((x) => [[x, q.z0, 'n'], [x, q.z1, 's']]) : xs.map((x, i) => [x, i ? q.z1 : q.z0, i ? 's' : 'n']); }).map(([x, edge, f], i) => {
  const model = (i * 5 + (i / 6 | 0)) % MODELS, floors = [3, 2, 3, 2, 3, 3][model];
  return shop({ id: `villa${i + 1}`, name: VILLA_NAMES[i % VILLA_NAMES.length], villa: true, far: true, f, cx: x, cz: edge + (f === 's' ? -17.5 : 17.5), hw: 11.3, in: 11, d: 12.6, open: null, part: 7, door: [6.5, 0.94], neon: NEONS[i % NEONS.length], style: 'villa', look: { model, tone: (i * 3 + 1) % 7, pool: i % 4, garden: i % 5 }, wall: ['madera', 'marmol', 'madera', 'concreto'][i % 4], lift: [-10.1, 5.4], ys: [0, 4.7, 9.4].slice(0, floors), levels: ['Planta baja', 'Habitaciones', 'Suite principal'].slice(0, floors) });
});
export const BUILDINGS = [
  shop({ id: 'medallo', name: 'Medallo Exotics', f: 's', cx: 21.8, cz: 36.5, neon: 0xff3b4e, style: 'relieve', skin: 'medallo', stack: ['base', 'medio', 'club', 'rotulo'], feature: 'medallo-local', wall: 'ladrillo', ys: [0, 6.7, 10.7], levels: ['Exposición', 'Simuladores', 'Rooftop VIP'] }),
  shop({ id: 'banco', name: 'Banco del Neón', f: 's', cx: 43, cz: 36.5, neon: 0x3fd8ff, style: 'banco', sign: ['BANCO DEL NEÓN', 'CÁMARA ACORAZADA · 24H'], wall: 'marmol', door: [0, 1.5], part: 9, lift: [-8.35, 7.4], levels: ['Vestíbulo', 'Oficinas', 'Dirección'] }),
  shop({ id: 'sneaker', name: 'Sneaker Vault', f: 's', cx: 151.6, cz: 36.5, neon: 0xff8a2a, style: 'contenedores', sign: ['SNEAKER VAULT', 'EDICIONES ÚNICAS'], feature: 'tenis', wall: 'concreto', door: [6.6, 0.94], levels: ['Tienda', 'Almacén'] }),
  shop({ id: 'estudio', name: 'Estudio Nsound', f: 's', cx: 173.4, cz: 36.5, neon: 0x4a8cff, style: 'estudio', sign: ['ESTUDIO NSOUND', 'GRABACIÓN · MEZCLA · MASTER'], feature: 'cuarto-pared', wall: 'madera', door: [7.6, 0.94], lift: [-8.35, 4.6], levels: ['Nsound Room', 'Grabación', 'Productor'] }),
  shop({ id: 'fusion', name: 'Fusion Garage', f: 'n', cx: 24, cz: 53.5, neon: 0xff4fa0, style: 'relieve', skin: 'tokyo', stack: ['base', 'medio', 'club', 'rotulo'], feature: 'tokyo-local', wall: 'ladrillo', ys: [0, 6.7, 10.7], levels: ['Taller', 'Motores', 'Sala privada'] }),
  // el HQ es un búnker muy por debajo de la ciudad; en la calle solo se ve un almacén cerrado con un montacoches
  shop({ id: 'acceso', name: 'Almacén 82', f: 'n', cx: 82, cz: 53.5, neon: 0xffb040, style: 'acceso', hatch: true, sign: ['ALMACÉN 82', 'CERRADO'], wall: 'concreto', open: 3.6, part: null, door: null, lift: null, levels: ['Montacoches'] }),
  shop({ id: 'hq', name: 'Búnker Nsound', f: 'n', cx: -490, cz: 499, bunker: true, hw: 21, in: 20.5, d: 32, tall: 6.6, neon: 0x7c8cff, style: 'bunker', sign: ['NSOUND HQ', 'PRIVATE HQ'], wall: 'concreto', open: 3.6, part: null, door: null, lift: null, levels: ['Refugio'] }),
  shop({ id: 'after', name: 'After · Nsound', f: 'n', cx: 106, cz: 53.5, neon: 0xff4fd8, style: 'after', sign: ['AFTER · NSOUND', '会員制 · 夜'], feature: 'tokyo-club-fondo', wall: 'concreto', door: [8, 0.94], part: 11.6, lift: [-8.35, 10.2], levels: ['Pista', 'Reservados VIP'] }),
  shop({ id: 'casino', name: 'Casino Provenza', f: 'n', cx: 160, cz: 53.5, neon: 0xffc83d, style: 'casino', sign: ['CASINO PROVENZA', 'ROOFTOP VIP · MEDALLO'], feature: 'medallo-club-fondo', wall: 'marmol', door: [8, 0.94], part: 11.6, lift: [-8.35, 10.3], levels: ['Sala de juego', 'Póker VIP', 'Contaduría'] }),
  shop({ id: 'joyeria', name: 'La Esmeralda', f: 's', cx: 30, cz: 92.5, neon: 0x35e59a, style: 'colonial', sign: ['LA ESMERALDA', 'JOYERÍA · MEDELLÍN'], feature: 'logo-esmeralda', wall: 'marmol', door: [6.6, 0.94], levels: ['Tienda', 'Taller de joyas'] }),
  shop({ id: 'bodega', name: 'Bodega del Puerto', f: 'n', cx: 97, cz: 110, hw: 19, in: 18.6, d: 27, open: 4, part: null, door: null, lift: null, neon: 0xff6a3d, style: 'bodega', sign: ['BODEGA DEL PUERTO', 'CARGA · DESCARGA'], wall: 'chapa', tall: 6, levels: ['Nave'] }),
  shop({ id: 'torre', name: 'Penthouse 77', f: 'n', cx: 162, cz: 110, neon: 0xb86bff, style: 'torre', sign: ['PENTHOUSE 77', 'CALLE DEL NEÓN #7-77'], feature: 'ventanal', wall: 'madera', door: [-7.8, 0.94], lift: [8.35, 6.9], levels: ['Recepción', 'Apartamento', 'Penthouse'] }),
  shop({ id: 'mansion', name: 'La Mansión', f: 's', villa: true, cx: 82.55, cz: 15.75, hw: 11.3, in: 11, d: 12.6, open: null, part: 7, door: [6.5, 0.94], neon: 0xffc46b, style: 'mansion', wall: 'madera', lift: [-10.1, 5.4], ys: [0, 5.6, 9.9], levels: ['Planta baja', 'Habitaciones', 'Suite del patrón'] }),
  ...NEW_SHOPS, ...VILLAS,
];
/** Giro de un edificio para que su fachada mire a la calle. */
export const FACING = { s: 0, n: Math.PI, e: Math.PI / 2, o: -Math.PI / 2 };
/** Los del casco antiguo: los que tienen contrato, guardias y cerraduras. */
export const byId = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
/** Edificio que contiene un punto (con margen), o undefined. */
export const buildingAt = (x, z, pad = 0) => BUILDINGS.find((b) => { const r = rectOf(b, -b.hw, b.hw, 0, b.d); return x > r.x - pad && x < r.x + r.w + pad && z > r.z - pad && z < r.z + r.d + pad; });
export const CLASSIC = BUILDINGS.filter((b) => !b.far);
/** En las plantas altas el tabique queda al centro. */
export const partOf = (b, lv) => (lv ? { part: b.villa ? 6.4 : 8.4, door: [0, 0.94] } : { part: b.part, door: b.door });

/** Vecinos originales de Medallo y Fusion, en relieve. */
export const RELIEF = [['medallo-izq', 's', 11, 36.5], ['tokyo-izq', 'n', 34.8, 53.5], ['tokyo-der', 'n', 13.2, 53.5]]
  .map(([piece, f, x, z]) => ({ piece, f, cx: x, cz: z, side: piece.endsWith('izq') ? -1 : 1, w: 11.6, d: 15 }));
/** Edificios de viviendas con su negocio abajo: [mira a, x0, x1, z de la fachada, plantas, estilo, letrero, color]. */
export const BLOCKS = [
  ['s', 184.4, 196.6, 36.5, 6, 'cristal', 'FARMACIA 24H', 0x3ddc84], ['n', 171, 183.6, 53.5, 5, 'ladrillo', 'ラーメン · RAMEN', 0xff5a3c], ['n', 140.6, 149, 53.5, 4, 'colonial', 'AREPAS LA 70', 0xffc83d],
  ['s', 6.6, 19, 92.5, 4, 'colonial', 'PANADERÍA EL TRIGAL', 0xffa94d], ['s', 41, 53, 92.5, 6, 'ladrillo', 'BARBERÍA EL PARCERO', 0x4aa8ff],
  ['s', 69.6, 82, 92.5, 5, 'brutal', 'LAVANDERÍA 24H', 0x6fe3ff], ['s', 83, 97, 92.5, 7, 'cristal', 'カラオケ · KARAOKE', 0xff4fd8], ['s', 98, 111, 92.5, 4, 'colonial', 'DISCOS EL SURCO', 0xffd23e], ['s', 112, 124.6, 92.5, 6, 'ladrillo', 'FLORES DE LA SIERRA', 0xff7ab8],
  ['s', 141, 155, 92.5, 5, 'ladrillo', 'TINTO Y CAFÉ', 0xffb060], ['s', 156, 169, 92.5, 7, 'brutal', 'GIMNASIO HIERRO', 0xff3b4e], ['s', 170, 183, 92.5, 4, 'colonial', 'EMPANADAS DOÑA LUZ', 0xffc83d], ['s', 184, 196.6, 92.5, 6, 'cristal', 'ARCADE · ゲーム', 0xa06bff],
  ['n', 140.6, 151, 110, 5, 'brutal', 'TALLER DE BICIS', 0x3ddc84], ['n', 173, 184.6, 110, 4, 'colonial', 'HELADERÍA POLO', 0x7fd8ff], ['n', 185.6, 196.6, 110, 6, 'ladrillo', 'LIBRERÍA NOCTURNA', 0xffd9a0],
].map(([f, x0, x1, cz, floors, style, sign, neon]) => ({ f, cx: (x0 + x1) / 2, cz, hw: (x1 - x0) / 2, d: 16, floors, style, sign, neon }));
