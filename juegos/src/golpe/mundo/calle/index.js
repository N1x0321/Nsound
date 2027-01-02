// La calle: farolas, bordillos, cables, árboles, mobiliario y todo lo que hace que parezca habitada.
import * as THREE from 'three';
import { W, H, ROADS } from '../../datos/ciudad.js';
import { rectOf, RELIEF } from '../../datos/edificios.js';
import { PLANTS, LAMPS } from '../../datos/muebles.js';
import { STREET, SIGNALS } from '../../datos/calle.js';
import { canvasOf, flat, tex, TILE } from '../texturas.js';
import { local } from '../objetos/index.js';
import { STREET_OBJ } from './mobiliario.js';
import { greens } from './verde.js';
import { buildSignals } from './semaforos.js';
import { buildLoose } from './sueltos.js';
import { buildBirds } from './palomas.js';

const roadText = (text, bg, w = 512, h = 128, size = 62) => { const c = canvasOf(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f4f2'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f2f4f2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px "Chakra Petch", sans-serif`; text.split('\n').forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * size * 1.15, w - 40)); return tex(c); };
const lampArm = (x, z) => { const toX = ROADS.v.some((v) => Math.abs(x - v - 5) < 7) && !ROADS.h.some((v) => Math.abs(z - v - 5) < 7); return [toX, toX ? (ROADS.v.some((v) => x < v + 5 && x > v - 3) ? 1 : -1) : ROADS.h.some((v) => z < v + 5 && z > v - 3) ? 1 : -1]; };

export function buildStreet(k) {
  const { scene, light, halo, lam, plain, glow, mtx, box, cyl, piece, put, zone } = k, posts = [];
  for (const f of RELIEF) { const m = piece(f.piece); m.position.set(f.cx, 0, f.cz); m.rotation.y = f.f === 's' ? 0 : Math.PI; scene.add(m); const r = rectOf(f, f.side < 0 ? -f.w : 0, f.side < 0 ? 0 : f.w, 1.6, f.d); box(r.w - 0.3, 12.4, r.d, lam('ventanas'), mtx(r.x + r.w / 2, 6.2, r.z + r.d / 2), TILE.ventanas); }
  // farolas con base, brazo curvo y difusor
  const pole = plain(0x1b1b24, 0.5, 0.6);
  for (const [x, z] of LAMPS) {
    const [toX, s] = lampArm(x, z), ax = (d) => x + (toX ? s * d : 0), az = (d) => z + (toX ? 0 : s * d);
    cyl(0.16, 0.2, 0.5, pole, mtx(x, 0.25, z), 12); cyl(0.055, 0.095, 5, pole, mtx(x, 2.9, z), 10); cyl(0.11, 0.11, 0.05, pole, mtx(x, 0.52, z), 12); posts.push([x, z, 0.14]);
    for (let i = 0; i < 5; i++) { const a = (i + 0.5) * 0.31; put(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 8), pole, mtx(ax(1 - Math.cos(a)), 5.35 + Math.sin(a) * 0.5, az(1 - Math.cos(a)), toX ? (s > 0 ? 0 : Math.PI) : s > 0 ? -Math.PI / 2 : Math.PI / 2, 0, -a)); }
    box(toX ? 0.95 : 0.3, 0.1, toX ? 0.3 : 0.95, pole, mtx(ax(1.3), 5.84, az(1.3))); box(toX ? 0.8 : 0.22, 0.03, toX ? 0.22 : 0.8, glow(0xf0ecff, 1.9), mtx(ax(1.3), 5.78, az(1.3))); halo(ax(1.3), 5.7, az(1.3), 0xbfcaff, 2.3, scene, 0.42); light(ax(1.3), 5.2, az(1.3), 0xcfd6ff, 32);
  }
  // bordillo de piedra, abierto en los pasos de peatones
  const curb = plain(0x6d6a74, 0.9), gap = (v, list) => list.some((a) => v > a - 3.4 && v < a + 13.4);
  for (const z of ROADS.h) for (let x = 1; x < W; x += 2) if (!gap(x, ROADS.v)) for (const e of [z - 0.14, z + 10.14]) box(1.97, 0.13, 0.28, curb, mtx(x, 0.045, e));
  for (const x of ROADS.v) for (let z = 1; z < H; z += 2) if (!gap(z, ROADS.h)) for (const e of [x - 0.14, x + 10.14]) box(0.28, 0.13, 1.97, curb, mtx(e, 0.045, z));

  // verde y mobiliario, por manzanas de 34 m para poder ocultar lo lejano
  const chunks = new Map(), into = (x, z, f) => { const key = `${(x / 34) | 0},${(z / 34) | 0}`; (chunks.get(key) || chunks.set(key, []).get(key)).push(f); };
  const G = greens(k);
  for (const [n, x, z] of PLANTS) { into(x, z, () => (n === 'palma1' ? G.palmera(x, z) : G.maceta(x, z, n === 'maceta-medallo0'))); posts.push([x, z, n === 'palma1' ? 0.2 : 0.4]); }
  for (const s of STREET) { if (s.kind === 'arbol') { into(s.cx, s.cz, () => G.arbol(s.cx, s.cz)); continue; } into(s.cx, s.cz, (g) => STREET_OBJ[s.kind](local(k, g, s.cx, 0, s.cz, s.ry))); if (s.kind === 'quiosco' || s.kind === 'carrito') light(s.cx, 2.1, s.cz + Math.cos(s.ry) * 0.6, 0xffcf98, 6); if (s.kind === 'parquimetro') posts.push([s.cx, s.cz, 0.08]); }
  // señales de PARE con poste de verdad
  const stop = flat({ map: (() => { const c = canvasOf(128, 128), g = c.getContext('2d'); g.fillStyle = '#c01722'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = '700 42px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARE', 64, 68); return tex(c); })(), color: 0xd0d0d0 });
  for (const [x, z, ry] of [[69.6, 84, -Math.PI / 2], [54.4, 118, Math.PI / 2], [141.6, 66, -Math.PI / 2], [126.4, 24, Math.PI / 2]]) { posts.push([x, z, 0.08]); into(x, z, (g) => { cyl(0.03, 0.03, 2.5, plain(0x9aa0aa, 0.35, 0.8), mtx(x, 1.25, z), 8); const o = local(k, g, x, 2.3, z, ry); o.put(new THREE.CylinderGeometry(0.39, 0.39, 0.02, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), plain(0xe8e8ec, 0.5), o.at(0, 0, 0)); o.add(new THREE.Mesh(new THREE.CircleGeometry(0.35, 8, Math.PI / 8), stop), 0, 0, 0.014); }); }
  // postes de la luz con cables que cuelgan de uno a otro
  const wood = plain(0x3a2c22, 0.95), line = [], sag = (a, b, drop) => { let p = a; for (let i = 1; i <= 10; i++) { const t = i / 10, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * drop, a[2] + (b[2] - a[2]) * t]; line.push(...p, ...q); p = q; } };
  for (const z of [53.2, 109.4]) { let prev = null; for (const x of [12, 44, 69.4, 98.4, 124.8, 150, 176, 197.5]) {
    if (z > 100 && x > 75 && x < 120) { prev = null; continue; }
    into(x, z, () => { cyl(0.1, 0.16, 8.6, wood, mtx(x, 4.3, z), 9); box(0.1, 0.12, 1.9, wood, mtx(x, 8.1, z)); box(0.1, 0.1, 1.4, wood, mtx(x, 7.4, z)); for (const a of [-0.8, 0, 0.8]) cyl(0.035, 0.05, 0.14, plain(0x8a9aa8, 0.3), mtx(x, 8.24, z + a), 8); if (x % 3) { cyl(0.26, 0.26, 0.75, plain(0x8a8f98, 0.6, 0.3), mtx(x + 0.36, 6.7, z), 16); cyl(0.05, 0.05, 0.2, plain(0x6a4030), mtx(x + 0.36, 7.15, z), 8); } }); posts.push([x, z, 0.18]);
    const tips = [[x, 8.3, z - 0.8], [x, 8.3, z], [x, 8.3, z + 0.8], [x, 7.45, z - 0.6], [x, 7.35, z + 0.6], [x, 7, z]]; if (prev) tips.forEach((t, i) => sag(prev[i], t, 0.5 + i * 0.16)); prev = tips;
  } }
  const wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(line), 3)), new THREE.LineBasicMaterial({ color: 0x07070b })); wires.userData.merged = true; scene.add(wires);
  // salidas de la ciudad: pórtico verde sobre cada calle
  const exits = [...ROADS.h.flatMap((z) => [[1.6, z + 5, Math.PI / 2, 'AUTOPISTA SUR'], [W - 1.6, z + 5, -Math.PI / 2, 'LAS PALMAS']]), ...ROADS.v.flatMap((x) => [[x + 5, 1.6, 0, 'AEROPUERTO'], [x + 5, H - 1.6, Math.PI, 'COSTA']])];
  exits.forEach(([x, z, ry, name]) => into(Math.min(W - 1, x), Math.min(H - 1, z), (g) => { const o = local(k, g, x, 0, z, ry), m = plain(0x7b818c, 0.4, 0.7); for (const s of [-1, 1]) { o.c(0.11, 0.14, 6, m, s * 5.7, 3, 0, 10); const q = o.at(s * 5.7, 0, 0); posts.push([q.elements[12], q.elements[14], 0.2]); } for (const y of [5.3, 5.9]) o.b(11.5, 0.1, 0.1, m, 0, y, 0); for (let i = 0; i < 12; i++) o.b(0.05, 0.75, 0.05, m, -5.4 + i * 0.98, 5.6, 0, 0, 0, i % 2 ? 0.75 : -0.75); o.add(new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), flat({ map: roadText(`SALIDA\n${name}`, '#0d5c38', 512, 150, 54), color: 0xb8b8b8 })), 0, 5.5, 0.12); o.b(5.3, 1.6, 0.06, plain(0x2a2d33), 0, 5.5, 0.06); }));
  for (const list of chunks.values()) zone((g) => { for (const f of list) f(g); }).userData.far = 62;

  const signals = buildSignals(k, SIGNALS, posts), loose = buildLoose(k), birds = buildBirds(k);
  // vapor de las alcantarillas
  const steam = [[61, 52], [36, 45.6], [96, 45.2], [133.6, 84], [166, 101.4], [112, 101]].flatMap(([x, z]) => [0, 1, 2].map((i) => ({ x, z, o: i / 3, s: halo(x, 0.4, z, 0x8f8aa6, 1, scene, 0) })));
  for (const v of steam) v.s.material.blending = THREE.NormalBlending;
  return {
    posts, signals, kick: loose.kick, resetLoose: loose.reset,
    tick(t, dt, p) { signals.tick(t); loose.tick(dt, p); birds(t, dt, p); for (const v of steam) { if (Math.hypot(v.x - p.x, v.z - p.z) > 45) { v.s.visible = false; continue; } v.s.visible = true; const a = (t * 0.22 + v.o) % 1; v.s.position.set(v.x + Math.sin(t * 0.7 + v.o * 9) * 0.2 * a, 0.2 + a * 2.2, v.z); v.s.scale.setScalar(0.5 + a * 1.9); v.s.material.opacity = 0.2 * Math.sin(a * Math.PI); } },
  };
}
