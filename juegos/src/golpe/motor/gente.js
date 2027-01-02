// Guardias, civiles y cámaras: lo que ven, lo que oyen y lo que hacen.
import { RESTRICTED, WALKS } from '../datos/gente.js';
import { WALKS_NEW } from '../datos/distritos.js';
import { DEVICES } from '../datos/seguridad.js';
import { inside, move, next } from './reglas.js';
import { intensity, sfx } from './sonido.js';
import { clamp, dist, rnd } from './util.js';
import { G } from './estado.js';
import { billboard, shadow } from './figuras.js';
import { floorY, lvOf, near, pathField, sameLv, see, coverDist } from './mapa.js';
import { hurt, tracer } from './tiros.js';
import { has } from './guardado.js';

export function addNpc(kind, x, z, extra = {}) {
  const hp = { guard: 80, cop: 100, swat: 220 }[kind] || 40;
  const n = { kind, x, z, dx: rnd(-1, 1), dz: 1, hp, state: 'idle', detect: 0, t: rnd(0, 3), cool: rnd(0.5, 1.5), walk: rnd(0, 8), lv: 0, sprite: billboard(), shadow: shadow(), ...extra };
  n.y = floorY(n.b, n.lv);
  G.objects.push(n.sprite, n.shadow); G.npcs.push(n);
  return n;
}
export const alive = (n) => n.state !== 'dead';
export const enemy = (n) => n.kind === 'guard' || n.kind === 'cop' || n.kind === 'swat';
export const say = (text, secs = 3) => { G.msgs.push({ text, t: secs }); if (G.msgs.length > 3) G.msgs.shift(); };
/** Un edificio está a oscuras o con la música alta. */
export const dark = (b) => !!b && G.cut[b] > 0;
export const loud = (b) => !!b && G.music[b] > 0;

export function alarm(reason) {
  if (G.phase !== 'sigilo') return;
  G.phase = 'alarma'; G.waveT = 24;
  say(`¡ALARMA! ${reason}. Las patrullas llegan en 24 s.`, 5);
  sfx('alarma'); intensity(1);
  for (const n of G.npcs) if (alive(n) && n.kind === 'guard' && (dist(n, G.p) < 40 || n.b === G.p.b)) n.state = 'combat';
}
/** Un ruido atrae a los guardias de la misma planta. La música lo tapa. */
export function noise(at, radius, lure) {
  const r = radius * (loud(at.b ?? G.p.b) ? 0.4 : 1);
  for (const n of G.npcs) {
    if (!alive(n) || !sameLv(n, at) || dist(n, at) > r) continue;
    if (n.kind === 'guard' && (n.state === 'idle' || (lure && n.state === 'look'))) { n.state = 'look'; n.goal = { x: at.x, z: at.z }; n.t = lure ? 14 : 8; }
    if (n.civ && n.state === 'idle' && r > 8 && !lure) panic(n);
  }
}
/** Lo que hace alguien cuando se para. */
const PAUSE = ['lata', 'movil', 'movil', 'bebe', 'lata', ''];
/** Se levanta del asiento para salir corriendo. */
const stand = (n) => { if (!n.seat) return; n.x = n.seat.out.x; n.z = n.seat.out.z; n.seat = null; n.act = ''; };
export function panic(n) { if (n.state !== 'idle') return; stand(n); n.state = 'panic'; n.t = 7; sfx('grito'); }

