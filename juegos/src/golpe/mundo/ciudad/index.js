// Monta la ciudad nueva: de lejos un solo dibujo, de cerca cada cosa con su detalle, y solo lo que tienes alrededor.
import * as THREE from 'three';
import { STREETS, X0, X1, Z0, Z1 } from '../../datos/ciudad.js';
import { at, BUILDINGS, FACING, rectOf } from '../../datos/edificios.js';
import { EXITS, LAMPS_NEW, LOTS, POSTS_NEW, SIGN_LIST, THINGS } from '../../datos/distritos.js';
import { SIGNALS_NEW } from '../../datos/calle.js';
import { roadText } from '../calle/index.js';
import { STREET_OBJ } from '../calle/mobiliario.js';
import { bulbs, signalPost } from '../calle/semaforos.js';
import { greens } from '../calle/verde.js';
import { facade } from '../fachadas.js';
import { local } from '../objetos/index.js';
import { flat, reseed } from '../texturas.js';
import { CITY_OBJ } from './cosas.js';
import { BUILDERS } from './edificios.js';
import { buildFar } from './lejos.js';
import { buildVilla, gardenTrees } from './locales-nuevos.js';
import { buildPlaces } from './lugares.js';
import { createRepeater } from './repetir.js';
import { fit } from '../../motor/equipo.js';
import { scrap } from '../kit.js';

const UP = new THREE.Vector3(0, 1, 0), spot = (x, z, ry, r = 0) => ({ x, z, r, m: new THREE.Matrix4().makeRotationAxis(UP, ry).setPosition(x, 0, z) });
/** Farola con base, brazo curvo hacia la calzada y difusor. */
function lamp(o) { const m = o.p(0x1b1b24, 0.5, 0.6); o.c(0.16, 0.2, 0.5, m, 0, 0.25, 0, 12); o.c(0.055, 0.095, 5, m, 0, 2.9, 0, 9); for (let i = 0; i < 5; i++) { const a = (i + 0.5) * 0.31; o.b(0.08, 0.34, 0.08, m, 0, 5.35 + Math.sin(a) * 0.5, 1 - Math.cos(a), 0, a); } o.b(0.3, 0.1, 0.95, m, 0, 5.84, 1.3); o.b(0.22, 0.03, 0.8, o.g(0xf0ecff, 1.9), 0, 5.78, 1.3); }

