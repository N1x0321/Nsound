// Patrullas GT-R y oleadas.
import * as THREE from 'three';
import { H, ROADS, W } from '../datos/ciudad.js';
import { COP_SPAWNS } from '../datos/gente.js';
import { tex } from '../mundo/texturas.js';
import { CAR } from '../mundo/coches.js';
import { intensity, sfx } from './sonido.js';
import { rnd, clamp } from './util.js';
import { G } from './estado.js';
import { world } from './escena.js';
import { relist, block } from './mapa.js';
import { addNpc, alive, say } from './gente.js';

const barGeo = new THREE.BoxGeometry(0.55, 0.13, 0.26);
function decal() {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }), g = c.getContext('2d');
  g.fillStyle = '#1f4fc4'; g.fillRect(0, 20, 512, 88); g.fillStyle = '#ffd23e'; g.fillRect(0, 14, 512, 8); g.fillRect(0, 106, 512, 8); g.fillStyle = '#fff'; g.font = '700 74px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICÍA', 256, 66);
  return tex(c);
}
let decalMat = null;
/** Patrulla GT-R: entra por la calle más cercana, frena cerca y baja a los agentes. */
export function patrol(crew) {
  const p = G.p, rows = [...ROADS.h.map((r) => ({ along: 'x', c: r + 5, d: Math.abs(p.z - r - 5) })), ...ROADS.v.map((r) => ({ along: 'z', c: r + 5, d: Math.abs(p.x - r - 5) }))].sort((a, b) => a.d - b.d);
  const road = rows[0], max = road.along === 'x' ? W : H, me = road.along === 'x' ? p.x : p.z;
  let side = Math.random() < 0.5 ? -1 : 1, stop = me + side * rnd(11, 16);
  if (stop < 8 || stop > max - 8) { side = -side; stop = me + side * 13; }
  while (G.cars.some((c) => c.road === road.c && Math.abs(c.stop - stop) < 7)) stop += side * 7;
  stop = clamp(stop, 6, max - 6);
  const lane = road.c - side * (road.along === 'x' ? 1 : -1) * 1.7, from = side > 0 ? max + 25 : -25, dir = -side;
  const obj = world.carAt('gtr', 0xf2f4fa, 0, 0, road.along === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI);
  decalMat ||= new THREE.MeshBasicMaterial({ map: decal(), side: THREE.DoubleSide });
  const w = CAR.gtr.width / 2 + 0.01, hh = CAR.gtr.height;
  for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), decalMat); q.position.set(s * (w - 0.1), 0.72, -0.15); q.rotation.y = (s * Math.PI) / 2; obj.add(q); }
  const red = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0xff2030 })), blue = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x2f6bff }));
  red.position.set(-0.3, hh + 0.05, -0.25); blue.position.set(0.3, hh + 0.05, -0.25); obj.add(red, blue);
  const h1 = world.halo(-0.35, hh + 0.1, -0.25, 0xff2030, 3, obj), h2 = world.halo(0.35, hh + 0.1, -0.25, 0x2f6bff, 3, obj);
  for (const s of [-0.65, 0.65]) world.halo(s, 0.68, 2.3, 0xe8f0ff, 1.5, obj, 0.9);
  G.objects.push(obj);
  const car = { obj, red, blue, h1, h2, along: road.along, road: road.c, lane, pos: from, stop, dir, crew, v: 24, light: { x: 0, y: 2.2, z: 0, color: new THREE.Color(0x4f7bff), power: 40 } };
  G.cars.push(car); G.lights.push(car.light); sfx('sirena');
}
export function updateCars(dt) {
  for (const c of G.cars) {
    const left = (c.stop - c.pos) * c.dir, p = G.p;
    if (!c.parked) {
      const ahead = ((c.along === 'x' ? p.x : p.z) - c.pos) * c.dir, aside = Math.abs((c.along === 'x' ? p.z : p.x) - c.lane);
      if (ahead > 0 && ahead < 6 && aside < 2) c.stop = c.pos + c.dir * 0.5;
      const v = Math.min(24, 2 + left * 1.7); c.pos += c.dir * Math.max(0, v) * dt;
      if (left < 0.4) {
        c.parked = true;
        const r = c.along === 'x' ? { x: c.pos - 2.3, z: c.lane - 1, w: 4.6, d: 2 } : { x: c.lane - 1, z: c.pos - 2.3, w: 2, d: 4.6 };
        G.solids.push({ ...r, h: 1.4, lv: 0 }); relist(); block(r); G.paths.clear();
        c.crew.forEach((kind, i) => { const s = i % 2 ? 1 : -1, b = (i >> 1) * 1.2 - 0.6; addNpc(kind, c.along === 'x' ? c.pos + b : c.lane + s * 1.8, c.along === 'x' ? c.lane + s * 1.8 : c.pos + b, { state: 'combat' }); });
      }
    }
    c.obj.position.set(c.along === 'x' ? c.pos : c.lane, 0, c.along === 'x' ? c.lane : c.pos);
    const on = Math.floor(G.time * 7) % 2; c.red.material.color.setHex(on ? 0xff2030 : 0x3a060a).multiplyScalar(on ? 2 : 1); c.blue.material.color.setHex(on ? 0x08103a : 0x2f6bff).multiplyScalar(on ? 1 : 2.2);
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
