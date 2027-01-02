// Los perros viven en el HQ: camas, platos y punto de partida del chico.
import { at, byId } from './edificios.js';

const hqAt = (x, d) => at(byId.hq, x, d);
export const PETS = { beds: [hqAt(3.3, 12.9), hqAt(-3.3, 12.9)], bowls: [hqAt(0.55, 13.3), hqAt(-0.55, 13.3)] };
export const SPAWN = hqAt(0, 6.5);
