// Interiores de todas las plantas. La baja está siempre a la vista; las altas solo cuando estás en ellas.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { at, BUILDINGS, partOf, rectOf } from '../datos/edificios.js';
import { furnitureOf } from '../datos/interiores.js';
import { buildWalls } from '../datos/muros.js';
import { PLANS } from '../datos/planos.js';
import { reseed, TILE } from './texturas.js';
import { OBJ, local } from './objetos/index.js';
import { glassMat } from './objetos/salon.js';
import { windows } from './ventanas.js';
import { dress, groundShade } from './ambiente.js';
import { buildDoors } from './puertas.js';
import { scrap } from './kit.js';
import { fit } from '../motor/equipo.js';

const turn = (b) => (b.f === 's' ? 0 : Math.PI);
function furnish(k, g, b, lv, carAt, r) {
  const list = furnitureOf(b, lv).filter((o) => o.r === r); groundShade(k, b, lv, list);
  for (const o of list) {
    const p = at(b, ...o.at), make = OBJ[o.kind]; if (!make) continue;
    make(local(k, g, p.x, b.ys[lv] + (o.hang || 0), p.z, turn(b) + (o.rot * Math.PI) / 2, b.neon));
    if (o.kind === 'elevador' && !lv) { const c = carAt(b.id === 'medallo' ? 'puro' : 'm2', b.id === 'medallo' ? 0x9a1420 : 0xb9c0cc, p.x, p.z, turn(b) + (o.rot * Math.PI) / 2, undefined, { dry: true, lift: 1.42 }); if (c) c.userData.car.place = b.id; }
  }
}
/** El HQ tiene doble altura al fondo: se viste en dos tramos. */
const spans = (b, lv, room) => (b.id === 'hq' && !lv ? [{ ...room, d1: 8.6, skip: [2] }, { ...room, d0: 8.95, H: 6.25, skip: [3] }] : [room]);

/**
 * Cada planta se construye cuando hace falta: las bajas por habitaciones, según te acercas y una por fotograma;
 * las altas enteras al llegar en ascensor, mientras la pantalla está en negro.
 */
