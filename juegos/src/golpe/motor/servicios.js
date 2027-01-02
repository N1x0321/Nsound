// Los negocios funcionan: dormir en el hotel, comer, curarse, entrenar, comprar coche, pintarlo… Cada oficio da su lista de opciones.
import { BUS_STOPS, SERVICES } from '../datos/servicios.js';
import { at, byId } from '../datos/edificios.js';
import { furnitureOf } from '../datos/interiores.js';
import { OUTFITS } from '../datos/conjuntos.js';
import { sfx } from './sonido.js';
import { dist, money } from './util.js';
import { G } from './estado.js';
import { change, save } from './guardado.js';
import { world } from './escena.js';
import { say } from './gente.js';
import { closePanel, openPanel } from './entorno.js';
import { addSolids, sameLv } from './mapa.js';
import { carName, placeRide } from './conducir.js';
import { keep } from './memoria.js';
import { startErrand } from './encargos.js';
import { clearWay, goalNow } from './gps.js';
import { cellX, cellZ } from './reglas.js';
import { GW, onRoad } from '../datos/ciudad.js';
import { publish } from './avisos.js';

const pay = (n) => { if (save.cash < n) { say(`Te faltan ${money(n - save.cash)}.`, 3); sfx('error'); return false; } change({ cash: save.cash - n }); sfx('botin'); return true; };
const heal = (n, armor = 0) => { const p = G.p; p.hp = Math.min(100, p.hp + n); p.armor = Math.min(p.maxArmor, p.armor + armor); };
const buy = (label, price, note, run, off) => ({ label, price, note, off, run: () => { if (!pay(price)) return; const text = run(); if (text) say(text, 4); } });
const PAINT = [['Negro', 0x0b0c0f], ['Plata', 0xb9c0cc], ['Rojo', 0xa8060f], ['Azul', 0x1b4fae], ['Verde', 0x0f5a3a], ['Oro', 0xc98a10], ['Morado', 0x4a1a86], ['Blanco', 0xe8eaf0]];
const SHOWROOM = [['m2', 18000, 0xb9c0cc], ['rolls', 30000, 0x101a33], ['puro', 36000, 0xa30a12], ['ferrari', 42000, 0xc98a10]];
const TRADE = {
  hotel: (s) => [
    G.rooms[s.b] ? { label: 'Ya tienes habitación', note: 'Sube en el ascensor: todas las camas de la planta son tuyas esta noche.', off: true } : buy('Alquilar habitación', s.b === 'hotel' ? 400 : 180, 'Sube en ascensor y duerme: recuperas todo y se guarda la partida.', () => { G.rooms[s.b] = true; return 'Aquí tiene su llave. Las habitaciones están arriba, en ascensor.'; }),
    buy('Servicio de desayuno', 60, 'Recupera 50 de vida.', () => { heal(50); return 'Café, fruta y arepa con queso. Como nuevo.'; }),
  ],
  super: () => [buy('Bocadillo y zumo', 15, 'Recupera 25 de vida.', () => { heal(25); return 'Listo para seguir.'; }), buy('Bebida energética', 40, 'Corres más rápido durante dos minutos.', () => { G.p.boost = 120; return '¡Con las pilas puestas!'; }), buy('Botiquín', 120, 'Recupera 70 de vida.', () => { heal(70); return 'Vendas puestas.'; }), { label: 'Repartir un pedido', note: 'Lleva la compra a tiempo y cobra.', run: () => startErrand('super') }],
  clinica: () => [buy('Consulta y cura completa', 200, 'Toda la vida y el blindaje.', () => { heal(100, 999); return 'El alta está firmada. Cuídese.'; }, G.p.hp >= 100 && G.p.armor >= G.p.maxArmor), { label: 'Llevar medicinas', note: 'Un envío urgente bien pagado.', run: () => startErrand('clinica') }],
  gimnasio: () => { const n = save.fit || 0; return [buy(`Entrenar resistencia (nivel ${n}/4)`, 150 + n * 250, 'Corres más rápido para siempre.', () => { change({ fit: n + 1 }); return `Nivel ${n + 1}: notas las piernas más ligeras.`; }, n >= 4)]; },
  barberia: () => [buy('Cambio de imagen', 90, 'Durante cinco minutos los guardias tardan el doble en reconocerte.', () => { G.p.fresh = 300; return 'Corte fresco. Ni tu madre te reconoce.'; })],
  recreativos: () => [buy('Jugar a «Huida de Neón»', 10, 'Esquiva el tráfico. Cuanto más aguantes, mayor es el premio.', () => { setTimeout(() => openPanel({ type: 'arcade' }), 0); })],
  restaurante: () => [buy('Bandeja de la casa', 70, 'Toda la vida.', () => { heal(100); return 'Con chicharrón, aguacate y vista al mar.'; }), { label: 'Repartir a domicilio', note: 'Cuanto más lejos y más rápido, mejor propina.', run: () => startErrand('restaurante') }],
  comisaria: () => [buy('Pagar una fianza', 500, 'Borra la penalización de este golpe.', () => { G.penalty = 0; return 'Expediente archivado. Circule.'; }, !G.penalty), { label: 'Mirar el tablón', note: 'Corazonadas de la policía sobre el próximo golpe.', run: () => say(G.phase === 'sigilo' ? 'Sin avisos sobre ti. De momento.' : 'Tu retrato robot no se parece nada.', 4) }],
  boutique: () => [...Object.entries(OUTFITS).filter(([k]) => k !== save.outfit).slice(0, 9).map(([k, o]) => ({ label: `Conjunto ${o}`, note: 'Te lo pones aquí mismo.', run: async () => { const { wear } = await import('./index.js'); await wear(k); G.p.fresh = Math.max(G.p.fresh || 0, 120); say('Te queda de lujo.', 3); } })), { label: 'Entregar un encargo', note: 'Una prenda que corre prisa.', run: () => startErrand('boutique') }],
  museo: () => [buy('Entrada', 25, 'El arte de la ciudad, sin prisas.', () => 'Disfrute de la visita. La colección sigue en la planta de arriba.')],
  concesionario: () => SHOWROOM.map(([m, price, color]) => buy(carName(m), price, 'Te espera en la puerta con el depósito lleno.', () => { deliver(m, color, byId.concesionario); return `${carName(m)} en la puerta. Tuyo.`; })),
  bus: (s) => BUS_STOPS.filter((q) => q !== s.stop).map((q) => ({ ...q, far: dist(q, s.stop) })).sort((a, b) => a.far - b.far).map((q) => ({ label: q.name, price: 10, note: `${(q.far / 1000).toFixed(1)} km de trayecto`, run: () => { if (G.errand?.kind === 'carrera') { say('En una carrera no vale ir en autobús.', 3); return; } if (pay(10)) drop(q, 'autobús'); } })),
  taller(s) {
    const r = carNear(s); if (!r) return [{ label: 'Trae un coche tuyo a la puerta', note: 'Aparca delante y te lo arreglamos, pintamos o le ponemos nitro.', off: true }];
    return [buy(`Reparar ${carName(r.car.model)}`, 150, 'Como salido de fábrica.', () => { r.hp = 100; return 'Chapa y motor, nuevos.'; }, r.hp >= 100), buy('Instalar nitro', 2500, 'Mantén Mayús al volante.', () => { r.nitro = 1; return 'Nitro listo. Agárrate.'; }, !!r.nitro), ...(r.car.paintable ? PAINT : []).map(([n, c]) => buy(`Pintar: ${n}`, 200, '', () => { r.car.color(c); r.car.paintHex = c; return `Recién pintado: ${n.toLowerCase()}.`; }))];
  },
};
const carNear = (s) => G.rides.filter((r) => r.mine && dist(r, s.door) < 16).sort((a, b) => dist(a, s.door) - dist(b, s.door))[0];
function deliver(model, color, b) { const d = at(b, -6, -5.6), o = world.carAt(model, color, d.x, d.z, Math.PI / 2); G.objects.push(o); const r = { car: o.userData.car, mine: true, v: [0, 0], hp: 100, steer: 0, solids: [] }; r.car.paintHex = color; G.rides.push(r); placeRide(r, d.x, d.z, Math.PI / 2); addSolids(r.solids); }
export function openService(s) { const list = TRADE[s.type](s); openPanel({ type: 'servicio', name: s.name, icon: s.icon, options: list.map(({ label, price, note, off }) => ({ label, price, note, off })) }); G.trade = { s, list }; }
/** React avisa de qué opción se ha elegido. */
export function choose(i) { const t = G.trade; if (!t || t.list[i].off) return; closePanel(); t.list[i].run(); }
export const serviceNear = () => { const p = G.p; return p.car ? null : SERVICES.find((s) => s.b === p.b && sameLv(s, p) && dist(s, p) < 1.9); };
/** ¿Hay una cama libre para ti al lado? En el HQ siempre; en el hotel, si pagaste. */
export function bedNear() {
  const p = G.p, b = byId[p.b]; if (!b || !(b.id === 'hq' || G.rooms[b.id])) return null;
  const q = furnitureOf(b, p.lv).find((o) => o.kind === 'cama' && p.x > o.x - 1.1 && p.x < o.x + o.w + 1.1 && p.z > o.z - 1.1 && p.z < o.z + o.d + 1.1); return q ? { text: 'Dormir y guardar la partida', time: 1.2, run: sleep } : null;
}
function sleep() { if (G.phase !== 'sigilo') { say('Con la policía encima no hay quien duerma.', 3); return; } heal(100, 999); G.fade = 1; G.time += 1; sfx('recargar'); if (keep(false)) say('Has dormido de un tirón. Partida guardada.', 4); publish({}); }

