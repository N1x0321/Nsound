// Empieza, avanza y termina una partida.
import * as THREE from 'three';
import { districtAt, TALL } from '../datos/ciudad.js';
import { rectOf, BUILDINGS, byId, buildingAt } from '../datos/edificios.js';
import { PROPS } from '../datos/muebles.js';
import { PETS, SPAWN } from '../datos/refugio.js';
import { OBJECTIVES } from '../datos/botin.js';
import { GUARDS, CAMERAS } from '../datos/gente.js';
import { WEAPONS } from '../datos/armas.js';
import { bags } from '../personajes/equipo.js';
import { inside, move, flow } from './reglas.js';
import { intensity, stopSound } from './sonido.js';
import { touch } from './util.js';
import { G, mode, yaw, keys, mouse, stick, setGame, setMode, setView } from './estado.js';
import { save, change, has } from './guardado.js';
import { publish } from './avisos.js';
import { scene, world } from './escena.js';
import { billboard, shadow } from './figuras.js';
import { relist, near, floorY, regrid, addSolids } from './mapa.js';
import { addNpc, alive, say, updateNpc, updateCams, noise } from './gente.js';
import { tracers, gunOf, fire } from './tiros.js';
import { updateCars, updatePolice } from './policia.js';
import { updateDog } from './perros.js';
import { interaction, updateDrill } from './acciones.js';
import { STREET_SOLIDS } from '../datos/calle.js';
import { FURNITURE, furnitureOf } from '../datos/interiores.js';
import { CITY_SOLIDS } from '../datos/distritos.js';
import { GARDENS } from '../datos/villas.js';
import { LOCKS } from '../datos/seguridad.js';
import { contract, stars, updateJob } from './contrato.js';
import { makeCodes, updateDevices, updateForce, updateTask } from './entorno.js';
import { populate, updateLife } from './vida.js';
import { drive, parkAll, updateRides, bringRide } from './conducir.js';
import { updateEffects } from './efectos.js';
import { updateErrands } from './encargos.js';
import { updateGps } from './gps.js';
import { autoKeep, forget } from './memoria.js';
import { PLACES } from '../datos/lugares.js';
import { tex } from '../mundo/texturas.js';
import { roomAt } from '../datos/planos.js';
import { updateHoist } from './montacoches.js';
import { RIDES } from '../datos/tienda.js';

const ROOM = { refugio: 'Garaje', montacoches: 'Montacoches', servidores: 'Servidores', taller: 'Taller', planes: 'Sala de planes', gaming: 'Sala de juegos', camarote: 'Camarote', arsenal: 'Arsenal', vestuariochico: 'Vestuario', loft: 'Cocina' };
const icons = {};
function lootIcon(need, big) {
  const key = need + big;
  if (icons[key]) return icons[key];
  const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }), g = c.getContext('2d'), col = { vitrina: '#3ddc84', caja: '#ffd23e', taladro: '#3fe0ff', coger: '#ff5fd0' }[need];
  g.beginPath(); g.arc(80, 80, 72, 0, 7); g.fillStyle = 'rgba(10,9,20,.9)'; g.fill(); g.strokeStyle = col; g.lineWidth = 8; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  const img = bags[big ? 'bolso' : 'mochila'];
  if (need === 'taladro') { g.fillStyle = col; g.fillRect(38, 62, 62, 30); g.fillRect(52, 92, 20, 34); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(100, 66); g.lineTo(134, 77); g.lineTo(100, 88); g.fill(); } else { const h = big ? 72 : 100, w = (img.width / img.height) * h; g.drawImage(img, 80 - w / 2, 80 - h / 2, w, h); }
  return (icons[key] = c);
}