export function walkTo(n, goal, speed, dt, free) {
  const dx = goal.x - n.x, dz = goal.z - n.z, d = Math.hypot(dx, dz);
  if (d < 0.15) return true;
  n.dx = dx / d; n.dz = dz / d;
  const step = Math.min(d, speed * dt);
  if (free) { n.x += n.dx * step; n.z += n.dz * step; } else move(near(n), n, n.dx * step, n.dz * step, 0.38);
  n.walk += dt * speed * 2.7; n.moving = true;
  return false;
}
/** Anda y, si lleva un momento rozando un mueble sin avanzar, lo esquiva. */
function squeeze(n, step, speed, dt) { const x = n.x, z = n.z; walkTo(n, step, speed, dt, n.jam > 0.7); n.jam = Math.hypot(n.x - x, n.z - z) < speed * dt * 0.3 ? (n.jam || 0) + dt : n.jam > 0.7 && n.jam < 1.2 ? n.jam + dt : 0; }
/** Camino rodeando paredes hasta un punto fijo de su planta. */
function pathTo(n, goal, speed, dt) {
  if (dist(n, goal) < 2.5 && see(n, { ...goal, lv: n.lv })) { squeeze(n, goal, speed, dt); return dist(n, goal) < 0.3; }
  const step = next(pathField(n.lv, goal), n.x, n.z);
  if (!step) return true;
  squeeze(n, step, speed, dt);
  return false;
}
const acting = () => G.time - G.acted < 0.8; // robando o forzando ahora mismo
const TRACKS = [...WALKS, ...WALKS_NEW];
const suspicious = () => G.p.mask || G.p.duffel || acting() || G.drill || (!G.p.uniform && RESTRICTED.some((r) => lvOf(r) === G.p.lv && inside(r, G.p.x, G.p.z)));
/** Hasta dónde te reconocen: agachado, a oscuras o de uniforme cuesta más. */
function sightOf(n) {
  const p = G.p;
  return 15 * (has('zapatillas') ? 0.85 : 1) * (p.low ? 0.55 : 1) * (dark(n.b) ? 0.4 : 1) * (p.uniform && !p.mask && !acting() && !p.duffel ? 0.2 : 1);
}
const liftOf = (b, lv) => DEVICES.find((d) => d.type === 'ascensor' && d.b === b && d.lv === lv);
/** Persigue a otra planta: va al ascensor, tarda un momento y sale en la tuya. */
function changeFloor(n, dt) {
  const p = G.p, b = n.lv ? n.b : p.b, lift = b && liftOf(b, n.lv);
  if (!lift) return;
  if (n.ride > 0) { if ((n.ride -= dt) <= 0) { const to = n.lv && p.b !== n.b ? 0 : p.lv, out = liftOf(b, to) || lift; n.lv = to; n.b = b; n.x = out.x + rnd(-0.4, 0.4); n.z = out.z + rnd(-0.4, 0.4); n.y = floorY(b, to); } return; }
  if (dist(n, lift) < 1.5 || pathTo(n, lift, 3.5, dt)) n.ride = rnd(1.5, 3.5);
}