/** Taxis: los parados y los que frenan a tu lado te llevan al destino del mapa. */
export function taxiNear() {
  const p = G.p, near = (o) => dist(o, p) < 3.4, cab = G.rides.some((r) => r.car.model === 'taxi' && !r.mine && near(r)) || G.traffic.some((t) => t.car.model === 'taxi' && !t.lost && t.v < 1.6 && near(t.o.position)); if (!cab) return null;
  const to = goalNow(); if (!to) return { text: 'Taxi: marca antes un destino en el mapa', blocked: true };
  const far = dist(to, p); if (far < 60) return null; const price = Math.round((20 + far * 0.18) / 5) * 5;
  return { text: `Taxi a ${to.name} · ${money(price)}`, time: 0.6, run: () => { if (G.phase !== 'sigilo') { say('El taxista ve las sirenas y se niega.', 3); return; } if (G.errand?.kind === 'carrera') { say('En una carrera no vale ir en taxi.', 3); return; } if (!pay(price)) return; drop(to); } };
}
/** En la parada eliges a qué barrio vas. */
export function busNear() {
  const p = G.p, stop = BUS_STOPS.find((q) => Math.abs(q.x - p.x) < 2.6 && Math.abs(q.z - p.z) < 2.2); if (!stop) return null;
  return { text: `🚌 Parada ${stop.name}: coger el autobús`, time: 0.3, run: () => { if (G.phase !== 'sigilo') { say('Con la policía encima, el autobús no para.', 3); return; } openService({ type: 'bus', name: `Parada ${stop.name}`, icon: '🚌', stop }); } };
}
/** Te deja en la acera más cercana al destino. */
function drop(to, how = 'taxi') {
  const p = G.p, g = G.grids[0]; let best = null; for (let r = 0; r < 14 && !best; r += 0.5) for (let a = 0; a < 16 && !best; a++) { const x = to.x + Math.cos(a * 0.3927) * r, z = to.z + Math.sin(a * 0.3927) * r; if (!g[cellZ(z) * GW + cellX(x)] && !onRoad(x, z, 0.3)) best = { x, z }; }
  if (!best) best = to; p.x = best.x; p.z = best.z; G.fade = 1; G.fieldT = 0; if (G.errand) G.errand.t -= Math.round(dist(to, p) / 14); if (G.way) clearWay(); sfx('puerta'); say(`Has llegado en ${how}: ${to.name}.`, 4);
}
