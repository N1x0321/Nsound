// Qué hay en cada planta. Cada sala es una receta; el colocador deja libres ascensor, puertas, pasillos y botín.
import { rectOf, BUILDINGS, partOf } from './edificios.js';
import { DEVICES } from './seguridad.js';
import { OBJECTIVES } from './botin.js';
import { PROPS } from './muebles.js';
import { CIVILIANS, GUARDS } from './gente.js';
import { PETS, SPAWN } from './refugio.js';

/** Medidas de cada mueble: ancho, fondo y alto. Alto 0 = no estorba. */
export const SIZE = {
  sofa: [2.6, 1.05, 0.9], sillon: [1, 1, 0.9], mesita: [1.2, 0.7, 0.45], alfombra: [4.4, 2.8, 0], planta: [0.7, 0.7, 1.5], estanteria: [2, 0.45, 2.1], escritorio: [1.9, 0.9, 0.8], silla: [0.6, 0.6, 0.9],
  barra: [4.6, 0.9, 1.15], taburete: [0.4, 0.4, 0.75], billar: [2.6, 1.5, 0.9], arcade: [0.8, 0.9, 1.8], vending: [1, 0.85, 2], cama: [2, 2.3, 0.7], mesilla: [0.5, 0.45, 0.55], armario: [1.8, 0.65, 2.2],
  nevera: [0.9, 0.8, 1.9], cocina: [3.6, 0.8, 0.95], isla: [2.4, 1, 0.95], rack: [0.8, 1, 2.1], herramientas: [1.4, 0.6, 1.1], llantas: [0.9, 0.9, 1.2], motor: [1.3, 0.9, 1.25], mesatrabajo: [2.4, 0.9, 0.95],
  palet: [1.3, 1.3, 1.1], cajas: [1.3, 1, 1.5], estante: [3, 0.9, 2.4], simulador: [1.5, 2.2, 1.6], trofeos: [2.4, 0.5, 2], dj: [2.6, 0.9, 1.1], altavoz: [1, 0.7, 1.6], poker: [2.4, 2.4, 0.85], lampara: [0.4, 0.4, 1.7],
  dinero: [2.4, 1, 0.9], bateria: [2, 1.6, 1.2], guitarras: [1.6, 0.5, 1.2], micro: [0.5, 0.5, 1.6], piano: [1.5, 0.7, 1], jacuzzi: [2.4, 2.4, 0.7], tele: [2.2, 0.4, 1.6], acuario: [1.6, 0.5, 1.4], maniqui: [0.5, 0.5, 1.8],
  consola: [3.4, 1.1, 1], agua: [0.4, 0.4, 1.2],
};