function updateCiv(n, d, dt) {
  const p = G.p;
  if (n.state === 'idle') {
    if (sameLv(n, p) && (p.mask || p.duffel) && d < 11 * (p.low ? 0.6 : 1) * (dark(n.b) ? 0.4 : 1) && see(n, p)) { panic(n); return; }
    if (G.npcs.some((o) => !alive(o) && sameLv(n, o) && dist(n, o) < 7 && see(n, o))) { panic(n); return; }
    if (n.seat) return;
    if (n.dance) { n.act = 'baile'; n.walk += dt * 6; n.t -= dt; if (n.t < 0) { n.t = rnd(1.6, 4); n.dx = rnd(-1, 1); n.dz = rnd(-1, 1); } return; }
    if (n.track !== undefined) { const t = TRACKS[n.track], q = t[n.leg % t.length]; if (walkTo(n, { x: q[0], z: q[1] }, n.pace, dt, true)) n.leg++; return; }
    n.t -= dt;
    if (n.t < 0) { n.t = rnd(5, 12); n.goal = { x: n.home.x + rnd(-2.5, 2.5), z: n.home.z + rnd(-2.5, 2.5) }; n.give = 3; }
    if (n.goal && (walkTo(n, n.goal, 1.2, dt) || (n.give -= dt) < 0)) { n.goal = null; n.act = PAUSE[(Math.random() * PAUSE.length) | 0]; const o = G.npcs.find((q) => q !== n && q.civ && sameLv(q, n) && dist(q, n) < 3); if (o) { const l = dist(o, n) || 1; n.dx = (o.x - n.x) / l; n.dz = (o.z - n.z) / l; } }
  } else if (n.state === 'panic') {
    n.t -= dt;
    walkTo(n, { x: n.x + (n.x - p.x), z: n.z + (n.z - p.z) }, 2.8, dt);
    // en la calle solo uno de cada tres se atreve a llamar, y quien ya está lejos prefiere olvidarlo
    if (n.t < 0) { n.nerve ??= Math.random(); if (n.b || (n.nerve < 0.34 && d < 55)) alarm('Un civil llamó a la policía'); n.state = 'down'; n.t = n.b ? 999 : 20; n.nerve = undefined; }
  } else if (n.state === 'down' && (n.t -= dt) < 0) { n.state = 'idle'; n.act = ''; }
}
export function updateNpc(n, dt) {
  n.moving = false; n.red = (n.red || 0) - dt;
  if (!alive(n)) return;
  const p = G.p, d = dist(n, p), same = sameLv(n, p);
  if (d > 75) return;
  if (n.civ) { if (same || n.state !== 'idle') updateCiv(n, d, dt); return; }
  if (!same) { if (n.state === 'combat') { if (G.phase === 'sigilo' && (n.t -= dt) <= 0) alarm('Un guardia dio el aviso'); changeFloor(n, dt); } return; }
  const seesP = d < 24 && see(n, p);
  if (n.state !== 'combat') {
    const reach = sightOf(n), ahead = d > 0.01 ? ((p.x - n.x) * n.dx + (p.z - n.z) * n.dz) / d : 1;
    const spotted = seesP && suspicious() && d < reach && (ahead > 0.45 || d < 1.6 * (p.low ? 0.5 : 1));
    n.detect = clamp(n.detect + (spotted ? dt * (p.mask ? 1.3 : 0.55) * (p.fresh > 0 ? 0.5 : 1) * (1.4 - d / (reach + 1)) : -dt * 0.5), 0, 1);
    if (n.detect >= 1) { n.state = 'combat'; n.t = 3.5; say('¡Un guardia te vio! Derríbalo antes de que avise.', 3); }
    else if (spotted) { n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d; }
    else if (n.state === 'look') { n.t -= dt; pathTo(n, n.goal, 2.2, dt); if (n.t < 0) n.state = 'idle'; }
    else if (n.route.length > 1 && (n.wait = (n.wait || 0) - dt) < 0 && pathTo(n, { x: n.route[n.leg][0], z: n.route[n.leg][1] }, 1.5, dt)) { n.leg = (n.leg + 1) % n.route.length; n.wait = rnd(0.8, 2.6); }
    const body = G.npcs.find((o) => !alive(o) && !o.found && sameLv(n, o) && dist(n, o) < (dark(n.b) ? 2.5 : 7) && see(n, o));
    if (body) { body.found = true; n.state = 'combat'; n.t = 3; say('Encontraron a alguien en el suelo.', 3); }
    return;
  }
  if (G.phase === 'sigilo') { n.t -= dt; if (n.t <= 0) alarm('Un guardia dio el aviso'); }
  // busca un tiro limpio: si algo tapa, sigue avanzando
  const covered = d > 0.1 && coverDist(n.lv, n.x, n.z, (p.x - n.x) / d, (p.z - n.z) / d, d) < d - 0.1, range = n.kind === 'swat' ? 6 : 10;
  if (seesP && !covered && d < range) { n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d; } else { const step = next(G.field, n.x, n.z); if (step) squeeze(n, step, n.kind === 'swat' ? 2.7 : 3.5, dt); }
  n.cool -= dt;
  if (seesP && d < 18 && n.cool <= 0) {
    n.cool = n.kind === 'swat' ? rnd(0.7, 1.1) : rnd(1.1, 1.9);
    n.dx = (p.x - n.x) / d; n.dz = (p.z - n.z) / d;
    const ok = !covered && Math.random() < Math.max(0.15, 0.72 - d / 26) * (p.moving ? 0.62 : 1) * (p.low ? 0.7 : 1) * (dark(n.b) ? 0.5 : 1), miss = ok ? 0 : 1.3;
    tracer(n, { x: p.x + rnd(-miss, miss), z: p.z + rnd(-miss, miss) }, 0xff6a6a);
    sfx('enemigo');
    if (ok) hurt(n.kind === 'swat' ? 13 : 8);
  }
}
export function updateCams(dt) {
  for (const c of G.cams) {
    const on = c.alive && !dark(c.b) && !G.hacked[c.b];
    c.cone.visible = on && sameLv(c, G.p); c.led.visible = on; c.body.visible = sameLv(c, G.p);
    if (!on) { c.see = 0; continue; }
    c.a = c.base + Math.sin(G.time * 0.5 + c.x) * 0.7;
    c.cone.rotation.y = -c.a; c.body.rotation.y = -c.a;
    const diff = Math.atan2(G.p.z - c.z, G.p.x - c.x) - c.a;
    const spotted = G.phase === 'sigilo' && sameLv(c, G.p) && dist(c, G.p) < 10 * (G.p.uniform && !G.p.mask && !acting() ? 0.25 : 1) && Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < 0.5 && suspicious() && see(c, G.p);
    c.see = clamp(c.see + (spotted ? dt * 0.8 : -dt * 0.6), 0, 1);
    c.cone.material.color.set(c.see > 0 ? 0xff3b5c : 0x3fe0ff);
    if (c.see >= 1) alarm('Una cámara te grabó');
  }
}
