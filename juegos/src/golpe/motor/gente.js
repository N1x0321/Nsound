// Guardias, civiles y cámaras.
import { RESTRICTED } from '../datos/gente.js';
import { inside, rayDist, flow, next, move } from './reglas.js';
import { sfx, intensity } from './sonido.js';
import { rnd, clamp, dist } from './util.js';
import { G } from './estado.js';
import { upright, billboard, shadow } from './figuras.js';
import { see, near } from './mapa.js';
import { tracer, hurt } from './tiros.js';

export function addNpc(kind, x, z, extra = {}) {
  const hp = { guard: 80, cop: 100, swat: 220 }[kind] || 40;
  const n = { kind, x, z, dx: rnd(-1, 1), dz: 1, hp, state: 'idle', detect: 0, t: rnd(0, 3), cool: rnd(0.5, 1.5), walk: rnd(0, 8), sprite: billboard(upright), shadow: shadow(), ...extra };
  G.objects.push(n.sprite, n.shadow); G.npcs.push(n);
  return n;
}
export const alive = (n) => n.state !== 'dead';
export const enemy = (n) => n.kind === 'guard' || n.kind === 'cop' || n.kind === 'swat';
export const say = (text, secs = 3) => { G.msgs.push({ text, t: secs }); if (G.msgs.length > 3) G.msgs.shift(); };
export function alarm(reason) {
  if (G.phase !== 'sigilo') return;
  G.phase = 'alarma'; G.waveT = 22;
  say(`¡ALARMA! ${reason}. Las patrullas llegan en 22 s.`, 5);
  sfx('alarma'); intensity(1);
  for (const n of G.npcs) if (alive(n) && n.kind === 'guard' && dist(n, G.p) < 45) n.state = 'combat';
}
export function noise(at, radius) {
  for (const n of G.npcs) {
    if (!alive(n) || dist(n, at) > radius) continue;
    if (n.kind === 'guard' && n.state === 'idle') { n.state = 'look'; n.goal = { x: at.x, z: at.z }; n.t = 8; }
    if (n.civ && n.state === 'idle' && radius > 8) panic(n);
  }
}
export function panic(n) { if (n.state !== 'idle') return; n.state = 'panic'; n.t = 6; sfx('grito'); }

