// Patrullas GT-R y oleadas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { H, ROADS, W } from '../datos/ciudad.js';
import { COP_SPAWNS } from '../datos/gente.js';
import { CAR, policeLivery } from '../mundo/coches/index.js';
import { intensity, sfx } from './sonido.js';
import { rnd, clamp } from './util.js';
import { G } from './estado.js';
import { world } from './escena.js';
import { relist, block } from './mapa.js';
import { addNpc, alive, say } from './gente.js';
import { PATROL } from '../datos/coches.js';

let livery = null;
const metal = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.35, metalness: 0.7 }), pod = new RoundedBoxGeometry(0.5, 0.11, 0.24, 3, 0.045);
/** Barra de luces sobre el techo, con sus soportes. */
function lightBar(car) {
  const g = new THREE.Group(), y = car.spec.height + 0.02, side = (s, color) => { const m = new THREE.Mesh(pod, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.12, transparent: true, opacity: 0.9 })); m.position.set(s * 0.33, 0.07, 0); g.add(m); return m.material; };
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.05, 0.27, 2, 0.02), metal), mid = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.1, 0.22, 2, 0.03), metal); mid.position.y = 0.065; g.add(base, mid);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.12), metal); leg.position.set(s * 0.5, -0.06, 0); g.add(leg); }
  g.position.set(0, y + 0.02, -0.2); car.body.add(g);
  return [side(-1, 0xff1428), side(1, 0x1f55ff)];
}
/** Patrulla GT-R: entra por la calle más cercana, frena cerca y baja a los agentes. */
export function patrol(crew) {
  const p = G.p, rows = [...ROADS.h.map((r) => ({ along: 'x', c: r + 5, d: Math.abs(p.z - r - 5) })), ...ROADS.v.map((r) => ({ along: 'z', c: r + 5, d: Math.abs(p.x - r - 5) }))].sort((a, b) => a.d - b.d);
  const road = rows[0], max = road.along === 'x' ? W : H, me = road.along === 'x' ? p.x : p.z;
  let side = Math.random() < 0.5 ? -1 : 1, stop = me + side * rnd(11, 16);
  if (stop < 8 || stop > max - 8) { side = -side; stop = me + side * 13; }
  while (G.cars.some((c) => c.road === road.c && Math.abs(c.stop - stop) < 7)) stop += side * 7;
  stop = clamp(stop, 6, max - 6);
  const lane = road.c - side * (road.along === 'x' ? 1 : -1) * 1.7, from = side > 0 ? max + 25 : -25, dir = -side;
  const obj = world.carAt(PATROL, 0xa9afbb, 0, 0, road.along === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI, undefined, { livery: (livery ||= policeLivery()), plate: 'PON' });
  const unit = obj.userData.car, [red, blue] = lightBar(unit), hh = CAR[PATROL].height; unit.lights(2);
  const h1 = world.halo(-0.33, hh + 0.1, -0.2, 0xff2030, 3, unit.body), h2 = world.halo(0.33, hh + 0.1, -0.2, 0x2f6bff, 3, unit.body);
  G.objects.push(obj);
  const car = { obj, unit, red, blue, h1, h2, along: road.along, road: road.c, lane, pos: from, stop, dir, crew, v: 24, light: { x: 0, y: 2.2, z: 0, color: new THREE.Color(0x4f7bff), power: 40 } };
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
        c.parked = true; c.unit.lights(2, true);
        const r = c.along === 'x' ? { x: c.pos - 2.3, z: c.lane - 1, w: 4.6, d: 2 } : { x: c.lane - 1, z: c.pos - 2.3, w: 2, d: 4.6 };
        G.solids.push({ ...r, h: 1.4, lv: 0 }); relist(); block(r); G.paths.clear();
        c.crew.forEach((kind, i) => { const s = i % 2 ? 1 : -1, b = (i >> 1) * 1.2 - 0.6; addNpc(kind, c.along === 'x' ? c.pos + b : c.lane + s * 1.8, c.along === 'x' ? c.lane + s * 1.8 : c.pos + b, { state: 'combat' }); });
      }
    }
    c.obj.position.set(c.along === 'x' ? c.pos : c.lane, 0, c.along === 'x' ? c.lane : c.pos);
    const on = Math.floor(G.time * 7) % 2; c.red.emissiveIntensity = on ? 3.2 : 0.05; c.blue.emissiveIntensity = on ? 0.05 : 3.6;
    c.h1.material.opacity = on ? 0.9 : 0; c.h2.material.opacity = on ? 0 : 0.9; c.light.x = c.obj.position.x; c.light.z = c.obj.position.z; c.light.color.setHex(on ? 0xff3040 : 0x3f70ff);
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
  if (kinds.length) { const far = COP_SPAWNS.filter(([x, z]) => Math.hypot(x - G.p.x, z - G.p.z) > 30), [x, z] = far[(Math.random() * far.length) | 0]; kinds.forEach((k, i) => addNpc(k, x + (i - 1) * 0.9, z, { state: 'combat' })); }
}
