// Usar el entorno: claves, tarjetas, ascensor, ordenador, luz, música, uniforme y cerraduras.
import { byId, rectOf } from '../datos/edificios.js';
import { DEVICES, LOCKS, SECURITY, WHERE } from '../datos/seguridad.js';
import { inside } from './reglas.js';
import { sfx } from './sonido.js';
import { dist } from './util.js';
import { G, keys, mouse } from './estado.js';
import { world } from './escena.js';
import { alarm, alive, noise, say } from './gente.js';
import { floorY, regrid, relist, sameLv } from './mapa.js';
import { publish } from './avisos.js';
import { items, has } from './guardado.js';

const two = (n) => String(n).padStart(2, '0');
const digits = () => Array.from({ length: 4 }, () => (Math.random() * 10) | 0).join('');
/** Clave nueva para cada local, con la forma de la pista que la esconde. */
const MAKE = { reloj: () => two(1 + ((Math.random() * 12) | 0)) + two(((Math.random() * 12) | 0) * 5), calendario: () => two(1 + ((Math.random() * 28) | 0)) + two(1 + ((Math.random() * 12) | 0)), disco: () => String(1972 + ((Math.random() * 48) | 0)) };
export function makeCodes() {
  const out = {};
  for (const [id, s] of Object.entries(SECURITY)) out[id] = { code: (MAKE[s.clue[0]] || digits)(), order: [0, 1, 2, 3].sort(() => Math.random() - 0.5) };
  return out;
}
const HELP = {
  reloj: 'No anda. Se quedó clavado en una hora exacta: hora y minutos, cuatro cifras.', calendario: 'Alguien rodeó un día. Día y mes, cuatro cifras.', disco: 'El año del disco. ¿Quién cambia una clave que le recuerda su mejor momento?',
  serie: 'Un número de par de cuatro cifras.', postit: 'No se puede ser más claro.', ruleta: 'Cuatro números, en orden.', colores: 'Las cajas pintadas del edificio tienen un número. Este es el orden de los colores.',
};

// ---------- paneles: pantallas de React sobre el juego ----------
export function openPanel(panel) { G.panel = panel; for (const k in keys) keys[k] = false; mouse.down = false; G.hold = 0; document.exitPointerLock?.(); publish({ panel: { ...panel } }); }
export function closePanel() { if (!G?.panel) return; G.panel = null; publish({ panel: null }); }
export const noteOf = (d) => ({ id: d.id, b: d.b, name: byId[d.b].name, clue: d.clue, code: G.codes[d.b].code, order: G.codes[d.b].order, help: HELP[d.clue] });
/** Cuaderno con las pistas vistas. */
export function notebook() { if (G.notes.length) openPanel({ type: 'nota', notes: G.notes, i: G.notes.length - 1 }); else say('El cuaderno está vacío. Busca pistas en los locales.', 2); }

// ---------- ascensor ----------
function ride(b, lv) {
  closePanel();
  const p = G.p, out = DEVICES.find((d) => d.type === 'ascensor' && d.b === b && d.lv === lv);
  p.lv = lv; p.b = b; p.y = floorY(b, lv); p.x = out.x; p.z = out.z; G.fade = 1; G.fieldT = 0; G.indoor = true; sfx('recargar');
  say(`${byId[b].name} · ${byId[b].levels[lv]}`, 3);
}

// ---------- cerraduras ----------
export const isLocked = (b) => LOCKS.some((l) => l.b === b) && !G.open[b];
export function openLock(b) { G.open[b] = true; G.solids = G.solids.filter((s) => s.door !== b); world.devices.locks[b].userData.gone = true; relist(); regrid([0]); sfx('botin'); }
/** Teclado de una puerta, una caja o la cámara. done: lo que pasa al abrir. */
export function keypad(b, title, done, force, extra = {}) { openPanel({ type: 'teclado', b, title, tries: 3, card: G.cards.has(b), force, ...extra }); G.panel.done = done; }
export function tryCode(text) {
  const q = G.panel;
  if (text === G.codes[q.b].code) { G.solved.add(q.b); closePanel(); q.done(); return; }
  sfx('golpe'); q.tries--;
  if (q.tries <= 0) { closePanel(); alarm('Tres claves mal marcadas'); } else publish({ panel: { ...q, done: undefined, wrong: (q.wrong || 0) + 1 } });
}
export function useCard() { const q = G.panel; closePanel(); q.done(); }
/** Forzar: abre sin clave, pero hace ruido y hay que quedarse al lado. */
export function forceIt() { const q = G.panel; closePanel(); G.force = { x: G.p.x, z: G.p.z, lv: G.p.lv, b: q.b, t: q.force * (has('ganzuas') ? 0.6 : 1), total: q.force * (has('ganzuas') ? 0.6 : 1), done: q.done, beat: 0 }; say('Forzando… hace ruido. No te alejes.', 3); }
export function updateForce(dt) {
  const f = G.force;
  if (!f) return;
  if (!sameLv(f, G.p) || dist(f, G.p) > 2.2) { G.force = null; say('Dejaste la cerradura a medias.', 2); return; }
  G.acted = G.time; f.t -= dt; f.beat -= dt;
  if (f.beat <= 0) { f.beat = 1.4; sfx('golpe'); noise({ ...f }, 13); }
  if (f.t <= 0) { G.force = null; f.done(); }
}

