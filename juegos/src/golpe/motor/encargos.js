// Trabajos sueltos por la ciudad: repartos contrarreloj, carreras por puntos de control y discos de oro escondidos.
import * as THREE from 'three';
import { DISCS, DROPS, PICKUPS, RACES } from '../datos/servicios.js';
import { sfx } from './sonido.js';
import { dist, money } from './util.js';
import { G } from './estado.js';
import { change, save } from './guardado.js';
import { scene } from './escena.js';
import { say } from './gente.js';
import { route } from './calles.js';

let marks = null;
/** Señales en el suelo: un aro de luz donde empieza cada carrera, el destino y los discos. */
function build() {
  const g = new THREE.Group(); scene.add(g); g.userData.merged = true; const beam = (color, r, h, o = 0.22) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })), ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 40).rotateX(-Math.PI / 2).translate(0, 0.06, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false })); const q = new THREE.Group(); q.add(m, ring); q.visible = false; g.add(q); return q; };
  const races = RACES.map((r) => { const q = beam(0xffc83d, 3, 5); q.position.set(r.points[0].x, 0, r.points[0].z); return { r, q }; }), goal = beam(0x3ddc84, 3.4, 26, 0.3), next = beam(0x3fa8ff, 4.4, 8, 0.3);
  const disc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0b840, roughness: 0.2, metalness: 0.9, emissive: 0x8a5a10 }), DISCS.length); disc.frustumCulled = false; g.add(disc);
  return { g, races, goal, next, disc };
}
export function startErrand(from) {
  if (G.errand) { say('Termina antes lo que tienes entre manos.', 3); return; }
  const a = PICKUPS.find((s) => s.b === from), far = DROPS.filter((d) => d.b !== from && dist(d, a) > 180), d = far[(Math.random() * far.length) | 0], path = route(a.door, d); let len = 0; path.slice(1).forEach((q, i) => { len += Math.hypot(q.x - path[i].x, q.z - path[i].z); });
  const time = Math.round(25 + len / 13), prize = Math.round((120 + len * 0.9) / 10) * 10; G.errand = { kind: 'reparto', goal: { x: d.x, z: d.z, name: d.name }, t: time, prize, text: `Entrega en ${d.name}` }; G.wayT = 0; say(`Llévalo a ${d.name}. Tienes ${time} s. Pagan ${money(prize)}.`, 6);
}
export const raceNear = () => { const p = G.p; if (G.errand || p.lv || G.phase !== 'sigilo') return null; const r = RACES.find((q) => Math.hypot(q.points[0].x - p.x, q.points[0].z - p.z) < 5); if (!r) return null; return p.car ? { text: `Correr «${r.name}» · premio ${money(r.prize)}`, time: 0.5, run: () => startRace(r) } : { text: 'Ven en coche para correr', blocked: true }; };
function startRace(r) { G.errand = { kind: 'carrera', r, i: 1, t: r.time, goal: { ...r.points[1], name: r.name }, text: `${r.name} · 1/${r.points.length - 1}` }; G.wayT = 0; sfx('claxon'); say(`¡Ya! Pasa por los ${r.points.length - 1} puntos en ${r.time} s.`, 4); }
const finish = (won, text) => { G.errand = null; G.path = null; say(text, 5); sfx(won ? 'botin' : 'error'); };
export function updateErrands(dt) {
  const p = G.p; marks ||= build(); const e = G.errand;
  for (const { r, q } of marks.races) { q.visible = !p.lv && !e && Math.hypot(r.points[0].x - p.x, r.points[0].z - p.z) < 120; q.children[0].material.opacity = 0.16 + 0.07 * Math.sin(G.time * 3); }
  marks.goal.visible = !p.lv && e?.kind === 'reparto'; marks.next.visible = !p.lv && e?.kind === 'carrera';
  if (e) {
    e.t -= dt; const m = e.kind === 'reparto' ? marks.goal : marks.next; m.position.set(e.goal.x, 0, e.goal.z); m.children[0].material.opacity = 0.24 + 0.08 * Math.sin(G.time * 4);
    if (e.t <= 0) finish(false, e.kind === 'reparto' ? 'Llegaste tarde: el cliente canceló el pedido.' : 'Se acabó el tiempo. Puedes volver a intentarlo.');
    else if (!p.lv && Math.hypot(e.goal.x - p.x, e.goal.z - p.z) < (e.kind === 'reparto' ? 5 : 8)) {
      if (e.kind === 'reparto') { const tip = Math.round(e.t * 6 / 10) * 10, sum = e.prize + tip; change({ cash: save.cash + sum, drops: (save.drops || 0) + 1 }); finish(true, `Entregado. ${money(e.prize)} y ${money(tip)} de propina.`); }
      else if (e.i >= e.r.points.length - 1) { const best = save.races?.[e.r.id], took = e.r.time - e.t, first = best === undefined; change({ cash: save.cash + (first ? e.r.prize : Math.round(e.r.prize * 0.3)), races: { ...save.races, [e.r.id]: Math.min(best ?? 999, took) } }); finish(true, `¡${e.r.name} superada en ${took.toFixed(1)} s! ${money(first ? e.r.prize : Math.round(e.r.prize * 0.3))}${!first && took < best ? ' · nuevo récord' : ''}`); }
      else { e.i++; e.goal = { ...e.r.points[e.i], name: e.r.name }; e.text = `${e.r.name} · ${e.i}/${e.r.points.length - 1}`; G.wayT = 0; sfx('tecla'); }
    }
  }
  // discos: giran y se recogen al pasar
  const got = save.discs || [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(); marks.disc.visible = !p.lv;
  DISCS.forEach((d, i) => { const on = !got.includes(d.id); m4.compose(v.set(d.x, 1.15 + Math.sin(G.time * 2 + i) * 0.1, d.z), q4.setFromAxisAngle(up, G.time * 1.8 + i), s.setScalar(on ? 1 : 0)); marks.disc.setMatrixAt(i, m4); if (on && !p.lv && Math.hypot(d.x - p.x, d.z - p.z) < 1.9) { const n = got.length + 1, prize = n === DISCS.length ? 50000 : 400; change({ discs: [...got, d.id], cash: save.cash + prize }); sfx('botin'); say(n === DISCS.length ? `¡Los ${n} discos de oro! ${money(prize)} y la ciudad entera en tu colección.` : `Disco de oro ${n}/${DISCS.length} · ${money(prize)}`, 5); } }); marks.disc.instanceMatrix.needsUpdate = true;
}
