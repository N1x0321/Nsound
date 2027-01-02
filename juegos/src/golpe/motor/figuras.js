// Personajes en la escena: planos verticales que miran a la cámara.
import * as THREE from 'three';
import { SPRITE, person } from '../personajes/index.js';
import { tex } from '../mundo/texturas.js';
import { yaw } from './estado.js';
import { scene, world } from './escena.js';

const textures = new Map();
export const textureOf = (cv) => { if (!textures.has(cv)) textures.set(cv, tex(cv)); return textures.get(cv); };
export const upright = new THREE.PlaneGeometry(SPRITE.w, SPRITE.h).translate(0, SPRITE.h * (0.5 - SPRITE.base), 0);
export const lying = new THREE.PlaneGeometry(SPRITE.h, SPRITE.w).rotateX(-Math.PI / 2).translate(0, 0.07, 0);
export const dogGeo = new THREE.PlaneGeometry(1.15, 0.92).translate(0, 0.4, 0);
export function billboard(geo) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ alphaTest: 0.42, side: THREE.DoubleSide }));
  scene.add(m);
  return m;
}
export const setMap = (m, cv) => { const t = textureOf(cv); if (m.material.map !== t) { const first = !m.material.map; m.material.map = t; if (first) m.material.needsUpdate = true; } };
const shadowGeo = new THREE.PlaneGeometry(1.3, 0.9).rotateX(-Math.PI / 2);
let shadowMat = null;
export function shadow(s = 1) {
  shadowMat ||= new THREE.MeshBasicMaterial({ map: world.glowMap, color: 0, transparent: true, opacity: 0.85, depthWrite: false });
  const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.setScalar(s); m.position.y = 0.035; scene.add(m);
  return m;
}
export const frameOf = (o) => (o.moving ? 1 + (Math.floor(o.walk) % 8) : 0);
/** Vista del dibujo según hacia dónde mira respecto a la cámara. El original de lado mira a la izquierda. */
export function viewOf(o) {
  const along = -o.dx * Math.sin(yaw) - o.dz * Math.cos(yaw), across = o.dx * Math.cos(yaw) - o.dz * Math.sin(yaw);
  if (along > 0.62) return ['back', 1];
  if (along < -0.62) return ['front', 1];
  return ['side', across > 0 ? -1 : 1];
}
export function pose(o, opts, flatOut) {
  const [view, flip] = viewOf(o);
  setMap(o.sprite, person(flatOut ? { ...opts, down: true, view: 'front', phase: 0 } : { ...opts, view, phase: frameOf(o) }));
  o.sprite.geometry = flatOut ? lying : upright;
  o.sprite.rotation.y = flatOut ? (o.x * 7) % 6 : yaw; o.sprite.scale.x = flatOut ? 1 : flip;
  const y = o.y || 0; o.sprite.position.set(o.x, y + (o.dance && !flatOut ? Math.abs(Math.sin(o.walk)) * 0.07 : o.hop > 0 ? Math.sin((o.hop / 0.3) * Math.PI) * 0.35 : 0), o.z); o.shadow.position.set(o.x, y + 0.035, o.z); o.shadow.visible = !flatOut;
}
