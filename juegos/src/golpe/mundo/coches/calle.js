// Vehículos de calle (modelos CC0 de Mint, del HQ): una malla con textura de cerca y otra ligera con color por vértice de lejos.
import * as THREE from 'three';

const FILES = import.meta.glob(['../../arte/coches/calle/*.json', '!../../arte/coches/calle/*-cerca.json'], { eager: true, import: 'default' });
const NEAR = import.meta.glob('../../arte/coches/calle/*-cerca.json'), MAPS = import.meta.glob('../../arte/coches/calle/*.webp', { eager: true, query: '?url', import: 'default' });
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
function geometry(q, k = 3.2) {
  const g = new THREE.BufferGeometry(), p = new Int16Array(bytes(q.p)), o = new Int16Array(bytes(q.n)), n = p.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = (p[i] * k) / 32767;
  for (let i = 0; i < n; i++) { let a = o[i * 2] / 32767, b = o[i * 2 + 1] / 32767; const y = 1 - Math.abs(a) - Math.abs(b); if (y < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; const l = Math.hypot(a, y, b) || 1; nor.set([a / l, y / l, b / l], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Uint8Array(bytes(q.g)), 1));
  if (q.u) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(q.u)), 2, true));
  if (q.c) g.setAttribute('aTone', new THREE.BufferAttribute(new Uint8Array(bytes(q.c)), 4, true));
  g.setIndex(new THREE.BufferAttribute(q.big ? new Uint32Array(bytes(q.i)) : new Uint16Array(bytes(q.i)), 1)); return g;
}
/** Fichas con la misma forma que las de los coches grandes, para que el garaje los trate igual. */
export const STREET_CARS = {};
for (const [path, d] of Object.entries(FILES)) {
  const name = path.match(/([^/]+)\.json$/)[1]; const [f, b] = d.wheels, [fl, rl] = d.lamps.map(([x, y, z]) => ({ x, y, z }));
  STREET_CARS[name] = { name, street: true, bike: d.bike, paint: d.paint, lamps: [fl, rl], sirens: d.sirens, far: { solid: geometry(d.far.solid, d.k) }, near: null, width: d.size[0], height: d.size[1], length: d.size[2], map: MAPS[`../../arte/coches/calle/${name}.webp`], relief: MAPS[`../../arte/coches/calle/${name}-relieve.webp`], load: async () => Object.fromEntries(Object.entries((await NEAR[`../../arte/coches/calle/${name}-cerca.json`]()).default).map(([k, v]) => [k, geometry(v, d.k)])), wheels: (d.bike ? [[f, 1], [b, 1]] : [[f, 1], [f, -1], [b, 1], [b, -1]]).map(([w, s]) => ({ x: w.x * s, y: w.y, z: w.z, r: w.r, side: s, front: w === f })) };
}
/** Quien va en moto: casco, chaqueta, brazos al manillar y piernas a los lados. */
export function rider(name, coat = 0x2a2d38) {
  const g = new THREE.Group(), mat = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), add = (geo, m, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); }, jacket = mat(coat), jeans = mat(0x1c2233), helmet = mat([0xe8e8ee, 0xc02c34, 0x15151a][(Math.random() * 3) | 0], 0.25), dark = mat(0x0c0d12, 0.15), low = name === 'scooter', y = low ? 0.78 : 0.84, z = low ? -0.28 : -0.12;
  add(new THREE.CapsuleGeometry(0.17, 0.36, 4, 12).scale(1.1, 1, 0.78), jacket, 0, y + 0.34, z + 0.04, low ? 0.06 : 0.24); add(new THREE.SphereGeometry(0.135, 18, 14).scale(0.95, 1.08, 1.08), helmet, 0, y + 0.78, z + (low ? 0.06 : 0.16)); add(new THREE.SphereGeometry(0.128, 16, 10, 0, 6.3, 1.15, 0.72).scale(0.97, 1.05, 1.1), dark, 0, y + 0.79, z + (low ? 0.075 : 0.175));
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.052, 0.3, 3, 8), jacket, s * 0.24, y + 0.4, z + 0.17, 1.05, s * 0.18); add(new THREE.CapsuleGeometry(0.045, 0.24, 3, 8), jacket, s * 0.28, y + 0.29, z + 0.42, 1.45, s * -0.08); add(new THREE.SphereGeometry(0.05, 8, 6), dark, s * 0.28, y + 0.28, z + 0.58); add(new THREE.CapsuleGeometry(0.08, 0.34, 3, 10), jeans, s * 0.15, y - 0.02, z + 0.22, 1.42, s * 0.05); add(new THREE.CapsuleGeometry(0.06, 0.36, 3, 8), jeans, s * 0.17, y - 0.28, z + (low ? 0.46 : 0.34), low ? -0.1 : 0.3); add(new THREE.BoxGeometry(0.1, 0.1, 0.25), dark, s * 0.17, y - 0.5, z + (low ? 0.52 : 0.32)); }
  return g;
}
