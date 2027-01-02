// La ciudad sigue su curso: tráfico, paseantes, gente bailando y conversaciones que se oyen al pasar.
import * as THREE from 'three';
import { WALKS_NEW, THINGS } from '../datos/distritos.js';
import { bend, nextCross, roadOf, spotNear } from './calles.js';
import { CIVILIANS, UPSTAIRS_CIVS, WALKS } from '../datos/gente.js';
import { at, BUILDINGS, buildingAt, byId } from '../datos/edificios.js';
import { districtAt, GW } from '../datos/ciudad.js';
import { ARMOR, TRAFFIC } from '../datos/coches.js';
import { BUS_STOPS } from '../datos/servicios.js';
import { PLANS } from '../datos/planos.js';
import { cellX, cellZ } from './reglas.js';
import { SECURITY, WHERE } from '../datos/seguridad.js';
import { faces } from '../personajes/index.js';
import { dist, rnd } from './util.js';
import { G } from './estado.js';
import { scene, world } from './escena.js';
import { addNpc, dark } from './gente.js';
import { fit } from './equipo.js';
import { sameLv } from './mapa.js';
import { STREET } from '../datos/calle.js';
import { furnitureOf } from '../datos/interiores.js';
import { under } from '../datos/refugio.js';

const DANCE = { after: 0, medallo: 2, fusion: 2 };
export function populate() {
  crowd.clear(); const CIVS = faces();
  CIVILIANS.forEach(([x, z], i) => { const b = buildingAt(x, z)?.id; addNpc(CIVS[i % CIVS.length], x, z, { home: { x, z }, civ: true, b, dance: b === 'after' }); });
  UPSTAIRS_CIVS.forEach((c, i) => { const b = buildingAt(c.x, c.z).id; addNpc(CIVS[(i * 2) % CIVS.length], c.x, c.z, { home: { x: c.x, z: c.z }, civ: true, lv: c.lv, b, dance: DANCE[b] === c.lv || b === 'after' }); });
  for (let i = 0; i < fit.walkers; i++) { const track = i % WALKS.length, t = WALKS[track], leg = i % t.length, a = t[leg], z = t[(leg + 1) % t.length], k = Math.random(); addNpc(CIVS[(i * 3) % CIVS.length], a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k, { civ: true, track, leg: leg + 1, pace: rnd(1.1, 1.7), home: { x: a[0], z: a[1] } }); }
  for (let i = 0; i < Math.round(fit.walkers / 3); i++) addNpc(CIVS[(i * 5 + 1) % CIVS.length], 9999, 9999, { civ: true, bench: true, home: { x: 0, z: 0 } });
  // coches: dos carriles por calle
  const fleet = [...TRAFFIC.slice(0, fit.traffic), [ARMOR]];
  G.traffic = fleet.map(([model, color]) => { const o = world.carAt(model, color, 0, 0, 0); o.userData.car.lights(2); o.userData.car.driver(true); G.objects.push(o); const c = { o, car: o.userData.car, v: 0, armor: model === ARMOR, long: o.userData.car.spec.length > 8, half: o.userData.car.spec.length / 2, bus: model === 'autobus' }; if (!settle(c, 8)) { c.lost = 1; o.position.set(9999, -50, 9999); } return c; });
  // paraguas: uno de cada dos paseantes
  const cloth = new THREE.ConeGeometry(0.62, 0.24, 8, 1, true).translate(0, 0.12, 0), stick = new THREE.CylinderGeometry(0.011, 0.011, 0.85, 6).translate(0, -0.25, 0);
  G.umbrellas = G.npcs.filter((n, i) => n.track !== undefined && i % 2).map((n, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: [0x15151c, 0x8a1c28, 0x1f4f8a, 0xc8a030, 0x2f6a4a, 0x6a3a7a][i % 6], roughness: 0.55, side: THREE.DoubleSide })), new THREE.Mesh(stick, new THREE.MeshStandardMaterial({ color: 0x8b93a6, metalness: 0.8, roughness: 0.3 }))); g.traverse((m) => m.layers.set(1)); scene.add(g); G.objects.push(g); return { n, g }; });
  G.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); G.bubble.visible = false; scene.add(G.bubble); G.objects.push(G.bubble); G.talk = 4;
}

