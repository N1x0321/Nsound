// Empieza, avanza y termina una partida.
import * as THREE from 'three';
import { TALL } from '../datos/ciudad.js';
import { rectOf, BUILDINGS, byId } from '../datos/edificios.js';
import { PROPS } from '../datos/muebles.js';
import { PETS, SPAWN } from '../datos/refugio.js';
import { OBJECTIVES } from '../datos/botin.js';
import { GUARDS, CAMERAS, CIVILIANS } from '../datos/gente.js';
import { WEAPONS } from '../datos/armas.js';
import { CIVS } from '../personajes/uniformes.js';
import { bags } from '../personajes/equipo.js';
import { inside, move, grid, flow } from './reglas.js';
import { intensity, stopSound } from './sonido.js';
import { touch } from './util.js';
import { G, mode, yaw, keys, mouse, stick, setGame, setMode, setView } from './estado.js';
import { save, change, has } from './guardado.js';
import { publish } from './avisos.js';
import { scene, world } from './escena.js';
import { textureOf, upright, dogGeo, billboard, shadow } from './figuras.js';
import { relist, near } from './mapa.js';
import { addNpc, alive, say, updateNpc, updateCams } from './gente.js';
import { tracers, gunOf, fire } from './tiros.js';
import { updateCars, updatePolice } from './policia.js';
import { updateDog } from './perros.js';
import { interaction, updateDrill } from './acciones.js';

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

export function newGame() {
  if (G) { for (const o of G.objects) scene.remove(o); for (const t of tracers.splice(0)) scene.remove(t.line); }
  const objects = [], own = (o) => { objects.push(o); return o; };
  const max = has('chaleco') ? 160 : 100;
  const vaultDoor = { ...rectOf(byId.banco, -1.5, 1.5, 9, 9.35), h: TALL };
  world.vault.rotation.y = 0; world.vault.position.x = byId.banco.cx;
  const solids = [...world.walls, ...PROPS, vaultDoor];
  const guns = save.owned.filter((k) => WEAPONS[k]);
  setGame({
    objects, solids, vaultDoor, grid: grid(solids), field: null, fieldT: 0, paths: new Map(),
    p: { x: SPAWN.x, z: SPAWN.z, dx: 0, dz: 1, hp: 100, armor: max, maxArmor: max, mask: false, pack: [], duffel: null, gun: 0, guns, ammo: guns.map((k) => ({ mag: WEAPONS[k].mag, res: WEAPONS[k].reserve })), cool: 0, reload: 0, walk: 0, hurt: 9, shot: 9 },
    npcs: [], dogs: [], cams: [], loot: [], cars: [], drill: null, phase: 'sigilo', wave: 0, waveT: 0, time: 0, place: '', secured: 0, kills: 0, penalty: 0, hold: 0, shout: 0, msgs: [], lights: [],
  });
  relist();
  G.p.sprite = own(billboard(upright)); G.p.shadow = own(shadow(1.1));
  GUARDS.forEach((route) => addNpc('guard', route[0][0], route[0][1], { route, leg: 1 }));
  CIVILIANS.forEach(([x, z], i) => addNpc(CIVS[i % CIVS.length], x, z, { home: { x, z }, civ: true }));
  ['beagle', 'jack'].forEach((kind, i) => G.dogs.push({ kind, bed: PETS.beds[i], bowl: PETS.bowls[i], x: SPAWN.x + (i ? 1.1 : -1.1), z: SPAWN.z + 1.6, dx: 0, dz: -1, walk: 0, plan: 'saluda', t: 5, pose: 11, sprite: own(billboard(dogGeo)), shadow: own(shadow(0.75)) }));
  for (const c of CAMERAS) {
    const body = own(new THREE.Group()); body.position.set(c.x, 3.1, c.z); scene.add(body);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, roughness: 0.4 })), led = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xff2b3a })); led.position.set(0.28, 0.02, 0); body.add(shell, led);
    const cone = own(new THREE.Mesh(new THREE.CircleGeometry(10, 24, -0.5, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3fe0ff, transparent: true, opacity: 0.1, depthWrite: false }))); cone.position.set(c.x, 0.05, c.z); scene.add(cone);
    G.cams.push({ ...c, base: c.a, body, cone, led, alive: true, see: 0 });
  }
  for (const o of OBJECTIVES) {
    const icon = own(new THREE.Sprite(new THREE.SpriteMaterial({ map: textureOf(lootIcon(o.need, o.big)), depthWrite: false }))); icon.scale.setScalar(0.62); icon.position.set(o.x, 1.5, o.z); scene.add(icon);
    const ring = own(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23e, transparent: true, opacity: 0.85, depthWrite: false }))); ring.position.set(o.x, 0.05, o.z); scene.add(ring);
    G.loot.push({ ...o, icon, ring, done: false });
  }
  G.flash = own(world.halo(0, -5, 0, 0xffd28a, 1.1, scene, 0)); 
  setView(Math.PI, 0.16); intensity(0);
  say('Tus perros se quedan en el HQ, a salvo y con comida y agua.', 7);
  say(touch ? 'Sal a la calle y toca 🎭 para empezar.' : 'Sal a la calle y ponte la máscara (G) para empezar.', 7);
}

