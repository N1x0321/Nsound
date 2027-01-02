// Lo que se hace con E (y con T): robar, guardar, dormir guardias, taladrar, acariciar… y la máscara.
import * as THREE from 'three';
import { WEAPONS } from '../datos/armas.js';
import { byId } from '../datos/edificios.js';
import { DEVICES, LOCKS, SECURITY } from '../datos/seguridad.js';
import { sfx } from './sonido.js';
import { dist, money, rnd, touch } from './util.js';
import { G } from './estado.js';
import { has } from './guardado.js';
import { scene, world } from './escena.js';
import { alive, noise, say } from './gente.js';
import { regrid, relist, sameLv, see } from './mapa.js';
import { deviceAction, hasAll, isLocked, keypad, openLock } from './entorno.js';
import { jobDone } from './contrato.js';
import { raceNear } from './encargos.js';
import { bedNear, busNear, openService, serviceNear, taxiNear } from './servicios.js';
import { end } from './partida.js';
import { carName, enter, headlights, hijack, horn, leave, rideNear, stash, trafficNear, patrolNear, takePatrol } from './conducir.js';
import { hoistNear } from './montacoches.js';

export const packMax = () => (has('mochila') ? 5 : 3);
const close = (o, r) => sameLv(o, G.p) && dist(G.p, o) < r;
const hidden = () => G.p.mask || G.p.uniform;
const needMask = { text: touch ? 'Ponte la máscara (🎭) o un uniforme' : 'Ponte la máscara (G) o un uniforme', blocked: true };
/** ¿Está de espaldas y tranquilo? */
const behind = (n) => { const d = dist(G.p, n) || 1; return ((G.p.x - n.x) * n.dx + (G.p.z - n.z) * n.dz) / d < 0.1; };

