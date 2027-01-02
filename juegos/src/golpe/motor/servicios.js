// Los negocios funcionan: dormir en el hotel, comer, curarse, entrenar, comprar coche, pintarlo… Cada oficio da su lista de opciones.
import { SERVICES } from '../datos/servicios.js';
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
  taller(s) {
    const r = carNear(s); if (!r) return [{ label: 'Trae un coche tuyo a la puerta', note: 'Aparca delante y te lo arreglamos, pintamos o le ponemos nitro.', off: true }];
    return [buy(`Reparar ${carName(r.car.model)}`, 150, 'Como salido de fábrica.', () => { r.hp = 100; return 'Chapa y motor, nuevos.'; }, r.hp >= 100), buy('Instalar nitro', 2500, 'Mantén Mayús al volante.', () => { r.nitro = 1; return 'Nitro listo. Agárrate.'; }, !!r.nitro), ...PAINT.map(([n, c]) => buy(`Pintar: ${n}`, 200, '', () => { r.car.color(c); r.car.paintHex = c; return `Recién pintado: ${n.toLowerCase()}.`; }))];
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
