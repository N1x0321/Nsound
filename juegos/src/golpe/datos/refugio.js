// El búnker: camas y platos de los perros, dónde empieza el chico y el montacoches que sube a la calle.
import { at, byId, rectOf } from './edificios.js';

const hqAt = (x, d) => at(byId.hq, x, d);
export const PETS = { beds: [hqAt(4.6, 28.4), hqAt(-4.6, 28.4)], bowls: [hqAt(5.15, 27.2), hqAt(4.05, 27.2)] };
export const SPAWN = hqAt(0, 25.4);
/** Por dónde andan los perros: la nave central. */
export const HOME = rectOf(byId.hq, -11.6, 11.6, 9.8, 31.2);
/** Plataforma del montacoches, en medidas de cada edificio. */
export const PLATFORM = { x: 3.5, d0: 1, d1: 8.7 };
/** Donde se aparece al salir a la calle. */
export const STREET_DOOR = at(byId.acceso, 0, 5);
export const under = (p) => p.b === 'hq';
