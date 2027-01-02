// Conducir: subir, acelerar, derrapar, chocar y bajar. El maletero de tu coche guarda el botín.
import { X0, X1, Z0, Z1 } from '../datos/ciudad.js';
import { PROPS } from '../datos/muebles.js';
import { hits } from './reglas.js';
import { engine, sfx, radio } from './sonido.js';
import { clamp, dist, money, touch } from './util.js';
import { G, keys, mouse, stick, yaw, pitch, setView, view } from './estado.js';
import { world } from './escena.js';
import { alive, addNpc, enemy, noise, panic, say } from './gente.js';
import { block, relist, refresh, addSolids } from './mapa.js';
import { mark, puff } from './efectos.js';
import { jobDone } from './contrato.js';
import { end } from './partida.js';
import { flash } from './policia.js';
import { EXITS } from '../datos/distritos.js';
import { at, byId } from '../datos/edificios.js';

/** Cada uno se lleva distinto: empuje, punta, agarre y giro. */
const FEEL = {
  autobus: { name: 'Autobús', push: 5.5, top: 21, grip: 5.4, turn: 0.95, idle: 34 },
  taxi: { name: 'Taxi', push: 9.5, top: 29, grip: 7, turn: 0.98, idle: 60 }, 'sedan-plata': { name: 'Sedán', push: 10, top: 31, grip: 7.2, turn: 0.98, idle: 62 }, 'sedan-negro': { name: 'Sedán ejecutivo', push: 10.5, top: 32, grip: 7.4, turn: 0.95, idle: 58 }, 'familiar-gris': { name: 'Familiar', push: 9.5, top: 30, grip: 7, turn: 0.92, idle: 58 }, 'compacto-azul': { name: 'Compacto', push: 9, top: 28, grip: 7.4, turn: 1.06, idle: 70 }, 'compacto-rojo': { name: 'Compacto deportivo', push: 12, top: 34, grip: 8, turn: 1.08, idle: 74 }, 'suv-azul': { name: 'Todocamino', push: 9.5, top: 29, grip: 6.8, turn: 0.9, idle: 56 }, 'urbano-naranja': { name: 'Urbano', push: 8.5, top: 25, grip: 7.2, turn: 1.25, idle: 76 }, 'pickup-verde': { name: 'Camioneta', push: 9, top: 27, grip: 6.2, turn: 0.88, idle: 50 }, 'furgoneta-blanca': { name: 'Furgoneta', push: 7.5, top: 25, grip: 6, turn: 0.78, idle: 46 }, 'moto-reparto': { name: 'Moto de reparto', push: 14, top: 33, grip: 9, turn: 1.3, idle: 90 }, scooter: { name: 'Scooter', push: 9, top: 23, grip: 8.5, turn: 1.4, idle: 96 }, swat: { name: 'Blindado SWAT', push: 8, top: 26, grip: 6.6, turn: 0.72, idle: 36 },
  m2: { name: 'BMW M2 widebody', push: 13, top: 36, grip: 7.2, turn: 1, idle: 62 }, puro: { name: 'Ferrari Purosangue', push: 12.5, top: 38, grip: 8, turn: 0.9, idle: 78 },
  ferrari: { name: 'Ferrari 458 Spider', push: 15, top: 42, grip: 8.6, turn: 1.08, idle: 92 }, huida: { name: 'Purosangue edición juego', push: 14.5, top: 41, grip: 8.8, turn: 0.96, idle: 80 }, patrulla: { name: 'GT-R de policía', push: 14.5, top: 41, grip: 9, turn: 1, idle: 70 }, rolls: { name: 'Rolls-Royce Phantom', push: 9, top: 32, grip: 7.6, turn: 0.78, idle: 40 },
};
export const carName = (m) => FEEL[m].name;
/** Para la tienda: punta, aceleración, agarre y giro, de 0 a 100. */
export const carStats = (m) => { const f = FEEL[m], n = (v, a, z) => Math.round(Math.max(6, Math.min(100, ((v - a) / (z - a)) * 100))); return [['Velocidad', n(f.top, 14, 43)], ['Empuje', n(f.push, 3, 15.5)], ['Agarre', n(f.grip, 4, 9)], ['Giro', n(f.turn, 0.6, 1.3)]]; };
const fwd = (r) => [Math.sin(r.yaw), Math.cos(r.yaw)];
/** Lo que ocupa un coche parado: un rectángulo si está recto, tres bloques si quedó cruzado. */
function solidsOf(r) {
  const s = r.car.spec, a = Math.abs(Math.sin(r.yaw)), one = (x, z, w, d) => ({ x: x - w / 2, z: z - d / 2, w, d, h: 1.3, lv: 0, ride: r });
  if (a < 0.12) return [one(r.x, r.z, s.width, s.length)];
  if (a > 0.99) return [one(r.x, r.z, s.length, s.width)];
  const [fx, fz] = fwd(r), k = s.width * 0.86, n = Math.max(1, Math.ceil(s.length / k / 2 - 0.6)); return Array.from({ length: n * 2 + 1 }, (_, i) => i / n - 1).map((i) => one(r.x + fx * i * (s.length / 2 - k / 2), r.z + fz * i * (s.length / 2 - k / 2), k, k));
}
/** Coches aparcados, cada uno en su sitio al empezar. El primero de escape es el de tu garaje. */
export function parkAll() {
  let first = true;
  G.rides = PROPS.filter((p) => p.kind === 'car').map((p, slot) => {
    if (p.color !== undefined) { p.car.color(p.color); p.car.paintHex = p.color; }
    const car = p.car, r = { slot, car, x: p.x + p.w / 2, z: p.z + p.d / 2, yaw: p.yaw, mine: !!p.escape || p.in === 'hq', fixed: !!p.in && p.in !== 'hq', v: [0, 0], hp: 100, steer: 0 };
    if (p.escape && first) { first = false; r.own = true; }
    car.hidden = false; car.driver(false); car.lights(0); car.roll(1, 0); car.group.position.set(r.x, 0, r.z); car.group.rotation.y = r.yaw;
    r.solids = solidsOf(r); return r;
  });
  return G.rides.flatMap((r) => r.solids);
}
/** Deja un coche parado en un sitio, con lo que ocupa. */
/** Deja junto a la puerta del almacén el vehículo que elegiste en la tienda. */
export function bringRide(model, color) { const d = at(byId.acceso, 8.6, -4.7), o = world.carAt(model, color, d.x, d.z, Math.PI / 2); G.objects.push(o); const r = { car: o.userData.car, mine: true, v: [0, 0], hp: 100, steer: 0, solids: [] }; r.car.paintHex = color; G.rides.push(r); placeRide(r, d.x, d.z, Math.PI / 2); return r.solids; }
/** Aparta un coche de la plataforma del montacoches. */
export function nudge(r, d, b) { placeRide(r, b.cx + (r.x > b.cx ? -1 : 1) * 1.2, b.cz + d, d > 0 ? 0 : Math.PI / 2); addSolids(r.solids); }
export function placeRide(r, x, z, yaw) { Object.assign(r, { x, z, yaw, v: [0, 0], steer: 0, kmh: 0 }); r.car.hidden = false; r.car.driver(false); r.car.lights(0); r.car.roll(1, 0); r.car.group.position.set(x, 0, z); r.car.group.rotation.y = yaw; r.solids = solidsOf(r); }
/** Coche a un paso de ti y cuánto falta hasta su chapa. */
export function rideNear(reach = 1.15) {
  const p = G.p; let best = null, d = reach;
  for (const r of G.rides) {
    if (Math.abs(r.x - p.x) > 5 || Math.abs(r.z - p.z) > 5 || r.fixed) continue;
    const [fx, fz] = fwd(r), dx = p.x - r.x, dz = p.z - r.z, a = Math.max(0, Math.abs(dx * fx + dz * fz) - r.car.spec.length / 2), b = Math.max(0, Math.abs(dx * fz - dz * fx) - r.car.spec.width / 2), q = Math.hypot(a, b);
    if (q < d) { d = q; best = r; }
  }
  return best;
}
export function enter(r) {
  const p = G.p, all = [...p.pack, p.duffel].filter(Boolean);
  G.solids = G.solids.filter((s) => s.ride !== r); relist(); refresh(r.x, r.z);
  if (!r.mine) { r.mine = true; sfx('sirena'); noise(r, 22, true); say(`${carName(r.car.model)}: ahora es tuyo. También sirve para escapar.`, 4); }
  p.car = r; p.low = false; p.sprite.visible = p.shadow.visible = false; r.car.place = ''; if (r.car.man) { r.car.body.remove(r.car.man); r.car.man = null; } r.car.lights(2); r.car.driver(true, { cap: true, coat: 0x131318, hair: 0x0c0c10 }); r.on = 2; setView(r.yaw + Math.PI, 0.2); view.turned = -9;
  if (all.length) stash(all);
  sfx('puerta'); engine.start(FEEL[r.car.model].idle, r.car.model);
  if (!G.drove) { G.drove = true; say(touch ? 'Palanca para acelerar y girar. 🅿️ freno de mano.' : 'W acelera, S frena, Espacio freno de mano, F claxon, R radio, X luces, E bajar.', 7); }
}
/** Todo lo que llevas encima pasa al maletero. */
export function stash(all) {
  const p = G.p, sum = all.reduce((a, o) => a + o.value, 0);
  for (const o of all) G.safe.add(o.id);
  G.secured += sum; p.pack = []; p.duffel = null; sfx('botin'); say(`En el maletero: ${money(sum)}. Total ${money(G.secured)}.`, 4);
}
export function leave() {
  const p = G.p, r = p.car, [fx, fz] = fwd(r), w = r.car.spec.width / 2 + 0.62, l = r.car.spec.length / 2 + 0.7;
  r.v = [0, 0]; r.car.lights(r.on, false); r.car.roll(1, 0); r.car.driver(false); r.solids = solidsOf(r);
  const free = ([x, z]) => x > X0 + 0.6 && z > Z0 + 0.6 && x < X1 - 0.6 && z < Z1 - 0.6 && !G.near[0].in(x - 1, z - 1, x + 1, z + 1).some((s) => hits(s, x, z, 0.47)) && !r.solids.some((s) => hits(s, x, z, 0.46));
  const spot = [[fz * w, -fx * w], [-fz * w, fx * w], [-fx * l, -fz * l], [fx * l, fz * l]].map(([x, z]) => [r.x + x, r.z + z]).find(free);
  if (!spot) { say('Aquí no cabe la puerta. Mueve un poco el coche.', 2); return; }
  G.solids.push(...r.solids); relist(); for (const s of r.solids) block(s); G.paths.clear();
  p.car = null; [p.x, p.z] = spot; p.dx = fx; p.dz = fz; p.sprite.visible = p.shadow.visible = true; sfx('puerta'); engine.stop(); radio(0);
}
export function horn() {
  const c = G.p.car.patrol; if (c) { c.silent = !c.silent; if (!c.silent) sfx('sirena'); return; } if (G.time - (G.horn || -9) < 0.7) return; G.horn = G.time; sfx('claxon'); noise(G.p.car, 16, true); for (const n of G.npcs) if (n.civ && dist(n, G.p) < 7) n.hop = 0.3; }
