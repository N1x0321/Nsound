// Guardar y continuar la partida: dónde estabas, qué llevabas, tus coches, el contrato y lo que ya has abierto.
import { byId } from '../datos/edificios.js';
import { G, mode, setView, yaw } from './estado.js';
import { world } from './escena.js';
import { alive, enemy, say } from './gente.js';
import { regrid, relist } from './mapa.js';
import { enter, placeRide } from './conducir.js';
import { money } from './util.js';
import { districtAt } from '../datos/ciudad.js';
import { SPAWN } from '../datos/refugio.js';

const KEY = 'nsound-golpe-partida', VERSION = 3;
/** Partidas de antes del búnker: se conserva todo y se sigue desde el nuevo refugio. */
const moved = (s) => ({ ...s, v: VERSION, place: 'Búnker Nsound', p: { ...s.p, x: SPAWN.x, z: SPAWN.z, lv: 0, b: 'hq', yaw: 0 }, rides: [], down: [], cams: [] });
export function stored() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s?.v === VERSION ? s : s?.v === 2 ? moved(s) : null; } catch { return null; } }
export function forget() { try { localStorage.removeItem(KEY); } catch { /* sin guardado */ } }
/** No se guarda en mitad de un tiroteo: así nunca se continúa en una trampa. */
export const canKeep = () => G && mode !== 'over' && G.phase === 'sigilo' && G.p.hp > 0 && !G.drill && !G.force && !G.npcs.some((n) => alive(n) && enemy(n) && n.state === 'combat');
export function keep(loud) {
  if (!canKeep()) { if (loud) say('Ahora no: espera a que pase el peligro.', 3); return false; }
  const p = G.p, set = (s) => [...s], rides = G.rides.filter((r) => r.mine).map((r) => ({ i: r.slot, model: r.car.model, color: r.car.paintHex, x: r.x, z: r.z, yaw: r.yaw, hp: r.hp, in: r === p.car, nitro: r.nitro }));
  const s = {
    v: VERSION, when: Date.now(), place: G.place || districtAt(p.x, p.z)?.name || 'La ciudad', jobName: G.job?.name || 'Modo libre', job: G.job?.id || null, loot: money(G.secured), time: G.time,
    p: { x: p.x, z: p.z, lv: p.lv, b: p.b, hp: p.hp, armor: p.armor, uniform: p.uniform, gun: p.gun, ammo: p.ammo, pack: p.pack.map((o) => o.id), duffel: p.duffel?.id || null, yaw },
    rides, secured: G.secured, kills: G.kills, penalty: G.penalty, codes: G.codes, steps: set(G.steps), cards: set(G.cards), hints: set(G.hints), solved: set(G.solved), radar: set(G.radar), used: set(G.used), open: G.open, hacked: G.hacked, notes: G.notes, rooms: G.rooms || {}, vault: !G.vaultDoor,
    done: G.loot.filter((l) => l.done).map((l) => l.id), down: G.npcs.map((n, i) => (n.kind === 'guard' && !alive(n) ? i : -1)).filter((i) => i >= 0), cams: G.cams.map((c, i) => (c.alive ? -1 : i)).filter((i) => i >= 0),
  };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { if (loud) say('Este navegador no deja guardar.', 3); return false; }
  if (loud) say('Partida guardada.', 3); return true;
}
/** Deja una partida recién creada como estaba la guardada. */
export function restore(s) {
  const p = G.p, loot = Object.fromEntries(G.loot.map((l) => [l.id, l])), set = (a) => new Set(a);
  Object.assign(G, { time: s.time, secured: s.secured, kills: s.kills, penalty: s.penalty, codes: s.codes, steps: set(s.steps), cards: set(s.cards), hints: set(s.hints), solved: set(s.solved), radar: set(s.radar), used: set(s.used), hacked: s.hacked, notes: s.notes, rooms: s.rooms, open: s.open }); world.devices.setCodes(G.codes);
  for (const id of s.done) { const l = loot[id]; if (!l) continue; l.done = true; l.icon.visible = l.ring.visible = false; if (world.loot[id]) world.loot[id].userData.gone = true; }
  for (const b of Object.keys(s.open)) if (world.devices.locks[b]) world.devices.locks[b].userData.gone = true; G.solids = G.solids.filter((q) => !(q.door && s.open[q.door]));
  if (s.vault && G.vaultDoor) { G.solids = G.solids.filter((q) => q !== G.vaultDoor); G.vaultDoor = null; world.vault.rotation.y = -1.9; }
  for (const i of s.down) { const n = G.npcs[i]; if (n?.kind === 'guard') { n.state = 'dead'; n.asleep = n.searched = n.found = true; } } for (const i of s.cams) { const c = G.cams[i]; if (c) { c.alive = false; c.cone.visible = false; } }
  let mine = null; for (const r of s.rides) { let q = r.i === undefined ? null : G.rides.find((v) => v.slot === r.i); if (!q) { const o = world.carAt(r.model, r.color, r.x, r.z, r.yaw); G.objects.push(o); q = { car: o.userData.car, v: [0, 0], steer: 0, solids: [] }; G.rides.push(q); } G.solids = G.solids.filter((v) => v.ride !== q); if (r.color !== undefined) q.car.color(r.color); Object.assign(q, { mine: true, hp: r.hp, nitro: r.nitro }); placeRide(q, r.x, r.z, r.yaw); G.solids.push(...q.solids); if (r.in) mine = q; }
  Object.assign(p, { x: s.p.x, z: s.p.z, lv: s.p.lv, b: s.p.b, hp: s.p.hp, armor: Math.min(p.maxArmor, s.p.armor), uniform: s.p.uniform, pack: s.p.pack.map((id) => loot[id]).filter(Boolean), duffel: loot[s.p.duffel] || null }); p.y = p.lv ? byId[p.b].ys[p.lv] : 0; s.p.ammo.forEach((a, i) => { if (p.ammo[i]) Object.assign(p.ammo[i], a); }); p.gun = Math.min(s.p.gun, p.guns.length - 1);
  relist(); regrid(); if (p.lv) world.floors.tick(p); else world.floors.near(p.x, p.z, 30); world.city.warm(p); setView(s.p.yaw, 0.16); if (mine) enter(mine); G.msgs = []; say(`Continúas en ${s.place}.`, 4); G.autoT = 30;
}
/** Autoguardado: cada medio minuto tranquilo. */
export function autoKeep(dt) { if ((G.autoT = (G.autoT ?? 30) - dt) > 0) return; G.autoT = keep(false) ? 30 : 5; }
