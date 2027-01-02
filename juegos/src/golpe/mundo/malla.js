// Mallas guardadas en texto (enteros en base64).
import * as THREE from 'three';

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