export function walkTo(n, goal, speed, dt, free) {
  const dx = goal.x - n.x, dz = goal.z - n.z, d = Math.hypot(dx, dz);
  if (d < 0.15) return true;
  n.dx = dx / d; n.dz = dz / d;
  const step = Math.min(d, speed * dt);
  if (free) { n.x += n.dx * step; n.z += n.dz * step; } else move(near(n), n, n.dx * step, n.dz * step, 0.38);
  n.walk += dt * speed * 2.7; n.moving = true;
  return false;
}
/** Camino rodeando paredes hasta un punto fijo. */
export function pathTo(n, goal, speed, dt) {
  if (dist(n, goal) < 2.5 && see(n, goal)) return walkTo(n, goal, speed, dt);
  const key = `${goal.x | 0},${goal.z | 0}`;
  if (!G.paths.has(key)) { if (G.paths.size > 60) G.paths.clear(); G.paths.set(key, flow(G.grid, goal.x, goal.z)); }
  const step = next(G.paths.get(key), n.x, n.z);
  if (!step) return true;
  walkTo(n, step, speed, dt);
  return false;
}
export const suspicious = () => G.p.mask || G.p.duffel || G.drill || RESTRICTED.some((r) => inside(r, G.p.x, G.p.z));
export function updateNpc(n, dt) {
  n.moving = false; n.red = (n.red || 0) - dt;
  if (!alive(n)) return;
  const p = G.p, d = dist(n, p);
  if (d > 75) return;
  if (n.civ) {
    if (n.state === 'idle') {
      if ((p.mask || p.duffel) && d < 11 && see(n, p)) panic(n);
      else if (G.npcs.some((o) => !alive(o) && dist(n, o) < 8 && see(n, o))) panic(n);
      n.t -= dt;
      if (n.t < 0) { n.t = rnd(3, 7); n.goal = { x: n.home.x + rnd(-2.5, 2.5), z: n.home.z + rnd(-2.5, 2.5) }; n.give = 3; }
      if (n.goal && (walkTo(n, n.goal, 1.2, dt) || (n.give -= dt) < 0)) n.goal = null;
    } else if (n.state === 'panic') {
      n.t -= dt;
      walkTo(n, { x: n.x + (n.x - p.x), z: n.z + (n.z - p.z) }, 2.8, dt);
      if (n.t < 0) { alarm('Un civil llamó a la policía'); n.state = 'down'; n.t = 999; }
    } else if (n.state === 'down' && (n.t -= dt) < 0) n.state = 'idle';
    return;
  }
  const seesP = d < 24 && see(n, p);
  if (n.state !== 'combat') {
    const ahead = d > 0.01 ? ((p.x - n.x) * n.dx + (p.z - n.z) * n.dz) / d : 1;
    const spotted = seesP && suspicious() && d < 15 && (ahead > 0.45 || d < 2.4);
    n.detect = clamp(n.detect + (spotted ? dt * (p.mask ? 1.3 : 0.55) * (1.4 - d / 16) : -dt * 0.5), 0, 1);
    if (n.detect >= 1) { n.state = 'combat'; n.t = 3.5; say('¡Un guardia te vio! Derríbalo antes de que avise.', 3); }
    else if (spotted) { n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d; }
    else if (n.state === 'look') { n.t -= dt; pathTo(n, n.goal, 2, dt); if (n.t < 0) n.state = 'idle'; }
    else if (n.route.length > 1 && (n.wait = (n.wait || 0) - dt) < 0 && pathTo(n, { x: n.route[n.leg][0], z: n.route[n.leg][1] }, 1.5, dt)) { n.leg = (n.leg + 1) % n.route.length; n.wait = rnd(0.8, 2.6); }
    const body = G.npcs.find((o) => !alive(o) && !o.found && dist(n, o) < 7 && see(n, o));
    if (body) { body.found = true; n.state = 'combat'; n.t = 3; }
    return;
  }
  if (G.phase === 'sigilo') { n.t -= dt; if (n.t <= 0) alarm('Un guardia dio el aviso'); }
  // busca un tiro limpio: si un coche tapa, sigue avanzando
  const covered = d > 0.1 && rayDist(G.cover, n.x, n.z, (p.x - n.x) / d, (p.z - n.z) / d, d) < d - 0.1;
  const range = n.kind === 'swat' ? 6 : 10;
  if (seesP && !covered && d < range) { n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d; } else { const step = next(G.field, n.x, n.z); if (step) walkTo(n, step, n.kind === 'swat' ? 2.7 : 3.5, dt); }
  n.cool -= dt;
  if (seesP && d < 18 && n.cool <= 0) {
    n.cool = n.kind === 'swat' ? rnd(0.7, 1.1) : rnd(1.1, 1.9);
    n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d;
    const ok = !covered && Math.random() < Math.max(0.15, 0.72 - d / 26) * (p.moving ? 0.62 : 1), miss = ok ? 0 : 1.3;
    tracer(n, { x: p.x + rnd(-miss, miss), z: p.z + rnd(-miss, miss) }, 0xff6a6a);
    sfx('enemigo');
    if (ok) hurt(n.kind === 'swat' ? 13 : 8);
  }
}
export function updateCams(dt) {
  for (const c of G.cams) {
    if (!c.alive) continue;
    c.a = c.base + Math.sin(G.time * 0.5 + c.x) * 0.7;
    c.cone.rotation.y = -c.a; c.body.rotation.y = -c.a;
    const diff = Math.atan2(G.p.z - c.z, G.p.x - c.x) - c.a;
    const spotted = G.phase === 'sigilo' && dist(c, G.p) < 10 && Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < 0.5 && suspicious() && see(c, G.p);
    c.see = clamp(c.see + (spotted ? dt * 0.8 : -dt * 0.6), 0, 1);
    c.cone.material.color.set(c.see > 0 ? 0xff3b5c : 0x3fe0ff);
    if (c.see >= 1) alarm('Una cámara te grabó');
  }
}
