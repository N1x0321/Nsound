// Cada fotograma: cámara al hombro, personajes, botín y destellos.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { dog } from '../personajes/index.js';
import { rayDist } from './reglas.js';
import { clamp, dist } from './util.js';
import { G, yaw, mouse, pitch, zoom, stage } from './estado.js';
import { save } from './guardado.js';
import { scene, camera, renderScene, world } from './escena.js';
import { setMap, viewOf, pose } from './figuras.js';
import { alive, enemy } from './gente.js';
import { tracers, gunOf } from './tiros.js';
import { isLocked, lightsOut } from './entorno.js';
import { sameLv } from './mapa.js';

let camDist = 4.4;
const tint = new THREE.Color(), warm = new THREE.Color(0xe2dcea), night = new THREE.Color(0xc9c5ea);
const look = new THREE.Vector3();
let fov = 0;
/** El campo de visión se abre con la velocidad. */
const lens = (k) => { const base = camera.aspect < 1 ? 76 : 62, want = base + k; if (Math.abs(want - fov) < 0.05) return; fov += (want - fov) * 0.08; camera.fov = fov; camera.updateProjectionMatrix(); };
/** Cámara de persecución: sigue al coche, se abre con la velocidad y tiembla en los golpes. */
function chase(p, dt) {
  const r = p.car, fx = -Math.sin(yaw), fz = -Math.cos(yaw), cp = Math.cos(pitch), v = Math.hypot(...r.v), want = ((camera.aspect < 1 ? 8.6 : 7) + v * 0.05) * zoom;
  const room = rayDist(G.tall[0], p.x, p.z, -fx, -fz, want * cp + 0.4) - 0.4, d = clamp(room / cp, 2.6, want); camDist += (d - camDist) * Math.min(1, dt * (d < camDist ? 14 : 4));
  const s = G.shake, j = () => (Math.random() - 0.5) * s * 0.5;
  camera.position.set(p.x - fx * camDist * cp + j(), Math.max(0.5, 1.15 + Math.sin(pitch) * camDist + 0.55) + j(), p.z - fz * camDist * cp + j());
  look.set(p.x + fx * 3, 1.05 - Math.sin(pitch) * 0.9, p.z + fz * 3); camera.lookAt(look); lens(Math.min(17, v * 0.42));
}
export function draw(dt) {
  const p = G.p, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  // cámara al hombro; se acerca si hay una pared detrás
  const side = 0.62, cp = Math.cos(pitch), want = 4.3 * zoom, ox = p.x + rx * side * 0.6, oz = p.z + rz * side * 0.6;
  const room = Math.min(...[-0.25, 0.25].map((s) => rayDist(G.tall[p.lv], ox + rx * s, oz + rz * s, -fx, -fz, want * cp + 0.3))) - 0.3;
  const d = clamp(room / cp, 1.5, want); camDist += (d - camDist) * Math.min(1, dt * (d < camDist ? 18 : 5));
  if (p.car) chase(p, dt); else {
  const ceiling = G.indoor ? TALL - 0.5 : 30; // dentro, la cámara no sube del techo
  camera.position.set(p.x + rx * side - fx * camDist * cp, p.y + clamp((p.low ? 1.2 : 1.62) + Math.sin(pitch) * camDist + 0.25, 0.35, ceiling), p.z + rz * side - fz * camDist * cp);
  look.set(camera.position.x + fx * 10 * cp, camera.position.y - Math.sin(pitch) * 10, camera.position.z + fz * 10 * cp); camera.lookAt(look); lens(0);
  }
  if (stage.shot) { camera.position.fromArray(stage.shot.pos); camera.lookAt(look.fromArray(stage.shot.look)); }

  const armed = (p.mask || p.uniform) && (p.shot < 1.4 || (p.mask && G.phase !== 'sigilo') || mouse.down);
  tint.copy(G.indoor ? warm : night);
  if (!p.car) pose(p, { kind: p.uniform ? 'guard' : 'hero', outfit: save.outfit, low: p.low, mask: p.mask, armed, gun: p.duffel ? 'pistola' : gunOf(p), bag: p.duffel ? 'bolso' : p.pack.length ? 'mochila' : '', crouch: G.act?.pet && G.hold > 0 });
  p.sprite.material.color.copy(tint);
  for (const n of G.npcs) {
    n.hop = Math.max(0, (n.hop || 0) - dt);
    const far = dist(n, p) > (n.lv || p.lv ? 40 : 75) || !sameLv(n, p) || n.ride > 0; n.sprite.visible = n.shadow.visible = !far;
    if (far) continue;
    pose(n, { kind: n.kind, armed: enemy(n) && n.state === 'combat', gun: n.kind === 'swat' ? 'rifle' : 'pistola' }, !alive(n) || n.state === 'down');
    n.sprite.material.color.copy(tint); if (!alive(n)) n.sprite.material.color.multiplyScalar(0.5); else if (n.red > 0) n.sprite.material.color.setRGB(1, 0.35, 0.35);
  }
  for (const o of G.dogs) {
    const [view, turned] = viewOf(o), f = Math.floor(o.walk * 0.9), across = o.dx * Math.cos(yaw) - o.dz * Math.sin(yaw), flip = o.moving ? turned : across > 0 ? -1 : 1;
    o.sprite.visible = o.shadow.visible = dist(o, p) < 40 && !p.lv; const raised = G.dogs.includes(o) && dist(o, o.bed) < 0.6 ? 0.1 : 0;
    setMap(o.sprite, dog(o.kind, !o.moving ? o.pose : view === 'side' ? 4 + (f % 6) : view === 'front' ? 14 + (f % 2) : 16 + (f % 2)));
    o.sprite.rotation.y = yaw; o.sprite.scale.x = flip; o.sprite.position.set(o.x, raised, o.z); o.shadow.position.set(o.x, 0.035, o.z); o.sprite.material.color.copy(tint);
  }
  G.loot.forEach((o, i) => { const on = !o.done && G.drill?.o.id !== o.id && !(o.locked && G.vaultDoor) && sameLv(o, p) && dist(o, p) < (o.goal ? 30 : 11); o.icon.visible = o.ring.visible = on; o.icon.position.y = o.y + 1.95 + Math.sin(G.time * 2.4 + i) * 0.07; });
  G.flash.material.opacity = Math.max(0, G.flash.material.opacity - dt * 14);
  for (const t of tracers) { t.t -= dt; t.line.material.opacity = Math.max(0, t.t / 0.07); }
  while (tracers.length && tracers[0].t <= 0) { const t = tracers.shift(); scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose(); }
  world.tick(G.time, dt, p, yaw, camera.position, G.indoor, G.lights, lightsOut, isLocked, G.npcs);
  renderScene(dt);
}