export function update(dt) {
  const p = G.p;
  G.time += dt;
  p.cool -= dt; p.hurt += dt; p.shot += dt; G.shout -= dt;
  if (keys.KeyQ || keys.KeyC) setView(yaw + ((keys.KeyQ ? 1 : 0) - (keys.KeyC ? 1 : 0)) * dt * 2.2);
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const m = Math.hypot(mx, my);
  p.moving = m > 0.15;
  if (p.moving) {
    mx /= Math.max(1, m); my /= Math.max(1, m);
    const dx = -Math.sin(yaw) * my + Math.cos(yaw) * mx, dz = -Math.cos(yaw) * my - Math.sin(yaw) * mx;
    let speed = keys.ShiftLeft || keys.ShiftRight || (touch && m > 0.95) ? 7.4 : 4.4;
    if (p.duffel) speed *= has('mochila') ? 0.82 : 0.64; else if (p.pack.length) speed *= 0.95;
    move(near(p), p, dx * speed * dt, dz * speed * dt);
    p.walk += dt * speed * 2.1;
    if (p.shot > 0.5) { p.dx = dx; p.dz = dz; }
  }
  if (p.reload > 0 && (p.reload -= dt) <= 0) { const a = p.ammo[p.gun], n = Math.min(WEAPONS[gunOf(p)].mag - a.mag, a.res); a.mag += n; a.res -= n; }
  if (mouse.down) { fire(); if (!WEAPONS[gunOf(p)].auto) mouse.down = touch; }
  if (p.hurt > 4 && p.armor < p.maxArmor) p.armor = Math.min(p.maxArmor, p.armor + dt * 14);

  G.fieldT -= dt;
  if (G.fieldT <= 0) { G.fieldT = 0.4; G.field = flow(G.grid, p.x, p.z); G.place = BUILDINGS.find((b) => inside(rectOf(b, -b.hw, b.hw, -4, b.d), p.x, p.z))?.name || ''; G.indoor = BUILDINGS.some((b) => inside(rectOf(b, -b.hw, b.hw, 0, b.d), p.x, p.z)); }
  for (const n of [...G.npcs]) { updateNpc(n, dt); if (mode !== 'play') return; }
  updateCams(dt); updateDrill(dt); updateCars(dt); updatePolice(dt);
  if (G.npcs.length > 78) { const i = G.npcs.findIndex((n) => !alive(n) && (n.kind === 'cop' || n.kind === 'swat')); if (i >= 0) { scene.remove(G.npcs[i].sprite, G.npcs[i].shadow); G.npcs.splice(i, 1); } }

  for (const d of G.dogs) updateDog(d, dt);

  const act = interaction();
  if (act && !act.blocked && keys.KeyE) { G.hold += dt; if (G.hold >= act.time) { G.hold = 0; keys.KeyE = false; act.run(); } } else G.hold = 0;
  G.act = act;
  if (act?.pet && G.hold > 0) for (const d of G.dogs) { d.plan = 'saluda'; d.t = 5; }
  for (const msg of G.msgs) msg.t -= dt;
  G.msgs = G.msgs.filter((x) => x.t > 0);
}

export function end(won, why = '') {
  setMode('over'); document.exitPointerLock?.(); mouse.down = false; stopSound();
  const clean = won && G.phase === 'sigilo', bonus = clean ? G.secured * 0.25 : 0, total = won ? Math.max(0, G.secured + bonus - G.penalty) : 0;
  change({ cash: save.cash + total, best: Math.max(save.best, total) });
  publish({ screen: 'over', result: { won, clean, why, secured: G.secured, bonus, penalty: G.penalty, total, best: save.best } });
}
