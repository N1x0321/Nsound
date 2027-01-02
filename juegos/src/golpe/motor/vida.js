// La ciudad sigue su curso: tráfico, paseantes, gente bailando y conversaciones que se oyen al pasar.
import * as THREE from 'three';
import { W, H } from '../datos/ciudad.js';
import { CIVILIANS, UPSTAIRS_CIVS, WALKS } from '../datos/gente.js';
import { buildingAt, byId } from '../datos/edificios.js';
import { SECURITY, WHERE } from '../datos/seguridad.js';
import { CIVS } from '../personajes/uniformes.js';
import { dist, rnd } from './util.js';
import { G } from './estado.js';
import { scene, world } from './escena.js';
import { addNpc, dark } from './gente.js';
import { sameLv } from './mapa.js';

const DANCE = { after: 0, medallo: 2, fusion: 2 };
export function populate() {
  CIVILIANS.forEach(([x, z], i) => { const b = buildingAt(x, z)?.id; addNpc(CIVS[i % CIVS.length], x, z, { home: { x, z }, civ: true, b, dance: b === 'after' }); });
  UPSTAIRS_CIVS.forEach((c, i) => { const b = buildingAt(c.x, c.z).id; addNpc(CIVS[(i * 2) % CIVS.length], c.x, c.z, { home: { x: c.x, z: c.z }, civ: true, lv: c.lv, b, dance: DANCE[b] === c.lv || b === 'after' }); });
  for (let i = 0; i < 20; i++) { const track = i % WALKS.length, t = WALKS[track], leg = i % t.length, a = t[leg], z = t[(leg + 1) % t.length], k = Math.random(); addNpc(CIVS[(i * 3) % CIVS.length], a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k, { civ: true, track, leg: leg + 1, pace: rnd(1.1, 1.7), home: { x: a[0], z: a[1] } }); }
  // coches: dos carriles por calle
  const fleet = [['m2', 0x0b0c0f], ['puro', 0x1b3f8f], ['rolls', 0x0a0b10], ['ferrari', 0xa8060f], ['m2', 0xb9c0cc], ['puro', 0xd8dbe2], ['rolls', 0x3a1218], ['m2', 0x0f5a3a], ['puro', 0xc98a10]];
  const lanes = [['x', 43.7, -1], ['x', 46.3, 1], ['x', 99.7, -1], ['x', 102.3, 1], ['z', 59.7, 1], ['z', 62.3, -1], ['z', 131.7, 1], ['z', 134.3, -1], ['x', 46.3, 1]];
  G.traffic = lanes.map(([along, lane, dir], i) => { const o = world.carAt(...fleet[i], 0, 0, along === 'x' ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI); o.userData.car.lights(2); o.userData.car.driver(true); G.objects.push(o); return { o, car: o.userData.car, along, lane, dir, pos: rnd(0, along === 'x' ? W : H), v: 0 }; });
  // paraguas: uno de cada dos paseantes
  const cloth = new THREE.ConeGeometry(0.62, 0.24, 8, 1, true).translate(0, 0.12, 0), stick = new THREE.CylinderGeometry(0.011, 0.011, 0.85, 6).translate(0, -0.25, 0);
  G.umbrellas = G.npcs.filter((n, i) => n.track !== undefined && i % 2).map((n, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: [0x15151c, 0x8a1c28, 0x1f4f8a, 0xc8a030, 0x2f6a4a, 0x6a3a7a][i % 6], roughness: 0.55, side: THREE.DoubleSide })), new THREE.Mesh(stick, new THREE.MeshStandardMaterial({ color: 0x8b93a6, metalness: 0.8, roughness: 0.3 }))); g.traverse((m) => m.layers.set(1)); scene.add(g); G.objects.push(g); return { n, g }; });
  G.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); G.bubble.visible = false; scene.add(G.bubble); G.objects.push(G.bubble); G.talk = 4;
}

