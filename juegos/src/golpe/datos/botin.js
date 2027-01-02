// Qué se puede robar, cuánto vale y cómo se abre.
import { at, byId } from './edificios.js';

const P = (id, x, d) => at(byId[id], x, d);
/** Lo grande va en el bolso, de uno en uno; lo demás, en la mochila. */
const BIG = new Set(['gold1', 'gold2', 'gold3', 'snk-1', 'snk-2', 'snk-3', 'est-gear', 'fus-motor', 'aft-gear', 'bod-1', 'bod-2', 'tor-art', 'man-art']);
const loot = (id, b, x, d, need, name, value, o = {}) => ({ id, b, ...P(b, x, d), need, loot: name, value, big: BIG.has(id), ...o });
export const OBJECTIVES = [
  loot('med-keys', 'medallo', 7.6, 7.2, 'coger', 'Llaves de colección', 16000), loot('med-safe', 'medallo', -7.6, 16.2, 'caja', 'Caja de la oficina', 26000), loot('med-gem', 'medallo', 5, 14.6, 'vitrina', 'Esmeraldas', 24000),
  loot('vault', 'banco', 0, 9, 'taladro', 'Cámara acorazada', 0),
  loot('gold1', 'banco', -6, 14.6, 'coger', 'Lingotes', 42000, { locked: 'vault' }), loot('gold2', 'banco', 0, 15.6, 'coger', 'Lingotes', 42000, { locked: 'vault' }), loot('gold3', 'banco', 6, 14.6, 'coger', 'Efectivo', 30000, { locked: 'vault' }),
  loot('snk-1', 'sneaker', -6, 5.3, 'vitrina', 'Tenis de edición única', 20000), loot('snk-2', 'sneaker', 4.4, 5.3, 'vitrina', 'Tenis firmados', 18000), loot('snk-3', 'sneaker', -4, 14.9, 'coger', 'Caja de samples', 24000),
  loot('est-master', 'estudio', 7.4, 15.8, 'caja', 'Cinta maestra', 46000), loot('est-mic', 'estudio', -3.4, 14.8, 'coger', 'Micrófonos de estudio', 21000),
  loot('fus-motor', 'fusion', 6, 12.4, 'coger', 'Motor de colección', 28000), loot('fus-safe', 'fusion', -7.8, 16, 'caja', 'Caja del taller', 25000),
  loot('aft-safe', 'after', 6, 15.8, 'caja', 'Recaudación', 30000), loot('aft-gear', 'after', -2, 14.6, 'coger', 'Equipo del DJ', 19000),
  loot('cas-safe', 'casino', -7, 15.8, 'caja', 'Caja del casino', 72000), loot('cas-chips', 'casino', 0, 13, 'coger', 'Fichas', 32000),
  loot('joy-1', 'joyeria', -6, 5.3, 'vitrina', 'Collar de esmeraldas', 30000), loot('joy-2', 'joyeria', 6, 5.3, 'vitrina', 'Anillos', 22000), loot('joy-safe', 'joyeria', -7.6, 15.8, 'caja', 'La gran esmeralda', 66000),
  loot('bod-1', 'bodega', -15, 24.4, 'coger', 'Relojes de contrabando', 27000), loot('bod-2', 'bodega', 15, 24.4, 'coger', 'Repuestos exóticos', 25000), loot('bod-3', 'bodega', 15, 14.4, 'caja', 'Caja del capataz', 35000),
  loot('tor-art', 'torre', 6.6, 14, 'coger', 'Cuadro original', 58000), loot('tor-safe', 'torre', -2, 16, 'caja', 'Caja del penthouse', 48000),
  loot('man-disc', 'mansion', -10, 5.6, 'coger', 'Disco de platino', 36000), loot('man-safe', 'mansion', -8, 11, 'caja', 'Caja fuerte del patrón', 60000), loot('man-art', 'mansion', 9, 10.4, 'vitrina', 'Zapatillas del patrón', 26000),
];