export function buildCity(k, scene, low, raise, inner) {
  const far = buildFar(scene), rep = createRepeater(k, scene), places = buildPlaces(k, scene), green = greens(k), Q = fit.range;
  const group = (list, key) => { const m = new Map(); for (const o of list) { const q = key(o); (m.get(q) || m.set(q, []).get(q)).push(o); } return m; };
  for (const [model, list] of group(LOTS, (l) => l.model)) rep.add(model, (g) => BUILDERS[model](k, g), list.map((l) => ({ x: l.r.x + l.r.w / 2, z: l.r.z + l.r.d / 2, r: l.hw, m: spot(l.cx, l.cz, FACING[l.f]).m })), (model.startsWith('torre') ? 120 : model.startsWith('hotel') ? 110 : 72) * Q, { cap: 70 });
  let n = 0; const trees = [...THINGS, ...gardenTrees].map((t) => (t[0] === 'arbol' ? [`arbol${n++ % 3}`, ...t.slice(1)] : t[0] === 'palmera' ? [`palmera${n++ % 2}`, ...t.slice(1)] : t));
  for (const [kind, list] of group(trees, (t) => t[0])) { const tree = /^(arbol|palmera)/.test(kind), make = CITY_OBJ[kind] || STREET_OBJ[kind]; if (!tree && typeof make !== 'function') { console.error('sin modelo:', kind); continue; } rep.add(kind, (g) => (kind.startsWith('arbol') ? green.arbol(0, 0) : tree ? green.palmera(0, 0) : make(local(k, g, 0, 0, 0, 0))), list.map(([, x, z, ry]) => spot(x, z, tree ? x * 7 + z : ry)), (tree || kind === 'pino' ? 95 : /fuente|contenedor$|tanque|socorrista|chiringuito|juegos/.test(kind) ? 90 : 46) * Q, { cap: tree || kind === 'pino' ? 170 : 120 }); }
  rep.add('farola', (g) => lamp(local(k, g, 0, 0, 0, 0)), LAMPS_NEW.map(([x, z, ry]) => spot(x, z, ry)), 120 * Q, { cap: 130 });
  for (const [key, list] of group(SIGNALS_NEW, (s) => s.along + s.dir)) rep.add(`semaforo${key}`, (g) => signalPost(k, g, { ...list[0], x: 0, z: 0 }), list.map((s) => spot(s.x, s.z, 0)), 95 * Q, { cap: 60 });
  // el bosque, también de lejos: una copa sencilla por árbol
  { const far3 = THINGS.filter(([t]) => t === 'arbol' || t === 'pino'), m = new THREE.Matrix4(); for (const [t, geo, color] of [['arbol', new THREE.IcosahedronGeometry(1.15, 0).translate(0, 3.7, 0), 0x244a2a], ['pino', new THREE.ConeGeometry(1, 5.2, 6).translate(0, 4.6, 0), 0x1c4028]]) { const list = far3.filter((q) => q[0] === t), mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), list.length); list.forEach(([, x, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, 0, z))); mesh.frustumCulled = false; mesh.userData.merged = true; scene.add(mesh); } }
  const lights = bulbs(SIGNALS_NEW); scene.add(lights.mesh);
  // luz de farolas, letreros y portales: solo se encienden las cercanas
  for (const [x, z, ry] of LAMPS_NEW) k.light(x + Math.sin(ry) * 1.3, 5.2, z + Math.cos(ry) * 1.3, 0xcfd6ff, 32);
  LOTS.forEach((l, i) => { if (l.sign >= 0) { const p = at(l, 0, -2.4); k.light(p.x, 3, p.z, SIGN_LIST[l.sign][1], 15); } else if (i % 3 === 0) { const p = at(l, 1.8, -0.8); k.light(p.x, 2.2, p.z, 0xffc080, 11); } });
  const pts = new Float32Array(LAMPS_NEW.length * 3); LAMPS_NEW.forEach(([x, z, ry], i) => pts.set([x + Math.sin(ry) * 1.3, 5.7, z + Math.cos(ry) * 1.3], i * 3));
  const glows = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3)), new THREE.PointsMaterial({ map: k.glowMap, color: 0xbfcaff, size: 2.5, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); glows.frustumCulled = false; glows.userData.merged = true; scene.add(glows);
  // bordillos de todas las manzanas y barrera en el límite de la ciudad
  const curbs = [], jersey = []; for (const [axis, list, cross] of [['v', STREETS.v, STREETS.h], ['h', STREETS.h, STREETS.v]]) for (const s of list) for (const e of [-1, 1]) { const line = e < 0 ? s.p - 0.14 : s.p + 10.14, cuts = cross.filter((c) => c.p + 10 > s.a && c.p < s.b && (e < 0 ? c.a < s.p - 1 : c.b > s.p + 11)).map((c) => [c.p - 3.4, c.p + 13.4]).sort((a, b) => a[0] - b[0]); let from = s.a; for (const [a, b] of [...cuts, [s.b, s.b]]) { if (a - from > 0.5) curbs.push(axis === 'v' ? [line, (from + a) / 2, 0.28, a - from] : [(from + a) / 2, line, a - from, 0.28]); from = Math.max(from, b); } }
  for (const x of [X0 + 0.6, X1 - 0.6]) for (let z = Z0 + 2; z < Z1; z += 3.1) if (!EXITS.some((e) => Math.abs(e.x - x) < 9 && Math.abs(e.z - z) < 7.4)) jersey.push([x, z]);
  const boxes = (list, color, size) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), list.length), t = new THREE.Matrix4(); list.forEach((o, i) => { const [x, y, z, w, h, d] = size(o); m.setMatrixAt(i, t.makeScale(w, h, d).setPosition(x, y, z)); }); m.frustumCulled = false; m.userData.merged = true; scene.add(m); return m; };
  boxes(curbs, 0x6d6a74, ([x, z, w, d]) => [x, 0.045, z, w, 0.13, d]); boxes(jersey, 0x9a98a0, ([x, z]) => [x, 0.45, z, 0.5, 0.9, 2.9]);
  // pórticos de salida en las calles que dejan la ciudad
  const exits = EXITS.map((e, i) => { const west = e.x < 0, x = e.x + (west ? 7 : -7), g = k.zone((g) => { const o = local(k, g, x, 0, e.z, e.ry), m = o.p(0x7b818c, 0.4, 0.7); for (const s of [-1, 1]) o.c(0.11, 0.14, 6, m, s * 5.7, 3, 0, 10); for (const y of [5.3, 5.9]) o.b(11.5, 0.1, 0.1, m, 0, y, 0); for (let j = 0; j < 12; j++) o.b(0.05, 0.75, 0.05, m, -5.4 + j * 0.98, 5.6, 0, 0, 0, j % 2 ? 0.75 : -0.75); for (const s of [0, Math.PI]) o.add(new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), flat({ map: roadText(`SALIDA ${i + 1}\n${e.name}`, '#0d5c38', 512, 150, 54), color: 0xb8b8b8 })), 0, 5.5, s ? -0.12 : 0.12, s); o.b(5.3, 1.6, 0.2, o.p(0x2a2d33), 0, 5.5, 0); }); g.userData.merged = true; return { g, x, z: e.z }; });
  // locales y mansiones: la fachada se levanta cuando te acercas
  const homes = BUILDINGS.filter((b) => b.far).map((b) => { const r = rectOf(b, -b.hw, b.hw, 0, b.d); return { b, x: r.x + r.w / 2, z: r.z + r.d / 2, g: null }; });
  const raiseHome = (h) => { h.g = new THREE.Group(); h.g.userData.merged = true; scene.add(h.g); k.state.mute = !!h.lit; reseed(h.b.id); const before = new Set(scene.children); raise(h.b, h.g); if (h.b.villa) inner[h.b.id].push(...buildVilla(k, h.b)); else { const was = new Set(scene.children); facade(k, h.b); inner[h.b.id].push(...scene.children.filter((o) => !was.has(o))); } for (const o of [...scene.children]) if (!before.has(o)) { scene.remove(o); h.g.add(o); } k.state.mute = false; h.lit = true; };
  const seeHomes = (p, all) => { let best = null, d = fit.homes; for (const h of homes) { const e = Math.hypot(h.x - p.x, h.z - p.z); h.near = e < fit.homes; if (h.g && e > fit.homesKeep && p.b !== h.b.id) { scrap(h.g); h.g = null; inner[h.b.id].length = 0; continue; } if (h.g) h.g.visible = e < fit.homes + 10; else if (e < d) { if (all) raiseHome(h); else { d = e; best = h; } } } if (best) raiseHome(best); };
  return {
    far, posts: POSTS_NEW, signalPosts: SIGNALS_NEW.map((s) => [s.x, s.z, 0.13]),
    warm(p) { rep.warm(p); },
    tick(t, p) { lights.tick(t); rep.tick(p, p.lv > 0); places.tick(t, p); seeHomes(p); for (const e of exits) e.g.visible = Math.hypot(e.x - p.x, e.z - p.z) < 170; glows.visible = !p.lv; },
    /** Cuánto falta por construir alrededor. */
    get pending() { return rep.pending + places.pending + homes.filter((h) => !h.g && h.near).length; },
    mirror(on) { rep.mirror(on); glows.visible = !on; },
  };
}
