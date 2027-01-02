// Lo que se hace con E: robar, guardar, taladrar, acariciar… y la máscara.
import * as THREE from 'three';
import { VANS } from '../datos/muebles.js';
import { WEAPONS } from '../datos/armas.js';
import { sfx } from './sonido.js';
import { dist, money, rnd, touch } from './util.js';
import { G } from './estado.js';
import { has } from './guardado.js';
import { say, alive, noise } from './gente.js';
import { byId } from '../datos/edificios.js';
import { end } from './partida.js';
import { grid } from './reglas.js';
import { relist, see } from './mapa.js';
import { scene, world } from './escena.js';

export const packMax = () => (has('mochila') ? 5 : 3);
export function interaction() {
  const p = G.p, carrying = p.duffel || p.pack.length;
  if (G.drill?.jammed && dist(p, G.drill) < 2.6) return { text: 'Desatascar el taladro', time: 1.5, run: () => { G.drill.jammed = false; say('Taladro en marcha.', 2); } };
  if (VANS.some((v) => dist(p, v) < 2.6)) {
    if (carrying) return { text: 'Guardar el botín en el coche', time: 0.6, run: deposit };
    if (p.hp < 100 || p.ammo.some((a, i) => a.res < WEAPONS[p.guns[i]].reserve / 2)) return { text: 'Munición y botiquín', time: 1.5, run: resupply };
    return G.secured > 0 ? { text: `Escapar con ${money(G.secured)}`, time: 2.5, run: () => end(true) } : null;
  }
  if (!p.mask && G.dogs.some((o) => dist(p, o) < 1.9)) return { text: 'Acariciar a los perros', time: 1.6, pet: true, run: () => { sfx('ladrido'); for (const o of G.dogs) { o.plan = 'saluda'; o.t = 6; } } };
  for (const o of G.loot) {
    if (o.done || dist(p, o) > (o.need === 'taladro' ? 2.5 : 1.9) || (o.locked && G.vaultDoor)) continue;
    if (!p.mask) return { text: touch ? 'Ponte la máscara (🎭) para robar' : 'Ponte la máscara (G) para robar', blocked: true };
    if (o.need === 'taladro') return G.drill ? null : { text: 'Colocar el taladro', time: 2, run: () => startDrill(o) };
    if (p.duffel) return { text: 'Llevas el bolso grande: al coche de escape', blocked: true };
    if (!o.big && p.pack.length >= packMax()) return { text: 'Mochila llena: al coche de escape', blocked: true };
    const [verb, time] = { vitrina: ['Romper la vitrina', 1], caja: ['Forzar la caja fuerte', 6], coger: [o.big ? 'Meter en el bolso' : 'Guardar en la mochila', o.big ? 2 : 1] }[o.need];
    return { text: `${verb} · ${o.loot} ${money(o.value)}`, time, run: () => take(o) };
  }
  return null;
}
export function take(o) {
  const p = G.p;
  o.done = true; if (o.big) p.duffel = o; else p.pack.push(o);
  sfx(o.need === 'vitrina' ? 'cristal' : 'botin');
  if (o.need === 'vitrina') noise(p, 12);
  say(o.big ? `${o.loot} en el bolso. Pesa: llévalo al coche de escape.` : `${o.loot} en la mochila (${p.pack.length}/${packMax()}).`, 3);
}
export function deposit() {
  const p = G.p, all = [...p.pack, p.duffel].filter(Boolean), sum = all.reduce((a, o) => a + o.value, 0);
  G.secured += sum; p.pack = []; p.duffel = null;
  say(`Asegurado ${money(sum)}. Total ${money(G.secured)}.`, 4);
  sfx('botin');
}
export function resupply() {
  G.p.ammo.forEach((a, i) => { a.res = WEAPONS[G.p.guns[i]].reserve; });
  G.p.hp = 100; sfx('recargar'); say('Munición y salud al máximo.', 2);
}
export function startDrill(o) {
  const time = has('taladro') ? 20 : 32, obj = new THREE.Group();
  const part = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5 })); m.position.set(x, y, z); obj.add(m); return m; };
  part(new THREE.BoxGeometry(0.5, 0.5, 0.8), 0xff8a2a, 0, 0, 0.2); part(new THREE.BoxGeometry(0.1, 1.5, 0.1), 0x22232c, -0.25, -0.75, 0.3); part(new THREE.BoxGeometry(0.1, 1.5, 0.1), 0x22232c, 0.25, -0.75, 0.3);
  const bit = part(new THREE.ConeGeometry(0.12, 0.6, 8).rotateX(-Math.PI / 2), 0xd9dde8, 0, 0, -0.45);
  obj.position.set(o.x, 1.6, o.z + 1); scene.add(obj); const spark = world.halo(o.x, 1.6, o.z + 0.35, 0xffb050, 1.6); G.objects.push(obj, spark);
  G.drill = { o, x: o.x, z: o.z + 0.9, t: time, total: time, jammed: false, jam: time * rnd(0.35, 0.65), obj, bit, spark };
  say('Taladro puesto. Vigílalo: puede atascarse.', 4);
}
export function updateDrill(dt) {
  const d = G.drill;
  if (!d) return;
  d.spark.material.opacity = d.jammed ? 0 : rnd(0.3, 1);
  if (d.jammed) return;
  d.t -= dt; d.bit.rotation.z += dt * 25;
  d.noise = (d.noise || 0) - dt;
  if (d.noise <= 0) { d.noise = 1.5; noise(d, 14); }
  if (d.jam && d.t < d.jam) { d.jam = 0; d.jammed = true; say('¡El taladro se atascó!', 4); sfx('recargar'); }
  if (d.t > 0) return;
  G.solids.splice(G.solids.indexOf(G.vaultDoor), 1); G.vaultDoor = null; relist();
  world.vault.rotation.y = -1.9; world.vault.position.x = byId.banco.cx - 2.2;
  d.obj.visible = d.spark.visible = false; d.o.done = true; G.drill = null; G.grid = grid(G.solids); G.paths.clear(); G.fieldT = 0;
  say('¡Cámara abierta!', 4); sfx('botin');
}
export function shout() {
  if (G.shout > 0) return;
  G.shout = 3; sfx('grito');
  if (!G.p.mask) { say('Sin máscara nadie te hace caso.', 2); return; }
  let n = 0;
  for (const c of G.npcs) if (c.civ && alive(c) && dist(c, G.p) < 9 && see(c, G.p)) { c.state = 'down'; c.t = 45; n++; }
  say(n ? `¡Todos al suelo! (${n})` : '¡Todos al suelo!', 2);
}
export function toggleMask() { if (G.p.mask) return; G.p.mask = true; sfx('recargar'); say('Máscara puesta. Empieza el golpe.', 3); }
