// Lo que se puede hacer en la ciudad: mostradores de cada negocio, repartos, carreras y discos escondidos.
import { CROSSES } from './ciudad.js';
import { at, byId } from './edificios.js';
import { STOPS_OLD } from './calle.js';
import { STOPS } from './distritos.js';

/** Mostradores: local, dónde se atiende [x, fondo] y oficio. */
export const SERVICES = [
  ['hotel', [-1.8, 7.1], 'hotel', '🛎️'], ['hostal', [-1.8, 6.3], 'hotel', '🛎️'], ['super', [-5.8, 3.2], 'super', '🛒'], ['clinica', [3.8, 3.1], 'clinica', '🏥'], ['gimnasio', [4.2, 2.9], 'gimnasio', '🏋️'], ['barberia', [-6.5, 2.6], 'barberia', '💈'], ['recreativos', [-6.5, 2.6], 'recreativos', '🕹️'],
  ['restaurante', [-2.8, 7.2], 'restaurante', '🍽️'], ['comisaria', [3.8, 3.3], 'comisaria', '👮'], ['boutique', [6.3, 2.8], 'boutique', '👕'], ['museo', [-6.2, 4], 'museo', '🏛️'], ['concesionario', [0, 4], 'concesionario', '🚗'], ['taller', [0, 3.7], 'taller', '🔧'],
].map(([b, spot, type, icon]) => ({ b, type, icon, name: byId[b].name, at: spot, lv: 0, ...at(byId[b], ...spot), door: at(byId[b], 0, -2.6) }));
/** Paradas del autobús: dónde se espera y de qué lado de la calle están. */
export const BUS_STOPS = [...STOPS_OLD.map(([x, z, name]) => ({ name, x, z: z + (name === 'Casino' ? -1.5 : 1.5), south: name === 'Casino' })), ...STOPS];
/** Recados: de dónde sale el pedido. El destino se sortea. */
export const PICKUPS = SERVICES.filter((s) => ['restaurante', 'super', 'boutique', 'clinica'].includes(s.b));
export const DROPS = ['villa1', 'villa7', 'villa12', 'villa18', 'villa24', 'hotel', 'hostal', 'gimnasio', 'museo', 'taller', 'barberia', 'recreativos', 'comisaria', 'estudio', 'casino', 'torre', 'joyeria'].filter((id) => byId[id]).map((id) => { const b = byId[id]; return { b: id, name: b.name, ...at(b, b.villa ? 9 : 0, b.villa ? -12.6 : -2.4) }; });
const node = (v, h) => { const q = CROSSES.find((c) => c.v === v && c.h === h); return { x: q.v + 5, z: q.h + 5 }; };
/** Carreras contrarreloj por cruces de la red: [v, h]. */
export const RACES = [
  { id: 'centro', name: 'Vuelta al Centro', prize: 3000, time: 62, start: [[-18, 154]], points: [[-18, 154], [-18, -16], [202, -16], [202, 154], [56, 154], [56, 40], [128, 40], [128, 154]] },
  { id: 'rio', name: 'Los cuatro puentes', prize: 6000, time: 105, points: [[56, 40], [-140, 40], [-222, 40], [-222, -150], [-50, -150], [-50, -246], [-140, -246], [-140, -150], [40, -150], [40, -16], [56, -16]] },
  { id: 'costa', name: 'Costa exprés', prize: 5000, time: 88, points: [[56, 154], [56, 340], [410, 340], [410, 424], [-36, 424], [-36, 340], [140, 340], [140, 154]] },
  { id: 'palmas', name: 'Subida a Las Palmas', prize: 8000, time: 112, points: [[202, 154], [520, 154], [520, 354], [612, 354], [612, 54], [520, 54], [520, -156], [612, -156], [612, -56], [520, -56], [520, -16], [352, -16]] },
].map((r) => ({ ...r, points: r.points.map(([v, h]) => node(v, h)) }));
/** Discos de oro de Nsound, uno por rincón. */
export const DISCS = [[28, 128], [-7, -40], [96, -36], [-92 + 24, 20], [-280, 80], [-181, -5], [-352, -110], [-185, -290], [-380, -196], [-255, 372], [-340, 372], [15, 250], [71, 222], [188, 262], [98, 508], [-33, 500], [300, 468], [510, 430], [572, 128], [664, -108], [660, 210], [484, -60], [237, 40], [312, 110], [398, 20], [98, -322], [-25, -350], [470, -395], [-170, 250], [366, -240]].map(([x, z], i) => ({ id: i, x, z }));