// ---------- ordenador ----------
export const COMPUTER = {
  camaras: ['Apagar las cámaras del edificio', 4, (b) => { G.hacked[b] = true; say('Cámaras apagadas.', 3); }],
  guardias: ['Ver a los guardias en el mapa', 2, (b) => { G.radar.add(b); say('Guardias marcados en el mapa.', 3); }],
  correo: ['Leer el correo', 2, (b) => { const c = SECURITY[b].clue, lv = byId[b].levels[c[1]]; G.hints.add(b); say(`«${WHERE[c[0]]}» (${lv})`, 7); }],
  tarjeta: ['Imprimir una tarjeta de acceso', 6, (b) => { G.cards.add(b); say('Tarjeta de acceso impresa.', 3); }],
  aviso: ['Enviar una falsa alarma a otra planta', 3, (b) => { for (const n of G.npcs) if (n.kind === 'guard' && n.b === b && alive(n) && n.state === 'idle') { n.state = 'look'; n.goal = { x: n.route[0][0], z: n.route[0][1] }; n.t = 18; } say('Los guardias vuelven a su puesto inicial.', 3); }],
};
export function compute(id) { const b = G.panel.b; G.task = { id, b, t: COMPUTER[id][1], total: COMPUTER[id][1] }; }
export function updateTask(dt) {
  const t = G.task;
  if (!t) return;
  if (!G.panel || G.panel.type !== 'ordenador') { G.task = null; return; }
  t.t -= dt; document.documentElement.style.setProperty('--task', 1 - t.t / t.total);
  if (t.t <= 0) { G.task = null; G.used.add(t.b + t.id); COMPUTER[t.id][2](t.b); sfx('botin'); publish({ panel: { ...G.panel, used: [...G.used] } }); }
}

/** Qué se puede hacer con un aparato cercano. */
export function deviceAction(d) {
  const b = byId[d.b], p = G.p;
  if (d.type === 'ascensor') return { text: `Ascensor · ${b.levels[d.lv]}`, time: 0.25, run: () => openPanel({ type: 'ascensor', b: d.b, name: b.name, floors: b.levels, now: d.lv }) };
  if (d.type === 'pista') return { text: { reloj: 'Mirar el reloj', calendario: 'Mirar el calendario', disco: 'Mirar el disco', serie: 'Leer la etiqueta', postit: 'Leer la nota', ruleta: 'Mirar el marcador', colores: 'Mirar la pizarra' }[d.clue], time: 0.3, run: () => { const n = noteOf(d); if (!G.notes.some((q) => q.id === n.id)) G.notes.push(n); G.hints.add(d.b); openPanel({ type: 'nota', notes: [n], i: 0 }); } };
  if (d.type === 'ordenador') return { text: 'Usar el ordenador', time: 0.6, run: () => openPanel({ type: 'ordenador', b: d.b, name: b.name, used: [...G.used] }) };
  if (d.type === 'electricidad') return G.cut[d.b] > 0 ? null : { text: 'Cortar la luz (45 s)', time: 1.6, run: () => { G.cut[d.b] = 45; G.acted = G.time; say('A oscuras: cámaras apagadas y guardias medio ciegos.', 4); sfx('recargar'); setTimeout(() => G && noise(d, 16, true), 1500); } };
  if (d.type === 'musica') return G.music[d.b] > 0 ? null : { text: 'Subir la música (tapa el ruido)', time: 0.7, run: () => { G.music[d.b] = 75; say('Con la música así nadie oye nada.', 3); } };
  if (d.type === 'taquilla') return p.uniform ? null : { text: 'Ponerte un uniforme de seguridad', time: 2.2, run: () => { if (p.mask && G.phase !== 'sigilo') { say('Ya saben quién eres. No cuela.', 2); return; } p.uniform = true; p.mask = false; say('De uniforme: no corras, no te acerques mucho y no robes delante de nadie.', 6); } };
  return null;
}
/** La luz y la música vuelven solas. */
export function updateDevices(dt) {
  for (const set of [G.cut, G.music]) for (const b in set) if (set[b] > 0 && (set[b] -= dt) <= 0 && set === G.cut) say(`Volvió la luz en ${byId[b].name}.`, 2);
  for (const b in world.devices.lights) world.devices.lights[b].material.color.set(G.cut[b] > 0 ? 0xff2b3a : 0x3ddc84);
}
/** ¿Esta luz está en un edificio a oscuras? */
export const lightsOut = (l) => Object.keys(G.cut).some((b) => G.cut[b] > 0 && inside(rectOf(byId[b], -byId[b].hw, byId[b].hw, 0, byId[b].d), l.x, l.z));
export const hasAll = (list) => list.every((i) => items().includes(i));
export const panelMove = (kind, v) => { if (kind === 'ascensor') ride(G.panel.b, v); };