// w: medio ancho útil; a y z: primer y último metro de la sala
const ROOM = {
  simuladores: (w, a, z) => [['simulador', -5.6, a + 2.2, 2], ['simulador', -2.9, a + 2.2, 2], ['simulador', 2.9, a + 2.2, 2], ['simulador', 5.6, a + 2.2, 2], ['trofeos', w - 0.3, a + 3.6, 3], ['tele', -5.6, a + 0.2, 2], ['tele', -2.9, a + 0.2, 2], ['tele', 2.9, a + 0.2, 2], ['tele', 5.6, a + 0.2, 2], ['planta', -w + 0.5, a + 0.5, 0]],
  salon: (w, a, z) => [['alfombra', -3.6, a + 2.1, 0], ['sofa', -3.6, a + 3.3, 0], ['mesita', -3.6, a + 2.1, 0], ['tele', -3.6, a + 0.3, 2], ['sillon', -5.9, a + 2, 1], ['alfombra', 4.4, a + 2.1, 0], ['sofa', 4.4, a + 3.3, 0], ['mesita', 4.4, a + 2, 0], ['sillon', 6.7, a + 1.8, 3], ['lampara', 1.7, a + 0.6, 0], ['planta', w - 0.5, a + 0.5, 0], ['planta', -w + 0.5, a + 0.5, 0], ['acuario', 4.4, a + 0.3, 2], ['estanteria', w - 0.3, a + 3.4, 3]],
  club: (w, a, z) => [['barra', -5, a + 0.8, 2], ['taburete', -6.4, a + 1.9, 0], ['taburete', -5.2, a + 1.9, 0], ['taburete', -4, a + 1.9, 0], ['dj', 4.6, a + 0.8, 2], ['altavoz', 2.4, a + 0.7, 2], ['altavoz', 6.8, a + 0.7, 2], ['sofa', 4.4, a + 3.8, 0], ['mesita', 4.4, a + 2.6, 0], ['planta', w - 0.5, a + 2.6, 0], ['planta', -w + 0.5, a + 0.6, 0], ['lampara', 0, a + 0.5, 0]],
  motores: (w, a, z) => [['motor', -6, a + 1.4, 0], ['motor', -3, a + 1.4, 0], ['motor', 3, a + 1.4, 0], ['motor', 6, a + 1.4, 0], ['motor', -4.5, a + 3.9, 0], ['motor', 4.5, a + 3.9, 0], ['herramientas', w - 0.4, a + 3.2, 3], ['llantas', -w + 0.6, a + 0.7, 0], ['llantas', w - 0.6, a + 0.7, 0]],
  taller: (w, a, z) => [['mesatrabajo', -6, z - 0.5, 0], ['mesatrabajo', 0.2, z - 0.5, 0], ['herramientas', -w + 0.4, z - 3.6, 1], ['herramientas', w - 0.4, z - 3.6, 3], ['motor', -3.2, z - 3, 0], ['cajas', 3.2, z - 3.1, 0], ['llantas', 5.2, z - 3.2, 0], ['palet', -5.6, z - 3, 0], ['estante', -2.9, z - 0.5, 0]],
  oficina: (w, a, z) => [['escritorio', -5.8, a + 1.2, 2], ['silla', -5.8, a + 2, 0], ['escritorio', -2.9, a + 1.2, 2], ['silla', -2.9, a + 2, 0], ['escritorio', 2.9, a + 1.2, 2], ['silla', 2.9, a + 2, 0], ['escritorio', 5.8, a + 1.2, 2], ['silla', 5.8, a + 2, 0], ['escritorio', -4.4, a + 3.8, 2], ['silla', -4.4, a + 4.5, 0], ['escritorio', 4.4, a + 3.8, 2], ['silla', 4.4, a + 4.5, 0], ['agua', 0, a + 0.4, 2], ['planta', w - 0.5, a + 0.5, 0], ['planta', -w + 0.5, a + 0.5, 0], ['estanteria', w - 0.3, a + 3.3, 3]],
  archivo: (w, a, z) => [['estanteria', -4.8, z - 0.3, 0], ['estanteria', -2.6, z - 0.3, 0], ['rack', 0, z - 0.6, 0], ['rack', 1, z - 0.6, 0], ['cajas', -5.4, z - 2.8, 0], ['escritorio', -2.4, z - 3, 0], ['silla', -2.4, z - 2.2, 2], ['cajas', 5.4, z - 3.2, 0], ['planta', w - 0.5, z - 4, 0], ['agua', -w + 0.3, z - 4, 1]],
  direccion: (w, a, z) => [['alfombra', 0, z - 3, 0], ['escritorio', 0, z - 2.2, 0], ['silla', 0, z - 1.3, 0], ['estanteria', -4.4, z - 0.3, 0], ['estanteria', 4.4, z - 0.3, 0], ['sillon', -2.6, z - 3.6, 2], ['sillon', 2.6, z - 3.6, 2], ['trofeos', 0, z - 0.3, 0], ['planta', -5.9, z - 0.5, 0], ['planta', 5.9, z - 0.5, 0], ['lampara', -5, z - 3, 0], ['acuario', w - 0.3, z - 3.4, 3]],
  almacen: (w, a, z) => [['estante', -5, a + 1, 2], ['estante', -1.6, a + 1, 2], ['estante', 4, a + 1, 2], ['estante', -4.2, a + 3.4, 2], ['estante', 4.4, a + 3.4, 2], ['cajas', 7.6, a + 1.2, 0], ['palet', 1.4, a + 1.4, 0], ['cajas', -w + 0.8, a + 1, 1]],
  deposito: (w, a, z) => [['estante', -4, z - 0.6, 0], ['estante', 0, z - 0.6, 0], ['estante', 4, z - 0.6, 0], ['palet', -5, z - 3, 0], ['cajas', -2.6, z - 3, 0], ['palet', 2.6, z - 3.1, 0], ['cajas', 5, z - 3, 0], ['maniqui', w - 0.5, z - 4, 3]],
  grabacion: (w, a, z) => [['consola', 0, a + 3.9, 2], ['bateria', -5.2, a + 1.3, 2], ['guitarras', -2, a + 0.4, 2], ['micro', 0, a + 1.3, 2], ['piano', 3, a + 0.8, 2], ['altavoz', -3.2, a + 4, 2], ['altavoz', 3.2, a + 4, 2], ['sofa', 6.9, a + 2.6, 3], ['planta', w - 0.5, a + 0.5, 0], ['guitarras', 5.6, a + 0.4, 2]],
  cabina: (w, a, z) => [['rack', -3.4, z - 0.6, 0], ['rack', -2.4, z - 0.6, 0], ['micro', 0, z - 1.6, 0], ['altavoz', -1.2, z - 0.5, 0], ['altavoz', 1.2, z - 0.5, 0], ['sofa', -4.6, z - 3.2, 0], ['guitarras', 5.4, z - 0.4, 0], ['planta', 4, z - 3.4, 0], ['estanteria', -w + 0.3, z - 3.6, 1]],
  poker: (w, a, z) => [['poker', -4.6, a + 2.6, 0], ['poker', 4.6, a + 2.6, 0], ['barra', 0, a + 0.7, 2], ['planta', -w + 0.5, a + 0.5, 0], ['planta', w - 0.5, a + 0.5, 0], ['lampara', -1.9, a + 3.6, 0], ['acuario', w - 0.3, a + 3, 3]],
  tragaperras: (w, a, z) => [['arcade', -5.6, z - 0.6, 0], ['arcade', -4.7, z - 0.6, 0], ['arcade', -3.8, z - 0.6, 0], ['arcade', -2.9, z - 0.6, 0], ['billar', 2.4, z - 3, 0], ['vending', 0, z - 0.6, 0], ['sofa', -3.8, z - 3.4, 0], ['vending', 1.1, z - 0.6, 0], ['planta', w - 0.5, z - 4, 0]],
  contaduria: (w, a, z) => [['dinero', -4.4, z - 2.6, 0], ['silla', -4.4, z - 1.7, 2], ['dinero', -0.6, z - 2.6, 0], ['silla', -0.6, z - 1.7, 2], ['estanteria', -3.6, z - 0.3, 0], ['rack', -1, z - 0.6, 0], ['cajas', 5.4, z - 3, 0], ['dinero', 3, z - 0.6, 0]],
  joyero: (w, a, z) => [['mesatrabajo', -5.4, a + 1, 2], ['silla', -5.4, a + 1.9, 0], ['mesatrabajo', -2.2, a + 1, 2], ['silla', -2.2, a + 1.9, 0], ['mesatrabajo', 2.4, a + 1, 2], ['silla', 2.4, a + 1.9, 0], ['mesatrabajo', 4.2, a + 3.6, 2], ['rack', w - 0.6, a + 3.2, 3], ['lampara', 0, a + 0.6, 0], ['planta', -w + 0.5, a + 0.5, 0], ['estanteria', -4.4, a + 4, 2]],
  cocina: (w, a, z) => [['cocina', -4.4, a + 0.5, 2], ['nevera', -6.8, a + 0.5, 2], ['isla', -4.4, a + 2.5, 0], ['taburete', -5, a + 3.5, 0], ['taburete', -3.9, a + 3.5, 0], ['alfombra', 4.2, a + 2, 0], ['sofa', 4.2, a + 3.4, 0], ['mesita', 4.2, a + 2.1, 0], ['tele', 4.2, a + 0.3, 2], ['planta', 1, a + 0.5, 0], ['planta', w - 0.5, a + 0.6, 0], ['estanteria', w - 0.3, a + 3.2, 3]],
  dormitorio: (w, a, z) => [['cama', -3, z - 1.3, 0], ['mesilla', -4.5, z - 0.4, 0], ['mesilla', -1.5, z - 0.4, 0], ['alfombra', -3, z - 2.6, 0], ['cama', 2.6, z - 1.3, 0], ['mesilla', 4.1, z - 0.4, 0], ['armario', w - 0.4, z - 3.6, 3], ['lampara', 1, z - 0.5, 0], ['planta', 5.4, z - 0.5, 0], ['sillon', 5.2, z - 3.4, 3], ['armario', -w + 0.4, z - 3.6, 1]],
  suite: (w, a, z) => [['cama', 0, z - 1.4, 0], ['mesilla', -1.6, z - 0.4, 0], ['mesilla', 1.6, z - 0.4, 0], ['alfombra', 0, z - 2.8, 0], ['jacuzzi', 4.4, z - 2, 0], ['armario', -3.6, z - 0.4, 0], ['sillon', -4.6, z - 2.6, 1], ['acuario', w - 0.3, z - 3.6, 3], ['planta', 2.6, z - 0.5, 0], ['lampara', -5.4, z - 0.5, 0]],
  refugio: (w, a, z) => [['sofa', -w + 0.7, 3.4, 1], ['mesita', -6.6, 3.4, 1], ['alfombra', -6.4, 3.4, 1], ['arcade', w - 0.6, 2, 3], ['arcade', w - 0.6, 3, 3], ['arcade', w - 0.6, 4, 3], ['vending', w - 0.6, 5.1, 3], ['planta', -w + 0.6, 1.3, 0], ['billar', 0, 10.4, 0], ['trofeos', -w + 0.4, 12.4, 1], ['herramientas', w - 0.5, 12.2, 3], ['llantas', w - 0.7, 13.6, 0], ['llantas', -w + 0.7, 10.9, 0], ['planta', w - 0.6, 11, 0], ['lampara', -w + 0.5, 5.4, 0]],
  puerto: (w, a, z) => [['estante', -16.8, 24, 1], ['estante', -6.6, 26, 0], ['estante', 4, 26, 0], ['estante', 17.9, 8.5, 3], ['estante', 17.9, 12, 3], ['palet', -5, 7, 0], ['palet', -5, 9, 0], ['cajas', 5.2, 4.4, 0], ['palet', 6.6, 11.8, 0], ['palet', 8.6, 11.8, 0], ['cajas', -9.5, 17.2, 0], ['palet', -11.5, 17.2, 0], ['cajas', -14, 17.4, 0], ['palet', 6, 21, 0], ['cajas', 5.8, 23, 0], ['llantas', 9.4, 25.8, 0], ['llantas', 10.6, 25.8, 0], ['herramientas', -18, 20.6, 1], ['cajas', -7.6, 20.2, 0], ['palet', -16.8, 3.2, 0], ['motor', 12.6, 17.6, 0], ['mesatrabajo', -10.4, 26, 0]],
  portal: (w, a, z) => [['planta', -w + 0.5, 1.2, 0], ['planta', w - 0.5, 1.2, 0], ['lampara', -w + 0.4, 4.4, 0], ['acuario', w - 0.4, 5.2, 3], ['sillon', -w + 0.7, 2.6, 1], ['sillon', w - 0.7, 3, 3], ['planta', w - 0.5, z - 0.5, 0]],
  arcade: (w, a, z) => [['arcade', -6.4, a + 0.6, 2], ['arcade', -5.4, a + 0.6, 2], ['arcade', -4.4, a + 0.6, 2], ['arcade', -3.4, a + 0.6, 2], ['billar', -4.6, a + 3, 0], ['vending', 2, a + 0.6, 2], ['sofa', 5, a + 3.2, 0], ['mesita', 5, a + 2, 0], ['tele', 5, a + 0.3, 2], ['planta', w - 0.5, a + 0.5, 0], ['planta', 0.5, a + 0.5, 0]],
};
/** Sala delantera y trasera de cada planta, de abajo arriba. */
export const FLOORS = {
  hq: [['refugio', null]],
  bodega: [['puerto', null]],
  medallo: [['portal', 'taller'], ['simuladores', 'taller'], ['club', 'direccion']],
  banco: [['portal', null], ['oficina', 'archivo'], ['salon', 'direccion']],
  sneaker: [['portal', 'deposito'], ['almacen', 'deposito']],
  estudio: [['portal', 'cabina'], ['grabacion', 'cabina'], ['salon', 'direccion']],
  fusion: [['portal', 'taller'], ['motores', 'taller'], ['arcade', 'direccion']],
  after: [['portal', 'deposito'], ['club', 'tragaperras']],
  casino: [['portal', 'archivo'], ['poker', 'tragaperras'], ['oficina', 'contaduria']],
  joyeria: [['portal', 'archivo'], ['joyero', 'archivo']],
  torre: [['portal', 'archivo'], ['cocina', 'dormitorio'], ['salon', 'suite']],
  mansion: [['portal', 'archivo'], ['arcade', 'dormitorio'], ['salon', 'suite']],
};

