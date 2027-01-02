// Los perros viven en el HQ: camas, platos y punto de partida del chico.
import { at, byId } from './edificios.js';

const hqAt = (x, d) => at(byId.hq, x, d);
export const PETS = { beds: [hqAt(3.4, 12.6), hqAt(-3.4, 12.6)], bowls: [hqAt(3.95, 11.5), hqAt(2.85, 11.5)] };
export const SPAWN = hqAt(0, 4.6);
