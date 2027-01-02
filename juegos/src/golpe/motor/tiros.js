// Apuntar, disparar, recargar y recibir daño.
import * as THREE from 'three';
import { WEAPONS } from '../datos/armas.js';
import { sfx } from './sonido.js';
import { rnd, touch } from './util.js';
import { G, yaw, mouse } from './estado.js';
import { scene, camera } from './escena.js';
import { end } from './partida.js';
import { see, sameLv, coverDist } from './mapa.js';
import { alive, say, noise, panic } from './gente.js';
import { has } from './guardado.js';

export const tracers = [];
export function tracer(a, b, color) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x, G.p.y + 1.4, a.z), new THREE.Vector3(b.x, G.p.y + 1.3, b.z)]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true }));
  scene.add(line); tracers.push({ line, t: 0.07 });
}
const ray = new THREE.Raycaster();
/** Dirección del disparo: hacia lo que tapa la mira, sea una persona o una pared. */
export function aimDir() {
  ray.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), camera);
  const p = G.p, o = ray.ray.origin, d = ray.ray.direction, l = Math.hypot(d.x, d.z) || 1, hx = d.x / l, hz = d.z / l, slope = d.y / l;
  const from = (p.x - o.x) * hx + (p.z - o.z) * hz; // lo que queda entre la cámara y el jugador no cuenta
  let reach = Math.min(45, coverDist(p.lv, o.x + hx * from, o.z + hz * from, hx, hz, 45) + from);
  if (slope < 0) reach = Math.min(reach, Math.max(from + 2, (o.y - p.y - 0.2) / -slope));
  let best = Infinity, goal = { x: o.x + hx * reach, z: o.z + hz * reach };
  for (const n of G.npcs) {
    if (!alive(n) || !sameLv(n, p) || (n.civ && touch)) continue;
    const t = (n.x - o.x) * hx + (n.z - o.z) * hz, off = Math.abs((n.x - o.x) * hz - (n.z - o.z) * hx), y = o.y - p.y + slope * t;
    const help = n.civ ? 0.3 : touch ? 0.5 + t * 0.22 : 0.5 + t * 0.022; // pequeña ayuda, mayor en el móvil
    if (t < from + 0.4 || t > 45 || off > help || (!touch && (y < -0.6 || y > 2.6)) || !see(p, n)) continue;
    const score = off * 3 + t * 0.15;
    if (score < best) { best = score; goal = n; }
  }
  return Math.hypot(goal.x - p.x, goal.z - p.z) < 0.6 ? Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) : Math.atan2(goal.z - p.z, goal.x - p.x);
}
export const gunOf = (p) => p.guns[p.gun];
export function fire() {
  const p = G.p, w = WEAPONS[gunOf(p)], am = p.ammo[p.gun];
  if (p.cool > 0 || p.reload > 0) return;
  if (!p.mask && !p.uniform) { say(touch ? 'Primero la máscara (🎭).' : 'Primero la máscara (G).', 2); p.cool = 0.6; return; }
  if (p.duffel && gunOf(p) !== 'pistola') { p.gun = 0; p.cool = 0.3; say('Con el bolso grande solo puedes usar la pistola.', 2); return; }
  if (am.mag <= 0) { reload(); return; }
  am.mag--; p.cool = w.rate; p.shot = 0;
  const a = aimDir();
  p.dx = Math.cos(a); p.dz = Math.sin(a);
  for (let i = 0; i < (w.pellets || 1); i++) {
    const s = a + rnd(-w.spread, w.spread), dx = Math.cos(s), dz = Math.sin(s);
    let reach = coverDist(p.lv, p.x, p.z, dx, dz, 50), target = null, cam = null;
    for (const n of G.npcs) {
      if (!alive(n) || !sameLv(n, p)) continue;
      const t = (n.x - p.x) * dx + (n.z - p.z) * dz;
      if (t > 0 && t < reach && Math.abs((n.x - p.x) * dz - (n.z - p.z) * dx) < 0.5) { reach = t; target = n; }
    }
    for (const c of G.cams) {
      const t = (c.x - p.x) * dx + (c.z - p.z) * dz;
      if (c.alive && sameLv(c, p) && t > 0 && t <= reach + 1 && Math.abs((c.x - p.x) * dz - (c.z - p.z) * dx) < 0.8) { cam = c; target = null; reach = Math.min(reach, t); }
    }
    tracer({ x: p.x + Math.cos(yaw) * 0.3 + dx * 0.5, z: p.z - Math.sin(yaw) * 0.3 + dz * 0.5 }, { x: p.x + dx * reach, z: p.z + dz * reach }, 0xffe48a);
    if (target) damage(target, w.dmg);
    if (cam) { cam.alive = false; cam.led.visible = false; cam.body.rotation.z = -0.7; say('Cámara destruida.', 2); }
  }
  G.flash.position.set(p.x + Math.cos(yaw) * 0.38 + p.dx * 0.4, p.y + 1.75, p.z - Math.sin(yaw) * 0.38 + p.dz * 0.4); G.flash.material.opacity = 0.9;
  sfx(w.sound || gunOf(p)); noise(p, w.noise); if (w.noise > 10) p.uniform = false; else G.acted = G.time;
}
export function reload() {
  const p = G.p, w = WEAPONS[gunOf(p)], am = p.ammo[p.gun];
  if (p.reload > 0 || am.mag >= w.mag) return;
  if (am.res <= 0) { say('Sin munición. Recarga en un coche de escape.', 2); p.cool = 0.5; return; }
  p.reload = gunOf(p) === 'escopeta' ? 2.2 : 1.4;
  sfx('recargar');
}
export function damage(n, dmg) {
  n.hp -= dmg; n.red = 0.15; sfx('golpe');
  if (n.civ) {
    if (n.hp <= 0) { n.state = 'dead'; G.penalty += 15000; say('Era un civil: −$15.000', 3); } else panic(n);
  } else if (n.hp <= 0) { n.state = 'dead'; G.kills++; } else if (n.state !== 'combat') { n.state = 'combat'; n.t = 3; }
}
/** Dentro del coche, la chapa se lleva casi todo. */
export function hurt(dmg) {
  if (G.p.car) { G.p.car.hp = Math.max(0, G.p.car.hp - dmg * 0.8); dmg *= 0.3; }
  const p = G.p, soak = Math.min(p.armor, dmg);
  p.armor -= soak; p.hp -= dmg - soak; p.hurt = 0;
  sfx('dolor');
  if (p.hp <= 0 && has('botiquin') && !G.revived) { G.revived = true; p.hp = 45; p.hurt = 0; G.fade = 0.7; sfx('botin'); say('Segundo aliento: arriba, que esto no ha terminado.', 4); return; }
  if (p.hp <= 0) end(false, 'Te han reducido.');
}
export function swap(i) { const p = G.p; if (p.guns.length < 2 || p.duffel) return; p.gun = (i + p.guns.length) % p.guns.length; p.reload = 0; p.cool = 0.25; sfx('recargar'); }