/** Pone un coche en un carril cercano al jugador, fuera de la vista salvo al empezar. */
function settle(c, min) {
  const q = spotNear(G.p, min, 155); if (!q || (c.armor && !districtAt(q.x, q.z)?.danger) || G.traffic?.some((t) => t !== c && Math.hypot(t.o.position.x - q.x, t.o.position.z - q.z) < 16) || G.rides.some((r) => Math.hypot(r.x - q.x, r.z - q.z) < 7)) return false;
  Object.assign(c, { axis: q.axis, along: q.axis, road: q.road, pos: q.pos, dir: q.dir, lane: q.lane, v: 7, turn: null, lost: 0, stuck: 0, hx: q.axis === 'x' ? q.dir : 0, hz: q.axis === 'x' ? 0 : q.dir }); c.next = nextCross(c); c.o.position.set(q.x, 0, q.z); c.o.rotation.y = Math.atan2(c.hx, c.hz); return true;
}
/** El autobús para unos segundos en cada parada de su acera. */
function halt(c, at, dt, slow) {
  const s = BUS_STOPS.find((q) => Math.abs(q.z - at.z) < 7 && (q.x - at.x) * c.hx > -1 && (q.x - at.x) * c.hx < 16 && c.axis === 'x' && (q.south ? 1 : -1) === c.dir); if (!s) { c.served = null; return; }
  if (c.served === s) return; const d = (s.x - at.x) * c.hx; slow(Math.max(0, d * 1.1)); if (d < 0.9 && c.v < 0.6) { c.wait = (c.wait ?? 5) - dt; if (c.wait <= 0) { c.served = s; c.wait = undefined; } }
}
/** Los coches siguen su carril, giran en los cruces y frenan ante el jugador, los peatones, otros coches y los semáforos. */
function drive(dt) {
  const p = G.p;
  for (const c of G.traffic) {
    if (c.lost) { if ((c.lost -= dt) <= 0 && !settle(c, p.lv ? 8 : 75)) c.lost = 0.5; if (c.lost) continue; }
    const at = c.o.position, far = Math.hypot(at.x - p.x, at.z - p.z); if (far > 175 || (c.stuck > 14 && far > 45)) { c.lost = 0.1; at.set(9999, -50, 9999); continue; }
    let want = c.turn ? 5.2 : 9.5;
    if (c.stun > 0) { c.stun -= dt; want = 0; }
    const nose = Math.max(0, c.half - 2.35), stop = (x, z, w, tail = 0) => { const dx = x - at.x, dz = z - at.z, e = nose + tail; if (dx * dx + dz * dz > (13 + e) ** 2) return; const a = dx * c.hx + dz * c.hz - e; if (a > -e && a < 11 && Math.abs(dx * c.hz - dz * c.hx) < w) want = Math.min(want, Math.max(0, (a - 4.6) * 1.6)); };
    if (!p.lv) stop(p.x, p.z, p.car ? 2.3 : 1.9);
    for (const r of G.rides) if (!r.fixed && r !== p.car) stop(r.x, r.z, 1.5);
    for (const n of G.npcs) if (!n.lv && n.state !== 'dead' && Math.abs(n.x - at.x) < 12 && Math.abs(n.z - at.z) < 12) stop(n.x, n.z, 1.5);
    for (const q of G.cars) stop(q.obj.position.x, q.obj.position.z, 2.2);
    for (const q of G.traffic) if (q !== c && !q.lost) { const line = Math.abs(q.hx * c.hx + q.hz * c.hz) > 0.7; stop(q.o.position.x, q.o.position.z, line ? 1.4 : q.long ? 5.6 : 2.6, line ? Math.max(0, q.half - 2.35) : 0); }
    if (c.bus && !c.turn) halt(c, at, dt, (d) => { want = Math.min(want, d); });
    if (!c.turn) { const red = world.signals.red(c, G.time) - nose; if (red < 14 && red > -1.2) want = Math.min(want, Math.max(0, (red - 0.6) * 1.5)); if (c.next?.way) { const d = (c.next.mid - c.pos) * c.dir; if (d < 22) want = Math.min(want, 4.6 + Math.max(0, d - 8) * 0.35); } }
    const push = Math.max(-26, Math.min(5, (want - c.v) / Math.max(dt, 1e-3))); c.v += push * dt; c.stuck = c.v < 0.4 ? (c.stuck || 0) + dt : 0; const step = Math.max(0, c.v) * dt;
    c.car.lights(2, push < -1 || c.v < 0.3); c.car.roll(dt, Math.max(0, c.v), c.turn ? c.turn.side * 0.5 : 0, 0, push);
    if (c.turn) {
      const t = c.turn; t.a = Math.min(Math.PI / 2, t.a + step / t.r); const s = Math.sin(t.a), k = Math.cos(t.a), [ux, uz] = t.u, [wx, wz] = t.w; at.set(t.corner[0] - ux * t.r + wx * t.r + t.r * (ux * s - wx * k), 0, t.corner[1] - uz * t.r + wz * t.r + t.r * (uz * s - wz * k)); c.hx = ux * k + wx * s; c.hz = uz * k + wz * s;
      if (t.a >= Math.PI / 2) { Object.assign(c, { axis: t.way.axis, along: t.way.axis, dir: t.way.dir, lane: t.lane, pos: t.way.axis === 'x' ? at.x : at.z, turn: null }); c.road = roadOf(c.axis, t.way.p, c.pos); if (!c.road) { c.lost = 0.1; continue; } c.next = nextCross(c); }
    } else {
      c.pos += c.dir * step; if (c.next?.way) { c.bend ||= bend(c, c.next.way); if ((c.pos - c.bend.from) * c.dir >= 0) { const b = c.bend; c.turn = { ...b, way: c.next.way, a: 0, side: b.u[0] * b.w[1] - b.u[1] * b.w[0] > 0 ? 1 : -1 }; c.bend = null; } } else if (!c.next || (c.pos - c.next.mid) * c.dir > -5) { c.bend = null; c.next = nextCross(c); }
      if (c.pos > c.road.b + 2 || c.pos < c.road.a - 2) { c.lost = 0.1; at.set(9999, -50, 9999); continue; } if (!c.turn) at.set(c.axis === 'x' ? c.pos : c.lane, 0, c.axis === 'x' ? c.lane : c.pos);
    }
    c.o.rotation.y = Math.atan2(c.hx, c.hz);
  }
}
const LIVELY = { fiesta: 7, club: 6, lobby: 4, comedorgrande: 6, super: 5, urgencias: 5, esperaclinica: 3, gimnasiogrande: 6, barberia: 5, recreativos: 6, atencion: 4, boutique: 4, museo: 5, galeria: 2, exposicion: 3, tallergrande: 3, salon: 3, loft: 3, cocina: 1, cocinagrande: 2, musica: 3, comedor: 3, cine: 2, gimnasio: 1, spa: 1, bar: 2, arcade: 2, gaming: 2, biblioteca: 1, infantil: 2, rellano: 2, oficina: 3, reuniones: 2, habitacion: 1, suite: 1, vinos: 1, estudiocasa: 1, cafeteria: 2, tallerg: 2 }, crowd = new Map();
/** Cada local nuevo y cada mansión se llena de gente al acercarte y se vacía al irte: familia, fiestas, clientes y empleados. */
function inhabit() {
  const p = G.p; for (const b of BUILDINGS) { if (!b.far) continue; const d = Math.hypot(b.cx - p.x, b.cz - p.z); for (let lv = 0; lv < b.levels.length; lv++) { const key = b.id + lv, here = crowd.get(key), want = lv ? p.lv === lv && p.b === b.id && world.floors.ready.has(key) : d < 60 && world.floors.ready.has(key); if (here && (lv ? !want : d > 95)) { for (const n of here) { scene.remove(n.sprite, n.shadow); for (const q of [n.sprite, n.shadow]) { const j = G.objects.indexOf(q); if (j >= 0) G.objects.splice(j, 1); } const i = G.npcs.indexOf(n); if (i >= 0) G.npcs.splice(i, 1); } crowd.delete(key); } else if (!here && want) { crowd.set(key, settleIn(b, lv)); return; } } }
}
/** Asientos de cada mueble: a qué distancia del centro, a lo ancho y hacia el borde de delante. */
const SEATS = { sofa: [[-0.6, 0.5], [0.6, 0.5]], sillon: [[0, 0.48]], esquinero: [[-0.6, 0.1]], puf: [[0, 0.28]], silla: [[0, 0.3]], butacas: [[-1, 0.5], [0, 0.5], [1, 0.5]], banca: [[0, 0.27]] };
/** Alguien sentado en un mueble, mirando hacia delante. */
const seatIn = (b, o, [s, q]) => { const ry = (b.f === 's' ? 0 : Math.PI) + (o.rot * Math.PI) / 2, cx = o.x + o.w / 2, cz = o.z + o.d / 2, k = Math.cos(ry), n = Math.sin(ry), dx = s * k + q * n, dz = -s * n + q * k; return { x: cx + dx, z: cz + dz, ry, flip: Math.random() < 0.5 ? -1 : 1, out: { x: cx + n * (Math.max(o.w, o.d) / 2 + 0.55), z: cz + k * (Math.max(o.w, o.d) / 2 + 0.55) } }; };
function settleIn(b, lv) {
  // nadie se repite en la misma sala mientras queden caras distintas
  const deck = []; const face = () => { if (!deck.length) deck.push(...faces().sort(() => Math.random() - 0.5)); return deck.pop(); }, out = [], grid = G.grids[lv]; for (const r of PLANS[b.id][lv].rooms) { let n = Math.round((LIVELY[r.type] || 0) * (b.villa ? 0.8 : 1) * fit.crowd); for (let i = 0; i < 40 && n > 0; i++) { const q = at(b, r.x0 + 0.6 + Math.random() * (r.x1 - r.x0 - 1.2), r.d0 + 0.6 + Math.random() * (r.d1 - r.d0 - 1.2)); if (grid[cellZ(q.z) * GW + cellX(q.x)] || out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1)) continue; out.push(addNpc(face(), q.x, q.z, { home: { ...q }, civ: true, lv, b: b.id, dance: ['fiesta', 'club'].includes(r.type) })); n--; } }
  // unos cuantos, sentados
  for (const o of furnitureOf(b, lv)) { const places = SEATS[o.kind]; if (!places || Math.random() > (b.villa ? 0.34 : 0.45) * fit.crowd) continue; const q = seatIn(b, o, places[(Math.random() * places.length) | 0]); if (out.length > 26 || out.some((n) => Math.hypot(n.x - q.x, n.z - q.z) < 0.9)) continue; out.push(addNpc(face(), q.x, q.z, { home: { ...q.out }, civ: true, lv, b: b.id, seat: q, act: ['fiesta', 'salon', 'loft', 'gaming', 'arcade', 'cine'].includes(o.room) && Math.random() < 0.5 ? 'mando' : 'relax' })); }
  return out;
}
const TRACKS = [...WALKS, ...WALKS_NEW]; let roam = 0;
/** Bancos de la calle con alguien sentado. */
const BENCHES = [...STREET.filter((s) => s.kind === 'banco').map((s) => [s.cx, s.cz, s.ry]), ...THINGS.filter(([k]) => k === 'banco').map(([, x, z, ry]) => [x, z, ry])];
function benchers() {
  const p = G.p, n = G.npcs.find((o) => o.bench && o.state !== 'dead' && (o.bench === true || dist(o, p) > 96)); if (!n) return;
  for (let i = 0; i < 12; i++) { const [x, z, ry] = BENCHES[(Math.random() * BENCHES.length) | 0], d = Math.hypot(x - p.x, z - p.z); if (d < (n.bench === true ? 6 : 34) || d > 86 || G.npcs.some((o) => Math.hypot(o.x - x, o.z - z) < 1)) continue; const sx = Math.sin(ry), sz = Math.cos(ry), side = Math.random() < 0.5 ? -0.42 : 0.42, q = { x: x + sz * side + sx * 0.3, z: z - sx * side + sz * 0.3, ry, flip: side < 0 ? 1 : -1, out: { x: x + sx * 0.8, z: z + sz * 0.8 } }; Object.assign(n, { x: q.x, z: q.z, seat: q, act: 'relax', state: 'idle', bench: [x, z], home: { ...q.out } }); return; }
}
/** La gente que pasea aparece por las aceras de alrededor: la ciudad entera sin llenar la memoria. */
function stroll(dt) {
  if ((roam -= dt) > 0) return; roam = 0.35; inhabit(); benchers(); const p = G.p, far = G.npcs.find((n) => n.track !== undefined && n.state !== 'dead' && dist(n, p) > 92); if (!far) return;
  for (let i = 0; i < 14; i++) { const track = (Math.random() * TRACKS.length) | 0, t = TRACKS[track], leg = (Math.random() * t.length) | 0, a = t[leg], b = t[(leg + 1) % t.length], k = Math.random(), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, d = Math.hypot(x - p.x, z - p.z); if (d < (p.car ? 52 : 34) || d > 84) continue; Object.assign(far, { x, z, track, leg: leg + 1, state: 'idle', home: { x: a[0], z: a[1] }, yelled: false }); return; }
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
  if (under(G.p)) return; drive(dt); stroll(dt); chatter(dt); }
/** Al salir a la calle, el tráfico se reparte alrededor: nadie ve aparecer coches. */
export function arrive() { for (const c of G.traffic) if (c.lost || Math.hypot(c.o.position.x - G.p.x, c.o.position.z - G.p.z) > 170) if (settle(c, 16)) c.lost = 0; }
