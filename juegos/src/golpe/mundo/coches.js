// Coches ya preparados (arte/coches): se montan sin descargar nada más.
import * as THREE from 'three';

import M2 from '../arte/coches/m2.json';
import PURO from '../arte/coches/puro.json';
import GTR from '../arte/coches/gtr.json';
import ROLLS from '../arte/coches/rolls.json';

const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
/** Malla a partir de los datos horneados: posición, normal y color o coordenadas de textura. */
export function meshFrom(d) {
  const g = new THREE.BufferGeometry(), q = new Int16Array(bytes(d.p)), n = new Int8Array(bytes(d.n)), pos = new Float32Array(q.length), nor = new Float32Array(n.length), k = (d.s || 3) / 32767;
  for (let i = 0; i < q.length; i++) { pos[i] = q[i] * k; nor[i] = n[i] / 100; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (d.c) { const c = new Uint8Array(bytes(d.c)), col = new Float32Array(c.length); for (let i = 0; i < c.length; i++) col[i] = (c[i] / 255) ** 2; g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  if (d.u) { const u = new Uint16Array(bytes(d.u)), uv = new Float32Array(u.length); for (let i = 0; i < u.length; i++) uv[i] = u[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  g.setIndex(new THREE.BufferAttribute(d.big ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1));
  return g;
}
export const CAR = Object.fromEntries(Object.entries({ m2: M2, puro: PURO, gtr: GTR }).map(([k, d]) => [k, { width: d.width, height: d.height, paint: meshFrom(d.paint), solid: meshFrom(d.solid), glass: d.glass && meshFrom(d.glass) }]));
// el Rolls viene a lo largo de x y con un solo color por pieza
CAR.rolls = { width: 1.94, height: 1.48, solid: meshFrom(ROLLS.solid).rotateY(Math.PI / 2) };

export function carMaker(k) {
  const { scene, glowMap, M } = k;
  const paints = {};
  const carAt = (model, color, x, z, yaw, parent = scene) => {
    const c = CAR[model], g = new THREE.Group(), paint = (paints[color] ||= new THREE.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }));
    if (c.paint) g.add(new THREE.Mesh(c.paint, paint));
    g.add(new THREE.Mesh(c.solid, (M.carSolid ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4 }))));
    if (c.glass) g.add(new THREE.Mesh(c.glass, (M.carGlass ||= new THREE.MeshStandardMaterial({ color: 0x0a0e18, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.82 }))));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.6).rotateX(-Math.PI / 2), (M.carShadow ||= new THREE.MeshBasicMaterial({ map: glowMap, color: 0x000000, transparent: true, opacity: 0.9, depthWrite: false }))); sh.position.y = 0.03; g.add(sh);
    g.userData.car = true; g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g); return g;
  };
  return carAt;
}