const LOCKED = (b) => { const l = LOCKS.find((q) => q.b === b.id); return { ...rectOf(b, l.at[0] - l.hw, l.at[0] + l.hw, b.part, b.part + 0.35), h: TALL, door: b.id }; };
/** fresh: partida nueva de verdad (no una guardada ni el inicio): tu vehículo te espera en la puerta. */
export function newGame(jobId = null, { fresh = true, lobby = false } = {}) {
  if (G) { for (const o of G.objects) scene.remove(o); for (const t of tracers.splice(0)) scene.remove(t.line); }
  const objects = [], own = (o) => { objects.push(o); return o; }, job = jobId ? contract(jobId) : null;
  const max = has('chaleco') ? 160 : 100;
  const vaultDoor = { ...rectOf(byId.banco, -1.5, 1.5, 9, 9.35), h: TALL };
  world.vault.rotation.y = 0; world.vault.position.x = byId.banco.cx;
  const solids = [...world.walls, ...CITY_SOLIDS, ...GARDENS.flatMap((g) => g.solids), ...PROPS.filter((q) => q.kind !== 'car'), ...FURNITURE.filter((f) => f.h), ...BUILDINGS.filter((b) => b.far).flatMap((b) => b.levels.flatMap((_, lv) => (world.floors.ready.has(b.id + lv) ? furnitureOf(b, lv).filter((o) => o.h) : []))), ...STREET_SOLIDS, vaultDoor, ...LOCKS.map((l) => LOCKED(byId[l.b]))];
  const guns = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].price || has(k));
  setGame({
    objects, solids, vaultDoor, field: null, fieldT: 0, paths: new Map(), codes: makeCodes(), job, steps: new Set(),
    rides: [], shake: 0,
    p: { car: null, x: SPAWN.x, z: SPAWN.z, y: 0, lv: 0, b: 'hq', dx: 0, dz: -1, hp: 100, armor: max, maxArmor: max, mask: false, uniform: false, low: false, pack: [], duffel: null, gun: 0, guns, ammo: guns.map((k) => ({ mag: WEAPONS[k].mag, res: WEAPONS[k].reserve })), cool: 0, reload: 0, walk: 0, hurt: 9, shot: 9 },
    npcs: [], dogs: [], cams: [], loot: [], cars: [], traffic: [], drill: null, force: null, task: null, panel: null, phase: 'sigilo', wave: 0, waveT: 0, time: 0, acted: -9, place: '', secured: 0, kills: 0, penalty: 0, hold: 0, holdAlt: 0, shout: 0, msgs: [], lights: [], fade: 0,
    cards: new Set(), hints: new Set(), solved: new Set(), radar: new Set(), used: new Set(), safe: new Set(), honk: new Set(), open: {}, cut: {}, music: {}, hacked: {}, notes: [], rooms: {}, errand: null, way: null,
  });
  G.lobby = lobby; G.solids.push(...parkAll()); if (fresh && !lobby && RIDES[save.ride]) { const q = RIDES[save.ride]; G.solids.push(...bringRide(q.model, q.color)); } relist(); regrid(); world.resetLoose(); world.floors.hooks.furnished = addSolids;
  world.devices.setCodes(G.codes);
  for (const g of [...Object.values(world.loot), ...Object.values(world.devices.locks)]) g.userData.gone = false;
  G.p.sprite = own(billboard()); G.p.shadow = own(shadow(1.1));
  GUARDS.forEach(({ pts, lv }) => addNpc('guard', pts[0][0], pts[0][1], { route: pts, leg: 1, lv, b: buildingAt(pts[0][0], pts[0][1])?.id }));
  // el local del contrato está más vigilado
  if (job) GUARDS.filter(({ pts, lv }) => buildingAt(pts[0][0], pts[0][1])?.id === job.b && lv < 2).slice(0, 2).forEach(({ pts, lv }) => { const back = [...pts].reverse(); addNpc('guard', back[0][0], back[0][1], { route: back, leg: 1, lv, b: job.b }); });
  populate();
  ['beagle', 'jack'].forEach((kind, i) => G.dogs.push({ kind, lv: 0, bed: PETS.beds[i], bowl: PETS.bowls[i], x: SPAWN.x + (i ? 1.1 : -1.1), z: SPAWN.z + 1.6, dx: 0, dz: 1, walk: 0, plan: 'saluda', t: 5, pose: 11, sprite: own(billboard()), shadow: own(shadow(0.75)) }));
  for (const c of CAMERAS) {
    const y = floorY(c.b, c.lv), body = own(new THREE.Group()); body.position.set(c.x, y + 3.1, c.z); scene.add(body);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, roughness: 0.4 })), led = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xff2b3a })); led.position.set(0.28, 0.02, 0); body.add(shell, led);
    const cone = own(new THREE.Mesh(new THREE.CircleGeometry(10, 24, -0.5, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3fe0ff, transparent: true, opacity: 0.1, depthWrite: false }))); cone.position.set(c.x, y + 0.05, c.z); scene.add(cone);
    G.cams.push({ ...c, lv: c.lv || 0, base: c.a, body, cone, led, alive: true, see: 0 });
  }
  for (const o of OBJECTIVES) {
    const y = floorY(o.b, o.lv), goal = job?.goals.includes(o.id);
    const icon = own(new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = lootIcon(o.need, o.big); return (c.tex ||= tex(c)); })(), depthWrite: false }))); icon.scale.setScalar(goal ? 0.62 : 0.42); icon.position.set(o.x, y + 1.9, o.z); scene.add(icon);
    const ring = own(new THREE.Mesh(new THREE.RingGeometry(0.7, 0.78, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: goal ? 0x3ddc84 : 0xffd23e, transparent: true, opacity: 0.85, depthWrite: false }))); ring.position.set(o.x, y + 0.05, o.z); scene.add(ring);
    G.loot.push({ ...o, y, goal, icon, ring, done: false });
  }
  G.flash = own(world.halo(0, -5, 0, 0xffd28a, 1.1, scene, 0));
  setView(0, 0.16); intensity(0);
  say('Tus perros se quedan en el búnker, a salvo y con comida y agua.', 6);
  say(job ? `${job.name}: ve a ${byId[job.b].name}. Está marcado en el mapa.` : 'Modo libre: sube por el montacoches y la ciudad es tuya.', 8);
}

