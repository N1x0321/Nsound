// Todo el catálogo junto. Cada archivo de esta carpeta es un oficio.
import { OBJ as BASE, local } from './base.js';
import { SALON, CASA } from './salon.js';
import { TALLER } from './taller.js';
import { OFICINA, GYM } from './oficina.js';
import { TIENDA } from './tienda.js';
import { OCIO } from './ocio.js';
import { PARED, TECHO } from './pared.js';
import { STREET_OBJ } from '../calle/mobiliario.js';

export const OBJ = { ...BASE, ...SALON, ...CASA, ...TALLER, ...OFICINA, ...GYM, ...TIENDA, ...OCIO, ...PARED, moto: (o) => STREET_OBJ.moto(o) };
export { local, TECHO };
