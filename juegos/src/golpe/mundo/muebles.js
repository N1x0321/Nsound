// Muebles, vitrinas, contenedores, fuente… y los coches aparcados.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { byId } from '../datos/edificios.js';
import { PROPS } from '../datos/muebles.js';
import { tex, flat } from './texturas.js';
import { images } from './imagenes.js';

export function buildFurniture(k, car) {
  const { scene, light, halo, lam, plain, glow, put, mtx, box, cyl, piece, spin, M } = k;
  const metal = plain(0x2a2d38, 0.35, 0.8), dark = plain(0x1c1b26, 0.7), wood = lam('madera');
  const shelfTex = flat({ map: tex(images.get('tenis')) });
  for (const p of PROPS) {
    const x = p.x + p.w / 2, z = p.z + p.d / 2, b = byId[p.b], ry = b?.f === 'n' ? Math.PI : 0;
    if (p.hidden) continue;
    if (p.kind === 'car') { const g = car(p.model, p.color, x, z, p.yaw, scene, { dry: !!p.in, plate: p.escape ? 'NSD' : undefined, glow: p.escape ? 0x1fae62 : 0 }); g.userData.car.place = p.in || ''; g.userData.car.prop = p; p.car = g.userData.car; }
    else if (p.kind === 'container') { const c = [0xe04a3a, 0x3f86d0, 0x3fae72, 0xf0a030][p.tone]; box(p.w, 2.7, p.d, lam('cont' + p.tone, { map: 'contenedor', color: c }), mtx(x, 1.35, z), 2); box(p.w + 0.05, 0.12, p.d + 0.05, metal, mtx(x, 2.66, z)); box(p.w + 0.05, 0.12, p.d + 0.05, metal, mtx(x, 0.08, z)); if (p.tone % 2 === 0) box(p.w, 2.6, p.d, lam('cont' + ((p.tone + 1) % 4), { map: 'contenedor', color: [0xd06a2a, 0x3a7fc0, 0xd06a2a, 0x3a7fc0][p.tone] }), mtx(x + 0.5, 4.05, z), 2); }
    else if (p.kind === 'crate') { box(p.w, p.h, p.d, lam('caja', { map: 'madera', color: 0xc9a878 }), mtx(x, p.h / 2, z), 1.4); for (const s of [-1, 1]) box(p.w + 0.04, 0.1, p.d + 0.04, plain(0x3a2a1c), mtx(x, p.h / 2 + s * (p.h / 2 - 0.08), z)); }
    else if (p.kind === 'case') { box(p.w, 0.6, p.d, plain(0x15141f, 0.35, 0.4), mtx(x, 0.3, z)); box(p.w + 0.04, 0.05, p.d + 0.04, glow(b.neon, 1.5), mtx(x, 0.62, z)); const gl = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.55, p.d), (M.glass2 ||= new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.2, depthWrite: false }))); gl.position.set(x, 0.92, z); scene.add(gl); for (let i = -1; i <= 1; i++) { if (p.shoes) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.42), flat({ map: shelfTex.map.clone(), side: THREE.DoubleSide })); q.material.map.repeat.set(0.28, 0.13); q.material.map.offset.set(0.1 + 0.28 * (i + 1), 0.53); q.material.map.needsUpdate = true; q.position.set(x + i * 0.75, 0.86, z); q.rotation.y = ry; scene.add(q); } else put(new THREE.OctahedronGeometry(0.15), glow(i ? 0x2dff9a : 0xffe08a, 1.2), mtx(x + i * 0.7, 0.86, z)); } light(x, 1.8, z, b.neon, 8); }
    else if (p.kind === 'sofa') {
      const c = plain(b.id === 'mansion' ? 0x8c3a52 : 0x565a86, 0.9), k = ry ? -1 : 1, len = Math.max(p.w, p.d), soft = (w, h, d, mat, X, Y, Z, rx = 0) => put(new RoundedBoxGeometry(w, h, d, 3, 0.09), mat, mtx(X, Y, Z, 0, rx));
      soft(len, 0.34, 1.1, c, x, 0.27, z); soft(len, 0.74, 0.32, c, x, 0.6, z - 0.45 * k, -0.1 * k);
      const n = Math.round(len / 1.1); for (let a = 0; a < n; a++) soft((len - 0.5) / n - 0.03, 0.2, 0.84, c, x - (len - 0.5) / 2 + ((a + 0.5) * (len - 0.5)) / n, 0.5, z + 0.1 * k);
      for (const e of [-1, 1]) { soft(0.3, 0.66, 1.12, c, x + e * (len / 2 - 0.12), 0.38, z); soft(0.52, 0.44, 0.18, plain(e < 0 ? 0xc4283c : 0x3568c8, 0.95), x + e * (len / 2 - 0.62), 0.78, z - 0.2 * k, -0.28 * k); cyl(0.04, 0.04, 0.14, metal, mtx(x + e * (len / 2 - 0.2), 0.07, z + 0.4), 8); }
    }
    else if (p.kind === 'table') { if (b.id === 'casino') { box(p.w, 0.14, p.d, plain(0x6b3a1c, 0.4), mtx(x, 0.88, z)); box(p.w - 0.25, 0.16, p.d - 0.25, plain(0x0f7a4a, 0.95), mtx(x, 0.89, z)); cyl(0.3, 0.5, 0.82, plain(0x3a2016), mtx(x, 0.41, z)); for (let i = 0; i < 6; i++) cyl(0.08, 0.08, 0.06 + (i % 3) * 0.05, glow([0xff3b4e, 0x3f8bff, 0xffd23e][i % 3], 0.9), mtx(x - 0.9 + i * 0.34, 1, z + (i % 2 ? 0.3 : -0.3)), 10); light(x, 2.4, z, 0xffd28a, 12); } else { box(p.w, 0.08, p.d, wood, mtx(x, p.h, z), 2); for (const s of [-1, 1]) box(0.1, p.h, p.d * 0.8, metal, mtx(x + s * (p.w / 2 - 0.15), p.h / 2, z)); } }
    else if (p.kind === 'slots') { const alongX = p.w > p.d, n = 6, len = Math.max(p.w, p.d); for (let i = 0; i < n; i++) { const o = -len / 2 + (i + 0.5) * (len / n), X = alongX ? x + o : x, Z = alongX ? z : z + o, side = b.cx > x ? 1 : -1; box(0.8, 1.9, 0.85, plain(0x2a1020, 0.4, 0.3), mtx(X, 0.95, Z)); box(0.04, 0.55, 0.62, glow([0xff3b4e, 0xffc83d, 0x3f9bff][i % 3], 1.3), mtx(X + side * 0.42, 1.25, Z)); box(0.5, 0.16, 0.7, glow(0xffc83d, 1.5), mtx(X, 1.98, Z)); } light(x, 2.2, z, 0xffb04a, 16); }
    else if (p.kind === 'speaker') {
      const k = ry ? -1 : 1, n = 3;
      box(p.w, p.h, p.d, plain(0x15151d, 0.55, 0.2), mtx(x, p.h / 2, z)); box(p.w, 0.05, 0.05, glow(b.neon, 1.5), mtx(x, p.h - 0.06, z + (p.d / 2 + 0.01) * k));
      for (let i = 0; i < n; i++) for (const [y, r] of [[0.42, 0.34], [1.02, 0.2]]) { const X = x + (i - 1) * 0.96, Z = z + (p.d / 2 + 0.01) * k; put(new THREE.CylinderGeometry(r, r, 0.05, 28).rotateX(Math.PI / 2), plain(0x2b2c38, 0.5, 0.3), mtx(X, y, Z)); put(new THREE.TorusGeometry(r, 0.025, 8, 32), i === 1 ? glow(0xff3b5c, 1.5) : glow(0x4a8cff, 1.5), mtx(X, y, Z + 0.03 * k)); put(new THREE.SphereGeometry(r * 0.42, 14, 10), plain(0x0c0c12, 0.3, 0.4), mtx(X, y, Z)); }
    }
    else if (p.kind === 'console') { box(p.w, 0.8, p.d, dark, mtx(x, 0.4, z)); box(p.w - 0.1, 0.1, p.d - 0.1, plain(0x2e3242, 0.4, 0.5), mtx(x, 0.88, z, 0, 0.12)); for (let i = 0; i < 40; i++) box(0.06, 0.05, 0.1, glow([0x3ddc84, 0xff3b4e, 0x4a8cff, 0xffd23e][(i * 7) % 4], 1.2), mtx(x - p.w / 2 + 0.3 + (i % 20) * 0.23, 0.97, z + (i < 20 ? -0.25 : 0.25))); }
    else if (p.kind === 'shelf') { for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(p.w / 3, 2), shelfTex); q.position.set(x - p.w / 3 + (i * p.w) / 3, 1.05, z + (ry ? -0.41 : 0.41)); q.rotation.y = ry; scene.add(q); } box(p.w, 2.1, p.d - 0.06, dark, mtx(x, 1.05, z)); }
    else if (p.kind === 'fountain') { cyl(3, 3.1, 0.6, lam('piedra'), mtx(x, 0.3, z), 32); cyl(2.75, 2.75, 0.05, glow(0x1fa8d0, 0.9), mtx(x, 0.62, z), 32); cyl(0.3, 0.5, 1.8, lam('piedra'), mtx(x, 1.2, z)); cyl(1.1, 0.5, 0.25, lam('piedra'), mtx(x, 2.1, z), 24); cyl(1, 1, 0.04, glow(0x5fe3ff, 1.1), mtx(x, 2.24, z), 24); light(x, 2.6, z, 0x4fd6ff, 34); halo(x, 2, z, 0x3fc8ff, 7, scene, 0.25); }
    else if (p.kind === 'logo') { for (const r of [0, Math.PI]) { const m = piece('logo-oro'); m.position.set(x, 0, z + (r ? -0.14 : 0.14)); m.rotation.y = r; scene.add(m); } put(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 48).rotateX(Math.PI / 2), plain(0xb9822e, 0.3, 0.9), mtx(x, 2.02, z)); light(x, 1.4, z - 2, 0xffc04a, 20); light(x, 1.4, z + 2, 0xffc04a, 20); }
    else if (p.kind === 'fire') { cyl(0.9, 1, 0.6, lam('piedra'), mtx(x, 0.3, z), 20); const f = halo(x, 1.3, z, 0xff7a1a, 3.4, scene, 0.9), f2 = halo(x, 1, z, 0xffd27a, 1.7, scene, 1); spin.push((t) => { f.scale.y = 3.4 + Math.sin(t * 11) * 0.5 + Math.sin(t * 7.3) * 0.4; f2.scale.y = 1.8 + Math.sin(t * 13) * 0.3; }); light(x, 1.6, z, 0xff8a2a, 40); }
    else { box(p.w, p.h - 0.1, p.d, b.wall === 'marmol' ? lam('marmol') : plain(0x23212e, 0.5, 0.2), mtx(x, (p.h - 0.1) / 2, z), 2.6); box(p.w + 0.16, 0.1, p.d + 0.16, b.wall === 'marmol' ? plain(0xc79b4a, 0.3, 0.8) : wood, mtx(x, p.h - 0.05, z), 2); box(p.w + 0.02, 0.05, p.d + 0.02, glow(b.neon, 1.5), mtx(x, 0.1, z)); const alongX = p.w > p.d; for (const o of [-0.25, 0.25]) { const X = x + (alongX ? p.w * o : 0), Z = z + (alongX ? 0 : p.d * o); box(alongX ? 0.62 : 0.05, 0.4, alongX ? 0.05 : 0.62, plain(0x0b0c12, 0.3, 0.5), mtx(X, p.h + 0.3, Z)); box(alongX ? 0.56 : 0.02, 0.34, alongX ? 0.02 : 0.56, glow(b.neon, 0.8), mtx(X + (alongX ? 0 : 0.03), p.h + 0.3, Z + (alongX ? (ry ? 0.03 : -0.03) : 0))); } }
  }
}
