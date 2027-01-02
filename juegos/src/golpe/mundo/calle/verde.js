// Plantas con volumen: palmeras, árboles de acera y macetas. Nada de recortes planos.
import * as THREE from 'three';
import { canvasOf, noiseSeed, tex } from '../texturas.js';

let leaves = null, frond = null;
function leafTexture() {
  const c = canvasOf(256, 256), g = c.getContext('2d');
  for (let i = 0; i < 190; i++) { const a = noiseSeed() * 7, r = Math.sqrt(noiseSeed()) * 104, s = 9 + noiseSeed() * 11, k = 0.45 + noiseSeed() * 0.55 - r / 420; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(noiseSeed() * 7); g.fillStyle = `rgb(${52 * k + 12},${118 * k + 18},${44 * k + 14})`; g.beginPath(); g.ellipse(0, 0, s, s * 0.42, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(190,230,150,${0.25 * k})`; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
  return tex(c);
}
function frondTexture() {
  const c = canvasOf(128, 512), g = c.getContext('2d');
  for (let i = 0; i < 62; i++) { const y = 500 - i * 7.9, l = 60 * Math.sin(((i + 4) / 68) * Math.PI) ** 0.6; for (const s of [-1, 1]) { const k = 0.6 + noiseSeed() * 0.4; g.strokeStyle = `rgb(${46 * k},${112 * k},${48 * k})`; g.lineWidth = 4.2; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * 0.5, y - 18, 64 + s * l, y - 8 + noiseSeed() * 8); g.stroke(); } }
  g.strokeStyle = '#7c8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 8); g.stroke();
  return tex(c);
}
export function greens(k) {
  const { put, mtx, plain } = k;
  const leaf = new THREE.MeshLambertMaterial({ map: (leaves ||= leafTexture()), alphaTest: 0.45, side: THREE.DoubleSide }), palm = new THREE.MeshLambertMaterial({ map: (frond ||= frondTexture()), alphaTest: 0.4, side: THREE.DoubleSide });
  /** Copa de hojas: racimos girados sobre una esfera, con la normal hacia fuera para que tome bien la luz. */
  const crown = (x, y, z, r, n, flat = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.4, h = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - h * h), s = r * (0.95 + noiseSeed() * 0.5), g = new THREE.PlaneGeometry(s, s), nx = Math.cos(a) * q, nz = Math.sin(a) * q; const m = new THREE.Matrix4().lookAt(new THREE.Vector3(nx, h, nz), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); m.setPosition(x + nx * r * 0.62, y + h * r * 0.62 * flat, z + nz * r * 0.62); const o = g.attributes.normal; g.applyMatrix4(new THREE.Matrix4().makeRotationZ(noiseSeed() * 6)); for (let j = 0; j < 4; j++) o.setXYZ(j, 0, 0.35, 0.94); put(g, leaf, m); } };
  return {
    palmera(x, z) {
      const H = 5.6 + noiseSeed() * 1.6, lean = noiseSeed() * 6.28, bark = plain(0x6e5a45, 0.95), at = (t) => [x + Math.cos(lean) * t * t * 0.7, t * H, z + Math.sin(lean) * t * t * 0.7];
      for (let i = 0; i < 12; i++) { const [a, b, c] = at((i + 0.5) / 12); put(new THREE.CylinderGeometry(0.15 - i * 0.004, 0.19 - i * 0.004, H / 12 + 0.02, 9), i % 2 ? bark : plain(0x5d4c3b, 0.95), mtx(a, b, c)); }
      const [tx, ty, tz] = at(1); put(new THREE.SphereGeometry(0.24, 10, 8), bark, mtx(tx, ty, tz));
      for (let i = 0; i < 15; i++) { const g = new THREE.PlaneGeometry(0.95, 2.9, 2, 7).translate(0, 1.45, 0), p = g.attributes.position, droop = 0.35 + (i % 3) * 0.22; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 2.9, bend = 0.25 + droop * t * 1.5; p.setXYZ(j, p.getX(j), Math.cos(bend) * t * 2.7 - t * t * droop * 1.5, Math.sin(bend) * t * 2.9 - Math.abs(p.getX(j)) * 0.35); } g.computeVertexNormals(); put(g, palm, mtx(tx, ty, tz, i * 2.4 + noiseSeed() * 0.3, 0.35 + (i % 3) * 0.28)); }
      for (let i = 0; i < 4; i++) put(new THREE.SphereGeometry(0.12, 8, 6), plain(0x7a5a2a, 0.8), mtx(tx + Math.cos(i * 1.6) * 0.24, ty - 0.18, tz + Math.sin(i * 1.6) * 0.24));
    },
    arbol(x, z) {
      const bark = plain(0x3c2f27, 0.95), H = 2.5 + noiseSeed() * 0.5; k.cyl(0.07, 0.12, H, bark, mtx(x, H / 2, z), 8); for (let i = 0; i < 4; i++) { const a = i * 1.6 + noiseSeed(); k.cyl(0.02, 0.05, 1.1, bark, mtx(x + Math.cos(a) * 0.3, H + 0.3, z + Math.sin(a) * 0.3, -a, 0, -0.65), 6); }
      crown(x, H + 1, z, 1.25, 30, 0.85); crown(x + 0.5, H + 0.5, z - 0.3, 0.8, 12); crown(x - 0.55, H + 0.7, z + 0.35, 0.8, 12);
      k.box(1.1, 0.03, 1.1, plain(0x15141a, 0.8, 0.5), mtx(x, 0.02, z)); k.box(0.9, 0.04, 0.9, plain(0x2a2119, 1), mtx(x, 0.025, z)); for (const s of [-1, 1]) k.cyl(0.018, 0.018, 1.3, plain(0x8a7048, 0.9), mtx(x + s * 0.3, 0.65, z), 6);
    },
    maceta(x, z, flowers) {
      const pot = flowers ? plain(0x1a1a20, 0.4, 0.4) : plain(0x8c8378, 0.9); k.cyl(0.42, 0.3, 0.62, pot, mtx(x, 0.31, z), 22); put(new THREE.TorusGeometry(0.42, 0.035, 8, 26).rotateX(Math.PI / 2), pot, mtx(x, 0.62, z)); k.cyl(0.39, 0.39, 0.02, plain(0x241b14, 1), mtx(x, 0.6, z), 18);
      crown(x, 1.02, z, 0.56, 24); if (flowers) for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.18 + (i % 4) * 0.11; put(new THREE.IcosahedronGeometry(0.055 + (i % 3) * 0.015, 0), plain([0xd8243a, 0xf03a5a, 0xe8e0d8][i % 3], 0.6), mtx(x + Math.cos(a) * r, 1.3 + (i % 5) * 0.06, z + Math.sin(a) * r)); }
    },
  };
}