/** Al cambiar de barrio, su nombre sale en grande. */
function zone(dt) { const p = G.p; G.zoneT = Math.max(0, (G.zoneT || 0) - dt); if (p.lv) return; const d = districtAt(p.x, p.z); if (d && d.name !== G.zone?.name) { G.zone = d; G.zoneT = 4.2; } }
export function update(dt) {
  const p = G.p;
  G.time += dt;
  p.boost = Math.max(0, (p.boost || 0) - dt); p.fresh = Math.max(0, (p.fresh || 0) - dt); updateErrands(dt); updateGps(dt); autoKeep(dt); zone(dt);
  p.cool -= dt; p.hurt += dt; p.shot += dt; G.shout -= dt; G.fade = Math.max(0, G.fade - dt * 1.6);
  const free = !G.panel && !G.hoist; updateHoist(dt);
  if (keys.KeyQ || keys.KeyC) setView(yaw + ((keys.KeyQ ? 1 : 0) - (keys.KeyC ? 1 : 0)) * dt * 2.2);
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const m = free ? Math.hypot(mx, my) : 0;
  p.moving = m > 0.15;
  if (p.car) { if (!G.hoist) drive(dt); if (mode !== 'play') return; } else if (p.moving) {
    mx /= Math.max(1, m); my /= Math.max(1, m);
    const dx = -Math.sin(yaw) * my + Math.cos(yaw) * mx, dz = -Math.cos(yaw) * my - Math.sin(yaw) * mx, run = keys.ShiftLeft || keys.ShiftRight || (touch && m > 0.95);
    let speed = p.low ? 2.3 : run ? 7.4 * (1 + 0.05 * (save.fit || 0)) * (p.boost > 0 ? 1.25 : 1) : 4.4;
    if (p.duffel) speed *= has('mochila') ? 0.82 : 0.64; else if (p.pack.length) speed *= 0.95;
    move(near(p), p, dx * speed * dt, dz * speed * dt);
    p.walk += dt * speed * 2.1;
    if (p.shot > 0.5) { p.dx = dx; p.dz = dz; }
    // correr dentro de un local se oye
    if (run && !p.low && G.indoor && (G.steps2 = (G.steps2 || 0) - dt) < 0) { G.steps2 = 0.6; noise(p, has('zapatillas') ? 2.6 : 5.5); }
  }
  if (p.reload > 0 && (p.reload -= dt) <= 0) { const a = p.ammo[p.gun], n = Math.min(WEAPONS[gunOf(p)].mag - a.mag, a.res); a.mag += n; a.res -= n; }
  if (mouse.down && free && !p.car) { fire(); if (!WEAPONS[gunOf(p)].auto) mouse.down = touch; }
  if (p.hurt > 4 && p.armor < p.maxArmor) p.armor = Math.min(p.maxArmor, p.armor + dt * 14);

  G.fieldT -= dt;
  if (G.fieldT <= 0) {
    G.fieldT = 0.4; G.field = flow(G.grids[p.lv], p.x, p.z);
    if (!p.lv) { const b = buildingAt(p.x, p.z); p.b = b?.id || ''; G.indoor = !!b; G.place = b ? `${b.name} · ${b.bunker ? ROOM[roomAt('hq', 0, b.cx - p.x, p.z - b.cz)?.type] || 'Refugio' : b.levels[0]}` : BUILDINGS.find((q) => inside(rectOf(q, -q.hw, q.hw, -4, 0), p.x, p.z))?.name || PLACES.find((q) => q.area && inside(q.area, p.x, p.z))?.name || districtAt(p.x, p.z)?.name || 'Afueras'; } else { G.indoor = true; G.place = `${byId[p.b].name} · ${byId[p.b].levels[p.lv]}`; }
  }
  for (const n of [...G.npcs]) { updateNpc(n, dt); if (mode !== 'play') return; }
  updateCams(dt); updateDrill(dt); updateForce(dt); updateTask(dt); updateDevices(dt); updateCars(dt); updatePolice(dt); updateLife(dt); updateJob(dt); updateEffects(dt); updateRides(dt); G.shake = Math.max(0, G.shake - dt);
  if (G.npcs.length > 150) { const i = G.npcs.findIndex((n) => !alive(n) && (n.kind === 'cop' || n.kind === 'swat')); if (i >= 0) { scene.remove(G.npcs[i].sprite, G.npcs[i].shadow); G.npcs.splice(i, 1); } }
  for (const d of G.dogs) updateDog(d, dt);

  const act = free ? interaction() : null;
  if (act && !act.blocked && keys.KeyE) { G.hold += dt; if (G.hold >= act.time) { G.hold = 0; keys.KeyE = false; act.run(); } } else G.hold = 0;
  if (act?.alt && keys.KeyT) { G.holdAlt += dt; if (G.holdAlt >= act.alt.time) { G.holdAlt = 0; keys.KeyT = false; act.alt.run(); } } else G.holdAlt = 0;
  G.act = act;
  if (act?.pet && G.hold > 0) for (const d of G.dogs) { d.plan = 'saluda'; d.t = 5; }
  for (const msg of G.msgs) msg.t -= dt;
  G.msgs = G.msgs.filter((x) => x.t > 0);
}

export function end(won, why = '') {
  setMode('over'); document.exitPointerLock?.(); mouse.down = false; stopSound();
  forget(); const job = G.job, rate = won ? stars() : 0, pay = won && job ? job.pay : 0, clean = won && G.phase === 'sigilo', bonus = clean ? Math.round((G.secured + pay) * 0.25) : 0, total = won ? Math.max(0, G.secured + pay + bonus - G.penalty) : 0;
  const first = won && job && !save.done[job.id];
  change({ cash: save.cash + total, best: Math.max(save.best, total), done: won && job ? { ...save.done, [job.id]: Math.max(save.done[job.id] || 0, rate) } : save.done });
  G.panel = null; publish({ screen: 'over', panel: null, result: { won, clean, why, job: job?.name, pay, rate, gives: first ? job.gives : null, last: job?.id === 'final', secured: G.secured, bonus, penalty: G.penalty, total, best: save.best } });
}
