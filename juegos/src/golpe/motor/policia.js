// Patrullas GT-R y oleadas.
import * as THREE from 'three';
import { STREETS } from '../datos/ciudad.js';
import { spotNear } from './calles.js';
import { CAR } from '../mundo/coches/index.js';
import { intensity, sfx } from './sonido.js';
import { rnd, clamp } from './util.js';
import { G } from './estado.js';
import { world } from './escena.js';
import { relist, block } from './mapa.js';
import { addNpc, alive, say } from './gente.js';
import { ARMOR, PATROL } from '../datos/coches.js';

/** Destellos alternos de la barra de luces, también sobre el asfalto. */
export function flash(c) {
  const on = Math.floor(G.time * 7) % 2, off = c.silent; c.unit.sirens(off ? 0.05 : on ? 3.4 : 0.05, off ? 0.05 : on ? 0.05 : 3.8);
  c.halos.forEach((h, i) => { h.material.opacity = !off && on !== i ? 0.9 : 0; }); c.light.power = off ? 0 : 40; c.light.x = c.obj.position.x; c.light.z = c.obj.position.z; c.light.color.setHex(on ? 0xff3040 : 0x3f70ff);
}
/** Patrulla GT-R: entra por la calle más cercana, frena cerca y baja a los agentes. */
export function patrol(crew) {
  const p = G.p, rows = [...STREETS.h.map((q) => ({ along: 'x', q })), ...STREETS.v.map((q) => ({ along: 'z', q }))].map((r) => { const me = r.along === 'x' ? p.x : p.z, off = Math.max(0, r.q.a - me, me - r.q.b); return { ...r, me, c: r.q.p + 5, d: Math.abs((r.along === 'x' ? p.z : p.x) - r.q.p - 5) + off * 2 }; }).sort((a, b) => a.d - b.d);
  const road = rows[0], me = clamp(road.me, road.q.a + 8, road.q.b - 8), room = (s) => (s > 0 ? road.q.b - me : me - road.q.a);
  let side = Math.random() < 0.5 ? -1 : 1; if (room(side) < 40) side = -side; let stop = me + side * rnd(11, 16);
  while (G.cars.some((c) => c.road === road.c && Math.abs(c.stop - stop) < 7)) stop += side * 7;
  stop = clamp(stop, road.q.a + 6, road.q.b - 6);
  const lane = road.c - side * (road.along === 'x' ? 1 : -1) * 1.7, from = clamp(me + side * 115, road.q.a + 2, road.q.b - 2), dir = -side;
  const model = crew.includes('swat') ? ARMOR : PATROL, obj = world.carAt(model, undefined, 0, 0, road.along === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI, undefined, { plate: 'PON' }), unit = obj.userData.car; unit.lights(2); unit.driver(true, { coat: 0x1a2740 });
  const halos = CAR[model].sirens.map(([x, y, z], i) => world.halo(x, y + 0.03, z, i ? 0x2f6bff : 0xff2030, 2.8, unit.body));
  G.objects.push(obj);
  const car = { obj, unit, halos, along: road.along, road: road.c, lane, pos: from, stop, dir, crew, v: 24, light: { x: 0, y: 2.2, z: 0, color: new THREE.Color(0x4f7bff), power: 40 } };
  G.cars.push(car); G.lights.push(car.light); sfx('sirena');
}
export function updateCars(dt) {
  for (const c of G.cars) {
    const left = (c.stop - c.pos) * c.dir, p = G.p;
    if (!c.parked) {
      const ahead = ((c.along === 'x' ? p.x : p.z) - c.pos) * c.dir, aside = Math.abs((c.along === 'x' ? p.z : p.x) - c.lane);
      if (ahead > 0 && ahead < 6 && aside < 2) c.stop = c.pos + c.dir * 0.5;
      const v = Math.min(24, 2 + left * 1.7); c.unit.roll(dt, v, 0, 0, v < (c.was || 24) ? -12 : 0); c.unit.lights(2, v < (c.was || 24) - 0.01); c.was = v; c.pos += c.dir * Math.max(0, v) * dt;
      if (left < 0.4) {
        c.parked = true; c.unit.lights(2, true); c.unit.driver(false);
        const r = c.along === 'x' ? { x: c.pos - 2.3, z: c.lane - 1, w: 4.6, d: 2 } : { x: c.lane - 1, z: c.pos - 2.3, w: 2, d: 4.6 };
        G.solids.push({ ...r, h: 1.4, lv: 0, unit: c }); relist(); block(r); G.paths.clear();
        c.crew.forEach((kind, i) => { const s = i % 2 ? 1 : -1, b = (i >> 1) * 1.2 - 0.6; addNpc(kind, c.along === 'x' ? c.pos + b : c.lane + s * 1.8, c.along === 'x' ? c.lane + s * 1.8 : c.pos + b, { state: 'combat' }); });
      }
    }
    c.obj.position.set(c.along === 'x' ? c.pos : c.lane, 0, c.along === 'x' ? c.lane : c.pos);
    flash(c);
  }
}
export function updatePolice(dt) {
  if (G.phase === 'sigilo') return;
  G.waveT -= dt;
  if (G.waveT > 0) return;
  G.phase = 'asalto'; G.wave++; G.waveT = 28;
  intensity(2);
  say(`Oleada ${G.wave}: llegan las patrullas.`, 3);
  let n = Math.min(14 - G.npcs.filter((o) => alive(o) && (o.kind === 'cop' || o.kind === 'swat')).length, 2 + G.wave);
  const kinds = Array.from({ length: Math.max(0, n) }, (_, i) => (G.wave >= 3 && i % 3 === 0 ? 'swat' : 'cop'));
  while (kinds.length && G.cars.length < 7) patrol(kinds.splice(0, 3));
  if (kinds.length) { const q = spotNear(G.p, 34, 75) || { x: G.p.x + 40, z: G.p.z }, { x, z } = q; kinds.forEach((k, i) => addNpc(k, x + (i - 1) * 0.9, z, { state: 'combat' })); }
}
