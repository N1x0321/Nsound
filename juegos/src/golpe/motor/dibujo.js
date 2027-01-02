// Cada fotograma: cámara al hombro, personajes, botín y destellos.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { dressed } from '../personajes/index.js';
import { BAG_OF } from '../datos/conjuntos.js';
import { clamp, dist } from './util.js';
import { G, yaw, mouse, pitch, zoom, stage } from './estado.js';
import { save } from './guardado.js';
import { scene, camera, renderScene, world } from './escena.js';
import { drawDog, drawHero, drawNpc, prepare, prepareOne, rimLight } from './figuras.js';
import { alive, enemy } from './gente.js';
import { tracers, gunOf } from './tiros.js';
import { isLocked, lightsOut } from './entorno.js';
import { sameLv, wallDist } from './mapa.js';
import { LIFT } from '../datos/planos.js';
import { byId } from '../datos/edificios.js';
import { under } from '../datos/refugio.js';

let camDist = 4.4, worn = '';
const tint = new THREE.Color(), warm = new THREE.Color(0xe2dcea), night = new THREE.Color(0xc9c5ea);
const look = new THREE.Vector3();
let fov = 0;
/** El campo de visión se abre con la velocidad. */
const lens = (k) => { const base = camera.aspect < 1 ? 76 : 62, want = base + k; if (Math.abs(want - fov) < 0.05) return; fov += (want - fov) * 0.08; camera.fov = fov; camera.updateProjectionMatrix(); };
/** Cámara de persecución: sigue al coche, se abre con la velocidad y tiembla en los golpes. */
function chase(p, dt) {
  const r = p.car, fx = -Math.sin(yaw), fz = -Math.cos(yaw), cp = Math.cos(pitch), v = Math.hypot(...r.v), want = ((camera.aspect < 1 ? 8.6 : 7) + Math.max(0, r.car.spec.length - 5.8) * 0.9 + v * 0.05) * zoom;
  const room = wallDist(0, p.x, p.z, -fx, -fz, want * cp + 0.4) - 0.4, d = clamp(room / cp, 2.6, want); camDist += (d - camDist) * Math.min(1, dt * (d < camDist ? 14 : 4));
  const s = G.shake, j = () => (Math.random() - 0.5) * s * 0.5;
  camera.position.set(p.x - fx * camDist * cp + j(), Math.max(0.5, 1.15 + Math.sin(pitch) * camDist + 0.55) + j(), p.z - fz * camDist * cp + j());
  look.set(p.x + fx * 3, 1.05 - Math.sin(pitch) * 0.9, p.z + fz * 3); camera.lookAt(look); lens(Math.min(17, v * 0.42));
}
export function draw(dt) {
  const p = G.p, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  // cámara al hombro; se acerca si hay una pared detrás
  const side = 0.62, cp = Math.cos(pitch), want = 4.3 * zoom, ox = p.x + rx * side * 0.6, oz = p.z + rz * side * 0.6;
  const room = Math.min(...[-0.25, 0.25].map((s) => wallDist(p.lv, ox + rx * s, oz + rz * s, -fx, -fz, want * cp + 0.3))) - 0.3;
  const d = clamp(room / cp, 1.5, want); camDist += (d - camDist) * Math.min(1, dt * (d < camDist ? 18 : 5));
  if (p.car) chase(p, dt); else {
  const ceiling = G.indoor ? (under(p) && Math.abs(byId.hq.cx - p.x) < 11.4 && p.z - byId.hq.cz > LIFT ? 4.6 : TALL - 0.5) : 30; // dentro, la cámara no sube del techo
  camera.position.set(p.x + rx * side - fx * camDist * cp, p.y + clamp((p.low ? 1.2 : 1.62) + Math.sin(pitch) * camDist + 0.25, 0.35, ceiling), p.z + rz * side - fz * camDist * cp);
  look.set(camera.position.x + fx * 10 * cp, camera.position.y - Math.sin(pitch) * 10, camera.position.z + fz * 10 * cp); camera.lookAt(look); lens(0);
  }
  if (stage.shot) { const { pos, look: to, shift } = stage.shot; camera.position.fromArray(pos); camera.lookAt(look.fromArray(to)); if (Array.isArray(shift)) camera.setViewOffset(innerWidth, innerHeight, shift[0] * innerWidth, shift[1] * innerHeight, innerWidth, innerHeight); }

  const armed = (p.mask || p.uniform) && (p.shot < 1.4 || (p.mask && G.phase !== 'sigilo') || mouse.down);
  tint.copy(G.indoor ? warm : night);
  p.still = p.moving || armed || p.mask || p.car ? 0 : (p.still || 0) + dt;
  if (!p.car) {
    const suit = p.uniform && dressed('uniforme'), loot = p.duffel ? 'bolso' : p.pack.length ? 'mochila' : '', look = { outfit: suit ? 'uniforme' : save.outfit, low: p.low, mask: p.mask, armed, gun: p.duffel ? 'pistola' : gunOf(p), finish: save.finish, maskStyle: save.maskStyle, bag: loot || (save.bag && !suit ? BAG_OF[save.outfit] : '') };
    const key = [look.outfit, look.armed, look.gun, look.bag, look.mask, look.low, look.finish, look.maskStyle].join(); if (key !== worn) { worn = key; prepare(look); } prepareOne();
    drawHero(p, dt, { ...look, still: G.lobby ? (p.act === 'mask' ? '' : p.act || '') : G.act?.pet && G.hold > 0 ? 'cuclillas' : '' }, p.still);
  }
  rimLight(G.indoor); p.sprite.material.color.copy(tint);
  for (const n of G.npcs) {
    n.hop = Math.max(0, (n.hop || 0) - dt);
    const far = dist(n, p) > (n.lv || p.lv ? 40 : 75) || !sameLv(n, p) || n.ride > 0; n.sprite.visible = n.shadow.visible = !far;
    if (far) continue;
    const down = n.state === 'down'; drawNpc(n, dt, { armed: enemy(n) && n.state === 'combat', flat: !alive(n), act: down ? 'cuclillas' : n.state === 'idle' ? n.act : '', seat: n.seat });
    n.sprite.material.color.copy(tint); if (!alive(n)) n.sprite.material.color.multiplyScalar(0.5); else if (n.red > 0) n.sprite.material.color.setRGB(1, 0.35, 0.35);
  }
  for (const o of G.dogs) {
    o.sprite.visible = o.shadow.visible = dist(o, p) < 40 && !p.lv; if (!o.sprite.visible) continue;
    drawDog(o, dt, dist(o, o.bed) < 0.6 ? 0.1 : 0); o.sprite.material.color.copy(tint);
  }
  G.loot.forEach((o, i) => { const on = !o.done && G.drill?.o.id !== o.id && !(o.locked && G.vaultDoor) && sameLv(o, p) && dist(o, p) < (o.goal ? 30 : 11); o.icon.visible = o.ring.visible = on; o.icon.position.y = o.y + 1.95 + Math.sin(G.time * 2.4 + i) * 0.07; });
  G.flash.material.opacity = Math.max(0, G.flash.material.opacity - dt * 14);
  for (const t of tracers) { t.t -= dt; t.line.material.opacity = Math.max(0, t.t / 0.07); }
  while (tracers.length && tracers[0].t <= 0) { const t = tracers.shift(); scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose(); }
  world.tick(G.time, dt, p, yaw, camera.position, G.indoor, G.lights, lightsOut, isLocked, G.npcs);
  renderScene(dt);
}
