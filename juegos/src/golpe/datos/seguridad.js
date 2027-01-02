// El entorno como herramienta: cuadros eléctricos, ordenadores, taquillas, música, cerraduras y pistas de cada local.
import { at, byId, BUILDINGS } from './edificios.js';

/**
 * lock: cómo está cerrada la trastienda (tarjeta o codigo). clue: qué objeto esconde la clave y dónde.
 * La clave de cada local cambia en cada partida.
 */
export const SECURITY = {
  medallo: { lock: 'tarjeta', clue: ['calendario', 1, 9.1, 2.6, 3] },
  banco: { lock: 'tarjeta', clue: ['colores', 1, -9.1, 3, 1] },
  sneaker: { lock: null, clue: ['serie', 0, -9.1, 6.4, 1] },
  estudio: { lock: null, clue: ['disco', 0, 9.1, 3, 3] },
  fusion: { lock: 'tarjeta', clue: ['reloj', 1, 9.1, 2.4, 3] },
  after: { lock: 'codigo', clue: ['postit', 0, 8.9, 3.4, 3] },
  casino: { lock: 'tarjeta', clue: ['ruleta', 1, 9.1, 2.2, 3] },
  joyeria: { lock: 'codigo', clue: ['reloj', 0, -9.1, 2.6, 1] },
  bodega: { lock: null, clue: ['colores', 0, 18.5, 4, 3] },
  torre: { lock: 'codigo', clue: ['disco', 0, 9.1, 3, 3] },
  mansion: { lock: 'tarjeta', clue: ['calendario', 1, 10.9, 2.6, 3] },
};
const CRATES = { banco: [[1, 6.8, 15], [0, 8.2, 12.4], [2, -7.6, 3], [1, -7.6, 15.4]], bodega: [[0, -4.4, 9.4], [0, 8, 16.6], [0, -16.6, 18.4], [0, 2.4, 18.4]] };
export const COLORS = [['rojo', '#ff3b4e'], ['azul', '#3f8bff'], ['verde', '#3ddc84'], ['amarillo', '#ffd23e']];

const place = (b, type, lv, x, d, rot, o = {}) => ({ id: `${b}-${type}${o.n ?? ''}`, b, type, lv, at: [x, d], rot, ...at(byId[b], x + (rot === 1 ? 0.5 : rot === 3 ? -0.5 : 0), d - (rot === 0 ? 0.5 : 0)), ...o });
export const DEVICES = Object.entries(SECURITY).flatMap(([id, s]) => {
  const b = byId[id], w = b.in - 0.1, part = b.part || 9, top = Math.min(1, b.levels.length - 1), out = [];
  const back = id === 'mansion' ? 9.6 : part + 3;
  out.push(place(id, 'electricidad', 0, -w, id === 'bodega' ? 3.4 : back, 1));
  out.push(place(id, 'taquilla', 0, w, id === 'bodega' ? 24 : back + 0.2, 3));
  out.push(place(id, 'ordenador', top, id === 'bodega' ? 8 : 3.4, b.d - 1, 0));
  if (id !== 'mansion') out.push(place(id, 'musica', 0, id === 'bodega' ? -18 : w - 0.3, id === 'bodega' ? 9.8 : 1.5, id === 'bodega' ? 1 : 3));
  out.push(place(id, 'pista', s.clue[1], s.clue[2], s.clue[3], s.clue[4], { clue: s.clue[0] }));
  (CRATES[id] || []).forEach(([lv, x, d], i) => out.push(place(id, 'color', lv, x, d, 0, { n: i, color: i })));
  if (b.lift) b.levels.forEach((_, lv) => out.push(place(id, 'ascensor', lv, b.lift[0] + Math.sign(b.lift[0]) * 0.75, b.lift[1], b.lift[0] < 0 ? 1 : 3, { n: lv })));
  return out;
});
// el HQ solo tiene ascensor: aquí no hay nada que forzar
byId.hq.levels.forEach((_, lv) => DEVICES.push(place('hq', 'ascensor', lv, byId.hq.lift[0] + 0.75 * Math.sign(byId.hq.lift[0]), byId.hq.lift[1], 1, { n: lv })));
for (const b of BUILDINGS) if (b.far && b.lift) b.levels.forEach((_, lv) => DEVICES.push(place(b.id, 'ascensor', lv, b.lift[0] + 0.75 * Math.sign(b.lift[0]), b.lift[1], b.lift[0] < 0 ? 1 : 3, { n: lv })));
/** Puertas cerradas de las trastiendas. */
export const LOCKS = Object.entries(SECURITY).filter(([, s]) => s.lock).map(([id, s]) => { const b = byId[id]; return { b: id, lock: s.lock, lv: 0, at: [b.door[0], b.part], hw: b.door[1], ...at(b, b.door[0], b.part) }; });

/** Lo que se oye por ahí: dónde está la clave de cada sitio. */
export const WHERE = {
  calendario: 'El jefe puso la fecha marcada en el calendario. Ni se esfuerza.', colores: 'La clave va por colores: mira la pizarra y busca las cajas pintadas.', serie: 'La clave es el número de la caja de tenis expuesta.',
  disco: 'La clave es el año del disco de platino de la pared.', reloj: 'Ese reloj lleva años parado… y nadie pregunta por qué.', postit: 'La apuntó en una nota junto a la barra. De no creer.', ruleta: 'Usan los últimos números de la ruleta del póker.',
};
