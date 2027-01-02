// Los coches del HQ con sus materiales. De lejos se usa una versión ligera; la completa llega después de arrancar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import M2 from '../../arte/coches/m2.json';
import PURO from '../../arte/coches/puro.json';
import PATRULLA from '../../arte/coches/patrulla.json';
import HUIDA from '../../arte/coches/huida.json';
import FERRARI from '../../arte/coches/ferrari.json';
import ROLLS from '../../arte/coches/rolls.json';
import { STREET_CARS } from './calle.js';

const FILES = { m2: M2, puro: PURO, patrulla: PATRULLA, huida: HUIDA, ferrari: FERRARI, rolls: ROLLS };
const NEAR = {
  m2: () => import('../../arte/coches/m2-cerca.json'), puro: () => import('../../arte/coches/puro-cerca.json'), patrulla: () => import('../../arte/coches/patrulla-cerca.json'), huida: () => import('../../arte/coches/huida-cerca.json'),
  ferrari: () => import('../../arte/coches/ferrari-cerca.json'), rolls: () => import('../../arte/coches/rolls-cerca.json'),
};
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;

/** Geometría guardada en enteros: posición, normal en dos números, textura y material de cada vértice. */
function geometry(d, mats) {
  const g = new THREE.BufferGeometry(), q = new Int16Array(bytes(d.p)), o = new Int16Array(bytes(d.n)), n = q.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), k = 3.2 / 32767;
  for (let i = 0; i < q.length; i++) pos[i] = q[i] * k;
  for (let i = 0; i < n; i++) { let a = o[i * 2] / 32767, b = o[i * 2 + 1] / 32767; const y = 1 - Math.abs(a) - Math.abs(b); if (y < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; const l = Math.hypot(a, y, b) || 1; nor[i * 3] = a / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = b / l; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(d.big ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1));
  if (!d.m) return g;
  const m = new Uint8Array(bytes(d.m)), u = new Int16Array(bytes(d.u)), uv = new Float32Array(n * 2), col = new Float32Array(n * 4), look = new Uint8Array(n * 4), rect = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const t = mats[m[i]]; uv[i * 2] = u[i * 2] / 2048; uv[i * 2 + 1] = u[i * 2 + 1] / 2048; col.set(t.c, i * 4); col[i * 4 + 3] = t.a; look.set([t.r * 255, t.m * 255, (t.g || 0) * 40, t.cut ? 255 : 0], i * 4); rect.set(t.t, i * 4); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('aLook', new THREE.BufferAttribute(look, 4, true)); g.setAttribute('aRect', new THREE.BufferAttribute(rect, 4));
  return g;
}
/** Retoques de taller sobre los materiales originales: metales menos blancos, goma mate y cuero que se ve. */
const TUNE = {
  ferrari: { Body_Color: { r: 0.3, m: 0.3 }, metal_gray: { c: [0.42, 0.43, 0.45], r: 0.28, m: 0.9 }, metal_chrome: { r: 0.12, m: 1 }, Tires: { c: [0.016, 0.016, 0.018], r: 0.92, m: 0 }, Leather: { c: [0.03, 0.028, 0.03], r: 0.65 }, Interior_light: { c: [0.05, 0.05, 0.055], r: 0.7 }, Interior_dark: { c: [0.018, 0.018, 0.02], r: 0.7 }, plastic_gray: { c: [0.035, 0.035, 0.04], r: 0.6 }, Carbon_Fiber: { c: [0.03, 0.03, 0.035], r: 0.25, m: 0.3 }, Glass_Gray: { c: [0.05, 0.06, 0.07], a: 0.3, r: 0.03 }, Projector_Glass: { c: [0.5, 0.55, 0.6], a: 0.3, r: 0.03 }, Taillight_Glass: { c: [0.4, 0.01, 0.01], r: 0.15 }, Carpet: { c: [0.02, 0.02, 0.02], r: 1 }, Leather_red: { c: [0.3, 0.02, 0.02], r: 0.6 } },
  patrulla: { Pintura_Negra: { c: [0.012, 0.013, 0.016], r: 0.28, m: 0.25 }, Pintura_Blanca: { c: [0.42, 0.44, 0.48], r: 0.32 }, Cristal: { c: [0.02, 0.025, 0.03], a: 0.48, r: 0.03 }, Cristal_Faro: { c: [0.5, 0.55, 0.6], a: 0.22, r: 0.03 }, Material__6: { c: [0.03, 0.03, 0.034], r: 0.38, m: 0.65 }, Pinzas: { c: [0.02, 0.07, 0.42], r: 0.35, m: 0.3 }, misc: { c: [0.012, 0.012, 0.014], r: 0.6 }, mirrorMiddle: { r: 0.05 }, Reflector: { r: 0.2 }, Sirena_Roja: { c: [0.5, 0.01, 0.015], r: 0.12 }, Sirena_Azul: { c: [0.01, 0.05, 0.6], r: 0.12 } },
  huida: { Carbono_Kit: { r: 0.22, m: 0.35 }, Molduras_Carbono: { c: [0.02, 0.02, 0.023], r: 0.24, m: 0.35 }, Satinado_Negro: { c: [0.016, 0.016, 0.018], r: 0.42, m: 0.4 }, Cristal_Tintado: { c: [0.01, 0.011, 0.014], a: 0.72, r: 0.03 }, Cristal_Interior: { a: 0.2 }, Wheel1A_3D_3DWheel1A: { c: [0.12, 0.12, 0.13], r: 0.3, m: 0.7 }, Tornillos: { c: [0.5, 0.42, 0.28], r: 0.25, m: 0.95 } },
  rolls: { 'Material.002': { r: 0.25, m: 0.2 }, 'Material.004': { c: [0.42, 0.42, 0.43], r: 0.2, m: 0.95 }, 'Material.007': { c: [0.014, 0.014, 0.016], r: 0.8, m: 0 }, 'Material.001': { c: [0.02, 0.022, 0.03], a: 0.55, r: 0.03 } },
  m2: { RIM_Col: { c: [0.05, 0.05, 0.055], r: 0.3, m: 0.9 }, red_glass: { c: [0.35, 0, 0], a: 0.5, r: 0.05 }, Window_Material1: { c: [0.012, 0.014, 0.018], a: 0.5, r: 0.03 }, Glass_slight: { c: [0.1, 0.1, 0.11], a: 0.18, r: 0.03 } },
  puro: { _Wheel1A_3D_3DWheel1A_Material: { c: [0.5, 0.5, 0.52], r: 0.32, m: 0.55 }, Window_Material: { c: [0.02, 0.022, 0.028], a: 0.45, r: 0.03 }, WindowInside_Material: { a: 0.2 } },
};
export const CAR = { ...STREET_CARS };
for (const [name, d] of Object.entries(FILES)) {
  const mats = d.mats.map((m) => ({ ...m, ...Object.entries(TUNE[name] || {}).find(([k]) => m.n === k || m.n === `_${k}` || m.n.replace(/^_/, '') === k.replace(/^_/, ''))?.[1] }));
  const [f, b] = d.wheels, far = Object.fromEntries(Object.entries(d.far).map(([k, v]) => [k, geometry(v, mats)]));
  // de lejos las ruedas van unidas al coche
  const spots = [[far.wheelf, f, 1], [far.wheelf, f, -1], [far.wheelb, b, 1], [far.wheelb, b, -1]];
  far.solid = mergeGeometries([far.solid.toNonIndexed(), ...spots.map(([g, w, s]) => { const q = g.toNonIndexed(); if (s < 0) q.rotateY(Math.PI); return q.translate(w.x * s, w.y, w.z); })]);
  // dónde está cada faro y cada piloto de verdad
  const lamps = [1, -1].map((dir) => { const p = d.far.solid, m = new Uint8Array(bytes(p.m)), q = new Int16Array(bytes(p.p)), s = [0, 0, 0, 0]; for (let i = 0; i < m.length; i++) { const t = mats[m[i]], z = (q[i * 3 + 2] * 3.2) / 32767, y = (q[i * 3 + 1] * 3.2) / 32767, x = Math.abs(q[i * 3] * 3.2) / 32767; if ((t.g === 3 || t.g === (dir > 0 ? 1 : 2)) && z * dir > d.size[2] * 0.3 && x > 0.35 && y > 0.45) { s[0] += x; s[1] += y; s[2] += z; s[3]++; } } const n = s[3]; return n ? { x: s[0] / n, y: s[1] / n, z: s[2] / n + dir * 0.06 } : { x: d.size[0] / 2 - 0.32, y: d.size[1] * 0.5, z: (dir * d.size[2]) / 2 - dir * 0.15 }; });
  // centro de la sirena roja y de la azul, si las lleva
  const sirens = [4, 5].map((k) => { const p = d.far.solid, m = new Uint8Array(bytes(p.m)), q = new Int16Array(bytes(p.p)), s = [0, 0, 0, 0]; for (let i = 0; i < m.length; i++) if (mats[m[i]].g === k) { for (let j = 0; j < 3; j++) s[j] += (q[i * 3 + j] * 3.2) / 32767; s[3]++; } return s[3] ? s.slice(0, 3).map((v) => v / s[3]) : null; }).filter(Boolean);
  CAR[name] = { name, lamps, sirens, mats, far, near: null, width: d.size[0], height: d.size[1], length: d.size[2], wheels: [[f, 1], [f, -1], [b, 1], [b, -1]].map(([w, s], i) => ({ x: w.x * s, y: w.y, z: w.z, r: w.r, side: s, front: i < 2 })) };
}
/** Trae la versión completa de un coche; si no llega, se queda la ligera. */
export async function loadNear(name) {
  const c = CAR[name];
  if (!c || c.near || c.asking) return c?.near;
  c.asking = true;
  try { if (c.street) { c.near = await c.load(); return c.near; } const d = (await NEAR[name]()).default; c.near = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, geometry(v, c.mats)])); } catch { /* se queda la ligera */ }
  return c.near;
}