export function headlights() { const r = G.p.car; r.on = r.on === 2 ? 0 : 2; r.car.lights(r.on, false); }

const SHORT = [-1.35, 0, 1.35], LONG = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2], halfOf = (t) => (t.car || t.unit).spec.length / 2;
/** Metros del jugador a la chapa de un coche del tráfico. */
const gap = (t) => { const o = t.o, a = o.rotation.y, s = t.car.spec, dx = G.p.x - o.position.x, dz = G.p.z - o.position.z, u = dx * Math.sin(a) + dz * Math.cos(a), v = dx * Math.cos(a) - dz * Math.sin(a); return Math.hypot(Math.max(0, Math.abs(u) - s.length / 2), Math.max(0, Math.abs(v) - s.width / 2)); };
const spots = (r) => { const s = r.car.spec, [fx, fz] = fwd(r), rad = s.width / 2 - 0.06, a = s.length / 2 - rad; return (s.length > 8 ? [a, a / 2, 0, -a / 2, -a] : [a, 0, -a]).map((o) => [o, rad]).map(([o, q]) => ({ x: r.x + fx * o, z: r.z + fz * o, o, q })); };
/** Empuja el coche fuera de un punto y le quita la velocidad contra él. */
function bump(r, nx, nz, deep, at, soft) {
  r.x += nx * deep; r.z += nz * deep;
  const into = r.v[0] * nx + r.v[1] * nz; if (into >= 0) return 0;
  r.v[0] -= into * nx * (1 + (soft ? 0.05 : 0.28)); r.v[1] -= into * nz * (1 + (soft ? 0.05 : 0.28));
  const [fx, fz] = fwd(r); r.swing = clamp((r.swing || 0) + (fz * nx - fx * nz) * Math.sign(at.o || 0.01) * -into * 0.05, -2, 2);
  return -into;
}
function crash(r, hit, x, z) {
  if (hit < 3 || G.time - (r.crash || -9) < 0.25) return;
  r.crash = G.time; r.hp = Math.max(0, r.hp - hit * 1.1); G.shake = Math.min(0.5, hit * 0.03); sfx(hit > 9 ? 'choque' : 'roce'); noise(r, 10 + hit); for (let i = 0; i < Math.min(8, hit); i++) puff(x, 0.5, z, 0.5, 0x9a94a8, 0.5);
}
export function drive(dt) {
  const p = G.p, r = p.car, f = FEEL[r.car.model], free = !G.panel;
  let gas = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, wheel = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  if (!free) gas = wheel = 0;
  gas = clamp(gas, -1, 1); wheel = clamp(wheel, -1, 1);
  const hand = free && (keys.Space || (touch && mouse.down)), [fx, fz] = fwd(r); // la derecha del coche es (-fz, fx)
  let along = r.v[0] * fx + r.v[1] * fz, side = -r.v[0] * fz + r.v[1] * fx;
  const dead = r.hp <= 0, was = along, kick = r.nitro && gas > 0 && (keys.ShiftLeft || keys.ShiftRight || (touch && Math.hypot(stick.x, stick.y) > 0.98)) && (r.tank ?? 1) > 0; r.tank = Math.max(0, Math.min(1, (r.tank ?? 1) + (kick ? -dt / 3.2 : dt / 9))); if (kick) { along += 15 * dt * Math.max(0, 1 - along / (f.top * 1.3)); puff(r.x - fx * r.car.spec.length * 0.52, 0.35, r.z - fz * r.car.spec.length * 0.52, 0.5, 0x6fb8ff, 0.5); }
  if (gas > 0) along += along < -0.3 ? 20 * dt : dead ? 0 : gas * f.push * (1 - Math.max(0, Math.min(1, along / f.top)) ** 1.6) * (hand ? 0.35 : 1) * dt;
  else if (gas < 0) along += along > 0.3 ? 21 * gas * dt : along > -8 && !dead ? gas * 7 * dt : 0;
  along -= along * (0.22 + (gas ? 0 : 0.5)) * dt; if (hand) along -= Math.sign(along) * Math.min(Math.abs(along), 7 * dt); if (!gas && Math.abs(along) < 0.25) along = 0;
  // volante: menos giro cuanto más rápido
  const max = (0.58 * f.turn) / (1 + Math.abs(along) * 0.055); r.steer += (wheel * max - r.steer) * Math.min(1, dt * 7);
  const slip = Math.abs(side), grip = hand ? 1.5 : f.grip * (slip > 4.5 ? 0.45 : 1) * (gas > 0.9 && Math.abs(wheel) > 0.8 && along > 11 ? 0.62 : 1); side *= Math.exp(-grip * dt);
  let spin = (along / (r.car.spec.length * 0.58)) * Math.tan(r.steer) * (hand ? 1.55 : 1); spin = clamp(spin, -2.5, 2.5) ; r.swing = (r.swing || 0) * Math.exp(-3.2 * dt); r.yaw -= (spin + r.swing) * dt;
  const [gx, gz] = fwd(r); // la velocidad conserva su rumbo: de ahí sale el derrape
  r.v = [fx * along - fz * side, fz * along + fx * side];
  const speed = Math.hypot(...r.v), R = 5 + speed * dt, solids = G.near[0].around(r, R), posts = world.posts.around(r, R), steps = Math.max(1, Math.ceil((speed * dt) / 0.25));
  for (let i = 0; i < steps; i++) {
    r.x += (r.v[0] * dt) / steps; r.z += (r.v[1] * dt) / steps;
    for (const c of spots(r)) {
      for (const s of solids) {
        if (s.x > c.x + c.q || s.x + s.w < c.x - c.q || s.z > c.z + c.q || s.z + s.d < c.z - c.q) continue;
        const px = clamp(c.x, s.x, s.x + s.w), pz = clamp(c.z, s.z, s.z + s.d); let nx = c.x - px, nz = c.z - pz; const d = Math.hypot(nx, nz);
        if (d >= c.q) continue;
        if (d < 1e-4) { const o = [[c.x - s.x, -1, 0], [s.x + s.w - c.x, 1, 0], [c.z - s.z, 0, -1], [s.z + s.d - c.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; crash(r, bump(r, o[1], o[2], o[0] + c.q, c), px, pz); continue; }
        nx /= d; nz /= d; crash(r, bump(r, nx, nz, c.q - d, c), px, pz);
      }
      for (const s of posts) { const nx = c.x - s.x, nz = c.z - s.z, d = Math.hypot(nx, nz), q = c.q + s.r; if (d < q && d > 0) crash(r, bump(r, nx / d, nz / d, q - d, c), s.x, s.z); }
      for (const t of [...G.traffic, ...G.cars]) { if (t.lost) continue; const o = (t.o || t.obj).position; const l = halfOf(t), w = l > 4 ? 1.25 : 0.95; if (Math.abs(o.x - c.x) > l + 3 || Math.abs(o.z - c.z) > l + 3) continue; const a = (t.o || t.obj).rotation.y, sx = Math.sin(a), sz = Math.cos(a); for (const k of l > 4 ? LONG : SHORT) { const nx = c.x - o.x - sx * k, nz = c.z - o.z - sz * k, d = Math.hypot(nx, nz); if (d < c.q + w && d > 0) { const hit = bump(r, nx / d, nz / d, c.q + w - d, c); crash(r, hit, c.x, c.z); if (hit > 2 && t.o) { t.stun = 5; t.car.lights(2, true); } } } }
      const cx = clamp(c.x, X0 + c.q, X1 - c.q), cz = clamp(c.z, Z0 + c.q, Z1 - c.q); if (cx !== c.x || cz !== c.z) { if (!leaving(r)) bump(r, Math.sign(cx - c.x), Math.sign(cz - c.z), Math.hypot(cx - c.x, cz - c.z), c, true); else return; }
    }
  }
  people(r, speed, gx, gz); world.kick(r, speed, dt);
  p.x = r.x; p.z = r.z; p.dx = gx; p.dz = gz; p.moving = speed > 1;
  const push = (along - was) / Math.max(dt, 1e-3); r.car.group.position.set(r.x, 0, r.z); r.car.group.rotation.y = r.yaw; r.car.roll(dt, along, -r.steer, -spin * along * 0.35 + side * 0.6, push); r.car.lights(r.on, (gas < 0 && along > 0.5) || hand);
  // goma quemada, humo y agua que levantan las ruedas
  const skid = clamp((slip - 2.2) / 5 + (hand && speed > 5 ? 0.3 : 0) + (gas > 0.9 && along < 5 && along > 0.2 ? 0.25 : 0), 0, 1);
  for (const w of r.car.spec.wheels.slice(2)) { const x = r.x + gx * w.z + gz * w.x, z = r.z + gz * w.z - gx * w.x; if (skid > 0.25) { mark(x, z, r.yaw); if (Math.random() < skid * 0.7) puff(x, 0.25, z, 0.9, 0xbdb8cc, 0.32 * skid); } else if (speed > 9 && Math.random() < 0.55) puff(x - gx * 0.5, 0.2, z - gz * 0.5, 0.55 + speed * 0.012, 0xaab4e0, 0.13); }
  if (r.hp < 35 && Math.random() < 0.25) puff(r.x + gx * 1.9, 1, r.z + gz * 1.9, 0.9, r.hp <= 0 ? 0x1a1a20 : 0x77747f, 0.4);
  r.kmh = Math.abs(along) * 4.6; r.gear = along < -0.3 ? 'R' : Math.abs(along) < 0.3 ? 'N' : Math.min(7, 1 + Math.floor(along / (f.top / 6.4)));
  const g = f.top / 6.4, rev = gas < 0 && along < 0 ? 0.3 : ((Math.abs(along) % g) / g) * 0.62 + 0.2 + (along < g ? 0.1 : 0.16); engine.set(dead ? 0 : rev, Math.abs(gas), skid);
  // la cámara vuelve detrás del coche si no la mueves
  if (performance.now() / 1000 - view.turned > 0.9 && speed > 2) { let d = r.yaw + Math.PI + (along < -2 ? Math.PI : 0) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); setView(yaw + d * Math.min(1, dt * 3.4), pitch + (0.17 - pitch) * Math.min(1, dt * 2)); }
}
/** Los peatones se apartan de un salto; quien te dispara se lleva el golpe. */
function people(r, speed, gx, gz) {
  for (const n of G.npcs) {
    if (n.lv || !alive(n) || Math.abs(n.x - r.x) > 9 || Math.abs(n.z - r.z) > 9) continue;
    const dx = n.x - r.x, dz = n.z - r.z, a = dx * gx + dz * gz, s = dx * gz - dz * gx, w = r.car.spec.width / 2, l = r.car.spec.length / 2, moving = r.v[0] * gx + r.v[1] * gz, ahead = a * Math.sign(moving || 1);
    if (n.civ) { if (speed > 3 && ahead > 0 && ahead < l + speed * 0.42 && Math.abs(s) < w + 0.8) { const q = (s < 0 ? -1 : 1) * 0.16; n.x += gz * q; n.z += -gx * q; n.hop = 0.3; n.dx = -gx; n.dz = -gz; if (n.state === 'idle' && !n.yelled) { n.yelled = true; if (G.p.mask) panic(n); } } continue; }
    if (speed > 4 && enemy(n) && Math.abs(a) < l + 0.35 && Math.abs(s) < w + 0.3) { n.state = 'dead'; n.asleep = true; n.x += gx * 1.2; n.z += gz * 1.2; r.v[0] *= 0.86; r.v[1] *= 0.86; sfx('golpe'); G.shake = 0.15; if (G.phase === 'sigilo') noise(r, 18, true); }
  }
}
/** Las calles siguen más allá del mapa: con el botín dentro, salir de la ciudad es escapar. */
function leaving(r) {
  const road = EXITS.some((e) => Math.abs(e.x - r.x) < 20 && Math.abs(e.z - r.z) < 6);
  if (road && G.secured && jobDone()) { end(true); return true; }
  if (G.time - (G.told || -9) > 4) { G.told = G.time; say(!road ? 'Por aquí no hay salida.' : G.secured ? 'Aún falta botín del contrato. No puedes irte todavía.' : 'Salida de la ciudad. Vuelve cuando lleves botín en el maletero.', 4); }
  return false;
}
/** Sacar a un conductor de su coche, parado en un semáforo o en un atasco. */
export function hijack(t) {
  const o = t.o.position, r = { car: t.car, x: o.x, z: o.z, yaw: t.o.rotation.y, mine: true, v: [0, 0], hp: 100, steer: 0, solids: [] }, [fx, fz] = fwd(r);
  G.traffic.splice(G.traffic.indexOf(t), 1); G.rides.push(r); const n = addNpc('civ1', o.x + fz * 1.7, o.z - fx * 1.7, { home: { x: o.x, z: o.z }, civ: true }); n.state = 'panic'; n.t = 7; sfx('grito'); enter(r);
}
/** Llevarte una patrulla vacía: sus agentes están a pie. El claxon pasa a ser la sirena. */
export function takePatrol(c) {
  const o = c.obj.position, r = { car: c.unit, x: o.x, z: o.z, yaw: c.obj.rotation.y, mine: true, patrol: c, v: [0, 0], hp: 100, steer: 0, solids: [] };
  G.cars.splice(G.cars.indexOf(c), 1); G.solids = G.solids.filter((s) => s.unit !== c); G.rides.push(r); enter(r);
}
export const patrolNear = () => G.cars.find((c) => c.parked && dist(c.obj.position, G.p) < 2.7);
export const trafficNear = () => G.traffic.find((t) => !t.lost && Math.abs(t.v) < 1.2 && gap(t) < 1.5);
/** Coches con la alarma sonando: parpadean. */
export function updateRides(dt) {
  for (const r of G.rides) if (r.patrol) flash(r.patrol); for (const r of G.rides) if (r.blink > 0) { r.blink -= dt; const on = r.blink > 0 && Math.floor(r.blink * 4) % 2; r.car.lights(on ? 2 : 0, !!on); if (on && !r.beep) sfx('claxon'); r.beep = on; } }