export function buildFloors(k, carAt, devices) {
  const ready = new Set(), hooks = { furnished: null }, settle = (b, lv) => { const key = b.id + lv; if (!b.far || ready.has(key)) return; ready.add(key); hooks.furnished?.(furnitureOf(b, lv).filter((o) => o.h)); };
  const walls = buildWalls(), floors = new Map(), doors = [], lit = new Set(), parked = new Set(), once = (b, lv, ...a) => { const key = b.id + lv; if (parked.has(key)) return null; parked.add(key); return carAt(...a); };
  /** Las luces de una habitación se apuntan solo la primera vez que se construye. */
  const quiet = (key, f) => { reseed(key); k.state.mute = lit.has(key); f(); k.state.mute = false; lit.add(key); };
  const room = (b, lv, i, parent) => quiet(`${b.id}${lv}-${i}`, () => k.zone((g) => { const r = PLANS[b.id][lv].rooms[i]; for (const q of spans(b, lv, r)) dress(k, g, b, lv, q); furnish(k, g, b, lv, (...a) => once(b, lv, ...a), i); }, parent));
  /** Lo que hay que hacer para tener lista una planta baja, paso a paso. */
  const jobs = (f) => [() => quiet(f.b.id + 0, () => { settle(f.b, 0); if (f.b.far) devices.add(f.b.id, 0, f.g); k.zone(() => partitions(k, f.b, 0, walls), f.g); doors.push(...buildDoors(k, f.g, f.b.id, 0)); }), ...PLANS[f.b.id][0].rooms.map((_, i) => () => room(f.b, 0, i, f.g))];
  const fresh = (f) => { f.g = new THREE.Group(); f.g.userData.merged = true; f.g.visible = false; k.scene.add(f.g); f.todo = jobs(f); };
  for (const b of BUILDINGS) {
    const r = rectOf(b, -b.hw, b.hw, 0, b.d), f = { b, lv: 0, x: r.x + r.w / 2, z: r.z + r.d / 2, size: Math.hypot(r.w, r.d) / 2 }; fresh(f); floors.set(b.id + 0, f);
  }
  const upper = (b, lv) => {
    const g = new THREE.Group(); g.userData.merged = true; k.scene.add(g); settle(b, lv); if (b.far) devices.add(b.id, lv, g);
    quiet(b.id + lv, () => k.zone((group) => shell(k, group, b, lv, walls), g)); PLANS[b.id][lv].rooms.forEach((_, i) => room(b, lv, i, g)); doors.push(...buildDoors(k, g, b.id, lv));
    const f = { g, b, lv, used: 0 }; floors.set(b.id + lv, f); return f;
  };
  /** Suelta una planta: sus mallas, sus puertas y su ascensor. Se vuelve a hacer igual cuando haga falta. */
  const free = (f) => { scrap(f.g); for (let i = doors.length - 1; i >= 0; i--) if (doors[i].b === f.b.id && doors[i].lv === f.lv) doors.splice(i, 1); if (f.b.far) devices.forget(f.b.id, f.lv); if (f.lv) floors.delete(f.b.id + f.lv); else fresh(f); };
  // de lejos basta con el cristal: detrás se ve una sala simulada
  for (const b of BUILDINGS) if (b.open || b.far) { const o = at(b, b.villa ? -5.4 : 0, b.id === 'bodega' ? 0.6 : 0.5), m = windows(b.villa ? 11.4 : b.open * 2, TALL - 0.5, { rw: 4.2, rh: TALL - 0.5, depth: 6, kind: ['after', 'casino'].includes(b.id) ? 2 : 3, seed: b.cx }); m.position.set(o.x, (TALL - 0.5) / 2 + 0.3, o.z); m.rotation.y = turn(b); m.userData.merged = true; k.scene.add(m); floors.get(b.id + 0).sham = m; }
  let now = null, clock = 0, tidy = 0;
  return {
    doors, ready, hooks, pending: 0,
    /** En los charcos de la calle no hace falta repetir los interiores. */
    mirror(on, p) { for (const f of floors.values()) if (!f.lv && f.b.id !== p.b) { if (on) { f.was = f.g.visible; f.g.visible = false; if (f.sham && f.was) f.sham.visible = true; } else { f.g.visible = f.was; if (f.sham && f.was) f.sham.visible = false; } } },
    /** Lo que está a menos de tantos metros se construye ya (al cargar). */
    near(x, z, reach) { for (const f of floors.values()) if (!f.lv && Math.hypot(f.x - x, f.z - z) < reach) while (f.todo.length) f.todo.shift()(); },
    tick(p) {
      let best = null, d = fit.rooms; this.pending = 0;
      for (const f of floors.values()) { if (f.lv) continue; const e = Math.hypot(f.x - p.x, f.z - p.z); if (f.todo.length && e < fit.rooms) { this.pending += f.todo.length; if (e < d) { d = e; best = f; } } f.g.visible = !p.lv && !f.todo.length && e - f.size < (f.b.id === p.b ? 99 : Math.min(20, fit.rooms - f.size)); if (f.sham) f.sham.visible = !p.lv && !f.g.visible; }
      if (best) best.todo.shift()();
      if (++tidy > 40) { tidy = 0; for (const f of [...floors.values()]) if (!f.lv && f.todo.length < PLANS[f.b.id][0].rooms.length + 1 && f.b.id !== p.b && Math.hypot(f.x - p.x, f.z - p.z) > fit.roomsKeep) free(f); }
      const key = p.lv ? p.b + p.lv : ''; if (key === now) return; now = key; clock++;
      const here = key && (floors.get(key) || upper(BUILDINGS.find((b) => b.id === p.b), p.lv)); if (here) here.used = clock; for (const f of floors.values()) if (f.lv) f.g.visible = f === here;
      // de las plantas altas solo se guardan las últimas
      const tops = [...floors.values()].filter((f) => f.lv && f !== here).sort((a, b) => b.used - a.used); for (const f of tops.slice(Math.max(0, fit.uppers - 1))) free(f);
    },
  };
}
/** Caja de una planta alta: forjado, muros, tabique central y ventanal a la calle. */
function shell(k, group, b, lv, walls) {
  const y = b.ys[lv], ry = turn(b), w = b.in * 2, { part } = partOf(b, lv), on = (x, h, d, r = 0) => { const p = at(b, x, d); return k.mtx(p.x, y + h, p.z, ry + r); };
  k.box(w, 0.2, b.d, k.plain(0x2a2830, 0.9), on(0, -0.12, b.d / 2)); k.box(w, 0.1, b.d, k.plain(0x1b1a24, 0.9), on(0, TALL - 0.2, b.d / 2));
  const skin = k.plain(0x3a3842, 0.9); for (const s of [-1, 1]) k.box(0.3, TALL, b.d, skin, on(s * (b.in + 0.16), TALL / 2, b.d / 2)); k.box(w, TALL, 0.3, skin, on(0, TALL / 2, b.d - 0.28));
  for (const s of [-1, 1]) { const q = b.in - 0.94; k.box(q, TALL, 0.34, skin, on(s * (0.94 + q / 2), TALL / 2, part + 0.17)); }
  partitions(k, b, lv, walls);
  const frame = k.plain(0x17161f, 0.4, 0.6); k.box(w, 0.78, 0.3, k.stuff('yeso', 0x9a98a2, 0.9), on(0, 0.39, 0.35), 3); k.box(w, 0.4, 0.3, k.stuff('yeso', 0x9a98a2, 0.9), on(0, TALL - 0.5, 0.35), 3); k.box(w, 0.05, 0.5, k.stuff('marmol', 0xb8b4ac, 0.5), on(0, 0.8, 0.42), TILE.marmol); k.box(w, 0.1, 0.06, k.plain(0x8a8890, 0.7), on(0, 0.06, 0.53));
  const n = Math.round(w / 1.85); for (let i = 0; i <= n; i++) k.box(0.07, TALL - 1.1, 0.12, frame, on(-b.in + (i * w) / n, TALL / 2 + 0.06, 0.3)); for (const h of [0.86, 2.55, TALL - 0.72]) k.box(w, 0.06, 0.1, frame, on(0, h, 0.3));
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, TALL - 1.2, 0.015), glassMat()), q = at(b, 0, 0.3); pane.position.set(q.x, y + TALL / 2 + 0.06, q.z); group.add(pane);
  if (b.villa || b.id === 'torre' || lv === b.levels.length - 1) for (const s of [-1, 1]) for (const e of [0.36, 0.84]) { const c = at(b, s * b.in * e, 0.55); OBJ.cortinas(local(k, group, c.x, y, c.z, ry + Math.PI, b.neon)); }
}
/** Tabiques finos entre habitaciones (los huecos de las puertas los remata puertas.js). */
function partitions(k, b, lv, walls) { for (const w of walls) if (w.thin && w.b === b.id && (w.lv || 0) === lv) k.box(w.w, TALL - (lv ? 0.28 : 0), w.d, k.plain(0x4a4852, 0.9), k.mtx(w.x + w.w / 2, b.ys[lv] + (TALL - (lv ? 0.28 : 0)) / 2, w.z + w.d / 2)); }