const hit = (a, b, m = 0.05) => a[0] < b[1] - m && a[1] > b[0] + m && a[2] < b[3] - m && a[3] > b[2] + m;
function furnish(b, lv) {
  const rooms = FLOORS[b.id]?.[lv], end = b.d - 0.45, part = partOf(b, lv).part || end, out = [], used = [], door = partOf(b, lv).door?.[0] ?? 0;
  if (!rooms) return out;
  // pasillos y huecos que nunca se tapan
  const clear = lv ? [[-b.in, b.in, part - 1.9, part + 1.95], [-1.2, 1.2, part - 2.4, part + 2.6]] : [[door - 1.2, door + 1.2, part - 2, part + 2.2], [-1.7, 1.7, 0, Math.min(part, 9)], [-6, 6, 0, 1.9], [-b.in, b.in, part + 0.3, part + 1.9], [Math.min(0, door), Math.max(0, door), part - 1.6, part - 0.2]];
  const side = Math.sign(b.lift?.[0] || 0); if (side) clear.push([Math.min(side * b.in, side * (b.in - 2.6)), Math.max(side * b.in, side * (b.in - 2.6)), b.lift[1] - 1.1, b.lift[1] + 1.1]);
  for (const s of [...DEVICES, ...OBJECTIVES].filter((s) => s.b === b.id && (s.lv || 0) === lv)) {
    const [x, d] = s.at, front = d < part; clear.push([x - 0.95, x + 0.95, d - 0.95, d + 0.95], front ? [x - 0.55, x + 0.55, d, part] : [x - 0.55, x + 0.55, part, d]);
  }
  // en la planta baja mandan los muebles fijos, las rutas y los perros
  const taken = lv ? [] : PROPS, feet = lv ? [] : [...GUARDS.filter((g) => !g.lv).flatMap((g) => g.pts), ...CIVILIANS, ...[...PETS.beds, ...PETS.bowls, SPAWN].map((q) => [q.x, q.z])];
  for (const [name, a, z] of [[rooms[0], 0.75, part], [rooms[1], part + 0.35, end]]) {
    if (!name) continue;
    for (const [kind, x, d, rot] of ROOM[name](b.in, a, z)) {
      const [w, l, h] = SIZE[kind], q = rot % 2, hw = (q ? l : w) / 2, hl = (q ? w : l) / 2, cx = Math.max(-b.in + hw + 0.03, Math.min(b.in - hw - 0.03, x)), r = [cx - hw, cx + hw, d - hl, d + hl];
      if (r[2] < a - 0.1 || r[3] > z + 0.1) continue;
      if (h && (clear.some((c) => hit(r, c)) || used.some((c) => hit(r, c)))) continue;
      const q2 = rectOf(b, r[0], r[1], r[2], r[3]);
      if (taken.some((t) => q2.x < t.x + t.w + 0.15 && q2.x + q2.w > t.x - 0.15 && q2.z < t.z + t.d + 0.15 && q2.z + q2.d > t.z - 0.15)) continue;
      if (h && feet.some(([x0, z0]) => x0 > q2.x - 0.75 && x0 < q2.x + q2.w + 0.75 && z0 > q2.z - 0.75 && z0 < q2.z + q2.d + 0.75)) continue;
      if (h) used.push(r);
      out.push({ kind, b: b.id, lv, at: [cx, d], rot, h, item: true, ...q2 });
    }
  }
  return out;
}
export const FURNITURE = BUILDINGS.flatMap((b) => b.levels.flatMap((_, lv) => furnish(b, lv)));
