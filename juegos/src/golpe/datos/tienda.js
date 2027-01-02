// La tienda del búnker: qué se vende, a cuánto y en qué se nota.
import { UPGRADES, WEAPONS } from './armas.js';

/** Acabados de las armas: color del metal, de la empuñadura y del detalle. Valen para todas. */
export const FINISHES = {
  fabrica: { name: 'De fábrica', price: 0, metal: 0x515969, dark: 0x1e2028, grip: 0x282b35, wood: 0x6a4428, ink: ['#6b7182', '#2b2e3a', '#15161d'], note: 'Acero pavonado, sin florituras.' },
  cromo: { name: 'Cromo', price: 9000, metal: 0xc9d2e0, dark: 0x3a4150, grip: 0x23262f, wood: 0x2a2d36, shine: 0.14, ink: ['#f4f8ff', '#9aa6ba', '#565f70'], note: 'Se refleja todo el neón de la ciudad.' },
  camuflaje: { name: 'Selva', price: 7000, metal: 0x4a5a3c, dark: 0x262e22, grip: 0x2f3a28, wood: 0x3c4a30, ink: ['#7d8f62', '#4a5a3c', '#2a3424'], note: 'Verde mate, de los que no brillan.' },
  tiburon: { name: 'Shark', price: 18000, metal: 0x6b4630, dark: 0x24160f, grip: 0xb3202c, wood: 0x8a5a3c, ink: ['#a8765a', '#5c3a28', '#2c1a12'], note: 'A juego con la mochila: marrón damero y boca roja.' },
  neon: { name: 'Neón', price: 14000, metal: 0x1b1d2c, dark: 0x0d0e16, grip: 0x15172a, wood: 0x1b1d2c, glow: 0x3fd0ff, ink: ['#5fe0ff', '#1d2340', '#ff3b6c'], note: 'Negro con una línea de luz. Discreto no es.' },
  oro: { name: 'Oro', price: 25000, metal: 0xe0a630, dark: 0x6a4410, grip: 0x17181f, wood: 0x3a1a14, shine: 0.16, ink: ['#ffe39a', '#d99a22', '#7a4c0c'], note: 'Para que se note quién manda.' },
};
/** Pañuelos: lo que te pones al empezar el golpe. */
export const MASKS = {
  rayo: { name: 'Rayo', price: 0, note: 'El de siempre: negro con el rayo rojo.' },
  calavera: { name: 'Calavera', price: 10000, note: 'Mandíbula blanca sobre negro.' },
  tiburon: { name: 'Shark', price: 12000, note: 'La boca del tiburón, como en la mochila.' },
  luz: { name: 'Luz de neón', price: 15000, note: 'Una sonrisa de luz azul que se ve en la oscuridad.' },
  oro: { name: 'Oro', price: 20000, note: 'Seda dorada con el rayo en negro.' },
};
/** Vehículos propios: el que elijas te espera en la puerta del Almacén 82 al salir. */
export const RIDES = {
  scooter: { model: 'scooter', price: 2500, note: 'Pequeña y ágil: se cuela por cualquier sitio.' },
  urbano: { model: 'urbano-naranja', price: 4000, note: 'Diminuto. Aparca donde nadie puede.' },
  compacto: { model: 'compacto-rojo', price: 9000, note: 'Corre bastante más de lo que parece.' },
  pickup: { model: 'pickup-verde', price: 11000, note: 'Dura y pesada. Aguanta golpes.' },
  furgoneta: { model: 'furgoneta-blanca', price: 14000, note: 'Nadie sospecha de una furgoneta de reparto.' },
  m2: { model: 'm2', color: 0x1b4fae, price: 18000, note: 'Tracción trasera y ganas de derrapar.' },
  rolls: { model: 'rolls', color: 0x101a33, price: 30000, note: 'Llegar tarde, pero llegar bien.' },
  puro: { model: 'puro', color: 0xa30a12, price: 36000, note: 'Un deportivo con cuatro puertas.' },
  ferrari: { model: 'ferrari', color: 0xc98a10, price: 42000, note: 'El más rápido del garaje.' },
  autobus: { model: 'autobus', price: 60000, note: 'Once metros de autobús. Nadie te va a adelantar.' },
  swat: { model: 'swat', price: 150000, note: 'Un blindado de verdad. La patrulla se lo pensará.' },
};
/** Secciones: dónde se guarda lo elegido y qué piezas tiene. */
export const SHOP = [
  { id: 'armas', name: 'Armas', hint: 'Las llevas todas encima: cámbialas con 1-6 o con el botón.', items: WEAPONS },
  { id: 'equipo', name: 'Equipo', hint: 'Se queda puesto para siempre.', items: UPGRADES },
  { id: 'acabados', name: 'Acabados', hint: 'Pinta todas tus armas a la vez.', items: FINISHES, pick: 'finish' },
  { id: 'panuelos', name: 'Pañuelos', hint: 'El que llevas cuando empieza el golpe.', items: MASKS, pick: 'maskStyle' },
  { id: 'vehiculos', name: 'Vehículos', hint: 'El elegido te espera en la puerta del almacén.', items: RIDES, pick: 'ride' },
];
/** Nombre único de una compra: las armas y el equipo van tal cual; lo demás, con su sección. */
export const tagOf = (shop, id) => (shop.pick ? `${shop.id}:${id}` : id);
