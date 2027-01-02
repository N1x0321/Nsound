// Cámara acorazada del banco.
import * as THREE from 'three';
import { byId } from '../datos/edificios.js';
import { flat, sign } from './texturas.js';

export function buildVault(k) {
  const { scene, light, lam, plain, glow, mtx, box } = k;
  const vault = new THREE.Group(); { const b = byId.banco, p = [b.cx, b.cz - b.part]; vault.position.set(p[0], 1.7, p[1]); const steel = plain(0x8a96a8, 0.5, 0.6); const d1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.5, 40).rotateX(Math.PI / 2), steel); vault.add(d1); for (const r of [1.25, 0.8]) vault.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 40).translate(0, 0, 0.27), plain(0xd9a84a, 0.25, 0.9))); vault.add(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.05, 8, 48).translate(0, 0, 0.26), glow(0x3fd8ff, 1.8))); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8).translate(0, 0.45, 0), plain(0xd9dde8, 0.2, 0.9)); s.rotation.z = a; s.position.z = 0.34; vault.add(s); } scene.add(vault); box(3.3, 0.55, 0.34, lam('marmol'), mtx(b.cx, 3.62, b.cz - b.part - 0.17), 2.6); const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.9), flat({ map: sign(['CÁMARA ACORAZADA'], 0x3fd8ff) })); sg.position.set(b.cx + 5.2, 2.5, b.cz - b.part + 0.04); scene.add(sg); light(b.cx, 3, b.cz - 5, 0x3fd8ff, 14); for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) box(1.6, 0.5, 0.1, steel, mtx(b.cx - 8 + i * 1.76, 0.5 + k * 1.1, b.cz - b.d + 0.46)), box(0.2, 0.06, 0.06, glow(0xffd23e, 1.1), mtx(b.cx - 8 + i * 1.76, 0.5 + k * 1.1, b.cz - b.d + 0.54)); }
  return vault;
}