function guardActions() {
  const n = G.npcs.find((g) => g.kind === 'guard' && close(g, 1.5) && see(G.p, g));
  if (!n) return null;
  if (!alive(n)) return n.searched ? null : { text: 'Registrar al guardia', time: 0.9, run: () => { n.searched = true; search(n); } };
  if (n.state === 'combat' || !behind(n)) return null;
  return {
    text: 'Dormir al guardia', time: 1, run: () => { n.state = 'dead'; n.asleep = true; G.acted = G.time; sfx('golpe'); say('Dormido. Regístralo antes de que lo encuentren.', 3); },
    alt: n.robbed ? null : { text: 'Robarle la tarjeta', time: 0.7, run: () => { n.robbed = true; takeCard(n.b); } },
  };
}
function takeCard(b) { if (!b) { say('No lleva nada útil.', 2); return; } G.cards.add(b); sfx('botin'); say(`Tarjeta de ${byId[b].name}.`, 3); }
function search(n) {
  takeCard(n.b);
  const a = G.p.ammo[0]; a.res = Math.min(WEAPONS.pistola.reserve, a.res + 12);
  if (n.b && SECURITY[n.b] && !G.hints.has(n.b) && Math.random() < 0.5) { const c = SECURITY[n.b].clue; say(`En su móvil: «la clave, donde siempre: ${byId[n.b].levels[c[1]].toLowerCase()}»`, 6); }
}
function openLoot(o) {
  if (o.need === 'caja') { keypad(o.b, o.loot, () => take(o), 14, { card: false }); return; }
  take(o);
}
export function interaction() {
  const p = G.p, carrying = p.duffel || p.pack.length;
  if (G.force) return null;
  if (G.drill?.jammed && close(G.drill, 2.6)) return { text: 'Desatascar el taladro', time: 1.5, run: () => { G.drill.jammed = false; say('Taladro en marcha.', 2); } };
  const hoist = hoistNear(); if (hoist) return p.car && !hoist.blocked ? { ...hoist, alt: { text: 'Bajar del coche', time: 0.25, run: leave } } : hoist;
  if (p.car) { const race = raceNear(); if (race && p.car.kmh < 20) return { ...race, alt: { text: 'Bajar del coche', time: 0.25, run: leave } }; }
  if (p.car) return p.car.kmh < 14 ? { text: 'Bajar del coche', quiet: true, time: 0.25, run: leave } : null;
  const ride = !p.lv && rideNear();
  if (ride?.mine) {
    const low = p.hp < 100 || p.ammo.some((a, i) => a.res < WEAPONS[p.guns[i]].reserve / 2);
    return { text: carrying ? 'Subir y guardar el botín' : `Subir al ${carName(ride.car.model)}`, time: 0.35, run: () => enter(ride), alt: carrying ? { text: 'Guardar en el maletero', time: 0.5, run: () => stash([...p.pack, p.duffel].filter(Boolean)) } : low ? { text: 'Munición y botiquín', time: 1.2, run: resupply } : G.secured && jobDone() ? { text: `Huir ya con ${money(G.secured)}`, time: 2.2, run: () => end(true) } : null };
  }
  const cop = !p.lv && patrolNear();
  if (cop) return { text: 'Llevarte la patrulla', time: 1.2, run: () => takePatrol(cop) };
  const cab = !p.lv && !p.mask && taxiNear(); if (cab) return cab;
  const bus = !p.lv && !p.mask && busNear(); if (bus) return bus;
  const t = !p.lv && trafficNear();
  if (t) return p.mask ? { text: `¡Fuera del coche! · ${carName(t.car.model)}`, time: 0.8, run: () => hijack(t) } : { text: 'Ponte la máscara para llevarte este coche', blocked: true };
  const race = raceNear(); if (race) return race;
  const shop = serviceNear(); if (shop) return { text: `${shop.icon} ${shop.name}: atender`, time: 0.25, run: () => openService(shop) };
  const bed = bedNear(); if (bed) return bed;
  const guard = guardActions();
  if (guard) return guard;
  for (const o of G.loot) {
    if (o.done || !close(o, o.need === 'taladro' ? 2.5 : 1.7) || (o.locked && G.vaultDoor)) continue;
    if (!hidden()) return needMask;
    if (o.need === 'taladro') return G.drill ? null : vaultAction(o);
    if (p.duffel) return { text: 'Llevas el bolso grande: a tu coche', blocked: true };
    if (!o.big && p.pack.length >= packMax()) return { text: 'Mochila llena: a tu coche', blocked: true };
    const [verb, time] = { vitrina: ['Romper la vitrina', 1], caja: ['Abrir la caja', 0.5], coger: [o.big ? 'Meter en el bolso' : 'Guardar en la mochila', o.big ? 2.2 : 1] }[o.need];
    return { text: `${verb} · ${o.loot}${o.need === 'caja' ? '' : ' ' + money(o.value)}`, time, run: () => openLoot(o) };
  }
  for (const l of LOCKS) if (isLocked(l.b) && close(l, 1.9)) return hidden() ? { text: l.lock === 'codigo' ? 'Puerta con clave' : 'Puerta con tarjeta', time: 0.3, run: () => keypad(l.b, l.lock === 'codigo' ? 'Puerta con clave' : 'Lector de tarjetas', () => { openLock(l.b); say('Puerta abierta.', 2); }, 9, { only: l.lock === 'tarjeta' ? 'tarjeta' : null }) } : needMask;
  for (const d of DEVICES) if (d.type !== 'color' && close(d, 1.6)) { const a = deviceAction(d); if (a) return a; }
  if (!p.mask && G.dogs.some((o) => close(o, 1.9))) return { text: 'Acariciar a los perros', time: 1.6, pet: true, run: () => { sfx('ladrido'); for (const o of G.dogs) { o.plan = 'saluda'; o.t = 6; } } };
  if (ride) return {
    text: `Hacer el puente · ${carName(ride.car.model)}`, time: 2, run: () => enter(ride),
    alt: G.honk.has(ride) ? null : { text: 'Hacer saltar su alarma', time: 0.6, run: () => { G.honk.add(ride); ride.blink = 9; sfx('sirena'); say('Eso traerá a los guardias hasta aquí.', 3); noise({ x: ride.x, z: ride.z, lv: 0, b: '' }, 34, true); } },
  };
  return null;
}
/** La cámara del banco: con los tres objetos y la clave se abre en silencio; si no, taladro. */
function vaultAction(o) {
  if (hasAll(['inhibidor', 'planos', 'maestra'])) return { text: 'Cámara acorazada', time: 0.4, run: () => keypad('banco', 'Cámara acorazada', openVault, 0, { card: false, drill: true }) };
  return { text: 'Colocar el taladro', time: 2, run: () => startDrill(o) };
}
function take(o) {
  const p = G.p;
  o.done = true; G.acted = G.time; if (world.loot[o.id]) world.loot[o.id].userData.gone = true;
  if (o.big) p.duffel = o; else p.pack.push(o);
  sfx(o.need === 'vitrina' ? 'cristal' : 'botin');
  if (o.need === 'vitrina') noise(p, 12);
  say(o.big ? `${o.loot} en el bolso. Pesa: llévalo a un coche.` : `${o.loot} en la mochila (${p.pack.length}/${packMax()}).`, 3);
}
function resupply() {
  G.p.ammo.forEach((a, i) => { a.res = WEAPONS[G.p.guns[i]].reserve; });
  G.p.hp = 100; sfx('recargar'); say('Munición y salud al máximo.', 2);
}
export function startDrill(o = G.loot.find((l) => l.need === 'taladro')) {
  const time = has('taladro') ? 35 : 60, obj = new THREE.Group();
  const part = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5 })); m.position.set(x, y, z); obj.add(m); return m; };
  part(new THREE.BoxGeometry(0.5, 0.5, 0.8), 0xff8a2a, 0, 0, 0.2); part(new THREE.BoxGeometry(0.1, 1.5, 0.1), 0x22232c, -0.25, -0.75, 0.3); part(new THREE.BoxGeometry(0.1, 1.5, 0.1), 0x22232c, 0.25, -0.75, 0.3);
  const bit = part(new THREE.ConeGeometry(0.12, 0.6, 8).rotateX(-Math.PI / 2), 0xd9dde8, 0, 0, -0.45);
  obj.position.set(o.x, 1.6, o.z + 1); scene.add(obj); const spark = world.halo(o.x, 1.6, o.z + 0.35, 0xffb050, 1.6); G.objects.push(obj, spark);
  G.drill = { o, x: o.x, z: o.z + 0.9, lv: 0, b: 'banco', t: time, total: time, jammed: false, jams: [time * rnd(0.6, 0.75), time * rnd(0.2, 0.4)], obj, bit, spark };
  say('Taladro puesto. Vigílalo: se atasca y hace ruido.', 4);
}
function openVault() {
  const d = G.drill;
  if (d) { d.obj.visible = d.spark.visible = false; G.drill = null; }
  G.loot.find((l) => l.need === 'taladro').done = true;
  G.solids.splice(G.solids.indexOf(G.vaultDoor), 1); G.vaultDoor = null; relist(); regrid([0]);
  world.vault.rotation.y = -1.9; world.vault.position.x = byId.banco.cx - 2.2;
  say('¡Cámara abierta!', 4); sfx('botin');
}
export function updateDrill(dt) {
  const d = G.drill;
  if (!d) return;
  d.spark.material.opacity = d.jammed ? 0 : rnd(0.3, 1);
  if (d.jammed) return;
  d.t -= dt; d.bit.rotation.z += dt * 25;
  d.noise = (d.noise || 0) - dt;
  if (d.noise <= 0) { d.noise = 1.5; noise(d, 14); }
  if (d.t < d.jams[0]) { d.jams.shift(); d.jammed = true; say('¡El taladro se atascó!', 4); sfx('recargar'); }
  if (d.t <= 0) openVault();
}
export function shout() {
  if (G.p.car) { horn(); return; }
  if (G.shout > 0) return;
  G.shout = 3; sfx('grito');
  if (!G.p.mask) { say('Sin máscara nadie te hace caso.', 2); return; }
  let n = 0;
  for (const c of G.npcs) if (c.civ && alive(c) && close(c, 9) && see(c, G.p)) { c.state = 'down'; c.t = 45; n++; }
  say(n ? `¡Todos al suelo! (${n})` : '¡Todos al suelo!', 2);
}
export function toggleMask() { if (G.p.mask) return; G.p.mask = true; G.p.uniform = false; sfx('recargar'); say('Máscara puesta. Empieza el golpe.', 3); }
export function crouch() { if (G.p.car) headlights(); else G.p.low = !G.p.low; }
