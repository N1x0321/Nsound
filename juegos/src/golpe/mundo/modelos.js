// Objetos reales del HQ (arte/objetos): tenis, portátil y móvil.
import * as THREE from 'three';
import { meshFrom } from './coches.js';

const DATA = import.meta.glob('../arte/objetos/*.json', { eager: true, import: 'default' });
const TEX = import.meta.glob('../arte/objetos/*.webp', { eager: true, query: '?url', import: 'default' });
const loader = new THREE.TextureLoader(), parts = new Map();
/** Piezas de un modelo: [geometría, material]. Se cargan una vez y se reutilizan. */
function partsOf(name) {
  if (!parts.has(name)) {
    const d = DATA[`../arte/objetos/${name}.json`];
    parts.set(name, (d.parts || [d.solid]).map((p) => {
      if (!p.tex) return [meshFrom(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 })];
      const t = loader.load(TEX[`../arte/objetos/${p.tex}.webp`]); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return [meshFrom(p), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })];
    }));
  }
  return parts.get(name);
}
export const SHOES = ['jordan', 'dunk', 'aj4', 'af1', 'luivi'];
export function model(name, scale = 1) {
  const g = new THREE.Group();
  for (const [geo, mat] of partsOf(name)) g.add(new THREE.Mesh(geo, mat));
  g.scale.setScalar(scale);
  return g;
}