/** Los coches frenan ante el jugador, los peatones y las patrullas paradas. */
function drive(dt) {
  const p = G.p;
  for (const c of G.traffic) {
    const size = c.along === 'x' ? W : H, spot = (o) => [((c.along === 'x' ? o.x : o.z) - c.pos) * c.dir, Math.abs((c.along === 'x' ? o.z : o.x) - c.lane)];
    let want = 9.5;
    if (c.stun > 0) { c.stun -= dt; want = 0; }
    const stop = (o, w) => { const [a, s] = spot(o); if (a > 0 && a < 11 && s < w) want = Math.min(want, Math.max(0, (a - 4.6) * 1.6)); };
    if (!p.lv) stop(p, p.car ? 2.3 : 1.9);
    for (const r of G.rides) if (!r.fixed && r !== p.car) stop(r, 1.5);
    for (const n of G.npcs) if (!n.lv && n.state !== 'dead' && Math.abs(n.x - c.o.position.x) < 12 && Math.abs(n.z - c.o.position.z) < 12) stop(n, 1.5);
    for (const q of G.cars) stop(q.obj.position, 2.2);
    for (const q of G.traffic) if (q !== c) stop(q.o.position, q.along === c.along ? 1.4 : 2.8);
    const red = world.signals.red(c, G.time); if (red < 14 && red > -1.2) want = Math.min(want, Math.max(0, (red - 0.6) * 1.5));
    const push = Math.max(-26, Math.min(5, (want - c.v) / Math.max(dt, 1e-3))); c.v += push * dt; c.car.lights(2, push < -1 || c.v < 0.3); c.car.roll(dt, Math.max(0, c.v), 0, 0, push); c.pos += c.dir * Math.max(0, c.v) * dt;
    if (c.pos > size + 22) c.pos = -20; else if (c.pos < -22) c.pos = size + 20;
    c.o.position.set(c.along === 'x' ? c.pos : c.lane, 0, c.along === 'x' ? c.lane : c.pos);
  }
}

const CHAT = ['¿Viste el M2 blanco? Una nave.', 'Qué frío con esta lluvia, parce.', 'Dicen que el DJ del After es un fantasma.', '¿Un tinto en la esquina?', 'Ese edificio nuevo tapa toda la montaña.', 'Hoy no me para nadie.', 'Mañana pido el día libre, lo juro.', 'Se me mojaron los tenis nuevos…', '¿Oíste la nueva? Suena en todas partes.', 'Cuidado, hay guardias hasta en la sopa.'];
const wrap = (g, text, w) => { const out = ['']; for (const q of text.split(' ')) { const t = `${out.at(-1)} ${q}`.trim(); if (g.measureText(t).width > w) out.push(q); else out[out.length - 1] = t; } return out; };
function speak(n, text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; g.font = '600 30px "Chakra Petch", sans-serif';
  const lines = wrap(g, text, 440); c.height = 44 + lines.length * 38; g.font = '600 30px "Chakra Petch", sans-serif';
  g.fillStyle = 'rgba(250,248,255,.95)'; g.beginPath(); g.roundRect(4, 4, 504, c.height - 24, 20); g.fill(); g.beginPath(); g.moveTo(236, c.height - 22); g.lineTo(256, c.height - 2); g.lineTo(276, c.height - 22); g.fill();
  g.fillStyle = '#17131f'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, 256, 44 + i * 38));
  G.bubble.material.map?.dispose(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; G.bubble.material.map = t; G.bubble.material.color.setScalar(0.8); G.bubble.material.needsUpdate = true;
  G.bubble.scale.set(2.3, (2.3 * c.height) / 512, 1); G.speaker = { n, t: 2.5 + text.length * 0.055 };
}
/** De vez en cuando alguien cercano habla; dentro de un local, a veces suelta dónde está la clave. */
function chatter(dt) {
  const s = G.speaker;
  if (s) { s.t -= dt; G.bubble.visible = s.t > 0 && s.n.state === 'idle' && sameLv(s.n, G.p); G.bubble.position.set(s.n.x, (s.n.y || 0) + 2.05 + G.bubble.scale.y / 2, s.n.z); if (s.t <= 0 || s.n.state !== 'idle') G.speaker = null; return; }
  if ((G.talk -= dt) > 0) return;
  G.talk = rnd(3, 7);
  const list = G.npcs.filter((n) => n.civ && n.state === 'idle' && sameLv(n, G.p) && dist(n, G.p) < 7.5);
  if (!list.length || G.p.mask) return;
  const n = list[(Math.random() * list.length) | 0], sec = SECURITY[n.b];
  const line = dark(n.b) ? '¡Otra vez se fue la luz!' : sec && !G.hints.has(n.b) && Math.random() < 0.6 ? `${WHERE[sec.clue[0]]}${sec.clue[1] ? ` Está en ${byId[n.b].levels[sec.clue[1]].toLowerCase()}.` : ''}` : CHAT[(Math.random() * CHAT.length) | 0];
  speak(n, line);
}
export function updateLife(dt) {
  for (const { n, g } of G.umbrellas) { g.visible = n.state === 'idle' && n.sprite.visible; if (g.visible) g.position.set(n.x + n.dz * 0.16, 1.98 + Math.sin(n.walk) * 0.015, n.z - n.dx * 0.16); }
  drive(dt); chatter(dt); }
